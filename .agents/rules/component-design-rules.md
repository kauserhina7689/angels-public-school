# 🧩 Component Design & Architecture Rules

Rules for all React component authoring — server vs client boundaries,
naming conventions, prop patterns, and design system compliance.

---

## 1. Client vs Server Component Decision Tree

```
Is this component fetching data (DB, auth)?
  └── YES → Server Component (no "use client")
  └── NO → Is this component using:
             - useState / useEffect / useRef?
             - Event handlers (onClick, onSubmit)?
             - Browser APIs?
             - useRouter / useSearchParams / usePathname?
               └── YES → Client Component ("use client" at top)
               └── NO  → Server Component (default, preferred)
```

---

## 2. File Naming & Location

| Component type | Location | Naming |
|---------------|----------|--------|
| Shadcn UI primitives | `src/components/ui/` | `kebab-case.tsx` |
| School admin components | `src/components/school/` | `PascalCase.tsx` |
| School admin page views | `src/components/school/pages/` | `PascalCase.page.tsx` |
| School admin modals | `src/components/school/modals/` | `actionNounModal.tsx` |
| Student components | `src/components/students/` | `PascalCase.tsx` |
| Common (shared) | `src/components/common/` | `PascalCase.tsx` |
| Hooks | `src/hooks/` | `use-kebab-case.tsx` |

---

## 3. Component Anatomy

```tsx
// 1. Directives ("use client" if needed)
// 2. React & Next.js imports
// 3. Shadcn UI primitive imports (from @/components/ui/...)
// 4. Server action imports (from @/server/actions/...)
// 5. Type imports (from @/lib/types, DB models)
// 6. Local utility imports
// 7. Constants & Zod schemas (co-located)
// 8. Component function — named export preferred
// 9. Sub-components (if small, co-located at bottom)
// 10. Default export (only one per file)
```

---

## 4. Props Pattern

Always define props as a TypeScript interface:

```tsx
interface StudentCardProps {
  student: StudentType;
  onEdit?: () => void;
  isSelected?: boolean;
}

export function StudentCard({ student, onEdit, isSelected = false }: StudentCardProps) {
  // ...
}
```

---

## 5. Design Token Compliance

All components MUST use semantic tokens — never hardcoded Tailwind color scales.

✅ ALLOWED:
```tsx
className="bg-surface border border-border-subtle text-foreground"
className="text-muted-foreground"
className="bg-primary text-primary-foreground"
className="bg-success-subtle text-success-subtle-foreground border-success-border"
```

❌ FORBIDDEN:
```tsx
className="bg-white text-gray-800"
className="bg-blue-500 hover:bg-blue-600"
className="border-gray-200"
className="text-red-600"      // ← use text-destructive-subtle-foreground instead
```

Exception: `reportCard.tsx` and print-only components may use raw colors since
they output to physical paper and must not rely on CSS variables.

---

## 6. Icon Usage

Always use Lucide icons from `lucide-react`. Size with `className`:

```tsx
import { BookOpen, Users, GraduationCap } from "lucide-react";

<BookOpen className="w-5 h-5 text-muted-foreground" />
```

Never install other icon libraries.

---

## 7. Loading Skeletons

Every data-fetching page must have a `loading.tsx` using `<Skeleton>` from
`@/components/ui/skeleton`:

```tsx
// src/app/school/students/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentsLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
```

---

## 8. Modal / Dialog Lifecycle

```tsx
// ✅ Controlled dialog pattern
const [open, setOpen] = useState(false);

function handleSuccess() {
  setOpen(false);
  form.reset();
  router.refresh();
}

<Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild>
    <Button>Add Student</Button>
  </DialogTrigger>
  <DialogContent>
    <MyForm onSuccess={handleSuccess} />
  </DialogContent>
</Dialog>
```

---

## 9. Accessibility Minimums

* All `<img>` tags must have a meaningful `alt` attribute.
* Icon-only buttons must have `aria-label`.
* Form fields must be wrapped in `<FormItem>` → `<FormLabel>` → `<FormControl>` → `<FormMessage>`.
* Interactive elements must be keyboard reachable (use Shadcn primitives which handle this).
