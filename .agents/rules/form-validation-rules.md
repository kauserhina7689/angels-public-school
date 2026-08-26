# 📋 Form & Validation Rules (LEGACY — server-action forms only)

> **⚠️ Superseded for migrated/new features.** Forms for any migrated domain,
> or any new feature, use react-hook-form + zod + a TanStack Query mutation
> hook, not a server action. The zod schema lives in
> `src/features/<feature>/schema.<feature>.ts` (shared with the API route's
> validator), not co-located in the form component. Modal forms are driven by
> the Zustand modal store, not local `open`/`onOpenChange` state. See
> `.claude/rules/feature-structure-rules.md`,
> `.claude/rules/query-state-rules.md`, and
> `.claude/rules/modal-store-rules.md`. The rules below apply only to forms
> in domains not yet migrated — check
> `/home/arslaan/.claude/plans/i-want-to-use-curious-leaf.md`.

Mandatory rules for all forms in the School ERP. Every form MUST follow
react-hook-form + zod + server actions pattern.

---

## 1. Form Stack

| Layer         | Library                          |
|---------------|----------------------------------|
| Form state    | `react-hook-form` (`useForm`)    |
| Schema        | `zod` (`z.object(...)`)          |
| Resolver      | `@hookform/resolvers/zod`        |
| Server action | `"use server"` Next.js actions   |
| Feedback      | `sonner` toast                   |
| Primitives    | `<Form>`, `<FormField>`, `<FormItem>`, `<FormLabel>`, `<FormControl>`, `<FormMessage>` from `@/components/ui/form` |

---

## 2. Canonical Form Pattern

```tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { myServerAction } from "@/server/actions/...";

// 1. Zod schema — co-locate with form
const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  // ...
});
type FormValues = z.infer<typeof schema>;

export function MyForm() {
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  });

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      const toastId = toast.loading("Saving...");
      try {
        const result = await myServerAction(values);
        if (!result.status) {
          toast.error(result.message, { id: toastId, description: result.error });
          return;
        }
        toast.success(result.message, { id: toastId });
        form.reset();
      } catch {
        toast.error("An unexpected error occurred.", { id: toastId });
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</>
          ) : (
            "Save"
          )}
        </Button>
      </form>
    </Form>
  );
}
```

---

## 3. Mandatory Rules

### 3.1 Always use `useTransition` for server actions
* **Never** use `useState` + `async onClick` for form submissions.
* `useTransition` keeps UI responsive during server roundtrip.

### 3.2 Toast loading → success/error lifecycle
```
toast.loading("...") → returns toastId
  ↓ await serverAction()
  ↓ success: toast.success("...", { id: toastId })
  ↓ failure: toast.error("...", { id: toastId, description: err })
  ↓ catch:   toast.error("Unexpected error", { id: toastId })
```

### 3.3 Form reset after success
Always call `form.reset()` after a successful submission to clear fields.

### 3.4 Disable ALL controls while pending
```tsx
<Input disabled={isPending} {...field} />
<Button disabled={isPending} type="submit">...</Button>
```

### 3.5 Zod schema lives in the same file as the form
Do NOT import schemas from a separate file unless shared across 3+ forms.

---

## 4. Server Action Response Shape

All server actions MUST return a consistent shape:

```ts
// success
return { status: true, message: "Student added successfully." };

// failure (known)
return { status: false, message: "Student already exists.", error: "Duplicate serial number." };

// failure (unknown) — caught in catch block
return { status: false, message: "Something went wrong.", error: String(e) };
```

---

## 5. Dialog/Modal Forms

Forms inside `<Dialog>` or `<Sheet>` must:
1. Call `form.reset()` when the dialog closes (use `onOpenChange`).
2. Pass `open` and `onOpenChange` as controlled props.
3. Close dialog on success by calling `setOpen(false)`.

```tsx
<Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) form.reset(); }}>
```

---

## 6. File Upload Fields

Student image upload uses Cloudinary (see `src/lib/cloudinary.ts`):
1. On file select, show a `<Skeleton>` preview.
2. Upload happens inside the `onSubmit` handler BEFORE the server action call.
3. Pass `image_url` and `image_public_id` as form fields.
