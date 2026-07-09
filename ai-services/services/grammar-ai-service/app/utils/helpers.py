from __future__ import annotations

import json
import re
from typing import Any


def clean(text: Any | None) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip()


def normalize_json_payload(content: Any) -> dict[str, Any] | None:
    if isinstance(content, dict):
        return content
    text = clean(content)
    if not text:
        return None
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        pass
    match = re.search(r"\{.*\}", text, flags=re.DOTALL)
    if not match:
        return None
    try:
        parsed = json.loads(match.group(0))
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None
