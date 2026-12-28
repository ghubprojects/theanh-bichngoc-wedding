/**
 * Màn mở đầu Thiệp Gập 3D Pop-Up — Port chuẩn biên đạo WAAPI từ mẫu Đưa Nàng Về Dinh.
 */
const EASE_MAIN = "cubic-bezier(.22,.65,.28,1)";
const EASE_SWOOP = "cubic-bezier(.45,.08,.48,1)";
const EASE_SOFT = "cubic-bezier(.42,0,.33,1)";
const EASE_FOLD = "cubic-bezier(.39,.08,.51,.92)";
const EASE_DEPART = "cubic-bezier(.36,.12,.36,1)";

export function initPremiere({ guestContext, onStartMusic, onRevealHero, onWelcomeReady }) {
  const overlay = document.getElementById("premiere-overlay");
  const book = overlay?.querySelector(".premiere-book");
  const leadEl = document.getElementById("premiere-lead");
  const guestEl = document.getElementById("premiere-guest");
  const playBtn = document.getElementById("premiere-play-btn");

  if (leadEl) leadEl.textContent = guestContext.inviteLead;
  if (guestEl) guestEl.textContent = guestContext.guestName;

  const revealHero = () => {
    document.body.classList.remove("premiere-locked", "premiere-exiting");
    document.body.classList.add("premiere-ready");
    onRevealHero?.();
  };

  if (!overlay || !book || guestContext.skipEnvelope) {
    if (overlay) {
      overlay.dataset.phase = "done";
      overlay.classList.add("is-skipped", "is-hidden");
      overlay.setAttribute("aria-hidden", "true");
    }
    revealHero();
    return;
  }

  document.body.classList.add("premiere-locked");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isAnimUnsupported = () =>
    reducedMotionQuery.matches ||
    typeof overlay.animate !== "function" ||
    typeof CSS === "undefined" ||
    typeof CSS.registerProperty !== "function";

  const activeAnims = new Set();
  let runSeq = 0;

  const trackAnim = (target, keyframes, duration, delay = 0, easing = EASE_MAIN) => {
    const el = typeof target === "string" ? book.querySelector(target) : target;
    if (!el) return null;
    const anim = el.animate(keyframes, {
      duration,
      delay,
      easing,
      fill: "both",
    });
    activeAnims.add(anim);
    return anim;
  };

  const cancelAnims = () => {
    activeAnims.forEach((a) => {
      try {
        a.cancel();
      } catch {}
    });
    activeAnims.clear();
  };

  const setPhase = (phase, focusEl = null) => {
    overlay.dataset.phase = phase;
    if (playBtn) playBtn.disabled = phase !== "welcome";
    if (focusEl) focusEl.focus({ preventScroll: true });
    if (phase === "welcome") {
      onWelcomeReady?.();
    }
  };

  const playWalkIn = (delay, duration) => {
    for (const [selector, startOffset] of [
      [".entering-bride", -30],
      [".entering-groom", 31],
    ]) {
      const stride = Math.abs(startOffset) * 0.18;
      const stepX = (dir) => `translateX(${stride * dir}cqw)`;
      trackAnim(
        selector,
        [
          { translate: `${startOffset}cqw`, easing: "ease-in" },
          { offset: 0.13, translate: `${startOffset * 0.92}cqw` },
          { offset: 0.47, translate: `${startOffset * 0.5}cqw` },
          { offset: 0.79, translate: `${startOffset * 0.13}cqw`, easing: "ease-out" },
          { translate: "0" },
        ],
        duration,
        delay,
        "linear"
      );
      trackAnim(selector, [{ opacity: 0 }, { opacity: 1 }], 85, delay);
      trackAnim(
        `${selector} .near-foot`,
        [
          { transform: stepX(-1) },
          { offset: 0.24, transform: "translateY(-.75cqw) rotate(-4deg)" },
          { offset: 0.47, transform: stepX(1) },
          { offset: 0.9, transform: stepX(-0.45) },
          { transform: "none" },
        ],
        duration,
        delay,
        "linear"
      );
      trackAnim(
        `${selector} .far-foot`,
        [
          { transform: stepX(1) },
          { offset: 0.47, transform: stepX(-1) },
          { offset: 0.69, transform: "translateY(-.75cqw) rotate(-4deg)" },
          { transform: "none" },
        ],
        duration,
        delay,
        "linear"
      );
      trackAnim(
        `${selector} .entering-body`,
        [
          { transform: "none" },
          { offset: 0.25, transform: "rotate(.45deg)" },
          { offset: 0.72, transform: "rotate(.3deg)" },
          { transform: "none" },
        ],
        duration,
        delay,
        "linear"
      );
    }

    return trackAnim(
      ".entering-bride .veil",
      [
        { transform: "rotate(0deg)" },
        { offset: 0.42, transform: "rotate(1deg)" },
        { transform: "rotate(0deg)" },
      ],
      duration,
      delay,
      EASE_SOFT
    );
  };

  const samplePopUp = (duration, delay) => {
    const scene = book.querySelector(".scene");
    if (!scene) return [];

    const specs = [
      [".paper-camera", "transform"],
      [".paper-lid", "transform"],
      [".paper-props", "transform"],
      [".paper-surface", "transform"],
      [".paper-back", "transform"],
      [".eave-hinge", "transform"],
      [".couple-fold", "transform"],
      [".tray-left", "transform"],
      [".tray-right", "transform"],
      [".card-shadow", "transform"],
      [".cover-hy", "opacity"],
      [".cover-eave", "opacity"],
      [".cover-rule-top", "opacity"],
      [".cover-rule-bottom", "opacity"],
      [".paper-back .welcome-heading", "opacity"],
      [".floor-ink", "opacity"],
      [".floor-shadow", "opacity"],
      [".paper-edge-shadow", "opacity"],
    ].map(([selector, property]) => {
      const el = scene.querySelector(selector);
      return {
        el,
        property,
        style: el ? getComputedStyle(el) : null,
        keyframes: [],
      };
    });

    const steps = 24;
    for (let i = 0; i <= steps; i += 1) {
      scene.style.setProperty("--opening", (i / steps).toFixed(4));
      for (const item of specs) {
        if (!item.style) continue;
        item.keyframes.push({ [item.property]: item.style.getPropertyValue(item.property) });
      }
    }
    scene.style.removeProperty("--opening");

    return specs
      .filter((item) => item.el && item.keyframes.length > 0)
      .map((item) => trackAnim(item.el, item.keyframes, duration, delay, EASE_FOLD))
      .filter(Boolean);
  };

  const runUnfoldSequence = async () => {
    const seq = ++runSeq;
    setPhase("closed");
    cancelAnims();

    if (isAnimUnsupported()) {
      setPhase("welcome");
      return;
    }

    const imgs = [...book.querySelectorAll("img.model, .cover-eave, .cover-hy")];
    await Promise.allSettled(imgs.map((img) => img.decode?.() || Promise.resolve()));
    if (seq !== runSeq) return;

    setPhase("unfolding");
    const openDelay = 55;
    const openDur = 790;
    const popAnims = samplePopUp(openDur, openDelay);
    trackAnim(".red-board", [{ opacity: 0 }, { opacity: 1 }], 285, openDelay + 440, EASE_SOFT);

    const walkDelay = openDelay + openDur;
    const walkDur = 1320;
    const btnFadeDur = 255;
    const walkAnim = playWalkIn(walkDelay, walkDur);

    trackAnim(
      ".guest-block",
      [
        { opacity: 0, transform: "translateY(.85cqw)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      255,
      openDelay + 590,
      EASE_MAIN
    );
    const btnAnim = trackAnim(
      "#premiere-play-btn",
      [
        { opacity: 0, transform: "translate(-50%, 3px)" },
        { opacity: 1, transform: "translate(-50%, 0)" },
      ],
      btnFadeDur,
      walkDelay + walkDur - btnFadeDur
    );

    const waitList = [...popAnims, walkAnim, btnAnim].filter(Boolean);
    try {
      await Promise.all(waitList.map((a) => a.finished));
    } catch {
      return;
    }

    if (seq === runSeq) {
      cancelAnims();
      setPhase("welcome");
    }
  };

  const walkOutLinked = (startDelay) => {
    const pathKeyframes = [
      { translate: "0", easing: "ease-in" },
      { offset: 0.12, translate: "4cqw" },
      { offset: 0.47, translate: "19cqw" },
      { offset: 0.73, translate: "31cqw", easing: "ease-out" },
      { translate: "46cqw" },
    ];
    for (const selector of [".couple-layer", ".couple-shadow"]) {
      trackAnim(selector, pathKeyframes, 1560, startDelay, "linear");
    }
    for (const [selector, stride] of [
      [".couple-step-front", 1.7],
      [".couple-hai-bride-near", 1.25],
    ]) {
      trackAnim(
        selector,
        [
          { transform: "none" },
          { offset: 0.23, transform: `translate(${stride}cqw, -.85cqw) rotate(-7deg)` },
          { offset: 0.47, transform: `translateX(${stride}cqw)` },
          { offset: 0.86, transform: `translateX(${-stride}cqw) rotate(2deg)` },
          { transform: "none" },
        ],
        1560,
        startDelay,
        "linear"
      );
    }
    for (const [selector, stride] of [
      [".couple-step-back", 1.65],
      [".couple-hai-bride-far", 1.2],
    ]) {
      trackAnim(
        selector,
        [
          { transform: "none" },
          { offset: 0.47, transform: `translateX(${-stride}cqw)` },
          { offset: 0.72, transform: `translate(${stride}cqw, -.85cqw) rotate(-7deg)` },
          { transform: "none" },
        ],
        1560,
        startDelay,
        "linear"
      );
    }
  };

  const runExitSequence = ({ departure, foldAway, lowerPage }) => {
    const coverFadeDelay = lowerPage + 190;
    const coverFadeDur = 680;
    const linkedDur = coverFadeDelay + coverFadeDur - 130;

    const backEl = book.querySelector(".paper-back");
    const backStartTransform = backEl ? getComputedStyle(backEl).transform : "none";
    if (backEl) backEl.style.setProperty("--back-release", "-49deg");
    const backEndTransform = backEl ? getComputedStyle(backEl).transform : "none";
    if (backEl) backEl.style.removeProperty("--back-release");

    trackAnim(
      ".entering-groom .entering-pose",
      [{ rotate: "y 180deg" }, { rotate: "y 0deg" }],
      195,
      0,
      EASE_SOFT
    );

    book.querySelectorAll(".entering-figure").forEach((el) => {
      trackAnim(el, [{ opacity: 1 }, { opacity: 0 }], 105, 130, EASE_SOFT);
    });

    book.querySelectorAll(".linked-couple .model").forEach((el) => {
      trackAnim(
        el,
        [
          { opacity: 0, easing: EASE_SOFT },
          { opacity: 1, offset: 105 / linkedDur },
          { opacity: 1, offset: (coverFadeDelay - 130) / linkedDur, easing: EASE_DEPART },
          { opacity: 0 },
        ],
        linkedDur,
        130,
        "linear"
      );
    });

    walkOutLinked(departure);

    trackAnim(
      ".couple-shadow",
      [
        { opacity: 0 },
        { offset: 0.22, opacity: 0.63 },
        { offset: 0.71, opacity: 0.49 },
        { opacity: 0 },
      ],
      1440,
      departure + 25,
      EASE_SOFT
    );

    for (const [selector, baseRot, zOff, sway] of [
      [".linked-couple .veil", 0, 0, -4],
      [".bride-tail", 0, 0, -3],
      [".groom-tail", -12, 0.7, 2.5],
    ]) {
      trackAnim(
        selector,
        [
          { transform: `translateZ(${zOff}px) rotate(${baseRot}deg)`, easing: EASE_SOFT },
          {
            offset: 0.47,
            transform: `translateZ(${zOff}px) rotate(${baseRot + sway}deg)`,
            easing: EASE_SOFT,
          },
          { transform: `translateZ(${zOff}px) rotate(${baseRot}deg)` },
        ],
        1460,
        departure + 115,
        "linear"
      );
    }

    trackAnim(
      ".eave-hinge",
      [
        { transform: "translateZ(.8px) rotateX(var(--upright))" },
        { transform: "translate3d(-68cqw, 0, -2.5cqw) rotateX(calc(var(--upright) - 8deg))" },
      ],
      1350,
      departure + 145,
      EASE_SWOOP
    );

    book.querySelectorAll(".tray-fold").forEach((el) => {
      trackAnim(
        el,
        [
          { transform: "translateZ(var(--depth)) rotateX(var(--upright))" },
          { transform: "translateZ(var(--depth)) rotateX(calc(var(--upright) - 97deg))" },
        ],
        680,
        foldAway,
        EASE_DEPART
      );
    });

    trackAnim(
      ".floor-fold",
      [{ transform: "rotateX(0deg)" }, { transform: "rotateX(4.5deg)" }],
      790,
      foldAway + 60,
      EASE_DEPART
    );
    if (backEl) {
      trackAnim(
        backEl,
        [{ transform: backStartTransform }, { transform: backEndTransform }],
        790,
        foldAway + 60,
        EASE_DEPART
      );
    }
    trackAnim(".welcome-heading", [{ opacity: 1 }, { opacity: 0 }], 495, foldAway + 60, EASE_SOFT);

    for (const selector of [".paper-camera", ".card-shadow"]) {
      trackAnim(
        selector,
        [{ translate: "0" }, { translate: "0 7.5cqh" }],
        740,
        lowerPage,
        EASE_DEPART
      );
    }

    book
      .querySelectorAll(
        ".paper-back, .lid-face, .paper-floor, .paper-underlay, .paper-edge, .hinge-crease, .floor-shadow, .tray-fold .model"
      )
      .forEach((el) => {
        trackAnim(el, [{ opacity: 1 }, { opacity: 0 }], coverFadeDur, coverFadeDelay, EASE_DEPART);
      });

    trackAnim(".invitation-back", [{ opacity: 1 }, { opacity: 0 }], 620, coverFadeDelay + 80, EASE_DEPART);
    trackAnim(".card-shadow", [{ opacity: 1 }, { opacity: 0 }], 620, lowerPage + 35, EASE_DEPART);
    trackAnim(
      "#premiere-play-btn",
      [
        { opacity: 1, transform: "translate(-50%, 0)" },
        { opacity: 0, transform: "translate(-50%, 3px)" },
      ],
      290
    );
    for (const [selector, delay, dropCqh, dur] of [
      [".guest-block", departure, 0.85, 850],
      [".red-board", foldAway + 45, 2.8, 660],
    ]) {
      trackAnim(
        selector,
        [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 0, transform: `translateY(${dropCqh}cqh)` },
        ],
        dur,
        delay,
        EASE_DEPART
      );
    }

    trackAnim(
      overlay,
      [{ backgroundColor: "rgba(238, 228, 219, 0.96)" }, { backgroundColor: "rgba(238, 228, 219, 0)" }],
      560,
      coverFadeDelay + 120,
      EASE_DEPART
    );
  };

  let started = false;
  const finishExit = (seq) => {
    if (seq !== runSeq || overlay.classList.contains("is-hidden")) return;
    cancelAnims();
    setPhase("done");
    overlay.classList.add("is-hidden");
    overlay.setAttribute("aria-hidden", "true");
    revealHero();
  };

  const startExit = async () => {
    if (started) return;
    started = true;
    onStartMusic?.();

    const seq = ++runSeq;
    if (isAnimUnsupported()) {
      finishExit(seq);
      return;
    }

    cancelAnims();
    setPhase("exiting");
    overlay.classList.add("is-exiting");
    document.body.classList.add("premiere-exiting");

    runExitSequence({
      departure: 215,
      foldAway: 915,
      lowerPage: 1130,
    });

    const guardTimer = setTimeout(() => finishExit(seq), 2150);
    try {
      await Promise.allSettled([...activeAnims].map((a) => a.finished));
    } finally {
      clearTimeout(guardTimer);
      finishExit(seq);
    }
  };

  playBtn?.addEventListener("click", startExit);
  reducedMotionQuery.addEventListener("change", () => {
    if (!reducedMotionQuery.matches) return;
    const phase = overlay.dataset.phase;
    if (phase === "closed" || phase === "unfolding") {
      ++runSeq;
      cancelAnims();
      setPhase("welcome");
    } else if (phase === "exiting") {
      finishExit(++runSeq);
    }
  });

  runUnfoldSequence();
}
