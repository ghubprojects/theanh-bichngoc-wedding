import { onUnifiedScroll } from "./effects.js?v=v14";

/**
 * Scroll Choreography Engine v14 — Always-Ready Backgrounds + Rich Dwell Choreography
 * - Static text & backgrounds remain opacity: 1 from frame 1.
 * - Foreground kirigami subjects animate smoothly across the active dwell (0 -> 1)
 *   so every scroll pixel delivers continuous multi-plane 3D motion.
 */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const clampSym = (v) => Math.max(-1, Math.min(1, v));
const easeOutCubic = (t) => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};
const easeInOutQuad = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

let shellEl = null;
let tracks = [];
let replySceneEl = null;
let reducedMotion = false;
let bound = false;

let velTarget = 0;
let velCurrent = 0;
let velRafId = 0;

function writeVelocityVar() {
  if (shellEl) {
    shellEl.style.setProperty("--vel", velCurrent.toFixed(4));
  }
}

function stepVelocity() {
  velRafId = 0;
  velCurrent += (velTarget - velCurrent) * 0.22;
  velTarget *= 0.78;
  writeVelocityVar();

  if (Math.abs(velCurrent) > 0.002 || Math.abs(velTarget) > 0.002) {
    velRafId = requestAnimationFrame(stepVelocity);
  } else {
    velCurrent = 0;
    velTarget = 0;
    writeVelocityVar();
  }
}

function feedVelocity(deltaY) {
  if (reducedMotion || !Number.isFinite(deltaY) || deltaY === 0) return;
  velTarget = clampSym(deltaY / 26);
  if (!velRafId) {
    velRafId = requestAnimationFrame(stepVelocity);
  }
}

function setTrackVars(tr, vars) {
  tr.style.setProperty("--p", vars.p.toFixed(4));
  tr.style.setProperty("--enter", vars.enter.toFixed(4));
  tr.style.setProperty("--dwell", vars.dwell.toFixed(4));
  tr.style.setProperty("--exit", vars.exit.toFixed(4));
  tr.style.setProperty("--act", vars.act.toFixed(4));
  tr.style.setProperty("--d1", vars.d1.toFixed(4));
  tr.style.setProperty("--d2", vars.d2.toFixed(4));
  tr.style.setProperty("--d3", vars.d3.toFixed(4));
  tr.style.setProperty("--s1", vars.d1.toFixed(4));
  tr.style.setProperty("--s2", vars.d2.toFixed(4));
  tr.style.setProperty("--s3", vars.d3.toFixed(4));
  tr.style.setProperty("--s4", vars.s4.toFixed(4));
  tr.style.setProperty("--s5", vars.s5.toFixed(4));
  tr.style.setProperty("--arm", vars.arm.toFixed(4));
  tr.style.setProperty("--sway", vars.sway.toFixed(4));
  tr.style.setProperty("--squeeze", vars.squeeze.toFixed(4));
  tr.style.setProperty("--step", vars.step.toFixed(4));
  tr.style.setProperty("--step2", vars.step2.toFixed(4));
  tr.style.setProperty("--walk", vars.walk.toFixed(4));
  tr.style.setProperty("--clasp", vars.clasp.toFixed(4));
  tr.style.setProperty("--bow", vars.bow.toFixed(4));
  tr.style.setProperty("--unfold", vars.d1.toFixed(4));
  tr.style.setProperty("--flap", vars.d3.toFixed(4));
}

function buildSettledVars(p = 1, exitVal = 0) {
  return {
    p,
    enter: 1,
    dwell: 1,
    exit: exitVal,
    act: 1,
    d1: 1,
    d2: 1,
    d3: 1,
    s4: 1,
    s5: 1,
    arm: 1,
    sway: 0,
    squeeze: 1,
    step: 0,
    step2: 0,
    walk: 1,
    clasp: 1,
    bow: 1,
  };
}

const ZERO_VARS = {
  p: 0,
  enter: 0,
  dwell: 0,
  exit: 0,
  act: 0,
  d1: 0,
  d2: 0,
  d3: 0,
  s4: 0,
  s5: 0,
  arm: 0,
  sway: 0,
  squeeze: 0,
  step: 0,
  step2: 0,
  walk: 0,
  clasp: 0,
  bow: 0,
};

function collectElements() {
  shellEl = document.getElementById("storybook-shell");
  tracks = Array.from(document.querySelectorAll(".story-track:not([hidden])"));
  replySceneEl = document.getElementById("rsvp-porch-stage");
}

