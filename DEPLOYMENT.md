# SplitEasy — Production Deployment Guide

## Recommended Hosting Architecture

- **Frontend:** Vercel (Vite static SPA with edge CDN, HTTPS, and `vercel.json` SPA rewrites + security headers)
- **Backend:** Render Web Service (`render.yaml` targeting `server/`, HTTPS reverse proxy, `/api/health` readiness check)
- **Database:** MongoDB Atlas (managed TLS cluster with automated backups)

## 1. MongoDB Atlas Setup Checklist

- [ ] **Database User:** Create a dedicated least-privilege application user with `readWrite` on the `spliteasy` database only (not Atlas Project Owner/Admin).
- [ ] **Network Access:** Restrict IP Access List to your Render outbound IPs (avoid leaving `0.0.0.0/0` open permanently unless required by dynamic free-tier egress, and document that risk).
- [ ] **TLS Connectivity:** Enforce TLS/SSL (`mongodb+srv://` enforces TLS by default).
- [ ] **Automated Backups:** Enable continuous/scheduled cloud backups with at least 7-day retention on production tiers.
- [ ] **Recovery Procedure:** Test restoring a snapshot to a staging cluster before relying on backups in an incident.
- [ ] **Monitoring & Alerts:** Enable Atlas alerts for connection spikes, CPU/disk > 80%, and replication lag.

## 2. Backend Deployment (Render)

The repository includes [render.yaml](./render.yaml) configured for `rootDir: server`.

1. Connect the repository in Render and create a Web Service (or Blueprint using `render.yaml`).
2. Confirm build and start settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set required environment variables in the Render dashboard (never commit values):
   - `NODE_ENV=production`
   - `PORT=10000`
   - `MONGODB_URI=<your_mongodb_atlas_srv_uri>`
   - `JWT_SECRET=<random_secret_at_least_32_characters>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app` (comma-separated if supporting multiple origins)

## 3. Frontend Deployment (Vercel)

The repository includes [vercel.json](./vercel.json) with SPA fallback rewrites and security headers.

1. Import the repository into Vercel (Framework Preset: `Vite`, Output Directory: `dist`).
2. Set environment variable in Vercel Project Settings:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
3. Deploy and note the assigned production `https://` domain.
4. Update `CLIENT_ORIGIN` on Render to match the exact Vercel origin (`https://...`, no trailing slash).

## 4. CORS & HTTPS Verification

- Production Express enforces `CLIENT_ORIGIN` strictly; wildcard `*` is disabled.
- Both Vercel and Render terminate TLS/HTTPS automatically.
- `trust proxy` is enabled (`1` hop) in production so `req.ip` and rate limiting use the client IP forwarded by Render.

## 5. Health Check & Monitoring

Poll `GET https://<your-render-service>.onrender.com/api/health`:
- **200 OK**: `{ "status": "ok", "database": "connected", ... }`
- **503 Service Unavailable**: `{ "status": "degraded", "database": "disconnected", ... }`

## 6. Post-Deployment Verification & Rollback

1. Verify `GET /api/health` returns `200` with `"database": "connected"`.
2. Open the Vercel URL, register a test user, create a group, add/edit/delete an expense, refresh, and clean up the test account.
3. **Rollback:** Use Vercel's instant previous-deployment promotion for frontend regressions and Render's "Rollback to previous deploy" for backend regressions.
