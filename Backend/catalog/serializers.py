"""Serializers for Ingredients, Products, SavedProducts, and Issue Reports."""

from rest_framework import serializers

from .models import Ingredient, Product, ProductIngredient, ProductIssueReport, SavedProduct


class IngredientSerializer(serializers.ModelSerializer):
    risk_category_display = serializers.CharField(
        source="get_risk_category_display", read_only=True
    )
    evidence_level_display = serializers.CharField(
        source="get_evidence_level_display", read_only=True
    )

    class Meta:
        model = Ingredient
        fields = [
            "id",
            "inci_name",
            "common_name",
            "synonyms",
            "ingredient_category",
            "function",
            "risk_category",
            "risk_category_display",
            "benefits",
            "concerns",
            "plain_english_summary",
            "evidence_level",
            "evidence_level_display",
            "reference_urls",
            "known_allergens",
            "concentration_notes",
            "regulatory_notes",
            "skin_type_compatibility",
            "is_comedogenic",
            "tag_label",
            "last_reviewed",
        ]


class ProductIngredientSerializer(serializers.ModelSerializer):
    ingredient_id = serializers.UUIDField(source="ingredient.id", read_only=True, allow_null=True)
    inci_name = serializers.CharField(source="ingredient.inci_name", read_only=True, default="")
    common_name = serializers.CharField(source="ingredient.common_name", read_only=True, default="")
    risk_category = serializers.CharField(
        source="ingredient.risk_category", read_only=True, default="insufficient_info"
    )
    plain_english_summary = serializers.CharField(
        source="ingredient.plain_english_summary", read_only=True, default=""
    )

    class Meta:
        model = ProductIngredient
        fields = [
            "position",
            "raw_name",
            "concentration",
            "ingredient_id",
            "inci_name",
            "common_name",
            "risk_category",
            "plain_english_summary",
        ]


class ProductListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "brand",
            "product_name",
            "category",
            "barcode",
            "size_quantity",
            "price_inr",
            "front_label_claims",
            "image",
            "image_url",
            "formula_version",
            "verified",
            "suitable_for_daily_use",
        ]


class ProductDetailSerializer(serializers.ModelSerializer):
    ingredients = ProductIngredientSerializer(source="product_ingredients", many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "brand",
            "product_name",
            "category",
            "barcode",
            "size_quantity",
            "price_inr",
            "front_label_claims",
            "image",
            "image_url",
            "back_image",
            "ingredient_list",
            "verified_ingredient_list",
            "formula_version",
            "verified",
            "usage_instructions",
            "suitable_for_daily_use",
            "ingredients",
            "created_at",
            "updated_at",
        ]


class SaveProductRequestSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class SavedProductSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = SavedProduct
        fields = ["id", "product", "notes", "created_at"]


class ProductIssueReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductIssueReport
        fields = [
            "id",
            "product",
            "issue_type",
            "description",
            "suggested_ingredient_list",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "product", "status", "created_at"]
