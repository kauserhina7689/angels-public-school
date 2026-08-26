# 🔐 Authentication & Authorization Rules

These rules govern all auth-related patterns in the School ERP.
Violating these rules can result in broken redirect loops or security gaps.

> **Update:** a root `middleware.ts` now guards `/school/**`, `/student/**`,
> and `/api/**` as the outer layer (redirecting unauthenticated page requests
> to `/login`, returning bare `401` JSON for unauthenticated `/api/**`
> requests). The layout-level `authenticateUser()` guard described below
> stays in place as defence-in-depth for pages. For `/api/**` route handlers,
> use `withAuth`/`withSession` from `src/server/http/auth.ts` — see
> `.claude/rules/api-layer-rules.md` §3. Login/logout for migrated domains go
> through `POST /api/auth/login` and `POST /api/auth/logout` rather than the
> server actions shown below once that domain is migrated (see the plan at
> `/home/arslaan/.claude/plans/i-want-to-use-curious-leaf.md`, Phase 3 §1).

---

## 1. Auth Architecture Overview

```
Browser
  └── JWT stored in HttpOnly cookie ("token")
        └── layout.tsx calls authenticateUser() [server-side]
              └── verifyToken(token) → { _id, number, role }
                    └── redirect("/login") if invalid
                    └── redirect("/school") if student hits /student
                    └── redirect("/student") if school hits /school
```

**Two user roles:**
| Role | Portal URL | Redirect if wrong role |
|------|-----------|------------------------|
| `"school"` | `/school/*` | Redirect to `/student` |
| `"student"` | `/student/*` | Redirect to `/school` |

---

## 2. authenticateUser() Usage

`authenticateUser()` is a **server-side only** function.

```ts
// ✅ CORRECT — call in layout.tsx (server component)
const { role, _id } = await authenticateUser();

// ❌ WRONG — never call in client components
// "use client"
// const user = await authenticateUser();  ← TypeScript error + runtime crash
```

---

## 3. Layout-Level Auth Guard

Auth guards are enforced in layout, NEVER in page.tsx:

```tsx
// src/app/school/layout.tsx
import { authenticateUser } from "@/server/actions/auth";
import { redirect } from "next/navigation";

export default async function SchoolLayout({ children }) {
  const { role } = await authenticateUser();
  if (role === "student") redirect("/student");
  return <>{children}</>;
}
```

---

## 4. Login Form Pattern

```tsx
// login-from.tsx
"use client";

import { useTransition } from "react";
import { loginAction } from "@/server/actions/auth";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const toastId = toast.loading("Logging in...");
      const result = await loginAction({
        number: data.get("number") as string,
        password: data.get("password") as string,
      });
      if (!result.status) {
        toast.error(result.message, { id: toastId });
        return;
      }
      toast.success("Login successful", { id: toastId });
      router.push(result.role === "school" ? "/school" : "/student");
    });
  }
  // ...
}
```

---

## 5. Logout Pattern

```tsx
// logoutDialog.tsx — uses AlertDialog for confirmation
<AlertDialogAction
  onClick={async () => {
    await logoutAction();
    router.push("/login");
  }}
>
  Confirm Logout
</AlertDialogAction>
```

`logoutAction()` deletes the JWT cookie server-side.

---

## 6. JWT Payload Shape

```ts
// src/server/utils/token.ts
interface JWTPayload {
  _id: string;         // MongoDB ObjectId as string
  number: number;      // Login phone/roll number
  role: "school" | "student";
}
```

Never add sensitive data (passwords, secrets) to the JWT payload.

---

## 7. Cookie Handling

* Cookie name: `"token"`
* Access via: `cookies().get("token")?.value` (server-side only, from `next/headers`)
* Set during login server action with `httpOnly: true, sameSite: "strict"`
* Cleared during logout server action

---

## 8. Protected Page Access Pattern

For pages that need the user identity (e.g., student portal shows student's own data):

```ts
// src/app/student/page.tsx (server component)
import { authenticateUser } from "@/server/actions/auth";
import { getStudentData } from "@/server/actions/student/...";

export default async function StudentPage() {
  const { _id } = await authenticateUser();
  const data = await getStudentData(_id);
  return <StudentView data={data} />;
}
```
