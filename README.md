# Eventora Event Ticket Booking System

Eventora is the product name for this assessment implementation; the assessment does not prescribe a product name.

A full-stack event discovery and ticket booking application built with React, TypeScript, Express, MongoDB, and JWT authentication.

## Features

- User registration and login
- JWT-protected event and booking APIs
- Upcoming-event discovery
- Search by name, venue, category, date range, and price range
- Conditional seat reservation, booking cancellation, and seat restoration
- My Bookings view
- Admin event creation, update, deletion, and seat addition
- Responsive SPA UI

## Technology

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, TypeScript, Express
- Database: MongoDB with Mongoose
- Authentication: JWT and bcrypt
- Tests: Vitest

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB local instance or MongoDB Atlas

## Backend setup

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Set `MONGO_URI` to a valid MongoDB connection string and set a strong `JWT_SECRET`.

The API runs at `http://localhost:5000`.

To insert the four upcoming sample events into MongoDB, run this once from the `server` directory. The operation is safe to repeat and will not reset existing seat counts:

```bash
npm run seed
```

### Enable admin features

1. Register your account in the app first.
2. From the `server` directory, promote that account using its registered email:

   ```bash
   npm run make-admin -- --email you@example.com
   ```

3. Log out and sign in again. The Admin navigation and event create, edit, delete, and seat-management controls will then be available.

This local operator command only promotes an existing account; public registration cannot assign the admin role.

## Frontend setup

```bash
cd client
npm install
npm run dev
```

The application runs at `http://localhost:5173`. Set `VITE_API_URL` in `client/.env` if the API URL differs from `http://localhost:5000/api`.

## API

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/events` | Admin |
| GET | `/api/events` | Authenticated |
| GET | `/api/events/search` | Authenticated |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/book` | Authenticated |
| POST | `/api/events/:id/add-seats` | Admin |
| GET | `/api/bookings/me` | Authenticated |
| POST | `/api/bookings/:id/cancel` | Booking owner |

## Testing

```bash
cd server
npm test
npm run test:coverage
npm run build
```

The 45 automated tests cover authentication, event management/search, booking, cancellation, seat management, and ticket validation. The measured server source coverage is recorded in [TEST_REPORT.md](TEST_REPORT.md). Tests mock database models for repeatable API checks; a separate local MongoDB workflow is also documented there.

## Screenshots

![Eventora home page](docs/home-page.png)

![Authentication page](docs/auth-page.png)

![Event dashboard](docs/events-page.png)

![Admin event management](docs/admin-events-page.png)

![My bookings](docs/bookings-page.png)

```bash
cd client
npm run build
```

## My AI Usage

I used GitHub Copilot through the Copilot SDK in VS Code while working on this assessment. I asked it to help investigate TypeScript/Mongoose issues, implement and refine the React and Express application, debug event search and booking flows, add validation tests, and prepare setup and submission documentation.

Copilot helped speed up scaffolding and debugging, but suggestions needed iteration and verification against the requirements. Builds, linting, the focused test suite, and key local workflows were run to check the resulting changes.

The assessment requires the exact, unedited chat history for every AI session in `prompts/`. The currently available [Copilot-SDK-transcript.json](prompts/Copilot-SDK-transcript.json) is only an incomplete session snapshot, not a complete export.

## Submission

The assessment accepts either a public Git repository link or a Git bundle. Before submitting, add the complete, exact AI session exports, commit all final changes, and use the fresh bundle commands below from the repository root:

```bash
git bundle create Eventora.bundle --all
git bundle verify Eventora.bundle
```

Upload the newly created and verified bundle to the assessment portal. Do not upload an older bundle because it will not include uncommitted changes.
