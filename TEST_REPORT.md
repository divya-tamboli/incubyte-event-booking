# Test Report

## Results

- Backend TypeScript build: passed
- Frontend TypeScript and Vite production build: passed
- Frontend ESLint: passed
- Test files: 2 passed
- Tests: 14 passed
- Test command: `npm test`

## Coverage

The suite validates positive ticket counts, rejected zero/negative/fractional/non-numeric counts, seat-capacity limits, exact remaining capacity, and sold-out events. Authentication API tests cover required fields, minimum password length, normalized registration values, duplicate email handling (including a unique-index race), and login outcomes.

The local MongoDB seed command adds four future-dated sample events idempotently for a ready-to-browse application.

No coverage percentage has been measured. The current 14 tests cover ticket-count validation and selected authentication flows; they do not constitute high coverage of event management, booking persistence, or cancellation behavior.

## Assessment process limitations

- The current commit history contains three commits with Copilot co-author trailers, but does not show a clear test-first Red-Green-Refactor sequence.
- The available Copilot SDK session snapshot is marked truncated and contains only nine captured turns. The assessment requires exact, unedited chat history for every session; complete exports still need to be added to `prompts/`.
- The existing assessment bundle predates the current uncommitted changes. Commit the final work and create and verify a new bundle before uploading.

## Live acceptance workflow

Using the local MongoDB instance and running Express API:

- Registration: passed
- Login and JWT issuance: passed
- Admin promotion and event creation: passed
- Event listing and search: passed
- Event update: passed
- Ticket booking and seat decrement: passed
- Booking cancellation and seat restoration: passed
- Over-capacity rejection: passed
- Protected unauthenticated event endpoint: passed
- Search date range stays restricted to upcoming events: passed
- Browser registration/login, event date filtering, booking, and cancellation: passed
- Admin event management and add-seats dialog: passed
