/**
 * ============================================================================
 * CẤU HÌNH DUY NHẤT CHO THIỆP CƯỚI ONLINE — TĂNG THẾ ANH & LÊ BÍCH NGỌC
 * ============================================================================
 * Đồng bộ chuẩn với thiệp in offline (Lễ Nạp Tài 16/01 · Tiệc Thân Mật 17/01 ·
 * Đêm Nhạc Chung Vui 17-18/01 · Lễ Thành Hôn 19/01/2027).
 * Lưu ý: Tiệc Thân Mật (17/01) để trống giờ mặc định và nhận giờ trực tiếp từ URL (?time=HH:MM).
 */

const GROOM_ADDRESS = "Số 362, Tỉnh lộ 526, Hưng Lộc, Vạn Lộc, Thanh Hóa";
const BRIDE_ADDRESS = "Số 136, Tỉnh lộ 526, Minh Lộc, Vạn Lộc, Thanh Hóa";
const GROOM_MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=S%E1%BB%91+362%2C+T%E1%BB%89nh+l%E1%BB%99+526%2C+H%C6%B0ng+L%E1%BB%99c%2C+V%E1%BA%A1n+L%E1%BB%99c%2C+Thanh+H%C3%B3a";
const BRIDE_MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=S%E1%BB%91+136%2C+T%E1%BB%89nh+l%E1%BB%99+526%2C+Minh+L%E1%BB%99c%2C+V%E1%BA%A1n+L%E1%BB%99c%2C+Thanh+H%C3%B3a";

