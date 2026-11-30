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
})();
