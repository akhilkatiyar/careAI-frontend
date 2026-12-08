"""Serializers for scan upload, ingredient verification, analysis reports, and comparison."""

from rest_framework import serializers

from .models import ProductAnalysis, ScanSession


class ValidateImageRequestSerializer(serializers.Serializer):
    image = serializers.ImageField()


class ScanProductRequestSerializer(serializers.Serializer):
    image = serializers.ImageField(required=False)
    front_image = serializers.ImageField(required=False)
    back_image = serializers.ImageField(required=False)
    ingredients_image = serializers.ImageField(required=False)
    barcode_image = serializers.ImageField(required=False)
    image_side = serializers.ChoiceField(
        choices=["front", "back", "both"], default="back", required=False
    )
    barcode = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    brand = serializers.CharField(max_length=180, required=False, allow_blank=True, default="")
    product_name = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    category = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    ingredient_text = serializers.CharField(required=False, allow_blank=True, default="")
    skin_type = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")
    routine = serializers.CharField(max_length=24, required=False, allow_blank=True, default="")
    sun_exposure = serializers.CharField(max_length=24, required=False, allow_blank=True, default="")
    age = serializers.IntegerField(required=False, min_value=13, max_value=110)
    auto_analyze = serializers.BooleanField(required=False, default=True)


class VerifyIngredientsRequestSerializer(serializers.Serializer):
    scan_id = serializers.UUIDField(required=False)
    product_id = serializers.UUIDField(required=False)
    brand = serializers.CharField(max_length=180, required=False, allow_blank=True, default="Unknown Brand")
    product_name = serializers.CharField(max_length=255, required=False, allow_blank=True, default="Scanned Personal Care Product")
    category = serializers.CharField(max_length=120, required=False, allow_blank=True, default="Personal care")
    barcode = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    size_quantity = serializers.CharField(max_length=80, required=False, allow_blank=True, default="")
    usage_instructions = serializers.CharField(required=False, allow_blank=True, default="")
    ingredient_list = serializers.CharField(required=False, allow_blank=True, default="")
    ingredients = serializers.ListField(
        child=serializers.CharField(), required=False, default=list
    )
    skin_type = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")
    routine = serializers.CharField(max_length=24, required=False, allow_blank=True, default="")
    sun_exposure = serializers.CharField(max_length=24, required=False, allow_blank=True, default="")
    age = serializers.IntegerField(required=False, min_value=13, max_value=110)

    def validate(self, attrs):
        text = (attrs.get("ingredient_list") or "").strip()
        items = attrs.get("ingredients") or []
        if not text and not items:
            raise serializers.ValidationError(
                "Provide either 'ingredient_list' (comma-separated string) or 'ingredients' (list)."
            )
        if not text and items:
            attrs["ingredient_list"] = ", ".join(item.strip() for item in items if item.strip())
        return attrs


class CompareProductsRequestSerializer(serializers.Serializer):
    product_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=2,
        max_length=4,
    )
    skin_type = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")


class ScanSessionSerializer(serializers.ModelSerializer):
    ingredients_image_url = serializers.SerializerMethodField()
    barcode_image_url = serializers.SerializerMethodField()
    rating_out_of_100 = serializers.SerializerMethodField()
    verdict = serializers.SerializerMethodField()
    report = serializers.SerializerMethodField()

    class Meta:
        model = ScanSession
        fields = [
            "id",
            "barcode",
            "ocr_provider",
            "ocr_raw_text",
            "extracted_brand",
            "extracted_product_name",
            "extracted_category",
            "extracted_size",
            "extracted_claims",
            "extracted_ingredients",
            "confidence_score",
            "status",
            "message",
            "matched_product",
            "ingredients_image_url",
            "barcode_image_url",
            "rating_out_of_100",
            "verdict",
            "report",
            "created_at",
        ]

    def _build_file_url(self, file_field):
        if not file_field:
            return None
        request = self.context.get("request")
        try:
            url = file_field.url
        except ValueError:
            return None
        return request.build_absolute_uri(url) if request else url

    def _latest_analysis(self, obj):
        analyses = getattr(obj, "_prefetched_objects_cache", {}).get("analyses")
        if analyses is not None:
            return analyses[0] if analyses else None
        return obj.analyses.order_by("-created_at").first()

    def get_ingredients_image_url(self, obj) -> str | None:
        return self._build_file_url(obj.back_image or obj.front_image)

    def get_barcode_image_url(self, obj) -> str | None:
        return self._build_file_url(obj.barcode_image)

    def get_rating_out_of_100(self, obj) -> int | None:
        latest = self._latest_analysis(obj)
        return latest.overall_score_100 if latest else None

    def get_verdict(self, obj) -> str | None:
        latest = self._latest_analysis(obj)
        return latest.verdict_label if latest else None

    def get_report(self, obj) -> dict | None:
        latest = self._latest_analysis(obj)
        if not latest or not latest.report_payload:
            return None
        payload = dict(latest.report_payload)
        img_url = self.get_ingredients_image_url(obj)
        barcode_url = self.get_barcode_image_url(obj)
        if img_url and not payload.get("productImage"):
            payload["productImage"] = img_url
        if barcode_url and not payload.get("barcodeImage"):
            payload["barcodeImage"] = barcode_url
        return payload


class ProductAnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductAnalysis
        fields = [
            "id",
            "product",
            "skin_type_snapshot",
            "formula_version",
            "overall_score",
            "overall_score_100",
            "verdict_label",
            "benefit_score",
            "evidence_score",
            "suitability_score",
            "concern_safety_score",
            "transparency_score",
            "concern_score",
            "confidence_score",
            "confidence_label",
            "analysis_version",
            "report_payload",
            "created_at",
        ]
