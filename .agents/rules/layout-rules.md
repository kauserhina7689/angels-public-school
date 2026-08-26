# 📐 Layout Architecture Rules

This rule file defines mandatory layout, spacing, responsiveness, and page-anatomy
guidelines for the School ERP. Follow these rules on every new or migrated page.

---

## 1. Portal Layout Anatomy

Both portals (school admin & student) share the same three-zone layout:

```
┌──────────────────────────────────────────────────────┐
│  <Header />   (sticky, full-width, h-14 lg:h-16)    │
├──────────────────────────────────────────────────────┤
│  <Sidebar />  │  <main>                              │
│  (hidden on   │    Page content lives here           │
│   mobile)     │    Padding owned by layout.tsx only  │
│               │                                      │
└──────────────────────────────────────────────────────┘
```

* **Sidebar**: `w-64` on `lg+`, hidden below `lg`.
* **Header**: `sticky top-0 z-40 bg-card border-b border-border-subtle`.
* **Mobile nav**: A `<Sheet>` drawer triggered by a hamburger in `<Header>`.

---

## 2. Padding Contract (Single-Source Rule)

> ⚠️ **One owner, one place.** Page content padding is set ONLY in `layout.tsx`.

| Breakpoint | Main content padding |
|------------|---------------------|
| `sm` (default) | `p-4` |
| `md` | `px-6 py-5` |
| `lg+` | `px-8 py-6` |

```tsx
// layout.tsx — correct
<main className="flex-1 overflow-y-auto p-4 md:px-6 md:py-5 lg:px-8 lg:py-6">
  {children}
</main>

// page.tsx — NEVER add extra outer padding here
// ❌ <div className="p-6">...</div>
// ✅ <div className="space-y-6">...</div>
```

---

## 3. Page Header Pattern

Each page must have a sticky in-page header that holds the title and primary CTA:

```tsx
<header className="sticky top-0 z-10 bg-background border-b border-border-subtle
                   flex flex-col gap-2 pb-4 mb-6
                   sm:flex-row sm:items-center sm:justify-between">
  <div>
    <h1 className="text-2xl font-bold text-foreground">Page Title</h1>
    <p className="text-sm text-muted-foreground">Short description</p>
  </div>
  <div className="flex items-center gap-2">
    {/* Primary CTA button */}
  </div>
</header>
```

---

## 4. Responsive Grid Patterns

Use these canonical responsive grid classes consistently:

| Content type         | Classes                                            |
|----------------------|----------------------------------------------------|
| Cards (general)      | `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4` |
| Stat tiles           | `grid grid-cols-2 md:grid-cols-4 gap-4`            |
| Form layout          | `grid grid-cols-1 md:grid-cols-2 gap-4`            |
| Full-width form      | `flex flex-col gap-4 max-w-2xl`                    |
| Dashboard widgets    | `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6` |

---

## 5. Breakpoints Reference

| Token | Min-width | Use case |
|-------|-----------|----------|
| `sm`  | 640px     | Show/hide secondary labels |
| `md`  | 768px     | Shift from stacked → side-by-side |
| `lg`  | 1024px    | Sidebar visible, full desktop layout |
| `xl`  | 1280px    | Wider dashboards, 4-column grids |

---

## 6. Sidebar Structure (SidebarProvider Pattern)

```tsx
// _layout.tsx (server component)
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/school/sidebar";

export default function Layout({ children }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <div className="flex flex-col flex-1 min-h-screen overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:px-6 md:py-5 lg:px-8 lg:py-6">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
```

---

## 7. Empty State Pattern

```tsx
{data.length === 0 && (
  <div className="flex flex-col items-center justify-center min-h-[40vh]
                  text-muted-foreground gap-3">
    <Icon className="w-10 h-10 opacity-40" />
    <p className="text-base font-medium">No items found</p>
    <p className="text-sm">Add your first item to get started.</p>
  </div>
)}
```

---

## 8. Print Layout Rules

* Use `print:hidden` on interactive controls.
* Report cards use raw `<div>` with border classes — NOT Shadcn `<Card>`.
* Print page sizing is controlled in `globals.css` via `@page { size: A4; }`.
