"""Views for product scanning, ingredient verification, analysis reports, and comparisons."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, permissions, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product, ProductIngredient
from .models import ProductAnalysis, ScanSession
from .serializers import (
    CompareProductsRequestSerializer,
    ProductAnalysisSerializer,
    ScanProductRequestSerializer,
    ScanSessionSerializer,
    ValidateImageRequestSerializer,
    VerifyIngredientsRequestSerializer,
)
from .services.ingredient_parser import resolve_ingredients
from .services.ocr_service import assess_image_quality, process_scan_request
from .services.scoring_engine import ANALYSIS_VERSION, compute_product_analysis


def _get_user_skin_profile(request):
    if request.user and request.user.is_authenticated:
        return getattr(request.user, "skin_profile", None)
    return None


def _persist_analysis(
    *,
    product: Product,
    scan_session: ScanSession | None,
    skin_profile,
    skin_type_override: str = "",
    routine_override: str = "",
    sun_exposure_override: str = "",
    age_override: int | None = None,
) -> ProductAnalysis:
    computed = compute_product_analysis(
        product,
        skin_profile=skin_profile,
        skin_type_override=skin_type_override or None,
        routine_override=routine_override or None,
        sun_exposure_override=sun_exposure_override or None,
        age_override=age_override,
    )
    return ProductAnalysis.objects.create(
        product=product,
        scan_session=scan_session,
        user_skin_profile=skin_profile,
        skin_type_snapshot=computed["skin_type_snapshot"],
        formula_version=product.formula_version,
        overall_score=computed["overall_score"],
        overall_score_100=computed["overall_score_100"],
        verdict_label=computed["verdict_label"],
        benefit_score=computed["benefit_score"],
        evidence_score=computed["evidence_score"],
        suitability_score=computed["suitability_score"],
        concern_safety_score=computed["concern_safety_score"],
        transparency_score=computed["transparency_score"],
        concern_score=computed["concern_score"],
        confidence_score=computed["confidence_score"],
        confidence_label=computed["confidence_label"],
        analysis_version=ANALYSIS_VERSION,
        report_payload=computed["report_payload"],
    )


class ValidateImageView(APIView):
    """Validate captured product photo resolution, lighting, and sharpness before OCR."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    serializer_class = ValidateImageRequestSerializer

    def post(self, request):
        serializer = ValidateImageRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = assess_image_quality(serializer.validated_data["image"])
        return Response(result, status=status.HTTP_200_OK)


