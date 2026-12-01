/**
 * Tiện ích dùng chung, Unified Lenis Scroll Bus & Micro-craft:
 * - Escape HTML, Copy tương thích Zalo WebView, Scroll Reveal
 * - Hiệu ứng đóng dấu triện son & hạt vàng thếp (Lacquer Seal)
 * - Unified Scroll Bus đồng bộ 60-120fps across toàn trang
 * - Desktop Editorial Cursor (chỉ bật ở pointer: fine)
 */

let toastTimer = null;
let lenisInstance = null;
let unifiedFallbackBound = false;
let fallbackRafPending = false;
const scrollSubscribers = new Set();

export function onUnifiedScroll(fn) {
  if (typeof fn !== "function") return () => {};
  scrollSubscribers.add(fn);
  try {
    fn(window.scrollY || window.pageYOffset || 0);
  } catch {}
  return () => scrollSubscribers.delete(fn);
}

function notifyScrollSubscribers(scrollY = window.scrollY || window.pageYOffset || 0) {
  scrollSubscribers.forEach((fn) => {
    try {
      fn(scrollY);
    } catch {}
  });
}

function bindUnifiedFallbackListeners() {
  if (unifiedFallbackBound) return;
  unifiedFallbackBound = true;

  const schedule = () => {
    if (fallbackRafPending) return;
    fallbackRafPending = true;
    requestAnimationFrame(() => {
      fallbackRafPending = false;
      notifyScrollSubscribers();
    });
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
}

export function scrollToTarget(target, opts = {}) {
  if (!target) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenisInstance && !reduced) {
    lenisInstance.scrollTo(target, { duration: 1.15, ...opts });
    return;
  }

  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: reduced ? "auto" : "smooth" });
    return;
  }

  target.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: opts.block || "center",
  });
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function slugifyAscii(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function stripVietnameseAccents(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback xuống execCommand bên dưới (rất hữu ích trong Zalo In-App Browser)
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-shown");
  }, 3000);
}

export function launchLacquerSealEffect() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("seal-particles-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  canvas.width = Math.floor(vw * dpr);
  canvas.height = Math.floor(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sealEl = document.querySelector(".rsvp-seal-stamp");
  const rect = sealEl?.getBoundingClientRect();
  const originX = rect && rect.width > 0 ? rect.left + rect.width * 0.5 : vw * 0.5;
  const originY = rect && rect.height > 0 ? rect.top + rect.height * 0.5 : vh * 0.48;

  const particles = Array.from({ length: 28 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.35;
    const speed = 1.2 + Math.random() * 2.4;
    return {
      x: originX + (Math.random() - 0.5) * 14,
      y: originY + (Math.random() - 0.5) * 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      size: 1.4 + Math.random() * 2.1,
      alpha: 0.75 + Math.random() * 0.25,
      color: i % 4 === 0 ? "#961a27" : i % 2 === 0 ? "#dfc59b" : "#c59f67",
    };
  });

  const start = performance.now();
  const duration = 2200;

  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    ctx.clearRect(0, 0, vw, vh);

    if (t < 0.42) {
      const ringT = t / 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.arc(originX, originY, 18 + ringT * 78, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(150, 26, 39, ${(1 - ringT) * 0.42})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.982;
      p.vy = p.vy * 0.982 + 0.018;
      const fade = 1 - Math.pow(t, 1.5);
      if (fade <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = p.alpha * fade;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (t < 1) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, vw, vh);
    }
  };

  requestAnimationFrame(tick);
}

export function initScrollReveals() {
  const targets = document.querySelectorAll(
    ".reveal, .reveal-scale, .reveal-photo, .script-glide"
  );
  if (!targets.length) return;

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 240) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0, rootMargin: "240px 0px 240px 0px" }
  );

  targets.forEach((el) => observer.observe(el));
}

export function observePhotoReveals(root = document) {
  const targets = root.querySelectorAll(
    ".reveal-photo:not(.is-visible), .event-card.reveal:not(.is-visible)"
  );
  if (!targets.length) return;

  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 240) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0, rootMargin: "240px 0px 240px 0px" }
  );

  targets.forEach((el) => observer.observe(el));
}

