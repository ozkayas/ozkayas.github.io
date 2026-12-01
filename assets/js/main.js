(function () {
  "use strict";

  // Mobile menu toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const menuIcon = document.getElementById("menu-icon");

  menuBtn.addEventListener("click", () => {
    const open = !mobileMenu.classList.contains("hidden");
    mobileMenu.classList.toggle("hidden");
    menuIcon.setAttribute("d", open
      ? "M4 6h16M4 12h16M4 18h16"
      : "M6 18L18 6M6 6l12 12"
    );
  });

  // Close mobile menu on link click
  document.querySelectorAll(".mobile-nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
      menuIcon.setAttribute("d", "M4 6h16M4 12h16M4 18h16");
    });
  });

  // Navbar shadow on scroll
  const navbar = document.getElementById("navbar");
  const scrollTopBtn = document.getElementById("scroll-top");

  function onScroll() {
    navbar.classList.toggle("scrolled", window.scrollY > 10);
    scrollTopBtn.classList.toggle("visible", window.scrollY > 300);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Scroll to top
  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Scroll spy for nav links
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  function scrollSpy() {
    const y = window.scrollY + 120;
    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute("id");
      if (y >= top && y < top + height) {
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === "#" + id);
        });
      }
    });
  }
  window.addEventListener("scroll", scrollSpy, { passive: true });
  scrollSpy();

  // IntersectionObserver for scroll animations
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".animate-on-scroll").forEach((el) => {
    observer.observe(el);
  });

  // Language toggle (TR/EN)
  const langBtnDesktop = document.getElementById("lang-toggle");
  const langBtnMobile = document.getElementById("lang-toggle-mobile");
  let currentLang = localStorage.getItem("lang") || "en";

  function applyLang(lang) {
    currentLang = lang;
    localStorage.setItem("lang", lang);

    document.querySelectorAll("[data-en][data-tr]").forEach((el) => {
      el.textContent = el.getAttribute("data-" + lang);
    });

    const btnText = lang === "en" ? "TR" : "EN";
    langBtnDesktop.textContent = btnText;
    langBtnMobile.textContent = btnText;
  }

  function toggleLang() {
    applyLang(currentLang === "en" ? "tr" : "en");
  }

  langBtnDesktop.addEventListener("click", toggleLang);
  langBtnMobile.addEventListener("click", toggleLang);

  // Apply saved language on load
  if (currentLang !== "en") {
    applyLang(currentLang);
  }
  // Theme toggle (light/dark). Initial class is set by the inline script in <head>.
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  function savedTheme() {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  }

  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dark = !root.classList.contains("dark");
      root.classList.toggle("dark", dark);
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    });
  });

  // Follow OS changes until the visitor picks a theme explicitly
  media.addEventListener("change", (e) => {
    if (!savedTheme()) root.classList.toggle("dark", e.matches);
  });
  // YouTube: latest videos and Shorts from assets/data/youtube.json
  // (refreshed by scripts/update_youtube.py). Built with DOM APIs so feed
  // text is never parsed as HTML.
  const ytVideos = document.getElementById("yt-videos");
  const ytShorts = document.getElementById("yt-shorts");
  let ytData = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function ytLang() {
    try { return localStorage.getItem("lang") === "tr" ? "tr" : "en"; } catch (e) { return "en"; }
  }

  function ago(iso, lang) {
    const secs = (new Date(iso).getTime() - Date.now()) / 1000;
    const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    for (const [unit, size] of units) {
      if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
    }
    return rtf.format(0, "minute");
  }

  function views(n, lang) {
    if (n == null) return "";
    const num = new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 1 }).format(n);
    return lang === "tr" ? num + " görüntüleme" : num + " views";
  }

  function playBadge() {
    const wrap = el("span", "absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/25 transition-colors");
    const btn = el("span", "w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all");
    btn.style.backgroundColor = "#ff0033";
    btn.innerHTML = '<svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
    wrap.appendChild(btn);
    return wrap;
  }

  function renderYouTube() {
    if (!ytData) return;
    const lang = ytLang();
    const subs = document.getElementById("yt-subs");
    if (subs && ytData.channel && ytData.channel.subscribers) subs.textContent = ytData.channel.subscribers;

    if (ytVideos && ytData.videos && ytData.videos.length) {
      ytVideos.replaceChildren(...ytData.videos.map((v) => {
        const a = el("a", "group block");
        a.href = v.url; a.target = "_blank"; a.rel = "noopener";
        const frame = el("div", "relative aspect-video rounded-xl overflow-hidden bg-slate-100 shadow-sm ring-1 ring-black/5");
        const img = el("img", "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300");
        img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/hqdefault.jpg";
        img.alt = v.title; img.loading = "lazy";
        frame.append(img, playBadge());
        const title = el("h4", "mt-3 text-sm font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-accent transition-colors", v.title);
        const meta = el("p", "mt-1 text-xs text-slate-500", [views(v.views, lang), ago(v.published, lang)].filter(Boolean).join(" · "));
        a.append(frame, title, meta);
        return a;
      }));
    }

    if (ytShorts && ytData.shorts && ytData.shorts.length) {
      ytShorts.replaceChildren(...ytData.shorts.map((v) => {
        const a = el("a", "group block w-28 sm:w-auto shrink-0 snap-start");
        a.href = v.url; a.target = "_blank"; a.rel = "noopener";
        const frame = el("div", "relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-100 shadow-sm ring-1 ring-black/5");
        const img = el("img", "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300");
        img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/oar2.jpg";
        img.onerror = () => { img.onerror = null; img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/hqdefault.jpg"; };
        img.alt = v.title; img.loading = "lazy";
        // Shorts covers already carry their own title text, so no overlay here.
        a.title = v.title;
        frame.append(img, playBadge());
        a.appendChild(frame);
        return a;
      }));
    }
  }

  if (ytVideos || ytShorts) {
    fetch("assets/data/youtube.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => { ytData = data; renderYouTube(); })
      .catch(() => {
        // Feed unavailable: drop the placeholders, keep the channel header and links.
        if (ytVideos) ytVideos.closest("section").querySelectorAll(".animate-pulse").forEach((n) => n.remove());
      });
    // Re-render dates and view counts in the newly selected language.
    [langBtnDesktop, langBtnMobile].forEach((b) => b.addEventListener("click", () => setTimeout(renderYouTube, 0)));
  }
})();
