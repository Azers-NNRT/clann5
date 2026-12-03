"use strict";

// Mobile navigation
const header = document.querySelector(".header-inner");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
const mobileMenu = window.matchMedia("(max-width: 48rem)");

function setMenu(open) {
  const mobile = mobileMenu.matches;
  header.classList.toggle("has-menu", mobile);
  menuButton.hidden = !mobile;
  navigation.hidden = mobile && !open;
  menuButton.setAttribute("aria-expanded", String(mobile && open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuButton.querySelector("use").setAttribute("href", open ? "#icon-close" : "#icon-menu");
}

setMenu(false);
mobileMenu.addEventListener("change", () => setMenu(false));
menuButton.addEventListener("click", () => setMenu(navigation.hidden));
navigation.addEventListener("click", () => setMenu(false));
document.addEventListener("click", (event) => {
  if (!header.contains(event.target) && mobileMenu.matches) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.matches && !navigation.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

const navLinks = Array.from(navigation.querySelectorAll("a"));
const navTargets = navLinks.map((link) => document.querySelector(link.hash));
let navFrame = 0;
function updateNavigation() {
  const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  let current = nearBottom ? navTargets.length - 1 : 0;
  if (!nearBottom) {
    navTargets.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.32) current = index;
    });
  }
  navLinks.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  navFrame = 0;
}
function scheduleNavigation() {
  if (!navFrame) navFrame = window.requestAnimationFrame(updateNavigation);
}
window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
updateNavigation();

// Keep only the visible decorative orbits running.
const orbitScenes = Array.from(document.querySelectorAll("[data-orbit]"));
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle("orbit-idle", !entry.isIntersecting);
    }
  }, { rootMargin: "80px" });
  orbitScenes.forEach((scene) => observer.observe(scene));
}

// Older browsers can follow the same tracks without CSS motion-path support.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const supportsTracks = CSS.supports("offset-path", "ellipse(45% 45% at 50% 50%)")
  && CSS.supports("offset-path", "inset(0 round 2rem)");
if (!supportsTracks) {
  const tracks = orbitScenes.map((scene) => {
    const track = scene.matches(".orbit-track") ? scene : scene.querySelector(".orbit-track");
    const border = scene.matches(".about-art, .decoration");
    const hero = scene.classList.contains("hero-art");
    const items = Array.from(track.querySelectorAll(".satellite"), (element) => ({
      element,
      phase: Number(element.style.getPropertyValue("--phase")),
      radius: element.classList.contains("inner-orbit") ? 34.24 : 43.33
    }));
    return { scene, items, border, hero, elapsed: 0, period: parseFloat(getComputedStyle(scene).getPropertyValue("--period")) * 1000 };
  });
  let frame = 0;
  let previousTime = null;
  function move(now) {
    const delta = previousTime === null ? 0 : Math.min(now - previousTime, 100);
    previousTime = now;
    for (const track of tracks) {
      if (track.scene.classList.contains("orbit-idle")) continue;
      track.elapsed += delta;
      for (const item of track.items) {
        const turn = item.phase + track.elapsed / track.period;
        const angle = 2 * Math.PI * (turn - (track.border ? 0.375 : 0));
        const horizontal = Math.cos(angle);
        const vertical = Math.sin(angle);
        const x = track.border ? Math.sign(horizontal) * Math.pow(Math.abs(horizontal), 0.3) * 50 : horizontal * (track.hero ? 55.5 : item.radius);
        const y = track.border ? Math.sign(vertical) * Math.pow(Math.abs(vertical), 0.3) * 50 : vertical * (track.hero ? 59.7 : item.radius);
        item.element.style.left = (50 + x) + "%";
        item.element.style.top = (50 + y) + "%";
      }
    }
    frame = requestAnimationFrame(move);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    previousTime = null;
    if (!reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(move);
    else if (reducedMotion.matches) {
      for (const track of tracks) {
        for (const item of track.items) {
          item.element.style.removeProperty("left");
          item.element.style.removeProperty("top");
        }
      }
    }
  }
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();
}

// Booking is a local planner. The calendar file never contains patient data.
const dialog = document.querySelector("#booking-dialog");
const form = document.querySelector("#booking-form");
const fields = form.elements;
const formStatus = form.querySelector(".form-status");
let bookingTrigger = null;

function localDay(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return [date.getFullYear(), month, day].join("-");
}
function calendarTime(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function clearFormMessages() {
  fields.time.setCustomValidity("");
  formStatus.textContent = "";
}

for (const trigger of document.querySelectorAll("[data-book]")) {
  trigger.addEventListener("click", (event) => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setMenu(false);
    bookingTrigger = trigger;
    form.reset();
    clearFormMessages();
    fields.date.min = localDay(new Date());
    fields.service.value = trigger.dataset.book || "General";
    fields.format.value = trigger.dataset.format || "In person";
    dialog.showModal();
    fields.service.focus();
  });
}
dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => bookingTrigger?.focus({ preventScroll: true }));
form.addEventListener("input", clearFormMessages);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const start = new Date(fields.date.value + "T" + fields.time.value);
  if (Number.isNaN(start.getTime()) || start <= new Date()) {
    fields.time.setCustomValidity("Choose a future date and local time.");
    fields.time.reportValidity();
    return;
  }
  const uniqueId = window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
  const calendar = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DoctorPlus//Visit Planner//EN",
    "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:" + uniqueId + "@doctor-plus.invalid",
    "DTSTAMP:" + calendarTime(new Date()), "DTSTART:" + calendarTime(start),
    "SUMMARY:Plan a Doctor+ visit - " + fields.service.value,
    "DESCRIPTION:Personal reminder for a " + fields.format.value.toLowerCase() + " visit.",
    "STATUS:TENTATIVE", "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([calendar], { type: "text/calendar;charset=utf-8" }));
  const download = document.createElement("a");
  download.href = url;
  download.download = "doctor-plus-visit-" + fields.date.value + ".ics";
  document.body.append(download);
  download.click();
  download.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  formStatus.textContent = "Your calendar reminder is ready. A clinic booking still needs to be arranged.";
});

