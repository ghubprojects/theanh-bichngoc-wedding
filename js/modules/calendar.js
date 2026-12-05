import { WEDDING_CONFIG } from "../config/wedding.js?v=p5";
import { escapeHtml } from "./effects.js?v=p5";

/**
 * Tách chính xác năm/tháng/ngày từ chuỗi ISO hoặc dateIso (hỗ trợ sự kiện chưa gán giờ).
 */
export function getEventDateParts(ev) {
  const source = String(ev?.isoStart || ev?.dateIso || "");
  const match = source.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }
  return {
    year: WEDDING_CONFIG.calendar.year,
    month: WEDDING_CONFIG.calendar.month,
    day: ev?.dayOfMonth || 1,
  };
}

function getEventSortKey(ev) {
  if (ev?.isoStart) return String(ev.isoStart);
  if (ev?.dateIso) return `${ev.dateIso}T00:00:00+07:00`;
  return String(ev?.dayOfMonth || "").padStart(2, "0");
}

/**
 * Hiển thị lịch tháng dạng lưới T2–CN trực quan, đánh dấu các ngày hỷ sự của khách mời
 * và render dải chú thích gọn bên dưới để chạm nhảy thẳng tới từng dòng lịch trình.
 */
export function renderMonthlyCalendar(
  containerEl,
  events,
  onJumpEvent,
  defaultDay,
  legendEl = null
) {
  if (!containerEl) return;

  const fallbackParts = events.length ? getEventDateParts(events[0]) : null;
  const year = WEDDING_CONFIG.calendar?.year || fallbackParts?.year || 2027;
  const month = WEDDING_CONFIG.calendar?.month || fallbackParts?.month || 1;

  const dayMap = new Map();
  for (const ev of events) {
    const parts = getEventDateParts(ev);
    if (parts.year !== year || parts.month !== month) continue;
    if (!dayMap.has(parts.day)) dayMap.set(parts.day, []);
    dayMap.get(parts.day).push(ev);
  }

  const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const headerHtml = weekdays
    .map(
      (w, idx) =>
        `<span class="mcal-dow${idx === 6 ? " mcal-dow--sun" : ""}" role="columnheader">${w}</span>`
    )
    .join("");

  const leadingBlanks = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();

  let cellsHtml = "";
  for (let i = 0; i < leadingBlanks; i += 1) {
    cellsHtml += `<span class="mcal-cell mcal-blank" aria-hidden="true"></span>`;
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dayEvents = dayMap.get(d);
    if (!dayEvents || dayEvents.length === 0) {
      cellsHtml += `<span class="mcal-cell mcal-day">${d}</span>`;
      continue;
    }

    const hasCeremony = dayEvents.some((e) => e.kind === "ceremony");
    const hasBanquet = dayEvents.some((e) => e.kind === "banquet");
    const hasParty = dayEvents.some((e) => e.kind === "party");
    const isPrimary = hasCeremony || (defaultDay && d === defaultDay);
    const tone = hasCeremony
      ? "ceremony"
      : hasBanquet
      ? "banquet"
      : hasParty
      ? "party"
      : "engagement";

    const primaryDayEv =
      (isPrimary && dayEvents.find((e) => e.kind === "ceremony")) ||
      dayEvents.find((e) => e.kind === "banquet") ||
      dayEvents[0];
    const titles = dayEvents.map((e) => e.shortTitle).join(" & ");

    cellsHtml += `
      <button
        type="button"
        class="mcal-cell mcal-day mcal-day--event mcal-day--${tone}${
      isPrimary ? " is-primary" : ""
    }"
        data-jump-event="${escapeHtml(primaryDayEv.id)}"
        title="${escapeHtml(titles)}"
        aria-label="Ngày ${d} tháng ${month}: ${escapeHtml(titles)}"
      >
        <span class="mcal-day__num">${d}</span>
        <span class="mcal-day__dot" aria-hidden="true"></span>
      </button>
    `;
  }

  containerEl.innerHTML = headerHtml + cellsHtml;

  if (legendEl) {
    const sortedEvents = [...events].sort((a, b) =>
      getEventSortKey(a).localeCompare(getEventSortKey(b))
    );
    legendEl.innerHTML = sortedEvents
      .map((ev) => {
        const parts = getEventDateParts(ev);
        const dayStr = String(parts.day).padStart(2, "0");
        const monthStr = String(parts.month).padStart(2, "0");
        const dateTimeStr = ev.timeDisplay
          ? `${dayStr}/${monthStr} · ${ev.timeDisplay}`
          : `${dayStr}/${monthStr}`;
        return `
          <button
            type="button"
            class="mcal-legend__item mcal-legend__item--${escapeHtml(ev.kind)}"
            data-jump-event="${escapeHtml(ev.id)}"
          >
            <span class="mcal-legend__dot" aria-hidden="true"></span>
            <span class="mcal-legend__date">${escapeHtml(dateTimeStr)}</span>
            <span class="mcal-legend__title">${escapeHtml(ev.shortTitle)}</span>
            <span class="mcal-legend__arrow" aria-hidden="true">↴</span>
          </button>
        `;
      })
      .join("");
  }

  const bindJumpHandlers = (root) => {
    if (!root) return;
    root.querySelectorAll("[data-jump-event]").forEach((btn) => {
      btn.addEventListener("click", () => {
        onJumpEvent?.(btn.dataset.jumpEvent);
      });
    });
  };

  bindJumpHandlers(containerEl);
  bindJumpHandlers(legendEl);
}

