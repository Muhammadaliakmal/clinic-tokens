function createClinic(options) {
  const settings = options || {};
  const limit = settings.limit == null ? 20 : settings.limit;
  const tokens = Array.isArray(settings.tokens)
    ? settings.tokens.map(function (record) {
        return {
          token: record.token,
          name: record.name,
          phone: record.phone,
          status: record.status
        };
      })
    : [];

  function getTokens() {
    return tokens.map(function (record) {
      return {
        token: record.token,
        name: record.name,
        phone: record.phone,
        status: record.status
      };
    });
  }

  function book(details) {
    const patient = details || {};
    const name = typeof patient.name === "string" ? patient.name : "";
    const phone = typeof patient.phone === "string" ? patient.phone : "";

    if (!name.trim() || !phone.trim()) {
      return { ok: false, error: "Name and phone number are required." };
    }

    let activeCount = 0;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].status === "waiting") {
        if (tokens[i].phone === phone) {
          return { ok: false, error: "This phone number already has a waiting token." };
        }
        activeCount++;
      } else if (tokens[i].status === "called") {
        activeCount++;
      }
    }

    if (activeCount >= limit) {
      return { ok: false, error: "The daily patient limit has been reached." };
    }

    let nextToken = 1;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].token >= nextToken) {
        nextToken = tokens[i].token + 1;
      }
    }

    tokens.push({
      token: nextToken,
      name: name,
      phone: phone,
      status: "waiting"
    });

    return { ok: true, token: nextToken };
  }

  function cancel(token) {
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].token === token) {
        if (tokens[i].status !== "waiting") {
          return { ok: false, error: "Only waiting tokens can be cancelled." };
        }

        tokens[i].status = "cancelled";
        return { ok: true };
      }
    }

    return { ok: false, error: "Token was not found." };
  }

  function callNext() {
    let next = null;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].status === "waiting" && (next === null || tokens[i].token < next.token)) {
        next = tokens[i];
      }
    }

    if (next === null) {
      return { ok: false, error: "No patients are waiting to be called." };
    }

    next.status = "called";
    return { ok: true, token: next.token };
  }

  return {
    book: book,
    cancel: cancel,
    callNext: callNext,
    getTokens: getTokens
  };
}
