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

  return {
    book: book,
    getTokens: getTokens
  };
}
