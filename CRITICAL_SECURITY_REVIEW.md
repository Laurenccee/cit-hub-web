# CIT Hub — Independent Critical Security Review

**Review date:** 2026-12-11  
**Scope:** Independent verification of findings #1–#5 in `PRODUCTION_READINESS_AUDIT.md`, using application source, repository migrations, and read-only metadata from the connected Supabase database. No application code was changed, no SQL was executed, and no live policy or database object was modified. Attendance records were not queried.  
**Important:** The labels below reflect the independently assessed severity, not the labels in the original audit. In particular, finding #5 is a real unsafe HTML sink, but the live database currently has no `events.content` column, so an active stored-XSS path was not verified.

## Summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | `src/actions/index.ts`; live `public.profiles` | 17-39 | Authenticated users can change their own `role_id` to Admin under the live self-update policy and grants | 9/10 |
| 2 | 🟠 HIGH | Live `public.event_attendance`; `src/features/events/action/queries.ts` | Live policy; 168-260 | Attendance SELECT is allowed to `public` with `USING (true)`; event/student scope is absent | 9/10 |
| 3 | 🟠 HIGH | `src/features/events/action/desk-checkin.ts`; live `public.event_attendance` | 338-385 | Anonymous users can forge or alter attendance through direct PostgREST access and the unauthenticated kiosk action | 9/10 |
| 4 | 🟠 HIGH | `src/utils/constants/auth.ts`; `src/actions/auth/register.ts`; `src/lib/supabase/access-rules.ts` | 7-8; 22-73; 98-110 | A committed shared temporary password is used as fallback; password-change enforcement is only a page redirect and profile flag is user-editable | 8/10 |
| 5 | 🟡 MEDIUM | `src/features/events/components/EventAboutCard.tsx`; live `public.events` | 5-10 | Unsanitized HTML sink exists, but live `events` has no `content` column and current event writes use `description`; current exploit path not confirmed | 9/10 |

## 1. `profiles.role_id` privilege escalation

**Assessment: Confirmed.**

### Evidence and affected objects

- The live `public.profiles` table has the policy `Users can update own profile` with `USING (id = auth.uid())` and no explicit `WITH CHECK`. It checks row ownership, not the columns being changed.
- Live grants allow authenticated users to update `profiles.role_id`. Role `0` exists and is the Admin role.
- The `on_profile_updated` trigger calls `handle_updated_at()`; it only updates the timestamp and does not protect the role.
- Application role checks trust this column: [`getAuthorizedUser`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/actions/index.ts:17>) and [`getCurrentUserProfile`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/lib/supabase/current-user.ts:8>).

### Attack and impact

Any signed-in user can issue a direct Supabase API update on their own profile setting `role_id` to `0`. Subsequent application checks treat them as Admin; database policies that rely on the role may do the same. The same broad update authority also allows a user to change `change_password`.

### Safest remediation and side effects

Use a migration to remove user-controlled writes to sensitive profile columns. Prefer granting only the specific profile columns users genuinely need to update, or remove direct profile updates and route permitted changes through trusted server-side code. Do not merely add another permissive policy.

Role changes should remain service-role/server-controlled, as the existing student seat synchronization already does. Preserve the legitimate password-reset path: [`resetPasswordAction`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/auth/action/index.ts:96>) currently updates `profiles.change_password` through the user's client. If direct updates are removed, change that path to use a server-verified flow and clear the flag only after Supabase confirms the password change.

**Required:** Database migration; likely auth/server-action change.  
**Regression checks:** Student cannot change `role_id` or clear `change_password`; admin role assignment and student seat synchronization still work; password reset succeeds and only then clears the flag.

## 2. Public access to attendance records

**Assessment: Confirmed.**

### Evidence and affected objects

