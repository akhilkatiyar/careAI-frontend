"""Models for product scan sessions (OCR/verification) and deterministic product analyses."""

import uuid

from django.conf import settings
from django.db import models

from catalog.models import Product
from users.models import UserSkinProfile


class ScanSession(models.Model):
    """Represents a product label scan attempt from image upload through verification."""

    class Status(models.TextChoices):
        PENDING_BACK_LABEL = "pending_back_label", "Front label only; back ingredient label required"
        NEEDS_VERIFICATION = "needs_verification", "Extracted ingredients need user confirmation"
        UNCLEAR_IMAGE = "unclear_image", "Label text unclear; please upload a clearer photo"
        VERIFIED = "verified", "Ingredients verified by user"
        ANALYZED = "analyzed", "Analysis complete"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="scan_sessions",
    )
    front_image = models.ImageField(upload_to="scans/front/", null=True, blank=True)
    back_image = models.ImageField(upload_to="scans/back/", null=True, blank=True)
    barcode_image = models.ImageField(upload_to="scans/barcode/", null=True, blank=True)
    barcode = models.CharField(max_length=64, blank=True)
    ocr_raw_text = models.TextField(blank=True)
    ocr_provider = models.CharField(max_length=64, default="builtin")
    extracted_brand = models.CharField(max_length=180, blank=True)
    extracted_product_name = models.CharField(max_length=255, blank=True)
    extracted_category = models.CharField(max_length=120, blank=True)
    extracted_size = models.CharField(max_length=80, blank=True)
    extracted_claims = models.JSONField(default=list, blank=True)
    extracted_ingredients = models.JSONField(default=list, blank=True)
    confidence_score = models.FloatField(default=0.0)
    status = models.CharField(
        max_length=32,
        choices=Status.choices,
        default=Status.NEEDS_VERIFICATION,
    )
    message = models.TextField(blank=True)
    matched_product = models.ForeignKey(
        Product,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="scan_sessions",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        label = self.extracted_product_name or str(self.id)
        return f"ScanSession({label} - {self.status})"


class ProductAnalysis(models.Model):
    """Stores deterministic transparent rating, sub-scores, and structured report per formula version."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="analyses",
    )
    scan_session = models.ForeignKey(
        ScanSession,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="analyses",
    )
    user_skin_profile = models.ForeignKey(
        UserSkinProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="analyses",
    )
    skin_type_snapshot = models.CharField(max_length=32, default="general")
    formula_version = models.CharField(max_length=50, default="1.0")
    overall_score = models.FloatField()
    overall_score_100 = models.PositiveSmallIntegerField()
    verdict_label = models.CharField(max_length=32)
    benefit_score = models.FloatField()
    evidence_score = models.FloatField()
    suitability_score = models.FloatField()
    concern_safety_score = models.FloatField()
    transparency_score = models.FloatField()
    concern_score = models.FloatField()
    confidence_score = models.FloatField()
    confidence_label = models.CharField(max_length=20)
    analysis_version = models.CharField(max_length=32, default="1.0.0")
    report_payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"Analysis({self.product.product_name} v{self.formula_version} "
            f"- {self.overall_score}/10)"
        )