export function initTextAnimations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document
    .querySelectorAll(".section-head__title, .person-card__name")
    .forEach((el) => {
      if (el.dataset.splitDone === "1") return;
      const text = el.textContent.trim();
      if (!text) return;
      el.dataset.splitDone = "1";
      el.innerHTML = text
        .split(/\s+/)
        .map(
          (word, i) =>
            `<span class="word-mask"><span class="word-inner" style="--wi:${i}">${escapeHtml(
              word
            )}</span></span>`
        )
        .join(" ");
    });

  document
    .querySelectorAll(".section-head__script, .interlude__script")
    .forEach((el) => el.classList.add("script-glide"));
}

export function initRollButtons(root = document) {
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return;
  }

  root
    .querySelectorAll(".hero__actions .btn, #gift-open-btn")
    .forEach((btn) => {
      if (btn.dataset.rollBound === "1") return;
      const textNodes = Array.from(btn.childNodes).filter(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0
      );
      if (!textNodes.length) return;

      btn.dataset.rollBound = "1";
      btn.classList.add("has-roll");

      const primaryTextNode = textNodes[0];
      const label = primaryTextNode.textContent.replace(/\s+/g, " ").trim();
      const rollBox = document.createElement("span");
      rollBox.className = "roll-box";
      rollBox.innerHTML = `<span class="roll-front">${escapeHtml(
        label
      )}</span><span class="roll-back" aria-hidden="true">${escapeHtml(label)}</span>`;
      primaryTextNode.replaceWith(rollBox);
    });
}

export function initChromeAndParallax() {
  const topNav = document.getElementById("top-nav");
  const topBtn = document.getElementById("back-to-top");
  const musicBtn = document.getElementById("music-toggle");
  const progressBar = document.getElementById("scroll-progress");

  const updateChrome = (y) => {
    const pastHero = y > window.innerHeight * 0.62;
    topNav?.classList.toggle("is-visible", pastHero);
    topBtn?.classList.toggle("is-visible", y > 480);
    musicBtn?.classList.toggle("is-compact", pastHero);

    if (progressBar) {
      const docH = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pct = Math.max(0, Math.min(1, y / docH));
      progressBar.style.transform = `scaleX(${pct})`;
    }
  };

  onUnifiedScroll(updateChrome);

  topBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    scrollToTarget(0, { duration: 1.2 });
  });
}

function hasScrollableParent(node) {
  let el = node;
  while (el && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      el.scrollHeight > el.clientHeight + 1
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function initSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    bindUnifiedFallbackListeners();
    return;
  }

  const isScrollLocked = () =>
    document.body.classList.contains("premiere-locked") ||
    Boolean(document.querySelector(".modal-backdrop.is-open, .lightbox.is-open"));

  // Prefer Lenis 1.3.x with ONE unified RAF bus across the whole site
  if (typeof window.Lenis === "function") {
    const lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      prevent: (node) => isScrollLocked() || hasScrollableParent(node),
    });
    lenisInstance = lenis;

    if (isScrollLocked()) {
      lenis.stop();
    }

    const syncLock = () => {
      if (isScrollLocked()) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
    });
    document
      .querySelectorAll("#lightbox, #gift-modal-backdrop")
      .forEach((el) =>
        observer.observe(el, { attributes: true, attributeFilter: ["class"] })
      );

    document.addEventListener("click", (e) => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        scrollToTarget(target, { duration: 1.15 });
      }
    });

    let lastNotifiedY = -1;
    let needsNotify = true;

    window.addEventListener(
      "resize",
      () => {
        needsNotify = true;
      },
      { passive: true }
    );

    const raf = (time) => {
      lenis.raf(time);
      const y = window.scrollY || window.pageYOffset || 0;
      if (needsNotify || Math.abs(y - lastNotifiedY) > 0.05) {
        lastNotifiedY = y;
        needsNotify = false;
        notifyScrollSubscribers(y);
      }
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    return;
  }

  // Fallback when Lenis is unavailable (e.g. offline / touch native)
  bindUnifiedFallbackListeners();

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return;
  }

  let currentY = window.scrollY || window.pageYOffset;
  let targetY = currentY;
  let lastWrittenY = currentY;
  let lastTime = 0;
  let rafId = null;

  const cancelInertia = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTime = 0;
    currentY = window.scrollY || window.pageYOffset;
    targetY = currentY;
    lastWrittenY = currentY;
  };

  const step = (now) => {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;

    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.35) {
      currentY = targetY;
      lastWrittenY = currentY;
      window.scrollTo({ top: currentY, left: 0, behavior: "instant" });
      notifyScrollSubscribers(currentY);
      rafId = null;
      lastTime = 0;
      return;
    }

    const alpha = 1 - Math.exp(-9.2 * dt);
    currentY += diff * alpha;
    lastWrittenY = currentY;
    window.scrollTo({ top: currentY, left: 0, behavior: "instant" });
    notifyScrollSubscribers(currentY);
    rafId = requestAnimationFrame(step);
  };

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || isScrollLocked() || hasScrollableParent(e.target)) {
        return;
      }

      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= window.innerHeight;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (rafId === null) {
        currentY = window.scrollY || window.pageYOffset;
        targetY = currentY;
        lastTime = 0;
      }
      targetY = Math.max(0, Math.min(maxScroll, targetY + delta));

      if (rafId === null) {
        rafId = requestAnimationFrame(step);
      }
    },
    { passive: false }
  );

  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY || window.pageYOffset;
      if (rafId === null) {
        currentY = y;
        targetY = y;
        lastWrittenY = y;
      } else if (Math.abs(y - lastWrittenY) > 64) {
        cancelInertia();
      }
    },
    { passive: true }
  );

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a[href^='#'], #back-to-top")) {
      cancelInertia();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (
      ["Space", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"].includes(
        e.code
      )
    ) {
      cancelInertia();
    }
  });
}

