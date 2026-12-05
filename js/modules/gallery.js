import { WEDDING_CONFIG } from "../config/wedding.js?v=p5";
import { GALLERY_MANIFEST } from "../config/gallery-manifest.js?v=p5";
import { escapeHtml, observePhotoReveals } from "./effects.js?v=p5";
import { refreshScrollDriven } from "./scroll-driven.js?v=p5";

/**
 * Asymmetric Editorial Exhibition Gallery:
 * - Desktop (>= 900px): 12-column museum grid with alternating feature & offset prints
 * - Mobile (< 900px): smooth 60fps natural vertical editorial flow
 * - Full-screen Lightbox with keyboard arrows, touch swipe, and neighbor preloading.
 */

const EXHIBIT_SLOTS = [
  "exhibit-item--hero",
  "exhibit-item--offset",
  "exhibit-item--tall",
  "exhibit-item--wide",
  "exhibit-item--compact",
  "exhibit-item--feature",
];

export function initGallery() {
  const tabsEl = document.getElementById("gallery-tabs");
  const descEl = document.getElementById("gallery-chapter-desc");
  const exhibitionEl = document.getElementById("gallery-exhibition");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  if (!tabsEl || !exhibitionEl) return;

  const chapters = WEDDING_CONFIG.galleryChapters || [];
  let activeChapterId = chapters[0]?.id || "do-co-dien";
  let activePhotos = [];
  let currentIndex = 0;
  let lastTriggerEl = null;

  function preloadPhoto(index) {
    if (!activePhotos.length) return;
    const idx = ((index % activePhotos.length) + activePhotos.length) % activePhotos.length;
    const img = new Image();
    img.src = activePhotos[idx].src;
  }

  function renderTabs() {
    tabsEl.innerHTML = chapters
      .map((ch) => {
        const count = (GALLERY_MANIFEST[ch.id] || []).length;
        const isActive = ch.id === activeChapterId;
        return `
          <button
            type="button"
            class="gallery-tab${isActive ? " is-active" : ""}"
            data-chapter="${escapeHtml(ch.id)}"
            role="tab"
            aria-selected="${isActive}"
          >
            <span>${escapeHtml(ch.title)}</span>
            <span class="gallery-tab__count">${String(count).padStart(2, "0")}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderExhibition(photos) {
    const totalStr = String(photos.length).padStart(2, "0");

    exhibitionEl.classList.add("is-switching");
    exhibitionEl.innerHTML = photos
      .map((photo, idx) => {
        const slotClass = EXHIBIT_SLOTS[idx % EXHIBIT_SLOTS.length];
        const numStr = String(idx + 1).padStart(2, "0");
        return `
          <figure class="exhibit-item ${slotClass} reveal-photo" style="--gi: ${idx % 4}">
            <button
              type="button"
              class="exhibit-item__btn"
              data-index="${idx}"
              data-cursor="XEM"
              aria-label="Phóng to ảnh ${numStr}: ${escapeHtml(photo.caption)}"
            >
              <div class="exhibit-item__media">
                <img
                  src="${escapeHtml(photo.src)}"
                  alt="${escapeHtml(photo.caption)}"
                  width="${photo.w || 960}"
                  height="${photo.h || 1440}"
                  loading="${idx < 2 ? "eager" : "lazy"}"
                  decoding="async"
                />
              </div>
              <figcaption class="exhibit-item__meta">
                <span class="exhibit-item__num">${numStr} / ${totalStr}</span>
                <span class="exhibit-item__caption">${escapeHtml(photo.caption)}</span>
              </figcaption>
            </button>
          </figure>
        `;
      })
      .join("");

    requestAnimationFrame(() => {
      exhibitionEl.classList.remove("is-switching");
      observePhotoReveals(exhibitionEl);
      refreshScrollDriven();
    });
  }

  function renderChapter(chapterId) {
    const chapter =
      chapters.find((c) => c.id === chapterId) ||
      chapters[0] || { id: chapterId, title: "", subtitle: "" };
    activeChapterId = chapter.id;
    activePhotos = GALLERY_MANIFEST[activeChapterId] || [];

    tabsEl.querySelectorAll(".gallery-tab").forEach((btn) => {
      const isActive = btn.dataset.chapter === activeChapterId;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    if (descEl) {
      const subtitle = chapter.subtitle || "";
      descEl.textContent = subtitle;
      descEl.hidden = !subtitle;
    }

    renderExhibition(activePhotos);
  }

  function showLightboxPhoto(index) {
    if (!activePhotos.length || !lbImg) return;
    currentIndex = (index + activePhotos.length) % activePhotos.length;
    const photo = activePhotos[currentIndex];

    lbImg.classList.add("is-switching");
    const nextLoader = new Image();
    nextLoader.onload = () => {
      lbImg.src = photo.src;
      lbImg.alt = photo.caption;
      lbImg.classList.remove("is-switching");
    };
    nextLoader.onerror = () => {
      lbImg.src = photo.src;
      lbImg.alt = photo.caption;
      lbImg.classList.remove("is-switching");
    };
    nextLoader.src = photo.src;

    if (lbCaption) lbCaption.textContent = photo.caption;
    if (lbCounter) {
      lbCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(
        activePhotos.length
      ).padStart(2, "0")}`;
    }

    preloadPhoto(currentIndex + 1);
    preloadPhoto(currentIndex - 1);
  }

  function openLightbox(index) {
    if (!lightbox) return;
    showLightboxPhoto(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lbClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastTriggerEl?.focus();
  }

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".gallery-tab");
    if (!btn) return;
    renderChapter(btn.dataset.chapter);
  });

  exhibitionEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".exhibit-item__btn");
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    if (!Number.isNaN(idx)) {
      lastTriggerEl = btn;
      openLightbox(idx);
    }
  });

  lbClose?.addEventListener("click", closeLightbox);
  lbPrev?.addEventListener("click", () => showLightboxPhoto(currentIndex - 1));
  lbNext?.addEventListener("click", () => showLightboxPhoto(currentIndex + 1));

  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLightboxPhoto(currentIndex - 1);
    if (e.key === "ArrowRight") showLightboxPhoto(currentIndex + 1);
  });

  let touchStartX = 0;
  lightbox?.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX || 0;
    },
    { passive: true }
  );
  lightbox?.addEventListener(
    "touchend",
    (e) => {
      const delta = (e.changedTouches[0]?.clientX || 0) - touchStartX;
      if (Math.abs(delta) > 48) {
        showLightboxPhoto(delta > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );

  renderTabs();
  renderChapter(activeChapterId);
}
