/**
 * Unified Read-then-Write Scroll-Driven Animation Engine:
 * Đồng bộ hóa hiệu ứng cuộn 60-120fps với Lenis across toàn trang (tương thích 100% Zalo/iOS/Desktop),
 * sử dụng 2 pha Read/Write tách biệt trong cùng 1 requestAnimationFrame để tránh layout thrashing.
 */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function enterProgress(rect, vh, startFrac = 0.98, endFrac = 0.45) {
  const startY = vh * startFrac;
  const endY = vh * endFrac;
  return clamp01((startY - rect.top) / Math.max(1, startY - endY));
}

function passProgress(rect, vh) {
  return clamp01((vh - rect.top) / Math.max(1, vh + rect.height));
}

let targets = [];
let rafPending = false;
let bound = false;
let reducedMotion = false;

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

  // Couple watermark glyph & portraits
  const glyph = document.querySelector(".couple-watermark__glyph");
  if (glyph) {
    next.push({ type: "glyph", el: claim(glyph), measureEl: document.getElementById("couple") });
  }

  const familiesCard = document.querySelector(".families-card");
  if (familiesCard) {
    next.push({ type: "card-lift", el: claim(familiesCard), measureEl: familiesCard, start: 0.97, end: 0.48, y: 34, scale: 0.955 });
  }

  const groomCard = document.querySelector(".person-card--groom");
  if (groomCard) {
    next.push({ type: "portrait-pair", el: claim(groomCard), measureEl: groomCard, dir: -1 });
  }

  const brideCard = document.querySelector(".person-card--bride");
  if (brideCard) {
    next.push({ type: "portrait-pair", el: claim(brideCard), measureEl: brideCard, dir: 1 });
  }

  // Save The Date: parallax photo + calendar card + staggered key-date rows
  const savePhotoImg = document.querySelector(".save-date-photo img");
  if (savePhotoImg) {
    next.push({ type: "photo-parallax", el: claim(savePhotoImg), measureEl: document.querySelector(".save-date-photo"), shift: 18, zoomStart: 1.1, zoomEnd: 1.01 });
  }

  const calCard = document.querySelector(".calendar-card");
  if (calCard) {
    next.push({ type: "card-lift", el: claim(calCard), measureEl: calCard, start: 0.97, end: 0.48, y: 32, scale: 0.97 });
  }

  // Schedule Flat Event Cards
  document.querySelectorAll("#events-list .event-card").forEach((card) => {
    next.push({
      type: "card-lift",
      el: claim(card),
      measureEl: card,
      start: 0.98,
      end: 0.62,
      y: 20,
      scale: 0.98,
    });
  });

  // Polaroid Deck Showcase + Polaroid Fan-Out
  const stackShowcase = document.querySelector(".stack-showcase");
  if (stackShowcase) {
    next.push({
      type: "card-lift",
      el: claim(stackShowcase),
      measureEl: stackShowcase,
      start: 0.96,
      end: 0.48,
      y: 20,
      scale: 0.985,
    });
  }

  const photoStack = document.getElementById("photo-stack");
  if (photoStack && stackShowcase) {
    next.push({ type: "polaroid-fan", el: photoStack, measureEl: stackShowcase });
  }

  // RSVP Photo + Card + Gift Strip
  const rsvpPhotoImg = document.querySelector(".rsvp-photo-card img");
  if (rsvpPhotoImg) {
    next.push({ type: "photo-parallax", el: claim(rsvpPhotoImg), measureEl: document.querySelector(".rsvp-photo-card"), shift: 15, zoomStart: 1.08, zoomEnd: 1.01 });
  }

  const rsvpCard = document.querySelector(".rsvp-card");
  if (rsvpCard) {
    next.push({ type: "card-lift", el: claim(rsvpCard), measureEl: rsvpCard, start: 0.97, end: 0.48, y: 30, scale: 0.975 });
  }

  const giftStrip = document.getElementById("gift-trigger-card");
  if (giftStrip) {
    next.push({ type: "card-lift", el: claim(giftStrip), measureEl: giftStrip, start: 0.99, end: 0.58, y: 24, scale: 0.975 });
  }

  targets = next;
}

