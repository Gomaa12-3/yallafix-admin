# yallaFix Admin

The admin web app for yallaFix (Vue 3 + TypeScript + Vite, Pinia, Vue Router, vue-i18n).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5175

Test account (built-in test data, no backend needed):

- Admin: `admin@yallafix.test` / `Password123!`
- Customer (to check that non-admins are refused): `customer@yallafix.test` / `Password123!`

Ports: provider app 5173, customer app 5174, admin app 5175.

## Folders

```
src/
  api/          All server calls (pages never call axios directly)
    mock/       Test data used until the Laravel API is ready
    types.ts    Data shapes the API must return
  components/ui Small shared pieces (icons, logo, status pill, empty/error message)
  features/     One folder per section (auth, dashboard, ...)
  i18n/         English and Arabic texts
  layouts/      Sidebar layout used by every admin page
  router/       Pages and the "admins only" guard
  stores/       Shared state (login)
  styles/       Colours and base styles
```

## Switching to the real API (later)

Copy `.env.example` to `.env`, set `VITE_USE_MOCK=false` and `VITE_API_URL` to the Laravel API.

Endpoints this app expects:

| Method | Path | Returns |
| --- | --- | --- |
| POST | `/api/admin/login` | `{ token, user }`; non-admin accounts get 403 with `code: "not_admin"` |
| GET | `/api/admin/me` | the logged-in admin |
| POST | `/api/admin/logout` | 204 |
| GET | `/api/admin/dashboard?locale=en` | `{ counts, queue, queueTotal, generatedAt }` (see `src/api/types.ts`) |
