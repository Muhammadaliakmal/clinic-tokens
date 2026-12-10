# tasks.md: small steps in order

- [ ] Task 1 (R1): Implement booking validation and sequential token numbering in `logic.js`. Check: T1 and T2 pass; missing name or phone is refused without creating a token.
- [ ] Task 2 (R2, R3): Enforce one waiting token per phone number and the default daily limit of 20; called tokens count and cancelled tokens do not. Check: T3 and T4 pass, and focused checks confirm the limit behavior after calling and cancelling.
- [ ] Task 3 (R4): Allow cancellation only for waiting tokens and retain cancelled records without reusing their numbers. Check: T5 and T6 pass; cancelling an unknown or non-waiting token is refused without changing data.
- [ ] Task 4 (R5): Implement calling the lowest-numbered waiting token and mark it called. Check: T7 passes; verify the next waiting token is selected after a cancellation.
- [ ] Task 5 (R6): Show clear messages for refused actions and an empty waiting queue, without changing token data. Check: T8 passes; focused refusal checks confirm the data is unchanged.
- [ ] Task 6 (R7): Save and restore token data across page refreshes using `localStorage` in `ui.js`. Check: book, cancel, and call tokens, refresh the page, and confirm the records and statuses remain correct.
- [ ] Task 7 (R1-R7): Connect the page controls to `logic.js` and run the complete provided acceptance suite. Check: T1 through T8 pass and booking, cancellation, calling, statuses, and error messages work in the browser.
