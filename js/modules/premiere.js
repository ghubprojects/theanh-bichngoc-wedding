/**
 * Nghi thức mở màn MV Premiere 1 chạm:
 * - Bấm "Mở Thiệp & Lên Nhạc" -> kích hoạt âm thanh đồng bộ trong cử chỉ người dùng
 * - Chạy montage nhanh 3 nhịp ảnh (Tinh khôi -> Vũ điệu hoa trắng -> Việt phục Song Hỷ) trong 1.5s
 * - Kéo rèm điện ảnh lên mở thẳng vào Hero với Ken Burns slow-zoom.
 */
export function initPremiere({ guestContext, onStartMusic, onRevealHero }) {
  const overlay = document.getElementById("premiere-overlay");
  const leadEl = document.getElementById("premiere-lead");
  const guestEl = document.getElementById("premiere-guest");
  const playBtn = document.getElementById("premiere-play-btn");
  const silentBtn = document.getElementById("premiere-silent-btn");
  const beats = overlay ? Array.from(overlay.querySelectorAll(".montage-beat")) : [];

  if (leadEl) leadEl.textContent = guestContext.inviteLead;
  if (guestEl) guestEl.textContent = guestContext.guestName;

  const revealSite = () => {
    document.body.classList.remove("premiere-locked");
    document.body.classList.add("premiere-ready");
    onRevealHero?.();
  };

  if (!overlay || guestContext.skipEnvelope) {
    if (overlay) {
      overlay.classList.add("is-skipped", "is-hidden");
      overlay.setAttribute("aria-hidden", "true");
    }
    revealSite();
    return;
  }

  document.body.classList.add("premiere-locked");
  let started = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const finishCurtain = (delayMs = 760) => {
    overlay.classList.add("is-wiping");
    revealSite();
    setTimeout(() => {
      overlay.classList.add("is-hidden");
      overlay.setAttribute("aria-hidden", "true");
    }, delayMs);
  };

  const runPremiere = (withMusic) => {
    if (started) return;
    started = true;

    if (withMusic) {
      onStartMusic?.();
    }

    if (reducedMotion || !withMusic) {
      overlay.classList.add("is-silent-exit");
      finishCurtain(withMusic ? 260 : 620);
      return;
    }

    // Giai đoạn 1: Đưa intro lên & bật dàn montage 3 nhịp (tổng ~1.1s gọn nhanh)
    overlay.classList.add("is-playing-montage");

    const activateBeat = (idx) => {
      beats.forEach((b, i) => {
        b.classList.toggle("is-active", i === idx);
        b.classList.toggle("is-prev", i < idx);
      });
    };

    setTimeout(() => activateBeat(0), 80);
    setTimeout(() => activateBeat(1), 420);
    setTimeout(() => activateBeat(2), 760);

    // Giai đoạn 2: Kéo rèm lên & vào Hero ngay nhịp cao trào
    setTimeout(() => {
      finishCurtain(640);
    }, 1120);
  };

  playBtn?.addEventListener("click", () => runPremiere(true));
  silentBtn?.addEventListener("click", () => runPremiere(false));
}
