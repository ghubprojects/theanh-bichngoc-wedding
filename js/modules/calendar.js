import { WEDDING_CONFIG } from "../config/wedding.js";
import { escapeHtml } from "./effects.js?v=p4";

/**
 * Tách chính xác năm/tháng/ngày từ chuỗi ISO (tránh lệ thuộc duy nhất calendar.month
 * khi đám cưới có buổi lễ vắt qua 2 tháng khác nhau).
 */
export function getEventDateParts(ev) {
  const match = String(ev?.isoStart || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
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

/**
 * Hiển thị lịch tháng dạng lưới T2–CN trực quan, đánh dấu các ngày hỷ sự của khách mời
 * và render dải chú thích gọn bên dưới để chạm nhảy thẳng tới từng thẻ địa điểm.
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
    const hasParty = dayEvents.some((e) => e.kind === "party");
    const isPrimary = hasCeremony || (defaultDay && d === defaultDay);
    const tone = hasCeremony
      ? "ceremony"
      : hasParty
      ? "party"
      : "engagement";

    const primaryDayEv =
      (isPrimary && dayEvents.find((e) => e.kind === "ceremony")) ||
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
      String(a.isoStart || "").localeCompare(String(b.isoStart || ""))
    );
    legendEl.innerHTML = sortedEvents
      .map((ev) => {
        const parts = getEventDateParts(ev);
        const dayStr = String(parts.day).padStart(2, "0");
        const monthStr = String(parts.month).padStart(2, "0");
        return `
          <button
            type="button"
            class="mcal-legend__item mcal-legend__item--${escapeHtml(ev.kind)}"
            data-jump-event="${escapeHtml(ev.id)}"
          >
            <span class="mcal-legend__dot" aria-hidden="true"></span>
            <span class="mcal-legend__date">${dayStr}/${monthStr} · ${escapeHtml(
          ev.timeDisplay
        )}</span>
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

  const targetMs = new Date(targetIso).getTime();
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
 * Tạo link Google Calendar trực tiếp — hoạt động mượt 100% trong Zalo iOS & Android.
 */
export function buildGoogleCalendarUrl(ev) {
  const title = `${ev.title} — ${WEDDING_CONFIG.couple.groom.shortName} & ${WEDDING_CONFIG.couple.bride.shortName}`;
  const location = `${ev.venueName}, ${ev.address}`;
  const details = `${ev.title} (${ev.timeDisplay} · ${ev.weekday}, ${ev.dateSolar}) — ${ev.venueName}`;
  const dates = `${toUtcCompact(ev.isoStart)}/${toUtcCompact(ev.isoEnd)}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