- The live policy `event_attendance_select` is `SELECT TO public USING (true)`.
- `anon` and `authenticated` have table-level SELECT privileges.
- The table contains event/student identifiers, check-in/out timestamps, and client-generated idempotency IDs.
- The kiosk also has a broader roster path: [`getRosterSnapshotAction`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/action/roster.ts:17>) uses the service-role client without an authorization check and returns student identity fields and RFID UIDs.

### Attack and impact

An unauthenticated caller with the publishable key can read attendance for any event, regardless of publication or archive status. Attendance rows were not read during this review; therefore, the exposure is confirmed by policy and schema, while the amount of existing personal data exposed is not asserted.

The public roster snapshot is a separate exposure and is not constrained by changing the attendance table's RLS policy. An attacker could correlate exposed roster identity/card data with attendance if both endpoints remain public.

### Safest remediation and side effects

Replace unconditional SELECT with staff-appropriate and, if required, student-self policies. Make the kiosk use an authorized, event-scoped read path that returns only fields needed by its display. Also protect `getRosterSnapshotAction`, recent-attendance actions, and the Realtime feed; tightening table RLS alone will not constrain service-role actions.

**Required:** Database migration and server-action changes; review Realtime authorization.  
**Regression checks:** Kiosk roster, recent check-ins, counts, live feed, and any authorized student attendance view continue to work; anonymous direct SELECT returns no protected data.

## 3. Anonymous attendance forgery and tampering — RFID kiosk implications

**Assessment: Confirmed.**

### Evidence and affected objects

