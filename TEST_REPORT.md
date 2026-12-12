# Test Report

## Results

- Backend TypeScript build: passed
- Frontend TypeScript and Vite production build: passed
- Frontend ESLint: passed
- Test files: 4 passed
- Tests: 45 passed
- Test command: `npm test`
- Coverage command: `npm run test:coverage`

## Coverage

The suite covers authentication, event creation/update/delete/search, admin access, booking, cancellation, seat management, and ticket-count validation. API tests mock database models for isolated behavior checks. A separate local MongoDB acceptance workflow is also recorded below.

The local MongoDB seed command adds four future-dated sample events idempotently for a ready-to-browse application.

Measured with V8 coverage across `server/src/**/*.ts`:

- Statements: 89.28%
- Branches: 89.17%
- Functions: 77.77%
- Lines: 89.04%

## Assessment process limitations

- A new authentication regression test was run red before the duplicate-email race fix and passes green afterward. Earlier feature commits do not all show a test-first Red-Green-Refactor sequence.
- The written assessment asks for exact, unedited AI chat histories. The user reports that the recruiter verbally approved a concise selected summary; `prompts/Copilot-SDK-transcript.json` is labeled as selected and incomplete to reflect that. Confirm the exception with the recruiter if needed.
- The existing assessment bundle predates this readiness pass. Create and verify a fresh bundle after the selected summary is finalized.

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
