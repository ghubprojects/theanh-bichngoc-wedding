import { WEDDING_CONFIG } from "../config/wedding.js";
import { escapeHtml } from "./effects.js";

/**
 * Tạo cỗ thẻ Polaroid vật lý đồng bộ theo từng chương album:
 * - Vuốt trái/phải theo vận tốc, chạm thẻ để lật kế tiếp
 * - Phóng to trực tiếp ảnh đang ở trên cùng qua #stack-zoom
 * - API: setPhotos(list, chapterTitle, startIdx), goTo(idx), getCurrentIndex()
 */
export function createPolaroidDeck({ onIndexChange, onOpenLightbox } = {}) {
  const stackEl = document.getElementById("photo-stack");
  const counterEl = document.getElementById("stack-counter");
  const captionEl = document.getElementById("stack-caption");
  const prevBtn = document.getElementById("stack-prev");
  const nextBtn = document.getElementById("stack-next");
  const zoomBtn = document.getElementById("stack-zoom");

  if (!stackEl) {
    return {
      setPhotos() {},
      goTo() {},
      getCurrentIndex() {
        return 0;
      },
    };
  }

  const reducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;

  let photos = [];
  let currentIdx = 0;
  let isAnimating = false;
  let throwTimer = null;

  function getIndex(offset) {
    if (!photos.length) return 0;
    return (currentIdx + offset + photos.length) % photos.length;
  }

  function syncInfo() {
    if (!photos.length) {
      if (counterEl) counterEl.textContent = "00 / 00";
      if (captionEl) captionEl.textContent = "";
      return;
    }

    const top = photos[currentIdx];
    const currStr = String(currentIdx + 1).padStart(2, "0");
    const totalStr = String(photos.length).padStart(2, "0");

    if (counterEl) counterEl.textContent = `${currStr} / ${totalStr}`;
    if (captionEl) captionEl.textContent = top.caption ? `“${top.caption}”` : "";

    onIndexChange?.(currentIdx);
  }

  function cycleCard(dir = 1) {
    if (isAnimating || photos.length <= 1) return;

    const topCard = stackEl.querySelector(".stack-card--pos-0");
    const secondCard = stackEl.querySelector(".stack-card--pos-1");

    if (!topCard || reducedMotion) {
      currentIdx = getIndex(dir > 0 ? 1 : -1);
      renderDeck();
      return;
    }

    isAnimating = true;
    const sign = dir >= 0 ? 1 : -1;
    const exitX = sign * Math.min(400, window.innerWidth * 0.92);
    const exitRot = sign * 15;

    topCard.classList.remove("is-dragging", "is-spring-back");
    topCard.classList.add("is-throwing");
    topCard.style.transform = `translate3d(${exitX}px, 24px, 0) rotate(${exitRot}deg) scale(0.92)`;
    topCard.style.opacity = "0";

    if (secondCard) {
      secondCard.classList.add("is-promoting");
      secondCard.style.transform = "translate3d(0, 0, 0) scale(1) rotate(0deg)";
    }

    clearTimeout(throwTimer);
    throwTimer = setTimeout(() => {
      currentIdx = sign > 0 ? getIndex(1) : getIndex(-1);
      isAnimating = false;
      renderDeck();
    }, 330);
  }

  function bindTopCardDrag(topCard) {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let vx = 0;
    let dx = 0;
    let dy = 0;
    let dragging = false;

    const onDown = (e) => {
      if (isAnimating || e.button > 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = startX;
      lastTime = performance.now();
      vx = 0;
      dx = 0;
      dy = 0;
      dragging = true;

      topCard.classList.remove("is-spring-back", "is-throwing");
      topCard.classList.add("is-dragging");
      try {
        topCard.setPointerCapture(pointerId);
      } catch {}
    };

    const onMove = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastTime);

      dx = e.clientX - startX;
      dy = e.clientY - startY;
      vx = (e.clientX - lastX) / dt;

      lastX = e.clientX;
      lastTime = now;

      const rot = Math.max(-18, Math.min(18, dx * 0.045));
      topCard.style.transform = `translate3d(${dx}px, ${dy * 0.14}px, 0) rotate(${rot}deg)`;

      const secondCard = stackEl.querySelector(".stack-card--pos-1");
      if (secondCard) {
        const lift = Math.min(1, Math.abs(dx) / 145);
        const sx = -13 * (1 - lift);
        const sy = 10 * (1 - lift);
        const sc = 0.94 + 0.06 * lift;
        const sr = -5.4 * (1 - lift);
        secondCard.style.transition = "none";
        secondCard.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${sc}) rotate(${sr}deg)`;
      }
    };

    const onUp = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      topCard.classList.remove("is-dragging");
      try {
        topCard.releasePointerCapture(pointerId);
      } catch {}

      const secondCard = stackEl.querySelector(".stack-card--pos-1");

      // Chạm nhẹ vào thẻ trên cùng -> lật nhanh sang ảnh kế tiếp
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        if (secondCard) {
          secondCard.style.transition = "";
          secondCard.style.transform = "";
        }
        topCard.style.transform = "";
        cycleCard(1);
        return;
      }

      const passedDistance = Math.abs(dx) > 85;
      const passedVelocity = Math.abs(vx) > 0.45;

      if (passedDistance || passedVelocity) {
        const dir = dx !== 0 ? Math.sign(dx) : Math.sign(vx) || 1;
        cycleCard(dir);
      } else {
        topCard.classList.add("is-spring-back");
        topCard.style.transform = "";
        if (secondCard) {
          secondCard.style.transition =
            "transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)";
          secondCard.style.transform = "";
        }
      }
    };

    topCard.addEventListener("pointerdown", onDown);
    topCard.addEventListener("pointermove", onMove);
    topCard.addEventListener("pointerup", onUp);
    topCard.addEventListener("pointercancel", onUp);
  }

  function renderDeck() {
    stackEl.innerHTML = "";
    if (!photos.length) {
      syncInfo();
      return;
    }

    const visibleCount = Math.min(4, photos.length);
    for (let offset = visibleCount - 1; offset >= 0; offset--) {
      const idx = getIndex(offset);
      const photo = photos[idx];
      const numStr = String(idx + 1).padStart(2, "0");
      const imgSrc = offset === 0 ? photo.src : photo.thumb || photo.src;

      const card = document.createElement("article");
      card.className = `stack-card stack-card--pos-${offset}`;
      card.dataset.index = String(idx);

      const monogram = escapeHtml(WEDDING_CONFIG.couple?.monogram || "A & N");

      card.innerHTML = `
        <div class="polaroid-media">
          <img
            src="${escapeHtml(imgSrc)}"
            alt="${escapeHtml(photo.caption)}"
            loading="${offset === 0 ? "eager" : "lazy"}"
            decoding="async"
            draggable="false"
          />
        </div>
        <div class="polaroid-foot">
          <span class="polaroid-mark">${monogram} · ${numStr}</span>
        </div>
      `;

      stackEl.appendChild(card);

      if (offset === 0) {
        bindTopCardDrag(card);
      }
    }

    syncInfo();
  }

  prevBtn?.addEventListener("click", () => cycleCard(-1));
  nextBtn?.addEventListener("click", () => cycleCard(1));
  zoomBtn?.addEventListener("click", () => {
    if (!photos.length) return;
    onOpenLightbox?.(currentIdx);
  });

  return {
    setPhotos(list, _chapterTitle = "", startIdx = 0, _chapterMeta = "") {
      clearTimeout(throwTimer);
      isAnimating = false;
      photos = Array.isArray(list) ? list : [];
      currentIdx = photos.length
        ? ((startIdx % photos.length) + photos.length) % photos.length
        : 0;
      renderDeck();
    },
    goTo(idx) {
      if (!photos.length) return;
      clearTimeout(throwTimer);
      isAnimating = false;
      currentIdx = ((idx % photos.length) + photos.length) % photos.length;
      renderDeck();
    },
    getCurrentIndex() {
      return currentIdx;
    },
  };
}
