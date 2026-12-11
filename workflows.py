"""GLIA does not guess who to call. Requests are routed by FIXED workflows (see the flow chart)."""
from .agents import AGENTS, GATED_WRITERS

WORKFLOWS = {
    "catalog_research": {"label": "Nghiên cứu thông số → KAI kiểm", "steps": ["mira", "kai"]},
    "content_pack":     {"label": "LUMI → PIP → VERA", "steps": ["lumi", "pip", "vera"]},
    "content_plan":     {"label": "Kế hoạch LUMI", "steps": ["lumi"]},
    "video":            {"label": "KINO dựng → VERA", "steps": ["kino", "vera"]},
    "customer_reply":   {"label": "ZEN → VERA", "steps": ["zen", "vera"]},
    "weekly_review":    {"label": "NOVA → LUMI", "steps": ["nova", "lumi"]},
    "research":         {"label": "MIRA nghiên cứu", "steps": ["mira"]},
    "stock":            {"label": "KAI sản phẩm & kho", "steps": ["kai"]},
    "performance":      {"label": "NOVA phân tích", "steps": ["nova"]},
    "launch":           {"label": "KAI → LUMI → PIP → VERA", "steps": ["kai", "lumi", "pip", "vera"]},
    "digest":           {"label": "GLIA báo cáo tổng", "steps": ["glia"]},
}

_NEUTRAL = ["đánh giá", "giá trị", "hàng tuần", "hàng ngày", "hàng tháng", "hàng loạt", "hàng đầu"]
# first match wins — most specific first
_RULES = [
    ("launch", ["ra mắt trọn gói"]),
    ("digest", ["bản tin tuần", "báo cáo tổng", "cần duyệt"]),
    ("customer_reply", ["khách nhắn", "inbox", " dm ", "comment", "trả lời khách", "khiếu nại", "chốt đơn", "đơn custom"]),
    ("video", ["dựng video", "dựng reel", "ffmpeg", "remotion", "dựng clip"]),
    ("catalog_research", ["dung tích", "kích thước", "thông số", "tên men"]),
    ("weekly_review", ["báo cáo tuần", "tuần sau"]),
    ("content_pack", ["caption", "bài đăng", "hook", "kịch bản", "story", "hashtag", "new drop", "listing", "reel"]),
    ("content_plan", ["lịch content", "lịch nội dung", "kế hoạch", "chiến dịch", "dịp", "12.12", "noel", "tết", "workshop", "khuyến mãi"]),
    ("performance", ["số liệu", "hiệu quả", "kpi", "reach", "engagement", "doanh thu", "đo lường", "báo cáo"]),
    ("research", ["đối thủ", "thị trường", "trend", "xu hướng", "từ khóa", "nghiên cứu", "insight", "khảo sát"]),
    ("stock", ["tồn kho", "giá", "catalog", "batch", "sản phẩm", "lợi nhuận", "đối soát"]),
    ("digest", ["bản tin", "tổng hợp", "cần duyệt", "báo cáo tổng"]),
]


def route(request: str, agent_hint: str | None = None, workflow: str | None = None):
    """Returns (workflow_id, steps). Raises ValueError when nothing matches (GLIA asks instead of guessing)."""
    if workflow:
        if workflow not in WORKFLOWS:
            raise ValueError(f"Workflow không tồn tại: {workflow}")
        return workflow, list(WORKFLOWS[workflow]["steps"])
    if agent_hint:
        if agent_hint not in AGENTS:
            raise ValueError(f"Agent không tồn tại: {agent_hint}")
        steps = [agent_hint] + (["vera"] if agent_hint in GATED_WRITERS else [])  # VERA always gates writers
        return f"agent:{agent_hint}", steps
    text = " " + request.lower() + " "
    for p in _NEUTRAL:
        text = text.replace(p, " ")
    for wf, words in _RULES:
        if any(w in text for w in words):
            return wf, list(WORKFLOWS[wf]["steps"])
    raise ValueError("GLIA không xác định được quy trình cho yêu cầu này và không đoán theo cảm tính. "
                     "Hãy ghi tên agent (vd. PIP: …) hoặc chọn một Task gợi ý.")
