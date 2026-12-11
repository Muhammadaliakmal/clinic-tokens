const messageElement = document.getElementById("message");
const bookingForm = document.getElementById("booking-form");
const nameInput = document.getElementById("patient-name");
const phoneInput = document.getElementById("patient-phone");
const callNextButton = document.getElementById("call-next");
const tokenList = document.getElementById("token-list");
const nextTokenElement = document.getElementById("next-token");
const waitingCountElement = document.getElementById("waiting-count");
const clinic = createClinic({});

function showMessage(message, kind) {
  messageElement.textContent = message;
  messageElement.dataset.kind = kind;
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
      cancelButton.setAttribute("aria-label", "Cancel token " + record.token);
      cancelButton.addEventListener("click", function () {
        const result = clinic.cancel(record.token);
        if (!result.ok) {
          showMessage(result.error, "error");
          return;
        }

        renderTokens();
        showMessage("Token " + record.token + " was cancelled.", "success");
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
  const result = clinic.book({
    name: nameInput.value,
    phone: phoneInput.value
  });

  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  bookingForm.reset();
  renderTokens();
  showMessage("Token " + result.token + " was booked.", "success");
  nameInput.focus();
});

callNextButton.addEventListener("click", function () {
  const result = clinic.callNext();
  if (!result.ok) {
    showMessage(result.error, "error");
    return;
  }

  renderTokens();
  showMessage("Now calling token " + result.token + ".", "success");
});

renderTokens();
