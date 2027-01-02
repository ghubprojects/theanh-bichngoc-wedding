/**
 * CẤU HÌNH THIỆP CƯỚI ONLINE — NÓN LÁ CHE DUYÊN
 * -------------------------------------------------
 * Bạn chỉ cần sửa thông tin trong file này rồi lưu lại (UTF-8),
 * toàn bộ nội dung thiệp, lịch tháng, bản đồ, ảnh và mừng cưới sẽ tự cập nhật.
 */
window.WEDDING_CONFIG = {
  meta: {
    title: "Nón Lá Che Duyên · Thiệp mời lễ thành hôn",
    description:
      "Thiệp cưới online Nón Lá Che Duyên — Trân trọng kính mời Quý khách đến dự lễ thành hôn và chung vui cùng hai gia đình."
  },

  music: {
    src: "assets/audio/nhac-nen.mp3"
  },

  opening: {
    title: "Thiệp mời",
    inviteLabel: "Trân trọng kính mời",
    defaultGuest: "Quý khách",
    openButtonText: "Chạm để mở thiệp"
  },

  cover: {
    ceremonyTitle: "Lễ thành hôn",
    // Dùng \n để xuống dòng cho câu thơ in quanh mặt nón 3D và trên bìa thiệp
    poem: "Nón này che nắng che mưa\nChe đôi ta đến khi vừa trăm năm",
    // Nếu dùng ảnh chụp thường thay cho tranh tách nền doi-tre.webp, thiệp tự đóng khung ảnh in nổi
    coupleImage: "assets/images/doi-tre.webp",
    coupleImageAlt: "Cô dâu áo ngũ thân ngà và chú rể áo tấc đỏ rượu cùng nâng một đóa sen"
  },

  couple: {
    groom: {
      shortName: "Văn Hải",
      fullName: "Lê Văn Hải",
      role: "Trưởng nam",
      familyHeading: "Nhà trai",
      father: "Ông Nguyễn Văn Thành",
      mother: "Bà Trần Thị Hạnh",
      address: "Việt Trì, Phú Thọ",
      // 4 ảnh sẽ tự động lật trang giấy 3D luân phiên (tỉ lệ khuyên dùng 3:4, VD 840x1120)
      photos: [
        { src: "assets/images/chu-re-1.webp", alt: "Chú rể áo tấc đỏ rượu, khăn đóng, cầm lá thư hồng" },
        { src: "assets/images/chu-re-2.webp", alt: "Chú rể áo tấc trắng mỉm cười nhìn sang cô dâu" },
        { src: "assets/images/chu-re-3.webp", alt: "Chú rể áo tấc ngà nâng búp sen trước vầng trăng" },
        { src: "assets/images/chu-re-4.webp", alt: "Chú rể che ô giấy giữa đầm sen" }
      ]
    },
    bride: {
      shortName: "Bích Trâm",
      fullName: "Võ Thị Bích Trâm",
      role: "Út nữ",
      familyHeading: "Nhà gái",
      father: "Ông Lê Đức Bình",
      mother: "Bà Phạm Thị Lan",
      address: "Đoan Hùng, Phú Thọ",
      photos: [
        { src: "assets/images/co-dau-1.webp", alt: "Cô dâu áo ngũ thân ngà, khăn vấn cài sen, ôm chiếc nón lá" },
        { src: "assets/images/co-dau-2.webp", alt: "Cô dâu khăn vành đỏ rượu cười nhìn sang chú rể" },
        { src: "assets/images/co-dau-3.webp", alt: "Cô dâu áo ngũ thân đỏ rượu, khăn vành, cầm quạt giấy" },
        { src: "assets/images/co-dau-4.webp", alt: "Cô dâu áo ngũ thân trắng cầm quạt giữa đầm sen" }
      ]
    }
  },

  invitation: {
    familySectionTitle: "Hai bên gia đình",
    announceText: "Trân trọng báo tin lễ thành hôn của",
    greetingTitle: "Trân trọng kính mời",
    greetingBody: "Đến dự lễ thành hôn và chung vui\ncùng hai gia đình chúng tôi."
  },

  ceremony: {
    title: "Lễ thành hôn",
    timeLabel: "Vào lúc",
    time: "09:00",
    // Định dạng YYYY-MM-DD (lịch tháng bên dưới sẽ tự dựng theo ngày này)
    date: "2026-10-01",
    // Để trống "" nếu không muốn hiện dòng âm lịch
    lunarDate: "",
    place: "Tại tư gia nhà trai"
  },

  reception: {
    title: "Tiệc mừng lễ thành hôn",
    time: "11:00",
    date: "2026-10-01",
    lunarDate: "",
    place: "Tại tư gia nhà trai"
  },

  venue: {
    sectionTitle: "Địa điểm tổ chức",
    name: "Tư gia nhà trai",
    address: "Hùng Vương, Việt Trì, Phú Thọ",
    directionsText: "Xem chỉ đường",
    // Để trống "" sẽ tự tạo link Google Maps chỉ đường theo name + address
    directionsUrl: "",
    // Link iframe Google Maps (Share -> Embed a map -> copy giá trị trong src="...")
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3716.599461868454!2d105.3806903!3d21.3268375!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31348d4bfcbfadd3%3A0xefe3325061012549!2zSMO5bmcgVsawxqFuZywgUGjDuiBUaOG7jSwgVmnhu4d0IE5hbQ!5e0!3m2!1svi!2s!4v1797156405097!5m2!1svi!2s"
  },

  album: {
    title: "Ảnh cưới",
    // Tấm thứ 3, 8, 13... (5n+3) tự động trải ngang 2 cột (tỉ lệ 3:2); các tấm khác tỉ lệ dọc 3:4
    photos: [
      { src: "assets/images/album-1.webp", alt: "Dâu rể áo dài trắng che chung chiếc ô giữa đầm sen" },
      { src: "assets/images/album-2.webp", alt: "Cô dâu ôm bó sen tựa vai chú rể" },
      { src: "assets/images/album-3.webp", alt: "Dâu rể dạo giữa đầm sen" },
      { src: "assets/images/album-4.webp", alt: "Dâu rể áo dài, khăn vấn bên hoa sen" },
      { src: "assets/images/album-5.webp", alt: "Cô dâu cầm bó sen, chú rể che ô" }
    ]
  },

  rsvp: {
    enabled: true,
    title: "Xác nhận tham dự",
    subtitle: "và gửi lời chúc đến cô dâu chú rể",
    // Dán URL Google Apps Script / Formspree / Webhook để nhận lời chúc trực tuyến.
    // Nếu để trống "", form sẽ lưu tạm trên trình duyệt (localStorage) và hiển thị xác nhận cho khách.
    endpoint: "",
    // Bật true nếu muốn hiển thị ngay các lời chúc đã gửi trên máy này ở bên dưới form
    showWishes: false,
    successMessage: "Cảm ơn {name}! Xác nhận và lời chúc của bạn đã được ghi nhận."
  },

  gift: {
    buttonText: "Gửi mừng cưới",
    dialogTitle: "Mừng cưới",
    // Khi điền số tài khoản và ảnh QR thật của bạn, hãy đổi isDemo thành false
    isDemo: true,
    demoNote: "Mã minh họa · Quét để đọc lời cảm ơn",
    groom: {
      tabLabel: "Chú rể",
      holder: "Lê Văn Hải",
      bank: "",
      accountNumber: "",
      qrImage: "assets/images/qr-chu-re.png"
    },
    bride: {
      tabLabel: "Cô dâu",
      holder: "Võ Thị Bích Trâm",
      bank: "",
      accountNumber: "",
      qrImage: "assets/images/qr-co-dau.png"
    }
  },

  closing: {
    title: "Trân trọng cảm ơn",
    message: "Cảm ơn bạn đã dành thời gian đến chung vui cùng chúng mình và hai bên gia đình."
  },

  footer: {
    enabled: true,
    brandText: "NHÀ THIỆP VHC",
    logo: "assets/images/footer-logo.png",
    socials: {
      tiktok: "https://www.tiktok.com/@vanhai.204",
      zalo: "https://zalo.me/0862181143",
      messenger: "https://m.me/vnhai.04"
    }
  }
};