export const WEDDING_CONFIG = {
  // Đổi thành false khi đã điền STK thật (tự ẩn link công cụ nội bộ & bật VietQR thật)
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
      address: GROOM_ADDRESS,
    },
    brideSide: {
      title: "Nhà Gái",
      father: "Ông Lê Văn Thêu",
      mother: "Bà Nguyễn Thị Lam",
      address: BRIDE_ADDRESS,
    },
  },

  photos: {
    heroMain: "assets/images/hero/hero-main.webp",
    saveTheDate: "assets/images/highlights/save-the-date.webp",
    rsvpInvite: "assets/images/highlights/rsvp-invite.webp",
    finaleBow: "assets/images/highlights/finale-bow.webp",
  },

  calendar: {
    year: 2027,
    month: 1,
    monthLabel: "Tháng 01 · 2027",
    lunarMonthLabel: "Tháng Chạp năm Bính Ngọ",
  },

  /**
   * HỆ THỐNG 6 SỰ KIỆN ĐA NGÀY (16 – 19/01/2027 | 09 – 12/12 Âm lịch)
   * - Lễ Nạp Tài: 10:00 ngày 16/01 tại Tư Gia Nhà Gái
   * - Tiệc Thân Mật (Nhà Gái & Nhà Trai): ngày 17/01 — giờ để trống mặc định, nhận qua URL (?time=HH:MM)
   * - Đêm Nhạc Chung Vui: 19:00 tối 17/01 (Nhà Gái) & tối 18/01 (Nhà Trai)
   * - Lễ Thành Hôn: 10:00 ngày 19/01 (gọi chung cho cả hai bên gia đình) tại Tư Gia Nhà Trai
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
      dateIso: "2027-01-16",
      isoStart: "2027-01-16T10:00:00+07:00",
      isoEnd: "2027-01-16T11:30:00+07:00",
      dayOfMonth: 16,
      weekday: "Thứ Bảy",
      dateSolar: "16 · 01 · 2027",
      dateLunar: "Ngày 09 tháng 12 âm lịch",
      timeDisplay: "10:00",
      requiresUrlTime: false,
      venueName: "Tư Gia Nhà Gái",
      address: BRIDE_ADDRESS,
      mapUrl: BRIDE_MAP_URL,
      description: "",
    },
    {
      id: "tiec-than-mat-gai",
      side: "gai",
      sideLabel: "Nhà Gái",
      kind: "banquet",
      kindLabel: "Tiệc Thân Mật",
      title: "Tiệc Thân Mật Nhà Gái",
      shortTitle: "Tiệc Thân Mật (Nhà Gái)",
      dateIso: "2027-01-17",
      isoStart: "",
      isoEnd: "",
      dayOfMonth: 17,
      weekday: "Chủ Nhật",
      dateSolar: "17 · 01 · 2027",
      dateLunar: "Ngày 10 tháng 12 âm lịch",
      timeDisplay: "",
      requiresUrlTime: true,
      venueName: "Tư Gia Nhà Gái",
      address: BRIDE_ADDRESS,
      mapUrl: BRIDE_MAP_URL,
      description: "",
    },
    {
      id: "tiec-than-mat-trai",
      side: "trai",
      sideLabel: "Nhà Trai",
      kind: "banquet",
      kindLabel: "Tiệc Thân Mật",
      title: "Tiệc Thân Mật Nhà Trai",
      shortTitle: "Tiệc Thân Mật (Nhà Trai)",
      dateIso: "2027-01-17",
      isoStart: "",
      isoEnd: "",
      dayOfMonth: 17,
      weekday: "Chủ Nhật",
      dateSolar: "17 · 01 · 2027",
      dateLunar: "Ngày 10 tháng 12 âm lịch",
      timeDisplay: "",
      requiresUrlTime: true,
      venueName: "Tư Gia Nhà Trai",
      address: GROOM_ADDRESS,
      mapUrl: GROOM_MAP_URL,
      description: "",
    },
    {
      id: "dem-nhac-gai",
      side: "gai",
      sideLabel: "Nhà Gái",
      kind: "party",
      kindLabel: "Đêm Nhạc · Giao Lưu",
      title: "Đêm Nhạc Chung Vui Nhà Gái",
      shortTitle: "Đêm Nhạc Chung Vui (Nhà Gái)",
      dateIso: "2027-01-17",
      isoStart: "2027-01-17T19:00:00+07:00",
      isoEnd: "2027-01-17T22:00:00+07:00",
      dayOfMonth: 17,
      weekday: "Chủ Nhật",
      dateSolar: "17 · 01 · 2027",
      dateLunar: "Ngày 10 tháng 12 âm lịch",
      timeDisplay: "19:00",
      requiresUrlTime: false,
      venueName: "Tư Gia Nhà Gái",
      address: BRIDE_ADDRESS,
      mapUrl: BRIDE_MAP_URL,
      description: "",
    },
    {
      id: "dem-nhac-trai",
      side: "trai",
      sideLabel: "Nhà Trai",
      kind: "party",
      kindLabel: "Đêm Nhạc · Giao Lưu",
      title: "Đêm Nhạc Chung Vui Nhà Trai",
      shortTitle: "Đêm Nhạc Chung Vui (Nhà Trai)",
      dateIso: "2027-01-18",
      isoStart: "2027-01-18T19:00:00+07:00",
      isoEnd: "2027-01-18T22:00:00+07:00",
      dayOfMonth: 18,
      weekday: "Thứ Hai",
      dateSolar: "18 · 01 · 2027",
      dateLunar: "Ngày 11 tháng 12 âm lịch",
      timeDisplay: "19:00",
      requiresUrlTime: false,
      venueName: "Tư Gia Nhà Trai",
      address: GROOM_ADDRESS,
      mapUrl: GROOM_MAP_URL,
      description: "",
    },
    {
      id: "thanh-hon",
      side: "chung",
      sideLabel: "Hai Bên Gia Đình",
      kind: "ceremony",
      kindLabel: "Lễ Cưới Chính",
      title: "Lễ Thành Hôn",
      shortTitle: "Lễ Thành Hôn",
      dateIso: "2027-01-19",
      isoStart: "2027-01-19T10:00:00+07:00",
      isoEnd: "2027-01-19T12:30:00+07:00",
      dayOfMonth: 19,
      weekday: "Thứ Ba",
      dateSolar: "19 · 01 · 2027",
      dateLunar: "Ngày 12 tháng 12 âm lịch",
      timeDisplay: "10:00",
      requiresUrlTime: false,
      venueName: "Tư Gia Nhà Trai",
      address: GROOM_ADDRESS,
      mapUrl: GROOM_MAP_URL,
      description: "",
    },
  ],

  /**
   * CÁC NHÓM KHÁCH MỜI ĐỊNH SẴN (?preset=... hoặc chọn trong invite-generator.html)
   */
  presets: {
    all: {
      label: "Toàn bộ lịch trình (6 sự kiện)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tiệc Thân Mật · Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: [
        "nap-tai",
        "tiec-than-mat-gai",
        "tiec-than-mat-trai",
        "dem-nhac-gai",
        "dem-nhac-trai",
        "thanh-hon",
      ],
      primaryEventId: "thanh-hon",
    },
    "nha-trai": {
      label: "Khách Nhà Trai (Tiệc 17/1 + Thành Hôn 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật Nhà Trai & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["tiec-than-mat-trai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nha-trai-full": {
      label: "Bạn & Anh Em Nhà Trai (Tiệc 17/1 + Đêm Nhạc 18/1 + Thành Hôn 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật · Đêm Nhạc & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["tiec-than-mat-trai", "dem-nhac-trai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nha-gai": {
      label: "Khách Nhà Gái (Tiệc 17/1 + Thành Hôn 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật Nhà Gái & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["tiec-than-mat-gai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nha-gai-full": {
      label: "Bạn & Anh Em Nhà Gái (Tiệc 17/1 + Đêm Nhạc 17/1 + Thành Hôn 19/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật · Đêm Nhạc & Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["tiec-than-mat-gai", "dem-nhac-gai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "tiec-than-mat-trai": {
      label: "Chỉ mời Tiệc Thân Mật Nhà Trai (17/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật Nhà Trai",
      countdownLabel: "Tiệc Thân Mật Nhà Trai",
      eventIds: ["tiec-than-mat-trai"],
      primaryEventId: "tiec-than-mat-trai",
    },
    "tiec-than-mat-gai": {
      label: "Chỉ mời Tiệc Thân Mật Nhà Gái (17/1)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Tiệc Thân Mật Nhà Gái",
      countdownLabel: "Tiệc Thân Mật Nhà Gái",
      eventIds: ["tiec-than-mat-gai"],
      primaryEventId: "tiec-than-mat-gai",
    },
    "dem-nhac-trai": {
      label: "Bạn bè — Đêm Nhạc Chung Vui Nhà Trai (Tối 18/1 · 19:00)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Đêm Nhạc Chung Vui Nhà Trai",
      countdownLabel: "Đêm Nhạc Chung Vui",
      eventIds: ["dem-nhac-trai"],
      primaryEventId: "dem-nhac-trai",
    },
    "dem-nhac-gai": {
      label: "Bạn bè — Đêm Nhạc Chung Vui Nhà Gái (Tối 17/1 · 19:00)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Đêm Nhạc Chung Vui Nhà Gái",
      countdownLabel: "Đêm Nhạc Chung Vui",
      eventIds: ["dem-nhac-gai"],
      primaryEventId: "dem-nhac-gai",
    },
    "nap-tai-nha-trai": {
      label: "Gia đình & Thân thiết Nhà Trai (Đủ 4 buổi)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tiệc Thân Mật · Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["nap-tai", "tiec-than-mat-trai", "dem-nhac-trai", "thanh-hon"],
      primaryEventId: "thanh-hon",
    },
    "nap-tai-nha-gai": {
      label: "Gia đình & Thân thiết Nhà Gái (Đủ 4 buổi)",
      inviteLead: "Thân mời",
      ceremonySubtitle: "Lễ Nạp Tài · Tiệc Thân Mật · Lễ Thành Hôn",
      countdownLabel: "Lễ Thành Hôn",
      eventIds: ["nap-tai", "tiec-than-mat-gai", "dem-nhac-gai", "thanh-hon"],
      primaryEventId: "thanh-hon",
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
      customQrImage: "",
    },
    bride: {
      role: "Mừng Cô Dâu",
      bankName: "Techcombank",
      bankCode: "TCB",
      accountName: "LE BICH NGOC",
      accountNumber: "19034567890123",
      branch: "",
      customQrImage: "",
    },
  },

  music: {
    enabled: true,
    useCustomMp3: false,
    mp3Path: "assets/audio/bgm.mp3",
    volume: 0.45,
    trackLabel: "Bật nhạc",
  },

  rsvp: {
    googleScriptUrl: "",
    deadlineText:
      "Vui lòng xác nhận trước ngày 14 · 01 · 2027 để gia đình đón tiếp chu đáo nhất nhé!",
  },
};
