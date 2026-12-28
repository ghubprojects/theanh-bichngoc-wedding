import { onUnifiedScroll } from "./effects.js?v=v21";

/**
 * Scroll Choreography Engine v21 — Zero-Reflow Mobile GPU Pipeline
 * - Zero `getBoundingClientRect()` or `scrollHeight` reads during scroll (cached in document space).
 * - Stabilized mobile viewport height (`stableVh`) immune to Android Chrome / iOS Safari URL bar jitter.
 * - Scoped CSS variable writes (1–5 vars written directly to each section's art stage, never to root/text/forms).
 * - Tight viewport culling + delta deduplication for 60–120fps on mobile & in-app WebViews.
 */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};
const easeInOutQuad = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

const VAR_EPSILON = 0.002;

const TRACK_SPECS = {
  hero: {
    targetSelector: null,
    keys: ["exit"],
    isNonExiting: false,
  },
  "loi-moi": {
    targetSelector: ".porch-stage",
    keys: ["enter", "d1", "d2", "sway"],
    isNonExiting: false,
  },
  "gia-dinh": {
    targetSelector: ".procession-stage",
    keys: ["enter", "walk", "step", "step2", "sway"],
    isNonExiting: false,
  },
  "thoi-gian-dia-diem": {
    targetSelector: ".ceremony-art",
    keys: ["d2", "walk", "step", "sway"],
    isNonExiting: false,
  },
  "thong-tin-tiec-cuoi": {
    targetSelector: ".reception-art",
    keys: ["enter", "d1", "d2", "d3"],
    isNonExiting: false,
  },
  "lich-trinh": {
    targetSelector: ".schedule-art",
    keys: ["arm", "squeeze"],
    isNonExiting: false,
    hasClaspedState: true,
  },
  "xac-nhan": {
    targetSelector: "#rsvp-porch-stage",
    keys: ["d1", "d2", "step", "sway"],
    isNonExiting: true,
    useReplyAnchor: true,
  },
  "loi-cam-on": {
    targetSelector: ".thanks-stage",
    keys: ["enter", "bow"],
    isNonExiting: true,
    isFinale: true,
  },
};

const SETTLED_ABOVE = {
  enter: 1,
  exit: 1,
  d1: 1,
  d2: 1,
  d3: 1,
  arm: 1,
  sway: 0,
  squeeze: 1,
  step: 0,
  step2: 0,
  walk: 1,
  bow: 1,
};

const SETTLED_REDUCED = {
  enter: 1,
  exit: 0,
  d1: 1,
  d2: 1,
  d3: 1,
  arm: 1,
  sway: 0,
  squeeze: 1,
  step: 0,
  step2: 0,
  walk: 1,
  bow: 1,
};

const ZERO_BELOW = {
  enter: 0,
  exit: 0,
  d1: 0,
  d2: 0,
  d3: 0,
  arm: 0,
  sway: 0,
  squeeze: 0,
  step: 0,
  step2: 0,
  walk: 0,
  bow: 0,
};

let items = [];
let reducedMotion = false;
let bound = false;
let resizeObserver = null;
let measureRafId = 0;

let lastVw = 0;
let stableVh = 800;

function writeItemVars(item, values, force = false) {
  const { targetEl, keys, prev } = item;
  if (!targetEl) return;
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i];
    const nextVal = values[k] ?? 0;
    const prevVal = prev[k];
    if (force || prevVal === undefined || Math.abs(nextVal - prevVal) >= VAR_EPSILON) {
      prev[k] = nextVal;
      targetEl.style.setProperty(`--${k}`, nextVal.toFixed(4));
    }
  }
}

function setClasped(item, clasped) {
  if (!item.hasClaspedState) return;
  const val = clasped ? "true" : "false";
  if (item.claspedState !== val) {
    item.claspedState = val;
    item.trackEl.dataset.clasped = val;
  }
}

function collectAndMeasure() {
  const scrollY = window.scrollY || window.pageYOffset || 0;
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 800;

  if (lastVw === 0 || Math.abs(vw - lastVw) > 2 || Math.abs(vh - stableVh) > 160) {
    lastVw = vw;
    stableVh = vh;
  }

  const rawTracks = Array.from(document.querySelectorAll(".story-track:not([hidden])"));
  const prevMap = new Map(items.map((it) => [it.trackEl, it]));
  const nextItems = [];

  for (let i = 0; i < rawTracks.length; i += 1) {
    const tr = rawTracks[i];
    const spec = TRACK_SPECS[tr.id];
    if (!spec) continue;

    const rect = tr.getBoundingClientRect();
    const targetEl = spec.targetSelector ? tr.querySelector(spec.targetSelector) || tr : tr;

    let anchorTop = rect.top + scrollY;
    let anchorHeight = rect.height;
    if (spec.useReplyAnchor && targetEl !== tr) {
      const ar = targetEl.getBoundingClientRect();
      anchorTop = ar.top + scrollY;
      anchorHeight = ar.height;
    }

    const existing = prevMap.get(tr);
    nextItems.push({
      trackEl: tr,
      targetEl,
      keys: spec.keys,
      isNonExiting: Boolean(spec.isNonExiting),
      isFinale: Boolean(spec.isFinale),
      useReplyAnchor: Boolean(spec.useReplyAnchor),
      hasClaspedState: Boolean(spec.hasClaspedState),
      top: rect.top + scrollY,
      height: Math.max(1, rect.height),
      anchorTop,
      anchorHeight: Math.max(1, anchorHeight),
      culled: existing ? existing.culled : "",
      claspedState: existing ? existing.claspedState : "",
      prev: existing && existing.targetEl === targetEl ? existing.prev : {},
    });
  }

  items = nextItems;
}

