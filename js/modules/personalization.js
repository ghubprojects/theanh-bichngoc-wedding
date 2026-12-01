import { WEDDING_CONFIG } from "../config/wedding.js";

/**
 * Đọc tham số URL để cá nhân hóa thiệp cưới cho từng khách mời:
 * - ?to=Anh+Minh            -> Hiện "Trân trọng kính mời Anh Minh" & tự điền form RSVP
 * - ?preset=nha-trai        -> Nhóm sự kiện định sẵn (all, nha-trai, nha-gai, tiec-toi-trai, tiec-toi-gai, nap-tai-nha-trai, nap-tai-nha-gai)
 * - ?events=nap-tai,vu-quy  -> Tự chọn chính xác danh sách ID sự kiện (ưu tiên cao hơn preset)
 * - ?lead=...               -> Tùy chỉnh dòng lời dẫn mời (VD: "Thân mời người bạn quý")
 * - ?gift=0                 -> Ẩn nút Hộp Hỷ Mừng Cưới cho riêng link này
 * - ?open=1                 -> Bỏ qua màn phong bì (tiện cho xem nhanh)
 */
export function getGuestContext() {
  const params = new URLSearchParams(window.location.search);

  const rawTo = (params.get("to") || "").trim();
  const guestName = rawTo ? sanitizeText(rawTo) : "Bạn & Người Thương";
  const hasCustomGuest = Boolean(rawTo);

  const presetKey = (params.get("preset") || "all").trim().toLowerCase();
  const preset = WEDDING_CONFIG.presets[presetKey] || WEDDING_CONFIG.presets.all;

  const rawEvents = (params.get("events") || "").trim();
  let selectedIds = [...preset.eventIds];
  let isCustomEvents = false;

  if (rawEvents) {
    const requested = rawEvents
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const validIds = new Set(WEDDING_CONFIG.events.map((e) => e.id));
    const filtered = requested.filter((id) => validIds.has(id));
    if (filtered.length > 0) {
      selectedIds = filtered;
      isCustomEvents = true;
    }
  }

  const allEvents = WEDDING_CONFIG.events;
  const invitedEvents = allEvents.filter((ev) => selectedIds.includes(ev.id));
  const finalEvents = invitedEvents.length > 0 ? invitedEvents : allEvents;

  const isFiltered = finalEvents.length < allEvents.length;

  // Chọn sự kiện tiêu điểm (cho Hero date & Countdown)
  const primaryEvent =
    finalEvents.find((e) => e.id === preset.primaryEventId) ||
    finalEvents.find((e) => e.kind === "ceremony") ||
    finalEvents[finalEvents.length - 1];

  const customLead = (params.get("lead") || "").trim();
  const inviteLead = customLead ? sanitizeText(customLead) : preset.inviteLead;

  let ceremonySubtitle = preset.ceremonySubtitle;
  if (isCustomEvents) {
    ceremonySubtitle = finalEvents.map((e) => e.shortTitle).join(" · ");
  }

  const giftParam = params.get("gift");
  const showGiftBox =
    WEDDING_CONFIG.giftBox.enabled && giftParam !== "0" && giftParam !== "false";

  const skipEnvelope = params.get("open") === "1";

  const countdownLabel =
    !isCustomEvents && preset.countdownLabel
      ? preset.countdownLabel
      : primaryEvent.shortTitle.replace(/\s*\([^)]*\)/g, "").trim();

  const nonSharedSides = finalEvents
    .map((e) => e.side)
    .filter((s) => s && s !== "chung");
  const hasGai = nonSharedSides.includes("gai");
  const hasTrai = nonSharedSides.includes("trai");
  const defaultGiftSide = hasGai && !hasTrai ? "bride" : "groom";

  return {
    guestName,
    hasCustomGuest,
    inviteLead,
    ceremonySubtitle,
    countdownLabel,
    defaultGiftSide,
    presetKey: WEDDING_CONFIG.presets[presetKey] ? presetKey : "all",
    presetLabel: isCustomEvents
      ? finalEvents.map((e) => e.shortTitle).join(" + ")
      : preset.label,
    invitedEvents: finalEvents,
    allEvents,
    primaryEvent,
    isFiltered,
    showGiftBox,
    skipEnvelope,
  };
}

function sanitizeText(str) {
  return str.replace(/[<>]/g, "").slice(0, 80);
}
