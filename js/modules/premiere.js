/**
 * Nghi thức mở màn Premiere 1 chạm:
 * - Bấm "Mở Thiệp & Bật Nhạc" -> kích hoạt âm thanh đồng bộ trong cử chỉ người dùng
 * - Chuyển cảnh mượt 3 nhịp ảnh điện ảnh (~1.35s)
 * - Kéo rèm lên mở thẳng vào Hero với Ken Burns slow-zoom.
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

  const finishCurtain = (delayMs = 820) => {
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
      finishCurtain(withMusic ? 300 : 620);
      return;
    }

    // Giai đoạn 1: Ẩn intro & chuyển mượt 3 nhịp ảnh điện ảnh (~1.35s)
    overlay.classList.add("is-playing-montage");

    const activateBeat = (idx) => {
      beats.forEach((b, i) => {
        b.classList.toggle("is-active", i === idx);
        b.classList.toggle("is-prev", i < idx);
      });
    };

    setTimeout(() => activateBeat(0), 100);
    setTimeout(() => activateBeat(1), 500);
    setTimeout(() => activateBeat(2), 900);

    // Giai đoạn 2: Kéo rèm điện ảnh lên vào Hero
    setTimeout(() => {
      finishCurtain(740);
    }, 1340);
  };

  playBtn?.addEventListener("click", () => runPremiere(true));
  silentBtn?.addEventListener("click", () => runPremiere(false));
}
