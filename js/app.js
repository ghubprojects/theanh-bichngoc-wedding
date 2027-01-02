(() => {
  const find = (id) => document.getElementById(id);
  const cfg = window.WEDDING_CONFIG || {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const setText = (id, value) => {
    const el = find(id);
    if (el && typeof value === "string") el.textContent = value;
  };

  const setMultiline = (id, value) => {
    const el = find(id);
    if (!el || typeof value !== "string") return;
    el.replaceChildren();
    const lines = value.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (idx > 0) el.append(document.createElement("br"));
      el.append(document.createTextNode(line));
    });
  };

  const parseDateInfo = (isoDate) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
    if (!m) return null;
    const [, year, month, day] = m;
    const d = new Date(`${year}-${month}-${day}T12:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    const rawWeek = d.toLocaleDateString("vi-VN", { weekday: "long" });
    const weekday = rawWeek.charAt(0).toUpperCase() + rawWeek.slice(1).toLowerCase();
    return {
      iso: `${year}-${month}-${day}`,
      year,
      month,
      day,
      monthNum: Number(month),
      dayNum: Number(day),
      weekday,
      dotDate: `${day}.${month}.${year}`
    };
  };

  const renderCalendar = (isoDate) => {
    const info = parseDateInfo(isoDate);
    const section = find("vhc-wedding-calendar");
    const title = find("vhc-wedding-calendar-title");
    const tbody = find("vhc-wedding-calendar-body");
    if (!info || !section || !title || !tbody) return;

    section.dataset.vhcWeddingCalendar = info.iso;
    title.textContent = `Tháng ${info.monthNum} – ${info.year}`;

    const firstWeekdaySun0 = new Date(Number(info.year), info.monthNum - 1, 1).getDay();
    const startOffset = (firstWeekdaySun0 + 6) % 7; // Thứ hai = 0 ... Chủ nhật = 6
    const daysInMonth = new Date(Number(info.year), info.monthNum, 0).getDate();

    const rows = [];
    let currentDay = 1 - startOffset;
    while (currentDay <= daysInMonth) {
      const tr = document.createElement("tr");
      for (let col = 0; col < 7; col++, currentDay++) {
        const td = document.createElement("td");
        if (currentDay >= 1 && currentDay <= daysInMonth) {
          if (currentDay === info.dayNum) {
            const timeEl = document.createElement("time");
            timeEl.dateTime = info.iso;
            timeEl.setAttribute("aria-current", "date");
            timeEl.setAttribute("aria-label", `Ngày cưới ${info.dayNum}/${info.monthNum}/${info.year}`);
            timeEl.textContent = String(info.dayNum);
            td.append(timeEl);
          } else {
            td.textContent = String(currentDay);
          }
        }
        tr.append(td);
      }
      rows.push(tr);
    }
    tbody.replaceChildren(...rows);
  };

  const applyConfig = () => {
    if (cfg.meta?.title) document.title = cfg.meta.title;
    if (cfg.meta?.description) {
      const desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute("content", cfg.meta.description);
    }

    if (cfg.music?.src) {
      const audio = find("background-music");
      if (audio) audio.src = cfg.music.src;
    }

    // Mở thiệp & Bìa thiệp
    setText("tieu-de-thiep", cfg.opening?.title);
    setText("kinh-moi", cfg.opening?.inviteLabel);
    setText("nguoi-nhan", cfg.opening?.defaultGuest);
    const openBtnSpan = find("mo-thiep")?.querySelector("span");
    if (openBtnSpan && cfg.opening?.openButtonText) openBtnSpan.textContent = cfg.opening.openButtonText;

    setText("ten-le", cfg.cover?.ceremonyTitle);
    setMultiline("cau-tho-bia", cfg.cover?.poem);
    if (cfg.cover?.coupleImage) {
      const coupleImg = find("anh-doi");
      if (coupleImg) {
        coupleImg.src = cfg.cover.coupleImage;
        if (cfg.cover.coupleImageAlt) coupleImg.alt = cfg.cover.coupleImageAlt;
      }
    }

    // Cô dâu & chú rể + Gia đình
    const groom = cfg.couple?.groom || {};
    const bride = cfg.couple?.bride || {};
    setText("chu-re", groom.shortName);
    setText("co-dau", bride.shortName);
    setText("ten-day-du-re", groom.fullName);
    setText("ten-day-du-dau", bride.fullName);
    setText("vai-chu-re", groom.role);
    setText("vai-co-dau", bride.role);

    if (groom.shortName && bride.shortName) {
      setText("ten-doi", `${groom.shortName} & ${bride.shortName}`);
    }

    setText("tieu-de-gia-dinh", cfg.invitation?.familySectionTitle);
    setText("ben-nha-trai", groom.familyHeading);
    setText("bo-re", groom.father);
    setText("me-re", groom.mother);
    setText("nha-trai", groom.address);

    setText("ben-nha-gai", bride.familyHeading);
    setText("bo-dau", bride.father);
    setText("me-dau", bride.mother);
    setText("nha-gai", bride.address);

    setText("bao-tin", cfg.invitation?.announceText);
    setText("kinh-moi-tiec", cfg.invitation?.greetingTitle);
    setText("khach-moi", cfg.opening?.defaultGuest);
    setMultiline("loi-moi-tiec", cfg.invitation?.greetingBody);

    // Ảnh lật 3D
    const fillPortraitCard = (selector, photos, idPrefix) => {
      const card = document.querySelector(selector);
      if (!card || !Array.isArray(photos) || !photos.length) return;
      const imgs = photos.filter((p) => p && p.src).map((p, idx) => {
        const img = document.createElement("img");
        img.id = idx === 0 ? idPrefix : `${idPrefix}-${idx + 1}`;
        if (idx === 0) img.className = "truoc";
        img.src = p.src;
        img.alt = p.alt || "";
        img.loading = "lazy";
        return img;
      });
      if (imgs.length) card.replaceChildren(...imgs);
    };
    fillPortraitCard(".card.groom", groom.photos, "anh-chu-re");
    fillPortraitCard(".card.bride", bride.photos, "anh-co-dau");

    // Lễ thành hôn & Tiệc mừng & Lịch
    const ceremony = cfg.ceremony || {};
    const reception = cfg.reception || {};
    setText("tieu-de-le", ceremony.title);
    setText("vao-luc", ceremony.timeLabel);
    setText("gio-le", ceremony.time);
    setText("noi-le", ceremony.place);

    const cerDate = parseDateInfo(ceremony.date);
    if (cerDate) {
      setText("ngay-mo-dau", cerDate.dotDate);
      setText("thu-cuoi", cerDate.weekday);
      setText("ngay-cuoi", cerDate.dotDate);
      setText("thu-le", cerDate.weekday);
      setText("ngay-lam-le", cerDate.day);
      setText("thang-le", `Tháng ${cerDate.monthNum}`);
      setText("nam-le", `Năm ${cerDate.year}`);
      renderCalendar(cerDate.iso);
    }
    const amLichLe = find("am-lich-le");
    if (amLichLe) {
      amLichLe.textContent = ceremony.lunarDate || "";
      amLichLe.hidden = !ceremony.lunarDate;
    }

    setText("tieu-de-tiec", reception.title);
    setText("gio-tiec", reception.time);
    setText("noi-tiec", reception.place);
    const recDate = parseDateInfo(reception.date || ceremony.date);
    if (recDate) {
      setText("thu-tiec", recDate.weekday);
      setText("ngay-dai-tiec", recDate.dotDate);
    }
    const amLichTiec = find("am-lich-tiec");
    if (amLichTiec) {
      amLichTiec.textContent = reception.lunarDate || "";
      amLichTiec.hidden = !reception.lunarDate;
    }

    // Địa điểm & Bản đồ
    const venue = cfg.venue || {};
    setText("tieu-de-dia-diem", venue.sectionTitle);
    setText("ten-dia-diem", venue.name || "");
    setText("dia-chi", venue.address || "");
    const dirLink = find("nut-chi-duong");
    if (dirLink) {
      if (venue.directionsText) dirLink.textContent = venue.directionsText;
      const dest = [venue.name, venue.address].filter(Boolean).join(", ");
      dirLink.href =
        venue.directionsUrl ||
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
    }
    const mapBox = find("vhc-map-placeholder");
    const mapIframe = find("ban-do-iframe");
    if (mapBox) {
      mapBox.dataset.vhcMapVenue = venue.name || "";
      mapBox.dataset.vhcMapAddress = venue.address || "";
      if (mapIframe) {
        if (venue.mapEmbedUrl) mapIframe.src = venue.mapEmbedUrl;
        else mapIframe.remove();
      }
      mapBox.parentElement.hidden = !mapBox.querySelector("iframe");
    }

    // Album ảnh cưới
    setText("tieu-de-album", cfg.album?.title);
    const photosWrap = document.querySelector("#album .photos");
    if (photosWrap && Array.isArray(cfg.album?.photos) && cfg.album.photos.length) {
      const albumImgs = cfg.album.photos.filter((p) => p && p.src).map((p, idx) => {
        const img = document.createElement("img");
        img.id = `anh-${idx + 1}`;
        img.src = p.src;
        img.alt = p.alt || `Ảnh cưới ${idx + 1}`;
        img.loading = "lazy";
        img.setAttribute("role", "button");
        img.tabIndex = 0;
        return img;
      });
      if (albumImgs.length) photosWrap.replaceChildren(...albumImgs);
    }

    // Hồi âm
    const rsvpSection = find("hoi-am");
    if (rsvpSection) {
      rsvpSection.hidden = cfg.rsvp?.enabled === false;
      setText("tieu-de-hoi-am", cfg.rsvp?.title);
      setText("loi-hoi-am", cfg.rsvp?.subtitle);
    }

    // Mừng cưới
    const giftCfg = cfg.gift || {};
    const openerSpan = find("mo-hop-mung")?.querySelector("span");
    if (openerSpan && giftCfg.buttonText) openerSpan.textContent = giftCfg.buttonText;
    setText("ten-hop-mung", giftCfg.dialogTitle);

    const applyGiftSide = (sideKey, data, fallbackName) => {
      if (!data) return;
      const tab = find(`chon-${sideKey}`);
      if (tab && data.tabLabel) tab.textContent = data.tabLabel;
      setText(`chu-tk-${sideKey}`, data.holder || fallbackName);
      setText(`ngan-hang-${sideKey}`, data.bank || "");
      setText(`stk-${sideKey}`, data.accountNumber || "");
      const qrEl = find(`qr-${sideKey}`);
      if (qrEl) {
        if (giftCfg.isDemo === false) {
          delete qrEl.dataset.example;
        }
        if (data.qrImage) {
          qrEl.src = data.qrImage;
        } else if (giftCfg.isDemo === false) {
          qrEl.removeAttribute("src");
        }
      }
    };
    applyGiftSide("re", giftCfg.groom, groom.fullName);
    applyGiftSide("dau", giftCfg.bride, bride.fullName);
    setText("qr-minh-hoa", giftCfg.demoNote);

    // Lời kết & Footer
    setText("tieu-de-cam-on", cfg.closing?.title);
    setText("loi-cam-on", cfg.closing?.message);

    const footerEl = find("vhc-invite-footer");
    if (footerEl) {
      footerEl.hidden = cfg.footer?.enabled === false;
      if (cfg.footer?.brandText) {
        const brand = footerEl.querySelector("[data-vhc-footer-brand]");
        if (brand) brand.textContent = cfg.footer.brandText;
      }
      if (cfg.footer?.logo) {
        const logo = footerEl.querySelector("[data-vhc-footer-logo]");
        if (logo) logo.src = cfg.footer.logo;
      }
      const socials = cfg.footer?.socials || {};
      for (const key of ["tiktok", "zalo", "messenger"]) {
        const a = footerEl.querySelector(`a[data-vhc-footer-link="${key}"]`);
        if (!a) continue;
        if (socials[key]) a.href = socials[key];
        else a.removeAttribute("href");
      }
    }
  };

  applyConfig();

  // Cá nhân hóa tên khách mời qua ?guest=...
  const guest = new URLSearchParams(location.search).get("guest")?.trim().slice(0, 90);
  if (guest) {
    find("khach-moi").textContent = guest;
    find("nguoi-nhan").textContent = guest;
    const guestInput = find("ten-khach");
    if (guestInput) guestInput.value = guest;
  }

  // Ảnh đã tách nền đứng trước mái đình. Ảnh chụp thường thành tấm hình in dán trên tranh.
  function fitPortrait(portrait) {
    let cutout = false;
    try {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 12;
      const pen = probe.getContext("2d", { willReadFrequently: true });
      pen.drawImage(portrait, 0, 0, 12, 12);
      const pixels = pen.getImageData(0, 0, 12, 12).data;
      cutout = [0, 11].every((x) => pixels[x * 4 + 3] < 40);
    } catch {
      cutout = /\/doi-tre\.webp(?:[?#]|$)/.test(portrait.src);
    }
    portrait.closest(".pair")?.classList.toggle("framed", !cutout);
  }
  const coupleImg = find("anh-doi");
  if (coupleImg) {
    coupleImg.addEventListener("load", () => fitPortrait(coupleImg));
    if (coupleImg.complete && coupleImg.naturalWidth) fitPortrait(coupleImg);
  }

  const opening = find("mo-dau");
  const cover = find("bia");
  const invitation = cover.parentElement;

  // Tên dài tự thu nhỏ để luôn nằm gọn trong một dòng.
  for (const id of ["chu-re", "co-dau", "ten-day-du-re", "ten-day-du-dau"]) {
    const el = find(id);
    if (el) el.style.setProperty("--chu-dai", el.textContent.trim().length);
  }

  // Chia hai tên trên màn mở thiệp thành hai dòng quanh dấu &
  const inscription = find("ten-doi");
  if (inscription) {
    const lines = inscription.textContent.trim().split(/\s*&\s*/);
    if (lines.length === 2 && lines.every(Boolean)) {
      const [first, last] = lines.map((name) => {
        const line = document.createElement("span");
        line.textContent = name;
        line.style.setProperty("--chu-dai", name.length);
        return line;
      });
      const join = document.createElement("i");
      join.textContent = " & ";
      inscription.replaceChildren(first, join, last);
    }
  }
  const recipientHeading = find("nguoi-nhan");
  if (recipientHeading && recipientHeading.textContent.trim().length > 12) {
    recipientHeading.style.fontSize = "6.6cqw";
  }

  // Nhạc nền
  const music = find("background-music");
  const toggle = find("music-toggle");
  const firstInteraction = new AbortController();
  function reflectPlayback() {
    toggle.setAttribute("aria-pressed", String(!music.paused));
    toggle.setAttribute("aria-label", music.paused ? "Bật nhạc nền" : "Tắt nhạc nền");
    if (!music.paused) {
      firstInteraction.abort();
      toggle.classList.remove("needs-tap");
    }
  }
  music.addEventListener("playing", reflectPlayback);
  music.addEventListener("pause", reflectPlayback);
  async function startMusic() {
    if (!music.paused) return;
    try {
      await music.play();
    } catch (error) {
      if (error.name === "AbortError" || !music.paused) return;
      toggle.classList.add("needs-tap");
      toggle.setAttribute("aria-label", error.name === "NotAllowedError" ? "Bật nhạc nền" : "Không phát được nhạc. Thử lại");
    }
  }
  toggle.addEventListener("click", () => {
    firstInteraction.abort();
    if (music.paused) startMusic();
    else music.pause();
  });

  function tryMusic(event) {
    if ((event.target instanceof Node && toggle.contains(event.target)) || invitation.classList.contains("sealed")) return;
    if (event.type === "keydown" && !["Enter", " ", "PageDown", "ArrowDown", "End"].includes(event.key)) return;
    startMusic();
  }
  const listen = { passive: true, signal: firstInteraction.signal };
  for (const type of ["touchend", "click", "keydown"]) window.addEventListener(type, tryMusic, listen);
  window.addEventListener("wheel", tryMusic, { ...listen, once: true });

  // Nút nổi góc dưới (nhạc + về đầu thiệp)
  const back = find("len-dau");
  const footer = find("vhc-invite-footer");
  function positionTools() {
    const overFooter = footer && !footer.hidden ? Math.max(0, innerHeight - footer.getBoundingClientRect().top) : 0;
    back.hidden = window.scrollY < cover.offsetHeight * 0.75;
    back.parentElement.style.translate = overFooter ? `0 -${overFooter}px` : "";
  }
  window.addEventListener("scroll", positionTools, { passive: true });
  window.addEventListener("resize", positionTools);
  positionTools();

  // Cuộn mượt cho hai nút mũi tên điều hướng
  let scrolling;
  function glideTo(section) {
    scrolling?.abort();
    if (reduced.matches) return section.scrollIntoView({ behavior: "instant" });
    const controller = (scrolling = new AbortController());
    const from = window.scrollY;
    const distance = section.getBoundingClientRect().top - (parseFloat(getComputedStyle(section).scrollMarginTop) || 0);
    const duration = Math.min(1600, 780 + Math.abs(distance) * 0.42);
    const start = performance.now();
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(type, () => controller.abort(), { passive: true, signal: controller.signal });
    }
    function step(now) {
      if (controller.signal.aborted) return;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      window.scrollTo({ top: from + distance * t * t * (3 - 2 * t), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step);
      else controller.abort();
    }
    requestAnimationFrame(step);
  }
  for (const id of ["bia", "gia-dinh"]) {
    document.querySelector(`a[href="#${id}"]`)?.addEventListener("click", (event) => {
      event.preventDefault();
      glideTo(find(id));
    });
  }

  // Mở thiệp
  const openButton = find("mo-thiep");
  function revealCover() {
    invitation.classList.remove("sealed");
    window.scrollTo({ top: 0, behavior: "instant" });
    cover.inert = false;
    positionTools();
    find("ten-le").focus({ preventScroll: true });
    window.addEventListener("scroll", tryMusic, { ...listen, once: true });
  }
  opening.addEventListener(
    "click",
    () => {
      startMusic();
      openButton.disabled = true;
      document.dispatchEvent(new Event("vhc:mo-thiep"));
      opening.classList.add("unseal");
      const transition = opening.getAnimations?.().find((a) => a.animationName === "openInvitation");
      if (transition) transition.finished.then(revealCover, revealCover);
      else revealCover();
    },
    { once: true }
  );

  // Mở thẳng tới mục nếu URL có #hash hợp lệ
  const destination = location.hash && find(location.hash.slice(1));
  if (!destination || opening.contains(destination)) {
    invitation.classList.add("sealed");
    cover.inert = true;
  } else {
    invitation.classList.remove("sealed");
    cover.inert = false;
    document.fonts.ready.then(() => {
      if (!scrollY && location.hash === "#" + destination.id) destination.scrollIntoView({ behavior: "instant" });
      requestAnimationFrame(() => window.addEventListener("scroll", tryMusic, { ...listen, once: true }));
    });
  }

  document.documentElement.classList.add("motion");

  // Hiệu ứng thả vụn giấy
  const celebrate = (element, count) =>
    document.dispatchEvent(new CustomEvent("vhc:giay-vun", { detail: { element, count } }));

  if (!reduced.matches && "IntersectionObserver" in window) {
    document.querySelectorAll(".photos img").forEach((image) => {
      const frame = document.createElement("span");
      frame.className = "frame";
      image.replaceWith(frame);
      frame.append(image);
    });

    const stage = (selector, waiting, running, margin, then) => {
      const watcher = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            watcher.unobserve(target);
            const images = [target, ...target.querySelectorAll("img")]
              .filter((el) => el.decode)
              .map((image) => image.decode().catch(() => {}));
            Promise.race([Promise.all(images), new Promise((done) => setTimeout(done, 1500))]).then(() => {
              target.classList.remove(waiting);
              if (running) target.classList.add(running);
              then?.(target);
            });
          }
        },
        { rootMargin: "0px 0px " + margin }
      );
      document.querySelectorAll(selector).forEach((el) => {
        el.classList.add(waiting);
        watcher.observe(el);
      });
    };

    stage(
      [
        "#tieu-de-gia-dinh",
        ".ho > :is(h3,p,address)",
        "#bao-tin",
        ".couple p",
        ".pair-names",
        ".greeting > *",
        "#le-cuoi > *",
        "#tiec-cuoi > :not(.co)",
        ".vhc-calendar-card",
        ".place",
        ".venue",
        "#tieu-de-album",
        "#xac-nhan > :not(output)",
        "#mo-hop-mung",
        "#tieu-de-cam-on",
        "#loi-cam-on"
      ].join(","),
      "awaiting",
      "in-view",
      "-7%"
    );
    stage(".card,.khay,.co,.frame", "nam", "bat", "-14%");
    stage(".ruoc,.ve-chung", "cho", "", "-24%");
    stage(".hung", "cho", "roi-bao", "-18%", (el) => setTimeout(celebrate, 1500, el, 18));
  }

  // Xem ảnh cưới phóng to
  const photos = [...document.querySelectorAll(".photos img")];
  const viewer = find("anh-lon").content.firstElementChild.cloneNode(true);
  const photo = viewer.querySelector("img");
  const [close, previous, next] = viewer.querySelectorAll("button");
  let current = 0;
  function display(index) {
    current = (index + photos.length) % photos.length;
    photo.src = photos[current].src;
    photo.alt = photos[current].alt;
    if (!viewer.open) viewer.showModal();
  }
  document.body.append(viewer);

  const eager = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      photos.forEach((image) => {
        image.loading = "eager";
      });
      eager.disconnect();
    },
    { rootMargin: "200% 0px" }
  );
  if (photos[0]) eager.observe(photos[0]);

  photos.forEach((image, index) => {
    image.addEventListener("click", () => display(index));
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        display(index);
      }
    });
  });
  close.onclick = () => viewer.close();
  previous.onclick = () => display(current - 1);
  next.onclick = () => display(current + 1);
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") previous.click();
    if (event.key === "ArrowRight") next.click();
  });
  let touchStartX = 0;
  photo.addEventListener(
    "touchstart",
    (event) => {
      touchStartX = event.touches[0].clientX;
    },
    { passive: true }
  );
  photo.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 48) display(current - Math.sign(delta));
  });

  // Hộp mừng cưới
  const gift = find("hop-mung");
  const opener = find("mo-hop-mung");
  const saveQR = find("luu-qr");
  const copy = find("chep-stk");
  const notice = find("bao-chep");
  const recipients = ["re", "dau"].map((side) => {
    const tab = find("chon-" + side);
    const panel = find("mung-" + side);
    const qr = find("qr-" + side);
    const bank = find("ngan-hang-" + side);
    const account = find("stk-" + side);
    const number = account.textContent.replace(/\s/g, "");
    const hasNumber = /^[a-zA-Z0-9]{1,40}$/.test(number);
    const hasBank = Boolean(bank.textContent.trim()) && bank.textContent.trim() !== bank.dataset.example;
    const hasQR = Boolean(qr.getAttribute("src")) && qr.dataset.example !== qr.getAttribute("src");

    const portrait = document.createElement("span");
    portrait.className = "cameo";
    const avatar = new Image();
    avatar.alt = "";
    avatar.src = find(side === "re" ? "anh-chu-re" : "anh-co-dau")?.src || "";
    portrait.append(avatar);
    tab.prepend(portrait);

    return { side, tab, panel, qr, bank, account, number, hasNumber, hasBank, hasQR };
  });

  const isSample = cfg.gift?.isDemo !== false && !recipients.some((p) => p.hasQR || p.hasNumber);
  const available = recipients.filter((p) => isSample || p.hasQR || p.hasNumber);
  find("qr-minh-hoa").hidden = !isSample;

  for (const person of recipients) {
    const { tab, panel, bank, account, qr, hasNumber, hasBank, hasQR } = person;
    tab.hidden = !available.includes(person);
    panel.hidden = true;
    bank.hidden = isSample || !hasBank;
    account.hidden = !hasNumber;
    qr.hidden = !isSample && !hasQR;
    tab.addEventListener("click", () => showRecipient(person));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const target =
        event.key === "Home"
          ? available[0]
          : event.key === "End"
          ? available.at(-1)
          : available.find((other) => other !== person) || person;
      showRecipient(target);
      target.tab.focus();
    });
  }

  let selected;
  function showRecipient(person) {
    if (!person) return;
    selected = person;
    for (const { tab, panel } of available) {
      const active = tab === person.tab;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panel.hidden = !active;
    }
    notice.textContent = "";
    copy.hidden = !person.hasNumber;
    saveQR.hidden = person.qr.hidden;
    saveQR.href = person.qr.src;
    saveQR.download = "mung-cuoi-" + (person.side === "re" ? "chu-re" : "co-dau") + ".png";
  }

  opener.addEventListener("click", () => {
    showRecipient(available[0]);
    gift.showModal();
    gift.querySelector(".gift-content").scrollTop = 0;
  });
  document.querySelector(".hung")?.addEventListener("click", () => opener.click());
  find("dong-hop-mung").onclick = () => gift.close();
  gift.addEventListener("click", (event) => {
    if (event.target === gift) gift.close();
  });
  gift.addEventListener("close", () => opener.focus({ preventScroll: true }));

  copy.addEventListener("click", async () => {
    const person = selected;
    if (!person?.hasNumber) return;
    try {
      await navigator.clipboard.writeText(person.number);
      if (selected === person) notice.textContent = "Đã sao chép số tài khoản";
    } catch {
      if (selected !== person || !gift.open) return;
      const range = document.createRange();
      range.selectNodeContents(person.account);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = "Đã chọn số tài khoản. Bạn có thể sao chép thủ công.";
    }
  });

  // Form xác nhận tham dự & lời chúc
  const WISHES_STORAGE_KEY = "wedding_invitation_rsvps";
  const form = find("xac-nhan");
  const wish = find("loi-chuc");
  const replyOut = find("phan-hoi");
  const wishesList = find("danh-sach-loi-chuc");

  const loadSavedWishes = () => {
    try {
      const raw = localStorage.getItem(WISHES_STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  };

  const renderWishes = () => {
    if (!wishesList || !cfg.rsvp?.showWishes) return;
    const list = loadSavedWishes();
    wishesList.hidden = list.length === 0;
    wishesList.replaceChildren(
      ...list.slice(0, 10).map((item) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = item.name || "Khách mời";
        li.append(strong);
        if (item.relation) {
          const small = document.createElement("small");
          small.textContent = `(${item.relation})`;
          li.append(small);
        }
        const status = document.createElement("small");
        status.textContent = item.attending === "yes" ? "· Sẽ tham dự" : "· Gửi lời chúc";
        li.append(status);
        if (item.wish) {
          const p = document.createElement("p");
          p.textContent = item.wish;
          li.append(p);
        }
        return li;
      })
    );
  };

  renderWishes();

  if (wish) {
    wish.addEventListener("input", () => {
      wish.style.height = "auto";
      wish.style.height = wish.scrollHeight + 2 + "px";
    });
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const name = find("ten-khach").value.trim();
      const relation = find("quan-he").value.trim();
      const wishText = wish.value.trim();
      const attending = find("tham-du").value;

      const payload = {
        name,
        relation,
        wish: wishText,
        attending,
        submittedAt: new Date().toISOString()
      };

      if (submitBtn) submitBtn.disabled = true;
      replyOut.textContent = "Đang gửi phản hồi...";

      const endpoint = (cfg.rsvp?.endpoint || "").trim();
      if (endpoint) {
        try {
          await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        } catch {
          try {
            await fetch(endpoint, {
              method: "POST",
              mode: "no-cors",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify(payload)
            });
          } catch {
            // Vẫn lưu cục bộ bên dưới
          }
        }
      }

      try {
        const list = loadSavedWishes();
        list.unshift(payload);
        localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
      } catch {
        // Bỏ qua nếu trình duyệt chặn localStorage
      }

      renderWishes();
      const templateMsg =
        cfg.rsvp?.successMessage || "Cảm ơn {name}! Xác nhận và lời chúc của bạn đã được ghi nhận.";
      replyOut.textContent = templateMsg.replace("{name}", name || "bạn");
      if (submitBtn) {
        celebrate(submitBtn, 26);
        submitBtn.disabled = false;
      }
      form.reset();
      if (wish) wish.style.height = "";
    });
  }
})();
