"""Runs a fixed workflow as a pipeline of agents. Same code path for Demo and Live mode;
only the step runner differs (Demo never calls OpenAI)."""
import json
import re
import threading
import time
from datetime import datetime, timezone

from . import catalog
from .agents import AGENTS, GATED_WRITERS, extract_json, run_agent
from .config import settings
from .database import (create_approval, create_subtask, list_approvals, list_tasks,
                       update_subtask, update_task)
from .storage import read_json
from .workflows import WORKFLOWS, route

_live_slots = threading.BoundedSemaphore(max(1, settings.max_concurrent_live_tasks))


def _now():
    return datetime.now(timezone.utc)


def _title_from(text: str, limit: int = 90) -> str:
    one = re.sub(r"\s+", " ", text).strip()
    return one[:limit] + ("…" if len(one) > limit else "")


# ---------------------------------------------------------------- context (what each agent is allowed to see)

def brand_context() -> str:
    parts = []
    for fn, label in [("brand_memory.json", "BRAND MEMORY"), ("content_library.json", "CONTENT LIBRARY"),
                      ("stock_overrides.json", "FOUNDER-CONFIRMED STOCK OVERRIDES")]:
        data = read_json(fn)
        if data is not None:
            parts.append(label + ":\n" + json.dumps(data, ensure_ascii=False))
    return "\n\n".join(parts)


def digest_context() -> str:
    pend = list_approvals("pending") + list_approvals("blocked")
    recent = list_tasks(15)
    return ("APPROVAL QUEUE:\n" + json.dumps([{k: a[k] for k in ("id", "author_agent", "vera_verdict", "status")} for a in pend], ensure_ascii=False)
            + "\n\nRECENT TASKS:\n" + json.dumps([{k: t[k] for k in ("id", "title", "status", "error")} for t in recent], ensure_ascii=False))


def context_for(agent_id: str) -> str:
    ctx = brand_context() + "\n\n" + catalog.context_text(agent_id)     # catalog is filtered per agent permission
    if agent_id == "glia":
        ctx += "\n\n" + digest_context()
    return "Thông tin nền Glazeli (cần xác minh nếu có thay đổi):\n" + ctx


# ---------------------------------------------------------------- step runners

def _live_runner(agent_id, instruction, context):
    return run_agent(agent_id, instruction, context)


_DEMO = {
    "glia": "Demo: tổng hợp việc đã chạy, mục đang chờ duyệt và dữ liệu còn thiếu cho Founder.",
    "mira": "Demo: lập danh sách thông số cần tra (dung tích, kích thước) kèm nguồn/trích dẫn/độ tin cậy theo schema. Chưa tra web ở Demo Mode.",
    "kai": "Demo: kiểm tra đề xuất của MIRA theo schema; mục đạt được đánh dấu needs_verification chờ Founder xác nhận. KAI không tự đổi giá.",
    "lumi": "Demo: BRIEF cho PIP — mục tiêu, sản phẩm đã verified, kênh, góc tiếp cận. Chưa phải caption hoàn chỉnh.",
    "pip": "Demo: caption IG/TikTok/FB, hook, chữ hiện trên video, shot list, hashtag (chỉ dùng dữ liệu verified).\nCLAIMS: (liệt kê giá/thông số đã dùng)",
    "kino": 'Demo: kịch bản dựng JSON {"template":"reel_9x16_basic","shots":"theo brief PIP","on_video_text":"(giữ nguyên chữ của PIP)"}',
    "zen": "Demo: phân loại tin nhắn, soạn trả lời theo dữ liệu verified; ca custom/khiếu nại chuyển Founder.",
    "nova": "Demo: cần số liệu reach, saves, DM, đơn hàng; nếu ít dữ liệu sẽ ghi rõ 'CHƯA ĐỦ DỮ LIỆU'.",
}


def _demo_runner(agent_id, instruction, context):
    time.sleep(1.4)
    if agent_id == "vera":
        # Demo rule that mirrors the real one: a draft with unfilled [placeholders] must FAIL.
        body = re.sub(r"(?m)^\[[A-Z]+\]$", "", instruction)   # ignore the [PIP]/[ZEN] header lines
        if re.search(r"\[[^\]\n]+\]", body):
            return "VERDICT: FAIL\n- [placeholder] bản nháp còn phần [..] chưa điền → người viết phải sửa (VERA không tự sửa)."
        return "VERDICT: PASS\n- Demo: không phát hiện lệch giá/thông số/tên men so với catalog verified."
    return _DEMO[agent_id]


# ---------------------------------------------------------------- the pipeline

def _step_instruction(agent_id, request, prior, workflow):
    if agent_id == "vera":
        drafts = "\n\n".join(f"[{a.upper()}]\n{o}" for a, o in prior if a in GATED_WRITERS) or request  # VERA asked directly: the draft is in the request
        return "Kiểm duyệt các bản nháp sau, đối chiếu catalog verified:\n\n" + drafts + "\n\nYÊU CẦU GỐC CỦA FOUNDER:\n" + request
    text = request
    if prior:
        text += "\n\nKẾT QUẢ BƯỚC TRƯỚC:\n" + "\n\n".join(f"[{a.upper()}]\n{o}" for a, o in prior)
    return text