- The live policy `event_attendance_public_insert` permits INSERT for `public` when the target event is published and not archived. It does not constrain the student or caller.
- The live policy `event_attendance_public_update` has the same event predicate for both `USING` and `WITH CHECK`; it does not constrain changed columns, student, timestamps, or caller.
- `anon` has INSERT and UPDATE grants.
- The repository migration [`20261008034030_event_attendance_offline_idempotency.sql`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/supabase/migrations/20261008034030_event_attendance_offline_idempotency.sql:27>) explicitly creates the public UPDATE policy. The live public INSERT policy predates the checked-in migration.
- [`logDeskCheckinAction`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/action/desk-checkin.ts:338>) has no operator authorization gate. It accepts an event ID, student/card identifier, direction, and optional device timestamp/client ID; it uses the caller's Supabase session for attendance writes. [`resolveAttendeeAction`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/action/desk-lookup.ts:10>) resolves the identity using a service-role lookup.
- Guest access to event gate routes is intentional in [`access-rules.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/lib/supabase/access-rules.ts:43>).

### Attack and impact

An attacker can bypass the UI and write directly to PostgREST with the public key, fabricating check-ins or changing attendance for an active event. They can also call the public kiosk server action: it resolves an arbitrary student identifier via its privileged lookup and then writes under the permissive attendance policy. A Next.js Server Action is not private merely because it is not a traditional REST route; it must authorize each invocation.

The current kiosk design intentionally supports guest sessions and offline scanning. Thus, simply removing public table access without replacing the kiosk trust path will break legitimate attendance:

- The browser queues taps in IndexedDB and retries them in order using the same client ID/timestamp after connectivity returns: [`useScanTerminal.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/hooks/useScanTerminal.ts:31>), [`offline-db.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/lib/offline-db.ts:32>).
- The action checks idempotency keys, inserts check-ins, and closes open visits with a conditional update: [`desk-checkin.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/action/desk-checkin.ts:24>), [`desk-checkin.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/action/desk-checkin.ts:166>).
- Check-out can fall back to closing a visit for another event. This supports a student leaving at a different desk.
- The live database has the direction-specific idempotency unique indexes and one-open-visit-per-student unique index described in the local migration. These indexes and conditional updates protect concurrent/replayed writes; client IDs and timestamps are not caller authentication.

### Safest remediation preserving legitimate kiosk use

**Do not keep anonymous PostgREST writes, and do not put a reusable secret in the kiosk JavaScript.** Establish an authenticated kiosk trust model first, then switch the UI and database together:

1. Authenticate each kiosk/operator using a least-privilege Supabase Auth identity or another server-verifiable per-device credential. A shared client-side API key or kiosk PIN embedded in the bundle is not a secure boundary. If the kiosk is unattended/public, define enrollment, credential rotation/revocation, and recovery before rollout.
2. Move attendance writes to a trusted server operation (existing Server Action or narrowly scoped RPC) that verifies the authenticated kiosk/operator, validates the event is accepting check-ins, resolves the student, and performs the database operation atomically. Service-role use is acceptable only inside this trusted path after authorization and validation.
3. Keep the existing unique idempotency constraints and conditional close-open-visit behavior. Bind replay IDs to the authorized kiosk/session and operation direction. Preserve a server receipt timestamp; treat device time as untrusted and validate or separately retain it only if offline chronology is a product requirement.
4. Protect the roster snapshot and all recent-attendance/count/Realtime paths as well as writes. Return only the minimum fields needed for desk operation.
5. After the new path is deployed and verified, remove public INSERT/UPDATE/SELECT grants and policies. Realtime subscriptions may also stop working for anonymous clients; authorize the feed or replace it with a restricted server-provided channel.

**Required:** Database migration plus kiosk authentication, server-action/RPC, and read-path changes.  
**Likely side effects:** The current guest kiosk will no longer read/write or subscribe to attendance. Kiosk sessions must authenticate before downloading roster data or replaying queued taps. Offline taps can remain queued while offline, but must replay only after the kiosk regains a valid authorized session. If kiosks currently rely on cross-event checkout, explicitly preserve and test that behavior.

### Required attendance acceptance tests

- Anonymous direct REST SELECT/INSERT/UPDATE fails after cutover.
- An untrusted caller cannot invoke the Server Action/RPC to record a tap.
- Authorized kiosk online check-in and check-out succeed.
- Two simultaneous check-ins for the same student leave only one open visit.
- Retrying the same tap after a lost response returns the original success without creating a second row.
- Offline check-in/check-out replay in order after reconnect remains idempotent.
- Cross-event check-out works if retained as a requirement.
- Kiosk roster, counts, recent feed, and authorized Realtime remain functional without exposing the full roster/attendance history publicly.

## 4. Shared temporary password and page-only password-change gate

**Assessment: Confirmed in code; whether production overrides the fallback is unverified.**

### Evidence and affected objects

- [`auth.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/utils/constants/auth.ts:7>) uses the committed literal `P@ssw0rd!` when `DEFAULT_TEMP_PASSWORD` is unset.
- [`register.ts`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/actions/auth/register.ts:22>) creates pre-registered users with that password and `email_confirm: false`, then creates a profile with `change_password: true` and sends a verification email.
- [`resolveUserRedirect`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/lib/supabase/access-rules.ts:98>) enforces the password-change flag by redirecting page navigation. It does not constrain direct Supabase Auth/PostgREST calls.
- The profile update policy and grants from finding #1 also allow a user to clear their own `change_password` flag without changing their password.

### Attack and impact

The shared credential is a vulnerability if the fallback is used and a pre-registered account has been confirmed but still retains the password. An attacker who knows or guesses the account email can attempt the common password, sign in through Supabase Auth directly, and use the resulting session against Supabase APIs without visiting the Next.js page gate. Because signup is initially unconfirmed, this review does not claim that every newly created account is immediately sign-in-able. The production environment's `DEFAULT_TEMP_PASSWORD` value was not inspected.

### Safest remediation and side effects

Remove the committed fallback and fail closed if a secure credential/invitation configuration is missing. Prefer a Supabase invite or one-time recovery flow rather than assigning a reusable shared password. Treat the proxy redirect as UX, not authorization. Prevent users from clearing `change_password` directly and restrict data/API operations until the trusted password-setup flow has completed.

