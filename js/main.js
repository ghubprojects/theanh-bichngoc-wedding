import { WEDDING_CONFIG } from "./config/wedding.js?v=p5";
import { getGuestContext } from "./modules/personalization.js?v=p5";
import { createMusicController } from "./modules/audio.js?v=p5";
import { initPremiere } from "./modules/premiere.js?v=p5";
import {
  buildGoogleCalendarUrl,
  getEventDateParts,
  initCountdown,
  renderMonthlyCalendar,
} from "./modules/calendar.js?v=p5";
import { initGallery } from "./modules/gallery.js?v=p5";
import { initRingCeremony } from "./modules/ring-ceremony.js?v=p5";
import {
  initScrollDrivenAnimations,
  refreshScrollDriven,
} from "./modules/scroll-driven.js?v=p5";
import { initRsvpAndGift } from "./modules/rsvp.js?v=p5";
import {
  escapeHtml,
  initChromeAndParallax,
  initEditorialCursor,
  initFinaleCurtain,
  initRollButtons,
  initScrollReveals,
  initSmoothScroll,
  initTextAnimations,
  observePhotoReveals,
  scrollToTarget,
} from "./modules/effects.js?v=p5";

function setText(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined) el.textContent = value;
}

function hydrateStaticCopy(ctx) {
  const { couple, families, photos, calendar, rsvp, giftBox, site } =
    WEDDING_CONFIG;

  document.title = ctx.hasCustomGuest
    ? `Kính mời ${ctx.guestName} — ${couple.groom.shortName} & ${couple.bride.shortName}`
    : site.title;

  const coupleShort = `${couple.groom.shortName} & ${couple.bride.shortName}`;

  // Floating Nav & Premiere Masthead
  setText("nav-monogram", couple.monogram);
  setText("nav-names", coupleShort);
  setText("premiere-date", ctx.primaryEvent.dateSolar);

  // Hero Modern Editorial
  setText("hero-mobile-monogram", couple.monogram);
  setText("hero-mobile-date", ctx.primaryEvent.dateSolar);
  setText("hero-eyebrow", couple.heroEyebrow);
  setText("hero-guest-lead", ctx.inviteLead);
  setText("hero-guest-name", ctx.guestName);
  setText("hero-groom-name", couple.groom.shortName);
  setText("hero-bride-name", couple.bride.shortName);
  setText("hero-subtitle-tag", ctx.ceremonySubtitle);
  setText("hero-quote", couple.heroQuote);
  setText("hero-date-solar", ctx.primaryEvent.dateSolar);
  setText("hero-date-lunar", ctx.primaryEvent.dateLunar);

  document.getElementById("hero-main-img")?.setAttribute("src", photos.heroMain);

  // Song Thân
  setText("families-intro", families.introText);
  setText("families-monogram", couple.monogram);
  setText("fam-groom-title", families.groomSide.title);
  setText("fam-groom-father", families.groomSide.father);
  setText("fam-groom-mother", families.groomSide.mother);
  setText("fam-groom-addr", families.groomSide.address);

  setText("fam-bride-title", families.brideSide.title);
  setText("fam-bride-father", families.brideSide.father);
  setText("fam-bride-mother", families.brideSide.mother);
  setText("fam-bride-addr", families.brideSide.address);

  // Couple Portraits (Việt Phục cố định)
  setText(
    "groom-role",
    couple.groom.birthOrder && couple.groom.birthOrder !== "Chú Rể"
      ? `Chú Rể · ${couple.groom.birthOrder}`
      : "Chú Rể"
  );
  setText("groom-full-name", couple.groom.fullName);
  setText("groom-quote", couple.groom.quote);
  document
    .getElementById("groom-img-main")
    ?.setAttribute("src", couple.groom.photoTraditional);
  document
    .getElementById("groom-img-modern")
    ?.setAttribute("src", couple.groom.photoModern);

  setText(
    "bride-role",
    couple.bride.birthOrder && couple.bride.birthOrder !== "Cô Dâu"
      ? `Cô Dâu · ${couple.bride.birthOrder}`
      : "Cô Dâu"
  );
  setText("bride-full-name", couple.bride.fullName);
  setText("bride-quote", couple.bride.quote);
  document
    .getElementById("bride-img-main")
    ?.setAttribute("src", couple.bride.photoTraditional);
  document
    .getElementById("bride-img-modern")
    ?.setAttribute("src", couple.bride.photoModern);

  // Save The Date
  document.getElementById("save-date-img")?.setAttribute("src", photos.saveTheDate);
  setText("save-date-caption", couple.saveDateCaption);
  setText("cal-month-label", calendar.monthLabel);
  setText("cal-lunar-label", calendar.lunarMonthLabel);

  // RSVP & Gift
  document.getElementById("rsvp-img")?.setAttribute("src", photos.rsvpInvite);
  setText("rsvp-deadline", rsvp.deadlineText);
  setText("gift-open-btn", giftBox.buttonLabel);
  setText("gift-modal-subtitle", giftBox.modalSubtitle);

  // Finale (tự động ẩn link công cụ nội bộ khi isDemoData = false!)
  document.getElementById("finale-img")?.setAttribute("src", photos.finaleBow);
  setText("finale-thanks", `“${couple.thankYouMessage}”`);
  setText("finale-signature", coupleShort);
  setText("finale-date", ctx.primaryEvent.dateSolar);
  setText("footer-credit", site.footerCredit);

  const demoNote = document.getElementById("finale-demo-note");
  if (demoNote && !WEDDING_CONFIG.isDemoData) {
    demoNote.hidden = true;
  }
}

