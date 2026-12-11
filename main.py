import re
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import BackgroundTasks, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from .agents import AGENTS
from .config import settings
from . import catalog as cat
from .database import (agent_activity, create_task, decide_approval, get_approval, get_task, init_db,
                       list_approvals, list_tasks, usage_by_agent_today, usage_today)
from .workflows import WORKFLOWS
from .orchestrator import execute_demo_task, execute_request
from .storage import locked, read_json, write_json_atomic

import mimetypes
mimetypes.add_type("text/javascript", ".js")  # Windows registry can map .js to text/plain, which blocks ES modules

STATIC_DIR = Path(__file__).parent / "static"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Glazeli AI Core", version="0.2.0",
              description="Local multi-agent AI core for Glazeli Ceramics", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.middleware("http")
async def no_cache(request, call_next):
    """Local dev app: never let the browser reuse stale JS/HTML after an update."""
    resp = await call_next(request)
    if request.url.path == "/" or request.url.path.startswith("/static/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


class ProductBatchItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_name: str = Field(min_length=1, max_length=200)
    quantity_received: int | None = Field(default=None, ge=0)
    unit: str = Field(default="cái", max_length=30)
    unit_cost_vnd: int | None = Field(default=None, ge=0)
    listed_price_vnd: int | None = Field(default=None, ge=0)
    actual_sale_price_vnd: int | None = Field(default=None, ge=0)
    specification: str | None = Field(default=None, max_length=500)
    condition: str | None = Field(default=None, max_length=300)
    defect_notes: str | None = Field(default=None, max_length=1000)
    image_refs: list[str] = Field(default_factory=list)
    notes: str | None = Field(default=None, max_length=1000)

class ProductBatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    batch_name: str = Field(min_length=1, max_length=200)
    received_date: str | None = Field(default=None, max_length=30)
    supplier_or_source: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=2000)
    items: list[ProductBatchItem] = Field(min_length=1, max_length=500)

class TaskRequest(BaseModel):
    request: str = Field(min_length=5, max_length=12000)
    # Optional: the Founder named the responsible agent ("MIRA: ..."). Without this the
    # prefix was stripped by the UI and the backend guessed the agent from keywords.
    agent: Literal["mira", "kai", "lumi", "pip", "nova", "zen", "vera", "kino"] | None = None
    workflow: str | None = None

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "Glazeli AI Core",
        "api_key_configured": settings.has_api_key,
        "web_search": bool(settings.enable_web_search),
        "demo_mode": bool(settings.demo_mode),
        "mode": "demo" if settings.demo_mode else "live",
        "model": settings.openai_model
    }

@app.get("/api/agents")
def agents():
    return [
        {"id": key, "name": v["name"], "department": v["department"], "description": v["description"],
         "permissions": v["permissions"], "must_not": v["must_not"]}
        for key, v in AGENTS.items()
    ]


@app.get("/api/workflows")
def workflows():
    return WORKFLOWS


@app.get("/api/usage")
def usage():
    calls, tokens = usage_today()
    return {"calls_today": calls, "tokens_today": tokens, "daily_call_limit": settings.max_daily_api_calls,
            "by_agent": usage_by_agent_today()}


def _json_or_404(name: str, detail: str):
    try:
        data = read_json(name)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    if data is None:
        raise HTTPException(status_code=404, detail=detail)
    return data


@app.get("/api/products")
def product_database():
    return _json_or_404("glazeli_products_2026.json", "Chưa import Product Database")


@app.get("/api/brand-memory")
def get_brand_memory():
    return _json_or_404("brand_memory.json", "Chưa có Brand Memory")


@app.get("/api/content-library")
def get_content_library():
    return _json_or_404("content_library.json", "Chưa có Content Library")


@app.get("/api/stock-overrides")
def get_stock_overrides():
    return _json_or_404("stock_overrides.json", "Chưa có stock overrides")


@app.get("/api/task-templates")
def get_task_templates():
    """Suggested tasks shown as chips in the Founder Desk."""
    return _json_or_404("task_templates.json", "Chưa có task gợi ý")


@app.get("/api/product-batches")
def list_product_batches():
    return read_json("pending_product_batches.json", {"batches": []})


