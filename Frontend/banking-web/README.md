# filepath: Frontend/banking-web/README.md
# banking-web

React + Vite frontend for the Banking API. Customers register, log in, open EGP
accounts, deposit funds, transfer money by account number, and view transaction
history — plus a dashboard with balance stats, weekly activity charts, and a
recent-activity feed.

## Stack

React 19, TypeScript (strict), Vite, TanStack Query, React Hook Form + Zod,
Tailwind CSS v4, Radix primitives, sonner.

## Develop

```bash
npm install
npm run dev
```

The dev server proxies `/api/*` to the backend. Default target is
`http://localhost:8080` (the port used by the repo's `docker-compose.yml`).
If you run the API with `dotnet run` instead, point the proxy at it:

```bash
VITE_DEV_API_TARGET=http://localhost:5026 npm run dev
# or the HTTPS profile (dev cert is untrusted; the proxy sets secure: false)
VITE_DEV_API_TARGET=https://localhost:7173 npm run dev
```

## Build

```bash
npm run build      # tsc -b && vite build -> dist/
npm run typecheck  # type-check only
npm run preview    # serve the production build locally
```

## Docker

The frontend is part of the repo's `docker-compose.yml` (`web` service, nginx
on port 8081, proxies `/api/*` to the `api` service):

```bash
# from the repo root — builds and starts postgres + api + web
docker compose up -d --build
# app: http://localhost:8081   api: http://localhost:8080   postgres: localhost:5433
```

Standalone build (context is this directory):

```bash
docker build -t banking-web .
docker run -p 8081:80 -e API_UPSTREAM=http://banking-api:8080 banking-web
```

`API_UPSTREAM` is the base URL of the backend **without** a trailing slash and
**without** the `/api` prefix (nginx strips `/api/` before proxying). In the
repo's compose setup the API is reachable as `http://banking-api:8080`; set the
value your Helm chart / orchestrator provides. The Dockerfile defaults it to
`http://banking-api:8080`.

## Backend contract

All endpoints are under `/api` (stripped before forwarding):

| Method | Route | Notes |
| --- | --- | --- |
| POST | `/auth/register` | `{email, password}` -> 201 `{userId}` |
| POST | `/auth/login` | `{email, password}` -> 200 `{token, expiresAt}` |
| GET | `/auth/me` | bearer token -> `{userId, email, role}` |
| POST | `/accounts` | no body -> 201 `{accountId, accountNumber}` |
| GET | `/accounts` | -> `Account[]` |
| GET | `/accounts/lookup?accountNumber=` | -> `{accountId, accountNumber}` / 404 |
| POST | `/transfers` | `{fromAccountId, toAccountId, amount}` -> `{transactionId}` |
| GET | `/accounts/{id}/transactions` | -> `Transaction[]` newest first |
| POST | `/accounts/{id}/deposit` | `{amount}` -> `{transactionId, balance}` (funds via system treasury account) |
| GET | `/transactions` | -> caller's `Transaction[]` across all accounts (max 200, newest first) |
| POST | `/demo/seed` | generates demo accounts + past transactions; 409 if already seeded |

## Deposit & demo data

- **Deposit**: every account card and the account detail page have a *Deposit*
  button. It credits the balance for real and records a transaction from the
  system treasury account (`9999999999`), so it shows up in history as incoming.
- **Demo data**: the *Load demo data* button (dashboard empty state, dashboard
  header, accounts page) calls `POST /demo/seed`, which creates up to 2 accounts
  if needed and ~24 backdated transactions between your own accounts plus
  treasury deposits — one-shot per user (second call returns 409).

Session is a JWT stored in `localStorage` (`bank.session`); there is no refresh
token. Theme preference is stored under `bank.theme` (`light` | `dark`).
