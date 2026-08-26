---
trigger: model_decision
description: use this rule when creating or editing src/app/api routes, src/server/services, or src/server/validators
---

# API Layer Rules — School ERP (Next.js Route Handlers)

This project moved from Server Actions calling Mongoose directly to REST route handlers under `src/app/api`, consumed by TanStack Query on the client (see `.claude/rules/query-state-rules.md`). **New server-side code must not use Server Actions for data fetching or mutation.** `"use server"` files under `src/server/actions/**` are legacy and are being deleted domain by domain as each is migrated — do not add to them.

## 1. Module shape

```
src/app/api/<resource>/
├── route.ts              # GET (list), POST (create)
└── [id]/route.ts         # GET (one), PATCH (update), DELETE

src/server/services/<resource>/
└── <verb-noun>.service.ts   # e.g. create-holiday.service.ts, list-holidays.service.ts

src/server/validators/<resource>.validator.ts   # zod schemas, shared with the client feature's schema.<name>.ts
```

No merged files (a route handler must not contain Mongoose queries; a service must not contain `NextResponse`). No service files outside `services/<resource>/`.

## 2. Layer boundaries

| Layer | Allowed | Forbidden |
|---|---|---|
| `route.ts` | parse `req`, call `withAuth`/`withSession`, zod-parse body/query, call one service, return `ok(...)`/`created(...)` | Mongoose queries, business logic |
| `services/*.service.ts` | business logic, Mongoose queries, throwing `AppError` | `NextResponse`, `req`/`res`, HTTP status codes, reading cookies directly |
| `validators/*.validator.ts` | zod schemas only | DB calls, side effects |

## 3. Middleware order (fixed, no skipping, no reordering)

```
route(handler) → withAuth → withSession (if session-scoped) → zod parse → service call → ok(...)
```

- `route()` (`src/server/http/handler.ts`) calls `connectDB()` once and translates thrown errors per `.claude/rules/response-contract-rules.md`.
- `withAuth()` (`src/server/http/auth.ts`) reads the `token` cookie, verifies it with the existing `verifyToken` (`src/server/utils/token.ts`), throws `AppError("Unauthorized", 401)` if missing/invalid, and passes `{ user }` into the handler.
- `withSession()` additionally resolves the active session id — read from the `x-session-id` request header first, falling back to the `session` cookie — validates it's a real `Session._id`, and passes `{ user, sessionId }`. Any query scoped to the current academic session **must** go through this; see rule 4.
- `middleware.ts` at the project root is the outer guard for pages and API routes alike (redirects unauthenticated page requests to `/login`, returns bare `401` JSON for unauthenticated `/api/**` requests) — it is defence-in-depth, not a replacement for `withAuth` inside the route.

## 4. Session scoping ("tenant" analogue)

There is no multi-tenant `tenantId` in this app — the academic **session** (`Session` model) plays that role. Every query on a session-scoped model (`Holiday`, `Class`, `Marks`, `Attendance`, `Assignment`) MUST filter by `session_id`. Missing it is a blocking error, same severity as a missing `tenantId` filter would be.

## 5. Response contract

See `.claude/rules/response-contract-rules.md` — routes call `ok(data, message)` / `created(data, message)` on success; services throw `AppError` on failure. No custom shapes.

## 6. Naming

- Service file: `verb-noun.service.ts` (`create-holiday.service.ts`, `list-sessions.service.ts`).
- Export: `verbNounService` (`createHolidayService`).
- Route file exports the HTTP verbs directly: `export const GET = route(...)`, `export const POST = route(...)`.

## 7. New resource — steps

1. `src/server/validators/<resource>.validator.ts` — zod schemas.
2. `src/server/services/<resource>/*.service.ts` — one file per operation.
3. `src/app/api/<resource>/route.ts` (+ `[id]/route.ts` if needed).
4. `src/features/<resource>/` — see `.claude/rules/feature-structure-rules.md`.
5. UI components in `src/components/<resource>/`, registered in the modal store if they're modals (`.claude/rules/modal-store-rules.md`).

## 8. Reject On Sight

- Mongoose queries inside a `route.ts`.
- `req`/`res`/status codes inside a service.
- A route missing `withAuth` (or `withSession` when the resource is session-scoped).
- A session-scoped query without a `session_id` filter.
- A new file under `src/server/actions/**`.
- Business validation duplicated by hand instead of living in the shared zod validator.

## 9. Conflict

If a request breaks this structure, flag it — do not bend the pattern.
