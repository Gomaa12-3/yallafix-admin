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

## Tests

There are two kinds of tests. Both use the test data, so no backend is needed.

| Command | What it checks | Time |
| --- | --- | --- |
| `npm test` | Unit and component tests (Vitest): business rules in the test API, translations, paging, inactivity logout, error handling, dialogs, login page | a few seconds |
| `npm run test:watch` | Same, but re-runs every time you save a file | |
| `npm run test:e2e` | Browser tests (Playwright): real clicks through the main flows, and every page in English and Arabic on desktop and phone | about 3 minutes |
| `npm run test:e2e:ui` | Browser tests in a window where you can watch each step | |
| `npm run check` | Type check + unit tests + build: run this before pushing | |

The first time only, download the test browser:

```
npx playwright install chromium
```

Where things are:

- `src/**/*.test.ts`: unit and component tests, next to the code they test.
- `src/api/mock-rules.test.ts`: the business rules from the use cases (approve only after the ID check, finding before action, stale rule saves, and so on). If one fails, a rule was broken.
- `e2e/`: browser tests. `e2e/smoke.spec.ts` opens every page; add a new page to its list.
- `.github/workflows/ci.yml`: GitHub runs everything on every push. A red cross on the commit means a test failed.

If a browser test fails, open the screenshot and trace in `test-results/`, or run `npx playwright show-trace <path to trace.zip>`.

## Look and feel

- **Light and dark mode:** the button at the bottom of the menu switches Auto, Light and Dark. Auto follows the device. The choice is kept in this browser.
- **Colour roles** (in `src/styles/base.css`): brown `--action` for main buttons, blue `--select` for "you are here" and links, status colours only for status, `--hero` for the big brown blocks. Use these, not raw hex, so both themes work. `src/styles/contrast.test.ts` fails if a colour change makes text hard to read.
- **Quick search:** Ctrl+K (⌘K on Mac) or the Search box at the top of the menu.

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
  realtime/     Live updates (Laravel Echo), off until Reverb is set up
  session/      Inactivity logout
  stores/       Shared state (login, toasts)
  styles/       Colours and base styles
  test/         Shared helpers for the tests
