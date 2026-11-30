# CivicPulse backend

TypeScript/Express REST API for the functional requirements in `../docs/requirements/fr.md`.
The backend uses MongoDB/Mongoose, JWT access tokens with rotating refresh tokens, role-based
authorization, and Socket.IO notifications.

## Run locally

1. Use Node.js 20 or newer and a MongoDB instance.
2. From this directory, run `npm install`.
3. Copy `.env.example` to `.env` and set both JWT secrets to independent random values of at least
   32 characters. Set `MONGODB_URI` to the local MongoDB connection string.
4. Run `npm run dev`. The API listens on port 4000 by default.

Run `npm run build`, `npm test`, and `npm start` for the production build. `/healthz` reports API
and MongoDB readiness; `/api-docs` serves the OpenAPI/Swagger UI.

## API areas

- `/api/v1/auth`: citizen registration, login, refresh-token rotation, logout.
- `/api/v1/users`: own profile and administrator user/role management.
- `/api/v1/reports`: reporting, filtering, geospatial search, status workflow, assignments,
  potential duplicate review, and withdrawal requests.
- `/api/v1/departments`: department listing and administrator management.
- `/api/v1/notifications`: persisted notification history and read status.
- `/api/v1/analytics`: administrator dashboard aggregates and report trends.
- `/api/v1/audit`: administrator-only activity history.

Protected REST endpoints use `Authorization: Bearer <access-token>`. Refresh tokens are stored in
an HTTP-only cookie and rotated when `/auth/refresh` is called. Socket.IO clients authenticate
with `{ auth: { token: "<access-token>" } }`; user notifications are emitted as
`notification:new` and also persisted for later retrieval.

Report locations use `[longitude, latitude]` coordinates. Report `imageUrls` must be HTTPS URLs;
binary upload and object-storage configuration are intentionally not included yet.

## Scope intentionally deferred

This backend does not configure AWS/S3, Redis, Docker, CI/CD, Terraform, or cloud deployment.
