// ============================================================
// Yiding Ma — personal academic homepage
// 邮箱：填在下面 EMAIL 里后会显示在头像下方（打码显示，点击复制）。
// 留空则不显示邮箱。
// ============================================================
const EMAIL = "myd22@mails.tsinghua.edu.cn";

(() => {
  "use strict";

  // ---------- email (obfuscated, click to copy) ----------
  const mailItem = document.getElementById("meta-email");
  if (mailItem) {
    const link = mailItem.querySelector("a");
    if (EMAIL && link && EMAIL.includes("@")) {
      const [user, domain] = EMAIL.split("@");
      link.textContent = `${user.slice(0, 2)}•••@${domain}`;
      link.title = "Click to copy email address";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const flash = (text) => {
          const previous = link.textContent;
          link.textContent = text;
          setTimeout(() => (link.textContent = previous), 1500);
        };
        navigator.clipboard
          .writeText(EMAIL)
          .then(() => flash("Copied!"))
          .catch(() => (window.location.href = `mailto:${EMAIL}`));
      });
      mailItem.hidden = false;
    } else {
      mailItem.remove();
    }
  }

  // ---------- mobile navigation ----------
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ---------- news scroller: frosted edges only where there is more content ----------
  const newsScroll = document.getElementById("news-scroll");
  if (newsScroll) {
    const updateNewsScroll = () => {
      const canUp = newsScroll.scrollTop > 2;
      const canDown = newsScroll.scrollHeight - newsScroll.scrollTop - newsScroll.clientHeight > 2;
      newsScroll.classList.toggle("can-up", canUp);
      newsScroll.classList.toggle("can-down", canDown);
    };
    updateNewsScroll();
    newsScroll.addEventListener("scroll", updateNewsScroll, { passive: true });
    window.addEventListener("resize", updateNewsScroll);
  }

  // ---------- highlight the current section in the navigation ----------
  const anchors = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = anchors
    .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
    .filter(Boolean);
  const updateActive = () => {
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 150) current = section;
    }
    anchors.forEach((a) =>
      a.classList.toggle("active", a.getAttribute("href") === `#${current.id}`),
    );
  };
  if (sections.length) {
    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
  }

  // ---------- abstract toggles ----------
  document.querySelectorAll(".pub-abs-toggle").forEach((button) => {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    if (!panel) return;
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
      button.textContent = open ? "Abstract" : "Hide abstract";
    });
  });

  // ---------- reveal on scroll (skipped when the visitor prefers reduced motion) ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    const targets = document.querySelectorAll(".section > *");
    targets.forEach((el) => el.classList.add("reveal"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    targets.forEach((el) => observer.observe(el));
  }
})();
