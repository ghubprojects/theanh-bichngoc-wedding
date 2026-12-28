/**
 * Tiện ích dùng chung & Native Unified Scroll Bus:
 * - Escape HTML, Copy tương thích Zalo WebView
 * - Hiệu ứng đóng dấu triện son & hạt vàng thếp
 * - Unified Scroll Bus đồng bộ theo requestAnimationFrame
 */

let toastTimer = null;
let unifiedScrollBound = false;
let scrollRafPending = false;
let prevScrollY = 0;
const scrollSubscribers = new Set();

export function onUnifiedScroll(fn) {
  if (typeof fn !== "function") return () => {};
  scrollSubscribers.add(fn);
  try {
    fn(window.scrollY || window.pageYOffset || 0, 0);
  } catch {}
  return () => scrollSubscribers.delete(fn);
}

function notifyScrollSubscribers(
  scrollY = window.scrollY || window.pageYOffset || 0,
  deltaY = 0
) {
  scrollSubscribers.forEach((fn) => {
    try {
      fn(scrollY, deltaY);
    } catch {}
  });
}

function bindUnifiedScrollListeners() {
  if (unifiedScrollBound) return;
  unifiedScrollBound = true;
  prevScrollY = window.scrollY || window.pageYOffset || 0;

  const schedule = () => {
    if (scrollRafPending) return;
    scrollRafPending = true;
    requestAnimationFrame(() => {
      scrollRafPending = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const dy = y - prevScrollY;
      prevScrollY = y;
      notifyScrollSubscribers(y, dy);
    });
  };

  window.addEventListener("scroll", schedule, { passive: true });
}

export function scrollToTarget(target, opts = {}) {
  if (target === null || target === undefined) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: reduced ? "auto" : "smooth" });
    return;
  }

  target.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: opts.block || "start",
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
    // Fallback xuống execCommand cho Zalo In-App Browser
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

  canvas.classList.add("is-active");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.classList.remove("is-active");
    return;
  }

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

  const particles = Array.from({ length: 26 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.35;
    const speed = 1.2 + Math.random() * 2.2;
    return {
      x: originX + (Math.random() - 0.5) * 14,
      y: originY + (Math.random() - 0.5) * 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      size: 1.4 + Math.random() * 2.1,
      alpha: 0.75 + Math.random() * 0.25,
      color: i % 3 === 0 ? "#861b27" : i % 2 === 0 ? "#ebd5b0" : "#c59b5f",
    };
  });

  const start = performance.now();
  const duration = 2000;

  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    ctx.clearRect(0, 0, vw, vh);

    if (t < 0.42) {
      const ringT = t / 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.arc(originX, originY, 16 + ringT * 74, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(134, 27, 39, ${(1 - ringT) * 0.42})`;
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
      canvas.classList.remove("is-active");
    }
  };

  requestAnimationFrame(tick);
}

export function initSmoothScroll() {
  document.addEventListener("click", (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute("href");
    if (!hash || hash === "#") return;
    const target = document.querySelector(hash);
    if (target) {
      e.preventDefault();
      scrollToTarget(target);
    }
  });

  bindUnifiedScrollListeners();
}