e2e/            Browser tests (Playwright)
```

## Switching to the real API (later)

**The full contract for the Backend team is in [`docs/admin-api.md`](docs/admin-api.md)**: every endpoint with example requests and answers, error codes, what the server must do, and the activity-log entry for each action. The table below is the short version.

Copy `.env.example` to `.env`, set `VITE_USE_MOCK=false` and `VITE_API_URL` to the Laravel API.

Endpoints this app expects (each one is also written above its function in `src/api/`):

| Method | Path | What it does |
| --- | --- | --- |
| POST | `/api/admin/login` | `{ token, user }`; non-admin accounts get 403 with `code: "not_admin"` |
| GET | `/api/admin/me` | the logged-in admin, including `idleTimeoutMinutes` (current PRM-11 value); login returns it too |
| POST | `/api/admin/logout` | 204 |
| GET | `/api/admin/dashboard` | platform numbers and requests per day for the last 7 days |
| GET | `/api/admin/search?q=` | quick search (Ctrl+K): up to 5 requests, providers and customers |
| GET | `/api/admin/nav-counts` | how many items wait in each section (the numbers in the menu) |
| GET | `/api/admin/applications` | new provider applications |
| POST | `/api/admin/applications/{id}/id-verification` | `{ result: verified \| refused, note }` (UC-A03) |
| POST | `/api/admin/applications/{id}/decision` | `{ decision: approve \| reject \| changes, reason?, items? }`; approve returns 409 `id_not_verified` until the ID is verified |
| GET | `/api/admin/services/pending` | services added after approval (UC-A28) |
| POST | `/api/admin/services/{id}/decision` | same body as above |
| GET | `/api/admin/providers?status=&search=&sort=&dir=&cursor=` | 20 per page: `{ items, nextCursor, counts }` (counts per status, for the tabs) |
| GET | `/api/admin/providers/options` | `{ id, name }[]` of every provider, for filter menus |
| GET | `/api/admin/providers/{id}` | provider details |
| POST | `/api/admin/providers/{id}/status` | `{ status: suspended \| active \| removed, reason }` |
| GET | `/api/admin/requests?provider=&customer=&from=&to=` and `/api/admin/requests/{id}` | requests (read-only) with timeline, chat, photos; `from`/`to` are `yyyy-mm-dd` creation days, both inclusive |
| POST | `/api/admin/requests/{id}/proof-of-work` | `{ result: verified \| discrepancy, note }`, 409 if already saved |
| POST | `/api/admin/requests/{id}/reviewed` | `{ finding }` |
| GET | `/api/admin/reports` and `/api/admin/fault-claims` | customer reports and fault claims |
| POST | `/api/admin/reports/{id}/finding` | `{ result: breach \| noBreach, note }`, recorded before the outcome (UC-A19) |
| POST | `/api/admin/reports/{id}/dismiss` | `{ reason }`, only after the finding `noBreach` |
| POST | `/api/admin/reports/{id}/actions` | `{ actions: [{ action: warning \| suspend \| remove \| removeReview, reason }] }`, one reason per action, only after the finding `breach` |
| POST | `/api/admin/fault-claims/{id}/decision` | `{ atFault, reason }` |
| GET | `/api/admin/unpaid-fees` | unpaid final fee cases (cover amount calculated by the server); covered cases also have `payout { share, coverPaid, rest, restStatus, restSentAt }` and `latePayment { paidAt, amount }` (OI-20) |
| POST | `/api/admin/unpaid-fees/{id}/decision` | `{ decision: covered \| rejected \| paid, reason }` |
| GET | `/api/admin/cancellation-charges` | requests cancelled In Progress, with both sides' statements (UC-A27) |
| POST | `/api/admin/cancellation-charges/{id}/invoice` | `{ amount, note }`; 422 `invalid_amount`, 409 `already_invoiced` |
| GET | `/api/admin/customers?status=&search=&sort=&dir=&cursor=` | 20 per page, money owed first: `{ items, nextCursor, counts }` |
| GET | `/api/admin/customers/{id}` | customer with warnings, balances, recent requests |
| POST | `/api/admin/customers/{id}/reinstate` | `{ reason }` (proposal in OI-19; warnings are not reset) |
| GET / POST / PUT / DELETE | `/api/admin/categories` | 422 `name_taken`, 409 `in_use` |
| GET | `/api/admin/reviews?status=flagged&cursor=` | one tab, newest first, 20 per page: `{ items, nextCursor, counts }` |
| POST | `/api/admin/reviews/{id}/keep` and `/remove` | remove needs `{ reason }` |
| GET | `/api/admin/analytics?days=30&category=` or `?from=yyyy-mm-dd&to=yyyy-mm-dd` | numbers for the charts, plus `providerResponse` (providers with 5+ requests, lowest answer rate first, max 10); custom range at most 366 days, 422 `invalid_range` |
| GET / POST | `/api/admin/rules` | PRM-01 to PRM-21, each with a `version`; POST `{ changes: [{ code, key, value, version }], reason, effectiveFrom }`; 409 `stale` if another admin saved first |
| GET | `/api/admin/rules/{code}/history` | every saved version of one rule |
| GET | `/api/admin/disputes` | open and closed `NoShowAppeal` and `WarrantyClaim` cases (see `src/api/types.ts`) |
| POST | `/api/admin/no-show-appeals/{id}/decision` | `{ result: upheld \| overturned, reason }`; overturned removes the PRM-04 charge (refund if paid) and the customer warning; 409 `already_decided` (OI-21) |
| POST | `/api/admin/warranty-claims/{id}/decision` | `{ result: repairOrdered, reason, repairBy }` or `{ result: refusalAccepted, reason }`; 422 `invalid_date`, 409 `already_decided` (OI-16) |
| GET | `/api/admin/activity?area=&admin=&search=&from=&to=&cursor=` | activity log, newest first, 20 per page: `{ items, nextCursor }` (BR-R29); every admin action above must add an entry |
| GET | `/api/admin/admins` | admin names, for the activity filter |
| GET / POST | `/api/admin/agreements` | agreement versions with `text` or `fileUrl`; POST is multipart: `kind, effectiveFrom, summary, text, file (PDF)`; 422 `empty_text` / `past_date` |

### Extra fields from the open issues

- Requests: `endReason` (`providerNoShow`, `customerNoShow` or null) in the list, and `noShow` (see `NoShowRecord`) on the request page (OI-21, OI-22).
- Providers: `missedVisits`, how many jobs the system ended as "Provider didn't come".
- Business rules: `proposed: true` marks a new parameter whose number is not confirmed yet. **PRM-22** (missed visit grace, 2 h) and **PRM-23** (no-show waiting time, 15 min) are placeholders: the open-issue notes reuse PRM-21 and PRM-22 for other things, so the team must confirm the numbers.
- Still to decide (not built): what happens if a provider misses the repair date the admin set on a warranty claim, and whether the 48-hour appeal window is a parameter.

### Session rules the server must follow

- **Inactivity (PRM-11):** the app warns for the last minute and then logs out. The server must also expire tokens after the same time without requests.
- **Admin rights removed:** any `/api/admin/*` call from an account that is no longer an admin returns **403 with `code: "not_admin"`**. The app then logs out and explains why. Other 403s are shown as normal errors.

### Live updates (Laravel Echo + Reverb)

Set `VITE_REVERB_APP_KEY` (and host/port) in `.env` to switch them on. The app then joins the private channel
`admin.dashboard` (authorised at `/api/broadcasting/auth` with the admin's token) and reloads the dashboard
when the event `DashboardUpdated` arrives. Without it, or while the connection is down, the dashboard refreshes every minute.

The data shapes are in `src/api/types.ts`. The app never calculates money or permissions itself: it shows what the server sends.
