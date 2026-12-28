import { WEDDING_CONFIG } from "../config/wedding.js?v=v21";
import { GALLERY_MANIFEST } from "../config/gallery-manifest.js?v=v14";

const CHAPTER_ORDER = ["viet-phuc", "do-co-dien", "tinh-khoi"];
const AUTOPLAY_INTERVAL_MS = 3800;
const AUTOPLAY_RESUME_DELAY_MS = 4800;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function wrapDelta(diff, total) {
  let d = diff % total;
  if (d > total / 2) d -= total;
  if (d <= -total / 2) d += total;
  return d;
}

function buildSequentialPhotos() {
  const list = [];
  for (const chId of CHAPTER_ORDER) {
    const items = GALLERY_MANIFEST[chId] || [];
    for (const item of items) {
      list.push({ ...item, chapterId: chId });
    }
  }
  return list;
}

function computePose(rel) {
  const abs = Math.abs(rel);
  const sign = rel < 0 ? -1 : 1;

  // Keep all visible slides at strictly positive Z (>= 10px) so 3D hit-testing works in preserve-3d
  if (abs <= 1) {
    return {
      x: rel * 48,
      z: 220 - abs * 110,
      rotY: -rel * 32,
      scale: 0.8 - abs * 0.05,
      opacity: 1 - abs * 0.08,
      bright: 1 - abs * 0.05,
    };
  }
  if (abs <= 2) {
    const t = abs - 1;
    return {
      x: sign * (48 + t * 30),
      z: 110 - t * 100,
      rotY: -sign * (32 + t * 14),
      scale: 0.75 - t * 0.07,
      opacity: 0.92 - t * 0.36,
      bright: 0.95 - t * 0.06,
    };
  }
  return {
    x: sign * 98,
    z: -120,
    rotY: -sign * 52,
    scale: 0.54,
    opacity: 0,
    bright: 0.88,
  };
}

/**
 * Album Ảnh 3D Coverflow nối tiếp toàn bộ ảnh (lặp vòng tròn):
 * - Mở đầu ở tấm 03 (Việt Phục) để hai cánh trái/phải đồng nhất sắc son ngay khi xem.
 * - Vuốt trái/phải hoặc chạm trực tiếp tấm ảnh kế bên để chuyển, chạm ảnh giữa để phóng to.
 * - Tự động lướt nhẹ mỗi 3.8s khi khách đang dừng mắt tại #album-anh.
 */
