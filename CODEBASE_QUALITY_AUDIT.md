# CIT Hub Codebase Quality Audit

**Audit date:** 2026-12-11  
**Scope:** Maintainability, architecture, TypeScript, React, Server Actions, Supabase access, performance, error handling, testing, dependencies, conventions, and documentation.  
**Change boundary:** Audit only. No application code or database migrations were changed.

## Executive assessment

CIT Hub has a sound foundation for a Next.js App Router application that uses Supabase directly: routes are grouped by access/public context, most application code is organized by feature, TypeScript strict mode is enabled, Zod schemas are used at important form/action boundaries, and a shared mutation pipeline is already in place. The existing architecture does not justify adding a custom REST backend or a repository/ORM layer.

The main quality risks are uneven rather than systemic. At audit time, the schedule experience had a very large and high-complexity client component; Supabase clients are not parameterized with generated database types, so query results are frequently asserted into handwritten types; several directories and public listings load complete result sets and paginate only in the browser; and query failures are sometimes collapsed into empty data. The Phase 3 schedule refactor is recorded under F1 below. The test suite is useful for student-seat rules and selected auth flows, but does not yet cover the event attendance/offline path or schedule operations. The configured dead-code gate also fails on the current checkout.

**Overall rating:** Good structural starting point; moderate maintainability and scalability risks concentrated in schedule, data typing, and read/query failure handling. No Critical code-quality finding was identified. The High findings below should be addressed before treating the codebase quality gates as consistently reliable.

## Audit execution and limits

- `npm.cmd run typecheck -- --incremental false` — passed.
- `npm.cmd test` — passed: 6 test files, 45 tests.
- `npx.cmd eslint src app` — no errors, 11 warnings.
- Fallow 3.41.0 `dead-code --format json --quiet` — exit 1; 19 findings, including 18 findings at error severity, so its configured gate fails.
- Fallow duplication analysis — 0 clone groups in the default analysis mode. This does not rule out semantic duplication.
- Fallow health analysis — 273 files and 1,457 functions analyzed; 195 functions were above its configured thresholds. The reported coverage model is static-estimated, not runtime coverage. The `ScheduleClient` function was reported at cyclomatic complexity 80 and cognitive complexity 132.
- A production build and live Supabase integration tests were not run as part of this audit.
- Fallow warned that its local cache format was upgraded and rebuilt during analysis. This affected its ignored `.fallow` cache only. The pre-existing worktree change to `supabase/tests/profile_update_privileges.sql` was observed and left untouched.
- Security findings are intentionally excluded; this document is not a security review and makes no claim that security has been cleared. No database policies or migrations were changed or applied.

## Architecture and folder-structure assessment

The main structure is coherent and should be preserved:

- `app/` owns App Router route entry points, layouts, error boundaries, and the health route.
- `src/features/<feature>/` keeps feature actions, queries, components, hooks, schemas, types, and domain helpers close together.
- `src/components/` and `src/lib/` provide shared UI and infrastructure.
- Supabase browser, server, proxy, and admin clients are separated into distinct modules.
- Cross-cutting action results and mutation behavior are centralized in `src/types/action.ts` and `src/actions/mutation.ts`.

At audit time, the largest organizational exception was the schedule client: its 1,257-line component lived beside the route in `app/`, while most feature UI lived under `src/features/`. The Phase 3 refactor has since moved the schedule client UI into the feature. The route remains the appropriate place for route-level composition and server data loading; avoid introducing extra layers simply to make the tree look uniform.

## Findings

### F1 — Schedule page responsibilities are concentrated in very high-complexity functions

