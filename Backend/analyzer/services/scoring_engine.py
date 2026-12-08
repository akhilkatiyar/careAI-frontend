"""Deterministic, transparent 5-factor formula scoring engine.

Architecture rule: The backend calculates all scores deterministically from verified
ingredient profiles and transparent weights — never randomly or via unconstrained LLM guesses.
"""

from typing import Any

from catalog.models import Ingredient, Product, ProductIngredient
from users.models import UserSkinProfile

ANALYSIS_VERSION = "1.0.0"

FACTOR_WEIGHTS = {
    "ingredient_benefits": 30,
    "evidence_quality": 20,
    "formula_suitability": 20,
    "potential_concerns": 20,
    "label_transparency": 10,
}

DISCLAIMER_TEXT = (
    "Cosmetic suitability information only — not medical diagnosis or treatment. "
    "Ingredient risk depends on concentration, formulation, frequency of use, and "
    "individual skin sensitivity. Consult a dermatologist for persistent or severe skin issues."
)

SUPPORTED_SKIN_TYPES = ("normal", "dry", "oily", "combination", "sensitive", "acne_prone")
SKIN_TYPE_LABELS = {
    "normal": "Normal",
    "dry": "Dry",
    "oily": "Oily",
    "combination": "Combination",
    "sensitive": "Sensitive",
    "acne_prone": "Acne-prone",
}