class ScanProductView(APIView):
    """Upload product ingredients and barcode images (authenticated users only) to scan and analyze."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = ScanProductRequestSerializer

    def post(self, request):
        serializer = ScanProductRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        single_image = data.get("image")
        image_side = data.get("image_side", "back")
        front_image = data.get("front_image") or (single_image if image_side == "front" else None)
        back_image = (
            data.get("ingredients_image")
            or data.get("back_image")
            or (single_image if image_side != "front" else None)
        )
        barcode_image = data.get("barcode_image")

        scan_result = process_scan_request(
            front_image=front_image,
            back_image=back_image,
            barcode_image=barcode_image,
            barcode=data.get("barcode", ""),
            brand=data.get("brand", ""),
            product_name=data.get("product_name", ""),
            category=data.get("category", ""),
            ingredient_text=data.get("ingredient_text", ""),
            image_side=image_side,
        )

        user = request.user if request.user and request.user.is_authenticated else None
        scan = ScanSession.objects.create(
            user=user,
            front_image=front_image,
            back_image=back_image,
            barcode_image=barcode_image,
            barcode=scan_result.get("extracted_barcode") or data.get("barcode", ""),
            ocr_raw_text=scan_result["ocr_raw_text"],
            ocr_provider=scan_result["ocr_provider"],
            extracted_brand=scan_result["extracted_brand"],
            extracted_product_name=scan_result["extracted_product_name"],
            extracted_category=scan_result["extracted_category"],
            extracted_claims=scan_result["extracted_claims"],
            extracted_ingredients=scan_result["extracted_ingredients"],
            confidence_score=scan_result["confidence_score"],
            status=scan_result["status"],
            message=scan_result["message"],
            matched_product=scan_result["matched_product"],
        )

        response_data = {
            "scan": ScanSessionSerializer(scan).data,
            "analysis": None,
            "report": None,
        }

        matched_product = scan_result["matched_product"]
        skin_profile = _get_user_skin_profile(request)
        skin_type_override = data.get("skin_type", "")

        if data.get("auto_analyze", True) and (
            matched_product is not None or scan_result["extracted_ingredients"]
        ):
            if matched_product is None:
                raw_ing_text = ", ".join(
                    item["raw_name"] for item in scan_result["extracted_ingredients"]
                )
                matched_product = Product.objects.create(
                    brand=scan.extracted_brand or "Scanned Brand",
                    product_name=scan.extracted_product_name or "Scanned Product",
                    category=scan.extracted_category or "Personal care",
                    barcode=scan.barcode or "",
                    front_label_claims=scan.extracted_claims or [],
                    ingredient_list=scan.ocr_raw_text or raw_ing_text,
                    verified_ingredient_list=raw_ing_text,
                    verified=False,
                    formula_version="1.0",
                )
                for entry in resolve_ingredients(raw_ing_text):
                    ProductIngredient.objects.create(
                        product=matched_product,
                        ingredient=entry["ingredient"],
                        raw_name=entry["raw_name"],
                        position=entry["position"],
                        concentration=entry["concentration"],
                    )
                scan.matched_product = matched_product

            analysis = _persist_analysis(
                product=matched_product,
                scan_session=scan,
                skin_profile=skin_profile,
                skin_type_override=skin_type_override,
                routine_override=data.get("routine", ""),
                sun_exposure_override=data.get("sun_exposure", ""),
                age_override=data.get("age"),
            )
            scan.status = ScanSession.Status.ANALYZED
            scan.message = f"Analyzed {matched_product.brand} {matched_product.product_name}."
            scan.save(update_fields=["matched_product", "status", "message"])
            response_data["scan"] = ScanSessionSerializer(scan).data
            response_data["analysis"] = ProductAnalysisSerializer(analysis).data
            response_data["report"] = analysis.report_payload

        return Response(response_data, status=status.HTTP_200_OK)


class VerifyIngredientsView(APIView):
    """Confirm or edit extracted ingredients, build product formula links, and run analysis."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = VerifyIngredientsRequestSerializer

    @transaction.atomic
    def post(self, request):
        serializer = VerifyIngredientsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        scan = None
        if data.get("scan_id"):
            scan = get_object_or_404(ScanSession, id=data["scan_id"])

        product = None
        if data.get("product_id"):
            product = get_object_or_404(Product, id=data["product_id"])
        elif scan and scan.matched_product:
            product = scan.matched_product

        ingredient_list_text = data["ingredient_list"]
        if product is None:
            product = Product.objects.create(
                brand=data.get("brand") or (scan.extracted_brand if scan else "") or "Scanned Brand",
                product_name=data.get("product_name") or (scan.extracted_product_name if scan else "") or "Scanned Product",
                category=data.get("category") or (scan.extracted_category if scan else "") or "Personal care",
                barcode=data.get("barcode") or (scan.barcode if scan else ""),
                size_quantity=data.get("size_quantity", ""),
                usage_instructions=data.get("usage_instructions", ""),
                ingredient_list=scan.ocr_raw_text if scan and scan.ocr_raw_text else ingredient_list_text,
                verified_ingredient_list=ingredient_list_text,
                verified=True,
                formula_version="1.0",
            )
        else:
            product.verified_ingredient_list = ingredient_list_text
            if data.get("usage_instructions"):
                product.usage_instructions = data["usage_instructions"]
            product.verified = True
            product.save()

        # Rebuild ordered ProductIngredient rows for the verified formula
        ProductIngredient.objects.filter(product=product).delete()
        resolved = resolve_ingredients(ingredient_list_text)
        for entry in resolved:
            ProductIngredient.objects.create(
                product=product,
                ingredient=entry["ingredient"],
                raw_name=entry["raw_name"],
                position=entry["position"],
                concentration=entry["concentration"],
            )

        skin_profile = _get_user_skin_profile(request)
        analysis = _persist_analysis(
            product=product,
            scan_session=scan,
            skin_profile=skin_profile,
            skin_type_override=data.get("skin_type", ""),
            routine_override=data.get("routine", ""),
            sun_exposure_override=data.get("sun_exposure", ""),
            age_override=data.get("age"),
        )

        if scan is not None:
            scan.matched_product = product
            scan.status = ScanSession.Status.ANALYZED
            scan.message = "Ingredients confirmed and formula analyzed."
            scan.save(update_fields=["matched_product", "status", "message"])

        return Response(
            {
                "product_id": str(product.id),
                "analysis_id": str(analysis.id),
                "scan_id": str(scan.id) if scan else None,
                "report": analysis.report_payload,
            },
            status=status.HTTP_200_OK,
        )


