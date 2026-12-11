# Audit Phase 2.1.2 → 2.2 — lỗi đã tìm thấy & đã sửa

## Backend
| # | Lỗi | Hậu quả | Sửa |
|---|-----|---------|-----|
| 1 | Live mode không lưu `title` từ GLIA | Task kẹt tên "Đang phân tích yêu cầu..." (thấy ngay trong DB gửi kèm: task #1–#4) | Cập nhật title; migration tự sửa các task cũ |
| 2 | Live mode không ghi `started_at/completed_at/duration` | Task Board không có thời lượng | Ghi đủ cho task và subtask |
| 3 | `POST /api/tasks` Live mode chạy đồng bộ | Request treo nhiều phút, UI không thấy tiến độ | Chạy nền như Demo; trả về ngay |
| 4 | Tiền tố `MIRA:` bị UI cắt, backend đoán agent theo từ khoá | Giao MIRA nhưng LUMI/KAI làm | Thêm field `agent`; giao thẳng, Live mode bỏ luôn lượt gọi GLIA (tiết kiệm API) |
| 5 | Từ khoá `giá`, `hàng` khớp nhầm ("đánh giá", "hàng tuần") | KAI bị gọi sai | Loại cụm nhiễu trước khi khớp |
| 6 | `.replace("\\n"," ")` thay chuỗi `\n` chữ, không phải xuống dòng | Tiêu đề có ký tự xuống dòng | Dùng regex `\s+` |
| 7 | `OPENAI_API_KEY=your_api_key_here` bị tính là đã cấu hình | UI báo "API đã cấu hình" sai | `has_api_key` loại placeholder |
| 8 | `ENABLE_WEB_SEARCH` khai báo nhưng không dùng | MIRA không bao giờ search | Nối tool `web_search`, tự fallback |
| 9 | KAI được hứa "Product Database" nhưng không nhận | KAI không có dữ liệu sản phẩm | Truyền bản tóm tắt (~14KB thay vì 96KB) |
| 10 | Kết nối SQLite không đóng; không WAL/timeout | Khoá file .db trên Windows, "database is locked" khi chạy song song | Context manager đóng kết nối, WAL, timeout 30s |
| 11 | Đường dẫn DB tương đối theo cwd | Chạy uvicorn từ thư mục khác → tạo DB mới trống | Resolve theo thư mục dự án |
| 12 | Task đang chạy khi tắt server kẹt "working" mãi; lỗi trong demo task không bắt | Task treo vĩnh viễn | Đánh dấu failed khi khởi động + try/except |
| 13 | `update_subtask` ghi đè output/error bằng NULL | Mất kết quả khi đổi trạng thái | COALESCE |
| 14 | Parse JSON của GLIA dễ vỡ; id viết hoa bị loại; `_response_text` trả về `str(response)` | Lỗi khó hiểu | Trích JSON đầu tiên, chuẩn hoá id, báo lỗi rõ |
| 15 | `synthesize` dùng `str(results)` và `__import__` | Prompt xấu, code mong manh | `json.dumps`, import thường |
| 16 | `POST /api/product-batches` đọc-ghi file không khoá | Hai request cùng lúc mất batch | Khoá + ghi atomic |
| 17 | `on_event("startup")` deprecated; N+1 request từ UI | Cảnh báo, chậm | `lifespan`; `?include_subtasks=true`; `/api/agents/{id}/activity` |
| 18 | Agent không bắt buộc trả lời tiếng Việt | Có thể ra tiếng Anh | Thêm rule ngôn ngữ |

## Frontend
- Kết quả của task độc lập chỉ hiện ở panel tạm và bị ghi đè → giờ xem trong từng thẻ Task Board (kèm nút Sao chép).
- Trạng thái agent chỉ theo dõi task đang poll → giờ suy ra từ toàn bộ task, đúng cả khi tải lại trang; có timer theo giờ server.
- Click để kéo xoay cũng mở profile → chỉ mở khi không kéo; thêm cảm ứng/pinch zoom, `touch-action`.
- Hồ sơ GLIA luôn trống → có lịch sử điều phối.
- `created_at` hiện UTC thô → hiển thị giờ địa phương.
- Không có `roundRect` ở trình duyệt cũ → fallback; ResizeObserver; Ctrl+Enter; cảnh báo còn `[...]` chưa điền; gợi ý số task sẽ tạo.
- Three.js nay nằm trong `static/vendor` → chạy offline.

## Dữ liệu (chưa tự sửa vì thuộc quyền Founder)
- `Cốc Simpson` (dòng 2): `profit_vnd = 0` nhưng giá bán 180.000 − vốn 86.037 → sai.
- 34/148 dòng thiếu giá bán; 98/148 dòng chưa có trạng thái.
- `cost_vnd` là số thực dài (86037.5757…) → nên làm tròn khi hiển thị.
- `data/glazeli.db` đang nằm trong ZIP dù `.gitignore` loại trừ; chứa lịch sử task cũ.
- Nhắc lại: thu hồi API key đã từng gửi trong chat.

## Task đề xuất (data/task_templates.json, 19 mẫu)
Ra mắt batch (rà soát → New Drop → caption → Product Listing → Sales Follow-up), tồn kho (đối soát, giá/lợi nhuận, hàng chậm), marketing (lịch 7 ngày, mùa/dịp lễ như Tết, workshop), sáng tạo & CSKH (brief ảnh, mẫu trả lời inbox), nghiên cứu (đối thủ, insight khách), hiệu quả (báo cáo tuần, khung KPI), điều phối (bản tin tuần, ra mắt trọn gói).

## Nên làm tiếp
Duyệt/approve batch → cập nhật tồn kho chính thức; nhập số liệu NOVA qua form/CSV; lưu bản nháp caption chờ Founder duyệt; mật khẩu nếu muốn truy cập ngoài localhost; giới hạn chi phí API theo ngày.