// Video retains native browser controls during playback.
const video = document.querySelector("#practice-video");
const playButton = document.querySelector(".video-play");
function showPlayButton() {
  video.controls = false;
  playButton.hidden = false;
}
showPlayButton();
playButton.addEventListener("click", async () => {
  playButton.hidden = true;
  video.controls = true;
  if (video.ended) video.currentTime = 0;
  try {
    await video.play();
    video.focus({ preventScroll: true });
  } catch {
    // Native controls also let visitors retry or download the included MP4.
    video.controls = true;
  }
});
video.addEventListener("ended", showPlayButton);

// The four design testimonials wrap in both directions.
const reviewGrid = document.querySelector(".review-grid");
const reviews = Array.from(reviewGrid.children);
const reviewStatus = document.querySelector("#review-status");
const narrowReviews = window.matchMedia("(max-width: 35rem)");
let firstReview = 0;
function renderReviews(announce = false) {
  const count = narrowReviews.matches ? 2 : reviews.length;
  for (let position = 0; position < reviews.length; position++) {
    const card = reviews[(firstReview + position) % reviews.length];
    card.hidden = position >= count;
    reviewGrid.append(card);
  }
  if (announce) {
    const name = reviews[firstReview].querySelector("strong").textContent;
    reviewStatus.textContent = "Showing reviews starting with " + name + ".";
  }
}
for (const [selector, direction] of [[".review-prev", -1], [".review-next", 1]]) {
  const button = document.querySelector(selector);
  button.hidden = false;
  button.addEventListener("click", () => {
    firstReview = (firstReview + direction + reviews.length) % reviews.length;
    renderReviews(true);
  });
}
narrowReviews.addEventListener("change", () => renderReviews());
renderReviews();

// Share controls open the visitor's chosen platform.
for (const button of document.querySelectorAll("[data-share]")) {
  button.addEventListener("click", () => {
    if (!/^https?:$/.test(location.protocol)) {
      document.querySelector(".share-status").textContent = "Open the online version to share its link.";
      return;
    }
    const page = new URL(location.href);
    page.hash = "";
    page.search = "";
    const url = button.dataset.share === "facebook"
      ? new URL("https://www.facebook.com/sharer/sharer.php")
      : new URL("https://wa.me/");
    url.searchParams.set(button.dataset.share === "facebook" ? "u" : "text", page.href);
    window.open(url.href, "_blank", "noopener,noreferrer");
  });
}

