import { WEDDING_CONFIG } from "./config/wedding.js";
import { copyToClipboard, escapeHtml, showToast } from "./modules/effects.js";

function formatVietnameseList(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} và ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} và ${items[items.length - 1]}`;
}

function initGenerator() {
  const baseUrlInput = document.getElementById("gen-base-url");
  const guestsTextarea = document.getElementById("gen-guests");
  const leadInput = document.getElementById("gen-lead");
  const presetGrid = document.getElementById("gen-presets");
  const eventChecksEl = document.getElementById("gen-event-checks");
  const hideGiftCheckbox = document.getElementById("gen-hide-gift");
  const resultListEl = document.getElementById("gen-results");
  const countBadge = document.getElementById("gen-count-badge");
  const copyAllBtn = document.getElementById("gen-copy-all");

  const detectedBase = new URL("index.html", window.location.href).href.replace(
    /index\.html$/,
    ""
  );
  if (baseUrlInput) baseUrlInput.value = detectedBase;

  let activePresetKey = "nha-trai";
  let selectedEventIds = new Set(WEDDING_CONFIG.presets["nha-trai"].eventIds);

  const presetEntries = Object.entries(WEDDING_CONFIG.presets);
  presetGrid.innerHTML = presetEntries
    .map(
      ([key, p]) => `
      <button type="button" class="preset-btn ${
        key === activePresetKey ? "is-active" : ""
      }" data-preset="${escapeHtml(key)}">
        ${escapeHtml(p.label)}
      </button>
    `
    )
    .join("");

  eventChecksEl.innerHTML = WEDDING_CONFIG.events
    .map(
      (ev) => `
      <label class="event-check-item">
        <input type="checkbox" value="${escapeHtml(ev.id)}" ${
        selectedEventIds.has(ev.id) ? "checked" : ""
      } />
        <span>
          <strong>${escapeHtml(ev.shortTitle)}</strong>
          <span style="color: var(--ink-500); font-size: 0.78rem;"> — ${escapeHtml(
            ev.timeDisplay
          )}, ${escapeHtml(ev.dateSolar)}</span>
        </span>
      </label>
    `
    )
    .join("");

  const syncCheckboxesFromSet = () => {
    eventChecksEl.querySelectorAll("input[type='checkbox']").forEach((cb) => {
      cb.checked = selectedEventIds.has(cb.value);
    });
  };

  const detectMatchingPreset = () => {
    const sorted = [...selectedEventIds].sort().join(",");
    for (const [key, p] of presetEntries) {
      if ([...p.eventIds].sort().join(",") === sorted) {
        return key;
      }
    }
    return null;
  };

  const buildUrlForGuest = (guestName) => {
    const rawBase = (baseUrlInput?.value || detectedBase).trim();
    const base =
      rawBase.endsWith("/") || rawBase.endsWith(".html")
        ? rawBase
        : `${rawBase}/`;
    const params = new URLSearchParams();

    if (guestName) params.set("to", guestName);

    const matchedPreset = detectMatchingPreset();
    if (matchedPreset && matchedPreset !== "all") {
      params.set("preset", matchedPreset);
    } else if (!matchedPreset && selectedEventIds.size > 0) {
      const ordered = WEDDING_CONFIG.events
        .map((e) => e.id)
        .filter((id) => selectedEventIds.has(id));
      params.set("events", ordered.join(","));
    }

    const customLead = (leadInput?.value || "").trim();
    if (customLead) params.set("lead", customLead);
    if (hideGiftCheckbox?.checked) params.set("gift", "0");

    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const getSelectedTone = () =>
    document.querySelector('input[name="zaloTone"]:checked')?.value || "casual";

  const buildZaloMessage = (guestName, url) => {
    const couple = `${WEDDING_CONFIG.couple.groom.shortName} & ${WEDDING_CONFIG.couple.bride.shortName}`;
    const invitedTitles = WEDDING_CONFIG.events
      .filter((e) => selectedEventIds.has(e.id))
      .map((e) => `${e.shortTitle} (${e.timeDisplay} ngày ${e.dateSolar})`);

    const eventPhrase =
      invitedTitles.length > 0
        ? `trong dịp ${formatVietnameseList(invitedTitles)}`
        : "trong ngày trọng đại của tụi mình";

    const customLead = (leadInput?.value || "").trim();
    const tone = getSelectedTone();

    if (tone === "formal") {
      const leadPrefix = customLead || "Trân trọng kính mời";
      return `${leadPrefix} ${guestName} đến chung vui cùng gia đình và ${couple} ${eventPhrase}.\nKính mời ${guestName} xem thiệp cưới online và xác nhận tham dự tại đường dẫn sau:\n${url}`;
    }

    const leadPrefix = customLead || "Thân mời";
    return `${leadPrefix} ${guestName} đến chung vui cùng ${couple} ${eventPhrase}.\nMời ${guestName} xem thiệp cưới online và xác nhận tham dự tại đây nhé:\n${url}`;
  };

  const renderResults = () => {
    const lines = (guestsTextarea?.value || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const guests = lines.length > 0 ? lines : ["Anh Minh & Gia đình"];
    if (countBadge) countBadge.textContent = `${guests.length} thiệp mời`;

    resultListEl.innerHTML = guests
      .map((guest, idx) => {
        const url = buildUrlForGuest(guest);
        const safeUrl = escapeHtml(url);
        return `
          <div class="result-card" data-idx="${idx}">
            <div class="result-card__top">
              <span class="result-card__guest">${escapeHtml(guest)}</span>
              <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="mini-btn">
                Xem Thử Thiệp ↗
              </a>
            </div>
            <code class="result-card__url">${safeUrl}</code>
            <div class="result-card__actions">
              <button type="button" class="mini-btn mini-btn--primary" data-copy-zalo="${idx}">
                Copy Lời Mời + Link Zalo
              </button>
              <button type="button" class="mini-btn" data-copy-url="${idx}">
                Chỉ Copy Link
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    resultListEl.querySelectorAll("[data-copy-url]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const guest = guests[Number(btn.dataset.copyUrl)];
        await copyToClipboard(buildUrlForGuest(guest));
        showToast(`Đã copy link mời cho ${guest}`);
      });
    });

    resultListEl.querySelectorAll("[data-copy-zalo]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const guest = guests[Number(btn.dataset.copyZalo)];
        const msg = buildZaloMessage(guest, buildUrlForGuest(guest));
        await copyToClipboard(msg);
        showToast(`Đã copy lời mời Zalo cho ${guest}`);
      });
    });

    copyAllBtn.onclick = async () => {
      const text = guests.map((g) => `${g}: ${buildUrlForGuest(g)}`).join("\n");
      await copyToClipboard(text);
      showToast(`Đã copy toàn bộ ${guests.length} đường link!`);
    };
  };

  presetGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".preset-btn");
    if (!btn) return;
    activePresetKey = btn.dataset.preset;
    selectedEventIds = new Set(WEDDING_CONFIG.presets[activePresetKey].eventIds);
    presetGrid.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === activePresetKey);
    });
    syncCheckboxesFromSet();
    renderResults();
  });

  eventChecksEl.addEventListener("change", () => {
    selectedEventIds = new Set(
      Array.from(eventChecksEl.querySelectorAll("input:checked")).map(
        (i) => i.value
      )
    );
    const matched = detectMatchingPreset();
    presetGrid.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === matched);
    });
    renderResults();
  });

  document.querySelectorAll('input[name="zaloTone"]').forEach((r) => {
    r.addEventListener("change", renderResults);
  });

  baseUrlInput?.addEventListener("input", renderResults);
  guestsTextarea?.addEventListener("input", renderResults);
  leadInput?.addEventListener("input", renderResults);
  hideGiftCheckbox?.addEventListener("change", renderResults);

  renderResults();
}

document.addEventListener("DOMContentLoaded", initGenerator);
