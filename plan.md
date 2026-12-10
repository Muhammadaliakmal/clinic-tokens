# plan.md: HOW we will build it

## Files
- `index.html`: Contains the clinic page structure, booking form, token list, action controls, and status/message areas. Loads `logic.js` and then `ui.js` with normal script tags.
- `logic.js`: Defines `createClinic` and the token rules. It does not read or modify the page or `localStorage`.
- `ui.js`: Connects page controls to the clinic logic, renders tokens and messages, and saves/restores token data with `localStorage`.
- `tests.html`: Loads the test tool, `logic.js`, and `tests.js` to run the logic tests in a browser. Do not change this file or `test-tool.js`.
- `tests.js`: Contains the provided T1-T8 acceptance tests. Keep those tests unchanged; add focused tests after them when needed.

## Data
- Save the token list as JSON in `localStorage` under one clinic-token key.
- Each record has the shape `{ token, name, phone, status }`, where `status` is `waiting`, `called`, or `cancelled`.
- Keep called and cancelled records so the page can show their statuses and token numbers are never reused. Generate each new token as one greater than the highest existing token, or 1 when there are no records.
- Compare phone values exactly as entered when checking for another waiting token; do not normalize punctuation or formatting.
- Count `waiting` and `called` records toward the daily limit. `cancelled` records do not count.

## Functions
- `createClinic({ limit, tokens })`: Creates a clinic instance; use a limit of 20 when none is provided and use the provided saved tokens as initial state.
- `book({ name, phone })`: Applies R1-R3; refuses missing details, a phone number that already has a waiting token, or a full daily limit. Accepted bookings receive the next token number.
- `cancel(token)`: Applies R4; changes only a waiting token to `cancelled`, otherwise refuses without changing state.
- `callNext()`: Applies R5; changes the lowest-numbered waiting token to `called`, or refuses if none are waiting.
- `getTokens()`: Returns the token records and statuses for display and persistence.
- `ui.js` handlers: Apply R6 by displaying returned errors and empty-queue messages without persisting or rendering a successful state change after refusal; apply R7 by loading on page startup and saving after accepted actions.

## How we will test
- Open `tests.html` in a browser and run the unchanged acceptance tests T1-T8 against `logic.js`.
- Add focused tests after T8 for missing booking details, rebooking after a previous token is called or cancelled, called-patient limit counting, invalid cancellation, and unchanged state after refused actions.
- Manually use the page to book, cancel, and call patients; refresh and confirm that records, statuses, and the next token number are retained.
- Check that patient-provided values are inserted as text rather than interpreted as HTML.
