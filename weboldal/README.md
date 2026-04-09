# ONYXIA ESPORT (CS2)

FACEIT-like competitive platform (monorepo):

- `client/` React + Vite + TypeScript
- `server/` Node.js + Express + TypeScript + Socket.io
- `prisma/` PostgreSQL Prisma schema

## Quick start (local dev)

1. Copy env:
   - `server/.env.example` → `server/.env`
2. Start Postgres (Docker):
   - `docker compose up -d db`
3. Install deps:
   - `npm install`
4. Create schema + seed:
   - `npm -w server run db:push`
   - `npm -w server run db:seed`
5. Run dev:
   - `npm run dev`

Client: http://localhost:5173  
API: http://localhost:4000/api  

## Docker (prod-ish)

- `docker compose up --build`
- Client: http://localhost:3000
- API: http://localhost:4000/api

## Backend tests

- `npm -w server run test`
