"""URL configuration for glowmate_api project."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


class HealthCheckResponseSerializer(serializers.Serializer):
    status = serializers.CharField()
    service = serializers.CharField()
    version = serializers.CharField()
    docs_url = serializers.CharField()
    disclaimer = serializers.CharField()


@extend_schema(responses=HealthCheckResponseSerializer)
@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    """Basic health and API discovery endpoint."""
    return Response(
        {
            "status": "ok",
            "service": "GlowMate / SkinAI Django Backend",
            "version": "1.0.0",
            "docs_url": "/api/docs/",
            "disclaimer": (
                "Cosmetic information only — not medical diagnosis or treatment."
            ),
        }
    )


api_v1_patterns = [
    path("health/", health_check, name="health-check"),
    path("", include("users.urls")),
    path("", include("catalog.urls")),
    path("", include("analyzer.urls")),
]

urlpatterns = [
    path("", health_check, name="root-health"),
    path("docs/", RedirectView.as_view(url="/api/docs/", permanent=False), name="docs-redirect"),
    path("docs", RedirectView.as_view(url="/api/docs/", permanent=False)),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/", include(api_v1_patterns)),
    # Blueprint alias paths (/api/scan-product, /api/products/{id}, etc.)
    path("api/", include(api_v1_patterns)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