def _format_list(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    if len(items) == 2:
        return f"{items[0]} and {items[1]}"
    return f"{', '.join(items[:-1])}, and {items[-1]}"


def _clamp(value: float, low: float = 0.0, high: float = 10.0) -> float:
    return max(low, min(high, value))


def _verdict_from_score(score: float) -> str:
    if score >= 8.5:
        return "EXCELLENT"
    if score >= 6.3:
        return "GOOD"
    if score >= 4.5:
        return "FAIR"
    return "CAUTION"


def _compatibility_label(status: str) -> str:
    mapping = {
        "beneficial": "Potentially suitable",
        "suitable": "Potentially suitable",
        "neutral": "Generally suitable",
        "caution": "Use with caution",
        "avoid": "Not recommended for this skin type",
    }
    return mapping.get(status, "May depend on individual tolerance")


def _build_detailed_summary(
    *,
    product: Product,
    benefits_list: list[dict[str, Any]],
    concerns_list: list[dict[str, Any]],
    suitable_skin_types: list[str],
    caution_skin_types: list[str],
    active_skin_type: str,
    skin_compatibility: dict[str, str],
) -> str:
    """Builds a detailed, plain-English skin-type and formula summary without repeating ratings."""
    category_label = (product.category or "personal care product").lower()
    sentences: list[str] = []

    # 1. What the formula focuses on
    if benefits_list:
        top_names = _format_list([b["name"] for b in benefits_list[:4]])
        tags = {str(b.get("tag") or "").lower() for b in benefits_list}
        role_phrases = []
        if "hydrating" in tags:
            role_phrases.append("hydrate the skin")
        if "barrier" in tags:
            role_phrases.append("support the skin barrier")
        if "soothing" in tags:
            role_phrases.append("calm irritation")
        if "antioxidant" in tags:
            role_phrases.append("provide antioxidant protection")
        if "balancing" in tags:
            role_phrases.append("help balance excess oil")
        if "uv filter" in tags:
            role_phrases.append("help protect against UV exposure")
        role_text = (
            f" to {_format_list(role_phrases)}"
            if role_phrases
            else " to nourish and condition the skin"
        )
        sentences.append(
            f"This {category_label} includes beneficial ingredients such as {top_names}{role_text}."
        )
    else:
        sentences.append(
            f"This {category_label} primarily uses standard base and texture-supporting ingredients."
        )

    # 2. Who can use it and who should be careful
    if suitable_skin_types and not caution_skin_types:
        sentences.append(
            f"It is gentle enough for {_format_list(suitable_skin_types)} skin types, with no common fragrance or harsh drying-alcohol triggers flagged."
        )
    elif suitable_skin_types and caution_skin_types:
        caution_names = _format_list([c["name"] for c in concerns_list[:3]])
        sentences.append(
            f"It works best for {_format_list(suitable_skin_types)} skin. "
            f"If you have {_format_list(caution_skin_types)} skin, use caution or patch test first because it contains {caution_names}, which can feel irritating depending on concentration and individual sensitivity."
        )
    else:
        caution_names = _format_list([c["name"] for c in concerns_list[:3]])
        sentences.append(
            f"Use with caution across skin types ({_format_list(caution_skin_types)}) because ingredients like {caution_names} may cause dryness or sensitivity."
        )

    # 3. Personalized profile + practical usage tip
    if active_skin_type != "general":
        active_label = SKIN_TYPE_LABELS.get(
            active_skin_type, active_skin_type.replace("_", " ")
        )
        compat = skin_compatibility.get(
            active_skin_type, "Review individual ingredients before regular use"
        )
        sentences.append(
            f"For your {active_label.lower()} skin profile, this formula is rated as: {compat.lower()}."
        )

    has_strong_active = any(
        any(k in c["name"].lower() for k in ("salicylic", "glycolic", "retinol"))
        for c in concerns_list
    )
    if product.suitable_for_daily_use is False or has_strong_active:
        sentences.append(
            "Because it contains active exfoliating or renewal ingredients, start 2 to 3 times a week and pair with daily sunscreen."
        )
    elif product.usage_instructions:
        sentences.append(f"How to use: {product.usage_instructions}")

    return " ".join(sentences)


def _extract_profile_context(
    skin_profile: UserSkinProfile | None,
    skin_type_override: str | None = None,
    routine_override: str | None = None,
    sun_exposure_override: str | None = None,
    age_override: int | None = None,
) -> dict[str, Any]:
    if skin_profile is not None:
        return {
            "skin_type": skin_type_override or skin_profile.skin_type or "general",
            "age": age_override if age_override is not None else skin_profile.age,
            "routine": routine_override or skin_profile.routine,
            "sun_exposure": sun_exposure_override or skin_profile.sun_exposure,
            "sensitivities": [s.lower() for s in (skin_profile.ingredient_sensitivities or [])],
            "concerns": [c.lower() for c in (skin_profile.skin_concerns or [])],
        }
    return {
        "skin_type": skin_type_override or "general",
        "age": age_override,
        "routine": routine_override,
        "sun_exposure": sun_exposure_override,
        "sensitivities": [],
        "concerns": [],
    }


def compute_product_analysis(
    product: Product,
    skin_profile: UserSkinProfile | None = None,
    skin_type_override: str | None = None,
    routine_override: str | None = None,
    sun_exposure_override: str | None = None,
    age_override: int | None = None,
) -> dict[str, Any]:
    """Computes transparent sub-scores, overall rating, compatibility, and plain-English report."""
    ctx = _extract_profile_context(
        skin_profile,
        skin_type_override=skin_type_override,
        routine_override=routine_override,
        sun_exposure_override=sun_exposure_override,
        age_override=age_override,
    )
    active_skin_type = ctx["skin_type"]

    links = list(
        ProductIngredient.objects.filter(product=product)
        .select_related("ingredient")
        .order_by("position")
    )

    total_count = len(links)
    matched_links = [link for link in links if link.ingredient is not None]
    matched_count = len(matched_links)
    unknown_links = [link for link in links if link.ingredient is None]

    benefits_list: list[dict[str, Any]] = []
    concerns_list: list[dict[str, Any]] = []
    low_concern_list: list[dict[str, Any]] = []
    unknown_list: list[dict[str, Any]] = []

    benefit_scores: list[float] = []
    evidence_scores: list[float] = []
    concern_penalties: list[float] = []
    suitability_adjustments: list[float] = []

    # Per-skin-type aggregate compatibility tracker
    skin_compat_scores: dict[str, list[str]] = {st: [] for st in SUPPORTED_SKIN_TYPES}

    for link in links:
        ing = link.ingredient
        if ing is None:
            unknown_list.append(
                {
                    "name": link.raw_name,
                    "position": link.position,
                    "risk_category": Ingredient.RiskCategory.INSUFFICIENT_INFO,
                    "reason": "Not yet mapped in our verified ingredient database; review packaging.",
                }
            )
            continue

        # Positional weighting: top ingredients carry slightly more formula influence
        pos_weight = 1.25 if link.position <= 5 else (1.0 if link.position <= 12 else 0.75)

        evidence_scores.append(ing.evidence_score)

        # Evaluate compatibility across supported skin types
        compat_map = ing.skin_type_compatibility or {}
        for st in SUPPORTED_SKIN_TYPES:
            if st in compat_map:
                skin_compat_scores[st].append(compat_map[st])

        plain_benefit = (ing.benefits[0] if ing.benefits else ing.plain_english_summary) or ing.function
        plain_concern = (ing.concerns[0] if ing.concerns else ing.plain_english_summary) or (
            "May cause sensitivity depending on concentration and individual skin."
        )

        # Personal sensitivity check
        user_sensitive_match = any(
            sens in ing.inci_name.lower()
            or sens in ing.common_name.lower()
            or any(sens in a.lower() for a in (ing.known_allergens or []))
            for sens in ctx["sensitivities"]
        )

        if ing.risk_category == Ingredient.RiskCategory.BENEFICIAL:
            benefit_scores.append(ing.benefit_score * pos_weight)
            benefits_list.append(
                {
                    "id": str(ing.id),
                    "ingredient": ing.common_name,
                    "name": ing.common_name,
                    "inci_name": ing.inci_name,
                    "tag": ing.tag_label or ing.ingredient_category or "BENEFICIAL",
                    "risk_category": ing.risk_category,
                    "evidence_level": ing.get_evidence_level_display(),
                    "reason": plain_benefit,
                    "description": plain_benefit,
                    "position": link.position,
                }
            )
        elif ing.risk_category in (
            Ingredient.RiskCategory.POTENTIAL_IRRITANT,
            Ingredient.RiskCategory.POTENTIAL_ALLERGEN,
            Ingredient.RiskCategory.USAGE_CAUTION,
        ):
            penalty = ing.concern_score * pos_weight
            if user_sensitive_match:
                penalty += 2.0
            concern_penalties.append(penalty)
            concerns_list.append(
                {
                    "id": str(ing.id),
                    "ingredient": ing.common_name,
                    "name": ing.common_name,
                    "inci_name": ing.inci_name,
                    "tag": ing.tag_label or "CAUTION",
                    "risk_category": ing.risk_category,
                    "evidence_level": ing.get_evidence_level_display(),
                    "reason": plain_concern,
                    "description": plain_concern,
                    "known_allergens": ing.known_allergens,
                    "position": link.position,
                }
            )
        else:
            # Low concern / base ingredient
            benefit_scores.append(max(4.5, ing.benefit_score * 0.6))
            low_concern_list.append(
                {
                    "id": str(ing.id),
                    "ingredient": ing.common_name,
                    "name": ing.common_name,
                    "inci_name": ing.inci_name,
                    "risk_category": ing.risk_category,
                    "reason": ing.plain_english_summary or ing.function,
                    "position": link.position,
                }
            )

        # Suitability impact for active skin type
        if active_skin_type in compat_map:
            status = compat_map[active_skin_type]
            if status == "beneficial":
                suitability_adjustments.append(1.0)
            elif status == "caution":
                suitability_adjustments.append(-1.4)
            elif status == "avoid":
                suitability_adjustments.append(-2.5)
        if active_skin_type in ("oily", "acne_prone") and ing.is_comedogenic:
            suitability_adjustments.append(-1.5)
        if user_sensitive_match:
            suitability_adjustments.append(-2.5)

    # Calculate 5 factors (0..10 each)
    if benefit_scores:
        raw_benefit = sum(benefit_scores) / len(benefit_scores)
        beneficial_bonus = min(1.5, len(benefits_list) * 0.35)
        factor_benefit = _clamp(raw_benefit + beneficial_bonus, 3.0, 9.8)
    else:
        factor_benefit = 5.0

    factor_evidence = (
        _clamp(sum(evidence_scores) / len(evidence_scores), 4.0, 9.5)
        if evidence_scores
        else 5.0
    )

    if concern_penalties:
        avg_penalty = sum(concern_penalties) / max(1, len(links) * 0.25)
        raw_concern_level = _clamp(avg_penalty, 1.0, 9.5)
    else:
        raw_concern_level = 1.5

    # Concern safety score (higher = safer/fewer concerns) feeds the overall weighted rating
    factor_concern_safety = _clamp(10.0 - raw_concern_level, 1.0, 9.5)

    # Formula suitability
    base_suitability = 7.6
    if suitability_adjustments:
        base_suitability += sum(suitability_adjustments) * 0.6
    if ctx["routine"] == "none" and len(concerns_list) >= 3:
        base_suitability -= 0.6
    factor_suitability = _clamp(base_suitability, 2.0, 9.6)

    # Label transparency
    match_ratio = (matched_count / total_count) if total_count > 0 else 0.0
    transparency = 5.5 + (match_ratio * 3.5)
    if product.verified:
        transparency += 0.6
    if product.usage_instructions:
        transparency += 0.4
    factor_transparency = _clamp(transparency, 3.0, 10.0)

    overall_score = round(
        (
            factor_benefit * FACTOR_WEIGHTS["ingredient_benefits"]
            + factor_evidence * FACTOR_WEIGHTS["evidence_quality"]
            + factor_suitability * FACTOR_WEIGHTS["formula_suitability"]
            + factor_concern_safety * FACTOR_WEIGHTS["potential_concerns"]
            + factor_transparency * FACTOR_WEIGHTS["label_transparency"]
        )
        / 100.0,
        1,
    )
    overall_score_100 = int(round(overall_score * 10))
    verdict_label = _verdict_from_score(overall_score)
    concern_score = round(raw_concern_level, 1)

    # Confidence calculation
    confidence_val = (match_ratio * 0.75) + (0.25 if product.verified else 0.1)
    if total_count == 0:
        confidence_val = 0.2
    confidence_val = round(_clamp(confidence_val, 0.1, 0.99), 2)
    if confidence_val >= 0.8:
        confidence_label = "High"
    elif confidence_val >= 0.55:
        confidence_label = "Medium"
    else:
        confidence_label = "Low"

    # Build per-skin-type compatibility preview
    skin_compatibility: dict[str, str] = {}
    suitable_skin_types: list[str] = []
    caution_skin_types: list[str] = []
    for st in SUPPORTED_SKIN_TYPES:
        statuses = skin_compat_scores[st]
        if "avoid" in statuses:
            skin_compatibility[st] = _compatibility_label("avoid")
            caution_skin_types.append(SKIN_TYPE_LABELS[st])
        elif "caution" in statuses:
            skin_compatibility[st] = _compatibility_label("caution")
            caution_skin_types.append(SKIN_TYPE_LABELS[st])
        elif "beneficial" in statuses:
            skin_compatibility[st] = _compatibility_label("beneficial")
            suitable_skin_types.append(SKIN_TYPE_LABELS[st])
        else:
            skin_compatibility[st] = _compatibility_label("neutral")
            suitable_skin_types.append(SKIN_TYPE_LABELS[st])

    personalized_note = (
        f"For your {SKIN_TYPE_LABELS.get(active_skin_type, active_skin_type.replace('_', ' '))} skin profile: "
        f"{skin_compatibility.get(active_skin_type, 'Review individual ingredients before daily use')}."
        if active_skin_type != "general"
        else ""
    )

    summary = _build_detailed_summary(
        product=product,
        benefits_list=benefits_list,
        concerns_list=concerns_list,
        suitable_skin_types=suitable_skin_types,
        caution_skin_types=caution_skin_types,
        active_skin_type=active_skin_type,
        skin_compatibility=skin_compatibility,
    )

    score_breakdown = [
        {
            "factor": "Ingredient benefits",
            "score": round(factor_benefit, 1),
            "weight_percent": FACTOR_WEIGHTS["ingredient_benefits"],
        },
        {
            "factor": "Evidence quality",
            "score": round(factor_evidence, 1),
            "weight_percent": FACTOR_WEIGHTS["evidence_quality"],
        },
        {
            "factor": "Formula suitability",
            "score": round(factor_suitability, 1),
            "weight_percent": FACTOR_WEIGHTS["formula_suitability"],
        },
        {
            "factor": "Potential concerns (safety)",
            "score": round(factor_concern_safety, 1),
            "weight_percent": FACTOR_WEIGHTS["potential_concerns"],
        },
        {
            "factor": "Label transparency",
            "score": round(factor_transparency, 1),
            "weight_percent": FACTOR_WEIGHTS["label_transparency"],
        },
    ]

    report_payload = {
        "product": {
            "id": str(product.id),
            "name": product.product_name,
            "brand": product.brand,
            "category": product.category,
            "size_quantity": product.size_quantity,
            "formula_version": product.formula_version,
            "verified": product.verified,
            "price_inr": float(product.price_inr) if product.price_inr is not None else None,
            "usage_instructions": product.usage_instructions,
            "suitable_for_daily_use": product.suitable_for_daily_use,
        },
        "analysis": {
            "rating": overall_score,
            "rating_out_of_100": overall_score_100,
            "verdict": verdict_label,
            "benefit_score": round(factor_benefit, 1),
            "concern_score": concern_score,
            "confidence": confidence_label,
            "confidence_score": confidence_val,
            "analysis_version": ANALYSIS_VERSION,
            "skin_type_evaluated": active_skin_type,
        },
        "score_breakdown": score_breakdown,
        "benefits": benefits_list,
        "concerns": concerns_list,
        "low_concern_ingredients": low_concern_list,
        "insufficient_info_ingredients": unknown_list,
        "skin_compatibility": skin_compatibility,
        "suitable_skin_types": suitable_skin_types,
        "caution_skin_types": caution_skin_types,
        "personalized_guidance": personalized_note,
        "summary": summary,
        "disclaimer": DISCLAIMER_TEXT,
        # Frontend convenience fields matching existing IngredientReport.js contract
        "productName": product.product_name,
        "brand": product.brand,
        "category": product.category,
        "beneficialIngredients": [
            {"name": b["name"], "description": b["description"], "tag": b["tag"]}
            for b in benefits_list
        ],
        "cautionIngredients": [
            {"name": c["name"], "description": c["description"], "tag": c["tag"]}
            for c in concerns_list
        ],
    }

    return {
        "overall_score": overall_score,
        "overall_score_100": overall_score_100,
        "verdict_label": verdict_label,
        "benefit_score": round(factor_benefit, 1),
        "evidence_score": round(factor_evidence, 1),
        "suitability_score": round(factor_suitability, 1),
        "concern_safety_score": round(factor_concern_safety, 1),
        "transparency_score": round(factor_transparency, 1),
        "concern_score": concern_score,
        "confidence_score": confidence_val,
        "confidence_label": confidence_label,
        "skin_type_snapshot": active_skin_type,
        "report_payload": report_payload,
    }
