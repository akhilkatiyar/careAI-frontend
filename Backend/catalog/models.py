"""Catalog models for ingredients, beauty products, saved collections, and issue reports."""

import uuid

from django.conf import settings
from django.db import models


class Ingredient(models.Model):
    """Verified cosmetic ingredient profile with INCI metadata, evidence, and skin compatibility."""

    class RiskCategory(models.TextChoices):
        BENEFICIAL = "beneficial", "Beneficial"
        LOW_CONCERN = "low_concern", "Generally low concern"
        POTENTIAL_IRRITANT = "potential_irritant", "Potential irritant"
        POTENTIAL_ALLERGEN = "potential_allergen", "Potential allergen"
        USAGE_CAUTION = "usage_caution", "Usage caution"
        INSUFFICIENT_INFO = "insufficient_info", "Insufficient information"

    class EvidenceLevel(models.TextChoices):
        HIGH = "high", "Supported by strong clinical research"
        MODERATE = "moderate", "Supported by relevant research"
        EMERGING = "emerging", "Emerging or limited research"
        LIMITED = "limited", "Insufficient clinical data"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    inci_name = models.CharField(max_length=255, unique=True)
    common_name = models.CharField(max_length=255)
    synonyms = models.JSONField(default=list, blank=True)
    ingredient_category = models.CharField(max_length=120, blank=True)
    function = models.CharField(max_length=255)
    risk_category = models.CharField(
        max_length=32,
        choices=RiskCategory.choices,
        default=RiskCategory.LOW_CONCERN,
    )
    benefits = models.JSONField(default=list, blank=True)
    concerns = models.JSONField(default=list, blank=True)
    plain_english_summary = models.TextField(blank=True)
    evidence_level = models.CharField(
        max_length=20,
        choices=EvidenceLevel.choices,
        default=EvidenceLevel.MODERATE,
    )
    reference_urls = models.JSONField(default=list, blank=True)
    known_allergens = models.JSONField(default=list, blank=True)
    concentration_notes = models.TextField(blank=True)
    regulatory_notes = models.TextField(blank=True)
    skin_type_compatibility = models.JSONField(default=dict, blank=True)
    benefit_score = models.FloatField(default=5.0)
    concern_score = models.FloatField(default=1.0)
    evidence_score = models.FloatField(default=7.5)
    is_comedogenic = models.BooleanField(default=False)
    tag_label = models.CharField(max_length=40, blank=True)
    last_reviewed = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["inci_name"]

    def __str__(self):
        return f"{self.common_name} ({self.inci_name})"


class Product(models.Model):
    """Beauty or skincare product with separate raw and verified formula versions."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    brand = models.CharField(max_length=180, db_index=True)
    product_name = models.CharField(max_length=255, db_index=True)
    category = models.CharField(max_length=120, db_index=True)
    barcode = models.CharField(max_length=64, blank=True, db_index=True)
    size_quantity = models.CharField(max_length=80, blank=True)
    price_inr = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    front_label_claims = models.JSONField(default=list, blank=True)
    image = models.ImageField(upload_to="products/front/", null=True, blank=True)
    image_url = models.URLField(blank=True)
    back_image = models.ImageField(upload_to="products/back/", null=True, blank=True)
    ingredient_list = models.TextField(
        blank=True,
        help_text="Original raw ingredient list captured from the product label.",
    )
    verified_ingredient_list = models.TextField(
        blank=True,
        help_text="Normalized and user/admin verified ingredient list for this formula version.",
    )
    formula_version = models.CharField(max_length=50, default="1.0")
    verified = models.BooleanField(default=False)
    usage_instructions = models.TextField(blank=True)
    suitable_for_daily_use = models.BooleanField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["brand", "product_name"]

    def __str__(self):
        return f"{self.brand} - {self.product_name} (v{self.formula_version})"


class ProductIngredient(models.Model):
    """Ordered link between a Product formula and an Ingredient."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="product_ingredients",
    )
    ingredient = models.ForeignKey(
        Ingredient,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="product_links",
    )
    raw_name = models.CharField(max_length=255)
    position = models.PositiveIntegerField()
    concentration = models.CharField(max_length=64, blank=True)

    class Meta:
        ordering = ["position"]
        unique_together = [("product", "position")]

    def __str__(self):
        return f"{self.product.product_name} #{self.position}: {self.raw_name}"


class SavedProduct(models.Model):
    """User's saved personal collection of scanned or viewed products."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_products",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="saved_by_users",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = [("user", "product")]

    def __str__(self):
        return f"{self.user} saved {self.product.product_name}"


class ProductIssueReport(models.Model):
    """Allows users to report incorrect product metadata or outdated ingredients."""

    class IssueType(models.TextChoices):
        WRONG_INGREDIENTS = "wrong_ingredients", "Incorrect ingredient list"
        WRONG_METADATA = "wrong_metadata", "Incorrect brand, name, or category"
        OUTDATED_FORMULA = "outdated_formula", "Product formula changed"
        MISSING_ALLERGEN = "missing_allergen", "Missing allergen or caution info"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REVIEWED = "reviewed", "Under review"
        RESOLVED = "resolved", "Resolved"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="product_issue_reports",
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="issue_reports",
    )
    issue_type = models.CharField(
        max_length=32,
        choices=IssueType.choices,
        default=IssueType.WRONG_INGREDIENTS,
    )
    description = models.TextField()
    suggested_ingredient_list = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Report({self.issue_type}) on {self.product.product_name}"
