import { onUnifiedScroll } from "./effects.js?v=p4";

/**
 * Editorial GPU Scroll Choreography (no opacity washout / card-lift):
 * - Subscribed directly to the Unified Lenis Scroll Bus (2-pass Read-then-Write)
 * - Keeps all sections crisp (opacity 1), focusing on subtle cinema parallax
 *   and gentle desktop portrait diptych depth differential.
 */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function passProgress(rect, vh) {
  return clamp01((vh - rect.top) / Math.max(1, vh + rect.height));
}

let targets = [];
let reducedMotion = false;
let bound = false;

function claim(el) {
  if (!el) return null;
  el.classList.add("is-scroll-driven", "is-visible");
  return el;
}

function collectTargets() {
  if (reducedMotion) {
    targets = [];
    return;
  }

  const next = [];

  // Hero scroll exit (Mobile & Desktop)
  const heroEl = document.getElementById("hero");
  const heroPhotoMain = document.querySelector(".hero__photo-main");
  if (heroPhotoMain && heroEl) {
    next.push({ type: "hero-photo", el: claim(heroPhotoMain), measureEl: heroEl });
  }

  const heroContent = document.querySelector(".hero__content");
  if (heroContent && heroEl) {
    next.push({ type: "hero-content", el: claim(heroContent), measureEl: heroEl });
  }

  // Couple diptych gentle depth differential (desktop only)
  const groomSecondary = document.querySelector(".person-card--groom .person-portrait--secondary");
  const groomWrap = document.querySelector(".person-card--groom");
  if (groomSecondary && groomWrap) {
    next.push({ type: "portrait-depth", el: claim(groomSecondary), measureEl: groomWrap, dir: -1 });
  }

  const brideSecondary = document.querySelector(".person-card--bride .person-portrait--secondary");
  const brideWrap = document.querySelector(".person-card--bride");
  if (brideSecondary && brideWrap) {
    next.push({ type: "portrait-depth", el: claim(brideSecondary), measureEl: brideWrap, dir: 1 });
  }

  // Save The Date & RSVP subtle inner image parallax
  const savePhotoImg = document.querySelector(".save-date-photo img");
  if (savePhotoImg) {
    next.push({
      type: "photo-parallax",
      el: claim(savePhotoImg),
      measureEl: document.querySelector(".save-date-photo"),
      shift: 12,
      zoomStart: 1.06,
      zoomEnd: 1.0,
    });
  }

  const rsvpPhotoImg = document.querySelector(".rsvp-photo-card img");
  if (rsvpPhotoImg) {
    next.push({
      type: "photo-parallax",
      el: claim(rsvpPhotoImg),
      measureEl: document.querySelector(".rsvp-photo-card"),
      shift: 12,
      zoomStart: 1.06,
      zoomEnd: 1.0,
    });
  }

  // Desktop-only subtle parallax for Exhibition Gallery prints
  document.querySelectorAll("#gallery-exhibition .exhibit-item__media img").forEach((img, idx) => {
    const media = img.closest(".exhibit-item__media");
    if (!media) return;
    next.push({
      type: "exhibit-parallax",
      el: claim(img),
      measureEl: media,
      shift: idx % 2 === 0 ? 10 : -10,
    });
  });

  targets = next;
}

function renderFrame() {
  if (!targets.length) return;

  const vh = window.innerHeight || 800;
  const vw = window.innerWidth || 1280;
  const isDesktop = vw >= 900;

  // PASS 1: Batch DOM reads
  const rects = targets.map((t) => (t.measureEl || t.el).getBoundingClientRect());

  // PASS 2: Batch GPU writes
  for (let i = 0; i < targets.length; i += 1) {
    const t = targets[i];
    const r = rects[i];
    const el = t.el;

    if (t.type === "hero-photo") {
      if (r.bottom < -40 || r.top > vh + 40) continue;
      const exitT = clamp01(-r.top / Math.max(1, vh));
      el.style.transform = `translate3d(0, ${lerp(0, 36, exitT).toFixed(2)}px, 0) scale(${lerp(
        1,
        1.07,
        exitT
      ).toFixed(4)})`;
      continue;
    }

    if (t.type === "hero-content") {
      if (r.bottom < -40 || r.top > vh + 40) continue;
      const exitT = clamp01(-r.top / Math.max(1, vh));
      el.style.transform = `translate3d(0, ${lerp(0, -24, exitT).toFixed(2)}px, 0)`;
      el.style.opacity = lerp(1, 0.28, exitT).toFixed(3);
      continue;
    }

    if (t.type === "portrait-depth") {
      if (!isDesktop) {
        el.style.transform = "";
        continue;
      }
      if (r.bottom < -60 || r.top > vh + 60) continue;
      const pass = passProgress(r, vh);
      el.style.transform = `translate3d(0, ${lerp(-14 * t.dir, 14 * t.dir, pass).toFixed(2)}px, 0)`;
      continue;
    }

    if (t.type === "photo-parallax") {
      if (r.bottom < -60 || r.top > vh + 60) continue;
      const pass = passProgress(r, vh);
      const zT = easeOutCubic(Math.min(1, pass * 1.4));
      el.style.transform = `translate3d(0, ${lerp(-t.shift, t.shift, pass).toFixed(2)}px, 0) scale(${lerp(
        t.zoomStart,
        t.zoomEnd,
        zT
      ).toFixed(4)})`;
      continue;
    }

    if (t.type === "exhibit-parallax") {
      if (!isDesktop) {
        el.style.transform = "";
        continue;
      }
      if (r.bottom < -60 || r.top > vh + 60) continue;
      const pass = passProgress(r, vh);
      el.style.transform = `translate3d(0, ${lerp(-t.shift, t.shift, pass).toFixed(2)}px, 0) scale(1.04)`;
      continue;
    }
  }
}

export function refreshScrollDriven() {
  if (reducedMotion) return;
  collectTargets();
  renderFrame();
}

export function initScrollDrivenAnimations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reducedMotion = true;
    return;
  }

  collectTargets();

  if (!bound) {
    bound = true;
    onUnifiedScroll(renderFrame);
  }

  renderFrame();
}
