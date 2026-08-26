# 🎨 Frontend UI & Design System Architecture Rules

This rule file defines mandatory guidelines for all frontend development, UI design system implementation, and component refactoring in this repository.

---

## 1. Shadcn UI First
* **Rule**: All new and refactored UI components MUST use Shadcn UI primitives located in `@/components/ui/`.
* **Legacy Components**: Legacy components in `@/components/oldui/` are preserved for backward compatibility and should be progressively migrated to `@/components/ui/`.
* **Standard Imports**:
  ```tsx
  import { Button } from "@/components/ui/button";
  import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
  import { Badge } from "@/components/ui/badge";
  ```

---

## 2. Zero Hardcoded Colors
* **Rule**: NEVER use hex color values (e.g. `#1e293b`, `#3b82f6`) or static Tailwind color scales (e.g. `bg-blue-500`, `text-gray-400`, `border-red-200`).
* **Semantic Tokens**: Always use semantic OKLCH theme tokens defined in `src/app/globals.css`:
  * **Surfaces**: `bg-background`, `bg-surface`, `bg-surface-raised`, `bg-card`, `bg-popover`
  * **Brand & Accents**: `bg-primary`, `text-primary-foreground`, `bg-primary-subtle`, `bg-secondary`, `bg-accent`
  * **Soft Status Tokens**:
    * **Success**: `bg-success-subtle`, `text-success-subtle-foreground`, `border-success-border`
    * **Warning**: `bg-warning-subtle`, `text-warning-subtle-foreground`, `border-warning-border`
    * **Info**: `bg-info-subtle`, `text-info-subtle-foreground`, `border-info-border`
    * **Destructive**: `bg-destructive-subtle`, `text-destructive-subtle-foreground`, `border-destructive-border`
  * **Lines & Rings**: `border-border`, `border-border-subtle`, `border-border-strong`, `ring-ring`

---

## 3. Single-Source Layout Padding
* **Rule**: Main page container padding (`p-6`, `px-8`, `py-6`) MUST be controlled strictly by the parent layout component (`layout.tsx`).
* **No Duplicate Outer Padding**: Individual page components (`page.tsx`) must NOT add redundant top or outer padding wrappers (such as `p-6`, `pt-6`, `p-8`) that result in cumulative double padding.

---

## 4. Promise & Loading States
* **Rule**: All asynchronous action buttons and forms MUST show clear loading states during pending requests (`isPending` / `isLoading`).
* **Interactive Control Locking**: Controls MUST be disabled while pending, rendering a spinning loader:
  ```tsx
  <Button disabled={isPending} type="submit">
    {isPending ? (
      <>
        <Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving...
      </>
    ) : (
      "Save Record"
    )}
  </Button>
  ```

---

## 5. Destructive Action Confirmations
* **Rule**: Destructive actions (deleting students, deleting assignments, removing sessions) MUST NEVER execute immediately on a single click.
* **Confirmation Dialog**: Require user confirmation via `<AlertDialog>` from `@/components/ui/alert-dialog` with explicit destructive branding:
  ```tsx
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button variant="soft-destructive">Delete</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
        <AlertDialogDescription>
          This action cannot be undone.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction className="bg-destructive text-destructive-foreground">
          Confirm Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
  ```
