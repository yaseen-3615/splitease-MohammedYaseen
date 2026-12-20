# SplitEasy — Security Policy & Architecture

## Authentication Model

- Passwords are hashed using `bcryptjs` with work factor `12` (`server/models/User.js`).
- Login and registration issue signed HMAC-SHA256 JWTs (`jsonwebtoken`) with `sub` and `userId` claims and default `7d` expiration (`server/utils/token.js`).
- `authMiddleware` (`server/middleware/authMiddleware.js`) validates `Authorization: Bearer <token>`, verifies signature and expiration, validates `ObjectId` format, confirms the user still exists in MongoDB, and attaches a sanitized user object to `req.user` (excluding `password`).
- Client-supplied user IDs in request bodies or query parameters are never trusted for identity or ownership.
- `POST /api/auth/register` and `POST /api/auth/login` are protected by an IP rate limiter (`20` requests per `15` minutes per process; `Retry-After` + HTTP `429`). Note: the in-memory limiter is process-local; multi-instance horizontal scaling requires a shared store (e.g., Redis).

## Authorization Model

- All `/api/groups` and `/api/groups/:groupId/expenses` routes require `authMiddleware`.
- Group access requires active membership (`status: 'active'`); non-members receive `404` to prevent group enumeration.
- Admin-only actions (`regenerate invite code`, `remove member`) require `role: 'admin'`.
- Expense updates and deletions are restricted to the expense creator (`createdBy`) or an active group `admin`.
- Former/removed members retain historical attribution in summaries and settlements but lose all group API access and cannot be selected for new expenses.

## Secret & Environment Management

- Backend startup validates `MONGODB_URI` (or `MONGO_URI`), `JWT_SECRET` (minimum `32` chars in `production`), `PORT`, and `CLIENT_ORIGIN` in `production` (`server/config/env.js`).
- Missing required variables cause an immediate safe startup failure without insecure defaults.
- `.env` and `.env.*` (except `!.env.example`) are ignored via `.gitignore`.
- Frontend `VITE_API_URL` is public by design; no backend secrets are ever prefixed with `VITE_`.

## HTTP, CORS & Error Hardening

- `helmet` sets standard security HTTP headers; `x-powered-by` is disabled.
- JSON payloads are capped at `256kb` (`413` on overflow, `400` on malformed JSON).
- Production CORS rejects requests from origins not listed in `CLIENT_ORIGIN` (`403`).
- Stack traces are suppressed outside `NODE_ENV=development`.
- Structured request logs (`server/utils/logger.js`) never record passwords, JWTs, `Authorization` headers, request bodies, or MongoDB URIs.

## Operational Security Checklist

- [ ] `JWT_SECRET` is a cryptographically random string (`>= 32` characters) unique to production.
- [ ] `CLIENT_ORIGIN` is set to the exact HTTPS frontend origin(s).
- [ ] `server/.env` and `.env` are not tracked by Git (`git status` / `git ls-files`).
- [ ] `npm audit --omit=dev` and `npm --prefix server audit --omit=dev` show zero unresolved critical/high vulnerabilities.
- [ ] MongoDB Atlas user uses least-privilege database role and TLS.

## Reporting a Vulnerability

Do not open public issues with exploit details or credentials. Report security concerns privately to the repository maintainer with steps to reproduce and impact assessment.
