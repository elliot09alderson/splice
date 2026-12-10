# Splice

Fintech-grade tracking for personal loans.

Splice is a small two-panel web app for tracking money lent to friends/family: who owes what, monthly interest, due dates, repayments, and late fees — with a borrower-facing dashboard and an admin panel.

## Stack

- **Client:** React 19 + Vite, Tailwind CSS v4, React Router, Axios, lucide-react icons, jsPDF for statements. PWA-enabled (installable, offline app shell).
- **Server:** Express + MongoDB (Mongoose), JWT auth, bcrypt-hashed PINs.

## Features

- Login with phone number + 6-digit PIN (admin or borrower role)
- Borrower dashboard: outstanding principal, monthly interest rate, upcoming EMI/interest due, last 5 transactions, downloadable PDF statement
- Admin panel: overview KPIs, borrower list, per-borrower settings (interest rate, billing day, PIN reset), transaction recording (disbursement / repayment / interest charge / late fee with reason), and payment-status tracking with an automatic 10% late fee

## Development

```bash
# Server (http://localhost:4000)
cd server
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, seed admin credentials
npm install
npm run seed:admin
npm run dev

# Client (http://localhost:5173)
cd client
npm install
npm run dev
```

The client dev server proxies `/api` requests to `http://localhost:4000`.
