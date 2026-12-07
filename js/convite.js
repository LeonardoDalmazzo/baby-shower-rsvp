import { startInviteScenes } from "./invite-scenes.js";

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

function finishForm(state, message) {
  const hadFocus = fields.contains(document.activeElement);
  form.dataset.state = state;
  fields.disabled = true;
  submit.textContent = state === "success" ? "Presença confirmada" : "Confirmações encerradas";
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

  if (now >= closingTime && !fields.disabled) finishForm("closed", closedMessage);
  return seconds;
}

if (updateClock() > 0) {
  const clock = window.setInterval(() => {
    if (updateClock() === 0) window.clearInterval(clock);
  }, 1000);
}
countdown.hidden = false;

const phone = form.elements.telefone;
const certainty = form.elements.certeza;
const dialog = document.querySelector(".certainty-dialog");

function formatPhone() {
  const raw = phone.value;
  let digits = raw.replace(/\D/g, "");
  let beforeCaret = raw.slice(0, phone.selectionStart).replace(/\D/g, "").length;
  if (digits.startsWith("55") && (raw.trimStart().startsWith("+55") || digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
    beforeCaret = Math.max(0, beforeCaret - 2);
  }
  const prefixLength = digits.length > 10 ? 7 : 6;
  let formatted = digits ? `(${digits.slice(0, 2)}` : "";
  if (digits.length > 2) formatted += `) ${digits.slice(2, prefixLength)}`;
  if (digits.length > prefixLength) formatted += `-${digits.slice(prefixLength)}`;
  if (formatted !== raw) {
    phone.value = formatted;
    let caret = 0;
    while (beforeCaret > 0 && caret < formatted.length) {
      if (/\d/.test(formatted[caret])) beforeCaret--;
      caret++;
    }
    phone.setSelectionRange(caret, caret);
  }
  const valid = /^[1-9][1-9](?:[2-5]\d{7}|9\d{8})$/.test(digits);
  phone.setCustomValidity(digits && !valid ? "Informe um telefone fixo ou celular válido com DDD." : "");
}

phone.addEventListener("input", formatPhone);
phone.addEventListener("beforeinput", (event) => {
  if (phone.selectionStart !== phone.selectionEnd) return;
  const caret = phone.selectionStart;
  if (event.inputType === "deleteContentBackward") {
    const separators = phone.value.slice(0, caret).match(/\D+$/);
    if (separators) phone.setSelectionRange(Math.max(0, caret - separators[0].length - 1), caret);
  } else if (event.inputType === "deleteContentForward") {
    const separators = phone.value.slice(caret).match(/^\D+/);
    if (separators) phone.setSelectionRange(caret, caret + separators[0].length + 1);
  }
});

async function dismissDialog() {
  if (dialog.hasAttribute("data-closing")) return;
  dialog.setAttribute("data-closing", "");
  await Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished));
  dialog.close();
  dialog.removeAttribute("data-closing");
  (fields.disabled ? status : certainty).focus();
}
dialog.querySelector("button").addEventListener("click", dismissDialog);
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  dismissDialog();
});

// Keep native validation without JS. With JS, handle consent before asking
// the browser to report errors on the remaining fields.
form.noValidate = true;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (fields.disabled || submit.disabled) return;
  if (Date.now() >= closingTime) {
    finishForm("closed", closedMessage);
    return;
  }
  if (!certainty.checked) {
    dialog.showModal();
    return;
  }
  formatPhone();
  if (!form.reportValidity()) return;

  submit.disabled = true;
  form.dataset.state = "sending";
  submit.textContent = "Enviando…";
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
      finishForm("success", result.message);
    } else if (response.status === 410 || Date.now() >= closingTime) {
      finishForm("closed", closedMessage);
    } else {
      showStatus(result.message, true);
    }
  } catch {
    if (Date.now() >= closingTime) finishForm("closed", closedMessage);
    else showStatus("Não foi possível enviar a confirmação agora. Tente novamente.", true);
  } finally {
    if (!fields.disabled) {
      delete form.dataset.state;
      submit.textContent = "Enviar confirmação";
      submit.disabled = false;
    }
    status.focus();
  }
});

startInviteScenes();
