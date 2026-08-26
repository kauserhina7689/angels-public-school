# 🗄️ Data Fetching & Server Action Rules (LEGACY)

> **⚠️ Superseded.** This project is migrating off Server Actions to REST route
> handlers + TanStack Query + Zustand. For any domain already migrated, or any
> new feature, follow `.claude/rules/api-layer-rules.md`,
> `.claude/rules/response-contract-rules.md`,
> `.claude/rules/feature-structure-rules.md`, and
> `.claude/rules/query-state-rules.md` instead — see
> `/home/arslaan/.claude/plans/i-want-to-use-curious-leaf.md` for the migration
> plan and which domains have moved. The rules below still apply **only** to
> `src/server/actions/**` files that have not yet been migrated. Do not add
> new files under `src/server/actions/**`.

Mandatory conventions for all data fetching, server action authoring, and database access.

---

## 1. Architecture Overview (legacy domains only)

```
Browser (Client Component)
  └── calls Server Action  ("use server" function)
        └── connectDB()
        └── Mongoose Model query
        └── returns plain JS object (NOT Mongoose doc)
```

New code has no API Routes restriction — the opposite is now true: new data flows through `src/app/api/**` route handlers. This section describes the old pattern for domains not yet migrated.

---

## 2. connectDB() Usage

Every server action MUST call `connectDB()` before any Mongoose operation.

```ts
"use server";
import connectDB from "@/server/DB";
import Student from "@/server/DB/models/student";

export async function getStudents() {
  await connectDB();
  const students = await Student.find({}).lean();
  return students;
}
```

* **Never** assume the DB is already connected. Call `connectDB()` at the top of every action.
* `connectDB()` is idempotent — safe to call multiple times.

---

## 3. Server Action File Organization

```
src/server/actions/
  auth/           → login, logout, authenticateUser
  admin/          → cross-tenant admin utilities (e.g., getSessions)
  school/
    students/     → CRUD for students
    attendance/   → mark, get attendance
    marks/        → add, update marks
    assignment/   → CRUD for assignments
    holiday/      → CRUD for holidays
    classes.ts    → getClasses, addClass
    sessions.ts   → getSessions, addSession
  student/
    assignments/  → student-facing assignment queries
    attendance/   → student attendance
    results/      → student result queries
  dev/            → one-off seed/utility scripts (excluded from production)
```

Each file exports **named functions only** — no default exports in server actions.

---

## 4. Lean Queries & Serialization

Mongoose documents are NOT serializable — ALWAYS use `.lean()` or `.toObject()`:

```ts
// ✅ correct — plain JS object
const student = await Student.findById(id).lean();

// ❌ wrong — Mongoose Document cannot be passed to client components
const student = await Student.findById(id);
```

For populated queries:
```ts
const cls = await Class.findById(id)
  .populate("students", "name rollnumber image_url")
  .lean();
```

---

## 5. Auth Pattern

Authentication runs server-side via `authenticateUser()` — called in `layout.tsx`, NOT in page components.

```ts
// src/server/actions/auth/index.ts
export async function authenticateUser() {
  const token = cookies().get("token")?.value;
  if (!token) redirect("/login");
  const payload = verifyToken(token); // returns { _id, number, role }
  if (!payload) redirect("/login");
  return payload;
}
```

**Role-based redirect** (already in layouts):
```ts
// school/layout.tsx
const { role } = await authenticateUser();
if (role === "student") redirect("/student");

// student/layout.tsx
const { role } = await authenticateUser();
if (role === "school") redirect("/school");
```

**Never** call `authenticateUser()` from a client component — server-only.

---

## 6. Error Handling in Server Actions

```ts
export async function addStudentAction(data: StudentInput) {
  try {
    await connectDB();
    // ... mongoose operations
    return { status: true, message: "Student added successfully." };
  } catch (e) {
    console.error("[addStudentAction]", e);
    return {
      status: false,
      message: "Failed to add student.",
      error: e instanceof Error ? e.message : String(e),
    };
  }
}
```

* Use `try/catch` at the top level of every action.
* Log errors server-side with a namespaced prefix: `[actionName]`.
* Return structured `{ status, message, error? }`.

---

## 7. Revalidation & Router Refresh (legacy domains only — migrated domains use query invalidation, see `.claude/rules/query-state-rules.md`)

After a mutation, the client must refresh the Next.js cache. Two patterns:

```tsx
// Pattern A — router.refresh() (preferred for client components)
import { useRouter } from "next/navigation";
const router = useRouter();
// after success:
router.refresh();

// Pattern B — revalidatePath() (server-only, use inside server actions)
import { revalidatePath } from "next/cache";
revalidatePath("/school/students");
```

**Use `router.refresh()`** in client components.  
**Use `revalidatePath()`** only when the action and the page are on the same server boundary.

---

## 8. Type Safety

* All Mongoose model types live in `src/lib/types.ts` (lean/serialized) and `src/server/DB/models/*.ts` (Mongoose Document types).
* Server actions must accept typed inputs — define a `type Input = { ... }` or use zod schema's `z.infer<>`.
* Client-to-server data transfer via `FormData` is ONLY acceptable for file uploads.