- **Category:** Architecture / React component quality
- **Priority:** High
- **Phase 3 status:** The client experience now lives under `src/features/schedule/components/`, with profile, filter, timetable, summary, and dialog composition separated. View selection and summary calculations have focused unit tests; the route remains the server-side data-loading and composition point. Existing schedule queries and Server Actions were not changed.
- **Affected locations:** [`ScheduleClient.tsx`](src/features/schedule/components/ScheduleClient.tsx), [`page.tsx`](app/%28public%29/schedule/page.tsx#L82), [`StudentEnrollmentDialog.tsx`](src/features/schedule/components/StudentEnrollmentDialog.tsx#L67), [`ScheduleCell.tsx`](src/features/schedule/components/ScheduleCell.tsx#L23), [`SubjectAssignmentDialog.tsx`](src/features/schedule/components/SubjectAssignmentDialog.tsx#L73)
- **Audit baseline:** `ScheduleClient.tsx` was 1,257 lines. It owned view-scope selection, filters, derived schedule data, several dialog states, admin operations, and timetable and summary rendering. Fallow measured it at cyclomatic 80 / cognitive 132 and `SchedulePage` at 53 / 58; the enrollment dialog, schedule cell, and assignment dialog also exceeded the analyzer's configured complexity thresholds.
- **Why it matters:** Multiple independent flows change together, making it harder to review and test behavior. Small UI changes risk affecting role-specific schedule views, administrator workflows, and timetable calculations at once.
- **Recommended improvement:** Keep `app/(public)/schedule/page.tsx` as the route/server composition point. Move the substantial client UI under `src/features/schedule/`, then extract cohesive pieces such as view-scope/filter state, timetable presentation, summary panels, and administrator dialogs. Start with behavior-preserving seams and add focused tests before changing interactions.
- **Estimated implementation complexity:** Large (L).
- **Possible side effects:** Splitting state ownership can change dialog persistence, filter reset behavior, or role-specific defaults. Preserve existing route behavior and validate student, faculty, guest, and admin views.

### F2 — The configured dead-code quality gate fails on this checkout

- **Category:** Project maintenance / CI reliability
- **Priority:** High
- **Affected locations:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml#L39), [`.fallowrc.json`](.fallowrc.json), [`checkbox.tsx`](src/components/ui/checkbox.tsx#L1), [`queries.ts`](src/features/schedule/action/queries.ts#L251), [`schedule.ts`](src/features/schedule/schema/schedule.ts#L4), [`index.ts`](src/features/schedule/action/index.ts#L77)
- **Current problem:** The workflow runs Fallow's dead-code gate. The matching local analyzer run exited 1 with 19 findings: 1 unused-file candidate, 9 unused exports, 5 unused types, 3 duplicate exports, and 1 unused server-action warning. Fallow reported 18 error-severity findings, which caused the gate failure. Examples include `getSubjectOptions`, `getClassSectionOptions`, and `getClassSchedule` with no static call sites in this repository; duplicate exports of `CourseOption`, `FacultyOption`, and `MajorOption`; and the UI checkbox file with no static import from `src/` or `app/`.
- **Why it matters:** A required CI gate that fails on existing findings cannot reliably distinguish new regressions from the existing backlog. Stale exports also make the internal API surface harder to understand.
- **Recommended improvement:** Triage each finding with its usage trace before removal. Remove genuinely unused exports/types and consolidate duplicate type exports; retain intentional public or dynamically consumed APIs with a documented suppression/configuration decision. Then establish a clean baseline without broadly weakening the gate.
- **Estimated implementation complexity:** Small to Medium (S–M), depending on external/dynamic consumers.
- **Possible side effects:** Removing an action or UI export could break reflective or out-of-repository use that static analysis cannot see. Verify each candidate before deletion; do not infer that the checkbox is safe to remove solely from the scan.

### F3 — Supabase query results are not anchored to generated database types

- **Category:** TypeScript / Supabase data access
- **Priority:** Medium
- **Affected locations:** [`server.ts`](src/lib/supabase/server.ts#L7), [`client.ts`](src/lib/supabase/client.ts#L10), [`admin.ts`](src/lib/supabase/admin.ts#L4), [`queries.ts`](src/features/schedule/action/queries.ts#L193), [`queries.ts`](src/features/schedule/action/queries.ts#L345), [`queries.ts`](src/features/students/action/queries.ts#L213), [`page.tsx`](app/%28public%29/schedule/page.tsx#L111)
- **Current problem:** The browser, server, and admin Supabase clients are created without a `Database` generic, and no generated database type module is present in `src/`. Query results are then asserted into handwritten types, including `as unknown as AssignmentRow[]`, `SectionRow[]`, `PioneerMemberRow[]`, and route-local student/personnel rows.
- **Why it matters:** Strict TypeScript cannot verify table names, selected columns, relation shapes, or write payloads when the client schema is untyped. Assertions make a schema/query mismatch look type-safe and can silently drift as the database evolves.
- **Recommended improvement:** Generate TypeScript types from the existing Supabase schema (without changing migrations) and parameterize the server, browser, and admin clients. Prefer inferred query result types for selected relations; isolate the small number of PostgREST relation-shape workarounds and validate them instead of asserting through `unknown`.
- **Estimated implementation complexity:** Medium to Large (M–L).
- **Possible side effects:** Stronger types may surface existing select/relationship mismatches and require updates to handwritten feature models. The generated type file adds maintenance work whenever the schema changes, but should reduce manual drift.

### F4 — Large lists are paginated after fetching complete datasets

- **Category:** Performance / Supabase access / scalability
- **Priority:** Medium
- **Phase 4 status:** The student registry and public bulletin/events listings now filter and paginate through bounded Supabase queries with stable ordering and exact totals. The student CSV is a separate, explicit export using a narrow projection. The personnel directory remains unbounded by design for this phase: preserving partial-text search across arbitrary education JSON without changing behavior needs a database search strategy, and that migration was deferred. Student facet counts still use a narrow full-roster projection; consider replacing this with database aggregation if measurements show the read is material.
- **Affected locations:** [`queries.ts`](src/features/students/action/queries.ts#L9), [`useStudentDirectory.ts`](src/features/students/hooks/useStudentDirectory.ts#L89), [`useStudentDirectory.ts`](src/features/students/hooks/useStudentDirectory.ts#L119), [`queries.ts`](src/features/personnel/action/queries.ts#L71), [`usePersonnelDirectory.ts`](src/features/personnel/hooks/usePersonnelDirectory.ts#L92), [`queries.ts`](src/features/bulletin/action/queries.ts#L44), [`queries.ts`](src/features/events/action/queries.ts#L22)
- **Audit baseline:** Student and personnel directory reads returned full result sets, while hooks filtered and sliced those arrays in the browser. The bulletin's default `GetNews()` query had no limit, and `fetchPublishedEvents()` loaded all upcoming and past events before the client filtered and paginated. Some selects also included `*` and nested relations instead of limiting fields to what the current screen needs.
- **Remaining problem:** The personnel directory still returns the complete roster and filters it in the browser. The student registry's global filter-count calculation still reads a narrow projection from all students; the row data itself is paginated, filtered, and projected before it reaches the client.
- **Why it matters:** Response size, server work, client memory, and filtering cost grow with the full table size. Sending complete collections also makes initial page delivery slower even though only a handful of rows are displayed at a time.
- **Recommended improvement:** Complete server-side filtering and stable pagination for personnel without narrowing its existing education search. Replace the student's narrow full-roster facet scan with database aggregation if measurements show it is material. Preserve exact counts, stable tie-breaking, and the separate full CSV export path. Consider caching only public/catalog data with explicit revalidation, not user-specific reads.
- **Estimated implementation complexity:** Medium to Large (M–L).
- **Possible side effects:** Search, sorting, filter counts, CSV export, and page totals currently operate over the full collection. Moving those operations server-side changes their data contract and needs regression tests; CSV export may need a separate bounded/streamed path.

### F5 — Read failures can be converted into empty or incorrectly successful results

- **Category:** Error handling / Server Actions / data reliability
- **Priority:** Medium
- **Affected locations:** [`action.ts`](src/types/action.ts#L28), [`queries.ts`](src/features/events/action/queries.ts#L42), [`queries.ts`](src/features/events/action/queries.ts#L108), [`queries.ts`](src/features/events/action/queries.ts#L266), [`queries.ts`](src/features/bulletin/action/queries.ts#L137), [`page.tsx`](app/%28public%29/home/page.tsx#L17)
- **Current problem:** `QueryResult<T>` uses `success: boolean` with a required `data` value rather than a discriminated success/failure union. Query helpers often return `success: false` with `[]`/`null`, then page-data helpers discard the status and substitute empty values. In addition, `fetchPublishedEvents()` and `GetRelatedEvents()` use `!upcomingRes.error || !pastRes.error`; if either of their two requests fails, the overall result is still marked successful as long as the other request succeeds.
- **Why it matters:** A Supabase outage or partial query failure can look like a legitimate empty bulletin/event catalogue. The OR condition also tells callers that an incomplete two-query result is fully successful, making recovery and observability unreliable.
- **Recommended improvement:** Use a discriminated result type and preserve failure state through page-data composition. Correct the two-query success condition to require both requests when both datasets are required, or define an explicit partial-result contract and surface partial status. Render an error/retry state separately from a genuine empty state.
- **Estimated implementation complexity:** Medium (M).
- **Possible side effects:** Users may see explicit error states where they currently see empty content; callers and tests will need to handle the failure branch. If partial events are intentionally acceptable, the UI should communicate that rather than label it complete.

### F6 — Attendance totals can fall back to counts from only the five recent rows

- **Category:** Error handling / data correctness
- **Priority:** Medium
- **Affected locations:** [`queries.ts`](src/features/events/action/queries.ts#L168), [`queries.ts`](src/features/events/action/queries.ts#L177), [`queries.ts`](src/features/events/action/queries.ts#L202), [`queries.ts`](src/features/events/action/queries.ts#L210)
- **Current problem:** `GetEventAttendance()` runs three exact-count requests and one recent-record request in parallel. It checks `recentRes.error`, but does not check the three count-query errors. When a count fails and `count` is null, `present`, `departed`, or `total` is derived from `recent`, which is capped at `RECENT_CHECKIN_LIMIT = 5`.
- **Why it matters:** The terminal can display an apparently valid but substantially undercounted attendance total when an exact-count request fails but the recent-record request succeeds.
- **Recommended improvement:** Handle each count error explicitly and return a result that distinguishes exact totals from unavailable totals. Do not use a five-row recent sample as a substitute for a full-event count; add a focused test for partial count-query failure.
- **Estimated implementation complexity:** Small (S).
- **Possible side effects:** The attendance UI will need to represent unavailable/partial metrics instead of always displaying numeric values.

### F7 — The events route fetches event categories twice per page load

- **Category:** Performance / DRY
- **Priority:** Low
- **Affected locations:** [`page.tsx`](app/%28public%29/events/page.tsx#L16), [`page.tsx`](app/%28public%29/events/page.tsx#L17), [`queries.ts`](src/features/events/action/queries.ts#L265), [`queries.ts`](src/features/events/action/queries.ts#L266)
- **Current problem:** `getEventsPageData()` already calls `GetEventCategories()`, but `EventsPage` also calls `GetEventCategories()` in the same `Promise.all` and ignores the categories returned by `getEventsPageData()`.
- **Why it matters:** Each request performs a redundant Supabase read and creates two sources for the same page data.
- **Recommended improvement:** Use the categories returned from `getEventsPageData()` or remove that query from the page-data helper and retain a single owner.
- **Estimated implementation complexity:** Extra Small (XS).
- **Possible side effects:** None expected beyond reducing one request; preserve the categories passed to `EventsListing`.

### F8 — Mutation actions use more than one validation and result convention

- **Category:** Server Actions / consistency / validation
- **Priority:** Medium
- **Affected locations:** [`mutation.ts`](src/actions/mutation.ts#L87), [`index.ts`](src/features/personnel/action/index.ts#L41), [`index.ts`](src/features/personnel/action/index.ts#L62), [`index.ts`](src/features/students/action/index.ts#L36), [`index.ts`](src/features/bulletin/action/index.ts#L50), [`create-event.ts`](src/features/events/action/create-event.ts#L110)
- **Current problem:** `runMutation()` provides a shared authorize → validate → write → revalidate → map-error path and is used by common CRUD actions. Nearby registration and delete actions implement their own authorization, parsing, error mapping, and revalidation. Manual registration failures return a generic message without the field-error structure used by the shared path; delete actions also differ in what they log, surface, or tolerate.
- **Why it matters:** Similar actions can produce different client behavior and error detail, and future changes to validation/revalidation must be repeated across several conventions.
- **Recommended improvement:** Use the shared pipeline for simple single-write actions where its contract fits. Keep multi-step operations (account registration, storage cleanup, seat reconciliation) explicit, but standardize their result/error contract and document which steps are intentionally best-effort.
- **Estimated implementation complexity:** Medium (M).
- **Possible side effects:** Forms may rely on current message text or missing `fieldErrors`. Update callers and tests together; do not force multi-step workflows into an abstraction that obscures their transaction/cleanup behavior.

### F9 — Tests cover useful pure rules but miss the highest-risk workflows

- **Category:** Testing / reliability
- **Priority:** Medium
- **Affected locations:** [`vitest.config.ts`](vitest.config.ts#L8), [`vitest.config.ts`](vitest.config.ts#L10), [`desk-checkin.ts`](src/features/events/action/desk-checkin.ts#L111), [`queries.ts`](src/features/events/action/queries.ts#L168), [`ScheduleClient.tsx`](src/features/schedule/components/ScheduleClient.tsx), [`index.ts`](src/features/schedule/action/index.ts#L29)
- **Current problem:** The configured unit suite includes only `src/**/*.test.ts`. The six existing files (45 passing tests) cover student schema/seat logic, selected authentication actions, and seat-dialog copy. There are no tests for event check-in/offline idempotency, attendance-stat error behavior, schedule action/query mapping, or the large schedule UI state flows.
- **Why it matters:** The event and schedule flows combine database writes, offline retries, role-dependent behavior, and complex UI state. Typecheck and lint cannot protect those behavioral contracts during refactoring.
- **Recommended improvement:** Expand the current Vitest approach first: unit-test pure attendance/seat transition helpers and query-result mapping, then add focused mocked Server Action tests for success, duplicate/replay, and database failure cases. Add component tests only for critical user-visible state transitions; reserve live Supabase integration tests for a separately managed local/test project.
- **Estimated implementation complexity:** Medium (M).
- **Possible side effects:** Mock-heavy tests can encode Supabase implementation details. Keep most tests at domain/result boundaries and avoid coupling them to generated query-builder internals.

### F10 — Lint passes with 11 unused-variable/import warnings

- **Category:** Maintenance / consistency
- **Priority:** Low
- **Affected locations:** [`page.tsx`](app/%28public%29/home/page.tsx#L19), [`ScheduleClient.tsx`](src/features/schedule/components/ScheduleClient.tsx), [`SetupWizard.tsx`](src/components/shared/wizard/SetupWizard.tsx#L7), [`EventGatePage.tsx`](src/features/events/components/EventGatePage.tsx#L31), [`EventsListing.tsx`](src/features/events/components/EventsListing.tsx#L26), [`LiveEntryRoster.tsx`](src/features/events/components/LiveEntryRoster.tsx#L471), [`PersonnelCard.tsx`](src/features/personnel/components/PersonnelCard.tsx#L11), [`RegisterPersonnelButton.tsx`](src/features/personnel/components/RegisterPersonnelButton.tsx#L14), [`EducationStep.tsx`](src/features/personnel/components/setup-steps/EducationStep.tsx#L4)
- **Current problem:** ESLint exits successfully but reports 11 unused variables/imports across the app (including an unused date string, icons, components, and a loop index). The workflow does not set a maximum warning count, so these warnings do not fail CI.
- **Why it matters:** Stale code and warnings reduce the value of lint as a regression signal and make relevant warnings easier to miss.
- **Recommended improvement:** Remove or use the reported bindings, then consider a warning budget or zero-warning CI policy after existing warnings are cleared.
- **Estimated implementation complexity:** Small (S).
- **Possible side effects:** None expected; confirm each import/variable is not intentionally retained for a generated or framework-reflection use before removal.

### F11 — Supabase environment variables rely on non-null assertions

- **Category:** TypeScript / configuration and error handling
- **Priority:** Low
- **Affected locations:** [`server.ts`](src/lib/supabase/server.ts#L7), [`client.ts`](src/lib/supabase/client.ts#L10), [`admin.ts`](src/lib/supabase/admin.ts#L4), [`proxy.ts`](src/lib/supabase/proxy.ts#L20)
- **Current problem:** Required environment values are asserted non-null at client construction. The compiler accepts a missing value, leaving runtime libraries to fail with less contextual errors.
- **Why it matters:** Local setup and deployment misconfiguration can fail at first request or during build rather than at a clear configuration boundary.
- **Recommended improvement:** Add a small typed environment accessor that validates required public/server variables and throws a descriptive startup/request error. Keep the service key server-only and do not duplicate parsing in each client module.
- **Estimated implementation complexity:** Small (S).
- **Possible side effects:** Validation timing may move failures earlier. Ensure build/test environments continue to provide the documented placeholder values.

### F12 — README contains a trailing duplicate project heading

- **Category:** Documentation / polish
- **Priority:** Low
- **Affected locations:** [`README.md`](README.md#L92)
- **Current problem:** After the environment table and completed README content, the file ends with a second generic `# cit-hub-web` heading.
- **Why it matters:** It looks like an unfinished placeholder and slightly undermines otherwise useful onboarding and operations documentation.
- **Recommended improvement:** Remove the trailing heading or replace it with purposeful content. Existing setup, project-structure, quality-gate, rollback, and environment guidance is otherwise useful and should be preserved.
- **Estimated implementation complexity:** Extra Small (XS).
- **Possible side effects:** None expected.

## Category summary

| Category | Assessment |
|---|---|
| Architecture and folders | Good feature-oriented baseline; schedule client is an oversized route-local exception. |
| DRY and reuse | No clone groups in Fallow's default duplicate scan. One definite duplicate category read exists on the events route; avoid abstractions for merely similar domain rules. |
| TypeScript | Strict mode is enabled and no explicit `any` was found in the reviewed application source. Supabase clients are untyped, and query-shape assertions weaken practical type safety. |
| React and components | Shared UI and feature components are used consistently in most areas. Schedule page/client complexity is the largest maintainability concern. |
| Server Actions | A reusable mutation pipeline exists and is used by many CRUD actions; registration/deletion paths have different conventions. |
| Supabase/database access | Separate browser/server/admin clients are a good boundary. Generated database types are absent, some projections are broad, and several list reads are unbounded. |
| Performance | Most immediate opportunities are server-side pagination and removing the duplicate event-category request. Request-scoped auth/profile memoization is already present. |
| Errors and validation | Zod validation is reused at client and server boundaries for several forms. Query errors are inconsistently surfaced and can be mistaken for empty data or incomplete success. |
| Testing | Vitest is established and tests are colocated, but coverage is concentrated in student rules and selected auth paths. |
| Dependencies and maintenance | Fallow found no unused dependencies. Its dead-code gate currently fails; lint has 11 non-blocking warnings. Dependency freshness and vulnerability status were not assessed in this code-quality report. |
| Naming and conventions | Feature naming and organization are mostly clear. Query exports mix PascalCase (`Get...`) and lower camelCase (`get...`); lint does not enforce formatting consistency. |
| Documentation | README includes setup, structure, quality gates, operations, and environment requirements. Remove the trailing placeholder heading; consider documenting action/query result conventions as they are standardized. |

## Existing good practices worth preserving

- Strict TypeScript checking is enabled and passed during this audit.
- Next.js route groups separate public, auth, and protected page organization.
- Most domain code is feature-based rather than grouped only by technical layer.
- Browser, server, proxy, and admin Supabase client entry points are separate.
- Zod schemas are used for important student, event, personnel, auth, and schedule inputs.
- `runMutation()` centralizes authorization, server-side validation, revalidation, and common mutation error handling for many actions.
- `getCurrentUserProfile()` uses request-scoped React cache to avoid repeating the same auth/profile lookup within a request.
- Pure student-seat and placement rules are extracted and tested without React.
- Shared listing helpers, themed UI primitives, and common empty states reduce one-off UI behavior.
- CI runs typecheck, lint, tests, build, and the configured dead-code analyzer.
- Fallow reported no unused dependencies, circular dependencies, or architecture boundary violations; its default clone scan found no clone groups.

## Top 10 recommended improvements

1. **Make the schedule experience maintainable:** split the large schedule client/page into feature-owned UI, focused state, and presentation pieces (F1).
2. **Restore a trustworthy Fallow gate:** verify and resolve/suppress the existing 18 error-severity findings before relying on it for new regressions (F2).
3. **Type the Supabase schema:** generate database types and apply them to all Supabase clients, then replace unsafe query-result assertions incrementally (F3).
4. **Preserve query failures:** use a discriminated result contract and surface error states separately from valid empty states; fix the partial-success condition (F5).
5. **Paginate at the data source:** bound student/personnel/news/event reads and project only fields needed by each UI (F4).
6. **Correct attendance degradation:** do not substitute a five-row recent sample for failed exact counts (F6).
7. **Cover attendance and schedule behavior:** add focused tests around replay/idempotency, partial query failures, and schedule mutation/state flows (F9).
8. **Remove redundant event data loading:** fetch event categories once on the events route (F7).
9. **Align Server Action contracts:** standardize simple CRUD and keep complex multi-step workflows explicit but consistent in result/error behavior (F8).
10. **Clear maintenance noise:** remove the 11 lint warnings and settle a consistent query-function naming/formatting convention (F10).

## Suggested implementation roadmap

### Phase 1 — Stabilize quality signals (quick wins)

- Clear the 11 ESLint warnings and the trailing README heading.
- Trace Fallow's unused exports and duplicate type exports; remove only confirmed internal dead surface.
- Fix the duplicate event-category query.
- Add focused tests for the two event-query partial-failure conditions and attendance-count fallback.
- Rerun typecheck, lint, tests, and the exact Fallow CI command.

### Phase 2 — Strengthen data contracts

- Generate database types from the existing Supabase schema and type all clients.
- Replace `unknown` query casts in schedule, student, and route-level reads with inferred or narrow validated types.
- Make query results discriminated and carry failures to page-level error/empty-state rendering.
- Standardize the result contract of simple Server Actions without forcing account or storage workflows into a generic abstraction.

### Phase 3 — Refactor the schedule feature

- Move the substantial route-specific client implementation under `src/features/schedule/`.
- Extract schedule state and presentation at behavioral boundaries; split oversized dialog/cell components where a stable seam exists.
- Add tests around role-specific defaults, filter transitions, and schedule mutations before altering UI behavior.

### Phase 4 — Scale reads deliberately

- **Implemented:** Add server-side filtering, exact-count pagination, and stable ordering for the student registry and public bulletin/events listings. Narrow public listing projections; keep bulletin tickers and event ticker/hero reads bounded. Preserve the full student CSV as an explicit server action backed by a narrow query. Use campus-local event week/month boundaries.
- **Deferred:** Personnel directory pagination/search pending approval for a database-side strategy that preserves its education-JSON search semantics. Student facet counts still need a full but narrow read. The schedule admin student-options query and section-count projection also still read the roster; the term-wide assignment/enrollment data remains complete for timetable/admin screens.
- **Not changed:** No cache was added to auth-dependent reads.
- **Validation:** `npm.cmd run typecheck`, `npm.cmd test` (87 tests), and targeted ESLint passed after the Phase 4 changes.

## Quick wins versus larger work

**Quick wins (XS–S):** clear unused lint bindings, remove the duplicate category query, correct the attendance-count fallback, trace confirmed dead exports, normalize query naming, and remove the trailing README heading.

**Larger refactors (M–L):** generate and propagate Supabase database types, redesign failure propagation across query/page boundaries, server-paginate full-table directory/listing reads, and split the schedule route/client and high-complexity components while preserving role-specific behavior.
