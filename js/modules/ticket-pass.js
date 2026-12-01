import { WEDDING_CONFIG } from "../config/wedding.js";
import { getEventDateParts } from "./calendar.js?v=p4";
import { escapeHtml, showToast, stripVietnameseAccents } from "./effects.js?v=p4";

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
      <div class="pass-ticket__head">
        <span class="pass-ticket__brand">${escapeHtml(
          WEDDING_CONFIG.couple.monogram
        )} · THIỆP XÁC NHẬN</span>
        <span class="pass-ticket__serial">${serial}</span>
      </div>

      <div class="pass-ticket__couple">
        <img class="pass-ticket__avatar" src="${PASS_AVATAR_SRC}" alt="" />
        <div>
          <span class="pass-ticket__couple-label">Trân trọng đón tiếp</span>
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
        <div class="lacquer-seal lacquer-seal--sm pass-ticket__seal" aria-hidden="true">
          <span>${escapeHtml(WEDDING_CONFIG.couple.monogram)}</span>
        </div>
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

  // 1. Background Lacquer Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#12090b");
  bgGrad.addColorStop(0.55, "#1d0f13");
  bgGrad.addColorStop(1, "#12090b");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top radial vermilion warmth
  const glow = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 560);
  glow.addColorStop(0, "rgba(122, 17, 29, 0.28)");
  glow.addColorStop(1, "rgba(18, 9, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Gold Mist Double Hairline Borders
  ctx.strokeStyle = "rgba(223, 197, 155, 0.42)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 4);
  ctx.stroke();

  ctx.strokeStyle = "rgba(223, 197, 155, 0.16)";
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 2);
  ctx.stroke();

  // 3. Header Band
  const serial = computeSerialCode(state.guestName, state.selectedEventIds);
  const dateText = formatPassDateRange(state.selectedEventIds);
  ctx.fillStyle = "#dfc59b";
  ctx.font = '500 22px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(`${WEDDING_CONFIG.couple.monogram}  ·  THIỆP XÁC NHẬN`, 104, 136);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(223, 197, 155, 0.72)";
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText(serial, W - 104, 136);

  // 4. Couple Circular Avatar Portrait
  const cx = W / 2;
  const cy = 315;
  const radius = 118;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(223, 197, 155, 0.45)";
  ctx.lineWidth = 1.5;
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
  ctx.fillStyle = "#dfc59b";
  ctx.font = 'italic 400 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText("Save The Date", cx, 492);

  ctx.fillStyle = "#f9f5ee";
  ctx.font = '400 84px "Cormorant Garamond", Georgia, serif';
  const coupleStr = `${WEDDING_CONFIG.couple.groom.shortName}  &  ${WEDDING_CONFIG.couple.bride.shortName}`;
  ctx.fillText(coupleStr, cx, 578);

  // 6. Clean Hairline Divider
  const tearY = 656;
  ctx.save();
  ctx.strokeStyle = "rgba(223, 197, 155, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(104, tearY);
  ctx.lineTo(W - 104, tearY);
  ctx.stroke();
  ctx.restore();

  // 7. Guest Details
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(223, 197, 155, 0.72)";
  ctx.font = '500 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText("KHÁCH MỜI DANH DỰ", 104, 750);

  ctx.fillStyle = "#f9f5ee";
  ctx.font = '400 62px "Cormorant Garamond", Georgia, serif';
  const nameLines = wrapTextLines(ctx, state.guestName, 610).slice(0, 2);
  nameLines.forEach((ln, idx) => {
    ctx.fillText(ln, 104, 822 + idx * 66);
  });

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(223, 197, 155, 0.72)";
  ctx.font = '500 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText("SỐ LƯỢNG", W - 104, 750);

  ctx.fillStyle = "#dfc59b";
  ctx.font = '400 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${state.guestCount} khách`, W - 104, 822);

  // 8. Confirmed Events List
  const evStartY = nameLines.length > 1 ? 956 : 920;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(223, 197, 155, 0.72)";
  ctx.font = '500 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText("CÁC BUỔI THAM DỰ", 104, evStartY);

  let pillY = evStartY + 34;
  (state.selectedEventNames || []).slice(0, 5).forEach((evName) => {
    ctx.fillStyle = "rgba(223, 197, 155, 0.08)";
    ctx.strokeStyle = "rgba(223, 197, 155, 0.28)";
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, 104, pillY, W - 208, 62, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f9f5ee";
    ctx.font = '400 26px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`—   ${evName}`, 134, pillY + 41);
    pillY += 76;
  });

  // 9. Footer & Vermilion Lacquer Seal
  ctx.textAlign = "left";
  ctx.fillStyle = "#dfc59b";
  ctx.font = '500 28px "Be Vietnam Pro", sans-serif';
  ctx.fillText(dateText, 104, 1368);

  ctx.fillStyle = "rgba(249, 245, 238, 0.56)";
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText("Rất hân hạnh được đón tiếp bạn trong ngày vui!", 104, 1406);

  // Minimal Square Vermilion Lacquer Seal in bottom-right
  const sealSize = 84;
  const sealX = W - 104 - sealSize;
  const sealY = 1332;
  ctx.fillStyle = "#961a27";
  drawRoundedRect(ctx, sealX, sealY, sealSize, sealSize, 3);
  ctx.fill();
  ctx.strokeStyle = "rgba(249, 245, 238, 0.45)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, sealX + 7, sealY + 7, sealSize - 14, sealSize - 14, 2);
  ctx.stroke();
  ctx.fillStyle = "#f9f5ee";
  ctx.textAlign = "center";
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(WEDDING_CONFIG.couple.monogram, sealX + sealSize / 2, sealY + 50);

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
