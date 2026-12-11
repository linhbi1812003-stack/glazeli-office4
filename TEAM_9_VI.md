# Đội 9 nhân viên — đã làm gì trong code

| Nhân viên | Đọc catalog | Ghi | Ra ngoài | Ép bằng code ở đâu |
|---|---|---|---|---|
| GLIA, MIRA, NOVA | tất cả | ✗ | ✗ | `agents.py` (permissions), `catalog.py` |
| KAI | tất cả | ✓ qua validator | ✗ | `catalog.kai_validate / kai_review` |
| LUMI, PIP, ZEN, KINO, VERA | chỉ `verified` | ✗ | ✗ | `catalog.list_items` lọc theo quyền |

## Quy trình cố định (`app/workflows.py`) — GLIA không đoán theo cảm tính
- MIRA → KAI (thông số) · LUMI → PIP → VERA · KINO → VERA · ZEN → VERA · NOVA → LUMI · KAI → LUMI → PIP → VERA (ra mắt trọn gói)
- Ghi `PIP:`/`ZEN:`/`KINO:` thì vẫn tự thêm VERA phía sau. Không khớp quy trình nào → GLIA hỏi lại, không đoán.

## Cổng catalog
1. MIRA gửi đề xuất theo schema (`product_key, field, value, source_url, quote, confidence`) — chỉ MIRA gửi được (agent khác nhận 403).
2. KAI (code) kiểm schema → `needs_verification` hoặc `rejected` (confidence low bị loại).
3. Bạn bấm Xác nhận ở mục **Catalog** → mục thành `verified` → LUMI/PIP/ZEN/KINO/VERA mới thấy.

## Hàng chờ duyệt
- Bản nháp của PIP/ZEN/KINO + phán quyết VERA vào `approvals`. VERA FAIL → bị chặn, không thể Duyệt.
- **Sửa** gửi lại người viết kèm lý do của VERA (VERA không tự sửa). **Duyệt** chỉ đánh dấu; chưa có Publisher nên không có gì được gửi ra ngoài.

## Cost tracker
Mỗi lệnh gọi OpenAI ghi vào `usage_log`; `MAX_DAILY_API_CALLS` (mặc định 200) chặn khi chạm trần. Xem `GET /api/usage`.

## Chưa làm (theo thứ tự cậu đề ra)
- Catalog schema đầy đủ (hiện dựa trên 30 sản phẩm trong file JSON; chưa chuyển sang DB riêng).
- Publisher + bot Telegram (Duyệt/Sửa/Bỏ), Scheduler chạy lịch cho GLIA.
- KINO: mới xuất JSON dựng; chưa gọi ffmpeg/Remotion. MIRA cần `ENABLE_WEB_SEARCH=true` để tìm web thật.
- NOVA: chưa có chỗ nhập số liệu 3 nền tảng/đơn hàng.
