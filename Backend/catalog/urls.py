from django.urls import path

from .views import (
    IngredientDetailView,
    IngredientListView,
    ProductAlternativesView,
    ProductDetailView,
    ProductIssueReportView,
    ProductListView,
    RemoveSavedProductView,
    SavedProductListView,
    SaveProductView,
)

urlpatterns = [
    path("ingredients/", IngredientListView.as_view(), name="ingredient-list"),
    path("ingredients/<uuid:pk>/", IngredientDetailView.as_view(), name="ingredient-detail"),
    path("products/", ProductListView.as_view(), name="product-list"),
    path("products/<uuid:pk>/", ProductDetailView.as_view(), name="product-detail"),
    path("products/<uuid:pk>/report-issue/", ProductIssueReportView.as_view(), name="product-report-issue"),
    path("alternatives/<uuid:pk>/", ProductAlternativesView.as_view(), name="product-alternatives"),
    path("save-product/", SaveProductView.as_view(), name="save-product"),
    path("saved-products/", SavedProductListView.as_view(), name="saved-products"),
    path("saved-products/<uuid:product_id>/", RemoveSavedProductView.as_view(), name="remove-saved-product"),
]
