# Test Report

## Results

- Backend TypeScript build: passed
- Frontend TypeScript and Vite production build: passed
- Test files: 2 passed
- Tests: 7 passed
- Test command: `npm test`

## Coverage

The suite validates positive ticket counts, rejected zero/negative/fractional/non-numeric counts, seat-capacity limits, exact remaining capacity, and sold-out events.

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
