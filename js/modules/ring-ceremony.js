/**
 * Scroll-driven Proposal Ring Ceremony (Cách 2):
 * Chiếc nhẫn cầu hôn xoay chuyển 3 góc theo nhịp cuộn dọc quỹ đạo,
 * bay chính xác vào ngón áp út bàn tay trái cô dâu mở đầu câu chuyện cưới.
 */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rangeProgress = (p, start, end) => clamp01((p - start) / (end - start));

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInCubic(t) {
  return t * t * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function initRingCeremony(primaryEvent = null) {
  const section = document.getElementById("interlude");
  const stage = document.getElementById("ring-stage");
  const canvasEl = document.getElementById("ring-canvas");
  const handFrame = document.getElementById("ring-hand-frame");
  const handZoom = document.getElementById("ring-hand-zoom");
  const fingerAnchor = document.getElementById("ring-finger-anchor");
  const wornSprite = document.getElementById("ring-worn-sprite");
  const orbiter = document.getElementById("ring-orbiter");
  const sprite1 = document.getElementById("ring-sprite-1");
  const sprite2 = document.getElementById("ring-sprite-2");
  const sprite3 = document.getElementById("ring-sprite-3");
  const leadEl = document.getElementById("ring-lead");
  const eyebrowEl = document.getElementById("ring-eyebrow");
  const cueEl = document.getElementById("ring-cue");

  if (!section || !stage || !canvasEl || !handFrame || !handZoom || !fingerAnchor || !orbiter) {
    return;
  }

  const solarFull = primaryEvent?.dateSolar || "19 · 01 · 2027";
  const solarParts = solarFull.split("·").map((s) => s.trim());
  const solarShort =
    solarParts.length >= 2 ? `${solarParts[0]} · ${solarParts[1]}` : solarFull;

  const LEAD_INTRO = `Từ chiếc nhẫn cầu hôn này · ${solarFull}`;
  const LEAD_LOCKED = `Thế Anh & Bích Ngọc · Hẹn gặp bạn ngày ${solarShort}`;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    handFrame.style.opacity = "1";
    if (wornSprite) wornSprite.style.opacity = "1";
    if (leadEl) leadEl.textContent = LEAD_LOCKED;
    stage.classList.add("is-ring-locked");
    return;
  }

  if (leadEl) leadEl.textContent = LEAD_INTRO;

  let isLocked = false;
  let rafId = null;

  const update = () => {
    rafId = null;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const span = Math.max(1, rect.height - vh);
    const p = clamp01(-rect.top / span);

    // 1. Hand photo unveil (0.24 -> 0.52) and gentle dolly-in zoom (0.55 -> 0.90)
    const handReveal = easeOutCubic(rangeProgress(p, 0.24, 0.52));
    const handZoomT = easeInOutCubic(rangeProgress(p, 0.55, 0.9));
    const frameScale = lerp(0.92, 1.0, handReveal);
    const zoomScale = lerp(1.0, 1.3, handZoomT);

    handFrame.style.opacity = handReveal.toFixed(3);
    handFrame.style.transform = `scale(${frameScale.toFixed(4)})`;
    handZoom.style.transform = `scale(${zoomScale.toFixed(4)})`;

    // 2. Header cue state
    if (cueEl) {
      cueEl.style.opacity = (1 - rangeProgress(p, 0.14, 0.34)).toFixed(3);
    }

    // 3. Measure post-zoom target ring anchor on bride's left ring finger
    const canvasRect = canvasEl.getBoundingClientRect();
    const anchorRect = fingerAnchor.getBoundingClientRect();
    const zoomRect = handZoom.getBoundingClientRect();

    const cx = canvasRect.left + canvasRect.width * 0.5;
    const cy = canvasRect.top + canvasRect.height * 0.5;
    const ax = anchorRect.left + anchorRect.width * 0.5;
    const ay = anchorRect.top + anchorRect.height * 0.5;

    const targetWidth = Math.max(12, zoomRect.width * 0.025);
    const heroSize = Math.min(210, Math.max(138, canvasRect.width * 0.44));

    // 4. Flight kinematics: Solo center hero (0..0.34) -> Orbital Bezier glide to finger (0.34..0.79)
    const flightT = rangeProgress(p, 0.34, 0.79);
    const flightEase = easeInOutCubic(flightT);

    const arcSwingX = Math.sin(flightT * Math.PI) * Math.min(92, canvasRect.width * 0.18);
    const arcSwingY = Math.sin(flightT * Math.PI) * -28;

    const dx = (ax - cx) * flightEase + arcSwingX;
    const dy = lerp(-8, ay - cy, flightEase) + arcSwingY;

    const currentSize = lerp(heroSize, targetWidth, flightEase);
    const scale = currentSize / 210;

    // Gentle presentation tilt during intro, aligning smoothly to +30deg finger angle on arrival
    const introTilt = lerp(-8, 6, rangeProgress(p, 0, 0.34));
    const rotDeg = lerp(introTilt, 30, flightEase);

    orbiter.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(
      2
    )}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

    // 5. Continuous 3D edge-on flip (86deg) with crisp mutually-exclusive switch (zero alpha ghosting)
    const turn1T = easeInCubic(rangeProgress(p, 0.06, 0.24));
    const enter2T = easeOutCubic(rangeProgress(p, 0.24, 0.38));

    const pitch2T = easeInCubic(rangeProgress(p, 0.38, 0.51));
    const settle3T = easeOutCubic(rangeProgress(p, 0.51, 0.76));

    const op1 = p < 0.24 ? 1 : 0;
    const op2 = p >= 0.24 && p < 0.51 ? 1 : 0;
    const op3 = p >= 0.51 ? 1 : 0;

    const flash12 = Math.sin(rangeProgress(p, 0.215, 0.265) * Math.PI);
    const flash23 = Math.sin(rangeProgress(p, 0.485, 0.535) * Math.PI);
    const turnFlash = Math.max(flash12, flash23);
    orbiter.style.setProperty("--turn-flash", turnFlash.toFixed(3));

    if (sprite1) {
      sprite1.style.opacity = String(op1);
      sprite1.style.transform = `perspective(760px) rotateY(${lerp(-12, 86, turn1T).toFixed(
        2
      )}deg) rotateZ(${lerp(0, -24, turn1T).toFixed(2)}deg)`;
    }
    if (sprite2) {
      sprite2.style.opacity = String(op2);
      const rY2 = lerp(-86, 0, enter2T);
      const rX2 = lerp(0, -86, pitch2T);
      sprite2.style.transform = `perspective(760px) rotateX(${rX2.toFixed(
        2
      )}deg) rotateY(${rY2.toFixed(2)}deg)`;
    }
    if (sprite3) {
      sprite3.style.opacity = String(op3);
      sprite3.style.transform = `perspective(760px) rotateX(${lerp(56, 0, settle3T).toFixed(
        2
      )}deg)`;
    }

    const handoff = easeInOutCubic(rangeProgress(p, 0.75, 0.8));
    orbiter.style.opacity = (1 - handoff).toFixed(3);
    if (wornSprite) {
      wornSprite.style.opacity = handoff.toFixed(3);
    }

    // 6. Diamond sparkle lock & closing editorial caption
    const nowLocked = p >= 0.79;
    if (nowLocked !== isLocked) {
      isLocked = nowLocked;
      stage.classList.toggle("is-ring-locked", isLocked);
      if (leadEl) {
        leadEl.textContent = isLocked ? LEAD_LOCKED : LEAD_INTRO;
      }
      if (eyebrowEl) {
        eyebrowEl.textContent = isLocked ? "She Said Yes" : "From This Ring";
      }
    }
  };

  const scheduleUpdate = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(update);
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  scheduleUpdate();
}