class ProductAnalysisView(APIView):
    """Get rating and personalized ingredient report for a product."""

    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter(name="skin_type", type=str, required=False, description="Optional skin type override")
        ],
        responses={200: serializers.DictField()},
    )
    def get(self, request, pk):
        product = get_object_or_404(Product, pk=pk)
        skin_profile = _get_user_skin_profile(request)
        skin_type = request.query_params.get("skin_type", "")

        analysis = _persist_analysis(
            product=product,
            scan_session=None,
            skin_profile=skin_profile,
            skin_type_override=skin_type,
        )
        return Response(analysis.report_payload, status=status.HTTP_200_OK)


class CompareProductsView(APIView):
    """Compare two or more products side-by-side based on scores, benefits, and concerns."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CompareProductsRequestSerializer

    def post(self, request):
        serializer = CompareProductsRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product_ids = serializer.validated_data["product_ids"]
        skin_type = serializer.validated_data.get("skin_type", "")
        skin_profile = _get_user_skin_profile(request)

        products = list(
            Product.objects.filter(id__in=product_ids).prefetch_related("product_ingredients__ingredient")
        )
        if len(products) < 2:
            return Response(
                {"detail": "At least 2 valid product IDs are required for comparison."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        compared = []
        benefit_sets = []
        for prod in products:
            computed = compute_product_analysis(
                prod,
                skin_profile=skin_profile,
                skin_type_override=skin_type or None,
            )
            payload = computed["report_payload"]
            benefit_names = {b["name"] for b in payload["benefits"]}
            benefit_sets.append(benefit_names)
            compared.append(payload)

        shared_benefits = sorted(set.intersection(*benefit_sets)) if benefit_sets else []
        top_ranked = max(compared, key=lambda item: item["analysis"]["rating"])

        return Response(
            {
                "skin_type_evaluated": compared[0]["analysis"]["skin_type_evaluated"],
                "recommended_product_id": top_ranked["product"]["id"],
                "recommended_product_name": (
                    f"{top_ranked['product']['brand']} {top_ranked['product']['name']}"
                ),
                "shared_beneficial_ingredients": shared_benefits,
                "products": compared,
            },
            status=status.HTTP_200_OK,
        )


class ScanSessionListView(generics.ListAPIView):
    """List scan history with saved reports for the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ScanSessionSerializer

    def get_queryset(self):
        return (
            ScanSession.objects.filter(user=self.request.user)
            .prefetch_related("analyses")
            .order_by("-created_at")
        )


class ScanSessionDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve or delete a specific scan session belonging to the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ScanSessionSerializer

    def get_queryset(self):
        return ScanSession.objects.filter(user=self.request.user).prefetch_related("analyses")
