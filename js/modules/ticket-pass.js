import { WEDDING_CONFIG } from "../config/wedding.js";
import { getEventDateParts } from "./calendar.js";
import { escapeHtml, showToast, stripVietnameseAccents } from "./effects.js";

const PASS_AVATAR_SRC = "assets/images/gallery/do-co-dien/09-thumb.webp";

function resolveConfirmedEvents(selectedEventIds) {
  const idSet = new Set(Array.isArray(selectedEventIds) ? selectedEventIds : []);
  const matched = WEDDING_CONFIG.events.filter((ev) => idSet.has(ev.id));
  const list =
    matched.length > 0
      ? matched
      : [WEDDING_CONFIG.events[WEDDING_CONFIG.events.length - 1]];
  return [...list].sort((a, b) =>
    String(a.isoStart || "").localeCompare(String(b.isoStart || ""))
  );
}

function formatPassDateRange(selectedEventIds) {
  const events = resolveConfirmedEvents(selectedEventIds);
  const pad = (n) => String(n).padStart(2, "0");

  const seen = new Set();
  const dates = [];
  for (const ev of events) {
    const p = getEventDateParts(ev);
    const key = `${p.year}-${pad(p.month)}-${pad(p.day)}`;
    if (!seen.has(key)) {
      seen.add(key);
      dates.push(p);
    }
  }

  if (dates.length === 0) return "19 · 01 · 2027";
  if (dates.length === 1) {
    const d = dates[0];
    return `${pad(d.day)} · ${pad(d.month)} · ${d.year}`;
  }

  const sameMonth = dates.every(
    (d) => d.month === dates[0].month && d.year === dates[0].year
  );
  if (sameMonth) {
    const days = dates.map((d) => d.day);
    const isContiguous = days.every((d, i) => i === 0 || d === days[i - 1] + 1);
    const tail = `${pad(dates[0].month)} · ${dates[0].year}`;
    return isContiguous
      ? `${pad(days[0])} – ${pad(days[days.length - 1])} · ${tail}`
      : `${days.map(pad).join(", ")} · ${tail}`;
  }

  return `${dates.map((d) => `${pad(d.day)}/${pad(d.month)}`).join(", ")} · ${
    dates[dates.length - 1].year
  }`;
}

function computeSerialCode(guestName, selectedEventIds) {
  const events = resolveConfirmedEvents(selectedEventIds);
  const primary =
    events.find((ev) => ev.kind === "ceremony") || events[events.length - 1];
  const parts = primary ? getEventDateParts(primary) : { day: 19, month: 1 };
  const ddmm = `${String(parts.day).padStart(2, "0")}${String(
    parts.month
  ).padStart(2, "0")}`;

  const clean = stripVietnameseAccents(guestName || "VIP").toUpperCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 9999;
  }
  const suffix = String(1000 + (hash % 8999));
  return `#AN-${ddmm}-${suffix}`;
}

export function renderWeddingPass(containerEl, state) {
  if (!containerEl) return;

  if (!state || state.attendance !== "yes") {
    containerEl.hidden = true;
    containerEl.innerHTML = "";
    return;
  }

  const serial = computeSerialCode(state.guestName, state.selectedEventIds);
  const dateText = formatPassDateRange(state.selectedEventIds);
  const groom = WEDDING_CONFIG.couple.groom.shortName;
  const bride = WEDDING_CONFIG.couple.bride.shortName;

  const eventsHtml = (state.selectedEventNames || [])
    .map((ev) => `<span class="pass-ticket__event-chip">${escapeHtml(ev)}</span>`)
    .join("");

  containerEl.innerHTML = `
    <div class="pass-ticket">
      <div class="pass-ticket__notch pass-ticket__notch--left" aria-hidden="true"></div>
      <div class="pass-ticket__notch pass-ticket__notch--right" aria-hidden="true"></div>

      <div class="pass-ticket__head">
        <span class="pass-ticket__brand">${escapeHtml(
          WEDDING_CONFIG.couple.monogram
        )} · WEDDING PASS</span>
        <span class="pass-ticket__serial">${serial}</span>
      </div>

      <div class="pass-ticket__couple">
        <img class="pass-ticket__avatar" src="${PASS_AVATAR_SRC}" alt="" />
        <div>
          <span class="pass-ticket__couple-label">Thiệp Xác Nhận</span>
          <strong class="pass-ticket__couple-names">${escapeHtml(groom)} &amp; ${escapeHtml(
            bride
          )}</strong>
        </div>
      </div>

      <div class="pass-ticket__divider" aria-hidden="true"></div>

      <div class="pass-ticket__grid">
        <div>
          <span class="pass-ticket__label">Khách mời</span>
          <strong class="pass-ticket__value pass-ticket__guest">${escapeHtml(
            state.guestName
          )}</strong>
        </div>
        <div>
          <span class="pass-ticket__label">Số lượng</span>
          <strong class="pass-ticket__value">${state.guestCount} khách</strong>
        </div>
      </div>

      <div class="pass-ticket__events-wrap">
        <span class="pass-ticket__label">Lịch tham dự</span>
        <div class="pass-ticket__events">${eventsHtml}</div>
      </div>

      <div class="pass-ticket__foot">
        <span class="pass-ticket__date">${escapeHtml(dateText)}</span>
        <svg class="pass-ticket__barcode" viewBox="0 0 120 26" aria-hidden="true">
          <rect x="0" y="2" width="3" height="22" fill="currentColor" />
          <rect x="6" y="2" width="1.5" height="22" fill="currentColor" />
          <rect x="11" y="2" width="4" height="22" fill="currentColor" />
          <rect x="18" y="2" width="2" height="22" fill="currentColor" />
          <rect x="23" y="2" width="1.5" height="22" fill="currentColor" />
          <rect x="28" y="2" width="5" height="22" fill="currentColor" />
          <rect x="36" y="2" width="2" height="22" fill="currentColor" />
          <rect x="42" y="2" width="3.5" height="22" fill="currentColor" />
          <rect x="49" y="2" width="1.5" height="22" fill="currentColor" />
          <rect x="54" y="2" width="4" height="22" fill="currentColor" />
          <rect x="62" y="2" width="2" height="22" fill="currentColor" />
          <rect x="67" y="2" width="3" height="22" fill="currentColor" />
          <rect x="74" y="2" width="1.5" height="22" fill="currentColor" />
          <rect x="79" y="2" width="5" height="22" fill="currentColor" />
          <rect x="88" y="2" width="2" height="22" fill="currentColor" />
          <rect x="94" y="2" width="3" height="22" fill="currentColor" />
          <rect x="100" y="2" width="1.5" height="22" fill="currentColor" />
          <rect x="105" y="2" width="4" height="22" fill="currentColor" />
          <rect x="112" y="2" width="2.5" height="22" fill="currentColor" />
          <rect x="117" y="2" width="3" height="22" fill="currentColor" />
        </svg>
      </div>
    </div>
  `;

  containerEl.hidden = false;
  containerEl.removeAttribute("hidden");
}

function loadSameOriginImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function showPassImageModal(dataUrl) {
  const existing = document.getElementById("pass-preview-backdrop");
  if (existing) existing.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "pass-preview-backdrop";
  backdrop.className = "modal-backdrop pass-preview-backdrop is-open";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Ảnh Thiệp Xác Nhận");
  backdrop.innerHTML = `
    <div class="pass-preview-modal">
      <button type="button" class="gift-modal__close pass-preview-modal__close" aria-label="Đóng xem ảnh">&times;</button>
      <p class="pass-preview-modal__hint">Chạm giữ vào ảnh bên dưới để lưu về máy</p>
      <img class="pass-preview-modal__img" src="${dataUrl}" alt="Thiệp Xác Nhận Tham Dự" />
    </div>
  `;

  document.body.appendChild(backdrop);
  document.body.style.overflow = "hidden";

  const closeBtn = backdrop.querySelector(".pass-preview-modal__close");
  const closeModal = () => {
    document.body.style.overflow = "";
    document.removeEventListener("keydown", onKeyDown);
    backdrop.remove();
  };
  const onKeyDown = (e) => {
    if (e.key === "Escape") closeModal();
  };

  closeBtn?.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.addEventListener("keydown", onKeyDown);
  closeBtn?.focus();
}

export async function downloadWeddingPassPng(state) {
  if (!state || state.attendance !== "yes") return;

  try {
    await document.fonts.ready;
  } catch {
    // Continue gracefully
  }

  const avatarImg = await loadSameOriginImage(PASS_AVATAR_SRC);

  const W = 1080;
  const H = 1480;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Background Velvet Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#1c0e13");
  bgGrad.addColorStop(0.55, "#2b131b");
  bgGrad.addColorStop(1, "#14090d");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top radial rose glow
  const glow = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 560);
  glow.addColorStop(0, "rgba(168, 31, 50, 0.34)");
  glow.addColorStop(1, "rgba(168, 31, 50, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Champagne Double Borders
  ctx.strokeStyle = "rgba(231, 204, 166, 0.45)";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 14);
  ctx.stroke();

  ctx.strokeStyle = "rgba(231, 204, 166, 0.2)";
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 10);
  ctx.stroke();

  // 3. Header Band
  const serial = computeSerialCode(state.guestName, state.selectedEventIds);
  const dateText = formatPassDateRange(state.selectedEventIds);
  ctx.fillStyle = "#e7cca6";
  ctx.font = '400 26px "Stack Sans Notch", "Newsreader", Georgia, serif';
  ctx.textAlign = "left";
  ctx.fillText(`${WEDDING_CONFIG.couple.monogram}  ·  WEDDING PASS`, 104, 136);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(231, 204, 166, 0.72)";
  ctx.font = '400 24px "Stack Sans Headline", "Newsreader", Georgia, serif';
  ctx.fillText(serial, W - 104, 136);

  // 4. Couple Circular Avatar Portrait
  const cx = W / 2;
  const cy = 315;
  const radius = 118;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(231, 204, 166, 0.6)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max(
      (radius * 2) / avatarImg.width,
      (radius * 2) / avatarImg.height
    );
    const dw = avatarImg.width * scale;
    const dh = avatarImg.height * scale;
    ctx.drawImage(avatarImg, cx - dw / 2, cy - dh * 0.35, dw, dh);
    ctx.restore();
  }

  // 5. Couple Names
  ctx.textAlign = "center";
  ctx.fillStyle = "#e7cca6";
  ctx.font = '400 68px "Italianno", Georgia, serif';
  ctx.fillText("Save The Date", cx, 495);

  ctx.fillStyle = "#ffffff";
  ctx.font = '500 82px "Cormorant Garamond", Georgia, serif';
  const coupleStr = `${WEDDING_CONFIG.couple.groom.shortName}  &  ${WEDDING_CONFIG.couple.bride.shortName}`;
  ctx.fillText(coupleStr, cx, 578);

  // 6. Perforated Tear Line & Side Notches
  const tearY = 660;
  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = "rgba(231, 204, 166, 0.35)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(96, tearY);
  ctx.lineTo(W - 96, tearY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#0e070a";
  ctx.beginPath();
  ctx.arc(48, tearY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W - 48, tearY, 26, 0, Math.PI * 2);
  ctx.fill();

  // 7. Guest Details
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(231, 204, 166, 0.72)";
  ctx.font = '600 22px "Newsreader", Georgia, serif';
  ctx.fillText("KHÁCH MỜI DANH DỰ", 104, 754);

  ctx.fillStyle = "#ffffff";
  ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
  const nameLines = wrapTextLines(ctx, state.guestName, 610).slice(0, 2);
  nameLines.forEach((ln, idx) => {
    ctx.fillText(ln, 104, 824 + idx * 66);
  });

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(231, 204, 166, 0.72)";
  ctx.font = '600 22px "Newsreader", Georgia, serif';
  ctx.fillText("SỐ LƯỢNG", W - 104, 754);

  ctx.fillStyle = "#e7cca6";
  ctx.font = '600 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${state.guestCount} khách`, W - 104, 824);

  // 8. Confirmed Events List
  const evStartY = nameLines.length > 1 ? 956 : 920;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(231, 204, 166, 0.72)";
  ctx.font = '600 22px "Newsreader", Georgia, serif';
  ctx.fillText("CÁC BUỔI THAM DỰ", 104, evStartY);

  let pillY = evStartY + 34;
  (state.selectedEventNames || []).slice(0, 5).forEach((evName) => {
    ctx.fillStyle = "rgba(231, 204, 166, 0.12)";
    ctx.strokeStyle = "rgba(231, 204, 166, 0.36)";
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 104, pillY, W - 208, 62, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fdfaf6";
    ctx.font = '500 28px "Newsreader", Georgia, serif';
    ctx.fillText(`✓   ${evName}`, 134, pillY + 41);
    pillY += 76;
  });

  // 9. Footer & Barcode
  ctx.textAlign = "left";
  ctx.fillStyle = "#e7cca6";
  ctx.font = '400 32px "Stack Sans Notch", "Newsreader", Georgia, serif';
  ctx.fillText(dateText, 104, 1372);

  ctx.fillStyle = "rgba(255, 255, 255, 0.56)";
  ctx.font = '400 22px "Newsreader", Georgia, serif';
  ctx.fillText("Rất hân hạnh được đón tiếp bạn trong ngày vui!", 104, 1408);

  // Barcode graphic on bottom right
  const barWidths = [6, 3, 8, 4, 3, 10, 4, 7, 3, 8, 4, 6, 3, 10, 4, 6, 3, 8, 5, 6];
  let bx = W - 360;
  ctx.fillStyle = "rgba(231, 204, 166, 0.85)";
  barWidths.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(bx, 1342, bw * 1.6, 62);
    }
    bx += bw * 2.3;
  });

  // 10. Export PNG (safe In-App Browser overlay + standard download)
  const isInAppBrowser =
    /Zalo|FBAN|FBAV|Instagram|Line|MicroMessenger/i.test(navigator.userAgent);

  if (isInAppBrowser) {
    try {
      const dataUrl = canvas.toDataURL("image/png");
      showPassImageModal(dataUrl);
      showToast("Chạm giữ vào ảnh để lưu Thiệp Xác Nhận về máy nhé!");
      return;
    } catch {
      // Fallback xuống download bên dưới
    }
  }

  const triggerDownloadUrl = (url, shouldRevoke) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = "thiep-xac-nhan-the-anh-bich-ngoc.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (shouldRevoke) {
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    showToast("Đã lưu ảnh Thiệp Xác Nhận (.PNG) về máy!");
  };

  try {
    canvas.toBlob((blob) => {
      if (blob) {
        triggerDownloadUrl(URL.createObjectURL(blob), true);
      } else {
        triggerDownloadUrl(canvas.toDataURL("image/png"), false);
      }
    }, "image/png");
  } catch {
    try {
      showPassImageModal(canvas.toDataURL("image/png"));
      showToast("Chạm giữ vào ảnh để lưu Thiệp Xác Nhận về máy nhé!");
    } catch {
      showToast("Bạn có thể chụp màn hình Thiệp Xác Nhận để lưu lại nhé!");
    }
  }
}
