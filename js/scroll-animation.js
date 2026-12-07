const PHOTO = { fade: [.15, .86], zoomEnd: .82, offset: [0, 0], preview: .83 };

const TIMELINE = [
  { id: "welcome", end: .108, scale: [.66, 1], fade: [0, .68], offset: [0, -.025], preview: 0 },
  {
    id: "announcement", end: .233, scale: [3.5, .05], fade: [.15, .77],
    offset: [-.04, 0], baseScale: 3.5, preview: .18,
  },
  { ...PHOTO, id: "credits", end: .375, scale: [.1, 1] },
  { ...PHOTO, id: "debora", scale: [.12, .95], end: .511 },
  { ...PHOTO, id: "lucas", scale: [.12, .90], end: .648 },
  { ...PHOTO, id: "casal-01", scale: [.12, 1.01], end: .784 },
  { id: "characters", end: .915, scale: [.18, 1], fade: [.20, .75], offset: [.03, .05], preview: .65 },
  { id: "invite", end: 1, scale: [.5, 1], fade: [.35, 1], offset: [.02, 0], preview: 1 },
];

const clamp = (value) => Math.min(1, Math.max(0, value));
const lerp = (from, to, progress) => from + (to - from) * progress;
const easeOut = (progress) => 1 - (1 - progress) ** 3;

function smoothstep(progress) {
  const value = clamp(progress);
  return value * value * (3 - 2 * value);
}

export function startScrollAnimation({ stage, timeline, motion, celebration }) {
  const scenes = TIMELINE.map((scene, index) => ({
    ...scene,
    start: TIMELINE[index - 1]?.end ?? 0,
    element: stage.querySelector(`[data-scene="${scene.id}"]`),
    control: timeline.querySelector(`[data-jump="${scene.id}"]`),
  }));
  const invitationScene = stage.querySelector('[data-scene="invite"]');
  const invitation = invitationScene.querySelector("a");
  const scrollingElement = document.scrollingElement;
  const scrollRange = () => scrollingElement.scrollHeight - scrollingElement.clientHeight;
  let currentScene;
  let frame = 0;

  function render() {
    frame = 0;
    const progress = clamp(scrollingElement.scrollTop / Math.max(1, scrollRange()));
    const scene = scenes.find(({ end }) => progress < end) ?? scenes[scenes.length - 1];
    const local = clamp((progress - scene.start) / (scene.end - scene.start));
    const reduced = motion.matches;
    const [fadeIn, fadeOut] = scene.fade;
    const enter = fadeIn === 0 ? 1 : smoothstep(local / fadeIn);
    const leave = fadeOut === 1 ? 1 : 1 - smoothstep((local - fadeOut) / (1 - fadeOut));
    const opacity = reduced ? 1 : enter * leave;
    const easing = scene.zoomEnd ? smoothstep(local / scene.zoomEnd)
      : scene.id === "announcement" ? smoothstep(local) : easeOut(local);
    const restingScale = scene.id === "announcement" ? .68 : scene.scale[1];
    const scale = reduced ? restingScale : lerp(...scene.scale, easing) / (scene.baseScale ?? 1);
    const offset = reduced ? 0 : lerp(...scene.offset, easing);
    const interactive = scene.id === "invite" && opacity >= .65;

    if (currentScene !== scene) {
      for (const item of scenes) {
        item.control.toggleAttribute("data-passed", item.end <= scene.start);
        if (item === scene) {
          item.control.setAttribute("aria-current", "step");
        } else {
          item.element.removeAttribute("data-active");
          item.element.setAttribute("aria-hidden", "true");
          item.control.removeAttribute("aria-current");
        }
      }
      currentScene = scene;
    }

    scene.control.style.setProperty("--step-progress", `${local * 100}%`);
    scene.element.toggleAttribute("data-active", opacity > 0);
    scene.element.setAttribute("aria-hidden", String(scene.id === "invite" ? !interactive : opacity === 0));
    scene.element.style.setProperty("--scene-opacity", opacity);
    scene.element.style.setProperty("--scene-scale", scale);
    scene.element.style.setProperty("--scene-offset", `calc(var(--iris-size) * ${offset})`);

    invitationScene.toggleAttribute("data-interactive", interactive);
    if (!interactive && document.activeElement === invitation) {
      scene.control.focus({ preventScroll: true });
    }
    invitation.tabIndex = interactive ? 0 : -1;
    celebration.render(scene.id === "credits" && !reduced ? local : null);
  }

  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function resize() {
    celebration.invalidateSize();
    requestRender();
  }

  for (const scene of scenes) {
    scene.control.addEventListener("click", () => {
      const target = lerp(scene.start, scene.end, scene.preview);
      window.scrollTo(0, Math.round(target * scrollRange()));
    });
  }

  document.documentElement.dataset.enhanced = "";
  timeline.hidden = false;
  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.visualViewport?.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pageshow", resize);
  if (motion.addEventListener) {
    motion.addEventListener("change", requestRender);
  } else {
    motion.addListener(requestRender);
  }
  requestRender();
}
