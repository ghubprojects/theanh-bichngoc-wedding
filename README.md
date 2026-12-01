# Thiệp Cưới Online — Modern Korean Editorial

Website thiệp cưới phong cách **Hiện Đại & Trẻ Trung** (*Modern Korean Editorial*), vào thẳng trang bìa tràn viền ấn tượng, không cần cài Node.js hay build — tải nhanh trên 4G/Zalo và thay ảnh retouch từ studio trong 1 lệnh.

---

## 1. Xem thử ngay trên máy tính

Mở PowerShell tại thư mục `wedding-web` và chạy:

```powershell
python -m http.server 8080
```

Sau đó mở trình duyệt tại:
* **Thiệp chính:** `http://localhost:8080/`
* **Xem thử cá nhân hóa cho khách Nhà Trai:** `http://localhost:8080/?to=Anh+Minh&preset=nha-trai`
* **Xem thử bạn bè Tiệc Tối Nhà Gái:** `http://localhost:8080/?to=Bạn+Lan&preset=tiec-toi-gai`
* **Công cụ tạo link mời hàng loạt (nội bộ):** `http://localhost:8080/invite-generator.html`

---

## 2. Điền thông tin đám cưới thật của bạn

Chỉnh sửa tại **1 file duy nhất**: `js/config/wedding.js`.

Khi đã điền đủ thông tin thật, đổi `isDemoData: false` để:
* Tự động **ẩn đường link công cụ nội bộ** ở cuối trang thiệp chính.
* Tự động sinh mã **VietQR thật** kèm nội dung chuyển khoản (hoặc gắn ảnh QR nội bộ vào `customQrImage`) kèm nút **Lưu Ảnh QR** & **Sao Chép STK** tương thích Zalo.

---

## 3. Thay bộ ảnh đã Retouch từ Studio (1 chạm)

Xem chi tiết trong `photos-input/README.md`:
1. Chép ảnh retouch vào `photos-input/key-slots/` và `photos-input/gallery/<chuong>/`.
2. Chạy lệnh:
   ```powershell
   python scripts/optimize_photos.py
   ```

---

## 4. Thay nhạc nền cưới riêng

1. Chép file bài hát `.mp3` bạn thích vào `assets/audio/bgm.mp3`.
2. Trong `js/config/wedding.js`, đổi `music.useCustomMp3` thành `true`.

---

## 5. Kết nối RSVP kín về Google Sheets (Chống cộng đúp số mâm)

Mở file `scripts/google-apps-script.gs` và làm theo 5 bước ở đầu file. Hệ thống tự tạo 2 tab trong Google Sheet và **tự ghi đè dòng cũ** nếu khách bấm *"Cập Nhật Lại Phản Hồi"*, tránh cộng đúp số mâm tiệc.

---

## 6. Đưa thiệp cưới lên mạng miễn phí

Kéo-thả thư mục `wedding-web` lên **Cloudflare Pages**, **Netlify Drop**, hoặc bật **GitHub Pages**.
*(Lưu ý quan trọng cho Zalo/Facebook: Khi có tên miền thật, cập nhật `<meta property="og:image" content="https://ten-mien-cua-ban/assets/images/hero/og-cover.jpg" />` trong `index.html` sang URL tuyệt đối `https://...` để hiển thị ảnh bìa sắc nét khi gửi link).*
