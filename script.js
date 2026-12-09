(() => {
  const TOTAL_FRAMES = 188;
  const FRAME_PATH = (index) =>
    `./frames/frame_${String(index + 1).padStart(4, "0")}.webp`;

  const SMOOTHING_SPEED = 14;
  const IS_COMPACT = window.innerWidth <= 768;
  const SAVE_DATA = Boolean(navigator.connection && navigator.connection.saveData);
  const REDUCED_MOTION =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX_DPR = IS_COMPACT ? 1.5 : 2;
  const PRELOAD_CONCURRENCY = SAVE_DATA ? 2 : IS_COMPACT ? 4 : 8;
  const OVERSCAN = 1.03;

  const canvas = document.getElementById("sequence-canvas");
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
  const header = document.getElementById("site-header");
  const scrollProgress = document.getElementById("scroll-progress");
  const heroBackdrop = document.getElementById("hero-backdrop-word");
  const contentScrim = document.getElementById("content-scrim");

  const PROJECT_DETAILS = {
    "01": {
      index: "PROJECT 01 — LUXURY SALON WEBSITE",
      title: "DYLAN VISAGE",
      subtitle: "LUXURY HAIR, SKIN & MAKEUP STUDIO",
      description:
        "An elegant luxury salon website featuring premium branding, sophisticated visuals and a refined user experience.",
      metrics: [
        { value: "LIVE", label: "DEPLOYMENT STATUS" },
        { value: "100%", label: "RESPONSIVE UI" },
        { value: "SPA", label: "FAST NAVIGATION" },
      ],
      stack: ["HTML5", "CSS3", "JavaScript", "Responsive Design", "Netlify"],
      liveUrl: "https://dylanvisage-concept.netlify.app/",
    },
    "02": {
      index: "PROJECT 02 — GYM / FITNESS WEBSITE",
      title: "ROYAL FITNESS",
      subtitle: "LUXURY FITNESS & LONGEVITY CLUB",
      description:
        "A modern fitness website showcasing gym facilities, membership opportunities and an energetic fitness experience.",
      metrics: [
        { value: "LIVE", label: "DEPLOYMENT STATUS" },
        { value: "100%", label: "RESPONSIVE UI" },
        { value: "150+", label: "CLUB SHOWCASE" },
      ],
      stack: ["HTML5", "CSS3", "JavaScript", "Motion UI", "Netlify"],
      liveUrl: "https://royalfitness-demo.netlify.app/",
    },
    "03": {
      index: "PROJECT 03 — VIDEO EDITING / CREATIVE PORTFOLIO",
      title: "DREAMLENS STUDIOS",
      subtitle: "VISUAL STORYTELLING & PRODUCTION",
      description:
        "A cinematic creative portfolio showcasing video editing, visual storytelling and professional production work.",
      metrics: [
        { value: "LIVE", label: "DEPLOYMENT STATUS" },
        { value: "100%", label: "RESPONSIVE UI" },
        { value: "4K", label: "SHOWREEL FOCUS" },
      ],
      stack: ["HTML5", "CSS3", "JavaScript", "Editorial Layout", "Netlify"],
      liveUrl: "https://dreamlensstudios.netlify.app/",
    },
    "04": {
      index: "PROJECT 04 — GROCERY / E-COMMERCE WEBSITE",
      title: "ODISHA FRESH MART",
      subtitle: "ONLINE GROCERY SHOPPING EXPERIENCE",
      description:
        "A modern grocery shopping website designed to provide a clean and convenient online shopping experience.",
      metrics: [
        { value: "LIVE", label: "DEPLOYMENT STATUS" },
        { value: "30m", label: "DELIVERY UX" },
        { value: "100%", label: "MOBILE READY" },
      ],
      stack: ["HTML5", "CSS3", "JavaScript", "E-Commerce UI", "Netlify"],
      liveUrl: "https://odishafreshmart.netlify.app/",
    },
    "05": {
      index: "PROJECT 05 — CONSTRUCTION COMPANY WEBSITE",
      title: "BLUESTONE CONSTRUCTION",
      subtitle: "INFRASTRUCTURE & ENGINEERING ENTERPRISE",
      description:
        "A modern construction & infrastructure website featuring project showcases, engineering services, and a real-time interactive construction cost calculator.",
      metrics: [
        { value: "LIVE", label: "DEPLOYMENT STATUS" },
        { value: "100%", label: "RESPONSIVE UI" },
        { value: "CALC", label: "COST ESTIMATOR" },
      ],
      stack: ["HTML5", "CSS3", "JavaScript", "Cost Calculator", "Netlify"],
      liveUrl: "https://bluestoneconstruction.netlify.app/",
    },
  };

  /* =========================================================
     1. Full-Site Scroll-Driven Canvas Sequence Engine
     ========================================================= */
  let syncScrollState = () => {};

  if (canvas && ctx) {
    const frames = new Array(TOTAL_FRAMES);
    const loaded = new Array(TOTAL_FRAMES).fill(false);

    let canvasWidth = 0;
    let canvasHeight = 0;
    let targetProgress = 0;
    let currentProgress = 0;
    let lastRenderedIndex = -1;
    let rafId = null;
    let lastTimestamp = 0;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));

      if (nextWidth !== canvasWidth || nextHeight !== canvasHeight) {
        canvasWidth = nextWidth;
        canvasHeight = nextHeight;
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        lastRenderedIndex = -1;
        renderFrame(Math.round(currentProgress * (TOTAL_FRAMES - 1)));
      }
    }

    function findNearestLoadedFrame(targetIndex) {
      if (loaded[targetIndex]) return targetIndex;

      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prev = targetIndex - offset;
        if (prev >= 0 && loaded[prev]) return prev;

        const next = targetIndex + offset;
        if (next < TOTAL_FRAMES && loaded[next]) return next;
      }

      return -1;
    }

    function drawCoverImage(img) {
      const imgWidth = img.naturalWidth || img.width;
      const imgHeight = img.naturalHeight || img.height;
      if (!imgWidth || !imgHeight || !canvasWidth || !canvasHeight) return;

      const scale = Math.max(canvasWidth / imgWidth, canvasHeight / imgHeight) * OVERSCAN;
      const drawWidth = imgWidth * scale;
      const drawHeight = imgHeight * scale;
      const dx = (canvasWidth - drawWidth) * 0.5;
      const dyOffset = canvasHeight > canvasWidth ? 0.5 : 0.82;
      const dy = (canvasHeight - drawHeight) * dyOffset;

      ctx.drawImage(img, dx, dy, drawWidth, drawHeight);
    }

    function renderFrame(requestedIndex) {
      const index = clamp(requestedIndex, 0, TOTAL_FRAMES - 1);
      const resolvedIndex = findNearestLoadedFrame(index);

      if (resolvedIndex === -1 || resolvedIndex === lastRenderedIndex) {
        return;
      }

      const img = frames[resolvedIndex];
      if (!img) return;

      drawCoverImage(img);
      lastRenderedIndex = resolvedIndex;
    }

    function computeScrollProgress() {
      const scrollableDistance =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollableDistance <= 0) return 0;

      const y = window.scrollY || window.pageYOffset || 0;
      return clamp(y / scrollableDistance, 0, 1);
    }

    function tick(timestamp) {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
      lastTimestamp = timestamp;

      const diff = targetProgress - currentProgress;
      if (REDUCED_MOTION || Math.abs(diff) < 0.00015) {
        currentProgress = targetProgress;
        renderFrame(Math.round(currentProgress * (TOTAL_FRAMES - 1)));
        rafId = null;
        lastTimestamp = 0;
        return;
      }

      const factor = 1 - Math.exp(-SMOOTHING_SPEED * dt);
      currentProgress += diff * factor;

      const frameIndex = Math.round(currentProgress * (TOTAL_FRAMES - 1));
      renderFrame(frameIndex);

      rafId = window.requestAnimationFrame(tick);
    }

    function scheduleRender() {
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function updateChromeOnScroll(progress) {
      const y = window.scrollY || window.pageYOffset || 0;
      const vh = window.innerHeight || 1;
      const pastHeroRatio = clamp(y / (vh * 0.65), 0, 1);

      if (header) {
        header.classList.toggle("is-scrolled", y > 6);
      }
      if (scrollProgress) {
        scrollProgress.style.width = `${(progress * 100).toFixed(2)}%`;
      }
      if (heroBackdrop) {
        heroBackdrop.style.opacity = String((0.94 * (1 - pastHeroRatio)).toFixed(3));
      }
      if (contentScrim) {
        contentScrim.style.opacity = String(pastHeroRatio.toFixed(3));
      }
    }

    function handleScroll() {
      targetProgress = computeScrollProgress();
      scheduleRender();
      updateChromeOnScroll(targetProgress);
    }

    syncScrollState = handleScroll;

    function buildPreloadOrder() {
      const order = [];
      const seen = new Set();
      const add = (idx) => {
        if (idx >= 0 && idx < TOTAL_FRAMES && !seen.has(idx)) {
          seen.add(idx);
          order.push(idx);
        }
      };

      for (let i = 0; i < Math.min(24, TOTAL_FRAMES); i++) add(i);
      for (let step = 8; step >= 1; step = Math.floor(step / 2)) {
        for (let i = 0; i < TOTAL_FRAMES; i += step) add(i);
        if (step === 1) break;
      }

      return order;
    }

    function loadFrame(index) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = FRAME_PATH(index);

        const finish = (ok) => {
          if (ok) {
            frames[index] = img;
            loaded[index] = true;

            const activeTarget = Math.round(currentProgress * (TOTAL_FRAMES - 1));
            if (index === activeTarget || lastRenderedIndex === -1) {
              lastRenderedIndex = -1;
              renderFrame(activeTarget);
            }
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(() => finish(true)).catch(() => finish(true));
          } else {
            finish(true);
          }
        };

        img.onerror = () => finish(false);
      });
    }

    async function preloadFrames() {
      const queue = buildPreloadOrder();
      let cursor = 0;

      async function worker() {
        while (cursor < queue.length) {
          const idx = queue[cursor++];
          await loadFrame(idx);
        }
      }

      const workers = Array.from(
        { length: Math.min(PRELOAD_CONCURRENCY, queue.length) },
        () => worker()
      );
      await Promise.all(workers);
    }

    targetProgress = computeScrollProgress();
    currentProgress = targetProgress;
    resizeCanvas();
    updateChromeOnScroll(targetProgress);

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", () => {
      resizeCanvas();
      handleScroll();
    }, { passive: true });

    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(() => {
        resizeCanvas();
        handleScroll();
      });
      observer.observe(canvas);
      observer.observe(document.body);
    }

    preloadFrames();
  }

  /* =========================================================
     2. Toast Notification Helper
     ========================================================= */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  /* =========================================================
     3. Project Filtering & Case Study Modal
     ========================================================= */
  const filterButtons = document.querySelectorAll(".filter-pill");
  const projectCards = document.querySelectorAll(".project-card");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((item) => {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });

      projectCards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-filtered-out", !match);
        if (match) card.classList.add("is-visible");
      });

      syncScrollState();
    });
  });

  const projectModal = document.getElementById("project-modal");
  const closeProjectModalBtn = document.getElementById("close-project-modal");

  function openProjectModal(projectId) {
    const data = PROJECT_DETAILS[projectId];
    if (!data || !projectModal) return;

    document.getElementById("modal-project-index").textContent = data.index;
    document.getElementById("modal-project-title").textContent = data.title;
    document.getElementById("modal-project-subtitle").textContent = data.subtitle;
    document.getElementById("modal-project-description").textContent = data.description;
    document.getElementById("modal-live-link").href = data.liveUrl;

    const metricsEl = document.getElementById("modal-project-metrics");
    metricsEl.innerHTML = data.metrics
      .map(
        (m) =>
          `<div class="modal-metric-box"><strong>${m.value}</strong><span>${m.label}</span></div>`
      )
      .join("");

    const stackEl = document.getElementById("modal-project-stack");
    stackEl.innerHTML = data.stack.map((tech) => `<span>${tech}</span>`).join("");

    projectModal.hidden = false;
  }

  document.querySelectorAll("[data-project-id]").forEach((card) => {
    const trigger = card.querySelector(".project-card__trigger");
    if (trigger) {
      trigger.addEventListener("click", () => openProjectModal(card.dataset.projectId));
    }
  });

  /* =========================================================
     4. Contact Modal & Copy Email
     ========================================================= */
  const CONTACT_EMAIL = "swapnajeetnayak365@gmail.com";
  const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
  const WEB3FORMS_ACCESS_KEY = "4f1f2bdb-fc82-46ea-8da7-3390a8b92575";

  const contactModal = document.getElementById("contact-modal");
  const openContactBtn = document.getElementById("open-contact-modal");
  const closeContactBtn = document.getElementById("close-contact-modal");
  const inquiryForm = document.getElementById("inquiry-form");
  const inquiryStatus = document.getElementById("inquiry-status");
  const inquirySubmitBtn = document.getElementById("inquiry-submit-btn");
  const inquirySubmitLabel = document.getElementById("inquiry-submit-label");

  if (openContactBtn && contactModal) {
    openContactBtn.addEventListener("click", () => {
      if (inquiryStatus) {
        inquiryStatus.hidden = true;
        inquiryStatus.innerHTML = "";
      }
      contactModal.hidden = false;
    });
  }

  if (inquiryForm && contactModal) {
    inquiryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(inquiryForm);
      if (formData.get("botcheck")) return;

      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const scope = String(formData.get("scope") || "").trim();
      const message = String(formData.get("message") || "").trim();

      if (inquiryStatus) {
        inquiryStatus.hidden = true;
        inquiryStatus.textContent = "";
      }
      if (inquirySubmitBtn) inquirySubmitBtn.disabled = true;
      if (inquirySubmitLabel) inquirySubmitLabel.textContent = "SENDING...";

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(WEB3FORMS_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            name,
            email,
            scope,
            message,
            subject: `Portfolio Inquiry: ${scope} — ${name}`,
            from_name: "Swapnajeet Portfolio",
            replyto: email,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to send inquiry right now.");
        }

        contactModal.hidden = true;
        inquiryForm.reset();
        showToast("Inquiry sent directly to Swapnajeet!");
      } catch {
        const mailtoSubject = encodeURIComponent(`Portfolio Inquiry: ${scope} — ${name}`);
        const mailtoBody = encodeURIComponent(
          `Name: ${name}\nEmail: ${email}\nScope: ${scope}\n\n${message}`
        );
        if (inquiryStatus) {
          inquiryStatus.innerHTML = `Could not send automatically. <a href="mailto:${CONTACT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}">Open in your email app</a> instead.`;
          inquiryStatus.hidden = false;
        }
      } finally {
        clearTimeout(timeoutId);
        if (inquirySubmitBtn) inquirySubmitBtn.disabled = false;
        if (inquirySubmitLabel) inquirySubmitLabel.textContent = "SEND INQUIRY";
      }
    });
  }

  function closeAllModals() {
    if (projectModal) projectModal.hidden = true;
    if (contactModal) contactModal.hidden = true;
  }

  if (closeProjectModalBtn) {
    closeProjectModalBtn.addEventListener("click", closeAllModals);
  }
  if (closeContactBtn) {
    closeContactBtn.addEventListener("click", closeAllModals);
  }

  [projectModal, contactModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeAllModals();
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAllModals();
  });

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied ${value} to clipboard`);
      } catch {
        showToast(`Email: ${value}`);
      }
    });
  });

  /* =========================================================
     5. Scroll Reveal & Year
     ========================================================= */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
})();