function renderFrame() {
  rafPending = false;
  if (!targets.length) return;

  const vh = window.innerHeight || 800;
  const vw = window.innerWidth || 1280;
  const isDesktop = vw >= 820;

  // PASS 1: Batch DOM reads to eliminate layout thrashing
  const rects = targets.map((t) => (t.measureEl || t.el).getBoundingClientRect());

  // PASS 2: Batch GPU transform/opacity/clipPath writes
  for (let i = 0; i < targets.length; i += 1) {
    const t = targets[i];
    const r = rects[i];
    const el = t.el;

    if (t.type === "hero-photo") {
      if (r.bottom < -40 || r.top > vh + 40) continue;
      const exitT = clamp01(-r.top / Math.max(1, vh));
      el.style.transform = `translate3d(0, ${lerp(0, 42, exitT).toFixed(2)}px, 0) scale(${lerp(
        1,
        1.09,
        exitT
      ).toFixed(4)})`;
      continue;
    }

    if (t.type === "hero-content") {
      if (r.bottom < -40 || r.top > vh + 40) continue;
      const exitT = clamp01(-r.top / Math.max(1, vh));
      el.style.transform = `translate3d(0, ${lerp(0, -28, exitT).toFixed(2)}px, 0)`;
      el.style.opacity = lerp(1, 0.22, exitT).toFixed(3);
      continue;
    }

    if (t.type === "glyph") {
      const pass = passProgress(r, vh);
      el.style.transform = `translate3d(0, ${lerp(-36, 42, pass).toFixed(2)}px, 0) rotate(${lerp(
        -3,
        3,
        pass
      ).toFixed(2)}deg)`;
      continue;
    }

    if (t.type === "card-lift") {
      const eT = easeOutCubic(enterProgress(r, vh, t.start, t.end));
      el.style.opacity = lerp(0.18, 1, eT).toFixed(3);
      el.style.transform = `translate3d(0, ${lerp(t.y, 0, eT).toFixed(2)}px, 0) scale(${lerp(
        t.scale,
        1,
        eT
      ).toFixed(4)})`;
      continue;
    }

    if (t.type === "portrait-pair") {
      const eT = easeOutCubic(enterProgress(r, vh, 0.97, 0.46));
      const pass = passProgress(r, vh);
      const depthShift = isDesktop ? lerp(-16 * t.dir, 16 * t.dir, pass) : 0;
      const y = lerp(30, 0, eT) + depthShift;
      el.style.opacity = lerp(0.18, 1, eT).toFixed(3);
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${lerp(0.96, 1, eT).toFixed(4)})`;
      continue;
    }

    if (t.type === "photo-parallax") {
      const pass = passProgress(r, vh);
      const zT = easeOutCubic(Math.min(1, pass * 1.45));
      el.style.transform = `translate3d(0, ${lerp(-t.shift, t.shift, pass).toFixed(2)}px, 0) scale(${lerp(
        t.zoomStart,
        t.zoomEnd,
        zT
      ).toFixed(4)})`;
      continue;
    }

    if (t.type === "polaroid-fan") {
      const fanT = easeOutCubic(enterProgress(r, vh, 0.98, 0.44));
      el.style.setProperty("--fan", fanT.toFixed(3));
      continue;
    }
  }
}

export function scheduleScrollDriven() {
  if (reducedMotion || rafPending) return;
  rafPending = true;
  requestAnimationFrame(renderFrame);
}

export function refreshScrollDriven() {
  if (reducedMotion) return;
  collectTargets();
  scheduleScrollDriven();
}

export function initScrollDrivenAnimations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reducedMotion = true;
    return;
  }

  collectTargets();

  if (!bound) {
    bound = true;
    window.addEventListener("scroll", scheduleScrollDriven, { passive: true });
    window.addEventListener("resize", scheduleScrollDriven, { passive: true });
  }

  scheduleScrollDriven();
}
