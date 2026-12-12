# SplitEasy

Shared and daily expense tracker built with **React (Vite + Tailwind CSS)**, **Express**, and **MongoDB Atlas (Mongoose)**.

## Features

- Add and remove people (`GET`, `POST`, `DELETE /api/people`) — removing a person also deletes their expenses.
- Add, list, edit, and delete expenses (`GET`, `POST`, `PUT`, `DELETE /api/expenses`) sorted newest first by date.
- Real-time balances, summary cards, and suggested minimum-transfer settlements calculated using integer paise.
- Loading indicator and clear error message with a Retry button if the backend server is offline.
- Profile & UPI ID / QR code settings page (`/settings`).

## Project Structure

```text
├── src/                  # React frontend (Vite)
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── pages/
│   ├── services/api.js   # API client for /api/people & /api/expenses
│   └── utils/
└── server/               # Express + Mongoose backend
    ├── config/database.js
    ├── controllers/
    ├── middleware/
    ├── models/           # Person & Expense models
    ├── routes/
    ├── server.js
    └── .env.example
```

## Setup & Running Locally

### 1. Backend (Express + MongoDB Atlas)

```powershell
# Copy the example env file and add your MongoDB Atlas URI
Copy-Item server\.env.example server\.env

# Install backend dependencies (if not already installed)
npm --prefix server install

# Start the Express server (http://localhost:5000)
npm --prefix server run dev
```

Inside `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/spliteasy?retryWrites=true&w=majority
```

### 2. Frontend (React + Vite)

```powershell
# Optional: copy .env.example to .env to customize VITE_API_URL
Copy-Item .env.example .env

# Install frontend dependencies
npm install

# Start the Vite dev server (http://localhost:5173)
npm run dev
```

## REST API Routes

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| `GET` | `/api/people` | List all people | `200` |
| `POST` | `/api/people` | Add a person (`{ "name": "Aman" }`). Rejects duplicates. | `201` |
| `DELETE` | `/api/people/:id` | Remove a person and their expenses | `200` |
| `GET` | `/api/expenses` | List all expenses, newest first | `200` |
| `POST` | `/api/expenses` | Add an expense (`{ "description": "Dinner", "amount": 900, "paidBy": "Aman" }`) | `201` |
| `PUT` | `/api/expenses/:id` | Edit an expense | `200` |
| `DELETE` | `/api/expenses/:id` | Delete an expense | `200` |

Bad input returns `400` and missing IDs return `404` with clear JSON error messages.

## Security Note

Never commit `server/.env` or `.env`. Both are ignored in `.gitignore`.