export function initGallery() {
  const section = document.getElementById("album-anh");
  const stage = document.getElementById("album-coverflow");
  const progressEl = document.getElementById("album-progress-bar");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  const photos = buildSequentialPhotos();
  const total = photos.length;
  if (!stage || total === 0) return;

  const coupleAlt = `Ảnh cưới ${WEDDING_CONFIG.couple.groom.shortName} và ${WEDDING_CONFIG.couple.bride.shortName}`;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  stage.innerHTML = photos
    .map(
      (_, idx) => `
      <button
        type="button"
        class="coverflow-slide"
        data-index="${idx}"
        data-slot="hidden"
        aria-label="Ảnh cưới"
      >
        <img alt="${coupleAlt}" decoding="async" draggable="false" />
        <img class="coverflow-slide__corner coverflow-slide__corner--tl" src="assets/template/toned/goc-khung-trai-ivory.webp?v=v21" width="96" height="100" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <img class="coverflow-slide__corner coverflow-slide__corner--br" src="assets/template/toned/goc-khung-trai-ivory.webp?v=v21" width="96" height="100" alt="" aria-hidden="true" loading="lazy" decoding="async" />
      </button>
    `
    )
    .join("");

  const slides = Array.from(stage.querySelectorAll(".coverflow-slide"));
  const slideImgs = slides.map((el) => el.querySelector("img"));

  // Start at photo index 2 (3rd Việt Phục photo) so all visible slots start in harmonious crimson tone
  let activeIndex = total > 2 ? 2 : 0;
  let lbIndex = activeIndex;
  let lastTriggerEl = null;

  let isInView = false;
  let isHovering = false;
  let isDragging = false;
  let autoplayTimer = 0;
  let resumeTimer = 0;

  function hydrateNearbyImages() {
    for (let i = 0; i < total; i += 1) {
      const dist = Math.abs(wrapDelta(i - activeIndex, total));
      if (dist > 3) continue;

      const img = slideImgs[i];
      const photo = photos[i];
      if (!img || !photo) continue;

      const desiredSrc = photo.thumb || photo.src;
      const curSrc = img.dataset.loadedSrc || "";
      if (!curSrc) {
        img.src = desiredSrc;
        img.dataset.loadedSrc = desiredSrc;
      }
    }
  }

  function updateProgress() {
    if (progressEl) {
      progressEl.style.transform = `scaleX(${((activeIndex + 1) / total).toFixed(4)})`;
    }
  }

  function layoutSlides(dragFraction = 0) {
    for (let i = 0; i < total; i += 1) {
      const slide = slides[i];
      const d = wrapDelta(i - activeIndex, total);
      const rel = d + dragFraction;
      const abs = Math.abs(rel);

      if (abs > 2.25) {
        if (!slide._isHidden) {
          slide._isHidden = true;
          slide.dataset.slot = "hidden";
          slide.style.opacity = "0";
          slide.style.pointerEvents = "none";
          slide.tabIndex = -1;
          slide.removeAttribute("aria-current");
        }
        continue;
      }

      slide._isHidden = false;
      const pose = computePose(rel);

      slide.style.transform = `translate(-50%, -50%) translate3d(${pose.x.toFixed(
        2
      )}%, 0, ${pose.z.toFixed(1)}px) rotateY(${pose.rotY.toFixed(
        2
      )}deg) scale(${pose.scale.toFixed(3)})`;
      slide.style.opacity = pose.opacity.toFixed(3);
      slide.style.zIndex = String(Math.round(30 - abs * 10));
      slide.style.pointerEvents = abs <= 2.15 ? "auto" : "none";

      if (d === 0) {
        slide.dataset.slot = "0";
        slide.setAttribute("aria-current", "true");
        slide.tabIndex = 0;
      } else {
        slide.removeAttribute("aria-current");
        slide.tabIndex = -1;
        slide.dataset.slot = Math.abs(d) <= 2 ? String(d) : "side";
      }
    }
  }

  function goTo(idx) {
    activeIndex = ((idx % total) + total) % total;
    hydrateNearbyImages();
    updateProgress();
    layoutSlides(0);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = 0;
    }
    if (resumeTimer) {
      clearTimeout(resumeTimer);
      resumeTimer = 0;
    }
  }

  function isLightboxOpen() {
    return Boolean(lightbox?.classList.contains("is-open"));
  }

  function canAutoplay() {
    return (
      !reducedMotion &&
      isInView &&
      !isHovering &&
      !isDragging &&
      !isLightboxOpen() &&
      !document.hidden
    );
  }

  function syncAutoplay() {
    if (!canAutoplay()) {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = 0;
      }
      return;
    }
    if (!autoplayTimer) {
      autoplayTimer = setInterval(() => {
        if (canAutoplay()) {
          goTo(activeIndex + 1);
        }
      }, AUTOPLAY_INTERVAL_MS);
    }
  }

  function pauseForInteraction() {
    stopAutoplay();
    resumeTimer = setTimeout(() => {
      resumeTimer = 0;
      syncAutoplay();
    }, AUTOPLAY_RESUME_DELAY_MS);
  }

  function preloadLightbox(index) {
    const idx = ((index % total) + total) % total;
    const img = new Image();
    img.src = photos[idx].src;
  }

  function showLightboxPhoto(index) {
    if (!lbImg) return;
    lbIndex = ((index % total) + total) % total;
    const photo = photos[lbIndex];

    lbImg.classList.add("is-switching");
    const loader = new Image();
    loader.onload = () => {
      lbImg.src = photo.src;
      lbImg.alt = coupleAlt;
      lbImg.classList.remove("is-switching");
    };
    loader.onerror = () => {
      lbImg.src = photo.src;
      lbImg.alt = coupleAlt;
      lbImg.classList.remove("is-switching");
    };
    loader.src = photo.src;

    preloadLightbox(lbIndex + 1);
    preloadLightbox(lbIndex - 1);
  }

  function openLightbox(index = activeIndex) {
    if (!lightbox) return;
    lastTriggerEl = slides[activeIndex] || stage;
    showLightboxPhoto(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    stopAutoplay();
    lbClose?.focus({ preventScroll: true });
  }

  function closeLightbox(viaKeyboard = false) {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    goTo(lbIndex);
    if (viaKeyboard) {
      lastTriggerEl?.focus?.({ preventScroll: true });
    }
    pauseForInteraction();
  }

  lbClose?.addEventListener("click", () => closeLightbox(false));
  lbPrev?.addEventListener("click", () => showLightboxPhoto(lbIndex - 1));
  lbNext?.addEventListener("click", () => showLightboxPhoto(lbIndex + 1));

  // Pointer Drag / Swipe on Coverflow Stage
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let lastDx = 0;
  let dragSlideWidth = 220;
  let suppressClick = false;
  let clearSuppressTimer = 0;

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startTime = performance.now();
    lastDx = 0;
    dragSlideWidth = slides[activeIndex]?.offsetWidth || 220;
    isDragging = false;
    suppressClick = false;
    clearTimeout(clearSuppressTimer);
  });

  stage.addEventListener("pointermove", (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    lastDx = dx;

    if (!isDragging) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        isDragging = true;
        suppressClick = true;
        stage.classList.add("is-dragging");
        stopAutoplay();
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {}
      } else {
        return;
      }
    }

    const fraction = clamp(dx / (dragSlideWidth * 0.72), -1.15, 1.15);
    layoutSlides(fraction);
  });

  function finishPointerDrag(e) {
    if (pointerId !== e.pointerId) return;
    pointerId = null;

    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove("is-dragging");
    try {
      if (stage.hasPointerCapture(e.pointerId)) {
        stage.releasePointerCapture(e.pointerId);
      }
    } catch {}

    const elapsed = performance.now() - startTime;
    const committed = Math.abs(lastDx) > 36 || (elapsed < 260 && Math.abs(lastDx) > 18);
    if (committed) {
      goTo(activeIndex + (lastDx < 0 ? 1 : -1));
    } else {
      layoutSlides(0);
    }

    clearSuppressTimer = setTimeout(() => {
      suppressClick = false;
    }, 60);
    pauseForInteraction();
  }

  stage.addEventListener("pointerup", finishPointerDrag);
  stage.addEventListener("pointercancel", finishPointerDrag);

  function findSlideAtPoint(clientX, clientY) {
    const candidates = slides
      .filter((s) => s.dataset.slot && s.dataset.slot !== "hidden")
      .sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0));
    for (const s of candidates) {
      const r = s.getBoundingClientRect();
      if (
        clientX >= r.left &&
        clientX <= r.right &&
        clientY >= r.top &&
        clientY <= r.bottom
      ) {
        return s;
      }
    }
    return null;
  }

  stage.addEventListener("click", (e) => {
    if (suppressClick) {
      suppressClick = false;
      e.preventDefault();
      return;
    }
    const slide =
      e.target.closest(".coverflow-slide") || findSlideAtPoint(e.clientX, e.clientY);
    if (!slide) return;

    const idx = Number(slide.dataset.index);
    if (!Number.isInteger(idx)) return;

    if (idx === activeIndex) {
      openLightbox(activeIndex);
    } else {
      goTo(idx);
      pauseForInteraction();
    }
  });

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(activeIndex + 1);
      pauseForInteraction();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(activeIndex - 1);
      pauseForInteraction();
    }
  });

  stage.addEventListener("mouseenter", () => {
    isHovering = true;
    syncAutoplay();
  });
  stage.addEventListener("mouseleave", () => {
    isHovering = false;
    syncAutoplay();
  });

  document.addEventListener("keydown", (e) => {
    if (!isLightboxOpen()) return;
    if (e.key === "Escape") closeLightbox(true);
    if (e.key === "ArrowLeft") showLightboxPhoto(lbIndex - 1);
    if (e.key === "ArrowRight") showLightboxPhoto(lbIndex + 1);
  });

  // Swipe (touch & mouse drag) + backdrop click inside Lightbox
  let lbPointerId = null;
  let lbStartX = 0;
  let lbSwiped = false;

  lightbox?.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".lightbox__icon")) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    lbPointerId = e.pointerId;
    lbStartX = e.clientX;
    lbSwiped = false;
  });

  lightbox?.addEventListener("pointerup", (e) => {
    if (lbPointerId !== e.pointerId) return;
    lbPointerId = null;
    const dx = e.clientX - lbStartX;
    if (Math.abs(dx) > 42) {
      lbSwiped = true;
      showLightboxPhoto(dx > 0 ? lbIndex - 1 : lbIndex + 1);
    }
  });

  lightbox?.addEventListener("pointercancel", () => {
    lbPointerId = null;
  });

  lightbox?.addEventListener("click", (e) => {
    if (lbSwiped) {
      lbSwiped = false;
      return;
    }
    if (e.target === lightbox) {
      closeLightbox(false);
    }
  });

  if ("IntersectionObserver" in window && section) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInView = entry.isIntersecting;
        }
        syncAutoplay();
      },
      { threshold: 0.35 }
    );
    io.observe(section);
  } else {
    isInView = true;
  }

  document.addEventListener("visibilitychange", syncAutoplay);

  goTo(activeIndex);
}
