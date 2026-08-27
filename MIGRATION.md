# Migration: Server Actions → REST + TanStack Query + Zustand

Tracking doc for the ongoing migration off Next.js Server Actions to a REST API layer + TanStack Query + Zustand, with a feature-based `src/features/**` structure. The full plan (context, rationale, decisions) lives at `/home/arslaan/.claude/plans/i-want-to-use-curious-leaf.md`. The enforced conventions live in `.claude/rules/*.md` — **read those before touching any layer**, they are not optional guidance.

Update this file's status table as each domain completes.

---

## How to pick this back up in a new session

1. Read `.claude/CLAUDE.md` and all five files in `.claude/rules/` first.
2. Read this file to see what's done and what's next.
3. Work domains in the order listed below — later domains depend on earlier ones (Sessions is the scoping primitive everything else needs; Classes/Students had to be resolved before Attendance/Marks could be trusted).
4. For each domain, follow the **Domain migration recipe** below. Don't skip steps.
5. After every domain: `npx tsc --noEmit`, then `npm run build`. Both must be clean before moving on.
6. `rm -rf .next` after any session where files were deleted or renamed — Turbopack's dev cache goes stale and throws `Module ... was instantiated because ... but the module factory is not available` otherwise. This is expected, not a bug.
7. Update the status table + "Notes for the next domain" section in this file before ending the session.

---

## Status