export function initCountdown(targetIso, targetTitle) {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minsEl = document.getElementById("cd-mins");
  const secsEl = document.getElementById("cd-secs");
  const labelEl = document.getElementById("cd-label");
  const gridEl = document.getElementById("cd-grid");
  const doneEl = document.getElementById("cd-done-msg");

  if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

  if (labelEl && targetTitle) {
    labelEl.textContent = `Đếm ngược tới ${targetTitle}`;
  }

  const parsedMs = new Date(targetIso).getTime();
  const targetMs = Number.isFinite(parsedMs)
    ? parsedMs
    : new Date("2027-01-19T10:00:00+07:00").getTime();
  let timerId = null;

  const tick = () => {
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      if (gridEl) gridEl.hidden = true;
      if (doneEl) doneEl.hidden = false;
      if (labelEl) labelEl.textContent = "Happy Wedding Day";
      if (timerId) clearInterval(timerId);
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    daysEl.textContent = String(days).padStart(2, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minsEl.textContent = String(mins).padStart(2, "0");
    secsEl.textContent = String(secs).padStart(2, "0");
  };

  tick();
  timerId = setInterval(tick, 1000);
}

function toUtcCompact(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

/**
 * Tạo link Google Calendar trực tiếp — hỗ trợ cả sự kiện có giờ và sự kiện cả ngày khi chưa gán giờ.
 */
export function buildGoogleCalendarUrl(ev) {
  const title = `${ev.title} — ${WEDDING_CONFIG.couple.groom.shortName} & ${WEDDING_CONFIG.couple.bride.shortName}`;
  const location = `${ev.venueName}, ${ev.address}`;
  const timePart = ev.timeDisplay ? `${ev.timeDisplay} · ` : "";
  const details = `${ev.title} (${timePart}${ev.weekday}, ${ev.dateSolar}) — ${ev.venueName}`;

  let dates = "";
  if (ev.isoStart && ev.isoEnd) {
    dates = `${toUtcCompact(ev.isoStart)}/${toUtcCompact(ev.isoEnd)}`;
  } else {
    const parts = getEventDateParts(ev);
    const pad = (n) => String(n).padStart(2, "0");
    const startDay = `${parts.year}${pad(parts.month)}${pad(parts.day)}`;
    const next = new Date(parts.year, parts.month - 1, parts.day + 1);
    const endDay = `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`;
    dates = `${startDay}/${endDay}`;
  }

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
