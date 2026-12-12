# Eventora Event Ticket Booking System

Eventora is the product name for this assessment implementation; the assessment does not prescribe a product name.

A full-stack event discovery and ticket booking application built with React, TypeScript, Express, MongoDB, and JWT authentication.

## Features

- User registration and login
- JWT-protected event and booking APIs
- Upcoming-event discovery
- Search by name, venue, category, date range, and price range
- Atomic seat reservation and cancellation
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

To insert the four upcoming sample events into MongoDB, run `npm run seed` once from the `server` directory. The operation is safe to repeat and will not reset existing seat counts.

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
npm run build
```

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

This project used GitHub Copilot through the Copilot SDK in VS Code as an AI coding assistant. It was used to analyze the assessment, fix Mongoose and TypeScript issues, build the React interface, write validation tests, and prepare documentation.

AI suggestions were reviewed and applied selectively. The resulting application was validated with TypeScript builds and Vitest. AI was helpful for identifying repetitive implementation gaps, route mismatches, and compile errors, but database behavior, validation decisions, and final UI choices were checked against the assessment requirements.

The available chat-context transcript is stored in [`prompts/Copilot-SDK-transcript.json`](prompts/Copilot-SDK-transcript.json). It includes redactions for local paths, personal emails, and temporary test credentials.
