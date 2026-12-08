from django.contrib import admin

from .models import ProductAnalysis, ScanSession


@admin.register(ScanSession)
class ScanSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "extracted_brand", "extracted_product_name", "status", "ocr_provider", "confidence_score", "created_at")
    list_filter = ("status", "ocr_provider")
    search_fields = ("extracted_brand", "extracted_product_name", "barcode")


@admin.register(ProductAnalysis)
class ProductAnalysisAdmin(admin.ModelAdmin):
    list_display = ("product", "skin_type_snapshot", "overall_score", "concern_score", "confidence_label", "formula_version", "created_at")
    list_filter = ("verdict_label", "confidence_label", "skin_type_snapshot")
