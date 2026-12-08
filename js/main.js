import { createCelebration } from "./particles.js";
import { startScrollAnimation } from "./scroll-animation.js";

const stage = document.querySelector("[data-stage]");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

function enableIrisNavigation() {
  let destination;
  let fallback;

  function navigate() {
    if (!destination) return;
    window.clearTimeout(fallback);
    window.location.assign(destination);
    destination = undefined;
  }

  stage.addEventListener("transitionend", (event) => {
    if (event.target === stage && event.propertyName === "clip-path") navigate();
  });

  for (const link of document.querySelectorAll("[data-invitation]")) {
    link.addEventListener("click", (event) => {
      if (motion.matches || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      if (stage.classList.contains("is-closing")) return;

      destination = link.href;
      stage.classList.add("is-closing");
      const duration = getComputedStyle(stage).transitionDuration;
      const durationMs = parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000);
      fallback = window.setTimeout(navigate, durationMs + 80);
    });
  }

  window.addEventListener("pageshow", () => {
    window.clearTimeout(fallback);
    destination = undefined;
    stage.classList.remove("is-closing");
  });
}

startScrollAnimation({
  stage,
  timeline: stage.querySelector("[data-timeline]"),
  motion,
  celebration: createCelebration(stage, stage.querySelector("[data-celebration]")),
});
enableIrisNavigation();
