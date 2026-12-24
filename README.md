# Thiệp Cưới Online — Tăng Thế Anh & Lê Bích Ngọc (2027)

Thiệp cưới online phong cách **cắt giấy 3D kể chuyện theo cuộn** (*scroll-driven papercraft storybook*, bản `v14`), đồng bộ lịch trình 4 ngày (`16–19/01/2027`) với thiệp in offline. Website tĩnh 100% HTML/CSS/JS thuần, không cần Node.js hay bước build.

---

## 1. Xem thử trên máy tính

Mở PowerShell tại thư mục `wedding-web` và chạy:

```powershell
python -m http.server 8765
```

Sau đó mở trình duyệt tại:
- **Thiệp chính:** `http://localhost:8765/`
- **Xem thử cá nhân hóa cho khách Nhà Trai:** `http://localhost:8765/?to=Anh+Minh&preset=nha-trai`
- **Mở nhanh bỏ qua màn mở thiệp 3D:** `http://localhost:8765/?open=1&to=Anh+Minh`
- **Công cụ tạo link mời hàng loạt (nội bộ):** `http://localhost:8765/invite-generator.html`

---

## 2. Điền thông tin cưới, STK & kết nối RSVP

1. Chỉnh sửa cấu hình trong **1 file duy nhất**: `js/config/wedding.js`.
2. Khi điền xong số tài khoản ngân hàng thật của hai gia đình (`giftBox.groom` / `giftBox.bride`), đổi `isDemoData: false` để:
   - Bật mã **VietQR** thật (kèm nút **Sao chép STK** & **Lưu mã QR**).
   - Giữ gọn giao diện công cụ nội bộ.
3. Kết nối **Google Sheets** lưu phản hồi RSVP kín: làm theo hướng dẫn trong `scripts/google-apps-script.gs` và dán URL Web App vào `rsvp.googleScriptUrl` trong `js/config/wedding.js`.
4. **Preview Zalo / Facebook:** Sau khi có tên miền chính thức, cập nhật thẻ `<meta property="og:image" content="https://ten-mien-cua-ban/assets/images/hero/og-cover.jpg" />` trong `index.html` sang URL `https://...` tuyệt đối.

---

## 3. Đưa thiệp lên GitHub & Deploy miễn phí

### Đẩy code lên GitHub
Sau khi tạo repository trống trên GitHub (ví dụ `theanh-bichngoc-wedding`), chạy tại thư mục `wedding-web`:

```powershell
git remote add origin https://github.com/<ten-github>/<ten-repo>.git
git push -u origin main
```

### Chọn 1 trong 3 nền tảng miễn phí (không cần build)
- **GitHub Pages:** Vào repo → **Settings → Pages** → **Deploy from a branch** → chọn nhánh **`main`** và thư mục **`/ (root)`** → **Save** *(file `.nojekyll` đã được cấu hình sẵn)*.
- **Cloudflare Pages *(tải nhanh nhất tại Việt Nam trên 4G/Zalo)*:** Kết nối repo GitHub → **Build command:** *để trống* → **Build output directory:** `.` → **Save and Deploy** *(file `_headers` đã tối ưu cache ảnh/font/CSS/JS)*.
- **Vercel:** Import repo GitHub → **Framework Preset:** `Other` → **Build Command:** *để trống* → **Output Directory:** `.` → **Deploy**.
