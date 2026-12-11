const STORAGE_KEY = "clinic-tokens";
const messageElement = document.getElementById("message");
const bookingForm = document.getElementById("booking-form");
const nameInput = document.getElementById("patient-name");
const phoneInput = document.getElementById("patient-phone");
const callNextButton = document.getElementById("call-next");
const patientArrivedButton = document.getElementById("patient-arrived");
const tokenList = document.getElementById("token-list");
const nextTokenElement = document.getElementById("next-token");
const waitingCountElement = document.getElementById("waiting-count");
const activeCallStatusElement = document.getElementById("active-call-status");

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
    && (record.status === "waiting" || record.status === "called" || record.status === "cancelled")
    && (record.queueOrder === undefined
      || (Number.isSafeInteger(record.queueOrder) && record.queueOrder > 0));
}

function isValidActiveCall(record) {
  return record !== null
    && typeof record === "object"
    && Number.isSafeInteger(record.token)
    && record.token > 0
    && Number.isSafeInteger(record.calledAt)
    && record.calledAt > 0;
}

function invalidSavedState(message) {
  return { ok: false, tokens: [], activeCall: null, message: message };
}

function loadSavedState() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return invalidSavedState("Browser storage is unavailable. Queue actions are disabled.");
  }

  if (serialized === null) {
    return { ok: true, tokens: [], activeCall: null };
  }

  let savedData;
  try {
    savedData = JSON.parse(serialized);
  } catch (error) {
    return invalidSavedState("Saved queue data could not be read. Existing data was left unchanged.");
  }

  let savedTokens;
  let savedActiveCall = null;
  if (Array.isArray(savedData)) {
    savedTokens = savedData;
  } else if (savedData !== null
    && typeof savedData === "object"
    && savedData.version === 2
    && Array.isArray(savedData.tokens)
    && (savedData.activeCall === null || isValidActiveCall(savedData.activeCall))) {
    savedTokens = savedData.tokens;
    savedActiveCall = savedData.activeCall;
  } else {
    return invalidSavedState("Saved queue data is invalid. Existing data was left unchanged.");
  }

  if (!savedTokens.every(isValidSavedToken)) {
    return invalidSavedState("Saved queue data is invalid. Existing data was left unchanged.");
  }

  if (savedActiveCall && !savedTokens.some(function (record) {
    return record.token === savedActiveCall.token && record.status === "called";
  })) {
    return invalidSavedState("Saved active call is invalid. Existing data was left unchanged.");
  }

  return { ok: true, tokens: savedTokens, activeCall: savedActiveCall };
}

const savedState = loadSavedState();
const clinic = createClinic({ tokens: savedState.tokens });
let storageReady = savedState.ok;
let activeCall = savedState.activeCall;
let callTimeout = null;
let countdownInterval = null;

if (savedState.message) {
  showMessage(savedState.message, "error");
  bookingForm.querySelectorAll("input, button").forEach(function (control) {
    control.disabled = true;
  });
  callNextButton.disabled = true;
}

function updateActiveCallUI() {
  if (activeCall) {
    const remaining = Math.max(0, activeCall.calledAt + 20000 - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    activeCallStatusElement.textContent = "Waiting for token " + activeCall.token
      + " response. " + seconds + " seconds remaining.";
    patientArrivedButton.hidden = false;
  } else {
    activeCallStatusElement.textContent = "No patient is currently awaiting a response.";
    patientArrivedButton.hidden = true;
  }

  callNextButton.disabled = !storageReady || activeCall !== null;
  patientArrivedButton.disabled = !storageReady || activeCall === null;
}

function clearResponseTimer() {
  if (callTimeout !== null) {
    window.clearTimeout(callTimeout);
    callTimeout = null;
  }
  if (countdownInterval !== null) {
    window.clearInterval(countdownInterval);
    countdownInterval = null;
  }
}

function startResponseTimer() {
  clearResponseTimer();
  updateActiveCallUI();
  if (!activeCall) {
    return;
  }

  const token = activeCall.token;
  const remaining = Math.max(0, activeCall.calledAt + 20000 - Date.now());
  if (remaining === 0) {
    handleNoResponse(token);
    return;
  }

  callTimeout = window.setTimeout(function () {
    handleNoResponse(token);
  }, remaining);
  countdownInterval = window.setInterval(updateActiveCallUI, 1000);
}

function saveTokens() {
  const serialized = JSON.stringify({
    version: 2,
    tokens: clinic.getTokens(),
    activeCall: activeCall
  });
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch (error) {
    return false;
  }
}

function completeAction(successMessage) {
  renderTokens();
  updateActiveCallUI();
  if (!saveTokens()) {
    showMessage(successMessage + " Browser storage could not save the queue; refreshing may lose this change.", "error");
    return;
  }
  showMessage(successMessage, "success");
}

function renderTokens() {
  const tokens = clinic.getTokens().sort(function (a, b) {
    return a.queueOrder - b.queueOrder || a.token - b.token;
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
  if (activeCall) {
    showMessage("Mark the current patient as arrived or wait for the response timer.", "error");
    return;
  }

  const result = clinic.callNext();
  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  activeCall = { token: result.token, calledAt: Date.now() };
  completeAction("Now calling token " + result.token + ".");
  startResponseTimer();
});

patientArrivedButton.addEventListener("click", function () {
  if (!storageReady) {
    showMessage("Queue actions are disabled because saved data could not be read.", "error");
    return;
  }
  if (!activeCall) {
    return;
  }

  const token = activeCall.token;
  clearResponseTimer();
  activeCall = null;
  updateActiveCallUI();
  if (!saveTokens()) {
    showMessage("Token " + token + " was marked arrived, but browser storage could not save the queue.", "error");
    return;
  }
  showMessage("Patient for token " + token + " has arrived.", "success");
});

function handleNoResponse(token) {
  if (!activeCall || activeCall.token !== token) {
    return;
  }

  clearResponseTimer();
  const result = clinic.requeue(token);
  if (!result.ok) {
    activeCall = null;
    renderTokens();
    updateActiveCallUI();
    if (!saveTokens()) {
      showMessage(result.error + " Browser storage could not save the queue.", "error");
      return;
    }
    showMessage(result.error, "error");
    return;
  }

  activeCall = null;
  let message = "Token " + token + " did not respond and was moved to the end of the queue.";
  const anotherWaiting = clinic.getTokens().some(function (record) {
    return record.status === "waiting" && record.token !== token;
  });

  if (anotherWaiting) {
    const next = clinic.callNext();
    if (next.ok) {
      activeCall = { token: next.token, calledAt: Date.now() };
      message += " Now calling token " + next.token + ".";
    } else {
      message = next.error;
    }
  } else {
    message += " No other patients are waiting.";
  }

  renderTokens();
  updateActiveCallUI();
  const saved = saveTokens();
  if (activeCall) {
    startResponseTimer();
  }
  if (!saved) {
    showMessage(message + " Browser storage could not save the queue; refreshing may lose this change.", "error");
    return;
  }
  showMessage(message, "success");
}

renderTokens();
updateActiveCallUI();
if (activeCall) {
  startResponseTimer();
}
