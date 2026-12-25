import { WEDDING_CONFIG } from "../config/wedding.js?v=v19";

const EVENT_ALIASES = {
  "tiec-toi-trai": "dem-nhac-trai",
  "tiec-toi-gai": "dem-nhac-gai",
  "vu-quy": "thanh-hon",
};

const PRESET_ALIASES = {
  "tiec-toi-trai": "dem-nhac-trai",
  "tiec-toi-gai": "dem-nhac-gai",
};

/**
 * Chuẩn hóa tham số giờ từ URL (?time=10:30, ?time=10h30, ?time=16h) -> "HH:MM" hoặc "".
 */
export function parseUrlTime(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return "";
  const match = s.match(/^(\d{1,2})(?:[:hH](\d{1,2}))?$/);
  if (!match) return "";
  const h = Number(match[1]);
  const m = match[2] !== undefined ? Number(match[2]) : 0;
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return "";
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function buildIsoFromDateAndTime(dateIso, hhmm, addHours = 0) {
  const [hStr, mStr] = hhmm.split(":");
  let totalMin = Number(hStr) * 60 + Number(mStr) + Math.round(addHours * 60);
  totalMin = Math.min(23 * 60 + 45, Math.max(0, totalMin));
  const hh = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const mm = String(totalMin % 60).padStart(2, "0");
  return `${dateIso}T${hh}:${mm}:00+07:00`;
}

function applyUrlTimes(events, { timeCommon, timeGai, timeTrai }) {
  return events.map((ev) => {
    if (!ev.requiresUrlTime) return { ...ev };

    const resolved =
      ev.side === "gai"
        ? timeGai || timeCommon
        : ev.side === "trai"
        ? timeTrai || timeCommon
        : timeCommon;

    if (!resolved) {
      return {
        ...ev,
        timeDisplay: "",
        isoStart: "",
        isoEnd: "",
        missingTime: true,
      };
    }

    const dateIso = ev.dateIso || "2027-01-17";
    return {
      ...ev,
      timeDisplay: resolved,
      isoStart: buildIsoFromDateAndTime(dateIso, resolved, 0),
      isoEnd: buildIsoFromDateAndTime(dateIso, resolved, 2),
      missingTime: false,
    };
  });
}

/**
 * Đọc tham số URL để cá nhân hóa thiệp cưới cho từng khách mời:
 * - ?to=Anh+Minh            -> Hiện "Thân mời Anh Minh" & tự điền form RSVP
 * - ?preset=nha-trai        -> Nhóm sự kiện định sẵn
 * - ?events=nap-tai,thanh-hon -> Tự chọn chính xác danh sách ID sự kiện
 * - ?time=10:30             -> Giờ Tiệc Thân Mật (hoặc ?time-gai=..., ?time-trai=...)
 * - ?lead=...               -> Tùy chỉnh dòng lời dẫn mời
 * - ?gift=0                 -> Ẩn nút Hộp Hỷ Mừng Cưới cho riêng link này
 * - ?open=1                 -> Bỏ qua màn Premiere
 */
export function getGuestContext() {
  const params = new URLSearchParams(window.location.search);

  const rawTo = (params.get("to") || "").trim();
  const guestName = rawTo ? sanitizeText(rawTo) : "Bạn & Người Thương";
  const hasCustomGuest = Boolean(rawTo);

  const rawPreset = (params.get("preset") || "all").trim().toLowerCase();
  const mappedPreset = PRESET_ALIASES[rawPreset] || rawPreset;
  const presetKey = WEDDING_CONFIG.presets[mappedPreset] ? mappedPreset : "all";
  const preset = WEDDING_CONFIG.presets[presetKey];

  const timeCommon = parseUrlTime(params.get("time"));
  const timeGai = parseUrlTime(params.get("time-gai"));
  const timeTrai = parseUrlTime(params.get("time-trai"));

  const allEvents = applyUrlTimes(WEDDING_CONFIG.events, {
    timeCommon,
    timeGai,
    timeTrai,
  });

  const rawEvents = (params.get("events") || "").trim();
  let selectedIds = [...preset.eventIds];
  let isCustomEvents = false;

  if (rawEvents) {
    const validIds = new Set(allEvents.map((e) => e.id));
    const requested = rawEvents
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .map((s) => EVENT_ALIASES[s] || s)
      .filter((id) => validIds.has(id));
    const unique = [...new Set(requested)];
    if (unique.length > 0) {
      selectedIds = unique;
      isCustomEvents = true;
    }
  }

  const invitedEvents = allEvents.filter((ev) => selectedIds.includes(ev.id));
  const finalEvents = invitedEvents.length > 0 ? invitedEvents : allEvents;
  const isFiltered = finalEvents.length < allEvents.length;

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

  const countdownIso =
    primaryEvent.isoStart ||
    (primaryEvent.dateIso
      ? `${primaryEvent.dateIso}T10:00:00+07:00`
      : "2027-01-19T10:00:00+07:00");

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
    countdownIso,
    banquetTime: timeCommon || timeTrai || timeGai || "",
    defaultGiftSide,
    presetKey,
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
