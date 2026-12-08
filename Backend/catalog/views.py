"""Views for Products, Ingredients, Saved Collections, Alternatives, and Issue Reports."""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from analyzer.services.scoring_engine import compute_product_analysis
from .models import Ingredient, Product, ProductIssueReport, SavedProduct
from .serializers import (
    IngredientSerializer,
    ProductDetailSerializer,
    ProductIssueReportSerializer,
    ProductListSerializer,
    SavedProductSerializer,
    SaveProductRequestSerializer,
)


class IngredientListView(generics.ListAPIView):
    """Search and list verified cosmetic ingredients."""

    permission_classes = [permissions.AllowAny]
    serializer_class = IngredientSerializer

    def get_queryset(self):
        qs = Ingredient.objects.all()
        query = self.request.query_params.get("q", "").strip()
        risk = self.request.query_params.get("risk_category", "").strip()
        if query:
            qs = qs.filter(
                Q(inci_name__icontains=query)
                | Q(common_name__icontains=query)
                | Q(function__icontains=query)
            )
        if risk:
            qs = qs.filter(risk_category=risk)
        return qs


class IngredientDetailView(generics.RetrieveAPIView):
    """Retrieve full ingredient explanation, evidence, and allergens."""

    permission_classes = [permissions.AllowAny]
    queryset = Ingredient.objects.all()
    serializer_class = IngredientSerializer


class ProductListView(generics.ListAPIView):
    """Search products by brand, name, category, or barcode."""

    permission_classes = [permissions.AllowAny]
    serializer_class = ProductListSerializer

    def get_queryset(self):
        qs = Product.objects.all()
        query = self.request.query_params.get("q", "").strip()
        category = self.request.query_params.get("category", "").strip()
        barcode = self.request.query_params.get("barcode", "").strip()
        if query:
            qs = qs.filter(
                Q(product_name__icontains=query)
                | Q(brand__icontains=query)
                | Q(category__icontains=query)
            )
        if category:
            qs = qs.filter(category__iexact=category)
        if barcode:
            qs = qs.filter(barcode=barcode)
        return qs


class ProductDetailView(generics.RetrieveAPIView):
    """Retrieve detailed product information and ordered formula ingredients."""

    permission_classes = [permissions.AllowAny]
    queryset = Product.objects.prefetch_related("product_ingredients__ingredient")
    serializer_class = ProductDetailSerializer


class SaveProductView(APIView):
    """Save a product to the authenticated user's personal collection."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SaveProductRequestSerializer

    def post(self, request):
        serializer = SaveProductRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = get_object_or_404(Product, id=serializer.validated_data["product_id"])
        saved, created = SavedProduct.objects.update_or_create(
            user=request.user,
            product=product,
            defaults={"notes": serializer.validated_data.get("notes", "")},
        )
        return Response(
            {
                "created": created,
                "saved_product": SavedProductSerializer(saved).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SavedProductListView(generics.ListAPIView):
    """List products saved by the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SavedProductSerializer

    def get_queryset(self):
        return SavedProduct.objects.filter(user=self.request.user).select_related("product")


class RemoveSavedProductView(APIView):
    """Remove a product from the authenticated user's saved collection."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={204: None})
    def delete(self, request, product_id):
        deleted_count, _ = SavedProduct.objects.filter(
            user=request.user, product_id=product_id
        ).delete()
        if not deleted_count:
            return Response(
                {"detail": "Product not found in your saved collection."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductAlternativesView(APIView):
    """Find similar or more affordable products in the same category with overlapping beneficial ingredients."""

    permission_classes = [permissions.AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter(name="skin_type", type=str, required=False, description="Optional skin type override")
        ],
        responses={200: serializers.DictField()},
    )
    def get(self, request, pk):
        target = get_object_or_404(Product, pk=pk)
        target_beneficial_ids = set(
            target.product_ingredients.filter(
                ingredient__risk_category=Ingredient.RiskCategory.BENEFICIAL
            ).values_list("ingredient_id", flat=True)
        )

        skin_profile = (
            getattr(request.user, "skin_profile", None)
            if request.user and request.user.is_authenticated
            else None
        )
        skin_type = request.query_params.get("skin_type")

        candidates = (
            Product.objects.filter(category__iexact=target.category)
            .exclude(id=target.id)
            .prefetch_related("product_ingredients__ingredient")
        )

        alternatives = []
        for candidate in candidates:
            cand_beneficial_ids = set(
                candidate.product_ingredients.filter(
                    ingredient__risk_category=Ingredient.RiskCategory.BENEFICIAL
                ).values_list("ingredient_id", flat=True)
            )
            overlap = len(target_beneficial_ids & cand_beneficial_ids)
            computed = compute_product_analysis(
                candidate, skin_profile=skin_profile, skin_type_override=skin_type
            )
            cheaper = bool(
                target.price_inr is not None
                and candidate.price_inr is not None
                and candidate.price_inr < target.price_inr
            )
            alternatives.append(
                {
                    "product": ProductListSerializer(candidate).data,
                    "rating": computed["overall_score"],
                    "rating_out_of_100": computed["overall_score_100"],
                    "concern_score": computed["concern_score"],
                    "shared_beneficial_ingredients": overlap,
                    "is_more_affordable": cheaper,
                }
            )

        alternatives.sort(
            key=lambda x: (x["shared_beneficial_ingredients"], x["rating"]),
            reverse=True,
        )

        return Response(
            {
                "product_id": str(target.id),
                "category": target.category,
                "alternatives": alternatives[:10],
            }
        )


class ProductIssueReportView(APIView):
    """Submit a correction or outdated-formula report for a product."""

    permission_classes = [permissions.AllowAny]
    serializer_class = ProductIssueReportSerializer

    def post(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        serializer = ProductIssueReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user if request.user and request.user.is_authenticated else None
        report = ProductIssueReport.objects.create(
            user=user,
            product=product,
            **serializer.validated_data,
        )
        return Response(
            ProductIssueReportSerializer(report).data,
            status=status.HTTP_201_CREATED,
        )
