---
trigger: model_decision
description: use this rule when creating or editing API route handlers, services, or anything that returns a response to the client
---

# Response Contract Rules — School ERP

## 1. The Contract

Every `/api/**` route returns exactly one of two shapes. No third shape, ever.

```ts
// src/types/api.ts
export interface FieldError { field: string; message: string }

export interface ApiSuccess<T = null> {
  success: true;
  message: string;
  data: T;          // null, never omitted
}

export interface ApiError {
  success: false;
  message: string;
  errors: FieldError[];   // [] if there's nothing field-specific to report
  code?: string;
}
```

- Success: `{ success: true, message, data }`. `data` is present even when there's nothing to return — use `null`, never drop the key.
- Error: `{ success: false, message, errors }`. `errors` is always an array, even when empty.
- Never return `{status}`, `{sucess}`, `{error: boolean}`, a bare array, or an object with no flag at all. These are the exact shapes this migration replaced — see `.claude/rules/api-layer-rules.md` for why.

## 2. HTTP status map

| Status | When |
|---|---|
| 200 | successful read/update |
| 201 | successful create |
| 400 | validation failure (zod) |
| 401 | unauthenticated |
| 403 | forbidden (wrong role) |
| 404 | not found |
| 409 | conflict — Mongo duplicate key (`error.code === 11000`) |
| 500 | unexpected — log the real error server-side, return a generic message |

## 3. How errors are produced

Services never construct a response. They `throw new AppError(message, status, errors?)` (`src/server/http/errors.ts`). The `route()` wrapper (`src/server/http/handler.ts`) is the **only** place that turns a thrown error into an `ApiError` JSON body:

- `AppError` → passed through as-is.
- `ZodError` → 400, `errors` built from `error.issues` (`field: issue.path.join(".")`, `message: issue.message`).
- Mongo `code === 11000` → 409, `errors` built from `Object.keys(error.keyValue)`.
- anything else → 500, generic message, real error goes to `console.error`, never to the client.

## 4. Never leak

- Never put a password hash, JWT, or raw Mongo error into `data` or `message`.
- Never `String(error)` into a user-facing field (the old codebase did this in several actions — don't repeat it).

## 5. Reject On Sight

- A route or service returning anything other than `ApiSuccess`/`ApiError`.
- A service catching an error and returning a response instead of throwing `AppError`.
- Mongo `code === 11000` handled ad-hoc inside a service instead of in the shared `route()` wrapper.
- `data` key omitted on success.

## 6. Conflict

If a request breaks this contract, flag it — do not bend it.
