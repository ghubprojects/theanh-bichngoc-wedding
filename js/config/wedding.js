/**
 * ============================================================================
 * CẤU HÌNH DUY NHẤT CHO THIỆP CƯỚI ONLINE — TĂNG THẾ ANH & LÊ BÍCH NGỌC
 * ============================================================================
 * Bạn có thể cập nhật địa chỉ cụ thể, link Google Maps, STK ngân hàng,
 * file nhạc remix (.mp3) và link Google Sheets RSVP tại duy nhất file này.
 */

export const WEDDING_CONFIG = {
  // Đổi thành false khi đã điền đủ địa chỉ & STK thật (tự ẩn link công cụ nội bộ & bật VietQR thật)
  isDemoData: true,

  site: {
    title: "Thế Anh & Bích Ngọc — Wedding Invitation",
    description:
      "Thân mời bạn đến chung vui trong ngày trọng đại của Tăng Thế Anh & Lê Bích Ngọc (16–19/01/2027).",
    ogImage: "assets/images/hero/og-cover.jpg",
    locationTag: "Tháng 01 · 2027",
    footerCredit: "Thế Anh & Bích Ngọc · 2027",
  },

  personalization: {
    // Mặc định false: khách nhận link lọc riêng sẽ chỉ thấy đúng buổi được mời, không bị lộ các buổi khác
    allowViewAllEvents: false,
  },

  couple: {
    groom: {
      fullName: "Tăng Thế Anh",
      shortName: "Thế Anh",
      birthOrder: "Chú Rể",
      quote: "",
      photoModern: "assets/images/couple/groom-modern.webp",
      photoTraditional: "assets/images/couple/groom-trad.webp",
    },
    bride: {
      fullName: "Lê Bích Ngọc",
      shortName: "Bích Ngọc",
      birthOrder: "Cô Dâu",
      quote: "",
      photoModern: "assets/images/couple/bride-modern.webp",
      photoTraditional: "assets/images/couple/bride-trad.webp",
    },
    monogram: "A & N",
    heroEyebrow: "Save The Date",
    heroQuote: "",
    saveDateCaption: "",
    thankYouMessage:
      "Cảm ơn bạn đã dành thời gian đến chung vui trong ngày trọng đại. Rất hân hạnh được đón tiếp bạn vào tháng 01 này!",
  },

  families: {
    introText:
      "Hai bên gia đình trân trọng báo tin vui cùng người thân và bạn bè.",
    groomSide: {
      title: "Nhà Trai",
      father: "Ông Tăng Thế Dũng",
      mother: "Bà Hoàng Thị Quy",
      address: "(Cập nhật địa chỉ Nhà Trai trong wedding.js)",
    },
    brideSide: {
      title: "Nhà Gái",
      father: "Ông Lê Văn Thêu",
      mother: "Bà Nguyễn Thị Lam",
      address: "(Cập nhật địa chỉ Nhà Gái trong wedding.js)",
    },
  },

  photos: {
    heroMain: "assets/images/hero/hero-main.webp",
    saveTheDate: "assets/images/highlights/save-the-date.webp",
    rsvpInvite: "assets/images/highlights/rsvp-invite.webp",
    finaleBow: "assets/images/highlights/finale-bow.webp",
  },

  // Lịch tháng hiển thị ở mục Save The Date (year, month 1-12)
  calendar: {
    year: 2027,
    month: 1,
    monthLabel: "Tháng 01 · 2027",
    lunarMonthLabel: "Tháng Chạp năm Bính Ngọ",
  },

  /**
   * HỆ THỐNG 5 SỰ KIỆN ĐA NGÀY (16 – 19/01/2027 | 09 – 12/12 Âm lịch)
   * - id: mã dùng cho tham số URL (?events=nap-tai,tiec-toi-trai,thanh-hon)
   * - kind: "engagement" (Nạp tài) | "party" (Tối chơi thân mật) | "ceremony" (Lễ cưới chính)
   * - side: "chung" | "gai" | "trai"
   */
  events: [
    {
      id: "nap-tai",
      side: "chung",
      sideLabel: "Hai Bên Gia Đình",
      kind: "engagement",
      kindLabel: "Lễ Truyền Thống",
      title: "Lễ Nạp Tài",
      shortTitle: "Lễ Nạp Tài",
      isoStart: "2027-01-16T09:00:00+07:00",
      isoEnd: "2027-01-16T11:30:00+07:00",
      dayOfMonth: 16,
      weekday: "Thứ Bảy",
      dateSolar: "16 · 01 · 2027",
      dateLunar: "Ngày 09 tháng 12 âm lịch",
      timeDisplay: "09:00",
      scheduleNote: "09:00 Đón đoàn Nhà Trai · 09:30 Nghi thức Lễ Nạp Tài",
      venueName: "Tư Gia Nhà Gái",
      address: "(Cập nhật địa chỉ Tư Gia Nhà Gái)",
      mapUrl: "https://maps.google.com/",
      description: "",
    },
    {
      id: "tiec-toi-gai",
      side: "gai",
      sideLabel: "Nhà Gái",
      kind: "party",
      kindLabel: "Tiệc Tối Thân Mật",
      title: "Tối Chơi Nhà Gái",
      shortTitle: "Tối Chơi Nhà Gái",
      isoStart: "2027-01-17T18:00:00+07:00",
      isoEnd: "2027-01-17T21:30:00+07:00",
      dayOfMonth: 17,
      weekday: "Chủ Nhật",
      dateSolar: "17 · 01 · 2027",
      dateLunar: "Ngày 10 tháng 12 âm lịch",
      timeDisplay: "18:00",
      scheduleNote: "18:00 Đón bạn bè · 18:30 Nhập tiệc tối & Giao lưu vui hết mình",
      venueName: "Tư Gia Nhà Gái",
      address: "(Cập nhật địa chỉ Tư Gia Nhà Gái)",
      mapUrl: "https://maps.google.com/",
      description: "",
    },
    {
      id: "tiec-toi-trai",
      side: "trai",
      sideLabel: "Nhà Trai",
      kind: "party",
      kindLabel: "Tiệc Tối Thân Mật",
      title: "Tối Chơi Nhà Trai",
      shortTitle: "Tối Chơi Nhà Trai",
      isoStart: "2027-01-18T18:00:00+07:00",
      isoEnd: "2027-01-18T22:00:00+07:00",
      dayOfMonth: 18,
      weekday: "Thứ Hai",
      dateSolar: "18 · 01 · 2027",
      dateLunar: "Ngày 11 tháng 12 âm lịch",
      timeDisplay: "18:00",
      scheduleNote: "18:00 Đón anh em bạn bè · 18:30 Nhập tiệc tối & Giao lưu âm nhạc",
      venueName: "Tư Gia Nhà Trai",
      address: "(Cập nhật địa chỉ Tư Gia Nhà Trai)",
      mapUrl: "https://maps.google.com/",
      description: "",
    },
    {
      id: "vu-quy",
      side: "gai",
      sideLabel: "Nhà Gái",
      kind: "ceremony",
      kindLabel: "Lễ Cưới Chính",
      title: "Lễ Vu Quy & Tiệc Cưới Nhà Gái",
      shortTitle: "Lễ Vu Quy (Nhà Gái)",
      isoStart: "2027-01-19T10:30:00+07:00",
      isoEnd: "2027-01-19T13:30:00+07:00",
      dayOfMonth: 19,
      weekday: "Thứ Ba",
      dateSolar: "19 · 01 · 2027",
      dateLunar: "Ngày 12 tháng 12 âm lịch",
      timeDisplay: "10:30",
      scheduleNote: "09:30 Lễ Vu Quy · 10:30 Đón khách & Khai tiệc Nhà Gái",
      venueName: "Tư Gia / Địa Điểm Tiệc Nhà Gái",
      address: "(Cập nhật địa chỉ tổ chức tiệc Nhà Gái)",
      mapUrl: "https://maps.google.com/",
      description: "",
    },
    {
      id: "thanh-hon",
      side: "trai",
      sideLabel: "Nhà Trai",
      kind: "ceremony",
      kindLabel: "Lễ Cưới Chính",
      title: "Lễ Thành Hôn & Tiệc Cưới Nhà Trai",
      shortTitle: "Lễ Thành Hôn (Nhà Trai)",
      isoStart: "2027-01-19T11:30:00+07:00",
      isoEnd: "2027-01-19T14:30:00+07:00",
      dayOfMonth: 19,
      weekday: "Thứ Ba",
      dateSolar: "19 · 01 · 2027",
      dateLunar: "Ngày 12 tháng 12 âm lịch",
      timeDisplay: "11:30",
      scheduleNote: "10:30 Đón khách chụp hình · 11:30 Cử hành Hôn lễ & Khai tiệc",
      venueName: "Tư Gia / Địa Điểm Tiệc Nhà Trai",
      address: "(Cập nhật địa chỉ tổ chức tiệc Nhà Trai)",
      mapUrl: "https://maps.google.com/",
      description: "",
    },
  ],

  /**
   * CÁC NHÓM KHÁCH MỜI ĐỊNH SẴN (?preset=... hoặc chọn trong invite-generator.html)
   */
  presets: {
    all: {
      label: "Toàn bộ lịch trình (5 sự kiện)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tiệc Tối · Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["nap-tai", "tiec-toi-gai", "tiec-toi-trai", "vu-quy", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nha-trai": {
      label: "Khách Nhà Trai (Tối 18/1 + Cưới 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tối Chơi Nhà Trai & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["tiec-toi-trai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nha-gai": {
      label: "Khách Nhà Gái (Tối 17/1 + Cưới 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tối Chơi Nhà Gái & Lễ Vu Quy",
      countdownLabel: "Lễ Vu Quy",
      eventIds: ["tiec-toi-gai", "vu-quy"],
      primaryEventId: "vu-quy",
    },
    "tiec-toi-trai": {
      label: "Bạn bè — Tối 18/1 Chơi Nhà Trai",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tối Chơi Thân Mật Nhà Trai",
      countdownLabel: "Tối Chơi Nhà Trai",
      eventIds: ["tiec-toi-trai"],
      primaryEventId: "tiec-toi-trai",
    },
    "tiec-toi-gai": {
      label: "Bạn bè — Tối 17/1 Chơi Nhà Gái",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tối Chơi Thân Mật Nhà Gái",
      countdownLabel: "Tối Chơi Nhà Gái",
      eventIds: ["tiec-toi-gai"],
      primaryEventId: "tiec-toi-gai",
    },
    "nap-tai-nha-trai": {
      label: "Hội thân thiết Nhà Trai (Nạp Tài 16/1 + Tối 18/1 + Cưới 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tối Chơi & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["nap-tai", "tiec-toi-trai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nap-tai-nha-gai": {
      label: "Hội thân thiết Nhà Gái (Nạp Tài 16/1 + Tối 17/1 + Cưới 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tối Chơi & Lễ Vu Quy",
      countdownLabel: "Lễ Vu Quy",
      eventIds: ["nap-tai", "tiec-toi-gai", "vu-quy"],
      primaryEventId: "vu-quy",
    },
  },

  galleryChapters: [
    {
      id: "do-co-dien",
      title: "Dạ Tiệc Đỏ",
      subtitle: "",
    },
    {
      id: "tinh-khoi",
      title: "Tinh Khôi",
      subtitle: "",
    },
    {
      id: "viet-phuc",
      title: "Việt Phục",
      subtitle: "",
    },
  ],

  /**
   * HỘP MỪNG CƯỚI (Đặt tinh tế trong popup — có thể tắt riêng từng link bằng ?gift=0)
   */
  giftBox: {
    enabled: true,
    buttonLabel: "Gửi Quà Mừng Cưới",
    modalSubtitle:
      "Với người thân và bạn bè ở xa không thể đến trực tiếp nhưng muốn gửi chút chúc phúc, gia đình xin trân trọng đón nhận tại đây.",
    transferNotePrefix: "Mung cuoi The Anh Bich Ngoc",
    groom: {
      role: "Mừng Chú Rể",
      bankName: "Vietcombank",
      bankCode: "VCB",
      accountName: "TANG THE ANH",
      accountNumber: "0123456789",
      branch: "",
      customQrImage: "", // Hoặc trỏ tới "assets/images/qr-groom.png"
    },
    bride: {
      role: "Mừng Cô Dâu",
      bankName: "Techcombank",
      bankCode: "TCB",
      accountName: "LE BICH NGOC",
      accountNumber: "19034567890123",
      branch: "",
      customQrImage: "", // Hoặc trỏ tới "assets/images/qr-bride.png"
    },
  },

  /**
   * NHẠC NỀN CƯỚI
   * Bỏ file nhạc remix .mp3 bạn chọn vào `assets/audio/bgm.mp3` rồi đổi `useCustomMp3: true`.
   */
  music: {
    enabled: true,
    useCustomMp3: false,
    mp3Path: "assets/audio/bgm.mp3",
    volume: 0.45,
    trackLabel: "Bật nhạc",
  },

  /**
   * KẾT NỐI RSVP KÍN VỀ GOOGLE SHEETS
   */
  rsvp: {
    googleScriptUrl: "",
    deadlineText:
      "Vui lòng xác nhận trước ngày 14 · 01 · 2027 để gia đình đón tiếp chu đáo nhất nhé!",
  },
};
