import { WEDDING_CONFIG } from "./config/wedding.js?v=v21";
import { getGuestContext } from "./modules/personalization.js?v=v21";
import { createMusicController } from "./modules/audio.js?v=v21";
import { initPremiere } from "./modules/premiere.js?v=v21";
import { getEventDateParts } from "./modules/calendar.js?v=v21";
import { initGallery } from "./modules/gallery.js?v=v21";
import {
  initStorybookScroll,
  refreshStorybookScroll,
} from "./modules/storybook-scroll.js?v=v21";
import { initRsvpAndGift } from "./modules/rsvp.js?v=v21";
import {
  escapeHtml,
  initSmoothScroll,
  onUnifiedScroll,
  scrollToTarget,
} from "./modules/effects.js?v=v21";

function setText(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined) el.textContent = value;
}

function hydrateStaticCopy(ctx) {
  const { couple, families, site } = WEDDING_CONFIG;

  document.title = ctx.hasCustomGuest
    ? `Kính mời ${ctx.guestName} — ${couple.groom.shortName} & ${couple.bride.shortName}`
    : site.title;

  setText("opener-groom-name", couple.groom.shortName);
  setText("opener-bride-name", couple.bride.shortName);

  setText("hero-eyebrow", couple.heroEyebrow.toUpperCase());
  setText("hero-date", ctx.primaryEvent.dateSolar);
  setText("hero-groom-name", couple.groom.shortName);
  setText("hero-bride-name", couple.bride.shortName);

  setText("hero-guest-lead", ctx.inviteLead.toUpperCase());
  setText("hero-guest-name", ctx.guestName);
  const subtitleText =
    ctx.isFiltered && ctx.invitedEvents.length === 1
      ? `Trân trọng kính mời bạn tới dự ${ctx.invitedEvents[0].title} và chung vui cùng gia đình.`
      : "Đến chung vui cùng gia đình trong ngày trọng đại của hai chúng mình.";
  setText("hero-subtitle-tag", subtitleText);

  setText("fam-groom-title", families.groomSide.title.toUpperCase());
  setText("fam-groom-father", families.groomSide.father);
  setText("fam-groom-mother", families.groomSide.mother);
  setText("fam-groom-addr", families.groomSide.address);

  setText("fam-bride-title", families.brideSide.title.toUpperCase());
  setText("fam-bride-father", families.brideSide.father);
  setText("fam-bride-mother", families.brideSide.mother);
  setText("fam-bride-addr", families.brideSide.address);

  setText("gift-modal-subtitle", WEDDING_CONFIG.giftBox.modalSubtitle);

  setText("finale-thanks", couple.thankYouMessage);
  setText("finale-signature", `${couple.groom.shortName} · ${couple.bride.shortName}`);
}

