(() => {
  const I18N = window.NINGZE_I18N;
  const STORAGE_KEY = "ningze-lang";

  function getLang() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "zh" || saved === "en") return saved;
    return "en";
  }

  function setLang(lang) {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
    document.documentElement.dataset.lang = lang;
    const dict = I18N[lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!dict[key]) return;
      if (el.dataset.i18nHtml === "true") el.innerHTML = dict[key];
      else el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (dict[key]) el.setAttribute("aria-label", dict[key]);
    });
    document.querySelectorAll(".lang-toggle button").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.lang === lang ? "true" : "false");
    });
    // CV page: show language-matching body blocks
    document.querySelectorAll("[data-cv-lang]").forEach((block) => {
      block.hidden = block.getAttribute("data-cv-lang") !== lang;
    });
  }

  function initLang() {
    document.querySelectorAll(".lang-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.dataset.lang));
    });
    setLang(getLang());
  }

  function initNav() {
    const header = document.querySelector(".site-header");
    const toggle = document.querySelector(".nav-toggle");
    const panel = document.querySelector(".nav-panel");
    const onScroll = () => {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (toggle && panel) {
      toggle.addEventListener("click", () => {
        const open = !panel.classList.contains("is-open");
        panel.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
  }

  function initReveal() {
    const nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((n) => n.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    nodes.forEach((n) => io.observe(n));
  }

  function initLightbox() {
    const lb = document.querySelector(".lightbox");
    if (!lb) return;
    const img = lb.querySelector("img");
    const close = () => {
      lb.classList.remove("is-open");
      img.removeAttribute("src");
      img.removeAttribute("alt");
    };
    lb.querySelector(".lightbox-close")?.addEventListener("click", close);
    lb.addEventListener("click", (e) => {
      if (e.target === lb) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    document.querySelectorAll("[data-lightbox]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        img.src = el.getAttribute("href") || el.querySelector("img")?.src;
        img.alt = el.querySelector("img")?.alt || "";
        lb.classList.add("is-open");
      });
    });
  }

  function formatTime(sec) {
    if (!isFinite(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60).toString().padStart(2, "0");
    return m + ":" + s;
  }

  function initPlayers() {
    const tracks = [...document.querySelectorAll(".track")];
    if (!tracks.length) return;
    let current = null;

    const stopAll = (except) => {
      tracks.forEach((t) => {
        if (t === except) return;
        const audio = t.querySelector("audio");
        const btn = t.querySelector(".play-btn");
        audio.pause();
        audio.currentTime = 0;
        t.classList.remove("is-active");
        btn.setAttribute("aria-label", I18N[getLang()].play);
        btn.innerHTML = playIcon();
        t.querySelector(".progress > span").style.width = "0%";
      });
    };

    function playIcon() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
    }
    function pauseIcon() {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
    }

    tracks.forEach((track) => {
      const audio = track.querySelector("audio");
      const btn = track.querySelector(".play-btn");
      const bar = track.querySelector(".progress");
      const fill = bar.querySelector("span");
      const timeEl = track.querySelector(".track-time");

      const sync = () => {
        const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
        fill.style.width = pct + "%";
        timeEl.textContent = formatTime(audio.currentTime) + " / " + formatTime(audio.duration || 0);
      };

      audio.addEventListener("loadedmetadata", sync);
      audio.addEventListener("timeupdate", sync);
      audio.addEventListener("ended", () => {
        track.classList.remove("is-active");
        btn.innerHTML = playIcon();
        btn.setAttribute("aria-label", I18N[getLang()].play);
        fill.style.width = "0%";
      });

      btn.addEventListener("click", async () => {
        if (audio.paused) {
          stopAll(track);
          try {
            await audio.play();
            track.classList.add("is-active");
            current = track;
            btn.innerHTML = pauseIcon();
            btn.setAttribute("aria-label", I18N[getLang()].pause);
          } catch (err) {
            console.warn(err);
          }
        } else {
          audio.pause();
          btn.innerHTML = playIcon();
          btn.setAttribute("aria-label", I18N[getLang()].play);
        }
      });

      bar.addEventListener("click", (e) => {
        if (!audio.duration) return;
        const rect = bar.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        audio.currentTime = ratio * audio.duration;
      });

      bar.addEventListener("keydown", (e) => {
        if (!audio.duration) return;
        if (e.key === "ArrowRight") {
          audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
          e.preventDefault();
        } else if (e.key === "ArrowLeft") {
          audio.currentTime = Math.max(0, audio.currentTime - 5);
          e.preventDefault();
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initLang();
    initNav();
    initReveal();
    initLightbox();
    initPlayers();
  });
})();
