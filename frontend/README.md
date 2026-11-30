# CivicPulse frontend

React, TypeScript, Vite, and Tailwind CSS client for the CivicPulse backend.

## Run locally

1. Use Node.js 20 or newer.
2. From this directory, run `npm install`.
3. Optionally create `.env.local` and set `VITE_API_BASE_URL` (defaults to `http://localhost:4000/api/v1`).
4. Run `npm run dev` and open the URL printed by Vite.

`npm run build` performs the TypeScript check and creates a production bundle in `dist/`.
Authentication uses an in-memory access token and the backend's HTTP-only refresh cookie.
The map uses OpenStreetMap tiles. Photo upload is not yet available; reports can include an HTTPS image URL.
