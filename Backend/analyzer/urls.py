from django.urls import path

from .views import (
    CompareProductsView,
    ProductAnalysisView,
    ScanProductView,
    ScanSessionDetailView,
    ScanSessionListView,
    ValidateImageView,
    VerifyIngredientsView,
)

urlpatterns = [
    path("validate-image/", ValidateImageView.as_view(), name="validate-image"),
    path("scan-product/", ScanProductView.as_view(), name="scan-product"),
    path("verify-ingredients/", VerifyIngredientsView.as_view(), name="verify-ingredients"),
    path("products/<uuid:pk>/analysis/", ProductAnalysisView.as_view(), name="product-analysis"),
    path("compare-products/", CompareProductsView.as_view(), name="compare-products"),
    path("scans/", ScanSessionListView.as_view(), name="scan-list"),
    path("scans/<uuid:pk>/", ScanSessionDetailView.as_view(), name="scan-detail"),
]
