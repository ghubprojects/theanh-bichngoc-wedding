# Thiệp Cưới Online — Nón Lá Che Duyên

Website thiệp cưới online truyền thống bằng tranh giấy chạm nổi sắc ngà – đỏ rượu, dựng hoàn chỉnh từ HTML/CSS/JS thuần, đầy đủ hiệu ứng **WebGL2 3D** (màn nón bài thơ xoay, mây giấy đỏ tách mở, đôi chim én vỗ cánh nhấc quai nón, rối giấy đoàn rước dâu bước đi, lật trang 3D chân dung dâu rể, lịch cưới đội nón, thả pháo giấy), nhạc nền, phóng to ảnh album, bản đồ chỉ đường, form xác nhận tham dự và hộp mừng cưới QR.

---

## 1. Cách chạy xem thử trên máy

> **Lưu ý quan trọng:** Các hiệu ứng WebGL2 (nón bài thơ 3D, rối giấy, lật trang giấy) yêu cầu đọc pixel ảnh qua giao thức `http://` hoặc `https://`. Nếu mở trực tiếp bằng `file:///...` từ ổ đĩa, trình duyệt sẽ chặn một số hiệu ứng WebGL vì chính sách bảo mật CORS.

### Cách nhanh nhất (Windows)
Nhấp đúp vào file **[start-server.bat](start-server.bat)** ở thư mục gốc. Trình duyệt sẽ tự mở tại `http://localhost:8080`.

### Hoặc dùng dòng lệnh / VS Code
- **Python:** chạy lệnh `python -m http.server 8080` tại thư mục dự án rồi mở `http://localhost:8080`.
- **VS Code:** cài extension **Live Server**, bấm **Go Live** ở góc dưới bên phải.

---

## 2. Hướng dẫn tùy chỉnh thông tin đám cưới (`config.js`)

Toàn bộ nội dung chữ, ngày giờ, địa điểm, ảnh, nhạc và thông tin ngân hàng đều tập trung trong **[config.js](config.js)**:

1. **Tên cô dâu, chú rể & hai bên gia đình:**
   - Sửa trong `couple.groom` và `couple.bride` (`shortName`, `fullName`, `role`, `father`, `mother`, `address`).
2. **Câu thơ trên nón lá & ảnh bìa:**
   - Sửa `cover.poem` (dùng `\n` để xuống dòng; câu thơ tự uốn cong thành vòng tròn quanh mặt nón 3D).
   - Nếu muốn thay tranh bìa `cover.coupleImage` bằng ảnh chụp thật của hai bạn, chỉ cần thay đường dẫn ảnh — thiệp sẽ tự động đóng khung ảnh in nổi.
3. **Ngày giờ lễ thành hôn, tiệc mừng & lịch tháng:**
   - Sửa `ceremony.date` và `reception.date` theo chuẩn `"YYYY-MM-DD"` (ví dụ `"2027-02-14"`).
   - Thứ trong tuần và **bảng lịch tháng** sẽ tự động dựng lại đúng tháng/năm và tự đặt chiếc nón lá lên đúng ngày cưới.
   - Có thể điền thêm ngày âm lịch vào `ceremony.lunarDate` và `reception.lunarDate` (hoặc để `""` nếu không hiển thị).
4. **Bản đồ & chỉ đường:**
   - Sửa `venue.name` và `venue.address`. Nếu để trống `venue.directionsUrl`, nút **Xem chỉ đường** sẽ tự tạo link Google Maps theo tên + địa chỉ.
   - Để đổi bản đồ nhúng: vào Google Maps → chọn địa điểm → **Chia sẻ (Share)** → **Nhúng bản đồ (Embed a map)** → copy đường dẫn trong `src="..."` dán vào `venue.mapEmbedUrl`.
5. **Ảnh lật 3D & Album ảnh cưới:**
   - Chép ảnh mới vào `assets/images/` rồi cập nhật đường dẫn trong `couple.groom.photos`, `couple.bride.photos` (tỉ lệ khuyên dùng `3:4`) và `album.photos`.
   - Trong album, ảnh thứ `3, 8, 13...` tự động hiển thị khổ ngang `3:2` tràn 2 cột; các ảnh còn lại hiển thị khổ dọc `3:4`.
6. **Nhạc nền:**
   - Thay file `assets/audio/nhac-nen.mp3` hoặc đổi đường dẫn trong `music.src`.
7. **Thông tin mừng cưới & mã QR:**
   - Đổi `gift.isDemo` thành `false`.
   - Điền `bank`, `accountNumber`, `holder`, và đường dẫn ảnh mã QR VietQR của bạn vào `gift.groom` / `gift.bride`.
8. **Nhận xác nhận tham dự (RSVP) & lời chúc online:**
   - Mặc định form hoạt động và lưu tạm trên trình duyệt (`localStorage`).
   - Để lưu về Google Sheets: tạo Google Apps Script Web App nhận `POST JSON`, rồi dán URL vào `rsvp.endpoint`. Nếu muốn hiện ngay danh sách lời chúc trên máy khách, đặt `rsvp.showWishes: true`.

---

## 3. Tạo link mời riêng theo tên từng khách

Thêm tham số `?guest=Tên+Khách` vào cuối đường dẫn khi gửi thiệp:

- Ví dụ: `https://ten-mien-cua-ban.com/?guest=Gia%20đình%20Anh%20Minh`
- Thiệp sẽ tự động hiển thị **"Trân trọng kính mời Gia đình Anh Minh"** ở màn mở thiệp, trong phần nội dung lời mời và điền sẵn tên vào ô xác nhận tham dự.

---

## 4. Đưa thiệp lên mạng miễn phí

Thiệp là web tĩnh 100% (không cần backend), bạn có thể đẩy thẳng thư mục gốc (chứa `index.html`, `config.js`, `css/`, `js/`, `assets/`) lên:
- **GitHub Pages** / **Cloudflare Pages** / **Vercel** / **Netlify** (kéo-thả thư mục hoặc nối với repo Git).
- Lưu ý: có thể xóa hoặc không upload thư mục `template/` khi deploy để giảm dung lượng host.