@app.post("/api/product-batches")
def submit_product_batch(body: ProductBatchRequest):
    """Save a new delivery as a draft; it does not change official stock."""
    batch = body.model_dump()
    batch.update({
        "batch_id": str(uuid4()),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "pending_founder_review",
        "stock_effect": "none_until_founder_approval",
    })
    with locked():  # read-modify-write must not interleave between requests
        store = read_json("pending_product_batches.json", {"batches": []})
        store.setdefault("batches", []).append(batch)
        write_json_atomic("pending_product_batches.json", store)
    return {"message": "Đã lưu batch chờ Founder kiểm tra; chưa cập nhật tồn kho chính thức.", "batch": batch}


@app.get("/api/tasks")
def tasks(limit: int = Query(30, ge=1, le=200), include_subtasks: bool = False):
    return list_tasks(limit, include_subtasks)


@app.get("/api/tasks/{task_id}")
def task_detail(task_id: int):
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Không tìm thấy nhiệm vụ")
    return task


@app.get("/api/agents/{agent_id}/activity")
def agent_history(agent_id: str, limit: int = Query(10, ge=1, le=50)):
    agent_id = agent_id.lower()
    if agent_id == "glia":  # GLIA coordinates every task but has no subtasks of its own
        items = list_tasks(limit)
        return {"agent_id": "glia", "total": len(items), "items": [
            {"task_id": t["id"], "task_title": t["title"], "status": t["status"],
             "duration_seconds": t["duration_seconds"], "created_at": t["created_at"]} for t in items]}
    if agent_id not in AGENTS:
        raise HTTPException(status_code=404, detail="Agent không tồn tại")
    return agent_activity(agent_id, limit)


def _title_from(text: str) -> str:
    one_line = re.sub(r"\s+", " ", text).strip()  # was .replace("\\n", " "): matched a literal backslash-n, never a newline
    return (one_line[:90] + ("…" if len(one_line) > 90 else "")) or "Nhiệm vụ Glazeli"


@app.post("/api/tasks")
def create_and_run_task(body: TaskRequest, background_tasks: BackgroundTasks):
    request = body.request.strip()
    if not settings.demo_mode and not settings.has_api_key:
        raise HTTPException(status_code=400, detail="Live AI Mode đang bật nhưng chưa có OPENAI_API_KEY thật trong .env.")
    task_id = create_task(_title_from(request), request, body.agent, body.workflow)
    # Both modes now run in the background and return immediately, so the UI can show
    # live progress. (Live mode used to block this request for minutes.)
    if settings.demo_mode:
        background_tasks.add_task(execute_demo_task, task_id, request, body.agent, body.workflow)
    else:
        background_tasks.add_task(execute_request, task_id, request, body.agent, body.workflow)
    return get_task(task_id)


# ---------------------------------------------------------------- approvals: the only way out of the system

class DecisionBody(BaseModel):
    decision: Literal["approve", "revise", "reject"]
    note: str | None = Field(default=None, max_length=2000)


@app.get("/api/approvals")
def approvals(status: str | None = None):
    return list_approvals(status)


@app.post("/api/approvals/{approval_id}/decision")
def decide(approval_id: int, body: DecisionBody, background_tasks: BackgroundTasks):
    a = get_approval(approval_id)
    if not a:
        raise HTTPException(404, "Không thấy mục duyệt")
    if a["status"] not in ("pending", "blocked"):
        raise HTTPException(409, "Mục này đã được xử lý")
    if body.decision == "approve":
        if a["vera_verdict"] != "PASS":
            raise HTTPException(409, "VERA chưa cho PASS — không thể duyệt. Bấm Sửa để gửi lại người viết.")
        decide_approval(approval_id, "approved", body.note)
        # NOTE: no publisher yet — 'approved' only marks it ready; nothing is sent from here.
        return {"status": "approved", "note": "Đã duyệt. Chưa có Publisher nên hệ thống không tự đăng/gửi."}
    if body.decision == "reject":
        decide_approval(approval_id, "rejected", body.note)
        return {"status": "rejected"}
    # revise: send VERA's reasons + the Founder's note back to the WRITER (VERA never fixes anything)
    feedback = (f"Sửa bản nháp của bạn theo phản hồi.\n\nBẢN NHÁP CŨ:\n{a['content']}\n\nPHẢN HỒI CỦA VERA:\n{a['vera_notes']}"
                + (f"\n\nGHI CHÚ CỦA FOUNDER:\n{body.note}" if body.note else ""))
    decide_approval(approval_id, "revision", body.note)
    tid = create_task(f"Sửa bản nháp #{approval_id} ({a['author_agent'].upper()})", feedback, a["author_agent"])
    runner = execute_demo_task if settings.demo_mode else execute_request
    background_tasks.add_task(runner, tid, feedback, a["author_agent"], None)
    return {"status": "revision", "new_task_id": tid}


