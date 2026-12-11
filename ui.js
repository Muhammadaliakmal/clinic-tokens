const STORAGE_KEY = "clinic-tokens";
const messageElement = document.getElementById("message");
const bookingForm = document.getElementById("booking-form");
const nameInput = document.getElementById("patient-name");
const phoneInput = document.getElementById("patient-phone");
const callNextButton = document.getElementById("call-next");
const tokenList = document.getElementById("token-list");
const nextTokenElement = document.getElementById("next-token");
const waitingCountElement = document.getElementById("waiting-count");

function showMessage(message, kind) {
  messageElement.textContent = message;
  messageElement.dataset.kind = kind;
}

function isValidSavedToken(record) {
  return record !== null
    && typeof record === "object"
    && Number.isSafeInteger(record.token)
    && record.token > 0
    && typeof record.name === "string"
    && typeof record.phone === "string"
    && (record.status === "waiting" || record.status === "called" || record.status === "cancelled");
}

function loadSavedTokens() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return {
      ok: false,
      tokens: [],
      message: "Browser storage is unavailable. Queue actions are disabled."
    };
  }

  if (serialized === null) {
    return { ok: true, tokens: [] };
  }

  let savedTokens;
  try {
    savedTokens = JSON.parse(serialized);
  } catch (error) {
    return {
      ok: false,
      tokens: [],
      message: "Saved queue data could not be read. Existing data was left unchanged."
    };
  }

  if (!Array.isArray(savedTokens) || !savedTokens.every(isValidSavedToken)) {
    return {
      ok: false,
      tokens: [],
      message: "Saved queue data is invalid. Existing data was left unchanged."
    };
  }

  return { ok: true, tokens: savedTokens };
}

const savedState = loadSavedTokens();
const clinic = createClinic({ tokens: savedState.tokens });
let storageReady = savedState.ok;

if (savedState.message) {
  showMessage(savedState.message, "error");
  bookingForm.querySelectorAll("input, button").forEach(function (control) {
    control.disabled = true;
  });
  callNextButton.disabled = true;
}

function saveTokens() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clinic.getTokens()));
    return true;
  } catch (error) {
    return false;
  }
}

function completeAction(successMessage) {
  renderTokens();
  if (!saveTokens()) {
    showMessage(successMessage + " Browser storage could not save the queue; refreshing may lose this change.", "error");
    return;
  }
  showMessage(successMessage, "success");
}

function renderTokens() {
  const tokens = clinic.getTokens().sort(function (a, b) {
    return a.token - b.token;
  });
  const waiting = tokens.filter(function (record) {
    return record.status === "waiting";
  });

  tokenList.replaceChildren();
  waitingCountElement.textContent = waiting.length + " waiting";
  nextTokenElement.textContent = waiting.length ? String(waiting[0].token) : "—";

  if (!tokens.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.className = "empty-row";
    cell.colSpan = 5;
    cell.textContent = "No patients have been booked yet.";
    row.appendChild(cell);
    tokenList.appendChild(row);
    return;
  }

  tokens.forEach(function (record) {
    const row = document.createElement("tr");
    const numberCell = document.createElement("td");
    const nameCell = document.createElement("td");
    const phoneCell = document.createElement("td");
    const statusCell = document.createElement("td");
    const actionCell = document.createElement("td");
    const status = document.createElement("span");

    numberCell.textContent = String(record.token);
    nameCell.className = "patient-name";
    nameCell.textContent = record.name;
    phoneCell.textContent = record.phone;
    status.className = "status status-" + record.status;
    status.textContent = record.status;
    statusCell.appendChild(status);

    if (record.status === "waiting") {
      const cancelButton = document.createElement("button");
      cancelButton.className = "button button-secondary button-small";
      cancelButton.type = "button";
      cancelButton.textContent = "Cancel";
      cancelButton.disabled = !storageReady;
      cancelButton.setAttribute("aria-label", "Cancel token " + record.token);
      cancelButton.addEventListener("click", function () {
        if (!storageReady) {
          showMessage("Queue actions are disabled because saved data could not be read.", "error");
          return;
        }
        const result = clinic.cancel(record.token);
        if (!result.ok) {
          showMessage(result.error, "error");
          return;
        }

        completeAction("Token " + record.token + " was cancelled.");
      });
      actionCell.appendChild(cancelButton);
    } else {
      actionCell.textContent = "—";
    }

    row.appendChild(numberCell);
    row.appendChild(nameCell);
    row.appendChild(phoneCell);
    row.appendChild(statusCell);
    row.appendChild(actionCell);
    tokenList.appendChild(row);
  });
}

bookingForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (!storageReady) {
    showMessage("Queue actions are disabled because saved data could not be read.", "error");
    return;
  }

  const result = clinic.book({
    name: nameInput.value,
    phone: phoneInput.value
  });

  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  bookingForm.reset();
  completeAction("Token " + result.token + " was booked.");
  nameInput.focus();
});

callNextButton.addEventListener("click", function () {
  if (!storageReady) {
    showMessage("Queue actions are disabled because saved data could not be read.", "error");
    return;
  }

  const result = clinic.callNext();
  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  completeAction("Now calling token " + result.token + ".");
});

renderTokens();
