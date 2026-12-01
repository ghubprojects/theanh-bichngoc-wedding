import { WEDDING_CONFIG } from "../config/wedding.js";
import { GALLERY_MANIFEST } from "../config/gallery-manifest.js";
import { createPolaroidDeck } from "./card-stack.js";
import { escapeHtml } from "./effects.js";
import { refreshScrollDriven } from "./scroll-driven.js";

/**
 * Gallery Polaroid Studio:
 * - 1 hàng tab chương chung (Dạ Tiệc Đỏ / Tinh Khôi / Việt Phục)
 * - Chồng thẻ Polaroid quẹt tay + dải ảnh chọn nhanh + Lightbox toàn màn hình
 */
export function initGallery() {
  const tabsEl = document.getElementById("gallery-tabs");
  const descEl = document.getElementById("gallery-chapter-desc");
  const deckViewEl = document.getElementById("gallery-deck-view");
  const filmstripEl = document.getElementById("gallery-filmstrip");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  if (!tabsEl || !deckViewEl) return;

  const chapters = WEDDING_CONFIG.galleryChapters || [];
  let activeChapterId = chapters[0]?.id || "do-co-dien";
  let activePhotos = [];
  let currentIndex = 0;
  let lastTriggerEl = null;

  function preloadPhoto(index) {
    if (!activePhotos.length) return;
    const idx =
      ((index % activePhotos.length) + activePhotos.length) %
      activePhotos.length;
    const img = new Image();
    img.src = activePhotos[idx].src;
  }

  function syncFilmstripActive(activeIdx) {
    if (!filmstripEl) return;
    const thumbs = filmstripEl.querySelectorAll(".filmstrip-thumb");
    let activeThumb = null;

    thumbs.forEach((btn, i) => {
      const isActive = i === activeIdx;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
      if (isActive) activeThumb = btn;
    });

    // Chỉ cuộn ngang bên trong filmstrip khi ở layout 1 hàng (không gây nhảy cuộn dọc)
    if (activeThumb && filmstripEl.scrollWidth > filmstripEl.clientWidth + 4) {
      const targetLeft =
        activeThumb.offsetLeft -
        (filmstripEl.clientWidth - activeThumb.offsetWidth) / 2;
      filmstripEl.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  }

  const deck = createPolaroidDeck({
    onIndexChange(idx) {
      syncFilmstripActive(idx);
    },
    onOpenLightbox(idx) {
      lastTriggerEl = document.getElementById("stack-zoom");
      openLightbox(idx);
    },
  });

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
            <span class="gallery-tab__count">${count}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderFilmstrip(photos, activeIdx = 0) {
    if (!filmstripEl) return;
    filmstripEl.innerHTML = photos
      .map((photo, idx) => {
        const numStr = String(idx + 1).padStart(2, "0");
        const isActive = idx === activeIdx;
        return `
          <button
            type="button"
            class="filmstrip-thumb${isActive ? " is-active" : ""}"
            data-index="${idx}"
            role="option"
            aria-selected="${isActive}"
            aria-label="Chọn ảnh ${numStr}: ${escapeHtml(photo.caption)}"
          >
            <img
              src="${escapeHtml(photo.thumb || photo.src)}"
              alt="${escapeHtml(photo.caption)}"
              loading="lazy"
              decoding="async"
            />
          </button>
        `;
      })
      .join("");

    if (filmstripEl.scrollWidth > filmstripEl.clientWidth + 4) {
      filmstripEl.scrollLeft = 0;
    }
  }

  function renderChapter(chapterId) {
    const chapter =
      chapters.find((c) => c.id === chapterId) || chapters[0] || { id: chapterId, title: "", subtitle: "" };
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

    const chapterIdx = Math.max(
      0,
      chapters.findIndex((c) => c.id === chapter.id)
    );
    const chapterMeta = `Bộ ${String(chapterIdx + 1).padStart(
      2,
      "0"
    )} · ${String(activePhotos.length).padStart(2, "0")} ảnh`;

    renderFilmstrip(activePhotos, 0);
    deck.setPhotos(activePhotos, chapter.title || "", 0, chapterMeta);
    refreshScrollDriven();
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

    // Preload cả ảnh kế tiếp và ảnh trước đó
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

  filmstripEl?.addEventListener("click", (e) => {
    const thumb = e.target.closest(".filmstrip-thumb");
    if (!thumb) return;
    const idx = Number(thumb.dataset.index);
    if (!Number.isNaN(idx)) {
      deck.goTo(idx);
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
