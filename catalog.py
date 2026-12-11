"""Catalog gate. KAI (code-validated) and the Founder are the ONLY writers.

Items come from the product database; their verification state lives in data/catalog_state.json.
 - MIRA only *proposes* specs (schema below)           -> status 'proposed'
 - KAI's validator checks the proposal                 -> 'needs_verification' (waiting for the Founder) or 'rejected'
 - Founder confirms                                    -> spec written, item 'verified'
Agents with read_catalog == 'verified' only ever see verified items.
"""
import json
import re
from datetime import datetime, timezone
from uuid import uuid4

from .agents import AGENTS
from .storage import locked, read_json, write_json_atomic

SPEC_FIELDS = {"capacity_ml": "number", "size_cm": "text", "glaze_name": "text", "material": "text"}
CONFIDENCE = {"high", "medium", "low"}
STATE_FILE = "catalog_state.json"


class CatalogPermissionError(PermissionError):
    pass


def key_of(batch: str, name: str) -> str:
    return f"{batch}::{name}"


def _state():
    return read_json(STATE_FILE, {"items": {}, "proposals": []})


def _base_items():
    data = read_json("glazeli_products_2026.json", {}) or {}
    return data.get("product_summary", [])


def list_items(agent_id: str | None = None, include_unverified: bool | None = None):
    """Catalog view for one agent. Verified-only agents never receive unverified items."""
    perm = AGENTS[agent_id]["permissions"]["read_catalog"] if agent_id in AGENTS else "all"
    if include_unverified is None:
        include_unverified = perm == "all"
    state = _state()
    out = []
    for it in _base_items():
        k = key_of(it["batch"], it["product_name"])
        st = state["items"].get(k, {})
        status = st.get("status", "needs_verification")
        if not include_unverified and status != "verified":
            continue
        out.append({
            "key": k, "batch": it["batch"], "product_name": it["product_name"],
            "unit_count": it.get("unit_count"), "selling_price_min_vnd": it.get("selling_price_min_vnd"),
            "selling_price_max_vnd": it.get("selling_price_max_vnd"), "status_counts": it.get("status_counts"),
            "status": status, "specs": st.get("specs", {}), "verified_at": st.get("verified_at"),
        })
    return out


def context_text(agent_id: str) -> str:
    items = list_items(agent_id)
    perm = AGENTS[agent_id]["permissions"]["read_catalog"]
    head = ("CATALOG (all items, with verification status):" if perm == "all"
            else "CATALOG (VERIFIED items only; anything not listed here is unverified and must not be used):")
    if not items:
        return head + "\n[]  # no verified items yet - say 'CHƯA CÓ THÔNG TIN' instead of guessing"
    return head + "\n" + json.dumps(items, ensure_ascii=False)


def _require_writer(actor: str):
    if actor not in ("kai", "founder"):
        raise CatalogPermissionError(f"{actor.upper()} không có quyền ghi catalog. MIRA chỉ đề xuất qua KAI; chỉ KAI/Founder được ghi.")


# ---------------------------------------------------------------- proposals (MIRA -> KAI -> Founder)

def propose(actor: str, p: dict) -> dict:
    if actor != "mira":
        raise CatalogPermissionError("Chỉ MIRA gửi đề xuất thông số (qua KAI).")
    rec = {"id": uuid4().hex[:10], "status": "proposed", "created_at": datetime.now(timezone.utc).isoformat(),
           "proposed_by": "mira", **{k: p.get(k) for k in ("product_key", "field", "value", "source_url", "quote", "confidence")}}
    with locked():
        st = _state()
        st["proposals"].append(rec)
        write_json_atomic(STATE_FILE, st)
    return rec


def kai_validate(p: dict) -> list[str]:
    """Pure code check — the schema gate every MIRA proposal must pass."""
    errs = []
    keys = {key_of(i["batch"], i["product_name"]) for i in _base_items()}
    if p.get("product_key") not in keys:
        errs.append("product_key không tồn tại trong catalog")
    if p.get("field") not in SPEC_FIELDS:
        errs.append("field phải là một trong: " + ", ".join(SPEC_FIELDS))
    elif SPEC_FIELDS[p["field"]] == "number":
        try:
            if float(str(p.get("value")).replace(",", ".")) <= 0:
                errs.append("value phải là số dương")
        except ValueError:
            errs.append("value phải là số")
    elif not str(p.get("value") or "").strip():
        errs.append("value trống")
    if not re.match(r"^https?://", str(p.get("source_url") or "")):
        errs.append("thiếu source_url (http/https)")
    if len(str(p.get("quote") or "").strip()) < 5:
        errs.append("thiếu đoạn trích (quote) từ nguồn")
    if p.get("confidence") not in CONFIDENCE:
        errs.append("confidence phải là high/medium/low")
    return errs


def kai_review(proposal_id: str) -> dict:
    with locked():
        st = _state()
        p = next((x for x in st["proposals"] if x["id"] == proposal_id), None)
        if not p:
            raise KeyError("Không thấy đề xuất")
        errs = kai_validate(p)
        if p.get("confidence") == "low":
            errs.append("độ tin cậy thấp — cần nguồn tốt hơn")
        p["kai_errors"] = errs
        p["status"] = "rejected" if errs else "needs_verification"
        write_json_atomic(STATE_FILE, st)
        return p


def founder_confirm(proposal_id: str) -> dict:
    with locked():
        st = _state()
        p = next((x for x in st["proposals"] if x["id"] == proposal_id), None)
        if not p:
            raise KeyError("Không thấy đề xuất")
        if p["status"] != "needs_verification":
            raise ValueError("Đề xuất chưa qua KAI hoặc đã bị loại — Founder chỉ xác nhận mục KAI đã kiểm.")
        item = st["items"].setdefault(p["product_key"], {"status": "needs_verification", "specs": {}})
        item.setdefault("specs", {})[p["field"]] = {"value": p["value"], "source_url": p["source_url"]}
        p["status"] = "verified"
        write_json_atomic(STATE_FILE, st)
        return p


def set_item_status(actor: str, key: str, status: str) -> dict:
    _require_writer(actor)
    if status not in ("needs_verification", "verified"):
        raise ValueError("status phải là needs_verification hoặc verified")
    if key not in {key_of(i["batch"], i["product_name"]) for i in _base_items()}:
        raise KeyError("Không thấy sản phẩm")
    with locked():
        st = _state()
        item = st["items"].setdefault(key, {"specs": {}})
        item["status"] = status
        item["verified_at"] = datetime.now(timezone.utc).isoformat() if status == "verified" else None
        item["verified_by"] = actor if status == "verified" else None
        write_json_atomic(STATE_FILE, st)
        return item


def list_proposals(status: str | None = None):
    ps = _state()["proposals"]
    return [p for p in ps if not status or p["status"] == status]
