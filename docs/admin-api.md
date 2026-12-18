# yallaFix Admin API contract

The Laravel endpoints the **Admin web app** needs, written for the Backend team.
The admin app already works against test data that follows this contract exactly (`src/api/mock/`), so when an endpoint
below is built, switching the app to it is one setting: `VITE_USE_MOCK=false`.

- Use cases: `UC-A01` to `UC-A28` in *yallaFix_Use_Cases_Start_to_Finish.docx*, plus open issues OI-16, OI-19 and the notes OI-20, OI-21 and OI-22 (customer not here, provider didn't come, late payment after cover).
- Full data shapes: `src/api/types.ts` (same fields, written in camelCase there).
- Status: **v1, 14 December 2026.** Change this file and `types.ts` together.

---

## 1. Basics

| Topic | Rule |
| --- | --- |
| Base URL | `/api/admin/...` (the app reads `VITE_API_URL`, default `http://localhost:8000/api`) |
| Auth | Laravel Sanctum bearer token: `Authorization: Bearer <token>` on every call except login |
| Format | JSON in and out (`Accept: application/json`). One upload uses `multipart/form-data` (agreements). |
| Field names | **snake_case** on the wire, like the provider API. The app converts field names to camelCase in its API layer (`src/api/caseConvert.ts`). |
| Codes (status, type, action…) | Sent **exactly as written in this file**, e.g. `"pendingReview"`, `"noShowAppeal"`. They are values, so the app doesn't convert them. A PHP enum can use these strings as its values. |
| Error codes | snake_case, exactly as listed (`not_admin`, `already_decided`, …). |
| Dates | ISO 8601 with time zone, e.g. `2026-12-14T08:30:00Z`. Date-only inputs (`effective_from`, `repair_by`, `from`, `to`) are `yyyy-mm-dd` in Cairo time. |
| Money | Whole Egyptian pounds as integers (`150`, not `150.00`, not piastres). |
| Ids | Strings (`"prv-12"`, `"r-1042"` in the test data; numbers sent as strings are fine). `ref` is the request number the users see (`"#1042"`). |
| Language | Send `Accept-Language: en` or `ar`. The server doesn't translate anything for the admin app; texts are data. |
| Who may call | Platform Admin accounts only. **Every** `/api/admin/*` route checks this on the server. |
| Money and rules | The server calculates every amount, warning, deadline and status. The app only shows them and sends the admin's choice. |

### 1.1 Errors

Every error has the same body. `code` is what the app reacts to; `message` is for logs.

```json
{
  "message": "The amount must be a whole number.",
  "code": "invalid_amount",
  "errors": { "amount": ["The amount must be a whole number."] }
}
```

| Status | When | What the app does |
| --- | --- | --- |
| 401 | Token missing, expired or revoked | Logs out and shows "Your session expired" |
| 403 + `code: "not_admin"` | The account is not (or no longer) an admin | Logs out and shows "Your admin access was removed" |
| 403, other code | Not allowed for another reason | Shows a normal error |
| 404 `not_found` | The item doesn't exist | Shows "not found" |
| 409 | The state changed (someone else acted first, already done) | Refreshes and explains, per endpoint below |
| 422 | Validation failed | Shows the message next to the field in `errors` |
| 0 (no response) | Network down | "Check your connection" and a Retry button |

### 1.2 Long lists (cursor paging)

Lists that can grow without limit return 20 items at a time:

```json
{
  "items": [ ... ],
  "next_cursor": "eyJpZCI6MjB9",
  "counts": { "active": 31, "suspended": 2 }
}
```

- `next_cursor` is `null` on the last page. The app sends it back as `?cursor=...` for "Load more".
- `counts` is the number of items per status for the whole list (the numbers on the tabs). It ignores `search`.
- Changing a filter always starts again without a cursor.

### 1.3 Activity log (BR-R29)

Every admin action below must write one activity entry: **who, when, which area, what, on what, and the reason**.
The entries can't be edited or deleted. Each endpoint lists its `action` code; the area is in brackets.

### 1.4 Session rules

- **Inactivity (PRM-11):** `/me` and the login answer include `idle_timeout_minutes` (the current PRM-11 value). The app warns in the last minute and then logs out. The server must also expire the token after the same time without requests.
- **Logout** revokes the token.

---

## 2. Login and session (UC-AU05, UC-AU06)

### POST `/admin/login`

```json
{ "email": "admin@yallafix.test", "password": "••••••••" }
```

`200`:

```json
{
  "token": "1|q8w…",
  "user": { "id": 1, "name": "Haneen", "email": "admin@yallafix.test", "role": "admin", "idle_timeout_minutes": 30 }
}
```

Errors: `422 invalid_credentials` (wrong email or password; don't say which), `403 not_admin` (a customer or provider account), `429` after too many attempts (PRM-12).

### GET `/admin/me`

Returns the same `user` object. Used when the app opens with a saved token.

### POST `/admin/logout`

`204`. Revokes the current token.

---

## 3. Dashboard (UC-A01)

### GET `/admin/dashboard`

```json
{
  "counts": {
    "customers": 1248, "providers": 186, "admins": 3,
    "active_requests": 42, "stuck_requests": 3, "completed_today": 27,
    "open_reports": 5, "pending_applications": 3, "awaiting_proof": 1
  },
  "last_7_days": [
    { "date": "2026-12-09", "requests": 38 }, … ,
    { "date": "2026-12-15", "requests": 51 }
  ],
  "generated_at": "2026-12-14T08:40:00Z"
}
```

- `last_7_days`: requests created per day for the last 7 days, oldest first. The last entry is today so far (Cairo days). The dashboard draws it as a small line.
- What waits for an admin is not on the dashboard any more: the menu numbers show it (`/admin/nav-counts`).

### Dashboard extras (inside GET `/admin/dashboard`)

```json
{
  "expiring_soon": [{ "id": "r-1051", "ref": "#1051", "category": "AC repair", "provider_name": "Omar Fawzy", "kind": "answer", "deadline_at": "…" }],
  "money_this_week": { "deposits": 6420, "final_fees": 48350, "commission": 4835, "week_start": "2026-12-12" },
  "near_limit": [{ "id": "cus-4", "role": "customer", "name": "Rana Wagdy", "warnings": 3, "limit": 4 }]
}
```

- `expiring_soon`: requests whose answer window (PRM-03, `kind: answer`) or deposit window (PRM-02, `kind: deposit`) ends in the next hour, soonest first (UC-A16 A1).
- `money_this_week`: whole pounds paid since Saturday (`week_start`, Cairo time). `commission` is the platform share of the final fees paid. The server works these out; the app only shows them.
- `near_limit`: active providers and customers one warning away from automatic suspension (PRM-06, PRM-20), most warnings first.

### GET `/admin/dashboard/trend?period=week|month|year`

`[{ "date": "2026-12-18", "requests": 51 }]`, oldest first. `week`: 7 days; `month`: 30 days; `year`: 12 months, where `date` is the first day of each month. The last point is still going. `422` for any other `period`.

### GET `/admin/nav-counts`

The numbers next to the menu items: how many things wait for an admin in each section. The app asks on every page change, every minute, and after each decision, so keep it cheap (counts only).

```json
{ "applications": 5, "requests": 2, "reports": 4, "disputes": 2, "reviews": 3, "unpaid_fees": 1, "cancellations": 1, "payouts": 3 }
```

| Field | Counts |
| --- | --- |
| `applications` | Provider applications and new services waiting for review |
| `requests` | Completed requests, and requests the provider stopped In Progress, without a proof-of-work record |
| `reports` | Reports under review plus open fault claims |
| `disputes` | Open customer-not-here appeals plus open warranty refusals |
| `reviews` | Flagged and new reviews |
| `unpaid_fees` | Open unpaid fee cases |
| `cancellations` | In-progress cancellations waiting for a charge |
| `payouts` | Payouts the gateway refused (`failed`) plus refunds it refused (`refused`) |

### GET `/admin/search?q=1042`

Quick search (Ctrl+K). `q` has at least 2 characters. Return at most **5 of each kind**, best match first:

```json
{
  "requests": [{ "id": "r-1042", "ref": "#1042", "category": "Carpentry", "customer_name": "Ayman Lotfy", "provider_name": "Nour El-Din Hamdy", "status": "inProgress" }],
  "providers": [{ "id": "prv-12", "name": "Mona Khaled", "city": "Cairo", "status": "active" }],
  "customers": [{ "id": "cus-9", "name": "Sherif Kamal", "city": "Giza", "status": "active" }]
}
```

- Requests match the number (with or without `#`), the customer, the provider and the category. An exact request number comes first.
- Providers match the name, city or category. Customers match the name or city.
- The app searches its own page list itself; it only asks the server for records.

### Live updates (Laravel Echo + Reverb)

- Private channel `admin.dashboard`, authorised at `/api/broadcasting/auth` with the admin's token. Only admins may join.
- Event `DashboardUpdated`, with no data needed. Send it whenever a dashboard number changes. The app reloads the dashboard.
- Without Reverb, the app asks again every 60 seconds.

---

## 4. Provider applications and new services (UC-A02 to UC-A07, UC-A28)

### GET `/admin/applications`

Applications waiting for review (`pendingReview` or `changesRequested`), oldest first. Each one has the identity document (only the **last 4 digits** of the number), photos, portfolio, the services with price ranges and the deposit the server calculated, and the signed agreement version. See `ProviderApplication` in `types.ts`.

`id_document.verification` is `null` until an admin checks the ID.

### POST `/admin/applications/{id}/id-verification` (UC-A03)

```json
{ "result": "verified", "note": "Photo matches the selfie, valid until 2029." }
```

`result` is `verified` or `refused`. A note is required for `refused`.
The server records who and when. Activity: `idVerified` / `idRefused` (applications).

### POST `/admin/applications/{id}/decision`

```json
{ "decision": "approve" }
{ "decision": "reject", "reason": "The portfolio photos are taken from the internet." }
{ "decision": "changes", "items": ["idDocument", "portfolio"], "reason": "Please add a clearer ID photo and 3 finished jobs." }
```

- **approve:** `409 id_not_verified` until the ID is verified. The account becomes Active and the provider is told.
- **reject** needs a `reason` of at least 5 characters, which the provider sees.
- **changes** needs at least one item and a reason. `items` can be `idDocument`, `portfolio`, `priceRange`, `serviceAreas` and `description`. The application goes back to the provider as `changesRequested`.
- Activity: `applicationApproved` / `applicationRejected` / `applicationChanges` (applications).

### GET `/admin/services/pending` and POST `/admin/services/{id}/decision` (UC-A28)

A service that an approved provider adds later is reviewed here. The decision body is the same as above. Activity: `serviceApproved` / `serviceRejected` / `serviceChanges` (applications).

---

## 5. Providers (UC-A08 to UC-A10)

### GET `/admin/providers?status=active&search=&sort=name&dir=asc&cursor=`

Paged list (section 1.2). `status` can be `active`, `suspended`, `removed`, or left out for all. `search` matches name, city or category. `counts` has the number of providers in each status.

`sort` is `name`, `rating`, `jobs` or `warnings`, and `dir` is `asc` or `desc` (default `name`, `asc`). Sort on the server, so the order is right across every page and not only the loaded one; break ties by name.

Each item: `id, name, city, categories[], status, rating, completed_jobs, warnings, warning_limit` (`warning_limit` is PRM-06).

### GET `/admin/providers/options`

`[{ "id": "prv-12", "name": "Mona Khaled" }, …]`: every provider, sorted by name, for filter menus.

### GET `/admin/providers/{id}`

The list item plus:

- `phone`, `joined_at`;
- `response_rate` (percent), `open_requests`, `reports_count`;
- `missed_visits`: jobs the system ended as "Provider didn't come" (OI-22);
- `services[]`;
- `history[]` (`{ at, text }`, oldest first);
- `warning_list[]`: see "Warnings" below;
- `paused`: `true` when the provider paused new requests;
- `days_off[]`: upcoming days off, `{ from, to }` as `yyyy-mm-dd` (UC-P33, `provider_days_off`);
- `payouts[]`: latest settlements, newest first, `{ id, request_id, request_ref, at, customer_payment, commission, deductions, amount, status }`. `status` is `open`, `sent` or `failed`. All amounts come from the server (UC-S07);
- `owes[]`: open balances the provider owes, `{ id, request_id, request_ref, kind: startDateCharge, amount, recovered, since }`. `recovered` is the sum of `settlement_deductions` so far (BR-R49).

#### Warnings (`warnings` + `warning_kinds`)

`warnings` on the list item is the total of points from the view `user_warning_points`. `warning_list[]` is every warning, newest first:

```json
{ "id": "w-31", "at": "…", "kind": "providerStoppedWork", "points": 2, "request_id": "r-1032", "request_ref": "#1032", "issued_by": null, "reason": null }
```

- `kind` is one of `providerCancelled`, `providerStoppedWork`, `providerNoShow`, `adminWarning`, `customerCancellation`, `customerUnpaidFee`, `customerNoShow`.
- `points` is the weight from `warning_kinds` (stopping a job In Progress is 2, BR-R50). The app never adds points up; it shows `warnings` as the total.
- `issued_by` is the admin's name, or `null` when the system gave it. `reason` is the admin's text, if any.

### POST `/admin/providers/{id}/status`

```json
{ "status": "suspended", "reason": "Three customers reported no-shows this month." }
```

- `suspended`: hidden from search, can't receive requests, and his open requests are offered to other providers (UC-S03).
- `active`: reinstates him (UC-A09). His warnings are never reset.
- `removed`: permanent (UC-A10). The app asks the admin to type the name first.
- A reason is always required, and the provider sees it.
- Activity: `providerSuspended` / `providerReinstated` / `providerRemoved` (providers).

---

## 6. Customers (OI-19)

### GET `/admin/customers?status=suspended&search=&sort=balance&dir=desc&cursor=`

Paged list. `sort` is `balance`, `name`, `requests` or `warnings`, and `dir` is `asc` or `desc`. The default is `balance`, `desc`: most money owed first. Break ties by most warnings, then name. Each item: `id, name, city, status, warnings, warning_limit, outstanding_balance, requests_count`.

### GET `/admin/customers/{id}`

The list item plus:

- `phone`, `joined_at`, `open_requests`;
- `balances[]` (`{ id, request_id, request_ref, kind: unpaidFee | cancellationCharge, amount, since }`);
- `recent_requests[]`;
- `history[]`;
- `warning_list[]`: same shape as for providers (section 5).

### POST `/admin/customers/{id}/reinstate`

```json
{ "reason": "Paid the open invoice at the office." }
```

Lifts the suspension only; warnings stay (UC-C16). Errors: `409 not_suspended`. Activity: `customerReinstated` (customers).

---

## 7. Requests (UC-A16 to UC-A18): read only

Admins can't cancel a request or change its status (PM-07).

### GET `/admin/requests?provider=prv-12&customer=sherif&from=2026-12-01&to=2026-12-14`

All filters are optional. `customer` is part of a name. `from` and `to` are creation days, both included.

The answer is an array of `RequestSummary`:

```json
{
  "id": "r-1030", "ref": "#1030", "category": "Carpentry",
  "customer_name": "Reem Fahmy", "provider_name": "Nour El-Din Hamdy",
  "status": "cancelled", "created_at": "…", "deadline_at": null,
  "needs_proof": false, "reviewed": false,
  "flags": [], "end_reason": "providerNoShow"
}
```

- `deadline_at` is the end of the response window or the deposit window, if one is running.
- `flags` can contain `unpaidFee`, `report` and `materialsUnconfirmed`.
- `end_reason` is the code from `request_end_reasons`. It is set for every `rejected`, `expired` and `cancelled` request and `null` otherwise, and it must belong to the status:

| Status | Codes |
| --- | --- |
| `rejected` | `notAvailable`, `outsideArea`, `notMyWork`, `declinedOther` (UC-P14) |
| `expired` | `noAnswer` (UC-S01), `depositNotPaid` (UC-S02) |
| `cancelled` | `customerBeforeTravel`, `customerTraveling`, `customerInProgress` (UC-C14); `providerCancelled`, `providerStoppedWork`, `providerSuspended`, `providerRemoved`, `providerAtFault` (UC-P24, UC-A08, UC-A10, UC-A26); `providerNoShow` (OI-22), `customerNoShow` (OI-21) |

### GET `/admin/requests/{id}`

The summary plus:

- `provider_id`, `area`, `scheduled_for`;
- `payments` (`deposit`, `deposit_status`, `final_fee`, `commission`, `cancellation_charge`);
- `materials[]` (`name`, `price`, `whatsapp_confirmed`);
- `timeline[]` (`at`, `text`, `by`);
- `chat[]`: read only, `from` is `customer`, `provider` or `system`;
- `photos` (`before[]`, `after[]`, `stop[]`): `stop` holds the photos taken when the provider stopped In Progress (UC-P24);
- `warranty_days`;
- `proof_of_work` (`result`, `note`, `recorded_at`, `recorded_by`, `partial_payment`);
- `stopped_work`: `{ "max_partial_payment": 600 }` when the provider stopped the job In Progress, otherwise `null`;
- `no_show`.

`no_show` is filled when the visit didn't happen:

```json
{
  "kind": "provider",
  "visit_start": "…", "visit_end": "…", "ended_at": "…",
  "ended_by": "system",
  "warning": { "n": 1, "limit": 3 },
  "charge": { "amount": 150, "status": "unpaid" },
  "deposit_carried_over": true,
  "appeal_id": null
}
```

- `kind`: `provider` means the provider didn't come and the system ended the job after PRM-22. `customer` means the customer wasn't there and the provider marked it.
- `warning` is given to the side at fault, and `n` already counts it.
- `charge.amount` is the start-date charge (PRM-05) when the provider didn't come, and the travel compensation (PRM-04) when the customer wasn't there.
- `charge.status` is `unpaid`, `paid`, `removed` or `refunded`.
- `appeal_id` links to the customer's appeal, if there is one (section 10).

### POST `/admin/requests/{id}/proof-of-work` (UC-A18)

```json
{ "result": "verified", "note": "Photos and receipt match the agreed work.", "partial_payment": null }
```

- `result` is `verified` or `discrepancy`. A note is required for `discrepancy`. The record can't be edited later (`409 already_recorded`). Activity: `proofRecorded` (requests).
- Allowed for `completed` requests and for requests with `stopped_work` (UC-A18 A4). Those wait in `nav-counts.requests` too.
- `partial_payment` (whole pounds) is sent only for a stopped job: what the provider is paid for the partial work, `0` by default. `422` with field `partial_payment: too_high` above `stopped_work.max_partial_payment`. The server pays it through the next settlement (UC-S07). For other requests send `null`.

### POST `/admin/requests/{id}/reviewed`

```json
{ "finding": "Timeline and photos complete." }
```

Marks the request as checked. `finding` is optional, and the server adds it to the timeline. Activity: `requestChecked` (requests).

---

## 8. Reports and fault claims (UC-A19, UC-A20, UC-A23, UC-A26)

### GET `/admin/reports` and GET `/admin/fault-claims`

See `CustomerReport` and `FaultClaim` in `types.ts`.

- Reports have `safety: true` for safety-related reasons. The app shows those first.
- `provider_record` is `{ warnings, warning_limit, earlier_reports, status }`.
- `finding` is `null` until recorded.

### POST `/admin/reports/{id}/finding` (UC-A19 step 3)

```json
{ "result": "breach", "note": "Chat confirms the rude reply." }
```

The finding is recorded **before** any outcome, so every decision can be traced. Errors: `409 finding_exists`. Activity: `findingRecorded` (reports).

### POST `/admin/reports/{id}/dismiss` (UC-A20)

```json
{ "reason": "The chat shows the provider was polite." }
```

Only after the finding `noBreach` (`409 no_finding` otherwise). Activity: `reportDismissed` (reports).

### POST `/admin/reports/{id}/actions` (UC-A23)

```json
{ "actions": [
  { "action": "warning", "reason": "Rude to the customer, confirmed in chat." },
  { "action": "removeReview", "reason": "The review reply contains insults." }
] }
```

- Only after the finding `breach` (`409 no_breach_finding` otherwise).
- `action` is `warning`, `suspend`, `remove` or `removeReview`. Each action has its own reason, which the provider sees.
- A warning counts toward PRM-06 and may suspend the provider automatically.
- Activity: `reportActionTaken` (reports).

### POST `/admin/fault-claims/{id}/decision` (UC-A26)

```json
{ "at_fault": true, "reason": "The provider was 2 hours late and did not answer." }
```

- If the provider was at fault: the charge is zero and the customer chooses another provider with the deposit carried over.
- If not: the customer pays the charge for that stage.
- Activity: `claimDecided` (reports).

---

## 9. Money cases

### GET `/admin/unpaid-fees` (UC-A24)

See `UnpaidFeeCase`. `cover_amount` is calculated by the server from the category's PRM-19 percent.

Covered cases also have the payout split and any late payment (OI-20). The provider gets the normal share **once**: the cover now, and the rest only when the customer pays.

```json
{
  "status": "covered",
  "payout": { "share": 360, "cover_paid": 200, "rest": 160, "rest_status": "sent", "rest_sent_at": "…" },
  "late_payment": { "paid_at": "…", "amount": 400 }
}
```

- `share` = final fee + approved materials − PRM-07 commission.
- `rest_status` is `waitingForCustomer` or `sent`.
- The case stays `covered` after a late payment, the customer warning stays, and the platform keeps the cover it already paid.

### POST `/admin/unpaid-fees/{id}/decision`

```json
{ "decision": "covered", "reason": "No payment after several reminders." }
```

- `decision` is `covered`, `rejected` or `paid`.
- `covered` pays the provider the cover, adds a customer warning (PRM-20), records the customer's balance, and fills in `payout`.
- Activity: `feeDecided` (fees).

### GET `/admin/cancellation-charges` (UC-A27)

Requests the customer cancelled while the work was In Progress. Each one has the customer's reason, the provider's statement, the work start time, before photos, the materials used, the service's price range (for reference only), the deposit kept and the customer's warnings.

`status` is one of:

- `awaitingAdmin`;
- `invoiced`;
- `paid`;
- `unpaid`.

### POST `/admin/cancellation-charges/{id}/invoice`

```json
{ "amount": 650, "note": "Kitchen, bathroom and two rooms done; materials included." }
```

- The admin types the amount; the server checks it. `422 invalid_amount` for decimals or negative numbers, and `409 already_invoiced`.
- `0` closes the case with nothing to pay. More than `0` sends the customer an invoice and adds a warning.
- The kept deposit is never subtracted from the amount (BR-R13).
- Activity: `chargeInvoiced` (cancellations).

### GET `/admin/money-problems` (UC-S07 A2, UC-S06 A2)

Payouts and refunds the payment gateway refused, still-failed first, then oldest first. Each item has `kind`:

```json
{ "kind": "payout", "id": "set-87", "provider_id": "prv-21", "provider_name": "Nour El-Din Hamdy",
  "request_id": "r-1024", "request_ref": "#1024", "amount": 2160, "reason": "accountClosed",
  "failed_at": "…", "attempts": 1, "account_updated_at": "…", "status": "failed" }
```

```json
{ "kind": "refund", "id": "ref-12", "customer_id": "cus-11", "customer_name": "Nada Ibrahim",
  "request_id": "r-1033", "request_ref": "#1033", "amount": 35, "reason": "cardClosed",
  "failed_at": "…", "attempts": 1, "status": "refused" }
```

- Payout `reason`: `accountClosed`, `accountRefused`, `other`. `status`: `failed`, `retrying`, `sent`.
- Refund `reason`: `cardClosed`, `gatewayRefused`, `other`. `status`: `refused`, `retrying`, `sent`.
- `account_updated_at` is when the provider changed the payout account after the failure (UC-P30), or `null`.
- Keep sent items for a few days so the "Retried" tab shows what happened.

### POST `/admin/payouts/{id}/retry` and POST `/admin/refunds/{id}/retry`

No body. Returns the item with `status: retrying` and `attempts` + 1.

- The server makes a new `settlements` or `payments` row with a new idempotency key; the failed row is never changed. Money can't go out twice.
- `409 account_not_updated` for a payout while `account_updated_at` is `null`.
- `409 already_retrying` if another admin retried first.
- Activity: `payoutRetried` / `refundRetried` (payouts).

---

## 10. Disputes (OI-21, OI-16)

### GET `/admin/disputes`

Both kinds in one list, open first and then oldest first. Each item has `kind`, which is `noShow` or `warranty`.

All disputes share these fields: `id`, `request_id`, `request_ref`, `category`, `customer_id`, `customer_name`, `provider_id`, `provider_name` and `decision`.

**Customer not here appeal** (`kind: "noShow"`): the customer says they were home and asks an admin to check, within 48 hours of the no-show.

```json
{
  "kind": "noShow", "id": "apl-3", "status": "open", "appealed_at": "…",
  "customer_statement": "I was home the whole time…",
  "evidence": {
    "visit_start": "…", "visit_end": "…", "arrived_at": "…",
    "location": { "check": "inRange", "distance_m": 120, "limit_m": 300 },
    "whatsapp": { "sent_at": "…", "answer": null, "answered_at": null },
    "calls": [{ "at": "…", "answered": false }],
    "waited_minutes": 18, "required_wait_minutes": 15,
    "marked_at": "…", "door_photo": "https://…", "provider_note": "…"
  },
  "charge": { "amount": 150, "status": "unpaid" },
  "customer_warnings": 1, "customer_warning_limit": 4,
  "decision": null
}
```

- `location.check` is `inRange`, `outOfRange` or `notShared`.
- `whatsapp.answer` is `coming`, `notHome` or `null`.
- `required_wait_minutes` is the waiting-time rule in force for that request. It is PRM-23 for now; see section 12.

**Warranty refusal** (`kind: "warranty"`): the customer asked for a free repair under warranty and the provider refused.

```json
{
  "kind": "warranty", "id": "wty-2", "status": "open", "claimed_at": "…", "completed_at": "…",
  "warranty": { "days": 60, "ends_at": "…", "terms": "Gas refill and compressor relay…" },
  "problem": "The AC stopped cooling again…",
  "photos": ["https://…"],
  "work_photos": { "before": ["…"], "after": ["…"] },
  "provider_refusal": { "reason": "The dripping is from a blocked drain pipe…", "at": "…" },
  "provider_record": { "warnings": 2, "warning_limit": 3, "earlier_refusals": 1 },
  "decision": null
}
```

### POST `/admin/no-show-appeals/{id}/decision`

```json
{ "result": "overturned", "reason": "The customer answered “I'm coming” and the provider left before she arrived." }
```

- `upheld`: the charge (PRM-04) and the warning stay.
- `overturned`: the server removes the charge (or refunds it if it was paid), removes that warning, clears the balance, doesn't pay the provider the travel compensation, and sets `no_show.charge.status` on the request to `removed` or `refunded`.
- The reason is required and both sides see it. Notify both.
- Errors: `409 already_decided`.
- Activity: `appealUpheld` / `appealOverturned` (disputes).

### POST `/admin/warranty-claims/{id}/decision`

```json
{ "result": "repairOrdered", "reason": "The dripping started right after the repair.", "repair_by": "2026-12-18" }
{ "result": "refusalAccepted", "reason": "The leak is at the wall valve, which was not part of the job." }
```

- `repairOrdered`: the provider must come back and fix it for free by `repair_by`, and both sides are told the date.
- `refusalAccepted`: the problem is not covered, and the customer can book a new request.
- Errors: `422 invalid_date` (`repair_by` missing or in the past) and `409 already_decided`.
- Activity: `warrantyRepairOrdered` / `warrantyRefusalAccepted` (disputes).
- Not decided yet: what happens if the provider misses `repair_by` (section 12).

---

## 11. Content, rules and reports

### Categories (UC-A11 to UC-A13)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/categories` | `[{ id, name_en, name_ar, description, icon, cover_percent, sort_order, providers, open_requests }]`, sorted by `sort_order` |
| POST | `/admin/categories` | `{ name_en, name_ar, description, icon, cover_percent }`. `422 name_taken`. Activity `categoryCreated` |
| PUT | `/admin/categories/{id}` | Same body. Activity `categoryUpdated` |
| DELETE | `/admin/categories/{id}` | `409 in_use` while providers or open requests use it. Activity `categoryDeleted` |
| PUT | `/admin/categories/order` | `{ ids: [...] }`: every category id in the new order. Sets `service_categories.sort_order` (landing page and lists). Returns the sorted list. `409 order_changed` if the ids don't match the current categories. Activity `categoriesReordered` |

A new category goes to the end (`sort_order` = highest + 1).

`icon` is a key from the app's icon set (`plumbing`, `electrical`, `ac`, …), not a URL.

### Reviews (UC-A14, UC-A15)

- **GET** `/admin/reviews?status=flagged&cursor=`: paged, newest first. `status` is `new`, `flagged`, `kept` or `removed`, and `counts` has the number in each.
- **POST** `/admin/reviews/{id}/keep`. Activity `reviewKept`.
- **POST** `/admin/reviews/{id}/remove` with `{ "reason": "…" }`. Activity `reviewRemoved`. The rating is removed from the provider's average.

Admins can't edit a review or a rating.

### Business rules (UC-A22)

**GET** `/admin/rules` returns every parameter:

```json
{
  "code": "PRM-02", "group": "payments",
  "fields": [{ "key": "value", "value": 30, "unit": "minutes", "min": 5, "max": 240, "step": 1 }],
  "read_only": false, "proposed": false, "version": 3,
  "effective_from": "…", "set_by": "Haneen", "used_in": ["UC-C08", "UC-S02"]
}
```

- `group` is `payments`, `timing`, `discipline`, `quality`, `security` or `uploads`.
- `unit` is `percent`, `minutes`, `hours`, `days`, `egp`, `count`, `photos`, `mb`, `characters` or `rating`.
- `proposed: true` marks a new parameter whose number the team still has to confirm.

**GET** `/admin/rules/{code}/history` returns every saved version, newest first: `[{ version, values[], effective_from, set_by, reason }]`.

**POST** `/admin/rules`:

```json
{
  "changes": [{ "code": "PRM-02", "key": "value", "value": 45, "version": 3 }],
  "reason": "Customers asked for more time to pay.",
  "effective_from": "2026-12-15"
}
```

- `version` is the version the admin was looking at. If another admin saved that rule since, the answer is `409 stale` and **nothing** is saved. The app reloads and keeps the admin's typed values.
- Other errors: `422 out_of_range` and `422 invalid` (read-only rule or unknown key).
- Each changed rule becomes a new version. Requests that are already open keep the values from when they started (OI-05).
- The answer is the full updated list of rules.
- Activity: `rulesSaved` (rules).

### Agreements (UC-A25)

**GET** `/admin/agreements` returns, for each version:

- `id`, `kind` (`customer` or `provider`), `version`;
- `effective_from`, `published_at`, `published_by`;
- `summary`;
- `text` or `file_url`;
- `signed` and `total_users`.

**POST** `/admin/agreements` is `multipart/form-data` with `kind`, `effective_from`, `summary`, `text` and `file` (a PDF, optional).

- Either `text` or `file` is required (`422 empty_text`). `422 past_date` if the date is in the past.
- From the effective date, every user signs again at their next login (UC-AU09 A4).
- Activity: `agreementPublished` (agreements).

### Analytics (UC-A21)

**GET** `/admin/analytics?days=30&category=` or `?from=2026-10-01&to=2026-10-31&category=`

- `days` is `7`, `30` or `90`. A custom range is at most 366 days (`422 invalid_range`).
- The answer has `totals`, `daily[]`, `cancellations_by_party`, `rejections_by_reason[]`, `proof_of_work`, `money_by_week[]` and `provider_response[]`. See `AnalyticsData`.
- `provider_response` lists providers with at least 5 requests in the period, lowest answer rate first, at most 10. "Answered" means accepted or rejected before PRM-03 ran out.
- The server counts every number. The app only draws the charts.

### Activity log

**GET** `/admin/activity?area=&admin=&search=&from=&to=&cursor=`: paged, newest first, `{ items, next_cursor }`. `from` and `to` are days (`yyyy-mm-dd`, Cairo time), both included; `422 invalid_range` if `from` is after `to`.

```json
{
  "id": "act-912", "at": "…", "admin_name": "Haneen",
  "area": "disputes", "action": "appealOverturned",
  "target": "Sherif Kamal · #1028",
  "detail": "The WhatsApp message arrived after he left.",
  "link": { "name": "disputes", "params": null, "query": { "tab": "closed", "id": "apl-3" } }
}
```

- `area` is `applications`, `providers`, `customers`, `requests`, `reports`, `disputes`, `fees`, `cancellations`, `payouts`, `categories`, `reviews`, `rules` or `agreements`.
- `link` is the admin app page for the record. Set it to `null` when there is nothing to open.
- `search` matches the target and the detail.

**GET** `/admin/admins` returns the admin names, for the filter.

---

## 12. Still to decide

| Topic | Current placeholder in the app |
| --- | --- |
| Rule numbers for the missed-visit grace time and the no-show waiting time. The open-issue notes reuse PRM-21 and PRM-22. | **PRM-22** = missed visit grace (2 h), **PRM-23** = no-show waiting time (15 min), both shown with `proposed: true` |
| Codes of the open-issue notes OI-20, OI-21, OI-22. They clash with section 8 of the use cases document. | Used as written in the notes |
| A provider misses the repair date an admin set on a warranty claim | Nothing happens automatically yet. Suggested: the case comes back to the admin's Disputes list, and the admin can warn or suspend. |
| Is the 48-hour appeal window a business rule? | Fixed 48 hours |
| The activity diagrams propose PRM-22 for a payment due window (DI-02). The app already uses PRM-22 and PRM-23 as placeholders above. | Not added. When the team decides, the new rule only needs a row in `GET /admin/rules` |
| The partial-work payment limit for a stopped job (UC-A18 A4) | `stopped_work.max_partial_payment` comes from the server; the team decides how it is worked out (for example the service's highest price) |
