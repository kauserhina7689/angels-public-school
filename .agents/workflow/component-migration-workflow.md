# 🔄 Component Migration Workflow

Step-by-step checklist for migrating any component from `@/components/oldui/`
to `@/components/ui/` (the fresh Dolfin School ERP design system).

Follow this workflow for EVERY single file — do not batch or skip steps.

---

## Pre-Migration Checklist (run once before starting)

- [ ] `npx tsc --noEmit` passes with 0 errors on the current branch.
- [ ] Identify which `@/components/ui/` primitives the component needs.
- [ ] Confirm every needed primitive exists in `src/components/ui/`.
      If missing → run the **Missing Primitive Sub-workflow** below first.

---

## Step-by-Step Migration for a Single Component

### Step 1 — Identify all oldui imports

```bash
# Find every import from oldui in the target file:
grep -n "oldui" src/components/school/modals/addStudentForm.tsx
```

List each imported primitive:
- Example: `Button`, `Input`, `Dialog`, `Form`, `FormField`, `Label`

---

### Step 2 — Verify primitives exist in @/components/ui/

```bash
ls src/components/ui/
```

For each primitive needed, confirm the file exists. If any is missing → go to
**Missing Primitive Sub-workflow**.

---

### Step 3 — Update imports

Change every import from:
```tsx
import { X } from "@/components/oldui/x";
import { X } from "../oldui/x";
```
To:
```tsx
import { X } from "@/components/ui/x";
```

---

### Step 4 — Update className tokens

Replace hardcoded Tailwind color classes with semantic tokens per
`.agents/rules/frontend-ui-rule.md` and `.agents/rules/component-design-rules.md`:

| Old class | Replacement |
|-----------|-------------|
| `bg-white` | `bg-card` or `bg-surface` |
| `text-gray-800` | `text-foreground` |
| `text-gray-500`, `text-gray-400` | `text-muted-foreground` |
| `border-gray-200` | `border-border-subtle` |
| `hover:bg-gray-50` | `hover:bg-surface` |
| `bg-blue-50` | `bg-primary-subtle` |
| `text-blue-600` | `text-primary` |
| `bg-red-100 text-red-700` | `bg-destructive-subtle text-destructive-subtle-foreground` |
| `bg-green-100 text-green-700` | `bg-success-subtle text-success-subtle-foreground` |
| `bg-indigo-100 text-indigo-700` | `bg-info-subtle text-info-subtle-foreground` |
| `rounded-lg` → keep if intentional | Use `rounded-xl` for cards, `rounded-md` for inputs |
| `shadow-xl` | `shadow-lg` (use CSS var shadows) |

---

### Step 5 — Apply layout rules

Check per `.agents/rules/layout-rules.md`:
- [ ] No redundant `p-6` / `p-8` on the root div (layout.tsx owns this).
- [ ] Page header uses the canonical sticky header pattern.
- [ ] Responsive grid uses canonical classes.
- [ ] Empty state uses the canonical empty state pattern.

---

### Step 6 — Apply form rules (if component has a form)

Check per `.agents/rules/form-validation-rules.md`:
- [ ] Uses `react-hook-form` + `zodResolver`.
- [ ] Uses `useTransition` — NOT raw async state.
- [ ] Submit button shows `<Loader2 animate-spin>` while `isPending`.
- [ ] All controls disabled while `isPending`.
- [ ] Toast follows loading → success/error lifecycle.
- [ ] `form.reset()` on success.
- [ ] Dialog closes on success.

---

### Step 7 — TypeScript check

```bash
npx tsc --noEmit
```

Must return **0 errors**. Fix any type issues before proceeding.

---

### Step 8 — Visual verification (dev server)

```bash
npm run dev
```

- [ ] Component renders correctly.
- [ ] Responsive layout intact (check mobile 375px + desktop 1280px).
- [ ] Form submits and shows correct toasts.
- [ ] Dialog opens/closes correctly.
- [ ] Loading state shows during submission.

---

### Step 9 — Mark complete

Update the task list in `task.md` — mark the file as `[x]`.

---

## Missing Primitive Sub-workflow

When a needed primitive (e.g., `form.tsx`, `scroll-area.tsx`) does NOT exist:

1. Check if it exists in `@/components/oldui/` — copy its content as a starting base.
2. Rewrite it using:
   - Correct Radix UI package import.
   - OKLCH semantic tokens instead of hardcoded colors.
   - `cn()` utility from `@/lib/utils`.
3. Run `npm install @radix-ui/<package>` if the Radix dep is missing.
4. Run `npx tsc --noEmit` — confirm 0 errors.
5. Continue with the main migration.

**Priority missing primitives (create these first, in order):**
1. `src/components/ui/form.tsx` ← CRITICAL (used by all 7 modal forms)
2. `src/components/ui/label.tsx`
3. `src/components/ui/scroll-area.tsx`
4. `src/components/ui/textarea.tsx`

---

## Migration Order (recommended sequence)

Migrate in this order to minimize cascading failures:

```
Phase 1 — Primitives
  → form.tsx, label.tsx, scroll-area.tsx, textarea.tsx

Phase 2 — Common components (shared across both portals)
  → logoutDialog.tsx
  → sessionSelector.tsx
  → DatePicker.tsx
  → PrintButton.tsx

Phase 3 — Navigation (school)
  → schoolHeader.tsx
  → sidebar.tsx (school)
  → MobileNav.tsx (school)

Phase 4 — Navigation (student)
  → StudentsHeader.tsx
  → sidebar.tsx (student)
  → MobileNav.tsx (student)

Phase 5 — School modals (import form.tsx)
  → addClass.tsx
  → editSession.tsx
  → addStudentForm.tsx
  → addAssignment.tsx
  → addHolidayDialog.tsx
  → deleteAssignmentModal.tsx
  → deleteHolidayModal.tsx
  → ClassChangeAlertModal.tsx

Phase 6 — School page views
  → studentsPage.tsx
  → AttendancePage.tsx
  → Marks.page.tsx
  → Assignment.page.tsx
  → Holiday.page.tsx
  → sessions.page.tsx
  → Class.page.tsx

Phase 7 — Student portal pages
  → student/page.tsx
  → student/attendance/page.tsx
  → student/assignments/page.tsx
  → student/results/page.tsx
  → student/notifications/page.tsx

Phase 8 — School route pages
  → school/page.tsx
  → school/marks/page.tsx

Phase 9 — Auth
  → login/login-from.tsx

Phase 10 — Loading skeletons
  → All loading.tsx files

Phase 11 — Loading skeletons (remaining)
  → MarkspageSelector.tsx
  → resultSelector.tsx
```

---

## Completion Criteria

Migration is COMPLETE when:
- [ ] Zero files import from `@/components/oldui/` (verify with grep).
- [ ] `npx tsc --noEmit` returns 0 errors.
- [ ] All pages render on dev server without console errors.
- [ ] `src/components/oldui/` directory can be safely deleted.

```bash
# Verification command
grep -r "oldui" src/ --include="*.tsx" --include="*.ts" | grep -v "node_modules"
# Should return: no output
```