export function initFinaleCurtain() {
  const finale = document.getElementById("finale");
  const curtain = document.getElementById("finale-curtain");
  const copy = document.getElementById("finale-copy");
  const img = document.getElementById("finale-img");

  if (!finale || !curtain) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  const update = () => {
    const rect = finale.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const h = Math.max(1, rect.height);
    const p = clamp01((vh - rect.top) / h);
    const ease = easeOutCubic(p);

    curtain.style.transform = `translate3d(0, ${lerp(-160, 0, ease).toFixed(2)}px, 0)`;
    curtain.style.opacity = lerp(0.65, 1, clamp01((p - 0.04) / 0.56)).toFixed(3);

    if (img) {
      img.style.transform = `scale(${lerp(1.07, 1, ease).toFixed(4)})`;
    }

    if (copy) {
      const copyT = easeOutCubic(clamp01((p - 0.16) / 0.68));
      copy.style.opacity = copyT.toFixed(3);
      copy.style.transform = `translate3d(0, ${lerp(24, 0, copyT).toFixed(2)}px, 0)`;
    }
  };

  onUnifiedScroll(update);
}

export function initEditorialCursor() {
  if (
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const cursor = document.createElement("div");
  cursor.className = "editorial-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = `<span class="editorial-cursor__label"></span>`;
  document.body.appendChild(cursor);

  const labelEl = cursor.querySelector(".editorial-cursor__label");

  let targetX = -100;
  let targetY = -100;
  let curX = -100;
  let curY = -100;
  let visible = false;
  let rafId = null;

  const render = () => {
    curX += (targetX - curX) * 0.22;
    curY += (targetY - curY) * 0.22;
    cursor.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;

    if (Math.abs(targetX - curX) > 0.2 || Math.abs(targetY - curY) > 0.2) {
      rafId = requestAnimationFrame(render);
    } else {
      rafId = null;
    }
  };

  const kick = () => {
    if (rafId === null) {
      rafId = requestAnimationFrame(render);
    }
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        curX = targetX;
        curY = targetY;
        visible = true;
        cursor.classList.add("is-active");
      }

      const targetEl = e.target instanceof Element ? e.target : null;
      const hiddenOnInput = Boolean(targetEl?.closest("input, textarea, select"));
      cursor.classList.toggle("is-hidden", hiddenOnInput);

      const trigger = targetEl?.closest("[data-cursor]");
      const label = trigger?.getAttribute("data-cursor") || "";
      if (label) {
        if (labelEl) labelEl.textContent = label;
        cursor.classList.add("is-labeled");
      } else {
        if (labelEl) labelEl.textContent = "";
        cursor.classList.remove("is-labeled");
      }

      kick();
    },
    { passive: true }
  );

  document.addEventListener("mouseleave", () => {
    visible = false;
    cursor.classList.remove("is-active", "is-labeled");
  });
}
