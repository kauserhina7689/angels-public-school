---
trigger: model_decision
description: use this rule when writing TanStack Query hooks, query key factories, or anything touching session-scoped client state
---

# Query & Session-State Rules — School ERP

## 1. Client + provider

- One `QueryClient` per app, created inside `src/providers/Providers.tsx` with `useState` (never module-scope in a server-rendered app) and provided via `QueryClientProvider`. Mounted once in `src/app/layout.tsx`.
- Defaults: `staleTime: 60_000`, `retry: 1`, `refetchOnWindowFocus: false`. Override per-query only with a stated reason.
- Devtools (`@tanstack/react-query-devtools`) mounted in development only.

## 2. The session is the tenant analogue — put it in the key

There's no multi-tenant `tenantId` in this app; the active **academic session** plays that role (`useSessionStore`, `src/stores/session.store.ts`). Every query for session-scoped data (holidays, classes, marks, attendance, assignments, results) **must** include the session id as an explicit segment of its query key — never rely on closures or component remounts to invalidate it.

```ts
// keys.<feature>.ts
export const holidayKeys = {
  all:    (sessionId: string) => ["holidays", sessionId] as const,
  list:   (sessionId: string, filters?: Filters) => [...holidayKeys.all(sessionId), "list", filters ?? {}] as const,
  detail: (sessionId: string, id: string) => [...holidayKeys.all(sessionId), "detail", id] as const,
};
```

```ts
// hooks.<feature>.ts
export function useHolidays() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: holidayKeys.list(sessionId),
    queryFn: () => listHolidays(),
    enabled: !!sessionId,
  });
}
```

Switching the active session (`useSetCurrentSession`) does **not** need to clear the whole cache — every session-scoped key changes automatically because `sessionId` is part of it. Only non-session-scoped data (e.g. auth/me) survives a session switch untouched.

## 3. Invalidation

- Mutation hooks invalidate via the feature's own key factory: `queryClient.invalidateQueries({ queryKey: holidayKeys.all(sessionId) })`.
- Never call `router.refresh()` to sync server state after a mutation — that pattern is what this migration replaced. `router.refresh()` is only for actual navigation.
- A read that has a side effect (e.g. the old `getMarks` which seeded zero-value rows) must be split into a plain `useQuery` read and an explicit `useMutation` for the seed/initialize step. A `useQuery` function must be idempotent and side-effect-free — see the `marks` migration note in the project plan.

## 4. Reject On Sight

- A session-scoped query key without the session id.
- `router.refresh()` used to reflect a mutation instead of `invalidateQueries`.
- A `useQuery` whose `queryFn` writes to the database.
- A `QueryClient` created at module scope and shared across requests.
