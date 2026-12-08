# GlowMate / SkinAI — Django Backend

Ingredient-based, transparent, personalized beauty product analyzer backend built with **Django + Django REST Framework** following the *GlowMate / Beauty Product Analyzer App* blueprint and wired to the `skinai` Expo React Native frontend.

## Key Features

- **Authentication & Onboarding Skin Profiles (`users/`)**:
  - Mobile OTP (`POST /api/v1/auth/otp/request/`, `POST /api/v1/auth/otp/verify/`) and Email sign-in (`POST /api/v1/auth/email/`) with JWT tokens (`SimpleJWT`).
  - Persists onboarding questionnaire answers (`gender`, `age`, `skin_type`, `routine`, `sun_exposure`, `skin_concerns`, `ingredient_sensitivities`) via `GET/PATCH /api/v1/profile/skin/`.
- **Verified Product & Ingredient Catalog (`catalog/`)**:
  - Separate raw vs. verified formula versions (`Product`, `Ingredient`, `ProductIngredient`).
  - Plain-English ingredient summaries, INCI names, synonyms, evidence levels, allergens, and risk categories (`beneficial`, `low_concern`, `potential_irritant`, `potential_allergen`, `usage_caution`, `insufficient_info`).
  - Saved personal collections (`POST /api/v1/save-product/`, `GET /api/v1/saved-products/`) and product issue reporting (`POST /api/v1/products/{id}/report-issue/`).
  - Pre-seeded with 22 verified cosmetic ingredients and 9 popular skincare products (`seed_skincare_data`).
- **Scanning, OCR & Deterministic Scoring Engine (`analyzer/`)**:
  - `POST /api/v1/scan-product/`: Accepts product label images, barcodes, or ingredient text. Enforces the front-label-only safeguard (*"Please upload the back label to analyze the ingredients accurately."*). Supports optional Google Cloud Vision (`GOOGLE_CLOUD_VISION_API_KEY`) and OpenAI Vision (`OPENAI_API_KEY`) with built-in Pillow validation + deterministic catalog matching fallback.
  - `POST /api/v1/verify-ingredients/`: Confirms/edits extracted ingredients, builds ordered `ProductIngredient` links, and generates a personalized report.
  - **Transparent 5-factor scoring engine** (`analyzer/services/scoring_engine.py`):
    - Ingredient benefits (30%) + Evidence quality (20%) + Formula suitability (20%) + Potential concerns safety (20%) + Label transparency (10%).
    - Reports overall score (0–10 and 0–100), separate concern score (lower = fewer concerns), confidence level, per-skin-type compatibility, and cosmetic-only disclaimer.
  - `POST /api/v1/compare-products/` & `GET /api/v1/alternatives/{id}/`.

## Quick Start

```powershell
cd h:\SkinApplication\skinai\backend
.\.venv\Scripts\activate
python manage.py migrate
python manage.py seed_skincare_data
python manage.py test
python manage.py runserver 0.0.0.0:8000
```

Interactive OpenAPI / Swagger docs are available at `http://127.0.0.1:8000/api/docs/`.