**Required:** Code/auth-flow change and database grant/RLS changes; possibly Supabase Auth configuration.  
**Regression checks:** Invite/verification email, first login, password setup, expired links, and password reset work; users cannot use direct API calls before setup completion; authorized administrators retain account provisioning.

## 5. `event.content` HTML sink and stored XSS

**Assessment: Unsafe sink confirmed; an active stored-XSS path in the current live schema was not confirmed.**

### Evidence and affected objects

- [`EventAboutCard.tsx`](</C:/Users/RONYESSA RAMIREZ/Projects/cit-hub-web/src/features/events/components/EventAboutCard.tsx:5>) renders `event.content` through `dangerouslySetInnerHTML` without sanitization.
- The live `public.events` table has no `content` column; the live schema exposes `description` instead. Current event forms and writes use `description` (`CreateEventDialogBody.tsx` and `create-event.ts`), and React renders that value as escaped text.
- `EventItem.content` is only an optional TypeScript field. The detail query selects the event row; the live table currently cannot supply `content`.

### Attack and impact

No current path was verified to persist attacker-controlled HTML into this sink in the connected live schema. Therefore, the prior audit's assertion that this is a confirmed, currently exploitable stored-XSS vulnerability overstates the evidence. The sink is still unsafe if another environment has the column, if the schema changes, or if `content` is later populated. If that happens, malicious HTML could execute for event viewers; the privilege escalation in finding #1 would increase the risk.

### Safest remediation and side effects

If rich HTML is not an intended event feature, remove the legacy `content` type/sink branch and render text only. If rich content is required in another environment, sanitize it with a strict allow-list before rendering and validate at the trusted write path as defense in depth.

**Required:** Application change; a schema change only if rich content is intentionally introduced.  
**Regression checks:** Existing event descriptions render unchanged; supported formatting (if any) remains limited to the explicit allow-list; script/event-handler/unsafe-URL payloads render inert.

## Verified implementation plan

1. **Prepare a reviewed staging baseline.** The live migration registry includes the `20261008034030_event_attendance_offline_idempotency` migration, but the repository does not contain the full base schema or all live policies. The prior audit's claim that *none* of the live migration entries match the repo is too broad: at least this attendance migration matches. Reconcile the current live schema and policy definitions into a reviewable baseline before authoring corrective migrations.
2. **Close profile privilege escalation.** Restrict `role_id` and `change_password` writes, then adapt the legitimate password-reset path. Verify role assignment and reset flows in staging before production.
3. **Implement authenticated kiosk identity and protected paths.** Include writes, roster snapshot, attendance reads, recent-feed/count actions, and Realtime. Do not ship a reusable kiosk secret in browser code. Keep offline capture local and require authorized replay after reconnection.
4. **Preserve attendance invariants while testing.** Retain unique idempotency indexes, one-open-visit constraint, conditional check-out update, and required cross-event behavior. Exercise concurrency and lost-response replay tests before cutover.
5. **Replace public attendance policies and grants only after the trusted kiosk path works.** Verify anonymous direct PostgREST reads/writes are denied and authorized kiosk functions remain fully operational.
6. **Replace the shared temporary password flow and enforce setup server-side.** Confirm no normal Supabase data/API access is available while password setup is required, and that only a successful trusted reset clears the flag.
7. **Remove or sanitize the dormant HTML sink.** Choose based on whether rich HTML is actually a supported product feature, then test against the live-shaped schema.
8. **Roll out gradually.** Deploy and test in staging, validate policy/advisor output, then apply reviewed migrations and code changes to production with monitoring and a rollback plan. No production SQL or policy changes were made as part of this review.

## Review limitations

- The live database was inspected through metadata/policy queries only; no attendance rows, user records, secrets, or credentials were read.
- Production hosting environment variables (including whether `DEFAULT_TEMP_PASSWORD` is overridden), email delivery, and actual user sign-in behavior were not inspected.
- Findings describe the connected Supabase project and checked-in source as observed on 2026-12-11; other Supabase environments may differ.