| Domain | Status | Notes |
|---|---|---|
| Foundation (response contract, `route()`/`withAuth`/`withSession`, middleware, axios, query client, Zustand session + modal stores) | ✅ Done | |
| Sessions | ✅ Done | Pilot domain. Fixed cookie maxAge bug (was years, not days) and a missing 404 on bad session switch. |
| Holidays | ✅ Done | Pilot domain. |
| Auth (login/logout/me) | ✅ Done | Found & fixed a real bug: student login queried `StudentModel.findOne({ number: ... })` but the schema field is `mobileNumber` — student login never actually matched anyone before this. |
| Classes | ✅ Done | `getClasses()`/`getPopulatedClasses()` in `src/server/actions/school/getClasses.ts` intentionally **kept** — Assignments/Marks/Result/Tabulation/Attendance pages still read from it and haven't been migrated yet. Only the dead `createClass` write path was removed from that file. |
| Students | ✅ Done | Resolved the dual-model bug: `students/page.tsx` was reading a `ClassStudentRelation` join collection nothing in the live write path ever updated (stale since the one-time dev migration). Standardized on the `Class.students[]`/`Student.classes[]` embedded-array model everywhere in this domain. Deleted `students/getStudent.ts`. `ClassStudentRelation` was still used by `tabulation.ts` at the time — resolved below. |
| Attendance | ✅ Done | `addAttendanceAction`'s missing `connectDB()` is fixed automatically by the `route()` wrapper. Dropped the unused `monthlyAttendance` prop that `AttendancePage.tsx` received but never rendered (`useMonthlyAttendance`/`GET /api/attendance/month` are still available in the feature layer for when it's needed). Note: `AttendanceModel` has no `session_id` field at all — scoping is implicit via `class_id` (which belongs to a session-scoped `Class`); preserved as-is, not a regression from this migration. |
| Marks | ✅ Done | Fixed the "read that writes" bug differently than originally planned: instead of a separate `initialize` mutation, `GET /api/marks` now returns a synthetic zero-value row (keyed by `student_id`, no real `_id`) for students without a mark yet — genuinely idempotent — and `saveMark`/`saveAllMarks` **upsert** on the `{examType, class_id, subject_id, student_id}` compound unique index instead of requiring a pre-existing `markId`. This also collapsed the original N sequential `findOne`-or-`create` calls (one per student) into one `find({$in: studentIds})`. Also fixes the `sucess` (typo) key. |
| Assignments | ✅ Done | Cloudinary uploads turned out to already happen client-side per-file (drag/drop or file-select immediately calls the `"use server"` `uploadCloudinary`/`deleteFromCloudinary` RPCs, before the form is ever submitted) — so `POST /api/assignments` needed plain JSON, not `req.formData()` as originally planned; only the URLs/public IDs are sent. Fixed the Cloudinary leak-on-delete: `deleteAssignmentService` now calls `deleteFromCloudinary` for every attachment before removing the Mongo doc. Also fixed a real layering-inversion bug while deleting the old modal file: `src/lib/types.ts` (a shared/global type file) imported `assignmentFormType` from a *component* file — inlined the shape directly instead. |
| Results / Tabulation | ✅ Done | Fixed the same stale-`ClassStudentRelation` bug flagged in the Students row: `getTabulationService` now reads the class roster from the live `Class.students[]`/`Student.classes[]` embedded-array model. Fixed the N+1 (one `MarksModel.find` per student per subject) — now a single `find({student_id: {$in: studentIds}})` grouped in memory. Consolidated the duplicated percentage/rank math into `src/features/result/utils.result.ts` (`calculatePercentage`, `rankStudents`), used by both `result/page.tsx` and `tabulation/page.tsx`. Deleted `tabulation/page.tsx`'s ~280-line inline duplicate of `reportCard.tsx`'s `StudentReportCard` — it now imports the real one, matching what `result/page.tsx` already did. Also deleted the dead `getStudentResult.ts` stub (fetched marks, `console.log`'d them, returned nothing — zero callers). `ClassStudentRelation` model is now unused outside the quarantined `dev/migrateStudents.ts` script — ready for the final-cleanup decision below. |
| Student portal | 🚫 Explicitly excluded | User asked to skip this — it's 987 LOC of hardcoded mock data with no real backend calls, greenfield whenever picked up. |
| Announcements | ⬜ Not started | Model exists, zero usage anywhere. New feature, not a migration. |
| Final cleanup | ✅ Done | Deleted `src/server/actions/dev/**` (seed/migration scripts — `migrateStudents.ts` was the last consumer of `ClassStudentRelation`), `src/server/DB/models/relationships/classStudentModel.ts`, `src/server/repository/student.ts` (0 bytes), `src/app/school/students/[id]/errorsa.tsx` (orphan, never wired as `error.tsx`, duplicated the `CustomError` class that already lives in the shared types), and `src/app/ui-reference/`. Moved `src/lib/types.ts` to `src/types/school.ts` and rewrote all 20 import sites. `src/server/actions/**` still has 7 live files — `getdata.ts`, `auth/index.ts` (`authenticateUser`), `getClasses.ts`, `holiday/get.ts` + `addSundaysForSession.ts`, `session.ts` — all still read by unmigrated pages or kept as defence-in-depth guards; not dead. Left `src/server/actions/admin/createAdmin.ts` alone (also dead/uncalled, but wasn't in this cleanup's documented scope — flagging here for a future pass). |

---

## Domain migration recipe

For a domain `<name>` (e.g. `attendance`):

1. **Read first**: the existing server action(s) for `<name>`, the model(s) it touches, every page/component that imports it (`grep -rln` for the action's import path across `src/`). Do not guess at behavior — read the real code, including error branches.
2. **Validator**: `src/server/validators/<name>.validator.ts` — zod schema(s) for every write.
3. **Services**: `src/server/services/<name>/<verb-noun>.service.ts` — one file per operation, business logic + Mongoose only. Never catch Mongo `11000` or construct a response here — throw `AppError` (see `.claude/rules/response-contract-rules.md`); the shared `route()` wrapper does the rest.
4. **Routes**: `src/app/api/<name>/route.ts` (+ `[id]/route.ts`). Fixed order: `route(withAuth(...))` or `route(withSession(...))` if session-scoped — see `.claude/rules/api-layer-rules.md` §3 for the exact composition pattern used everywhere else in this codebase.
5. **Feature layer**: `src/features/<name>/{types,schema,keys,api,hooks,index}.<name>.ts`. Query keys **must** include `sessionId` for anything session-scoped (`.claude/rules/query-state-rules.md`).
6. **UI**: components move to `src/components/<name>/`, never `src/features/<name>/`. Modals register in `src/stores/modal.store.ts`'s `ModalPayloads` and `src/components/modals/ModalRenderer.tsx` — no local open/close `useState`, no props for the entity being edited (`.claude/rules/modal-store-rules.md`).
7. **Check for other consumers before deleting the old action file.** Several old action files are still imported by pages/domains that haven't been migrated yet (this is why `getClasses.ts` still exists). `grep -rln` the old import path across `src/` — if anything outside the domain you're migrating still uses it, leave it in place and only remove what's now provably dead.
8. **Verify**: `npx tsc --noEmit`, `npm run build` (watch for real errors vs. the harmless `Dynamic server usage ... cookies` noise during static-page generation — that's expected for every page under `/school/**` and `/student/**` since they read the auth cookie).
9. Update this file's status table.

---

## Conventions quick-reference

(Full detail in `.claude/rules/*.md` — this is just a memory jog.)

- **Response contract**: every API route returns exactly `{success:true, message, data}` or `{success:false, message, errors: []}`. No other shape, ever.
- **Errors**: services `throw new AppError(message, HttpStatus, fieldErrors?)`. Only `src/server/http/handler.ts`'s `route()` wrapper turns exceptions into HTTP responses (`AppError` passthrough, `ZodError` → 400, Mongo `11000` → 409, anything else → 500 + `console.error`).
- **Session scoping**: the academic `Session` is this app's tenant analogue. Every session-scoped Mongo query needs a `session_id`/`session` filter; every session-scoped TanStack Query key needs the session id as an explicit segment (`src/stores/session.store.ts`'s `sessionId`).
- **Modals**: one Zustand stack (`useModalStore`), not per-component `useState`. `openModal(key, props)` / `closeModal(key?)`. A modal reads its own payload via `useModalProps(key)` — it is never passed props directly by its trigger.
- **Mutations**: every `useMutation` hook must have both `onSuccess` (toast + query invalidation via the feature's `keys.*.ts`, never `router.refresh()`) and `onError` (toast, plus `form.setError` for field-level errors from `error.errors`).
- **File uploads** (Students, and Assignments next): `req.formData()` server-side, a `data` field holding `JSON.stringify(...)` of the non-file fields, parsed then zod-validated. Client side builds the `FormData` in `api.<name>.ts`, never in a component.

## Known pre-existing issues found so far

Resolved during the migration (see the domain rows above for detail): the stale `ClassStudentRelation` collection used by both Students and Results/Tabulation, and the `src/lib/types.ts` → component layering inversion.

Still open, not yet touched:

- `src/server/DB/index.ts`'s `connectDB()` swallows connection errors (logs, doesn't throw).
- `src/server/actions/admin/createAdmin.ts` is dead/uncalled (found during final cleanup, left alone since it wasn't in that pass's documented scope).

Resolved after final cleanup:

- **The "no sessions" redirect guard** (`if (sessions.sessions.length === 0) redirect(...)`) was copy-pasted verbatim across 6 RSC pages (`school/{attendance,classes,students,marks,result,tabulation}/page.tsx`), sourced from the legacy `src/server/actions/admin/getdata.ts#getSessions`, which duplicated the already-migrated `listSessionsService`. Two real bugs from the duplication: (1) `getSessions()` swallowed DB errors into `{sessions: [], error: true}`, and the guard only checked `.length === 0`, not `.error` — a DB outage silently redirected users to "Please create a session first" instead of surfacing the real failure; (2) the six copies had already drifted (`result/page.tsx` was missing the `?message=` query param, `==` vs `===` inconsistently used). Replaced all 6 with a single `requireSessions()` guard in `src/server/guards/require-sessions.ts`, which calls `listSessionsService()` directly (now throws/surfaces real errors instead of masking them) and centralizes the redirect. `school/layout.tsx` also switched from `getSessions()` to `listSessionsService()` directly. Deleted `src/server/actions/admin/getdata.ts` (now zero consumers). Note: `marks/page.tsx` has an analogous second guard (`classes.length === 0`) built on `getClasses()` from `src/server/actions/school/getClasses.ts`, which has the same error-swallowing shape (`catch { return [] }`) — left as-is since `getClasses`/`getPopulatedClasses` are still shared by several unmigrated pages (see the Classes row above) and fixing it properly means finishing that migration, not just extracting a guard.
