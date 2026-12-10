# Deployment and account-provisioning troubleshooting

This runbook covers the database cutover and Keycloak provisioning incidents investigated on 2026-12-10. Historical observations below are evidence from that investigation, not guarantees about the current deployment.

Start with the [setup and deployment guide](README.md), [Keycloak configuration](Keycloak/README.md), and [environment variable definitions](.env.example). This document contains no credentials, user records, or production connection strings.

## Quick triage

| Symptom | First checks |
| --- | --- |
| SQL Editor reports `42P01: relation "expected_migrations" does not exist` | Follow [the temporary-table incident](#sql-editor-cannot-find-expected_migrations). Do not rerun individual migration statements. |
| Deployment reports missing tables or columns | Verify the application's target database, migration history, and deployed commit before applying anything. See [read-only database checks](#read-only-database-checks). |
| School creation succeeds but teacher/student creation fails | School creation uses the application DB; account creation also requires Keycloak. Check management configuration and the upstream Admin API. |
| App management endpoint returns `503` | This is deliberately generic. Correlate the request with Vercel logs, then distinguish missing configuration, DB failure, token issuance failure, and Admin API failure. |
| Keycloak token endpoint returns `400` or `401` | Check the issuer/realm, actual management client ID, current secret, client authentication, and service-account enablement. Inspect the sanitized OAuth error, not raw credentials or tokens. |
| Token endpoint returns `200`, Admin API returns `401` | Check token expiry/issuer, **both** the `kc-admin-api` scope and Admin API URL audience. Roles alone are insufficient on Keycloak 26.8. |
| Keycloak Admin API returns `403` | Check effective `realm-management` roles and explicit role scope mappings. Do not solve this by granting `realm-admin` or enabling Full Scope Allowed. |
| App management endpoint returns `403` | Check the signed-in application role, school boundary, self-deletion restriction, and same-origin request. This is not necessarily a Keycloak permission failure. |
| Account creation returns `409` or remains pending | Retry the same pending operation after fixing the cause. Check reservation identity, role/school consistency, and the admin-only provisioning marker; do not adopt an unrelated Keycloak user. |
| Keycloak user exists but application login fails | Login also requires the verified Keycloak subject to map to an application user. Check completion of the pending operation and login-client configuration. |
| Environment variables were added but behavior is unchanged | Check Production versus Preview scope and the active deployment. Environment changes require restart/redeployment; a Keycloak scope-only change does not. |
| Admin console redirects to sign-in | Reauthenticate in the browser. Do not share administrator credentials or replace them with application login codes. |

## Database cutover: classes to schools

### Compatibility and data decisions

The investigated cutover was from `main` commit `13e677b` to `dev` commit `b035914`. There were 22 baseline migrations and 11 additional migrations, producing 33 finished history records at the time.

The [committed migrations](prisma/migrations) are the DDL source of truth:

| Additional migration | Purpose |
| --- | --- |
| `20261207150000_add_inventory` | Create the legacy inventory table. |
| `20261209100000_add_schools_and_user_roles` | Rename classes/codes and add user roles. |
| `20261209110000_enforce_single_platform_admin` | Enforce one platform admin. |
| `20261209120000_add_teacher_provisioning` | Persist teacher-creation reservations. |
| `20261209130000_generalize_account_provisioning` | Support reservations for both school account roles. |
| `20261209150000_add_school_name_and_city` | Add school details with legacy placeholders. |
| `20261209160000_assign_admin_school` | Create/use reserved admin school `AD00` and require school membership. |
| `20261210130000_add_creation_timestamps` | Introduce creation timestamps. |
| `20261210150000_random_product_tips` | Remove tip rotation history and ordering. |
| `20261210160000_remove_unused_creation_timestamps` | Remove timestamps not used by the product. |
| `20261210170000_require_creation_timestamps` | Backfill and require the retained creation timestamps. |

Important consequences:

- Each former class becomes a separate school. The migration does not consolidate classes into one school.
- `class_id` becomes `school_code`; the user's old `user_id` becomes `personal_code`. Existing values and Keycloak subject mappings are preserved.
- Existing users become students, not teachers. Provision staff deliberately through the application.
- Existing user IDs, learning records, balances, appearance, and shop ownership are preserved. Unknown `created_at` values on `users`, `"Session"`, and `schools` become `1970-01-01 00:00:00`, not inferred historical dates. New records use the current timestamp.
- School names/cities start with placeholders where no historical details exist; edit them through school management.
- `AD00` is reserved for the single platform admin. A conflicting legacy class must be resolved through a reviewed identity/data migration. Changing login codes also requires coordinated Keycloak username/password changes; SQL renaming alone breaks authentication.
- `product_tip_progress` and tip `display_order` are removed intentionally. Tip content and active flags remain; random selection can repeat tips.
- `inventory_items` is a legacy migration artifact, not the current shop-ownership model. Current ownership remains in `users.owned_shop_items`; its absence from the Prisma model is not a reason to rewrite migration history.
- The new schema is **not compatible with the old application**. This cutover requires maintenance downtime, not a rolling old/new deployment.

### Safe cutover sequence

1. Confirm the application database, deployed commit, and current migration history. Keycloak has a separate database; never run application DDL there.
2. Take and verify restorable backups of both systems. Pause all application instances and other writers/migrators using this database.
3. Use committed migrations through `npm run db:deploy` for normal deployments. A reviewed one-off DDL/DML cutover is an alternative, not an additional migration runner.
4. The incident's local-only `main-to-dev.sql` combined the 11 migrations, backfills, and exact Prisma history/checksum reconciliation in one transaction. It required the exact baseline, canonical four-character hexadecimal codes, and no conflicting `AD00` class. It was designed to run **once**, not to be replayed or used against arbitrary future schemas. It is not a required version-controlled project file.
5. If that one-off script was already applied, verify schema **and** history, then run `npm run db:deploy` to confirm that nothing remains pending. Do not additionally mark migrations applied or reinsert history rows.
6. Configure/verify Keycloak and the deployment's server-only environment. Database migrations do not create the management client or an application admin.
7. Deploy compatible application code, then check existing student login/learning data, admin access, and teacher/student provisioning and school boundaries before restoring traffic.
8. Do not seed merely to finish the schema migration. `npm run db:seed` also updates customer and tip content.
9. Rolling back application code alone is unsafe after the renames/drops. Restore a compatible database backup and reconcile subsequent Keycloak/application writes as a coordinated recovery.

Never use `db:reset`, delete production migration history, edit already-applied migrations, or run `prisma migrate resolve` merely to make a deployment green.

### SQL Editor cannot find `expected_migrations`

**Observed:** Supabase SQL Editor reported `42P01` for the one-off script's temporary `expected_migrations` table.

**What is known:** PostgreSQL temporary tables belong to a database session. `ON COMMIT DROP` also removes them at transaction end. Selecting only a script fragment, running statements separately, or losing the creating session can make later references fail. The exact original SQL Editor execution boundary was **not conclusively reproduced**; it should not be recorded as a proven Supabase defect.

**Resolution used:** the script was changed to a single `DO $cutover$ ... $cutover$;` statement containing all DDL, DML, and history updates, with references explicitly qualified as `pg_temp.expected_migrations`.

- Run the **entire** reviewed block, without selecting inner statements.
- If an earlier manual attempt left an explicit transaction open/aborted, issue `ROLLBACK` first.
- The `pg_temp` qualification makes the intended temporary table explicit; it does not preserve a table across sessions or commits.
- Do not create a permanent `expected_migrations` table to hide the failure.
- Do not rerun the cutover until read-only checks establish whether it already completed.
- When using `psql`, use the intended direct connection and stop on the first error: `psql "$DIRECT_URL" -X -v ON_ERROR_STOP=1 -f <reviewed-cutover.sql>`. Never print the connection value into logs.

**Verification performed:** disposable PostgreSQL 17 tests confirmed equivalence with the committed migration result, preservation of sample learning/user data, rejection of baseline/checksum and reserved-code conflicts, and no pending Prisma migrations. An intentionally injected late error rolled back DDL, DML, and migration history together.

**Production observation:** read-only inspection subsequently found the schema already migrated, all 33 records finished, and all 11 new checksums matching. The SQL was **not rerun** against production. The first inspection found no application admin; migration success alone did not establish operational readiness. Later, an admin-authenticated production request successfully completed provisioning.

### Read-only database checks

Run these in the application database before choosing a repair. Results describe state; they are not permission to change it.

```sql
SELECT
  to_regclass('public.classes') AS legacy_classes,
  to_regclass('public.schools') AS schools,
  to_regclass('public.account_provisionings') AS account_provisionings,
  to_regclass('public.product_tip_progress') AS removed_tip_progress,
  to_regclass('public.inventory_items') AS legacy_inventory;

SELECT migration_name, checksum, finished_at, rolled_back_at
FROM public."_prisma_migrations"
ORDER BY migration_name;

SELECT migration_name, started_at
FROM public."_prisma_migrations"
WHERE finished_at IS NULL AND rolled_back_at IS NULL;

SELECT table_name, column_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'users'
      AND column_name IN ('school_code', 'personal_code', 'role', 'created_at'))
    OR (table_name IN ('schools', 'Session') AND column_name = 'created_at')
    OR (table_name = 'product_tips' AND column_name = 'display_order')
  )
ORDER BY table_name, column_name;
```

After confirming the current `schools` and `users` schema exists, check bootstrap state without returning account credentials:

```sql
SELECT EXISTS (
  SELECT 1 FROM public.schools WHERE school_code = 'AD00'
) AS admin_school_exists;

SELECT count(*) AS platform_admin_count
FROM public.users
WHERE role = 'admin';
```

For the investigated final schema, `legacy_classes`, `removed_tip_progress`, and the `display_order` column are absent; schools/provisioning tables exist; retained creation timestamps and user membership fields are required. The single-admin constraint permits zero admins, so check the count separately. Future migrations can legitimately change table lists and the total migration count.

Compare stored checksums with the exact deployed migration files, not a different checkout. For example, `shasum -a 256 prisma/migrations/<migration-name>/migration.sql` computes a file's SHA-256 without touching the database.

## Keycloak: token succeeds, account creation fails

### Confirmed incident and resolution

The production app returned `503` from `POST /api/admin/schools` when resuming an existing teacher reservation. Vercel logged `School management operation failed`, intentionally without raw exception or user data.

On Keycloak **26.8.2**, the management client:

- Successfully obtained a client-credentials token (`200`).
- Had a valid RS256 signature, the same issuer as the working admin console, current issue/expiry times, and the expected user-management roles.
- Still received `401` from both the user-count and user-search Admin API endpoints.

The working admin-console token contained `kc-admin-api` and the realm Admin API URL as its audience. The management token had neither: its only audience was `realm-management`.

**Root cause:** `kc-admin-api` was missing from the management client's assigned default scopes. Keycloak 26.8 Admin API authentication checks the API audience and scope in addition to the user's roles.

**Fix:** in the realm's admin console, open **Clients -> mozzarella-management -> Client scopes -> Add client scope**, select **kc-admin-api**, then choose **Default**, not Optional. Do not change the realm-wide defaults or the login client.

**Verified outcome:** a newly issued management token contained `kc-admin-api` and the realm Admin API URL audience; the Admin API returned `200`. Retrying the **existing** pending teacher operation then returned `200`. Reloading the school page confirmed one completed teacher, no pending retry, and no error alert.

No new environment variables, secret rotation, broader roles, schema changes, or application redeployment were needed for this scope-only fix. The [management setup function](Keycloak/management-client.ts) now assigns the scope automatically and rejects missing scopes or failed assignments explicitly. Its [regression test](lib/auth/keycloak-management.test.ts) covers successful assignment and both failure cases.

### Management-client checklist

These are separate requirements; one does not replace another:

| Setting | Required state |
| --- | --- |
| Realm | The same realm as `KEYCLOAK_ISSUER`. |
| Client ID | `mozzarella-management`, **not** its internal UUID and not the built-in `realm-management` client. |
| Ownership description | `Mozzarella account provisioning`; setup uses this to avoid overwriting unrelated clients. |
| Client authentication / service accounts | Enabled / enabled. |
| Standard flow / Direct Access Grants / implicit flow | Disabled for this management client. Do not apply these settings to the login client. |
| Full Scope Allowed | Disabled. |
| Service-account role mappings | Explicit `realm-management` roles: `manage-users`, `view-users`, `query-users`. |
| Dedicated client role scope mappings | Explicitly allow those same three roles so they can appear in the token. |
| Assigned client scope | Built-in `kc-admin-api`, assigned as **Default**. |
| User-profile attribute | `mozzarellaProvisioning`, single-valued, admin-only view/edit, no user view/edit, not required. |

The observed effective roles also included inherited `query-groups`; that was not an extra explicit grant or the solution. Do not grant `realm-admin`, disable audience checks, or enable Full Scope Allowed as a workaround.

The provisioning attribute stores the application's reservation UUID. Without it, retries cannot safely distinguish managed identities from unrelated username collisions. Configuring only the client and roles is incomplete.

### Environment variables and hosted URL prefixes

The application needs two separate confidential clients:

- Login: `KEYCLOAK_ISSUER`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`.
- Provisioning/deletion: the same issuer plus `KEYCLOAK_MANAGEMENT_CLIENT_ID=mozzarella-management` and `KEYCLOAK_MANAGEMENT_CLIENT_SECRET`.

The management variables are optional during general startup/build but required when managing accounts. Get the generated secret from **Clients -> mozzarella-management -> Credentials -> Client Secret**. Never reuse the login client's secret, a bootstrap administrator password, or the built-in realm-management client.

The local login client defaults to `nextjs`; the investigated hosted realm's login client was `mozzarella-client`. Preserve the actual configured ID rather than replacing it with the local default.

Set secrets only in ignored local configuration or the intended Vercel environment. Check Production/Preview scope, the active deployment, and whether it was deployed after the variable change. Saving `.env.local` does not configure Vercel. Never expose these settings with `NEXT_PUBLIC_` or reveal secret values in screenshots, logs, commands, or support tickets.

Hosted Keycloak may use a context prefix. For example:

| Endpoint | Example |
| --- | --- |
| Issuer | `https://keycloak.example/auth/realms/mozzarella` |
| Token | `https://keycloak.example/auth/realms/mozzarella/protocol/openid-connect/token` |
| UserInfo | `https://keycloak.example/auth/realms/mozzarella/protocol/openid-connect/userinfo` |
| Admin users | `https://keycloak.example/auth/admin/realms/mozzarella/users` |
| Required Admin API audience | `https://keycloak.example/auth/admin/realms/mozzarella` |

The prefix must survive endpoint construction, and the configured issuer must match discovery and the token issuer exactly.

**Known bootstrap limitation:** [create-admin.ts](Keycloak/create-admin.ts) currently constructs origin-root `/realms/master/...` and `/admin/realms/mozzarella/users` URLs and authenticates a master-realm administrator. It must not be run unchanged against a hosted `/auth` deployment; a hosted realm administrator may also lack master-realm access. Review/adapt that bootstrap separately or configure the management client through the realm console. This limitation was identified, not fixed, during these incidents. The [runtime management helper](lib/auth/keycloak-management.ts) preserves the issuer's context prefix.

### Diagnose the two HTTP hops separately

1. In browser Network tools, identify the management operation and HTTP status. Keep its existing request UUID for retries; do not publish payloads containing login codes.
2. Find the matching request in **Vercel -> project -> Logs**, checking the deployment/environment, route, timestamp, and request identifier. The generic application `503` alone does not identify which upstream step failed.
3. Verify that client-credentials token issuance succeeds using trusted local/admin tools. Do not send tokens or secrets to online JWT decoders.
4. Inspect only necessary, non-secret metadata: issuer, expiry, authorized client, effective roles, scope names, and audiences. Decoding a token is not signature verification, and correct roles do not prove Admin API access.
5. With a fresh token, make an authenticated, read-only request to the realm's `users/count` endpoint. A `200` establishes API read access, not successful user creation or deletion.
6. After repairing configuration, resume the existing pending operation through the application. Confirm the operation's response and reload to verify persistent completion.

Additional findings that prevent misleading diagnoses:

- Introspection returned `active: false` when the management client introspected a token whose audience did not include that client. New Keycloak introspection audience checks can cause this result; it is **not sufficient evidence that the Admin API token is expired or globally unusable**. Test the intended API/audience instead of weakening introspection checks.
- Temporarily enabling refresh tokens for client-credentials grants did not fix the `401`. That diagnostic setting was restored to disabled, and the one diagnostic service-account session was removed. Persistent sessions/refresh grants were not the solution.
- Compare against a working console request only within the trusted authenticated session. Never export console bearer tokens into source files, command history, or incident reports.
- Reopen saved configuration and reload the app to verify state; a successful UI click or token response alone is not proof of completion.

### Pending accounts and safe retries

The [provisioning workflow](lib/schools/provisioning.ts) reserves a code in `account_provisionings`, creates/finds the marked Keycloak identity, then atomically creates the application account and removes the reservation.

- A timeout can occur after Keycloak already created the identity. Retry the same request; do not manually create another user or reset its password.
- If the app user already exists, retrying that completed request returns the same account. If only a reservation exists, use its completion action on the school page.
- Do not delete reservations or change request UUIDs to clear an error: that can abandon a real Keycloak identity and allocate another account.
- If the browser batch remains available, resume it. A page refresh or closed tab can lose unstarted browser-only requests, but server-side pending reservations remain recoverable.
- Login does not automatically create application users from Keycloak identities. A matching, completed subject mapping is required.
- Account removal is destructive and also deletes learning data. Do not use deletion as a provisioning diagnostic. Removal retries tolerate an already-deleted Keycloak identity so application cleanup can finish.

## Merging without deleting `dev`

The incident's merge was a fast-forward of `main` to `b035914`. Both local and remote `dev` were checked afterward and remained at the same commit; unrelated local edits were excluded.

For a future fast-forward release, start from a clean worktree or use an isolated worktree so uncommitted work is not included. Fetch and review the current refs; do not assume the historical hashes still apply. Stop on any failed command or divergence:

```bash
git fetch origin
git switch main
git merge --ff-only origin/main
git merge --ff-only origin/dev
git push origin main
git show-ref --verify refs/heads/dev
git ls-remote --heads origin main dev
```

Only `main` is pushed here. Do not run branch-delete commands; if using a pull request instead, check automatic head-branch deletion settings before merging. Validate the committed release tree and check its deployment separately; a pushed merge is not a production smoke test.

## Evidence and limits

- The SQL cutover received disposable PostgreSQL 17 schema/data/rollback checks, not just syntax inspection. Production was inspected read-only instead of rerunning an already-completed migration.
- The release tree passed formatting, lint, typechecking, all 105 then-current non-DB tests, and a production build before merging.
- The management-scope change passed all five focused authentication/management tests, formatting, lint, typechecking, and production build in an isolated worktree. Lint reported two existing empty-file warnings.
- The production verification completed the existing pending teacher operation. New-account sign-in, student/batch creation, and account deletion were not separately exercised in that investigation.
- Restorable production backups, a full restore rehearsal, and every existing student's login/learning state were not verified during these incidents.
- Dependency installation reported three high and one critical advisory at that lockfile revision. They were not assessed or fixed as part of this investigation; use the current `npm audit` report rather than treating historical counts as current findings.

For future incidents, record the affected commit/environment, sanitized symptom, confirmed cause versus hypotheses, exact configuration changes, retry/rollback plan, and persistent verification. Do not copy user content, login tickets, secrets, or raw exception/token payloads into the report.