# ---------------------------------------------------------------- catalog (KAI/Founder write; everyone else read-only)

@app.get("/api/catalog")
def catalog_view(as_agent: str | None = Query(None, alias="as")):
    if as_agent and as_agent not in AGENTS:
        raise HTTPException(404, "Agent không tồn tại")
    return cat.list_items(as_agent)


class ProposalBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    proposed_by: str
    product_key: str
    field: str
    value: str
    source_url: str
    quote: str
    confidence: str


@app.post("/api/catalog/proposals")
def propose(body: ProposalBody):
    try:
        return cat.propose(body.proposed_by.lower(), body.model_dump())
    except cat.CatalogPermissionError as exc:
        raise HTTPException(403, str(exc))


@app.get("/api/catalog/proposals")
def proposals(status: str | None = None):
    return cat.list_proposals(status)


@app.post("/api/catalog/proposals/{pid}/kai-review")
def kai_review(pid: str):
    try:
        return cat.kai_review(pid)
    except KeyError as exc:
        raise HTTPException(404, str(exc))


@app.post("/api/catalog/proposals/{pid}/founder-confirm")
def founder_confirm(pid: str):
    try:
        return cat.founder_confirm(pid)
    except KeyError as exc:
        raise HTTPException(404, str(exc))
    except ValueError as exc:
        raise HTTPException(409, str(exc))


class ItemStatusBody(BaseModel):
    actor: str
    status: Literal["needs_verification", "verified"]


@app.post("/api/catalog/items/status")
def item_status(key: str, body: ItemStatusBody):
    try:
        return cat.set_item_status(body.actor.lower(), key, body.status)
    except cat.CatalogPermissionError as exc:
        raise HTTPException(403, str(exc))
    except KeyError as exc:
        raise HTTPException(404, str(exc))


@app.get("/", response_class=HTMLResponse)
def home():
    return (STATIC_DIR / "index.html").read_text(encoding="utf-8")


# ---------------------------------------------------------------- character accounts & live multiplayer sync
ACCOUNTS_FILE = Path(__file__).resolve().parent.parent / "data" / "character_accounts.json"


def _load_accounts() -> dict:
    data = read_json("character_accounts.json", {})
    return data if isinstance(data, dict) else {}


class LoginReq(BaseModel):
    username: str
    pin: str


@app.get("/api/auth/accounts")
def auth_accounts():
    accs = _load_accounts()
    return [{"agent_id": k, "username": v.get("username", k), "display_name": v.get("display_name", k.upper()), "role": v.get("role", "")} for k, v in accs.items()]


@app.post("/api/auth/login")
def auth_login(body: LoginReq):
    u = body.username.strip().lower()
    p = body.pin.strip()
    for aid, info in _load_accounts().items():
        if u in (info.get("username", "").lower(), info.get("display_name", "").lower(), aid.lower()) and str(info.get("pin", "")) == p:
            return {"ok": True, "agent_id": aid, "display_name": info.get("display_name", aid.upper()), "role": info.get("role", "")}
    raise HTTPException(401, "Sai tên đăng nhập hoặc mã PIN")


class _OfficeHub:
    def __init__(self):
        self.clients: set[WebSocket] = set()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.clients.add(ws)

    def disconnect(self, ws: WebSocket):
        self.clients.discard(ws)

    async def broadcast(self, msg: dict, sender: WebSocket):
        dead = []
        for c in list(self.clients):
            if c is sender:
                continue
            try:
                await c.send_json(msg)
            except Exception:
                dead.append(c)
        for c in dead:
            self.clients.discard(c)


_office_hub = _OfficeHub()


@app.websocket("/ws/office")
async def office_ws(ws: WebSocket):
    await _office_hub.connect(ws)
    try:
        while True:
            data = await ws.receive_json()
            if isinstance(data, dict) and data.get("type") in ("move", "say"):
                await _office_hub.broadcast(data, ws)
    except WebSocketDisconnect:
        _office_hub.disconnect(ws)
    except Exception:
        _office_hub.disconnect(ws)
