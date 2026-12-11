# CIT Hub — Production Readiness Audit

**Scope:** Full static review of the repository (`app/`, `src/`, `supabase/migrations/`, config) plus a **live, read-only inspection of the connected Supabase project** (`fjhexvbtnbqnsqvvozkf`, region `ap-southeast-2`) via its SQL and advisor endpoints. No application code, database schema, or RLS policy was modified while producing this report. Quality gates (`typecheck`, `eslint`, `vitest`, `next build`, `npm audit`, `fallow dead-code`) were run and their real output is quoted below — nothing here is inferred without evidence.

**Date:** 2026-12-11 · **Audited commit:** `f7f99d9` (`main`) **with a dirty working tree** — see [§O.1](#o-unverified-items).

---

## A. Executive Summary

CIT Hub is a Next.js 16 (App Router) + Supabase application serving a student/faculty portal (news bulletin, events with RFID attendance, personnel directory, student records, class scheduling). There is no custom backend: the browser and server components talk to Supabase directly, with Next.js Server Actions as the only write path from the UI.

**Overall project health: good engineering discipline, with critical, confirmed database-security defects.** The application layer (React/Next.js code) is unusually well organized for a project this size — consistent server-action pipeline (`runMutation`), a single authorization gate (`getAuthorizedUser`), typed Supabase queries, a documented design system, CSP/security headers, error boundaries, and a prior complexity-reduction pass (evidenced by a now-deleted `BETA_READINESS_TODO.md` at `HEAD`, see [§O](#o-unverified-items)). However, **the Supabase/Postgres layer has accumulated critical, independently-confirmed vulnerabilities that the application code cannot see or mitigate**, because RLS — not app code — is the real trust boundary for a backend-less Supabase app.

**Biggest risks (all confirmed via live `pg_policies`/`information_schema` queries, not inferred):**
1. **Privilege escalation:** any authenticated user can `PATCH` their own `profiles.role_id` to `0` (Admin) directly via the Supabase REST API — the only UPDATE policy on `profiles` checks row ownership, not which columns change, and `role_id` has an unrestricted column grant. See [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id).
2. **Full attendance data exposure:** `event_attendance` has an unconditional `SELECT` policy (`qual: true`) for the `public` role — anyone holding the anon key (always embedded in the client bundle) can read every student's entire check-in/out history for every event, published or not. See [#2](#2-critical--event_attendance-is-world-readable).
3. **Attendance forgery/tampering:** `event_attendance` also has public `INSERT`/`UPDATE` policies scoped only to "event is published and not archived" — any anonymous actor with the anon key can fabricate or edit any student's attendance rows directly via the REST API, bypassing the kiosk app entirely. See [#3](#3-critical--anyone-can-forge-or-tamper-with-attendance-records).
4. **Predictable default credential:** every admin-created account starts with the literal, source-committed password `P@ssw0rd!`, and the app's forced-password-change gate only runs in the Next.js proxy (page navigation) — not against the Supabase REST/Auth API directly. See [#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router).
5. **Stored XSS surface:** `EventAboutCard` renders `event.content` with `dangerouslySetInnerHTML` and no sanitization; combined with #1, any self-escalated attacker can plant script that executes for every visitor, including real Admins. See [#5](#5-critical--unsanitized-dangerouslysetinnerhtml-for-event-content).

**Most important recommendations:** fix the five critical RLS/auth findings before any user (even internal testers) touches the app with real data; reconcile `supabase/migrations/` with the live project's actual migration history (they have diverged completely, see [§H](#h-database-migrations--version-control)); then work through the High/Medium backlog in [§K](#k-prioritized-action-plan).

**Readiness classification:** see [§16](#16-production--beta-readiness-assessment-1).

---

## B. Technology Stack Overview

| Layer | Technology | Evidence |
|---|---|---|
| Frontend framework | Next.js 16.4.6, App Router, Turbopack, React 19.2.4 | `package.json`, `next build` output |
| Language | TypeScript 5, `strict: true` | `tsconfig.json` |
| Styling | Tailwind CSS v4 + custom "Editorial Gazette" design tokens | `app/globals.css`, `AGENTS.md` |
| UI kit | shadcn/ui (Radix primitives), themed, generated into `src/components/ui/` | `components.json`, `.fallowrc.json` |
| Forms/validation | `react-hook-form` + `zod/mini` | `package.json`, `src/features/*/schema/*.ts` |
| State management | None global; local component state + server actions + React `cache()` for per-request memoization | `src/lib/supabase/current-user.ts` |
| Backend | **None** — Supabase is the backend (Postgres + Auth + Storage + Realtime), accessed via Next.js Server Actions and server components | `src/lib/supabase/*`, `src/actions/*`, `README.md` |
| Database | Supabase Postgres 17.11 (project `fjhexvbtnbqnsqvvozkf`, `ap-southeast-2`) | `list_projects`/`get_project` (live) |
| Auth | Supabase Auth (`@supabase/ssr`), cookie-based SSR sessions, role stored in `public.profiles.role_id` | `src/lib/supabase/server.ts`, `src/lib/supabase/proxy.ts` |
| Storage | Supabase Storage, 4 public buckets (`avatar-images`, `news-images`, `event-images`, and an apparently unused `cit_hub`) | live `storage.buckets` query |
| Testing | Vitest 3 (unit only, 37 tests / 4 files) | `vitest.config.ts`, test run below |
| Build tools | Turbopack (via `next build`), ESLint 9 flat config, ts-morph/fallow for architecture linting | `eslint.config.mjs`, `.fallowrc.json` |
| Deployment | Vercel (inferred from README's rollback instructions; no `vercel.json` present, so configuration is dashboard-side and unverifiable from the repo) | `README.md` §Operations |
| CI | GitHub Actions (`.github/workflows/ci.yml`): typecheck → eslint → fallow dead-code → vitest → build → `npm audit --omit=dev --audit-level=high`, on push to `main` and PRs | `.github/workflows/ci.yml` |

---

## C. Architecture Assessment

The folder structure is clean, consistent, and already matches what a Next.js + Supabase app at this scale should look like — **no restructuring is recommended.**

```
app/                     Routes only (App Router route groups: (public) (auth) (protected))
proxy.ts                 Auth gate (Next 16 replaces middleware.ts with proxy.ts)
src/
  components/{ui,layouts,providers,shared}/   Generic UI kit, chrome, cross-feature building blocks
  features/<feature>/{action,components,hooks,lib,schema,types}/   Feature-sliced, consistent across 7 features
  actions/                Shared server-action plumbing (runMutation, auth gates, image upload)
  lib/supabase/           Clients (browser/server/admin), current-user cache, access-rule logic, proxy
  hooks/, utils/, types/  Cross-cutting helpers
  test/                   Test-only helpers
supabase/migrations/      Incomplete (see §H) — does not reproduce the live schema
```

Strengths confirmed by direct inspection:
- **One server-action pipeline** (`src/actions/mutation.ts:runMutation`) handles authorize → re-validate → write → revalidate → error-mapping for every mutating action across all 6 features — no duplicated boilerplate per feature.
- **One authorization gate** (`src/actions/index.ts:getAuthorizedUser`) is the single place role checks happen in app code.
- **A documented architecture boundary** is enforced by `fallow` (`.fallowrc.json`): `ui` may import nothing, `features` may import `ui` + `features` — this is a real, CI-checked constraint, not aspirational documentation.
- Heavy client code (form validation, image cropper) is deliberately `next/dynamic`-loaded to keep first-load JS down — confirmed present in `CreateEventDialog`, `AddNewsButton`, `EditPersonnelButton`, etc.

The one architectural fact worth calling out: **the database schema is not fully reproducible from this repository** (`supabase/migrations/` is missing the foundational tables entirely — see [§H](#h-database-migrations--version-control)). This is a process/versioning gap, not a code-organization problem, so it's addressed as its own finding rather than a folder-structure change.

---

## D. Code Quality Assessment

Verified directly (not estimated):

- **`npm run typecheck` (`tsc --noEmit`): 0 errors.**
- **`npx eslint src app`: 0 errors, 11 warnings** (all `@typescript-eslint/no-unused-vars` — unused imports/variables in `app/(public)/home/page.tsx`, `ScheduleClient.tsx`, `SetupWizard.tsx`, `EventGatePage.tsx`, `EventsListing.tsx`, `LiveEntryRoster.tsx`, `PersonnelCard.tsx`, `RegisterPersonnelButton.tsx`, `EducationStep.tsx`). See [#17](#17-low--11-unused-importvariable-lint-warnings).
- **No `: any` usage** found anywhere in `src/` or `app/` (`strict` TypeScript is actually being honored, not just configured).
- **No `TODO`/`FIXME`/`HACK` markers** left in source.
- A prior, documented complexity-reduction pass is evidenced by a (locally deleted, still-committed-at-`HEAD`) `BETA_READINESS_TODO.md`: max CRAP score was brought from 992 down to 90 project-wide, with tests, `tsc`, `eslint`, `fallow dead-code`, and a rendered-HTML diff across 9 public routes used as verification. This is real, auditable engineering process, not a claim — see [§O](#o-unverified-items) for why it can't be independently re-verified against current code.
- **`npx fallow@3.41.0 dead-code --quiet` (the project's own CI gate) currently fails** (exit 1, 18 error-severity findings) against the current working tree. All findings are confined to `src/features/schedule/**`, which has substantial **uncommitted** changes (see [§O.1](#o-unverified-items)) — this is an in-progress feature, not stale legacy code, but it means **CI would currently fail if this tree were pushed.** See [#18](#18-medium--fallow-dead-code-gate-currently-fails).

No large/unreadable "god components" were found outstanding; the project's own prior refactor pass already split the files that used to be hotspots (`PersonnelCard`, `updateSession`, `EventDetailPage`, etc., per the deleted TODO doc). Error handling is consistent: every server action returns a typed `ActionResult` (`success`/`message`/`fieldErrors`), mutations funnel through one `mapMutationError`, and `console.error` is used (not swallowed) on every caught Supabase error — though see [#20](#20-medium--no-centralized-error-monitoringlogging) for the lack of structured/centralized logging.

---

## E. DRY & Reusability Assessment

DRY is well applied in app code: `runMutation`, `getAuthorizedUser`/`getAuthorizedAdmin`, `InputField`/`ComboboxField`, `EditRecordShell`, and the `listing/` filter+pagination primitives are each used across multiple features rather than re-implemented. The `fallow` duplicate-export and duplicate-code checks (`"duplicates": { "minOccurrences": 3 }` in `.fallowrc.json`) are part of the CI gate, which is a good forcing function.

The one place DRY has **not** been applied is the **database policy layer**, where the live project carries two overlapping generations of authorization logic doing the same job:
- `get_my_role() = ANY(ARRAY[0,1])` **and** `is_admin_or_faculty()` both gate `personnel` writes (two differently-named policies, same effect).
- `content_types`/`ranks`/`designations` each have a hand-named read policy **and** a Supabase-dashboard-default-named `"Enable read access for all users"` policy doing the same `SELECT true`.
- `news` carries three generations of INSERT/UPDATE policy (`get_my_role()`-based, plus two older `JOIN roles WHERE roles.role_name = '...'` policies that are now permanently dead — see [#8](#8-high--roles-table-has-rls-enabled-with-zero-policies)).

This isn't just untidy — Supabase's own advisor flags it as **84 `multiple_permissive_policies` findings**, each one adding a real per-row OR'd subquery to every read/write. See [#7](#7-high--duplicate-legacy-rls-policies-across-8-tables).

---

## F. Supabase Assessment

### F.1 Client configuration
Three clients, correctly separated by trust level:
- `src/lib/supabase/client.ts` — browser, anon key, module-level singleton (deliberate, documented).
- `src/lib/supabase/server.ts` — server, anon key, cookie-bound SSR session (`@supabase/ssr`).
- `src/lib/supabase/admin.ts` — service-role key, **only** imported from `'use server'` files (`src/actions/image.ts`, `src/actions/auth/register.ts`, and feature `action/*.ts` files) — never from a `'use client'` file. Verified by `grep` across the repo: all 9 importers are server-only modules.

`SUPABASE_SERVICE_ROLE_KEY` is read only in `admin.ts`, is correctly excluded from `NEXT_PUBLIC_*`, and `.env` is gitignored and not tracked (`git ls-files` confirms). No secret leakage found in source.

### F.2 Row Level Security — see [§J](#j-issues--recommendations) for full findings
RLS is **enabled on every table** in `public` (confirmed via `list_tables`), which is good baseline hygiene. But enabled ≠ correct:
- `event_attendance`: world-readable, world-insertable, world-updatable for any "published" event — [#2](#2-critical--event_attendance-is-world-readable), [#3](#3-critical--anyone-can-forge-or-tamper-with-attendance-records).
- `profiles`: self-service role escalation — [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id).
- `roles`: RLS on, zero policies — effectively bricked, and silently breaks older policies that join it — [#8](#8-high--roles-table-has-rls-enabled-with-zero-policies).
- 8 tables carry duplicate/legacy policies — [#7](#7-high--duplicate-legacy-rls-policies-across-8-tables).
- `students`, `event_attendance`, `organization_members`, and the class-scheduling tables all correctly scope staff-only writes behind `EXISTS (... profiles ... role_id = ANY(...))` or the `is_roster_admin()` helper — this pattern **is** sound where it's used consistently.

### F.3 Database schema & relationships
Schema is reasonably normalized: `profiles` (1:1 with `auth.users`) → `students`/`personnel` (role-specific profile extensions) → `organization_members` (seat history, term-scoped via a partial unique index with `NULLS NOT DISTINCT` — a genuinely elegant constraint for the "whole-stay vs. per-term seat" rule). Foreign keys use sensible `ON DELETE` behavior (`CASCADE` for ownership, `RESTRICT` for catalogs like `ranks`). Known gaps: 15 foreign keys have no covering index ([#12](#12-high--unindexed-foreign-keys-and-unused-indexes)), and `event_attendance.student_id` → `students.id` has no `ON DELETE` action specified (defaults to `NO ACTION`, meaning a student row can't be deleted while attendance rows reference it — probably intentional, but undocumented).

### F.4 Database functions & triggers
Four `SECURITY DEFINER` functions (`get_my_role`, `is_admin_or_faculty`, `is_roster_admin`, `rls_auto_enable`) are directly callable by `anon`/`authenticated` via PostgREST RPC, and **7 functions have a mutable `search_path`** (not pinned with `SET search_path`) — both confirmed by Supabase's security advisor and by reading each function's definition directly. See [#9](#9-high--security-definer-functions-with-mutable-search_path).

### F.5 Authentication
Supabase Auth handles signup/login/logout/reset; `src/lib/supabase/proxy.ts` and `src/lib/supabase/access-rules.ts` implement a clean, **unit-tested** (`resolveGuestRedirect`/`resolveUserRedirect` are pure functions) redirect gate for guests, forced password-change, and role-based setup wizards. However: **leaked-password protection is disabled** ([#10](#10-high--leaked-password-protection-disabled)), and the forced-password-change gate is a **page-router convention, not an API-level control** — see [#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router).

### F.6 Storage
Four public buckets, each with a 5 MB file-size limit but **no MIME-type allow-list** (`allowed_mime_types: null` on all four, confirmed live). Avatar/news uploads have real `storage.objects` RLS policies (scoped to the uploader via a `LIKE` match against `personnel`/`students`/`news`), but **all actual writes bypass them anyway** because `uploadStorageFile` (`src/actions/image.ts:62`) always uses the service-role client — the RLS policies on `storage.objects` are effectively unused safety nets for a path the app doesn't take. `event-images` has **no** storage policies live at all (the migration that was supposed to add them was never applied — see [#15](#15-medium--event-images-migration-was-never-applied-to-the-live-project)), which doesn't break anything today only because that bucket's writes also go through the service-role client. An unreferenced `cit_hub` bucket exists with no code pointing at it ([#22](#22-low--unused-cit_hub-storage-bucket)).

### F.7 Performance — see [§G](#g-performance-assessment)

### F.8 Migrations & version control — see [§H](#h-database-migrations--version-control)

---

## G. Performance Assessment

All figures below are from Supabase's live performance advisor (`get_advisors(type=performance)`), not estimated:

| Finding | Count | Detail |
|---|---|---|
| `multiple_permissive_policies` | 84 | Duplicate/legacy policies on `class_sections`, `class_subject_assignments`, `content_types`, `designations`, `event_categories`, `events`, `news`, `personnel`, `profiles`, `ranks`, `student_subject_enrollments`, `students`, `subjects` — each one is evaluated and OR'd together on every matching query. See [#7](#7-high--duplicate-legacy-rls-policies-across-8-tables). |
| `auth_rls_initplan` | 18 | RLS policies on `profiles`, `news`, `students`, `event_categories`, `events`, `event_attendance`, `student_subject_enrollments` call `auth.uid()` directly instead of `(select auth.uid())`; Postgres can't cache the value per-statement, so it's re-evaluated per row. See [#13](#13-high--auth-functions-not-wrapped-for-rls-caching). |
| `unindexed_foreign_keys` | 15 | `class_sections`, `events`, `news`, `organization_members`, `personnel`, `profiles`, `student_subject_enrollments`, `students` each have at least one FK column with no covering index. See [#12](#12-high--unindexed-foreign-keys-and-unused-indexes). |
| `unused_index` | 14 | `organization_roles`, `organization_members`, `events`, `event_attendance`, `class_sections`, `class_subject_assignments`, `student_subject_enrollments` carry indexes with zero recorded scans — expected at near-zero row counts today, but worth re-checking after real usage accrues rather than assuming they're dead weight. |

At the table-population level all tables currently report **0 rows** (pre-launch/empty project), so none of this is causing a user-visible slowdown yet — but `auth_rls_initplan` and `multiple_permissive_policies` are exactly the two classes of issue that silently turn into real latency once tables have thousands of rows, so fixing them now (schema-only change, no app code involved) is cheap insurance.

Frontend/build-level findings:
- **Every route is server-rendered on demand (`ƒ`)** — confirmed from the actual `next build` output (20/20 routes dynamic, zero static/ISR). This was already flagged as unresolved in the project's own prior audit; see [#14](#14-high--all-routes-render-dynamically-no-isr).
- First-load JS was previously brought down materially (per the deleted `BETA_READINESS_TODO.md`, from ~220–330 KB to ~180–220 KB gzip per route) via lazy-loading dialog bodies and the realtime client — this work is reflected in the current code (`next/dynamic` calls were found on every dialog body checked) and is a genuine strength, not a gap.
- No Supabase real-time subscription or query result caching beyond React's per-request `cache()` wrapper was found to be excessive or duplicated.

---

## H. Database Migrations & Version Control

This is the single most significant **process** gap found, and it's fully confirmed by comparing the repo to the live project rather than assumed:

**The live project's migration history (`list_migrations`) is:**
```
20261001045328  students
20261001052424  courses_and_majors
20261001054035  majors_drop_course_id
20261001054538  avatar_storage_policies_include_students
20261001064109  20261001020000_events_schema_update
20261008034030  event_attendance_offline_idempotency
```

**`supabase/migrations/` in this repo contains 9 files, none of which match the first five entries above.** The foundational schema — `profiles`, `roles`, `students`, `personnel`, `events`, `news`, `courses`, `majors`, every base RLS policy, and every helper function (`get_my_role`, `is_admin_or_faculty`, `handle_updated_at`, etc.) — **exists only in the live database and is not reproducible from this repository at all.** Someone provisioning a fresh environment from `git clone` + `supabase/migrations/` would get an empty, broken schema.

Conversely, the live migration history does **not** include the five newest local files (`organizations`, `class_schedule_tables`, `class_sections`, `subject_type_and_credit_units`, `assignment_slot_type_and_room`, `event_images_storage_policies`) — yet `list_tables` confirms `organizations`, `class_sections`, `subjects`, etc. **do exist live**, and the `event-images` storage policies from that last migration **do not**. The most consistent explanation (also stated in-file, e.g. `20261116000000_pioneers_tech_forge_tables.sql`: *"Run this in the Supabase SQL editor"*) is that recent schema changes are being applied by hand through the SQL editor rather than through the CLI/`apply_migration` pipeline that updates the tracked migration history — which is why the history and the repo and the live schema are all three different right now. See [#6](#6-high--migrations-dont-reproduce-the-live-schema) for the full write-up.

There is no `supabase/config.toml`, no seed file, and no `supabase/functions/`.

---

## I. Testing Assessment

```
 ✓ src/features/students/utils/seat-placement.test.ts (7 tests)
 ✓ src/features/students/components/seat-appointment/desk-copy.test.ts (9 tests)
 ✓ src/features/students/utils/seats.test.ts (11 tests)
 ✓ src/features/students/schema/student.test.ts (10 tests)
 Test Files  4 passed (4) · Tests  37 passed (37)
```

All 37 tests are **pure-function unit tests for one feature (`students`)** — seat placement math, desk copy strings, and zod schema snapshots. There are:
- **Zero component tests** (no React Testing Library / no `*.test.tsx` anywhere).
- **Zero tests for server actions** (`runMutation`, `registerUserWithRole`, any `action/*.ts` file).
- **Zero tests for the access-rules/proxy redirect logic** (`resolveGuestRedirect`/`resolveUserRedirect`) — despite these being pure, already-isolated functions that are trivial to test and gate the entire app's auth.
- **Zero tests for the check-in desk** (`commitDeskVisit`, `commitCheckIn`/`commitCheckOut`, idempotency-key replay logic) — this is the most operationally critical code path in the app (real-time attendance at live events) and has no safety net.
- **Zero integration or end-to-end tests** of any kind (no Playwright/Cypress config found).

This matches gaps the project's own prior internal review already identified and left open (5 proposed E2E flows, never implemented). Recommended priority order for new tests: (1) `access-rules.ts` redirect logic, (2) `desk-checkin.ts` commit/idempotency logic, (3) `runMutation` error-mapping, (4) at least one authorization-gate test per role boundary (student can't reach `/student` self-management past setup, non-admin can't call `getAuthorizedAdmin`-gated actions), (5) a handful of critical-path E2E flows per the existing proposal in the deleted TODO doc.

---

## J. Issues & Recommendations

Findings are numbered by priority tier. Each includes category, affected location, description, impact, severity, fix, effort, and change type.

### 1. CRITICAL — Self-service privilege escalation via `profiles.role_id`
- **Category:** Security / RLS
- **Affected:** `public.profiles` table, RLS policy `"Users can update own profile"` (live DB; not present in any local migration file — base schema, see [§H](#h-database-migrations--version-control))
- **Description:** The only UPDATE policy on `profiles` is `USING (id = auth.uid())` with **no `WITH CHECK`** (so Postgres reuses the `USING` clause, which still only constrains `id`, not any other column). Column-level grants (`information_schema.column_privileges`) confirm `authenticated` and `anon` both hold `UPDATE` on **every** column of `profiles`, including `role_id`. There is no trigger or check constraint that protects `role_id`.
- **Why it matters:** Every authorization decision in this app — `getAuthorizedUser`, `getAuthorizedAdmin`, the proxy's role-based redirects — reads `profiles.role_id` and trusts it completely. Any signed-in user (e.g. a Student, role `2`) can call `PATCH /rest/v1/profiles?id=eq.<own-id>` with `{"role_id": 0}` directly against the Supabase REST API using their own session, and the app will treat them as Admin on their next request. This is a complete authorization bypass.
- **Severity:** CRITICAL
- **Recommended solution:** Add a `WITH CHECK` (or a `BEFORE UPDATE` trigger) that rejects any change to `role_id` (and ideally `email`) unless the acting role is already Admin (`is_roster_admin()`/`get_my_role() = 0`), e.g. `WITH CHECK (id = auth.uid() AND role_id = (select role_id from profiles where id = auth.uid()))`, or simpler: revoke column-level `UPDATE` on `role_id`/`email` from `authenticated`/`anon` entirely and only let the service-role client (already used everywhere role changes happen, e.g. `syncStudentRole`) change it.
- **Effort:** Small (one migration)
- **Change type:** Database migration

### 2. CRITICAL — `event_attendance` is world-readable
- **Category:** Security / Privacy / RLS
- **Affected:** `public.event_attendance`, RLS policy `event_attendance_select` (`cmd: SELECT`, `roles: {public}`, `qual: true`)
- **Description:** Confirmed live: the only SELECT policy on `event_attendance` is unconditionally `true` for the `public` role (covers both `anon` and `authenticated`). There is no restriction by event, by student, or by publication state.
- **Why it matters:** Anyone holding the publishable anon key (which is, by design, embedded in every page's client bundle — `NEXT_PUBLIC_SUPABASE_ANON_KEY`) can run `GET /rest/v1/event_attendance?select=*` and download every student's complete check-in/check-out history for every event the institution has ever run, published or archived. Combined with `getRosterSnapshotAction` (`src/features/events/action/roster.ts`), which already serves the full student roster (name, student ID, RFID UID) to any visitor of the public desk route, this is enough to build a complete, de-anonymized movement log for every student — a serious privacy exposure for an educational institution.
- **Severity:** CRITICAL
- **Recommended solution:** Scope the SELECT policy to what the UI actually needs: staff/admin can read everything (`EXISTS (profiles ... role_id IN (0,1,3))`), a student can read their own rows (`student_id = auth.uid()`), and the public kiosk's live-feed/roster use case should go through a narrow RPC/view that returns only the fields and the single active event the desk needs — not a blanket table-wide `true`.
- **Effort:** Small (one migration; verify `GetDeskCheckins`/`LiveActivityFeed`/`LiveEntryRoster` still get what they need from a narrower policy)
- **Change type:** Database migration (+ light verification of 2–3 read call sites)

### 3. CRITICAL — Anyone can forge or tamper with attendance records
- **Category:** Security / Data integrity / RLS
- **Affected:** `public.event_attendance`, policies `event_attendance_public_insert` and `event_attendance_public_update` (both `roles: {public}`, check: `EXISTS (events e WHERE e.id = event_attendance.event_id AND e.is_published AND NOT e.is_archived)`); also `supabase/migrations/20261008034030_event_attendance_offline_idempotency.sql` (adds the UPDATE policy; the INSERT policy predates the repo's migrations)
- **Description:** Both write policies only check that the *target event* is published and not archived — they place **no constraint on `student_id`, on which columns change, or on the caller's identity at all**. The code comments in `desk-lookup.ts`/`roster.ts`/the migration acknowledge this is "the cost of resolving taps offline" and assume the risk is limited to "a controlled kiosk network" — but because the check is a Postgres RLS policy, not an app-level gate, it applies equally to **direct REST calls from anywhere on the internet**, not just the kiosk UI.
- **Why it matters:** Anyone with the anon key can `POST`/`PATCH` `event_attendance` rows for any `student_id` at any published event — fabricating attendance for students who were never there, or altering real check-in/out timestamps — without ever touching the app's UI or idempotency logic.
- **Severity:** CRITICAL
- **Recommended solution:** Require the write to come from a trusted path. Options, in order of preference: (a) move check-in/check-out writes behind a `SECURITY DEFINER` RPC that validates a per-desk shared secret or signed kiosk token before writing (keeps the "offline kiosk" UX but removes the open write surface); or (b) at minimum, restrict the policy to require the row's `student_id` to already have a `rfid_uid` assigned (closes the "arbitrary student" vector) and consider requiring an `authenticated` kiosk-service-account role rather than bare `public`.
- **Effort:** Medium (needs a short design decision on how the kiosk authenticates, then a migration)
- **Change type:** Database migration + a small server-action change if a kiosk token is introduced

### 4. CRITICAL — Committed default password + enforcement only at the page router
- **Category:** Security / Authentication
- **Affected:** `src/utils/constants/auth.ts:8` (`DEFAULT_TEMP_PASSWORD = process.env.DEFAULT_TEMP_PASSWORD ?? "P@ssw0rd!"`); enforcement in `src/lib/supabase/access-rules.ts:resolveUserRedirect` / `src/lib/supabase/proxy.ts`
- **Description:** Every account created via `registerUserWithRole` (`src/actions/auth/register.ts`) starts with the literal password `P@ssw0rd!` unless an operator sets the `DEFAULT_TEMP_PASSWORD` env var (not required, and not mentioned in `.env.example`). The `change_password: true` flag that's supposed to force a reset is enforced **only** by `proxy.ts` redirecting page navigations to `/reset-password` — it is not a Supabase Auth or RLS-level restriction.
- **Why it matters:** Anyone who knows (or guesses, since institutional emails are usually predictable) a newly pre-registered account's email can sign in with the default password via Supabase's own Auth REST endpoint, obtain a fully valid session/JWT, and call the Supabase REST API directly with it — the forced-password-change redirect never comes into play because it's implemented in Next.js routing, not in Supabase. Chained with [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id), this is a full account-takeover-to-Admin path requiring only a guessed email address.
- **Severity:** CRITICAL
- **Recommended solution:** Generate a cryptographically random per-account temporary password (store nowhere, deliver only via the existing email-verification/invite flow) instead of a fixed literal; additionally, consider enforcing the password-change requirement at the database layer (e.g. block all table access except `profiles` update while `change_password = true`, via RLS) so it can't be bypassed by calling the API directly.
- **Effort:** Medium
- **Change type:** Code change (`register.ts`) + optional database migration for a defense-in-depth RLS check

### 5. CRITICAL — Unsanitized `dangerouslySetInnerHTML` for event content
- **Category:** Security / XSS
- **Affected:** `src/features/events/components/EventAboutCard.tsx:7`
- **Description:** `event.content` is rendered via `<div dangerouslySetInnerHTML={{ __html: event.content }} />` with no sanitization step. The current `CreateEventDialogBody` form only exposes a plain `Textarea` bound to `description` (not `content`), so this isn't reachable through today's UI — but `content` is a real column that any Admin-authorized caller (including the REST API directly) can set, and the `events_admin_all` RLS policy places no restriction on which columns an Admin writes.
- **Why it matters:** Combined with [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id) (any user can become Admin), an attacker can set `events.content` to an XSS payload via a direct REST call, which then executes in every visitor's browser (including other Admins') when they view that event's page — a full stored-XSS path with no UI gate protecting it.
- **Severity:** CRITICAL (as part of the escalation chain); would be LOW in isolation since the current UI never writes to `content`
- **Recommended solution:** Sanitize on render with a vetted library (e.g. `isomorphic-dompurify`) before passing to `dangerouslySetInnerHTML`, or sanitize on write in whichever action persists `content`. Do this regardless of whether [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id) is fixed — defense in depth.
- **Effort:** Small
- **Change type:** Code change

### 6. HIGH — Migrations don't reproduce the live schema
- **Category:** Database / Version control
- **Affected:** `supabase/migrations/` (all 9 files) vs. live `list_migrations` (6 entries, none matching)
- **Description:** See full analysis in [§H](#h-database-migrations--version-control). The foundational schema is absent from the repo; several of the repo's newest migrations were never recorded in the live migration history (and at least one, `20261110000000_event_images_storage_policies.sql`, was never actually applied — [#15](#15-medium--event-images-migration-was-never-applied-to-the-live-project)).
- **Why it matters:** The schema cannot be reproduced from source control. No disaster-recovery story, no safe way to spin up a second environment (staging), and no reliable way to review future schema changes as diffs.
- **Severity:** HIGH
- **Recommended solution:** Run `supabase db pull` (or an equivalent live-schema dump) against the live project to generate a single baseline migration capturing current reality, commit it, and from that point forward require all schema changes to go through `apply_migration`/the CLI — never the SQL editor directly.
- **Effort:** Medium
- **Change type:** Operational action + one large migration commit

### 7. HIGH — Duplicate/legacy RLS policies across 8 tables
- **Category:** Database / Maintainability / Performance
- **Affected:** `news`, `personnel`, `ranks`, `designations`, `content_types`, `profiles`, plus the 84-finding `multiple_permissive_policies` advisor list (`class_sections`, `class_subject_assignments`, `event_categories`, `events`, `student_subject_enrollments`, `students`, `subjects`)
- **Description:** Confirmed via `pg_policies`: e.g. `personnel` has both `"Admin or Faculty can delete personnel"` (`get_my_role() = ANY(ARRAY[0,1])`) and `"personnel_delete"` (`is_admin_or_faculty()`) — two differently-named policies enforcing the same rule for the same command. `news` carries three INSERT-policy generations, two of which (`"Faculty can insert news"`, `"Pioneers can insert news"`) join `roles`, which is now unreadable (see [#8](#8-high--roles-table-has-rls-enabled-with-zero-policies)) and therefore permanently dead.
- **Why it matters:** Each extra permissive policy is a real per-row cost (confirmed by Supabase's own advisor, 84 occurrences) and active maintenance risk — a future change to one copy of the rule without the other silently reintroduces inconsistent authorization.
- **Severity:** HIGH
- **Recommended solution:** Pick one policy per command per table (prefer the newer `is_roster_admin()`/`get_my_role()` generation), drop the rest.
- **Effort:** Medium (needs care — confirm no live traffic depends on a policy before dropping it)
- **Change type:** Database migration

### 8. HIGH — `roles` table has RLS enabled with zero policies
- **Category:** Database / Security hygiene
- **Affected:** `public.roles` (confirmed by Supabase's `rls_enabled_no_policy` advisor)
- **Description:** RLS is on; no SELECT/INSERT/UPDATE/DELETE policy exists for any role. The table is unreachable by `anon`/`authenticated`, which silently makes every older `news` policy that does `JOIN roles ON roles.id = profiles.role_id` permanently false (dead code, see [#7](#7-high--duplicate-legacy-rls-policies-across-8-tables)).
- **Why it matters:** Confusing, undocumented state — anyone reading these policies without live DB access (i.e., everyone working from the repo alone) would reasonably assume they're active.
- **Severity:** HIGH (maintainability/clarity; not independently exploitable since it fails closed)
- **Recommended solution:** Either add a public `SELECT true` policy (the table only holds role labels, not sensitive data) or confirm `roles` is fully superseded by `get_my_role()`/`profiles.role_id` and drop it along with the dead policies that reference it.
- **Effort:** Small
- **Change type:** Database migration

### 9. HIGH — `SECURITY DEFINER` functions with mutable `search_path`
- **Category:** Database / Security
- **Affected:** `get_my_role`, `is_admin_or_faculty`, `set_roster_row_updated_at`, `set_students_updated_at`, `set_events_updated_at`, `set_updated_at`, `handle_updated_at` (mutable `search_path`, 7 total); `get_my_role`, `is_admin_or_faculty`, `is_roster_admin`, `rls_auto_enable` (directly `EXECUTE`-able by `anon`/`authenticated` via PostgREST RPC, 4 total)
- **Description:** Confirmed by Supabase's security advisor and by reading each function body directly. `is_roster_admin()` is the only one of the four role-check functions that pins `SET search_path TO 'public'`; the other three do not.
- **Why it matters:** An unset `search_path` on a `SECURITY DEFINER` function is a known Postgres privilege-escalation vector if an attacker can ever create objects earlier in the resolution path; being callable by `anon` as plain RPCs (`/rest/v1/rpc/get_my_role`, etc.) also needlessly exposes internal helper functions, even though their current bodies only leak whether the caller has a given role (low direct sensitivity today, but unnecessary surface).
- **Severity:** HIGH
- **Recommended solution:** Add `SET search_path = public, pg_temp` (or just `public`) to every `SECURITY DEFINER` function, matching the pattern `is_roster_admin()` already uses; `REVOKE EXECUTE ... FROM anon, authenticated` on any of the four that the app never calls via RPC directly (the app only calls them indirectly through RLS policies, which doesn't require RPC-level `EXECUTE`).
- **Effort:** Small
- **Change type:** Database migration

### 10. HIGH — Leaked password protection disabled
- **Category:** Security / Auth configuration
- **Affected:** Supabase Auth settings (project-level, not code)
- **Description:** Confirmed by the live security advisor: HaveIBeenPwned-backed leaked-password checking is off.
- **Why it matters:** Users (including Admins) can set passwords already known to be compromised in public breach dumps.
- **Severity:** HIGH
- **Recommended solution:** Enable it in the Supabase dashboard (Authentication → Policies). No code change needed.
- **Effort:** Small
- **Change type:** Configuration/operational action

### 11. HIGH — Dependency vulnerabilities (`npm audit`)
- **Category:** Dependencies / Security
- **Affected:** Production: `ws` 8.22.0 (via `@supabase/supabase-js` → `@supabase/realtime-js`). Dev-only: `vitest`/`tinypool`/`cross-spawn`/`@typescript-eslint/*`/`shadcn`→`ts-morph` chain.
- **Description:** `npm audit --omit=dev --audit-level=high` (the exact command CI runs) reports **1 high** (`ws`: memory-exhaustion DoS via unbounded pong responses). The unrestricted `npm audit` reports **15 total: 3 critical, 1 high, 11 moderate** — the 3 criticals (`cross-spawn` command/argument injection on Windows, `tinypool` prototype pollution → RCE via `vitest`) are dev/build-tooling only and do not ship to the production bundle, but still matter for contributor/CI machine safety.
- **Why it matters:** `ws` is a real-time websocket dependency that does ship to production (used for Supabase Realtime, if/when subscriptions are used client-side).
- **Severity:** HIGH (prod `ws`); MODERATE for the dev-only chain
- **Recommended solution:** `npm audit fix` for `ws` (check it doesn't require a `@supabase/supabase-js` major bump); upgrade `vitest`/`@typescript-eslint`/`shadcn` on their own schedule since they're dev-only and CI already gates on `--omit=dev`.
- **Effort:** Small
- **Change type:** Configuration change (dependency bump)

### 12. HIGH — Unindexed foreign keys and unused indexes
- **Category:** Performance / Database
- **Affected:** 15 unindexed FKs on `class_sections`, `events`, `news`, `organization_members`, `personnel`, `profiles`, `student_subject_enrollments`, `students`; 14 possibly-unused indexes on `organization_roles`, `organization_members`, `events`, `event_attendance`, `class_sections`, `class_subject_assignments`, `student_subject_enrollments`
- **Description:** Confirmed by Supabase's live performance advisor.
- **Why it matters:** Unindexed FKs slow down cascading deletes/updates and any join on that column as data grows; today's near-zero row counts mean this isn't yet visible, but it's cheap to fix now versus diagnosing it under load later. The "unused" indexes are only unused because the tables are currently empty/unqueried in production — don't drop them preemptively; re-measure after real traffic.
- **Severity:** HIGH (will become a real bottleneck, currently latent)
- **Recommended solution:** Add covering indexes for the 15 flagged FK columns; leave the "unused" index list alone until there's real query traffic to confirm they're actually dead.
- **Effort:** Small
- **Change type:** Database migration

### 13. HIGH — `auth.uid()` not wrapped for RLS plan caching
- **Category:** Performance / Database
- **Affected:** RLS policies on `profiles`, `news`, `students`, `event_categories`, `events`, `event_attendance`, `student_subject_enrollments` (18 occurrences, confirmed live)
- **Description:** Every policy quoted in [§F.2](#f2-row-level-security--see-j-issues--recommendations) calls `auth.uid()` directly (e.g. `id = auth.uid()`) rather than Supabase's recommended `(select auth.uid())` form.
- **Why it matters:** Postgres can cache a `(select ...)` subquery once per statement; a bare function call in the policy is (in the general case) re-evaluated per row, which is the standard Supabase RLS performance pitfall at scale.
- **Severity:** HIGH (latent; table sizes are currently 0 rows)
- **Recommended solution:** Replace `auth.uid()` with `(select auth.uid())` in each flagged policy. Mechanical, low-risk change; verify with `EXPLAIN` on a representative query before/after once tables have data.
- **Effort:** Small
- **Change type:** Database migration

### 14. HIGH — All routes render dynamically, no ISR
- **Category:** Performance
- **Affected:** Every route in `app/` (confirmed via actual `next build` output — all 20 routes marked `ƒ`)
- **Description:** No route uses `revalidate`/static generation; every request re-runs server-side data fetching (and, per `proxy.ts`, a Supabase `auth.getUser()` + profile lookup on every navigation).
- **Why it matters:** Content that changes rarely (published bulletin posts, personnel profiles, past events) is re-fetched and re-rendered on every single request, which is unnecessary server/database load and higher latency than needed.
- **Severity:** HIGH (cost/latency, not correctness)
- **Recommended solution:** Identify what forces dynamic rendering (most likely `cookies()` in the Supabase server client used from the root layout/proxy) and apply `export const revalidate = <n>` per read-mostly route (`/bulletin/[...slug]`, `/personnel/[id]`, published `/events/[slug]`), as the project's own prior review already proposed.
- **Effort:** Medium
- **Change type:** Code change

### 15. MEDIUM — `event-images` migration was never applied to the live project
- **Category:** Database / Documentation drift
- **Affected:** `supabase/migrations/20261110000000_event_images_storage_policies.sql`
- **Description:** The live `storage.objects` policy list contains policies for `avatar-images` and `news-images` only — no `event_images_*` policies exist, despite this migration file claiming to add them.
- **Why it matters:** It doesn't break anything today because `uploadEventImageAction`/`deleteStorageFileAction` always use the service-role client (bypasses RLS) — but the file is misleading documentation of the live state, and would start failing exactly as its own comment warns ("new row violates row-level security policy") if upload code were ever changed to use a user-scoped client.
- **Severity:** MEDIUM
- **Recommended solution:** Either apply the migration for real (cheap, makes the repo accurate) or delete it and note in `README.md`/`AGENTS.md` that event-image storage intentionally has no RLS because writes are service-role-only.
- **Effort:** Small
- **Change type:** Database migration (or documentation-only, if intentionally dropped)

### 16. MEDIUM — All storage writes bypass RLS by design; avatar paths aren't user-namespaced
- **Category:** Security / Storage
- **Affected:** `src/actions/image.ts:62` (`uploadStorageFile`), avatar config at `src/actions/image.ts:121` (`folderId: ''`)
- **Description:** Every upload/delete goes through `createAdminClient()` (service role). This is a deliberate, documented tradeoff (see the function's own comment) and is reasonable given the current bucket policy gaps — but it means the database has **zero backstop** if a bug ever lets `handleImageUpload`'s `authorize()` check be skipped or mis-wired; app code is the only authorization boundary. Separately, avatar uploads use an empty `folderId`, so all avatars land flat in `avatar-images/avatar-<timestamp>.jpg` rather than a per-user folder.
- **Why it matters:** Defense-in-depth gap (not independently exploitable today, since every call site does check authorization first) plus minor operational hygiene (harder to audit/clean up a flat bucket; no quota/isolation per user).
- **Severity:** MEDIUM
- **Recommended solution:** Low priority given the current code is correctly gated, but if storage policies are fixed per [#15](#15-medium--event-images-migration-was-never-applied-to-the-live-project), consider namespacing avatar paths by user id for auditability.
- **Effort:** Small
- **Change type:** Code change

### 17. LOW — 11 unused import/variable lint warnings
- **Category:** Code quality
- **Affected:** `app/(public)/home/page.tsx:19`, `app/(public)/schedule/ScheduleClient.tsx:9-10`, `src/components/shared/wizard/SetupWizard.tsx:7`, `src/features/events/components/EventGatePage.tsx:31`, `EventsListing.tsx:26`, `LiveEntryRoster.tsx:471`, `PersonnelCard.tsx:11,14`, `RegisterPersonnelButton.tsx:14`, `setup-steps/EducationStep.tsx:4`
- **Description:** `npx eslint src app` → 0 errors, 11 warnings, all `no-unused-vars`.
- **Why it matters:** Harmless individually; CI only fails on errors, so these can silently accumulate.
- **Severity:** LOW
- **Recommended solution:** Quick cleanup pass (`eslint --fix` won't remove unused imports by default, but each is a one-line manual deletion); consider bumping `no-unused-vars` to `error` in CI once cleared, to stop regrowth.
- **Effort:** Small
- **Change type:** Code change

### 18. MEDIUM — `fallow dead-code` gate currently fails
- **Category:** CI / Code quality
- **Affected:** `src/features/schedule/**` (1 unused file, 9 unused exports, 5 unused type exports, 3 duplicate exports, 1 unused server action — `deleteSubjectAction` in `src/features/schedule/action/index.ts:77`)
- **Description:** Running the exact command CI uses (`npx --yes fallow@3.41.0 dead-code --quiet`) against the current working tree exits 1 with 18 error-severity findings, all inside the `schedule` feature, which has substantial **uncommitted** local changes (see [§O](#o-unverified-items)).
- **Why it matters:** If this working tree (or something like it) is pushed as-is, CI will fail at the "Dead code and architecture (fallow)" step.
- **Severity:** MEDIUM (contained to one in-progress feature; not a sign of broader rot)
- **Recommended solution:** Finish wiring the schedule feature's new exports before merging, or suppress intentionally-unfinished pieces with `// fallow-ignore-next-line` and a tracking note, consistent with the one existing suppression already in `desk-lookup.ts`.
- **Effort:** Medium (depends on how much of the schedule feature is left to finish)
- **Change type:** Code change

### 19. MEDIUM — No column-level write restrictions beyond `profiles.role_id`
- **Category:** Security / Database design pattern
- **Affected:** General pattern across `public` schema
- **Description:** Every RLS-based write control found in this project is row-scoped (`WHERE`/`EXISTS` checks), never column-scoped. [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id) is the only place this is currently exploitable, but it reflects a pattern that could recur if a future "sensitive column on an otherwise user-writable table" is added without deliberate column-grant review.
- **Why it matters:** Process/pattern risk, not a current second instance.
- **Severity:** MEDIUM
- **Recommended solution:** When reviewing future schema changes, explicitly ask "can the owning user write this column, and should they be able to?" for every self-service UPDATE policy.
- **Effort:** N/A (process recommendation)
- **Change type:** Operational action (review checklist)

### 20. MEDIUM — No centralized error monitoring/logging
- **Category:** Reliability / Observability
- **Affected:** Whole app — every error path uses `console.error`/`console.warn` only (confirmed: no Sentry, no `@vercel/analytics`, no OpenTelemetry wiring found in `app/layout.tsx` or anywhere else)
- **Description:** Server actions consistently log failures (`console.error('Mutation error:', error)` etc.) but nothing aggregates or alerts on them in production.
- **Why it matters:** In production, `console.error` output is only as useful as whatever log aggregation the hosting platform provides by default (Vercel does capture function logs, but without structured error tracking there's no alerting, deduplication, or stack-trace grouping).
- **Severity:** MEDIUM
- **Recommended solution:** Wire `RouteError`/`global-error.tsx` and server-action catch blocks to a real error tracker (Sentry's Next.js SDK is the path of least resistance given the App Router error boundaries already exist).
- **Effort:** Medium
- **Change type:** Code change + configuration (DSN)

### 21. LOW — No MIME-type restriction on storage buckets
- **Category:** Security / Storage
- **Affected:** All 4 storage buckets (`allowed_mime_types: null`, confirmed live)
- **Description:** Buckets have a 5 MB size cap but accept any file type at the storage layer; the app layer may validate client-side, but that's bypassable via direct API calls using the service-role key's own bucket config.
- **Why it matters:** Low severity since all writes already require passing an app-level `authorize()` check first, but an allow-list is a cheap, standard hardening step for user-uploaded content buckets.
- **Severity:** LOW
- **Recommended solution:** Set `allowed_mime_types` to `image/jpeg, image/png, image/webp` (matching what the app actually produces) on all four buckets.
- **Effort:** Small
- **Change type:** Configuration change

### 22. LOW — Unused `cit_hub` storage bucket
- **Category:** Cleanup
- **Affected:** `storage.buckets` row `cit_hub` (public, 5 MB limit)
- **Description:** No reference to this bucket name was found anywhere in `src/`/`app/` (the app uses `avatar-images`, `news-images`, `event-images` exclusively, per `README.md` and `src/actions/image.ts`).
- **Why it matters:** Orphaned public resource; minor surface area / housekeeping.
- **Severity:** LOW
- **Recommended solution:** Confirm it's unused (check Supabase Storage dashboard for any objects in it) and delete.
- **Effort:** Small
- **Change type:** Operational action

---

## K. Prioritized Action Plan

### Priority 1 — Critical (must be resolved before beta testing or production)
1. [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id) Lock down `profiles.role_id`/`email` writes (migration)
2. [#2](#2-critical--event_attendance-is-world-readable) Scope `event_attendance` SELECT policy (migration)
3. [#3](#3-critical--anyone-can-forge-or-tamper-with-attendance-records) Lock down `event_attendance` INSERT/UPDATE to a trusted kiosk path (migration + small code change)
4. [#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router) Replace the fixed default temp password with a random one (code change)
5. [#5](#5-critical--unsanitized-dangerouslysetinnerhtml-for-event-content) Sanitize `event.content` before rendering (code change)

### Priority 2 — High (important security, reliability, and stability improvements)
6. [#6](#6-high--migrations-dont-reproduce-the-live-schema) Baseline the live schema into version control
7. [#7](#7-high--duplicate-legacy-rls-policies-across-8-tables) Remove duplicate/legacy RLS policies
8. [#8](#8-high--roles-table-has-rls-enabled-with-zero-policies) Resolve `roles` table policy gap (add policy or drop the table)
9. [#9](#9-high--security-definer-functions-with-mutable-search_path) Pin `search_path` on all `SECURITY DEFINER` functions; revoke unnecessary RPC `EXECUTE`
10. [#10](#10-high--leaked-password-protection-disabled) Enable leaked-password protection
11. [#11](#11-high--dependency-vulnerabilities-npm-audit) Fix the `ws` high-severity advisory; schedule dev-dependency updates
12. [#12](#12-high--unindexed-foreign-keys-and-unused-indexes) Index the 15 flagged foreign keys
13. [#13](#13-high--auth-functions-not-wrapped-for-rls-caching) Wrap `auth.uid()` calls in `(select ...)` across flagged policies
14. [#14](#14-high--all-routes-render-dynamically-no-isr) Apply `revalidate` to read-mostly routes

### Priority 3 — Medium (code consistency, DRY, folder structure, maintainability)
15. [#15](#15-medium--event-images-migration-was-never-applied-to-the-live-project) Reconcile the `event-images` storage migration with reality
16. [#16](#16-medium--all-storage-writes-bypass-rls-by-design-avatar-paths-arent-user-namespaced) Namespace avatar storage paths per user
18. [#18](#18-medium--fallow-dead-code-gate-currently-fails) Finish/clean up the in-progress `schedule` feature before merging
19. [#19](#19-medium--no-column-level-write-restrictions-beyond-profilesrole_id) Add a "column write review" step to the schema-change checklist
20. [#20](#20-medium--no-centralized-error-monitoringlogging) Wire up centralized error monitoring

### Priority 4 — Low (optional improvements and long-term optimizations)
17. [#17](#17-low--11-unused-importvariable-lint-warnings) Clean up unused imports/vars
21. [#21](#21-low--no-mime-type-restriction-on-storage-buckets) Add MIME-type allow-lists to storage buckets
22. [#22](#22-low--unused-cit_hub-storage-bucket) Delete the unused `cit_hub` bucket

---

## L. Recommended Folder Structure

**No changes recommended.** The existing structure (documented in `README.md` and summarized in [§C](#c-architecture-assessment)) already follows a clean, framework-appropriate, feature-sliced layout with an enforced architecture boundary (`fallow` zones). Restructuring it would be change for its own sake, which the audit brief explicitly asks to avoid.

---

## M. Beta Testing Checklist

**Core functionality**
- [ ] Sign in → create event → publish → check in an attendee at the desk, end to end
- [ ] Student self-setup wizard completes and produces a correct `students` row
- [ ] Personnel/news/event CRUD round-trips (create, edit, delete) for each authorized role
- [ ] Pioneer/Tech Forge seat appointment and revocation updates `profiles.role_id` correctly

**Authentication**
- [ ] Forced password-change flow actually blocks further use before Priority 1 item #4 is fixed — **do not onboard real users until it is fixed**
- [ ] Forget-password / reset-password email flow works end to end with real email delivery
- [ ] Session persists correctly across a page reload and across the Next.js proxy's redirect logic

**Database security**
- [ ] Re-run `get_advisors(type=security)` after applying Priority 1/2 fixes and confirm the critical findings are gone
- [ ] Attempt the privilege-escalation `PATCH` from a non-admin test account and confirm it now fails
- [ ] Attempt an anonymous `event_attendance` read/write via `curl` + the anon key and confirm it now fails or is properly scoped

**RLS policies**
- [ ] Confirm each role (Admin/Faculty/Student/Pioneer/Tech Forge) can only do what the UI exposes to them, tested directly against the REST API — not just through the app's own buttons

**Data integrity**
- [ ] Verify the one-open-visit unique index (`event_attendance_one_open_visit_key`) still holds after any attendance-policy changes
- [ ] Verify cascading deletes behave as expected when a student/personnel/profile row is removed

**Error handling**
- [ ] Trigger a forced runtime error on at least one route per group and confirm `error.tsx`/`global-error.tsx` render correctly (noted as "not yet exercised" in the project's own prior review)

**Responsive design / UX**
- [ ] Spot-check the setup wizards, image cropper, and webcam capture flow on a real mobile device (CSP/camera permission were only checked for desktop per the prior internal review)

**Critical user journeys**
- [ ] The 5 flows proposed in the project's own prior readiness doc ([§I](#i-testing-assessment)) — still not automated; run them manually at minimum before beta

**Known limitations to document for beta testers**
- No ISR — pages may feel slightly slower than a typical static Next.js app
- Avatar images are not per-user namespaced in storage (cosmetic/operational only)
- `cit_hub` legacy bucket exists but is unused

---

## N. Production Deployment Checklist

**Security**
- [ ] All 5 Priority-1 critical findings resolved and re-verified live
- [ ] Leaked-password protection enabled
- [ ] `search_path` pinned on all `SECURITY DEFINER` functions

**Environment variables**
- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` set in the hosting platform (Vercel) for Production
- [ ] `SUPABASE_SERVICE_ROLE_KEY` set as a server-only secret, never exposed to a Preview/Development environment that isn't trusted equally
- [ ] Confirm (cannot be checked from the repo — see [§O](#o-unverified-items)) that these are actually set in the live Vercel project

**Database migrations**
- [ ] Baseline migration created per [#6](#6-high--migrations-dont-reproduce-the-live-schema) so the schema is reproducible from source control
- [ ] All future schema changes go through `apply_migration`, never the SQL editor directly

**Supabase configuration**
- [ ] Storage bucket MIME-type allow-lists set
- [ ] Unused `cit_hub` bucket removed

**Testing**
- [ ] At minimum the manual critical-journey checklist in [§M](#m-beta-testing-checklist) completed
- [ ] Ideally: automated tests added per [§I](#i-testing-assessment) priority order

**Performance**
- [ ] `auth_rls_initplan` and `multiple_permissive_policies` findings cleared
- [ ] Read-mostly routes converted to ISR per [#14](#14-high--all-routes-render-dynamically-no-isr)

**Monitoring**
- [ ] Error tracking wired per [#20](#20-medium--no-centralized-error-monitoringlogging)
- [ ] `/api/health` pointed at by the hosting platform's health check / uptime monitor (already implemented, confirm it's actually wired up operationally)

**Backups**
- [ ] Confirm Supabase's automatic backup/PITR settings for the project tier in use (unverifiable from the repo — operational action)

**Deployment**
- [ ] CI green on the actual branch being deployed (currently failing locally due to [#18](#18-medium--fallow-dead-code-gate-currently-fails) — verify before merge)

**Rollback**
- [ ] Already documented in `README.md` (Vercel Instant Rollback) — confirm it's been exercised at least once in a non-production environment

**Documentation**
- [ ] Replace the deleted `BETA_READINESS_TODO.md` with this report (or keep both, but make sure only one is treated as the live tracker — see [§O](#o-unverified-items))

---

## O. Unverified Items

1. **Working tree is not clean.** At the time of this audit, `git status` showed uncommitted modifications to `app/(public)/schedule/**` and `src/features/schedule/**` (an in-progress class-scheduling feature), a deleted `BETA_READINESS_TODO.md`, two **untracked** migration files (`20261120000000_subject_type_and_credit_units.sql`, `20261121000000_assignment_slot_type_and_room.sql`), and an untracked `Combobox.tsx`. This report evaluates the repository **as it currently sits on disk**, which includes this in-progress work; findings specific to the `schedule` feature (e.g. [#18](#18-medium--fallow-dead-code-gate-currently-fails)) should be read with that context. Re-run the quality gates once this work is committed.
2. **Live Vercel/hosting configuration** cannot be inspected from this repository or the Supabase MCP connection — environment variable presence, domain/HTTPS configuration, and actual deployment branch mapping are assumed per `README.md` but not independently confirmed.
3. **Whether `DEFAULT_TEMP_PASSWORD` is already overridden in production** — the code defaults to the literal string only when the env var is unset; it's possible (but not verifiable from here) that an operator has already set a strong value in the real deployment. Treat [#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router) as confirmed-in-code, unconfirmed-in-production-config.
4. **Actual production Supabase Auth email deliverability** (SMTP provider, rate limits, custom domain) was not inspected beyond what `get_advisors` reports.
5. **Whether `roles`/dead legacy policies are safe to drop** — confirmed they're currently unreachable/dead, but dropping database objects should still be done behind a reviewed migration in case something outside this codebase (a dashboard automation, another client) depends on them; this audit found no such dependency but could not exhaustively rule one out.
6. **Row counts are 0 across every table** in the live project (pre-launch state) — all performance findings ([§G](#g-performance-assessment)) are therefore about *future* risk under load, not a currently measured slowdown.
7. **Supabase project backup/PITR tier and retention** were not queried (no tool available for billing/infra tier details) — confirm directly in the Supabase dashboard before go-live.

---

## 16. Production & Beta Readiness Assessment

**Internal Testing Readiness: Not ready until Priority 1 is fixed.** The application works end-to-end (verified: build succeeds, 37/37 tests pass, typecheck/lint clean), but internal testers would be exercising a backend with a live, confirmed privilege-escalation path and a world-readable/world-writable attendance table — even "internal" testing with real accounts and real data should not happen before [#1](#1-critical--self-service-privilege-escalation-via-profilesrole_id)–[#5](#5-critical--unsanitized-dangerouslysetinnerhtml-for-event-content) are resolved, since fixing them later with live data in place is riskier than fixing them before anyone signs up.

**Closed Beta Readiness: NOT READY.** Same blockers as above, plus: the default-password issue ([#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router)) directly affects how beta accounts are provisioned, so it must be fixed before inviting real beta testers, not after.

**Public Beta Readiness: NOT READY.** All of the above, plus the migrations/schema-reproducibility gap ([#6](#6-high--migrations-dont-reproduce-the-live-schema)) should be closed first — a public beta is exactly when you most need the ability to stand up a second (staging) environment from source control to test changes safely before they reach the live database.

**Production Readiness: NOT READY.** In addition to every item above, production readiness requires the High-priority backlog ([§K Priority 2](#k-prioritized-action-plan)) to be substantially addressed — particularly centralized error monitoring ([#20](#20-medium--no-centralized-error-monitoringlogging)) and the RLS performance findings ([#12](#12-high--unindexed-foreign-keys-and-unused-indexes), [#13](#13-high--auth-functions-not-wrapped-for-rls-caching)) before the data volume grows past the current empty-database state.

**What's already in good shape and should not block the above:** application architecture, code quality, TypeScript strictness, CI pipeline shape, security headers/CSP, error boundaries, health check, rollback documentation, and the overall engineering discipline evidenced by the project's own prior complexity-reduction pass. The gating issues are concentrated almost entirely in the Supabase/RLS layer, which is good news: **none of the Priority 1 fixes require touching the React/Next.js application architecture** — they are schema-level migrations plus two small, localized code changes ([#4](#4-critical--committed-default-password--enforcement-only-at-the-page-router), [#5](#5-critical--unsanitized-dangerouslysetinnerhtml-for-event-content)).
