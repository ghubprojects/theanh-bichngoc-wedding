# Hướng Dẫn Thay Ảnh Retouch Từ Studio (1 Chạm)

Khi nhận được bộ ảnh đã retouch từ studio, bạn chỉ cần làm đúng **2 bước**:

## Bước 1 — Chép ảnh retouch vào đúng thư mục
1. **Ảnh chủ lực** → bỏ vào `photos-input/key-slots/` và đặt đúng tên sau (hỗ trợ `.jpg`, `.jpeg`, `.png`, `.webp`):
   * `hero-main.jpg` — Ảnh trang bìa chính (đề xuất bộ Việt phục)
   * `og-cover.jpg` — Ảnh hiện khi gửi link qua Zalo/Facebook (script tự cắt khung ngang `1200×630` lấy trung tâm khuôn mặt)
   * `bride-trad.jpg` — Ảnh solo Cô dâu mặc Việt phục
   * `groom-trad.jpg` — Ảnh solo Chú rể mặc Áo Tấc
   * `bride-modern.jpg` — Ảnh solo Cô dâu váy trắng (khi chạm chuyển trang phục)
   * `groom-modern.jpg` — Ảnh solo Chú rể mặc Tuxedo (khi chạm chuyển trang phục)
   * `save-the-date.jpg` — Ảnh điểm nhấn mục Lịch & Đếm ngược (đề xuất Concept 1 nền trắng)
   * `rsvp-invite.jpg` — Ảnh mở đầu phần Xác nhận tham dự (ảnh vẫy tay chào)
   * `finale-bow.jpg` — Ảnh cuối trang lời cảm ơn (ảnh hai bạn cúi chào)

2. **Ảnh thư viện 3 chương** → bỏ thoải mái số lượng bạn muốn vào 3 thư mục:
   * `photos-input/gallery/viet-phuc/`
   * `photos-input/gallery/do-co-dien/`
   * `photos-input/gallery/tinh-khoi/`
   *(Mẹo: Đặt tên bắt đầu bằng `01_`, `02_`, `03_` để sắp xếp thứ tự theo ý muốn).*

## Bước 2 — Chạy 1 lệnh tự động nén WebP
Mở Terminal / PowerShell trong thư mục `wedding-web` và chạy:

```powershell
python scripts/optimize_photos.py
```

Script sẽ **giữ nguyên khung hình retouch** (không crop bớt như ảnh tạm), tự động xuất ảnh WebP siêu nhẹ cho điện thoại và máy tính, đồng thời tự cập nhật danh sách ảnh lên website ngay lập tức!
