# ✅ Code Review Checklist

Use this checklist before marking any PR / task as complete.

---

## 🎨 Design System

- [ ] No hardcoded colors (`bg-white`, `text-gray-*`, `bg-blue-*`, etc.)
- [ ] Uses semantic OKLCH tokens (`bg-surface`, `text-foreground`, `border-border-subtle`, etc.)
- [ ] Icons from `lucide-react` only
- [ ] Imports from `@/components/ui/` (NOT `@/components/oldui/`)
- [ ] `<Skeleton>` loading states exist for all data-fetching pages

---

## 📐 Layout

- [ ] No duplicate outer padding in page.tsx (only layout.tsx sets main padding)
- [ ] Page has sticky header with title + CTA
- [ ] Responsive grid uses canonical classes from `layout-rules.md`
- [ ] Mobile layout verified at 375px
- [ ] Empty state pattern applied when data.length === 0

---

## 📋 Forms

- [ ] Uses react-hook-form + zodResolver
- [ ] Uses useTransition (not raw useState async)
- [ ] Submit button shows Loader2 spinner while isPending
- [ ] All form controls disabled while isPending
- [ ] Toast: loading → success/error lifecycle
- [ ] form.reset() on success
- [ ] Dialog closes on success

---

## 🗄️ Data & Auth

- [ ] Server actions call connectDB() before any Mongoose operation
- [ ] Server actions return { status, message, error? }
- [ ] Queries use .lean() for serializable output
- [ ] Auth guards in layout.tsx — NOT in page.tsx
- [ ] No sensitive data in JWT payload

---

## 🔐 Security

- [ ] Destructive actions use <AlertDialog> confirmation
- [ ] No direct DOM manipulation bypassing React

---

## 🟢 TypeScript

- [ ] `npx tsc --noEmit` returns 0 errors
- [ ] No `any` types (use proper interfaces)
- [ ] Props interfaces defined

---

## 🧪 Testing

- [ ] Feature works end-to-end in dev server
- [ ] No console errors
- [ ] Network requests succeed (check toast messages)
