const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function startRibbon() {
  const ribbon = document.querySelector("[data-ribbon]");
  const track = ribbon.querySelector(".ribbon-track");
  const line = track.firstElementChild;
  const button = document.querySelector("[data-ribbon-control]");
  let paused = false;

  function layout() {
    const running = !reducedMotion.matches;
    ribbon.toggleAttribute("data-running", running);
    button.hidden = !running;
    // The ribbon is rotated. Its untransformed layout width sets the exact seam.
    const width = parseFloat(getComputedStyle(line).width);
    const count = running && width > 0 ? Math.ceil(ribbon.clientWidth / width) + 1 : 1;
    while (track.children.length > count) track.lastElementChild.remove();
    while (track.children.length < count) {
      const copy = line.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.append(copy);
    }
    ribbon.style.setProperty("--ribbon-step", `-${width}px`);
    ribbon.style.setProperty("--ribbon-duration", `${width / 54}s`);
  }

  button.addEventListener("click", () => {
    paused = !paused;
    ribbon.toggleAttribute("data-paused", paused);
    button.toggleAttribute("data-paused", paused);
    button.querySelector("[data-ribbon-label]").textContent = paused ? "Retomar faixa" : "Pausar faixa";
  });

  const observer = new ResizeObserver(layout);
  observer.observe(ribbon);
  observer.observe(line);
  reducedMotion.addEventListener("change", layout);
  layout();
}

function startSambaScene() {
  const chapters = document.querySelector("[data-chapters]");
  const scene = chapters.querySelector(".samba");
  let frame = 0;
  let inView = false;

  function paint() {
    frame = 0;
    const height = window.innerHeight;
    const rect = chapters.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (height - rect.top) / (height * 1.32)));
    const amplitude = Math.min(38, window.innerWidth * .032);
    scene.style.setProperty("--portrait-y", `${(0.5 - progress) * amplitude}px`);
    scene.style.setProperty("--rings-y", `${(progress - 0.5) * amplitude * 2}px`);
  }

  function schedule() {
    if (inView && !reducedMotion.matches && !frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    chapters.toggleAttribute("data-pinned", !reducedMotion.matches);
    // A tall scene must scroll far enough to reveal the bottom of the portrait before pinning.
    scene.style.setProperty("--pin-top", `${Math.min(0, window.innerHeight - scene.offsetHeight)}px`);
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      scene.style.removeProperty("--portrait-y");
      scene.style.removeProperty("--rings-y");
    }
    schedule();
  }

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(scene);
  new ResizeObserver(measure).observe(scene);
  reducedMotion.addEventListener("change", measure);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", schedule, { passive: true });
  measure();
}

export function startInviteScenes() {
  startRibbon();
  startSambaScene();
}
