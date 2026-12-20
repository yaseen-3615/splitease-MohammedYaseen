# SplitEasy

Shared expense management SaaS application for roommates, trips, households, and small groups. Built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **MongoDB Atlas (Mongoose)** using integer paise (`amountPaise`) monetary arithmetic.

## Architecture

- **Frontend (`src/`)**: React 19, Vite, Tailwind CSS v4, React Router DOM, Lucide React. Authenticates via Bearer JWT stored in `sessionStorage`, restores sessions on reload via `GET /api/auth/me`, and consumes group-scoped REST APIs.
- **Backend (`server/`)**: Express 5 REST API with Mongoose ODM, `bcryptjs` (cost 12), `jsonwebtoken`, `helmet`, strict CORS allowlist, in-memory auth rate limiting, structured JSON request logging, and graceful shutdown.
- **Database (MongoDB Atlas)**: `User`, `Group`, `Expense`, and isolated `LegacyExpense` / `Person` collections.

## Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- A MongoDB Atlas cluster (or connection string)

## Local Installation

```powershell
# 1. Install frontend dependencies
npm install

# 2. Install backend dependencies
npm --prefix server install
```

## Environment Setup

### Backend (`server/.env`)

```powershell
Copy-Item server\.env.example server\.env
```

Configure `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/spliteasy?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

### Frontend (`.env`)

```powershell
Copy-Item .env.example .env
```

Configure `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

## Running Locally

```powershell
# Start backend Express API (http://localhost:5000)
npm --prefix server run dev

# Start frontend Vite dev server (http://localhost:5173)
npm run dev
```

## Production Build

```powershell
# Build frontend static bundle into dist/
npm run build

# Start backend in production mode
npm --prefix server start
```

## Testing & Verification Commands

```powershell
# Static analysis (Oxlint)
npm run lint

# Production Vite build check
npm run build

# Dependency vulnerability audit
npm audit --omit=dev
npm --prefix server audit --omit=dev
```

## Security

Never commit `.env`, `server/.env`, JWT secrets, or MongoDB credentials. See [SECURITY.md](./SECURITY.md) and [DEPLOYMENT.md](./DEPLOYMENT.md) for operational details.