function renderEventsSection(ctx) {
  const bannerEl = document.getElementById("audience-banner");
  const listEl = document.getElementById("events-list");
  if (!listEl) return;

  const allowViewAll = Boolean(WEDDING_CONFIG.personalization?.allowViewAllEvents);
  let showingAllOverride = false;

  const drawCards = (eventsToShow) => {
    listEl.innerHTML = eventsToShow
      .map((ev, idx) => {
        const parts = getEventDateParts(ev);
        const dayStr = String(parts.day).padStart(2, "0");
        const monthStr = String(parts.month).padStart(2, "0");
        const gcalUrl = buildGoogleCalendarUrl(ev);

        return `
          <article class="event-card event-card--${escapeHtml(ev.kind)} reveal" style="--ei: ${idx}" id="event-card-${escapeHtml(
          ev.id
        )}">
            <div class="event-card__grid">
              <div class="event-card__date-box">
                <div class="event-card__day-group">
                  <span class="event-card__day">${dayStr}</span>
                  <div class="event-card__date-meta">
                    <span class="event-card__month">${escapeHtml(ev.weekday)} · Th.${monthStr}</span>
                    <span class="event-card__lunar">${escapeHtml(ev.dateLunar)}</span>
                  </div>
                </div>
                ${
                  ev.timeDisplay
                    ? `<span class="event-card__time">${escapeHtml(ev.timeDisplay)}</span>`
                    : ""
                }
              </div>

              <div class="event-card__info">
                <div class="event-card__tags">
                  <span class="event-tag">${escapeHtml(ev.kindLabel)}</span>
                </div>
                <h3 class="event-card__title">${escapeHtml(ev.title)}</h3>
                <p class="event-card__venue">${escapeHtml(ev.venueName)}</p>
                <p class="event-card__address">${escapeHtml(ev.address)}</p>
                ${
                  ev.description
                    ? `<p class="event-card__desc">${escapeHtml(ev.description)}</p>`
                    : ""
                }
                <div class="event-card__actions">
                  <a
                    href="${escapeHtml(ev.mapUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="event-action-btn event-action-btn--primary"
                    data-cursor="BẢN ĐỒ"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>Chỉ đường</span>
                  </a>

                  <a
                    href="${escapeHtml(gcalUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="event-action-btn event-action-btn--calendar"
                    data-cursor="LƯU LỊCH"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Lưu lịch</span>
                  </a>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    observePhotoReveals(listEl);
    refreshScrollDriven();
  };

  const refreshView = () => {
    const baseEvents = showingAllOverride ? ctx.allEvents : ctx.invitedEvents;

    if (bannerEl) {
      if (ctx.isFiltered) {
        bannerEl.hidden = false;
        const safeGuest = escapeHtml(ctx.guestName);
        if (allowViewAll) {
          bannerEl.innerHTML = showingAllOverride
            ? `<span>Đang hiển thị <strong>toàn bộ ${ctx.allEvents.length} sự kiện</strong> của hai bên gia đình.</span>
               <button type="button" class="audience-banner__toggle" id="toggle-all-events">Quay lại lịch riêng của ${safeGuest}</button>`
            : `<span>Lịch trình thân mời dành riêng cho <strong>${safeGuest}</strong>.</span>
               <button type="button" class="audience-banner__toggle" id="toggle-all-events">Xem toàn bộ lịch hai nhà</button>`;

          document
            .getElementById("toggle-all-events")
            ?.addEventListener("click", () => {
              showingAllOverride = !showingAllOverride;
              refreshView();
            });
        } else {
          bannerEl.innerHTML = `<span>Lịch trình hỷ sự dành riêng cho <strong>${safeGuest}</strong> — rất hân hạnh được đón tiếp!</span>`;
        }
      } else {
        bannerEl.hidden = true;
      }
    }

    drawCards(baseEvents);

    const calGrid = document.getElementById("calendar-days");
    const calLegend = document.getElementById("calendar-legend");
    const primaryDay = getEventDateParts(ctx.primaryEvent).day;
    renderMonthlyCalendar(
      calGrid,
      baseEvents,
      (eventId) => {
        const target = document.getElementById(`event-card-${eventId}`);
        if (target) {
          scrollToTarget(target, { duration: 1.1 });
          target.classList.add("is-highlighted");
          setTimeout(() => target.classList.remove("is-highlighted"), 2200);
        }
      },
      primaryDay,
      calLegend
    );
    refreshScrollDriven();
  };

  refreshView();
}

function bootstrap() {
  const ctx = getGuestContext();
  hydrateStaticCopy(ctx);
  initTextAnimations();
  const musicCtrl = createMusicController(document.getElementById("music-toggle"));

  renderEventsSection(ctx);
  initRollButtons();

  initPremiere({
    guestContext: ctx,
    onStartMusic: () => musicCtrl.start(),
    onRevealHero: () => initScrollReveals(),
  });

  initCountdown(ctx.countdownIso, ctx.countdownLabel);
  initGallery();
  initRsvpAndGift(ctx);
  initChromeAndParallax();
  initRingCeremony(ctx.primaryEvent);
  initFinaleCurtain();
  initScrollDrivenAnimations();
  initSmoothScroll();
  initEditorialCursor();
}

document.addEventListener("DOMContentLoaded", bootstrap);