function initSyncedFamilyScreens(ctx) {
  const ceremonySection = document.getElementById("thoi-gian-dia-diem");
  const banquetSection = document.getElementById("thong-tin-tiec-cuoi");
  const ceremonyTop = document.getElementById("ceremony-card-top");
  const ceremonyFoot = document.getElementById("ceremony-card-foot");
  const banquetTop = document.getElementById("banquet-card-top");
  const banquetFoot = document.getElementById("banquet-card-foot");
  const timelineList = document.getElementById("timeline-list");
  const tabGroups = Array.from(document.querySelectorAll("[data-side-tabs]"));

  const byId = new Map(ctx.allEvents.map((ev) => [ev.id, ev]));
  const invitedSet = new Set(ctx.invitedEvents.map((ev) => ev.id));

  const hasTraiOnly =
    invitedSet.has("tiec-than-mat-trai") || invitedSet.has("dem-nhac-trai");
  const hasGaiOnly =
    invitedSet.has("tiec-than-mat-gai") || invitedSet.has("dem-nhac-gai");

  const showSideSwitcher = !ctx.isFiltered || (hasTraiOnly && hasGaiOnly);
  tabGroups.forEach((group) => {
    group.hidden = !showSideSwitcher;
  });

  let activeSide = hasGaiOnly && !hasTraiOnly ? "gai" : "trai";

  const pickCeremony = (side) => {
    if (ctx.isFiltered) {
      return (
        ctx.invitedEvents.find((e) => e.kind === "ceremony") ||
        ctx.invitedEvents.find((e) => e.kind === "engagement") ||
        null
      );
    }
    return side === "gai"
      ? byId.get("nap-tai") || byId.get("thanh-hon")
      : byId.get("thanh-hon") || byId.get("nap-tai");
  };

  const pickBanquet = (side) => {
    if (ctx.isFiltered) {
      return (
        ctx.invitedEvents.find((e) => e.kind === "banquet") ||
        ctx.invitedEvents.find((e) => e.kind === "party") ||
        null
      );
    }
    return side === "gai"
      ? byId.get("tiec-than-mat-gai")
      : byId.get("tiec-than-mat-trai");
  };

  const pickTimeline = (side) => {
    if (ctx.isFiltered) return ctx.invitedEvents;
    return ctx.allEvents.filter((ev) => ev.side === side || ev.side === "chung");
  };

  const renderSide = (side) => {
    activeSide = side;
    document.querySelectorAll(".story-track[data-side-aware]").forEach((el) => {
      el.dataset.activeSide = activeSide;
    });

    tabGroups.forEach((group) => {
      group.querySelectorAll(".side-tab").forEach((btn) => {
        const act = btn.dataset.side === activeSide;
        btn.classList.toggle("is-active", act);
        btn.setAttribute("aria-selected", String(act));
      });
    });

    const cer = pickCeremony(activeSide);
    if (ceremonySection) ceremonySection.hidden = !cer;
    if (ceremonyTop && ceremonyFoot && cer) {
      const p = getEventDateParts(cer);
      const dayStr = String(p.day).padStart(2, "0");
      const monthStr = String(p.month).padStart(2, "0");
      const timeHtml = cer.timeDisplay
        ? `<span class="ceremony-date-grid__time">${escapeHtml(cer.timeDisplay)}</span>`
        : "";
      ceremonyTop.innerHTML = `
        <h3 class="ceremony-info__title">${escapeHtml(cer.title)}</h3>
        <div class="ceremony-date-grid">
          <span class="ceremony-date-grid__day">${dayStr}</span>
          <div class="ceremony-date-grid__meta">
            <span>${escapeHtml(cer.weekday.toUpperCase())}</span>
            <span>THÁNG ${monthStr} · ${p.year}</span>
            ${timeHtml}
          </div>
        </div>
      `;
      ceremonyFoot.innerHTML = `
        <p class="ceremony-info__venue">${escapeHtml(cer.venueName)}</p>
        <p class="ceremony-info__addr">${escapeHtml(cer.address)}</p>
        <a href="${escapeHtml(cer.mapUrl)}" target="_blank" rel="noopener noreferrer" class="info-link">
          Xem đường đi &rarr;
        </a>
      `;
    }

    const ban = pickBanquet(activeSide);
    if (banquetSection) banquetSection.hidden = !ban;
    if (banquetTop && banquetFoot && ban) {
      const p = getEventDateParts(ban);
      const dayStr = String(p.day).padStart(2, "0");
      const monthStr = String(p.month).padStart(2, "0");
      const hasTime = Boolean(ban.timeDisplay);
      const fallbackRight = ban.kind === "banquet" ? "Tiệc Thân Mật" : ban.shortTitle;
      banquetTop.innerHTML = `
        <div class="banquet-split__left">
          <p class="banquet-split__weekday">${escapeHtml(ban.weekday.toUpperCase())}</p>
          <p class="banquet-split__solar">${dayStr}.${monthStr}.${p.year}</p>
          <p class="banquet-split__lunar">Nhằm ${escapeHtml(ban.dateLunar)}</p>
        </div>
        <div class="banquet-split__right${hasTime ? "" : " banquet-split__right--label"}">
          ${escapeHtml(hasTime ? ban.timeDisplay : fallbackRight)}
        </div>
      `;
      banquetFoot.innerHTML = `
        <p class="banquet-info__venue">${escapeHtml(ban.venueName)}</p>
        <p class="banquet-info__addr">${escapeHtml(ban.address)}</p>
        <a href="${escapeHtml(ban.mapUrl)}" target="_blank" rel="noopener noreferrer" class="info-link">
          Xem đường đi &rarr;
        </a>
      `;
    }

    if (timelineList) {
      const items = pickTimeline(activeSide);
      timelineList.innerHTML = items
        .map((ev, idx) => {
          const p = getEventDateParts(ev);
          const ddmm = `${String(p.day).padStart(2, "0")}/${String(p.month).padStart(2, "0")}`;
          const timeStr = ev.timeDisplay || ddmm;
          return `
            <li class="timeline-item" style="--idx: ${idx}">
              <span class="timeline-item__time">${escapeHtml(timeStr)}</span>
              <div>
                <span class="timeline-item__title">${escapeHtml(ev.title)}</span>
                <span class="timeline-item__meta">${escapeHtml(ddmm)} · ${escapeHtml(ev.venueName)}</span>
              </div>
            </li>
          `;
        })
        .join("");
    }
  };

  tabGroups.forEach((group) => {
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".side-tab");
      if (!btn || !btn.dataset.side) return;
      renderSide(btn.dataset.side);
      refreshStorybookScroll();
    });
  });

  renderSide(activeSide);
}

