// The 8 given tests. Do not change them. Add your own at the bottom.
function p(n) { return { name: "Patient " + n, phone: "0300-" + n }; }
function clinic(n) { const c = createClinic({ limit: 3 }); for (let i = 1; i <= n; i++) accepted(c.book(p(i)), "Booking " + i); return c; }
function statusOf(c, token) { const t = c.getTokens().find(x => x.token === token); return t ? t.status : "missing"; }

test("T1 (R1) The first patient gets token 1", () => {
  const r = clinic(0).book(p(1)); accepted(r); equal(r.token, 1, "Token");
});
test("T2 (R1) The second patient gets token 2", () => {
  const r = clinic(1).book(p(2)); accepted(r); equal(r.token, 2, "Token");
});
test("T3 (R2) The same phone cannot have two waiting tokens", () => {
  const c = clinic(1); refused(c.book(p(1))); equal(c.getTokens().length, 1, "Number of tokens");
});
test("T4 (R3) With a limit of 3, the fourth booking is refused", () => {
  const c = clinic(3); refused(c.book(p(4))); equal(c.getTokens().length, 3, "Number of tokens");
});
test("T5 (R4) Token 2 can be cancelled", () => {
  const c = clinic(3); accepted(c.cancel(2)); equal(statusOf(c, 2), "cancelled", "Status");
});
test("T6 (R3, R4) After token 2 is cancelled, the next booking gets token 4, not 2", () => {
  const c = clinic(3); refused(c.book(p(4)), "Booking when full"); c.cancel(2); const r = c.book(p(4)); accepted(r); equal(r.token, 4, "Token");
});
test("T7 (R5) Call next picks the lowest waiting token", () => {
  const c = clinic(3); c.cancel(1); const r = c.callNext(); accepted(r); equal(r.token, 2, "Token"); equal(statusOf(c, 2), "called", "Status");
});
test("T8 (R6) Nobody waiting gives a clear message", () => {
  refused(clinic(0).callNext());
});

// MY TESTS (write these after the client change)
test("T9 (R1) Missing name is refused without creating a token", () => {
  const c = createClinic({ limit: 3 });
  const before = c.getTokens();
  refused(c.book({ name: "   ", phone: "0300-9" }));
  equal(c.getTokens().length, before.length, "Number of tokens");
});
test("T10 (R1) Missing phone is refused without creating a token", () => {
  const c = createClinic({ limit: 3 });
  const before = c.getTokens();
  refused(c.book({ name: "Patient 9", phone: "" }));
  equal(c.getTokens().length, before.length, "Number of tokens");
});
test("T11 (R2) A called token does not prevent the same phone from booking again", () => {
  const c = createClinic({
    tokens: [{ token: 1, name: "Patient 1", phone: "0300-1", status: "called" }]
  });
  const r = c.book(p(1));
  accepted(r);
  equal(r.token, 2, "Token");
});
test("T12 (R3) Called tokens count toward the daily limit", () => {
  const c = createClinic({
    limit: 2,
    tokens: [
      { token: 1, name: "Patient 1", phone: "0300-1", status: "called" },
      { token: 2, name: "Patient 2", phone: "0300-2", status: "waiting" }
    ]
  });
  const before = c.getTokens().length;
  refused(c.book(p(3)));
  equal(c.getTokens().length, before, "Number of tokens");
});
test("T13 (R3) Cancelled tokens do not count toward the daily limit", () => {
  const c = createClinic({
    limit: 2,
    tokens: [
      { token: 1, name: "Patient 1", phone: "0300-1", status: "waiting" },
      { token: 2, name: "Patient 2", phone: "0300-2", status: "cancelled" }
    ]
  });
  const r = c.book(p(3));
  accepted(r);
  equal(r.token, 3, "Token");
});
test("T14 (R3) The default daily limit is 20", () => {
  const c = createClinic({});
  for (let i = 1; i <= 20; i++) {
    accepted(c.book(p(i)));
  }
  refused(c.book(p(21)));
  equal(c.getTokens().length, 20, "Number of tokens");
});
test("T15 (R4) Cancelling an unknown token is refused without changing data", () => {
  const c = clinic(1);
  const before = JSON.stringify(c.getTokens());
  refused(c.cancel(99));
  equal(JSON.stringify(c.getTokens()), before, "Tokens after refused cancellation");
});
test("T16 (R4) Cancelling a called token is refused without changing data", () => {
  const c = createClinic({
    tokens: [{ token: 1, name: "Patient 1", phone: "0300-1", status: "called" }]
  });
  const before = JSON.stringify(c.getTokens());
  refused(c.cancel(1));
  equal(JSON.stringify(c.getTokens()), before, "Tokens after refused cancellation");
});
test("T17 (R4) A cancelled token cannot be cancelled again", () => {
  const c = createClinic({
    tokens: [{ token: 1, name: "Patient 1", phone: "0300-1", status: "cancelled" }]
  });
  const before = JSON.stringify(c.getTokens());
  refused(c.cancel(1));
  equal(JSON.stringify(c.getTokens()), before, "Tokens after refused cancellation");
});
test("T18 (R5) Calling next selects each remaining token in order", () => {
  const c = clinic(3);
  const first = c.callNext();
  accepted(first);
  equal(first.token, 1, "First called token");
  equal(statusOf(c, 1), "called", "First token status");
  const second = c.callNext();
  accepted(second);
  equal(second.token, 2, "Second called token");
  equal(statusOf(c, 2), "called", "Second token status");
});
test("T19 (R8) Requeueing a called token keeps its number and moves it to the queue tail", () => {
  const c = clinic(3);
  accepted(c.callNext());
  accepted(c.requeue(1));
  equal(statusOf(c, 1), "waiting", "Requeued token status");
  equal(c.getTokens().map(x => x.token).join(","), "2,3,1", "Queue order");
  const restored = createClinic({ tokens: c.getTokens() });
  const next = restored.callNext();
  accepted(next);
  equal(next.token, 2, "Next called token");
  equal(statusOf(restored, 1), "waiting", "Original token number remains in queue");
});
test("T20 (R8) A waiting token cannot be requeued", () => {
  const c = clinic(1);
  const before = JSON.stringify(c.getTokens());
  refused(c.requeue(1));
  equal(JSON.stringify(c.getTokens()), before, "Tokens after refused requeue");
});
test("T21 (R5) Initial queue order uses the lowest token number", () => {
  const c = createClinic({
    tokens: [
      { token: 3, name: "Patient 3", phone: "0300-3", status: "waiting" },
      { token: 1, name: "Patient 1", phone: "0300-1", status: "waiting" },
      { token: 2, name: "Patient 2", phone: "0300-2", status: "waiting" }
    ]
  });
  const next = c.callNext();
  accepted(next);
  equal(next.token, 1, "First called token");
});