def run_pipeline(task_id: int, request: str, agent_hint=None, workflow=None, demo=False):
    started = _now()
    runner = _demo_runner if demo else _live_runner
    sub_ids = {}
    try:
        update_task(task_id, status="planning", started_at=started.isoformat())
        if demo:
            time.sleep(0.8)
        wf, steps = route(request, agent_hint, workflow)
        update_task(task_id, workflow=wf, status="working")
        for i, a in enumerate(steps):
            sub_ids[i] = create_subtask(task_id, a, f"{a.upper()} · bước {i + 1}/{len(steps)}")
        if not demo and not settings.has_api_key:
            raise RuntimeError("Chưa có OPENAI_API_KEY thật.")
        with (_live_slots if not demo else threading.Lock()):
            prior, failed = [], None
            for i, a in enumerate(steps):
                if failed:
                    update_subtask(sub_ids[i], "failed", error="Bỏ qua vì bước trước bị lỗi.")
                    continue
                t0 = _now()
                update_subtask(sub_ids[i], "working", started_at=t0.isoformat())
                try:
                    ctx = context_for(a)
                    instr = _step_instruction(a, request, prior, wf)
                    if a == "kai" and wf == "catalog_research":
                        instr += "\n\nKẾT QUẢ KIỂM SCHEMA BẰNG CODE (KAI không được bỏ qua):\n" + _kai_gate_report(task_id, prior, demo)
                    out = runner(a, instr, ctx)
                    t1 = _now()
                    update_subtask(sub_ids[i], "completed", output=out, completed_at=t1.isoformat(),
                                   duration_seconds=round((t1 - t0).total_seconds(), 2))
                    prior.append((a, out))
                    if a == "mira" and wf == "catalog_research" and not demo:
                        _register_proposals(out)
                except Exception as exc:
                    t1 = _now()
                    update_subtask(sub_ids[i], "failed", error=str(exc), completed_at=t1.isoformat(),
                                   duration_seconds=round((t1 - t0).total_seconds(), 2))
                    failed = f"{a.upper()}: {exc}"
            if failed:
                raise RuntimeError(failed)
        final = _finish(task_id, wf, steps, prior, demo)
        ended = _now()
        update_task(task_id, status="completed", final_output=final, completed_at=ended.isoformat(),
                    duration_seconds=round((ended - started).total_seconds(), 2))
    except Exception as exc:
        ended = _now()
        update_task(task_id, status="failed", error=str(exc), completed_at=ended.isoformat(),
                    duration_seconds=round((ended - started).total_seconds(), 2))


def _register_proposals(mira_output: str):
    """MIRA's JSON goes into the proposal list — it never touches the catalog itself."""
    try:
        data = extract_json(mira_output)
    except ValueError:
        return
    for p in data if isinstance(data, list) else []:
        if isinstance(p, dict):
            catalog.propose("mira", p)


def _kai_gate_report(task_id, prior, demo) -> str:
    if demo:
        return "(Demo Mode: không có đề xuất thật để kiểm)"
    lines = []
    for p in catalog.list_proposals("proposed"):
        r = catalog.kai_review(p["id"])
        lines.append(f"- {r['id']} {r['product_key']} / {r['field']}: {r['status']}" + (f" — {'; '.join(r['kai_errors'])}" if r.get("kai_errors") else ""))
    return "\n".join(lines) or "(không có đề xuất mới)"


def _finish(task_id, wf, steps, prior, demo) -> str:
    label = WORKFLOWS.get(wf, {}).get("label", wf)
    outs = dict(prior)
    authors = [a for a, _ in prior if a in GATED_WRITERS]
    lines = ([ "[DEMO MODE — KẾT QUẢ MÔ PHỎNG, KHÔNG PHẢI PHÂN TÍCH AI THẬT]", ""] if demo else []) + [f"Quy trình: {label}", ""]
    for a, o in prior:
        if a != "vera":
            lines += [f"■ {a.upper()}", o, ""]
    if authors and "vera" in outs:
        verdict = "PASS" if re.match(r"\s*VERDICT:\s*PASS", outs["vera"], re.I) else "FAIL"
        content = "\n\n".join(f"[{a.upper()}]\n{o}" for a, o in prior if a in GATED_WRITERS)
        aid = create_approval(task_id, authors[0], content, verdict, outs["vera"])
        lines += ["■ VERA", outs["vera"], ""]
        lines.append(f"→ Đã đưa vào hàng chờ duyệt #{aid}." if verdict == "PASS"
                     else f"→ VERA báo FAIL: mục #{aid} bị chặn, người viết phải sửa. Không thể duyệt.")
    lines.append("Không có gì được gửi ra ngoài — chỉ Founder bấm duyệt mới cho phép.")
    return "\n".join(lines)


# kept for main.py
def execute_demo_task(task_id, request, agent_hint=None, workflow=None):
    run_pipeline(task_id, request, agent_hint, workflow, demo=True)


def execute_request(task_id, request, agent_hint=None, workflow=None):
    run_pipeline(task_id, request, agent_hint, workflow, demo=False)
