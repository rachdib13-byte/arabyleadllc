(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const CONTACT_EMAIL = "contact@arabylead.com";
  const STORAGE_KEY = "arabylead_lang";
  const SUPPORTED_LANGS = ["en", "ar"];
  const pageKey = document.body?.dataset.page || "home";
  const dict = window.ARABYLEAD_I18N || {};

  // --- Bilingual Language & RTL/LTR Management (live EN | AR pill UX) ---
  const getInitialLang = () => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    if (urlLang && SUPPORTED_LANGS.includes(urlLang)) return urlLang;

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && SUPPORTED_LANGS.includes(stored)) return stored;
    } catch (_) {
      // Ignore storage access errors
    }

    return "en";
  };

  let currentLang = getInitialLang();

  const t = (key) => {
    const pack = dict[currentLang] || dict.en || {};
    return pack[key] ?? dict.en?.[key] ?? "";
  };

  const applyLanguage = (lang, { persist = true } = {}) => {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    currentLang = lang;

    const isArabic = lang === "ar";
    document.documentElement.lang = lang;
    document.documentElement.dir = isArabic ? "rtl" : "ltr";

    const nextTitle = t(`meta.${pageKey}.title`);
    const nextDesc = t(`meta.${pageKey}.desc`);
    if (nextTitle) document.title = nextTitle;
    const metaDesc = $('meta[name="description"]');
    if (metaDesc && nextDesc) metaDesc.setAttribute("content", nextDesc);

    $$("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (val) el.textContent = val;
    });

    $$("[data-i18n-aria]").forEach((el) => {
      const val = t(el.dataset.i18nAria);
      if (val) el.setAttribute("aria-label", val);
    });

    $$(".lang-btn[data-lang]").forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const navToggle = $("#nav-toggle");
    if (navToggle) {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-label", expanded ? t("nav.menu.close") : t("nav.menu.open"));
    }

    document.documentElement.removeAttribute("data-lang-loading");

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, lang);
      } catch (_) {
        // Ignore storage errors
      }
    }
  };

  applyLanguage(currentLang, { persist: false });

  $$(".lang-btn[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLang = btn.dataset.lang;
      if (targetLang && targetLang !== currentLang) {
        applyLanguage(targetLang, { persist: true });
      }
    });
  });

  // --- Live 3-dot Loader ---
  const loader = $(".loader");
  const hideLoader = () => {
    if (!loader || loader.classList.contains("hidden")) return;
    loader.classList.add("hidden");
  };
  window.addEventListener("load", () => setTimeout(hideLoader, 320));
  setTimeout(hideLoader, 1500);

  // --- Mobile Navigation Drawer ---
  const header = $(".site-header");
  const navToggle = $("#nav-toggle");
  const navMenu = $("#site-nav-menu");

  const setMenuState = (open, { restoreFocus = false } = {}) => {
    if (!navMenu || !navToggle) return;
    navMenu.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? t("nav.menu.close") : t("nav.menu.open"));
    document.body.classList.toggle("no-scroll", open);
    if (!open && restoreFocus) navToggle.focus();
  };

  navToggle?.addEventListener("click", () => {
    setMenuState(!navMenu?.classList.contains("open"));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMenu?.classList.contains("open")) {
      setMenuState(false, { restoreFocus: true });
    }
  });

  document.addEventListener("click", (event) => {
    if (!navMenu?.classList.contains("open")) return;
    if (navMenu.contains(event.target) || navToggle?.contains(event.target)) return;
    setMenuState(false);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 980 && navMenu?.classList.contains("open")) {
      setMenuState(false);
    }
  });

  // --- Smooth Anchor Scrolling & Service Pre-selection ---
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = $(id);
      if (!target) return;

      event.preventDefault();
      setMenuState(false);

      const serviceChoice = link.dataset.selectService;
      if (serviceChoice) {
        const radio = $(`input[name="service"][value="${serviceChoice}"]`);
        if (radio) radio.checked = true;
      }

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    });
  });

  // --- Button Ripple Feedback (live UX) ---
  $$(".btn-ripple").forEach((el) => {
    el.addEventListener("click", (event) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ripple = document.createElement("span");
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.className = "ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      el.appendChild(ripple);
      setTimeout(() => ripple.remove(), 620);
    });
  });

  // --- Scroll Reveal ---
  const reveals = $$(".reveal");
  if (reveals.length) {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -50px 0px" }
      );
      reveals.forEach((el) => revealObserver.observe(el));
    }
  }

  // --- Header Frosted Scroll State, Scroll Spy & Back-to-Top ---
  const backToTop = $("#back-to-top");
  const navLinks = $$('.nav-menu a[href^="#"]');
  const sections = $$("main section[id]");

  const updateScrollState = () => {
    const y = window.scrollY;
    header?.classList.toggle("scrolled", y > 18);
    backToTop?.classList.toggle("visible", y > 620);

    if (navLinks.length && sections.length) {
      let current = "home";
      sections.forEach((section) => {
        if (y >= section.offsetTop - 160) current = section.id;
      });
      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        const isCurrent = href === `#${current}`;
        link.classList.toggle("active", isCurrent);
        if (isCurrent) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }
  };

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();

  backToTop?.addEventListener("click", () => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  // --- Accessible Contact Form Validation (:user-invalid + ARIA sync + mailto:contact@arabylead.com) ---
  const contactForm = $("#contact-form");
  if (contactForm) {
    contactForm.noValidate = true;
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();
    let announceTimer;
    let announcedField;

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.append(announcer);

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const announceError = (el) => {
      const errorEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!errorEl) return;
      const labelText = el.labels?.[0]?.textContent?.trim() || "";
      const prefix = labelText ? `${labelText}: ` : "";
      clearTimeout(announceTimer);
      announcer.textContent = "";
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = `${prefix}${errorEl.textContent.trim()}`;
      }, 450);
    };

    const isFieldInvalid = (el) => {
      if (el.classList.contains("user-invalid-fallback")) return true;
      return supportsUserInvalid && el.matches(":user-invalid");
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.("input:not([type='radio']), textarea")) return;
      const invalid = isFieldInvalid(el);
      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = "";
        }
      }
    };

    const updateState = (el) => {
      const hasValue = el.value.trim().length > 0;
      const valid = el.validity.valid;
      el.classList.toggle("user-invalid-fallback", !valid);
      el.classList.toggle("user-valid-fallback", valid && hasValue);
    };

    const fields = $$("input:not([type='radio']), textarea", contactForm);
    fields.forEach((field) => field.setAttribute("aria-invalid", "false"));

    contactForm.addEventListener(
      "blur",
      (event) => {
        const el = event.target;
        if (!el.matches?.("input:not([type='radio']), textarea")) return;
        const state = dirtyState.get(el) || { interacted: false, blurred: false };
        state.blurred = true;
        dirtyState.set(el, state);
        if (state.interacted) updateState(el);
        syncAria(el, true);
      },
      true
    );

    contactForm.addEventListener("input", (event) => {
      const el = event.target;
      if (!el.matches?.("input:not([type='radio']), textarea")) return;
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(el, state);
      if (state.blurred || el.classList.contains("user-invalid-fallback")) {
        updateState(el);
      }
      if (el.hasAttribute("aria-invalid")) syncAria(el, false);
    });

    const statusBox = $("#form-status");
    const copyEmailBtn = $("#copy-email-btn");

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!contactForm.checkValidity()) {
        const firstInvalid = fields.find((f) => !f.validity.valid);
        fields.forEach((f) => {
          dirtyState.set(f, { interacted: true, blurred: true });
          updateState(f);
          announced.add(f);
          syncAria(f, false);
        });
        firstInvalid?.focus();
        return;
      }

      const data = new FormData(contactForm);
      const serviceVal = String(data.get("service") || "unsure");
      const serviceLabels = {
        technology: "Technology Solutions",
        partnership: "Growth Partnership",
        unsure: "Not sure yet — help me decide"
      };
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const brand = String(data.get("brand") || "").trim();
      const goals = String(data.get("goals") || "").trim();

      const subject = `[ARABYLEAD Inquiry] ${serviceLabels[serviceVal] || "Academy Inquiry"} — ${name}`;
      const bodyLines = [
        `Service Path: ${serviceLabels[serviceVal] || serviceVal}`,
        `Name: ${name}`,
        `Email: ${email}`,
        brand ? `Creator Brand / Website: ${brand}` : null,
        "",
        "Audience, Products & Goals:",
        goals
      ].filter((line) => line !== null);

      const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;

      if (statusBox) {
        statusBox.hidden = false;
      }

      window.location.href = mailtoUrl;
    });

    copyEmailBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
        copyEmailBtn.textContent = t("form.copy.done");
        setTimeout(() => {
          copyEmailBtn.textContent = t("form.copy.btn");
        }, 2500);
      } catch (_) {
        window.location.href = `mailto:${CONTACT_EMAIL}`;
      }
    });
  }

  // --- Copyright Year ---
  const yearEl = $("#year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
