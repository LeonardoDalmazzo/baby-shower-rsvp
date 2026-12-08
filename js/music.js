const audio = document.querySelector("[data-background-music]");
const button = document.querySelector("[data-music-toggle]");
const label = button.querySelector("[data-music-label]");
const status = document.querySelector("[data-music-status]");
const storageKey = "arthur.backgroundMusic";
let wantsMusic;
let resumeAt;
let awaitingGesture;

function restore() {
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // A reprodução local também funciona com armazenamento desativado.
  }
  wantsMusic = saved?.enabled ?? audio.hasAttribute("data-start-on-entry");
  resumeAt = Number.isFinite(saved?.time) ? saved.time : 0;
  awaitingGesture = wantsMusic;
  audio.volume = .35;
  if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) restorePosition();
  if (wantsMusic) play();
  else audio.pause();
  sync();
}

function restorePosition() {
  if (resumeAt > 0 && Number.isFinite(audio.duration)) {
    audio.currentTime = resumeAt % audio.duration;
  }
  resumeAt = 0;
}

function save() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      enabled: wantsMusic,
      time: resumeAt || audio.currentTime,
    }));
  } catch {
    // Sem armazenamento, a preferência dura até sair desta página.
  }
}

function sync() {
  const playing = !audio.paused && !audio.ended && !audio.error;
  const action = playing ? "Pausar música" : "Ativar música";
  button.toggleAttribute("data-playing", playing);
  button.setAttribute("aria-label", action);
  button.title = action;
  label.textContent = action;
}

async function play() {
  if (status) status.textContent = "";
  try {
    if (audio.error) audio.load();
    await audio.play();
  } catch (error) {
    if (error.name === "NotAllowedError") awaitingGesture = wantsMusic;
    else if (error.name !== "AbortError" && status) {
      status.textContent = "Não foi possível tocar a música. Tente novamente.";
    }
    sync();
  }
}

button.addEventListener("click", () => {
  wantsMusic = audio.paused || Boolean(audio.error);
  awaitingGesture = false;
  if (wantsMusic) play();
  else audio.pause();
  save();
});

function unlock(event) {
  if (!awaitingGesture || !wantsMusic || button.contains(event.target) || !event.isTrusted) return;
  awaitingGesture = false;
  play();
}

document.addEventListener("click", unlock);
document.addEventListener("touchend", unlock, { passive: true });
document.addEventListener("keydown", unlock);
audio.addEventListener("loadedmetadata", restorePosition);
audio.addEventListener("playing", () => {
  awaitingGesture = false;
  sync();
});
audio.addEventListener("pause", sync);
audio.addEventListener("error", sync);
window.addEventListener("pagehide", save);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) restore();
});
button.hidden = false;
restore();
