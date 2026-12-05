import { WEDDING_CONFIG } from "../config/wedding.js?v=p5";
import { getEventDateParts } from "./calendar.js?v=p5";
import {
  copyToClipboard,
  escapeHtml,
  launchLacquerSealEffect,
  showToast,
  stripVietnameseAccents,
} from "./effects.js?v=p5";
import { downloadWeddingPassPng, renderWeddingPass } from "./ticket-pass.js?v=p5";

/**
 * RSVP kín (chống gửi trùng bằng submissionKey + nhớ phản hồi đã gửi)
 * + Popup Hộp Hỷ Mừng Cưới (VietQR kèm nội dung CK, Copy STK tương thích Zalo, Lưu ảnh QR).
 */
export function initRsvpAndGift(guestContext) {
  initRsvpForm(guestContext);
  initGiftModal(guestContext);
}

function getStorageKey(guestContext) {
  const guestPart = guestContext.hasCustomGuest
    ? stripVietnameseAccents(guestContext.guestName).toLowerCase()
    : "generic";
  return `wedding_rsvp_state_${guestContext.presetKey}_${guestPart}`;
}

function getOrCreateSubmissionKey(storageKey) {
  const existing = localStorage.getItem(`${storageKey}_id`);
  if (existing) return existing;
  const generated = `rsvp_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  localStorage.setItem(`${storageKey}_id`, generated);
  return generated;
}

function initRsvpForm(guestContext) {
  const form = document.getElementById("rsvp-form");
  const successBox = document.getElementById("rsvp-success");
  const summaryEl = document.getElementById("rsvp-success-desc");
  const attendingFields = document.getElementById("rsvp-attending-fields");
  const singleEventEl = document.getElementById("rsvp-single-event");
  const eventsWrap = document.getElementById("rsvp-events-wrap");
  const eventsListEl = document.getElementById("rsvp-events-list");
  const nameInput = document.getElementById("rsvp-name");
  const countValEl = document.getElementById("rsvp-count-val");
  const countInput = document.getElementById("rsvp-count");
  const minusBtn = document.getElementById("rsvp-minus");
  const plusBtn = document.getElementById("rsvp-plus");
  const resetBtn = document.getElementById("rsvp-edit-btn");
  const submitBtn = document.getElementById("rsvp-submit-btn");
  const passWrap = document.getElementById("wedding-pass-wrap");
  const downloadPassBtn = document.getElementById("rsvp-download-pass-btn");

  if (!form || !eventsListEl) return;

  let lastRenderedState = null;
  const storageKey = getStorageKey(guestContext);

  if (guestContext.hasCustomGuest && nameInput) {
    nameInput.value = guestContext.guestName;
  }

  eventsListEl.innerHTML = guestContext.invitedEvents
    .map((ev) => {
      const parts = getEventDateParts(ev);
      const dayStr = String(parts.day).padStart(2, "0");
      const monthStr = String(parts.month).padStart(2, "0");
      const metaText = ev.timeDisplay
        ? `${ev.timeDisplay} · ${dayStr}/${monthStr}`
        : `${dayStr}/${monthStr}`;
      return `
      <label class="rsvp-event-check">
        <input type="checkbox" name="events" value="${escapeHtml(ev.id)}" checked />
        <span class="rsvp-event-check__body">
          <span class="rsvp-event-check__title">${escapeHtml(ev.shortTitle)}</span>
          <span class="rsvp-event-check__meta">${escapeHtml(metaText)}</span>
        </span>
      </label>
    `;
    })
    .join("");

  if (guestContext.invitedEvents.length === 1) {
    const onlyEv = guestContext.invitedEvents[0];
    if (eventsWrap) eventsWrap.hidden = true;
    if (singleEventEl) {
      singleEventEl.hidden = false;
      const singleMeta = onlyEv.timeDisplay
        ? `${onlyEv.timeDisplay} · ${onlyEv.dateSolar}`
        : onlyEv.dateSolar;
      singleEventEl.innerHTML = `Buổi tham dự: <strong>${escapeHtml(
        onlyEv.shortTitle
      )}</strong> (${escapeHtml(singleMeta)})`;
    }
  } else {
    if (eventsWrap) eventsWrap.hidden = false;
    if (singleEventEl) singleEventEl.hidden = true;
  }

  const toggleAttendingFields = () => {
    const attending =
      form.querySelector('input[name="attendance"]:checked')?.value === "yes";
    if (attendingFields) attendingFields.hidden = !attending;
  };

  form.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener("change", toggleAttendingFields);
  });

  let guestCount = 1;
  const setCount = (n) => {
    guestCount = Math.max(1, Math.min(10, n));
    if (countValEl) countValEl.textContent = String(guestCount);
    if (countInput) countInput.value = String(guestCount);
  };
  minusBtn?.addEventListener("click", () => setCount(guestCount - 1));
  plusBtn?.addEventListener("click", () => setCount(guestCount + 1));

  const renderSuccessSummary = (state) => {
    lastRenderedState = state;
    const targetPassWrap = passWrap || document.getElementById("wedding-pass-wrap");
    const targetDownloadBtn =
      downloadPassBtn || document.getElementById("rsvp-download-pass-btn");

    if (summaryEl) {
      if (state.attendance === "yes") {
        summaryEl.innerHTML = `Cảm ơn <strong>${escapeHtml(
          state.guestName
        )}</strong> đã xác nhận tham dự. Lưu Thiệp Xác Nhận bên dưới và hẹn gặp bạn trong ngày vui nhé!`;
      } else {
        summaryEl.innerHTML = `Cảm ơn <strong>${escapeHtml(
          state.guestName
        )}</strong> đã phản hồi. Rất tiếc khi chưa thể đón tiếp bạn lần này — hẹn sớm có dịp gặp gỡ nhé!`;
      }
    }

    renderWeddingPass(targetPassWrap, state, guestContext.invitedEvents);
    if (targetDownloadBtn) {
      if (state.attendance === "yes") {
        targetDownloadBtn.hidden = false;
        targetDownloadBtn.removeAttribute("hidden");
      } else {
        targetDownloadBtn.hidden = true;
      }
    }
    form.hidden = true;
    if (successBox) {
      successBox.hidden = false;
      successBox.removeAttribute("hidden");
    }
  };

  downloadPassBtn?.addEventListener("click", () => {
    if (lastRenderedState) {
      downloadWeddingPassPng(lastRenderedState, guestContext.invitedEvents);
    }
  });

  // Khôi phục trạng thái nếu khách đã xác nhận trước đó (tránh gửi lặp vô tình)
  try {
    const savedState = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (savedState && savedState.guestName) {
      if (nameInput) nameInput.value = savedState.guestName;
      setCount(Number(savedState.guestCount) || 1);

      const radio = form.querySelector(
        `input[name="attendance"][value="${savedState.attendance}"]`
      );
      if (radio) radio.checked = true;

      if (
        Array.isArray(savedState.selectedEventIds) &&
        guestContext.invitedEvents.length > 1
      ) {
        const setIds = new Set(savedState.selectedEventIds);
        form.querySelectorAll('input[name="events"]').forEach((cb) => {
          cb.checked = setIds.has(cb.value);
        });
      }
      toggleAttendingFields();
      renderSuccessSummary(savedState);
    } else {
      toggleAttendingFields();
    }
  } catch {
    toggleAttendingFields();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = (nameInput?.value || "").trim();
    if (!name) {
      showToast("Vui lòng nhập tên của bạn nhé!");
      nameInput?.focus();
      return;
    }

    const attendance =
      form.querySelector('input[name="attendance"]:checked')?.value || "yes";
    const selectedEventIds = Array.from(
      form.querySelectorAll('input[name="events"]:checked')
    ).map((el) => el.value);

    if (attendance === "yes" && selectedEventIds.length === 0) {
      showToast("Vui lòng chọn ít nhất một buổi bạn sẽ tham dự nhé!");
      return;
    }

    const selectedEventNames = guestContext.invitedEvents
      .filter((ev) => selectedEventIds.includes(ev.id))
      .map((ev) =>
        ev.requiresUrlTime && ev.timeDisplay
          ? `${ev.shortTitle} (${ev.timeDisplay})`
          : ev.shortTitle
      );

    const submissionKey = getOrCreateSubmissionKey(storageKey);

    const payload = {
      submissionKey,
      timestamp: new Date().toISOString(),
      guestName: name,
      invitedAs: guestContext.hasCustomGuest
        ? guestContext.guestName
        : "(Mở link chung)",
      preset: guestContext.presetKey,
      banquetTime: guestContext.banquetTime || "",
      attending: attendance === "yes" ? "Có tham dự" : "Không thể tham dự",
      guestCount: attendance === "yes" ? guestCount : 0,
      events: attendance === "yes" ? selectedEventNames.join(", ") : "",
      eventIds: attendance === "yes" ? selectedEventIds.join(",") : "",
      note: "",
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Đang gửi xác nhận...";
    }

    try {
      const endpoint = (WEDDING_CONFIG.rsvp.googleScriptUrl || "").trim();
      if (endpoint) {
        await fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
      } else {
        const savedList = JSON.parse(
          localStorage.getItem("wedding_rsvp_demo") || "[]"
        );
        const existingIdx = savedList.findIndex(
          (item) => item.submissionKey === submissionKey
        );
        if (existingIdx >= 0) {
          savedList[existingIdx] = payload;
        } else {
          savedList.push(payload);
        }
        localStorage.setItem("wedding_rsvp_demo", JSON.stringify(savedList));
        await new Promise((r) => setTimeout(r, 380));
      }

      const localState = {
        guestName: name,
        attendance,
        guestCount,
        selectedEventIds,
        selectedEventNames,
        banquetTime: guestContext.banquetTime || "",
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(localState));
      } catch {
        // Bỏ qua nếu trình duyệt chặn storage ở chế độ ẩn danh
      }

      renderSuccessSummary(localState);
      if (attendance === "yes") {
        launchLacquerSealEffect();
      }
      showToast("Đã ghi nhận xác nhận tham dự của bạn!");
    } catch {
      showToast("Có chút gián đoạn kết nối, bạn vui lòng thử gửi lại nhé!");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Gửi Xác Nhận Tham Dự";
      }
    }
  });

  resetBtn?.addEventListener("click", () => {
    form.hidden = false;
    if (successBox) successBox.hidden = true;
    nameInput?.focus();
  });
}

function initGiftModal(guestContext) {
  const triggerCard = document.getElementById("gift-trigger-card");
  const openBtn = document.getElementById("gift-open-btn");
  const backdrop = document.getElementById("gift-modal-backdrop");
  const closeBtn = document.getElementById("gift-modal-close");
  const tabBtns = document.querySelectorAll(".gift-tab");
  const qrFrame = document.getElementById("gift-qr-frame");
  const bankEl = document.getElementById("gift-bank-name");
  const numEl = document.getElementById("gift-account-num");
  const ownerEl = document.getElementById("gift-account-owner");
  const copyBtn = document.getElementById("gift-copy-btn");
  const saveQrBtn = document.getElementById("gift-save-qr-btn");

  if (!guestContext.showGiftBox) {
    if (triggerCard) triggerCard.style.display = "none";
    return;
  }

  let activeSide = guestContext.defaultGiftSide || "groom";
  let currentQrUrl = "";

  const getTransferNote = () => {
    const base =
      WEDDING_CONFIG.giftBox.transferNotePrefix || "Mung cuoi tram nam hanh phuc";
    if (guestContext.hasCustomGuest) {
      const cleanGuest = stripVietnameseAccents(guestContext.guestName);
      return cleanGuest ? `${cleanGuest} ${base}`.slice(0, 50) : base;
    }
    return base;
  };

  const renderBankSide = (side) => {
    activeSide = side;
    const info = WEDDING_CONFIG.giftBox[side];
    if (!info) return;

    tabBtns.forEach((b) => {
      const isAct = b.dataset.giftSide === side;
      b.classList.toggle("is-active", isAct);
      b.setAttribute("aria-selected", isAct ? "true" : "false");
    });

    const hasCustomBranch =
      info.branch && !info.branch.toLowerCase().includes("cập nhật");
    if (bankEl) {
      bankEl.textContent = hasCustomBranch
        ? `${info.bankName} · ${info.branch}`
        : info.bankName;
    }
    if (numEl) numEl.textContent = info.accountNumber;
    if (ownerEl) ownerEl.textContent = info.accountName;

    currentQrUrl = "";
    if (qrFrame) {
      if (info.customQrImage) {
        currentQrUrl = info.customQrImage;
        qrFrame.innerHTML = `<img src="${escapeHtml(info.customQrImage)}" alt="QR ${escapeHtml(
          info.role
        )}" />`;
      } else if (!WEDDING_CONFIG.isDemoData && info.bankCode && info.accountNumber) {
        const addInfo = getTransferNote();
        currentQrUrl = `https://img.vietqr.io/image/${encodeURIComponent(
          info.bankCode
        )}-${encodeURIComponent(info.accountNumber)}-compact2.png?accountName=${encodeURIComponent(
          info.accountName
        )}&addInfo=${encodeURIComponent(addInfo)}`;
        qrFrame.innerHTML = `<img src="${escapeHtml(currentQrUrl)}" alt="VietQR ${escapeHtml(
          info.role
        )}" />`;
      } else {
        qrFrame.innerHTML = `
          <div class="qr-placeholder">
            <svg width="76" height="76" viewBox="0 0 80 80" fill="none" aria-hidden="true">
              <rect x="4" y="4" width="24" height="24" rx="5" stroke="#a81f32" stroke-width="3"/>
              <rect x="11" y="11" width="10" height="10" rx="2" fill="#a81f32"/>
              <rect x="52" y="4" width="24" height="24" rx="5" stroke="#a81f32" stroke-width="3"/>
              <rect x="59" y="11" width="10" height="10" rx="2" fill="#a81f32"/>
              <rect x="4" y="52" width="24" height="24" rx="5" stroke="#a81f32" stroke-width="3"/>
              <rect x="11" y="59" width="10" height="10" rx="2" fill="#a81f32"/>
              <rect x="35" y="35" width="10" height="10" rx="2" fill="#c2955e"/>
              <rect x="52" y="52" width="10" height="10" rx="2" fill="#a81f32"/>
              <rect x="66" y="66" width="10" height="10" rx="2" fill="#a81f32"/>
              <rect x="36" y="12" width="8" height="8" rx="2" fill="#c2955e"/>
              <rect x="12" y="36" width="8" height="8" rx="2" fill="#c2955e"/>
              <rect x="52" y="36" width="8" height="8" rx="2" fill="#a81f32"/>
              <rect x="36" y="58" width="8" height="8" rx="2" fill="#a81f32"/>
            </svg>
            <span><strong>Mã VietQR tự động</strong><br/>Sẽ hiện khi điền STK thật</span>
          </div>
        `;
      }
    }
  };

  const openModal = () => {
    renderBankSide(activeSide);
    backdrop?.classList.add("is-open");
    backdrop?.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeBtn?.focus();
  };

  const closeModal = () => {
    backdrop?.classList.remove("is-open");
    backdrop?.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    openBtn?.focus();
  };

  openBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  backdrop?.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdrop?.classList.contains("is-open")) {
      closeModal();
    }
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => renderBankSide(btn.dataset.giftSide));
  });

  copyBtn?.addEventListener("click", async () => {
    const info = WEDDING_CONFIG.giftBox[activeSide];
    if (!info) return;
    const copied = await copyToClipboard(info.accountNumber);
    showToast(
      copied
        ? `Đã sao chép STK ${info.bankName}: ${info.accountNumber}`
        : `Số tài khoản ${info.bankName}: ${info.accountNumber}`
    );
  });

  // Hỗ trợ lưu ảnh QR về điện thoại để khách mở app ngân hàng quét từ thư viện ảnh
  saveQrBtn?.addEventListener("click", async () => {
    const info = WEDDING_CONFIG.giftBox[activeSide];
    if (!currentQrUrl) {
      showToast("Mã VietQR thật sẽ tự động tải được sau khi bạn điền STK trong wedding.js!");
      return;
    }

    try {
      const res = await fetch(currentQrUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `vietqr-${activeSide}-${info?.bankCode || "bank"}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      showToast("Đã tải ảnh mã QR về máy!");
    } catch {
      // Fallback an toàn cho Zalo/iOS WebView: mở trực tiếp ảnh QR để khách bấm giữ lưu ảnh
      window.open(currentQrUrl, "_blank", "noopener,noreferrer");
      showToast("Đã mở ảnh QR — bạn chạm giữ ảnh để lưu về máy nhé!");
    }
  });
}