function bootstrap() {
  const ctx = getGuestContext();
  hydrateStaticCopy(ctx);

  initSyncedFamilyScreens(ctx);

  const musicCtrl = createMusicController(document.getElementById("music-toggle"));

  initPremiere({
    guestContext: ctx,
    onStartMusic: () => musicCtrl.start(),
    onWelcomeReady: () => musicCtrl.warmup(),
    onRevealHero: () => refreshStorybookScroll(),
  });

  initGallery();
  initRsvpAndGift(ctx);
  initSmoothScroll();
  initStorybookScroll();

  const backToTopBtn = document.getElementById("back-to-top");
  if (backToTopBtn) {
    let lastVisible = null;
    onUnifiedScroll((scrollY) => {
      const visible = scrollY > 300;
      if (visible === lastVisible) return;
      lastVisible = visible;
      backToTopBtn.classList.toggle("is-visible", visible);
      backToTopBtn.setAttribute("aria-hidden", String(!visible));
      backToTopBtn.tabIndex = visible ? 0 : -1;
    });

    backToTopBtn.addEventListener("click", (e) => {
      e.preventDefault();
      scrollToTarget(0);
    });
  }

  const giftFab = document.getElementById("gift-fab");
  const rsvpEl = document.getElementById("xac-nhan");
  const finaleEl = document.getElementById("loi-cam-on");
  if (giftFab) {
    if (!ctx.showGiftBox) {
      giftFab.hidden = true;
    } else {
      const giftSections = [rsvpEl, finaleEl].filter(Boolean);
      let lastGiftShow = null;
      const setGiftFabVisible = (show) => {
        if (show === lastGiftShow) return;
        lastGiftShow = show;
        giftFab.classList.toggle("is-visible", show);
        giftFab.setAttribute("aria-hidden", String(!show));
        giftFab.tabIndex = show ? 0 : -1;
      };

      if ("IntersectionObserver" in window && giftSections.length > 0) {
        const visibleSet = new Set();
        const io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) visibleSet.add(entry.target);
              else visibleSet.delete(entry.target);
            }
            setGiftFabVisible(visibleSet.size > 0);
          },
          { rootMargin: "0px 0px -15% 0px", threshold: 0.08 }
        );
        giftSections.forEach((el) => io.observe(el));
      } else {
        setGiftFabVisible(true);
      }
    }
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
