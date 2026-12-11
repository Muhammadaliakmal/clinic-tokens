# spec.md: WHAT we are building

## Goal
Give a small clinic a simple page to manage patient turns, reduce confusion at the desk, and show each patient their place in the queue.

## Features
- Book a patient token using a name and phone number.
- Cancel a waiting token.
- Call the next patient in the queue.
- Display all tokens and their statuses: waiting, called, or cancelled.
- Keep the day's token data after the page is refreshed.

## Rules
- R1: A booking requires a name and phone number. Token numbers start at 1 and increase by 1 for every accepted booking.
- R2: A phone number may have only one waiting token at a time. The same patient may book again after their previous token is called or cancelled.
- R3: The daily limit is 20 patients by default. Called patients count toward the limit; cancelled tokens do not. A booking over the limit is refused.
- R4: Only a waiting token can be cancelled. A cancelled token number is never reused.
- R5: Calling next selects the waiting token with the lowest number and changes its status to called. A patient requeued by R8 goes behind the other waiting patients.
- R6: If an action is refused, or there is nobody waiting to be called, the data does not change and the page displays a clear message.
- R7: Token data remains available after refreshing the page.
- R8: After a patient is called, staff can mark them as arrived. If they are not marked arrived within 20 seconds, return the same token to waiting at the end of the queue and call the next waiting patient. Keep the token number unchanged and preserve the active timer and queue order after refresh. If no other patient is waiting, leave the patient waiting at the end and show a clear message.

## Edge cases
- Missing name or phone number: refuse the booking without changing token data.
- A phone number already attached to a waiting token: refuse another booking for that number.
- Daily limit reached: refuse new bookings; cancelling a token frees a place, but does not free or reuse its token number.
- Cancelling a token that is unknown or not waiting: refuse without changing data.
- Calling next when no tokens are waiting: refuse without changing data.
- After calling or cancelling a token, retain its record and status; subsequent token numbers continue increasing.
- A called patient who is not marked arrived within 20 seconds is requeued with the same token number; other waiting patients remain ahead of them.
- Refreshing during the 20-second response window does not restart or discard the timer.

## Not included
- Login or user accounts.
- SMS or other external notifications.
- Automatic start of a new day or multi-day token history. This version is for one day only.

## Change log
- Version 1: first version
