---
trigger: model_decision
description: use this rule when creating or editing frontend features under src/features or their consuming components
---

# Feature Structure Rules — School ERP (`src/features`)

## 1. Feature shape

```
feature-name/
├── api.<feature>.ts
├── hooks.<feature>.ts
├── keys.<feature>.ts
├── schema.<feature>.ts
├── types.<feature>.ts
├── utils.<feature>.ts   (optional)
└── index.ts
```

No missing core files (`api`/`hooks`/`types`/`keys`). No files outside this set without justification.

## 2. Layer responsibilities

| Layer | Allowed | Forbidden |
|---|---|---|
| `api.*.ts` | axios calls via `import { api } from "@/lib/axios"`, typed `Promise<ApiSuccess<T>>` returns | React Query, toast, routing |
| `hooks.*.ts` | `useQuery`/`useMutation`, toast feedback (`sonner`), routing on success, query-key usage from `keys.*.ts` | raw axios calls, UI markup |
| `keys.*.ts` | query key factory functions, always including `sessionId` for session-scoped data — see `.claude/rules/query-state-rules.md` | side effects |
| `types.*.ts` | feature-scoped request/response/model types | global/shared types |
| `schema.*.ts` | zod schemas, `z.infer` types — the **same** schema the API route validates against (mirrors `src/server/validators/<resource>.validator.ts`) | API calls, side effects |
| `utils.*.ts` | pure functions | API calls, React state |
| `index.ts` | re-exports only | new logic |

## 3. API layer rule

- All calls go through `import { api } from "@/lib/axios"`.
- Every function returns `Promise<ApiSuccess<T>>`.
- No axios calls anywhere outside `api.*.ts`.
- On error, axios's interceptor (`src/lib/axios.ts`) has already normalized the rejection into an `ApiError` — don't re-wrap it.

## 4. Hooks layer rule

- All server state goes through `@tanstack/react-query`.
- `onSuccess`/`onError` handle `toast` (from `sonner`) and routing (`useRouter`) — **every** mutation hook must have both, no silent failures.
- On mutation success, invalidate the relevant query keys from `keys.*.ts` — do not rely on `router.refresh()`.
- Components never call `api.*` directly — only via a hook.

## 5. Types & schema rule

- Feature-specific types live in `types.<feature>.ts` only.
- Global/shared types belong in `src/types/` — never duplicate them in a feature.
- Form validation uses `zod` in `schema.<feature>.ts`; infer types with `z.infer`, don't hand-write duplicates.

## 6. Isolation rule

- A feature may only import from another feature's `index.ts`, never its internals.
- No circular imports between features.

## 7. UI boundary rule

- No React components inside `src/features`.
- Feature-specific UI components MUST be placed in `src/components/<feature-name>/` (e.g. `src/components/holiday/`). NEVER place components in `src/features/<feature-name>/components/`.
- No business logic inside components — delegate to hooks/utils.
- Modal components additionally follow `.claude/rules/modal-store-rules.md` — no local open/close `useState`, no props for the entity being edited.

## 8. Reject On Sight

- Axios call inside a component.
- Axios call inside `hooks.*.ts` bypassing `api.*.ts`.
- Global type defined inside a feature's `types.*.ts`.
- Business logic inside a component.
- A React component located anywhere inside the `src/features/` directory.
- Import reaching into another feature's non-`index` file.
- Missing toast/error handling in a mutation hook.
- A query key for session-scoped data that doesn't include the session id.

## 9. Conflict

If a request breaks this structure, flag it — do not bend the pattern.
