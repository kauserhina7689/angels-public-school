# ✨ New Feature / Page Workflow

Step-by-step guide for adding any new page, feature, or module to the School ERP.

---

## Step 1 — Classify the feature

Answer these questions before writing any code:

| Question | Answer → Action |
|---|---|
| Is it school-admin only? | Route under `/school/` |
| Is it student-facing only? | Route under `/student/` |
| Does it need auth? | Auth guard in `layout.tsx` already handles it |
| Does it mutate data? | Create a server action in `src/server/actions/` |
| Does it have a form? | Use the canonical form pattern from `form-validation-rules.md` |
| Does it list data? | Add a `loading.tsx` skeleton |

---

## Step 2 — Create the route files

```
src/app/school/<feature>/
  ├── page.tsx          ← Server component (fetch data, render page view)
  ├── loading.tsx       ← Skeleton UI (Suspense boundary)
  └── (optional) layout.tsx  ← Only if this feature needs its own sub-layout
```

**Server component template:**
```tsx
// src/app/school/<feature>/page.tsx
import { FeaturePageView } from "@/components/school/pages/Feature.page";
import { getFeatureData } from "@/server/actions/school/feature";

export default async function FeaturePage() {
  const data = await getFeatureData();
  return <FeaturePageView data={data} />;
}
```

---

## Step 3 — Create the server action

```ts
// src/server/actions/school/feature/get.ts
"use server";

import connectDB from "@/server/DB";
import FeatureModel from "@/server/DB/models/Feature";

export async function getFeatureData() {
  await connectDB();
  return FeatureModel.find({}).lean();
}
```

---

## Step 4 — Create the page view component

```tsx
// src/components/school/pages/Feature.page.tsx
"use client";  // only if it needs interactivity

import { FeatureType } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  data: FeatureType[];
}

export function FeaturePageView({ data }: Props) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border-subtle
                         flex flex-col gap-2 pb-4 mb-6
                         sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Feature Name</h1>
          <p className="text-sm text-muted-foreground">Description</p>
        </div>
      </header>

      {/* Content */}
      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh]
                        text-muted-foreground gap-3">
          <p className="text-base font-medium">No items found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.map((item) => (
            <Card key={item._id}>
              <CardHeader>
                <CardTitle>{item.name}</CardTitle>
              </CardHeader>
              <CardContent>...</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## Step 5 — Add skeleton loading state

```tsx
// src/app/school/<feature>/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function FeatureLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
```

---

## Step 6 — Add to sidebar navigation

Add the nav item to the appropriate sidebar:
- School admin: `src/components/school/sidebar.tsx`
- Student portal: `src/components/students/sidebar.tsx`

```tsx
<SidebarMenuItem>
  <SidebarMenuButton asChild isActive={pathname === "/school/feature"}>
    <Link href="/school/feature">
      <FeatureIcon className="w-4 h-4" />
      Feature Name
    </Link>
  </SidebarMenuButton>
</SidebarMenuItem>
```

---

## Step 7 — TypeScript check

```bash
npx tsc --noEmit
# Must return 0 errors
```

---

## Step 8 — Visual verification

```bash
npm run dev
```

Verify:
- [ ] Route loads correctly.
- [ ] Loading skeleton shows.
- [ ] Data renders correctly.
- [ ] Mobile layout at 375px looks correct.
- [ ] Empty state displays when no data.
- [ ] No console errors.

---

## Step 9 — Code quality checklist

- [ ] No hardcoded colors (only semantic tokens).
- [ ] All forms use react-hook-form + zod.
- [ ] Server actions use connectDB() + try/catch.
- [ ] Loading state on submit buttons.
- [ ] Destructive actions behind AlertDialog.
- [ ] `npx tsc --noEmit` passes.
