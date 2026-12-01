/**
 * Lacquer Cinema Triptych Interlude (Phương án A — 100% ảnh thật):
 * - Phân cảnh cuộn dính (sticky 190vh) nối liền với Hero sơn mài.
 * - Khung rèm tỷ lệ điện ảnh mở rộng bằng clip-path làm lộ ảnh Vũ Điệu Hoa Trắng,
 *   sau đó vén rèm dọc chuyển sang Việt Phục trong sắc son trầm cùng chữ parallax
 *   và dấu triện son sáng dần ở cao trào.
 */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rangeProgress = (p, start, end) => clamp01((p - start) / Math.max(0.0001, end - start));

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

let interludeUpdater = null;

export function getInterludeUpdater() {
  return interludeUpdater;
}

export function initRingCeremony(primaryEvent = null) {
  const section = document.getElementById("interlude");
  const stage = document.getElementById("ring-stage");
  const frame = document.getElementById("interlude-frame");
  const layer1 = document.getElementById("interlude-layer-1");
  const layer2 = document.getElementById("interlude-layer-2");
  const marqueeTop = document.getElementById("interlude-marquee-top");
  const marqueeBot = document.getElementById("interlude-marquee-bot");
  const leadEl = document.getElementById("ring-lead");
  const cueEl = document.getElementById("ring-cue");
  const sealEl = document.getElementById("interlude-seal");

  if (!section || !stage || !frame || !layer1 || !layer2) {
    return;
  }

  const solarFull = primaryEvent?.dateSolar || "19 · 01 · 2027";
  const LEAD_DEFAULT = `${solarFull} · Hẹn gặp bạn trong ngày vui`;

  if (leadEl) {
    leadEl.textContent = LEAD_DEFAULT;
  }

  const layer1Img = layer1.querySelector("img");
  const layer2Img = layer2.querySelector("img");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    frame.style.clipPath = "inset(0% 0% 0% 0%)";
    layer2.style.clipPath = "inset(0% 0% 0% 0%)";
    stage.classList.add("is-seal-lit");
    return;
  }

  let isSealLit = false;
  let rafId = null;

  const update = () => {
    rafId = null;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const vw = window.innerWidth || 1280;
    const span = Math.max(1, rect.height - vh);
    const p = clamp01(-rect.top / span);

    // 1. Cinema frame opens from letterbox slit -> full editorial frame (0.00 -> 0.36)
    const openT = easeOutCubic(rangeProgress(p, 0.0, 0.36));
    const insetY = lerp(24, 0, openT);
    const insetX = lerp(14, 0, openT);
    frame.style.clipPath = `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}%)`;

    if (layer1Img) {
      const zoom1 = lerp(1.12, 1.02, easeOutCubic(rangeProgress(p, 0.0, 0.58)));
      layer1Img.style.transform = `scale(${zoom1.toFixed(4)})`;
    }

    // 2. Vertical lacquer curtain unveil to Layer 2 (Việt Phục) (0.34 -> 0.72)
    const unveilT = easeInOutCubic(rangeProgress(p, 0.34, 0.72));
    const topClip = lerp(100, 0, unveilT);
    layer2.style.clipPath = `inset(${topClip.toFixed(2)}% 0% 0% 0%)`;

    if (layer2Img) {
      const zoom2 = lerp(1.09, 1.0, unveilT);
      layer2Img.style.transform = `scale(${zoom2.toFixed(4)})`;
    }

    // 3. Opposing horizontal parallax for ghost serif names
    const drift = vw >= 860 ? 54 : 20;
    if (marqueeTop) {
      marqueeTop.style.transform = `translate3d(${lerp(-drift, drift, p).toFixed(2)}px, 0, 0)`;
    }
    if (marqueeBot) {
      marqueeBot.style.transform = `translate3d(${lerp(drift, -drift, p).toFixed(2)}px, 0, 0)`;
    }

    // 4. Cue fades out and vermilion seal illuminates at peak reveal
    if (cueEl) {
      cueEl.style.opacity = (1 - rangeProgress(p, 0.14, 0.36)).toFixed(3);
    }

    const nowLit = p >= 0.74;
    if (nowLit !== isSealLit) {
      isSealLit = nowLit;
      stage.classList.toggle("is-seal-lit", isSealLit);
      if (sealEl) {
        sealEl.classList.toggle("is-lit", isSealLit);
      }
    }
  };

  interludeUpdater = update;

  const scheduleUpdate = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  update();
}
