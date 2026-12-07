const eventTime = Date.parse(document.querySelector("[data-event-time]").dateTime);
const countdown = document.querySelector("[data-countdown]");
const countdownTitle = countdown.querySelector("[data-countdown-title]");
const countdownGrid = countdown.querySelector(".countdown-grid");
const eventStarted = countdown.querySelector("[data-event-started]");
const countdownParts = [...countdown.querySelectorAll("[data-part]")];

const form = document.querySelector("[data-rsvp]");
const fields = form.querySelector("[data-rsvp-fields]");
const submit = form.querySelector('button[type="submit"]');
const status = form.querySelector("[data-rsvp-status]");
const closingTime = Date.parse(form.dataset.closesAt);
const closedMessage = "O prazo para confirmar a presença terminou em 25 de fevereiro.";

function showStatus(message, error = false) {
  status.toggleAttribute("data-error", error);
  status.textContent = message;
}

function closeForm(message) {
  const hadFocus = fields.contains(document.activeElement);
  fields.hidden = true;
  showStatus(message);
  if (hadFocus) status.focus();
}

function updateClock() {
  const now = Date.now();
  const seconds = Math.max(0, Math.ceil((eventTime - now) / 1000));
  const units = {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };

  countdownParts.forEach((part) => {
    const value = String(units[part.dataset.part]).padStart(2, "0");
    if (part.textContent !== value) part.textContent = value;
  });

  if (seconds === 0) {
    countdownTitle.textContent = "Contagem concluída";
    countdownGrid.hidden = true;
    eventStarted.hidden = false;
  }

  if (now >= closingTime && !fields.hidden) closeForm(closedMessage);
  return seconds;
}

if (updateClock() > 0) {
  const clock = window.setInterval(() => {
    if (updateClock() === 0) window.clearInterval(clock);
  }, 1000);
}
countdown.hidden = false;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (fields.hidden || submit.disabled) return;
  if (Date.now() >= closingTime) {
    closeForm(closedMessage);
    return;
  }

  submit.disabled = true;
  showStatus("Enviando confirmação…");

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams(new FormData(form)),
    });
    const result = await response.json();

    if (response.ok && result.ok) {
      form.reset();
      closeForm(result.message);
    } else if (response.status === 410) {
      closeForm(result.message);
    } else {
      showStatus(result.message, true);
    }
  } catch {
    showStatus("Não foi possível enviar a confirmação agora. Tente novamente.", true);
  } finally {
    submit.disabled = false;
    status.focus();
  }
});

const music = document.querySelector("[data-background-music]");
const musicToggle = document.querySelector("[data-music-toggle]");
const musicLabel = musicToggle.querySelector("[data-music-label]");
const musicStatus = document.querySelector("[data-music-status]");

function showMusicError() {
  musicLabel.textContent = "Ativar música";
  musicStatus.textContent = "Não foi possível tocar a música. Tente novamente.";
}

function syncMusicLabel() {
  musicLabel.textContent = music.paused ? "Ativar música" : "Pausar música";
}

async function playMusic() {
  try {
    await music.play();
    syncMusicLabel();
  } catch (error) {
    if (error.name !== "AbortError") showMusicError();
  }
}

music.volume = .35;
musicToggle.hidden = false;
music.addEventListener("playing", syncMusicLabel);
music.addEventListener("pause", syncMusicLabel);
music.addEventListener("error", showMusicError);
music.addEventListener("ended", playMusic);

musicToggle.addEventListener("click", () => {
  if (!music.paused) {
    music.pause();
    return;
  }

  musicStatus.textContent = "";
  if (!music.hasAttribute("src") || music.error) music.src = music.dataset.src;
  playMusic();
});