function renderScrollFrame(scrollYArg) {
  if (!items.length) return;

  const vh = stableVh;
  const scrollY =
    typeof scrollYArg === "number" ? scrollYArg : window.scrollY || window.pageYOffset || 0;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];

    if (reducedMotion) {
      if (item.culled !== "rm") {
        item.culled = "rm";
        writeItemVars(item, SETTLED_REDUCED, true);
        setClasped(item, true);
      }
      continue;
    }

    const rTop = item.top - scrollY;
    const rBottom = rTop + item.height;

    const outAbove = rBottom < -vh * 0.16;
    const outBelow = rTop > vh * 1.16;

    if (outAbove || outBelow) {
      const state = outAbove ? "above" : "below";
      if (item.culled !== state) {
        item.culled = state;
        if (outBelow) {
          writeItemVars(item, ZERO_BELOW, true);
          setClasped(item, false);
        } else {
          writeItemVars(
            item,
            item.isNonExiting ? SETTLED_REDUCED : SETTLED_ABOVE,
            true
          );
          setClasped(item, true);
        }
      }
      continue;
    }

    item.culled = "0";

    const p = clamp01((vh - rTop) / Math.max(1, item.height + vh));
    const enterSpan = Math.max(1, Math.min(vh, item.height));
    const enter = clamp01((vh - rTop) / enterSpan);

    let phase;
    if (item.useReplyAnchor) {
      const replyTop = item.anchorTop - scrollY;
      const travel = Math.max(1, Math.min(vh * 0.72, item.anchorHeight * 1.15));
      phase = clamp01((vh - replyTop) / travel);
    } else {
      phase = clamp01((p - 0.08) / 0.56);
    }

    const exit = item.isNonExiting ? 0 : clamp01(-rTop / item.height);

    const d1 = easeOutCubic(clamp01(phase / 0.44));
    const d2 = easeOutCubic(clamp01((phase - 0.16) / 0.46));
    const d3 = easeOutCubic(clamp01((phase - 0.32) / 0.48));

    const walk = easeInOutQuad(clamp01(phase / 0.92));
    const step = Math.sin(phase * Math.PI * 6);
    const step2 = Math.sin(phase * Math.PI * 6 - 1.25);
    const sway = Math.sin(phase * Math.PI * 2);
    const arm = easeInOutQuad(clamp01(phase / 0.62));
    const squeeze = easeOutCubic(clamp01((phase - 0.64) / 0.3));
    const bow = item.isFinale
      ? easeInOutQuad(clamp01((enter - 0.28) / 0.66))
      : easeInOutQuad(clamp01((phase - 0.12) / 0.72));

    writeItemVars(item, {
      enter,
      exit,
      d1,
      d2,
      d3,
      arm,
      sway,
      squeeze,
      step,
      step2,
      walk,
      bow,
    });

    setClasped(item, arm >= 0.97);
  }
}

function scheduleRemeasure() {
  if (measureRafId) return;
  measureRafId = requestAnimationFrame(() => {
    measureRafId = 0;
    if (document.body.classList.contains("premiere-locked")) return;
    collectAndMeasure();
    renderScrollFrame();
  });
}

export function refreshStorybookScroll() {
  collectAndMeasure();
  renderScrollFrame();
}

export function initStorybookScroll() {
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  collectAndMeasure();

  if (!bound) {
    bound = true;
    onUnifiedScroll(renderScrollFrame);

    window.addEventListener(
      "resize",
      () => {
        const vw = window.innerWidth || 390;
        const vh = window.innerHeight || 800;
        if (Math.abs(vw - lastVw) > 2 || Math.abs(vh - stableVh) > 160) {
          scheduleRemeasure();
        }
      },
      { passive: true }
    );

    if ("ResizeObserver" in window) {
      const mainEl = document.getElementById("storybook-main");
      if (mainEl) {
        resizeObserver = new ResizeObserver(() => {
          scheduleRemeasure();
        });
        resizeObserver.observe(mainEl);
      }
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => scheduleRemeasure()).catch(() => {});
    }
  }

  renderScrollFrame();
}
