from django.contrib import admin

from .models import Ingredient, Product, ProductIngredient, ProductIssueReport, SavedProduct


class ProductIngredientInline(admin.TabularInline):
    model = ProductIngredient
    extra = 1


@admin.register(Ingredient)
class IngredientAdmin(admin.ModelAdmin):
    list_display = ("inci_name", "common_name", "risk_category", "evidence_level", "benefit_score", "concern_score")
    list_filter = ("risk_category", "evidence_level", "is_comedogenic")
    search_fields = ("inci_name", "common_name", "function")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("brand", "product_name", "category", "formula_version", "verified", "price_inr")
    list_filter = ("category", "verified", "suitable_for_daily_use")
    search_fields = ("brand", "product_name", "barcode")
    inlines = [ProductIngredientInline]


@admin.register(SavedProduct)
class SavedProductAdmin(admin.ModelAdmin):
    list_display = ("user", "product", "created_at")


@admin.register(ProductIssueReport)
class ProductIssueReportAdmin(admin.ModelAdmin):
    list_display = ("product", "issue_type", "status", "created_at")
    list_filter = ("issue_type", "status")