function renderScrollFrame(scrollYArg, deltaY = 0) {
  if (!tracks.length) return;

  if (deltaY) feedVelocity(deltaY);

  const vh = window.innerHeight || 800;
  const scrollY =
    typeof scrollYArg === "number" ? scrollYArg : window.scrollY || window.pageYOffset || 0;
  const docH = Math.max(1, document.documentElement.scrollHeight - vh);
  const scrollP = clamp01(scrollY / docH);

  if (shellEl) {
    shellEl.style.setProperty("--scroll-y", `${scrollY.toFixed(1)}px`);
    shellEl.style.setProperty("--scroll-p", scrollP.toFixed(4));
  }

  // PASS 1: Batch DOM Reads
  const rects = tracks.map((tr) => tr.getBoundingClientRect());
  const replySceneRect = replySceneEl ? replySceneEl.getBoundingClientRect() : null;

  // PASS 2: Batch Style Writes (with viewport culling)
  for (let i = 0; i < tracks.length; i += 1) {
    const tr = tracks[i];
    const r = rects[i];
    const hasScheduleHands = tr.id === "lich-trinh";

    if (reducedMotion) {
      if (tr.dataset.culled !== "rm") {
        tr.dataset.culled = "rm";
        setTrackVars(tr, buildSettledVars(0.7, 0));
      }
      if (hasScheduleHands) tr.dataset.clasped = "true";
      continue;
    }

    const outAbove = r.bottom < -vh * 1.25;
    const outBelow = r.top > vh * 2.25;
    if (outAbove || outBelow) {
      if (tr.dataset.culled !== (outAbove ? "above" : "below")) {
        tr.dataset.culled = outAbove ? "above" : "below";
        if (outBelow) {
          setTrackVars(tr, ZERO_VARS);
          if (hasScheduleHands) tr.dataset.clasped = "false";
        } else {
          const isNonExiting =
            tr.classList.contains("story-track--flow") ||
            tr.classList.contains("story-track--compact") ||
            tr.classList.contains("story-track--finale");
          setTrackVars(tr, buildSettledVars(1, isNonExiting ? 0 : 1));
          if (hasScheduleHands) tr.dataset.clasped = "true";
        }
      }
      continue;
    }

    tr.dataset.culled = "0";

    const p = clamp01((vh - r.top) / Math.max(1, r.height + vh));
    const isFinale = tr.classList.contains("story-track--finale");
    const enterSpan = isFinale ? Math.max(1, Math.min(vh, r.height)) : Math.max(1, vh);
    const enter = clamp01((vh - r.top) / enterSpan);
    const span = Math.max(1, r.height - vh);
    const isFlow = tr.classList.contains("story-track--flow");
    const isSticky = !isFlow && r.height > vh + 12;
    let dwell;
    if (tr.id === "xac-nhan" && replySceneRect) {
      const travel = Math.max(1, Math.min(vh * 0.72, replySceneRect.height * 1.15));
      dwell = clamp01((vh - replySceneRect.top) / travel);
    } else {
      dwell = isSticky ? clamp01(-r.top / span) : clamp01((p - 0.1) / 0.54);
    }
    const phase = dwell;

    const isNonExiting =
      isFlow ||
      tr.classList.contains("story-track--compact") ||
      tr.classList.contains("story-track--finale");
    const exit = isNonExiting ? 0 : clamp01((vh - r.bottom) / Math.max(1, vh));

    const d1 = easeOutCubic(clamp01(phase / 0.44));
    const d2 = easeOutCubic(clamp01((phase - 0.16) / 0.46));
    const d3 = easeOutCubic(clamp01((phase - 0.32) / 0.48));
    const s4 = easeOutCubic(clamp01((phase - 0.48) / 0.42));
    const s5 = easeOutCubic(clamp01((phase - 0.62) / 0.36));

    const walk = easeInOutQuad(clamp01(phase / 0.92));
    const step = Math.sin(phase * Math.PI * 10);
    const step2 = Math.sin(phase * Math.PI * 10 - 1.25);
    const sway = Math.sin(phase * Math.PI * 3);
    const arm = easeInOutQuad(clamp01(phase / 0.62));
    const squeeze = easeOutCubic(clamp01((phase - 0.64) / 0.3));
    const clasp = arm >= 0.97 ? 1 : 0;
    const bow = easeInOutQuad(clamp01((phase - 0.12) / 0.72));

    setTrackVars(tr, {
      p,
      enter,
      dwell,
      exit,
      act: phase,
      d1,
      d2,
      d3,
      s4,
      s5,
      arm,
      sway,
      squeeze,
      step,
      step2,
      walk,
      clasp,
      bow,
    });

    if (hasScheduleHands) {
      tr.dataset.clasped = arm >= 0.97 ? "true" : "false";
    }
  }
}

export function refreshStorybookScroll() {
  collectElements();
  renderScrollFrame();
}

export function initStorybookScroll() {
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  collectElements();

  if (shellEl && reducedMotion) {
    shellEl.style.setProperty("--vel", "0");
  }

  if (!bound) {
    bound = true;
    onUnifiedScroll(renderScrollFrame);
  }

  renderScrollFrame();
}
