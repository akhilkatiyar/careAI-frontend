"""Parses raw INCI ingredient strings and resolves them against the verified Ingredient DB."""

import re
from typing import Any

from catalog.models import Ingredient


_PREFIX_RE = re.compile(r"^\s*(ingredients|composition|key ingredients)\s*:\s*", re.IGNORECASE)
_CONC_RE = re.compile(r"(\d+(?:\.\d+)?\s*%)\b")


def normalize_token(token: str) -> str:
    """Normalizes an ingredient string for matching without discarding essential meaning."""
    cleaned = token.strip().strip("•*-·.")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned


def split_ingredient_list(raw_text: str) -> list[dict[str, Any]]:
    """Splits a cosmetic ingredient list into ordered tokens with optional declared concentration."""
    if not raw_text:
        return []

    text = _PREFIX_RE.sub("", raw_text.strip())
    # Handle comma, semicolon, or newline delimiters while preserving commas inside brackets when possible
    parts = re.split(r"[,;\n]+", text)
    tokens: list[dict[str, Any]] = []
    seen = set()

    for raw_part in parts:
        cleaned = normalize_token(raw_part)
        if not cleaned or len(cleaned) < 2:
            continue

        conc_match = _CONC_RE.search(cleaned)
        concentration = conc_match.group(1) if conc_match else ""
        lookup_name = _CONC_RE.sub("", cleaned).strip(" ()[]")
        lookup_name = re.sub(r"\s+", " ", lookup_name)
        key = lookup_name.lower()
        if not key or key in seen:
            continue
        seen.add(key)

        tokens.append(
            {
                "position": len(tokens) + 1,
                "raw_name": cleaned,
                "lookup_name": lookup_name,
                "concentration": concentration,
            }
        )

    return tokens


def build_ingredient_index() -> dict[str, Ingredient]:
    """Builds an in-memory lookup map of lowercased INCI names, common names, and synonyms."""
    index: dict[str, Ingredient] = {}
    for ingredient in Ingredient.objects.all():
        index[ingredient.inci_name.lower()] = ingredient
        if ingredient.common_name:
            index[ingredient.common_name.lower()] = ingredient
        for syn in ingredient.synonyms or []:
            if isinstance(syn, str) and syn.strip():
                index[syn.strip().lower()] = ingredient
    return index


def resolve_ingredients(raw_text: str) -> list[dict[str, Any]]:
    """Parses raw_text and matches each token to an Ingredient record if present."""
    tokens = split_ingredient_list(raw_text)
    if not tokens:
        return []

    index = build_ingredient_index()
    resolved: list[dict[str, Any]] = []

    for token in tokens:
        lookup = token["lookup_name"].lower()
        matched = index.get(lookup)

        # Fallback substring check for parenthetical INCI variants e.g. "Aqua (Water)"
        if matched is None:
            stripped_parens = re.sub(r"\([^)]*\)", "", lookup).strip()
            if stripped_parens:
                matched = index.get(stripped_parens)

        if matched is None:
            for candidate_key, candidate_obj in index.items():
                if len(candidate_key) >= 5 and candidate_key in lookup:
                    matched = candidate_obj
                    break

        resolved.append(
            {
                **token,
                "ingredient": matched,
            }
        )

    return resolved
