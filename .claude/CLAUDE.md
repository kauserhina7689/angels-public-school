# school-app

Full-stack Next.js School ERP. Mid-migration from Server Actions to a REST + TanStack Query + Zustand architecture — see `/home/arslaan/.claude/plans/i-want-to-use-curious-leaf.md` for the migration plan and rationale.

Load these before touching the relevant layer:

- `.claude/rules/feature-structure-rules.md` — `src/features/**` shape and layer boundaries
- `.claude/rules/api-layer-rules.md` — `src/app/api/**` route handlers, `src/server/services/**`, middleware order
- `.claude/rules/response-contract-rules.md` — `ApiSuccess`/`ApiError`, `AppError`, HTTP status map
- `.claude/rules/query-state-rules.md` — TanStack Query key factories, session scoping, invalidation
- `.claude/rules/modal-store-rules.md` — centralized Zustand modal registry

`.agents/rules/data-fetching-rules.md` and `.agents/rules/form-validation-rules.md` describe the **legacy** Server Actions pattern, still true for domains not yet migrated. Check the plan doc for migration status before assuming either convention applies to a given file.
