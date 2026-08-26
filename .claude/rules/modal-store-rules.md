---
trigger: model_decision
description: use this rule when creating or editing any modal/dialog component, or wiring a button that opens one
---

# Centralized Modal Store Rules — School ERP

All modals are opened through one Zustand store so any part of the app can open any modal without prop-drilling. This replaces the old pattern of a modal owning its own `useState` open flag plus a parent-drilled `selectedX`/`setSelectedX` pair.

## 1. Store shape — `src/stores/modal.store.ts`

```ts
type ModalPayloads = {
  "holiday.upsert": { holiday?: HolidayType };
  "holiday.delete": { holiday: HolidayType };
  "session.upsert": { session?: SessionSummary };
  // add one entry per modal as it's migrated
};
type ModalKey = keyof ModalPayloads;
```

The store holds a **stack** of `{ key, props }`, not a single slot — some modals open another modal on top of themselves (e.g. a confirmation dialog launched from inside a form). `openModal(key, props)` pushes, `closeModal(key?)` pops (a specific key or the top), `closeAll()` clears.

## 2. `ModalRenderer`

`src/components/modals/ModalRenderer.tsx` is mounted once per portal layout (`school/layout.tsx`, later `student/layout.tsx`). It reads the stack and lazily renders the component registered for each open key. No page or component ever imports a modal component directly except the registry inside `ModalRenderer`.

## 3. Modal component rules

A modal component (living in `src/components/<feature>/`, never in `src/features/`):

- takes **no props** — it reads its payload with `useModalProps<"holiday.upsert">("holiday.upsert")`;
- owns no open/close `useState` and no `useEffect` that force-opens itself when a parent sets a selection — `open` is `true` whenever its key is on the stack;
- calls `closeModal("holiday.upsert")` on cancel and on mutation success (inside the mutation hook's `onSuccess`, per `.claude/rules/query-state-rules.md`);
- calls a mutation hook from `src/features/<feature>/hooks.<feature>.ts` — never `api.*` directly, never a server action.

Trigger sites become a plain click handler anywhere in the tree:

```tsx
<Button onClick={() => openModal("holiday.upsert", { holiday })}>Edit</Button>
```

`<DialogTrigger>`/`<AlertDialogTrigger>` are not used for store-driven modals — the `<Dialog open={isOpen}>` (or `<AlertDialog open={isOpen}>`) is controlled directly from the store.

## 4. Reject On Sight

- Modal open/close state held in local `useState` instead of the modal store.
- A modal component that accepts the entity it edits as a prop instead of reading it from `useModalProps`.
- A trigger button wrapped in `<DialogTrigger>` for a store-driven modal.
- A modal component placed under `src/features/`.
- A new modal added without a corresponding entry in `ModalPayloads` and the `ModalRenderer` registry.
