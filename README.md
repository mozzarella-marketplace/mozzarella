# Mozzarella

Mozzarella (מוצרלה) is a learning platform for basic programming. Students begin with a real-world problem from a simulated customer, clarify the need through conversation, express it as a user story, and then build and test a solution with code.

The platform is aimed primarily at high-school students learning introductory programming, including variables, conditions, loops, methods, input/output, problem decomposition, and algorithmic thinking. It is not tied to a specific programming language.

## Stack

- Next.js with the App Router
- TypeScript with strict checking
- Tailwind CSS
- Oxlint and Oxfmt
- Lucide React
- npm

Route-specific components live beside their routes in `_components/`, including
the protected layout, customer workspace, and login. Shared school-management
and avatar components live in `components/school-management/` and
`components/avatar/`; their domain logic remains in `lib/`.

Async pages use route-specific loading skeletons; the town square also has a
role-specific fallback after authentication. On an initial protected request,
the shared layout authenticates before its child loading state can appear.

## Setup

Set the required server-only `ANTHROPIC_API_KEY` in `.env.local` before running the application or building it. Missing, empty, or whitespace-only values fail startup validation. CI uses a fake placeholder only for checks that do not call Anthropic; deployments require a real key. Never commit the key or expose it with a `NEXT_PUBLIC_` prefix.

Copy `.env.example` to `.env.local` and set `DATABASE_URL` (and `DIRECT_URL`, when the provider pools connections) before installing, because `npm install` generates the Prisma Client. `.env.local` is ignored by Git and must never contain values that are committed or shared. Environment variables are validated centrally by `lib/config/env.ts`.

```bash
npm install
npm run db:migrate
npm run db:seed
```

## Database

Mozzarella stores its data in PostgreSQL through Prisma ORM. The schema, migrations, seed, and runtime Prisma Client entry point (`prisma/prisma.ts`) live in `prisma/`. `prisma.config.ts` loads `DIRECT_URL` from `.env.local` for the Prisma CLI, which needs an unpooled connection for migrations. The runtime Prisma Client reads the pooled `DATABASE_URL` directly and does not go through `prisma.config.ts`. The generated client lives in `lib/generated/prisma/` (ignored by Git) and is used through `prisma/prisma.ts`.

- `npm run db:migrate` creates and applies migrations during development.
- `npm run db:deploy` applies committed migrations to a deployed database.
- `npm run db:seed` validates and upserts the Hebrew customer scenarios in `prisma/customers/`, their interest tags, and the curriculum in `prisma/curriculum.ts`. Fixed UUIDs keep reruns from creating duplicates. It marks only the 16 legacy seed examples inactive, preserving their records and conversations; unrelated customers and non-seed interest tags are unchanged. Catalog changes run in one transaction. It also upserts the product-thinking tips from `prisma/product-tips.ts`.
- `npm run db:reset` prompts for confirmation, deletes all application database data, reapplies migrations, and seeds the mock customers. Use only with a development database; `DIRECT_URL` and `DATABASE_URL` must point to the same database. Keycloak is unchanged. Run `npm run keycloak:setup` afterward to restore the example schools and student mappings.

## Product thinking tips

The customer workspace shows one product-thinking tip at the top of the user-story card. Tips teach introductory product-management habits, such as discovery, problem vs. solution, user stories, acceptance criteria, edge cases, MVP and measuring success.

**Content.** The reviewed Hebrew bank lives in `prisma/product-tips.ts`. Each tip has a stable `key`, a short `title`, a one- or two-sentence `body`, and one practical `action` for the current customer. Tip text is database content, separate from the UI strings in `lib/i18n/`. To change the bank:

- Edit a tip's text in `prisma/product-tips.ts` and rerun `npm run db:seed`. Keep the key, which identifies the tip.
- Add a tip by inserting it in the array with a distinct key.
- Retire a tip by setting `is_active = false` in the database. The seed never re-enables a disabled tip, so it stays retired after reruns.
- Never reuse a key for different content.

**Delivery.** The card requests a tip with `POST /api/product-tips/next` after it mounts in the browser:

- Each request randomly selects an active tip in the server's locale. Tips can repeat; if none are active, the card shows an unavailable state.
- Typing, saving and rerenders don't request another tip. The endpoint requires authentication, rejects cross-origin requests and responds with `Cache-Control: no-store`.

**Deployment.** Run `npm run db:deploy` to apply migrations, then `npm run db:seed` to load or update the bank. The random-tip migration deletes existing tip-rotation progress.

## Customer scenarios

The catalog is split by broad curriculum area for maintainability and combined by `prisma/customers.ts`. Each customer has a distinct avatar. Student interests include gaming, beauty, music, dance, fashion, and sports. Curriculum topics and ordered skills are separate from student interest tags. The pilot sequence in `prisma/curriculum.ts` is an approximation of the supplied curriculum through sequential data structures, not a universal teaching order; arrays of objects are deferred with object-oriented programming. Mappings describe skills a reasonable solution may exercise, not mandatory techniques or a guarantee of suitability. Unreviewed customers are identified separately and excluded from cutoff recommendations.

Teachers and platform admins see topic and skill filters in the town square and can select a “learned through” skill; search remains available only in the student view. Selecting several skills matches any of them; the topic and cutoff further narrow the result. A cutoff includes a reviewed customer only when all its mapped skills are at or before that point. This never restricts student access. Students receive neither curriculum classifications nor teacher controls. Rewards are powers of two and broadly reflect challenge, not an exact measure of the skills required. Existing balances and purchases are not recalculated; completed customer cards do not claim a historical reward amount, because it was not stored.

The town-square sort preference is saved in browser local storage. It applies to accounts using the same browser and is not synchronized across devices.

For a database that already has the existing migrations, `prisma/seed.sql` is a single transactional, rerunnable SQL rollout for the new curriculum schema, customer catalog, tags, and product tips. Back up the target database and verify the script against a representative copy first. It removes the obsolete customer difficulty column and updates seeded customers in place, including their briefs and rewards, so existing conversations and unfinished work can see those changes; it does not delete sessions or modify balances. Coordinate the database and application deployment in a maintenance window: the old application still reads the removed column, and the new teacher view needs the new tables. After running the SQL manually, run `npm run db:deploy` to record the idempotent curriculum migration in Prisma's migration history before future deployments. Do not use `db:reset` in production. Regenerate the SQL with `npx tsx prisma/generate-seed-sql.ts` whenever the migration or seed data changes; the catalog test checks that the committed script matches its sources.

Each catalog entry includes the customer profile, a concise business request, and a structured `problemBrief` stored in the `customers.problem_brief` JSONB column. Its inputs, outputs, rules, and concrete examples define the complete scope of one short console program. The conversation API validates and supplies this brief to the simulated customer on every request, so requirements remain consistent as the student discovers them through conversation. Responses are in Hebrew. Town-square cards show the business topic and reward, without naming the programming technique; detailed briefs stay on the server.

All catalog entries also include `problemBrief.background`: a short `currentWorkflow` and `painPoint` in Hebrew. This context explains how the customer handles the task today without adding requirements to the programming task. The seed requires a complete background for every catalog entry, while the runtime still accepts older briefs without one.

Each customer also has a distinct voice, stored in the `customers.personality` and `customers.speaking_style` columns. `personality` describes who the customer is as a person, beyond their role and workplace; `speakingStyle` describes how they talk, including their familiarity with computers. The conversation prompt keeps both consistent for the whole conversation and states that they change only how the customer says things, never the requirements, difficulty, or how much is revealed. Both columns are nullable for older customers, which then use a natural, neutral voice; the seed requires a distinct personality and speaking style for every catalog entry. Write a voice as character traits and speech habits, not biography, and avoid habits such as volunteering examples, which would change how gradually requirements are revealed.

Shared character instructions and code-version context prompts live in `lib/ai/customer-conversation-prompt.ts`. They keep the customer in character, use everyday Hebrew, reveal relevant requirements as the student asks, and prevent invented personal facts, extra features, code, and programming-technique hints. Code pasted into an ordinary chat message is not a version; the customer is instructed not to review it and to suggest the code-version action instead. A customer focuses version feedback on expected behavior without volunteering execution details, but must answer truthfully if asked and never claim to have executed or tested the student's program.

The catalog progresses from fixed output and arithmetic to decisions, repeated data processing, and array problems. These teaching categories are documentation for maintainers, not student-facing scenario text. Example inputs are literal console contents except the explicitly described no-input cases; each example includes its expected output and explanation. All tasks assume valid input within their stated bounds.

After pulling this change, run `npm run db:deploy`, `npx prisma generate`, and `npm run db:seed`, then restart the development server. This preserves existing user data. To edit a seeded scenario, update its entry in `prisma/customers/` while retaining its UUID and rerun the seed.

## Authentication

Authentication uses the app-owned school-code + personal-code form and Keycloak 26.8.0 Direct Access Grants. Each code is exactly four hexadecimal characters; the server normalizes both to uppercase and submits `<SCHOOL_CODE>-<PERSONAL_CODE>` as both username and password to the confidential `nextjs` client, requesting the `openid` scope required by UserInfo (not profile or email scopes). Keycloak authenticates the credentials, and the server calls the OIDC UserInfo endpoint to obtain the verified subject. Login grants access only when that subject maps to an existing `User` row; it does not create users or trust browser-supplied school membership.

Configure `KEYCLOAK_ISSUER`, `KEYCLOAK_CLIENT_ID`, and `KEYCLOAK_CLIENT_SECRET` in ignored `.env.local`. Keep them server-only; never prefix them with `NEXT_PUBLIC_`. The local issuer is `http://localhost:8080/realms/mozzarella`, and the client ID is `nextjs`. Never commit or share client credentials. Rotate any client secret previously exposed during development, and update `.env.local` and the Vercel environment settings.

To use a future Railway-hosted Keycloak, change these environment values to its public HTTPS issuer and client credentials; no application-code changes are required. The Keycloak image imports the realm on first startup and preserves it on later starts. See [Keycloak deployment setup](Keycloak/README.md#future-railway-connection) for service, database, hostname, and proxy configuration.

After successful credential authentication, the server verifies the Keycloak subject through UserInfo, maps it to the existing app `User`, and places Keycloak access and refresh tokens in `HttpOnly` cookies. Browser JavaScript cannot read the tokens; the UI receives only the authenticated role. The login button stays loading and disabled through authentication and destination navigation; failed requests show an error and allow retrying. Keycloak controls token expiry and refresh. Protected server operations validate the access token through UserInfo and use the refresh grant when needed. `POST /api/auth/logout` revokes the Keycloak refresh session and clears both cookies. HTTPS deployments set the cookies' `Secure` flag. Login and logout require a same-origin `Origin` header. The database stores user identity mapping and school membership, not authentication sessions. Learning API operations call `requireAuth()` and accept any valid supported role; teacher and admin management operations enforce their respective roles. `getCurrentUser()` checks the current access token without refreshing it.

The Keycloak realm baseline allows 8 hours of idle time and a maximum session lifetime of 7 days. Existing realms require the settings update described in [Keycloak deployment setup](Keycloak/README.md#realm-configuration-and-import). When a save receives an authentication failure, the page keeps its current draft and asks the user to sign in to the same account in another tab before retrying; refreshing or leaving the page can discard unsaved work.

Apply the committed migrations with `npm run db:deploy` before deploying. Create the first platform-admin account with `npm run admin:create` after configuring the app database and Keycloak client. The command prompts for the admin's personal code twice and for temporary Keycloak master-realm administrator credentials; it does not save these values or change an existing Keycloak account. Review the [hosted-bootstrap limitations](TROUBLESHOOTING.md#environment-variables-and-hosted-url-prefixes) before using it outside the local environment. If it stops after creating the Keycloak identity, rerun it with the same personal code to safely finish the database mapping. The admin belongs to the reserved `AD00` school and signs in with that code. Other unmapped Keycloak subjects are denied. Existing classes are renamed to schools and existing users become students without changing their codes, Keycloak mappings, balances, or sessions. Create each school before its students or teachers: `users.school_code` references the unique `schools.school_code`, and schools with users cannot be deleted. All users belong to a school; `AD00` is reserved for platform admins. The school migration stops if an existing code conflicts with reserved admin code `AD00`; resolve it through a reviewed identity/data migration before applying it. Changing login codes also requires coordinated Keycloak credential changes. Keycloak's realm brute-force protection is enabled.

Students, teachers, and admins can use the learning app with their own accounts. Their conversations, progress, purchases, balance, and appearance are separate from other users; staff activity can use the same AI service as students. Teachers and admins see an additional קרון השליטה navigation tab. It opens `/teacher` for teachers to manage their own school and its accounts, or `/admin` for platform admins to manage schools and accounts. These management pages and operations remain role-restricted. With no requested destination, teachers and admins sign in to their respective control pages.

### School account management

Run `npm run db:deploy`, then `npm run keycloak:setup` locally (or rerun `npm run admin:create` for the configured realm) and restart the app. Both setup commands configure the separate `mozzarella-management` confidential service-account client and save its generated secret only in ignored `.env.local`. The runtime uses `KEYCLOAK_MANAGEMENT_CLIENT_ID` and `KEYCLOAK_MANAGEMENT_CLIENT_SECRET`, never the Keycloak bootstrap administrator's password. For deployment, transfer these two values securely to the server-only application environment.

The admin page generates four-character hexadecimal school codes (excluding `AD00`) and personal codes unique within each school. The reserved admin school is not listed or managed as a regular school, and cannot have student or teacher accounts. No names or email addresses are required. Creation requests use a UUID retained across retries; the server owns code generation and teacher-role assignment. Only platform admins can access the school list or `POST /api/admin/schools`. Teachers use `POST /api/teacher/school`, which shares the management handler but restricts every operation to their authenticated school and rejects school creation and self-deletion. Mutations also require same-origin requests and return non-cacheable responses.

The compact cards at `/admin` show each school's name, city, code, and teacher/student counts. Each opens `/admin/schools/[schoolCode]`, with breadcrumbs back to the control page. Platform admins can edit the school's name and city inline in its header, add teachers/students, and permanently remove accounts after confirmation in an in-app dialog. The dialog stays open during removal and shows failures for retry. User roles and login codes are not editable. Removal deletes the mapped Keycloak identity first, then atomically deletes that user's learning sessions, conversations, code versions, user stories, progress, and account. If database cleanup fails after identity deletion, retry the removal; other accounts are untouched.

The teacher control page reuses the same school-management component, school loader, inline editing, account tabs, creation controls, deletion dialog, copying, and exports. It shows only the teacher's own school, without breadcrumbs. Teachers can manage both teachers and students. Their own ticket is marked **אני**, has no delete action, and is also protected from deletion by the management API.

Accounts are shown newest first in each role tab. Accounts, schools, and learning sessions with unknown creation dates are backfilled with the placeholder `1970-01-01`; ties fall back to personal-code order for accounts.

School rosters export as Excel workbooks (`.xlsx`), with a right-to-left worksheet and one row per completed account containing the school and personal codes as text. The workbook can also be uploaded to Google Drive and opened in Google Sheets. The selected teacher or student tab determines which accounts are included. The print action opens the browser's print dialog, where **Save as PDF** creates paginated, branded cut-out cards; each card includes the app URL and both codes. Pending accounts are excluded. Accounts appear as login tickets in separate teacher/student tabs. Clicking a ticket, or activating it with Enter or Space, copies a Hebrew welcome message containing the app URL and both login codes, with an animated check on success. The separate delete button never copies credentials. Copy icons elsewhere use the same message and feedback. The configured `NEXT_PUBLIC_APP_URL` is used on school-management pages when present; otherwise the current browser origin is used. Treat downloaded rosters, printouts, and copied messages as credentials: distribute and dispose of them securely, and restrict access to any cloud copies.

If a browser still adds its own date, URL, or page numbers, disable headers and footers in its print settings.

The browser-only workbook writer is pinned to `write-excel-file` 4.1.1 to avoid vulnerable Node-only archiver dependencies introduced in later releases. Reassess the pin when updating the package.

Teacher and student creation reserve a code in `account_provisionings` before calling Keycloak. The migration preserves pending teacher reservations. Each managed Keycloak identity carries an admin-only provisioning marker. A lost response or database failure leaves the reservation available for the same request to resume, without resetting passwords or adopting unrelated Keycloak accounts. Successful mapping atomically creates the account and removes the reservation; retrying the completed request returns that same account. School-row locks serialize personal-code allocation and completion across both roles. Pending operations for both roles appear on the school's admin and teacher management screens.

Teachers can request 1–100 accounts of either role at a time; admins can request 1–99. Each account is created separately, with the teacher's school checked against their authenticated identity. The browser keeps remaining request IDs in session storage, and a failed or interrupted batch can be resumed in the same tab without duplicating completed accounts. Existing saved teacher student batches are migrated without changing their request IDs. Staff can discard the remaining batch without deleting accounts already created. If the tab is closed, unstarted requests are lost; any pending server-side reservation can still be completed from the school page. Generated codes are credentials: share each only with its intended recipient through a secure channel.

The header's compact profile dropdown uses the user's Caprese avatar as its identity indicator and shows the school and personal codes, with an action to log out. For platform admins it displays the reserved login code `AD00`. It supports keyboard navigation, Escape, and outside-click dismissal. Logout calls `POST /api/auth/logout` and returns to login on success. While the request is pending, the button is disabled; failed requests stay visible in the dropdown and allow retrying.

Pages under `app/(protected)/` share an authenticated layout; their public URLs do not include the route-group name. Unauthenticated visitors redirect to `/login?returnTo=...`. Login and session-refresh redirects omit the parameter when the validated destination is exactly `/`; home URLs with a query or fragment still preserve it. Middleware forwards the current pathname and query through an overwritten internal request header so the server layout can preserve the destination. The login page stays outside the group. After login, or when already authenticated, users return to the validated `returnTo` destination; the default is `/` for students and the role's control page for staff. Only internal page paths are accepted; external URLs, malformed paths, login, API, and Next.js asset destinations fall back to `/` to prevent open redirects and auth loops.

Page checks use `getPageUser(returnTo)`, which sends browsers with an expired or rejected access token and a remaining refresh cookie through `/api/auth/session?returnTo=...`. That route verifies or refreshes the Keycloak session and writes rotated cookies before returning to the destination. Invalid sessions clear both cookies and redirect to login while preserving `returnTo`; service failures return a non-cacheable `503` rather than redirecting in a loop. These redirects reuse the app's Keycloak tokens. URL fragments are not sent to the server, so automatic capture preserves the pathname and query, not the fragment. This restores navigation, not unsaved form state.

Customer list and detail loaders independently use this page-aware guard before querying data. Navigating through the logo or town-square links with an expired session therefore refreshes the session (or redirects to login), even when Next.js reuses the protected layout.

The shared layout is a navigation guard, not an authorization boundary for data or mutations: layouts can be reused during client navigation. Server Components and their data-access functions must independently enforce their authentication and any role and school checks before fetching protected data; learning loaders use `getPageUser(returnTo)`. Do not call `requireAuth()` during Server Component rendering: it may write cookies. API handlers and server actions support cookie writes; learning mutations use `requireAuth()` and management mutations enforce the appropriate role. State-changing handlers must also enforce same-origin requests. Login and logout remain callable without authentication so users can establish a session or clear invalid cookies.

Authentication network and database failures are logged without tokens or user content and reported as unavailable, not as rejected credentials. Page-rendering failures show a localized retry screen without exposing exception details. If login fails after Keycloak issues tokens, the app attempts to revoke that new session; cleanup failures are logged. The app revokes a previous Keycloak session only after the new token cookies have been set successfully.

Malformed input returns `400`, oversized input `413`, rejected credentials a generic `401`, and unavailable services a generic `503`; all responses are non-cacheable. The password-equals-identifier scheme has limited entropy, so keep Keycloak brute-force protection enabled and provision accounts carefully.

## Local development

For local authentication, follow the [container setup](Keycloak/README.md#local-setup) using OrbStack or another Docker-compatible runtime. Compose runs Keycloak and two separate PostgreSQL containers with persistent storage. Fill the eight values in `Keycloak/.env` using `Keycloak/.env.example`, then set application `DATABASE_URL` and `DIRECT_URL` in `.env.local` to the `APP_POSTGRES_*` credentials on `localhost:5432` (URL-encode the password). Run:

```bash
npm run keycloak:setup
```

The demo flow is the authenticated customer town square: customer cards come from active database records, with search and interest-tag filters. Cards with a saved conversation, user-story draft, or code version are marked as started for the current student; completed customers are available for review and learning in the home office instead of the town square. The default order shows started cards by most recent saved activity, then untouched cards in random order. Selecting a card opens the customer conversation and user-story workspace. Students can interview the simulated customer through Anthropic's Claude API, then format, save, and reload a user-story draft. Set the server-only `ANTHROPIC_API_KEY` in `.env.local` to enable conversations, then restart `npm run dev`; the key is never sent to the browser. One session links each student and customer to their draft, messages, and code versions. Sessions start in progress and become successful when a review is accepted. After success, students can review the conversation but cannot send messages or further code versions. The closed status is reserved for unfinished sessions. Conversation messages are stored in the application database and sent to Anthropic to generate replies; students are warned not to submit personal information. Each student can send up to 100 messages and code submissions combined per UTC day by default (`MAX_DAILY_MESSAGES`). Each model request is limited to 32,768 characters of combined prompt, conversation history, and submitted file/message text by default (`MAX_MODEL_INPUT_CHARACTERS`); this character limit is a rough cost guard, not an exact token limit. Model responses are capped at 1,024 tokens by default (`MAX_MODEL_OUTPUT_TOKENS`). All three limits are server-only environment variables. The draft is one evolving document per student/customer, not multiple attempts or a version history.

The home office (`/home-office`) brings each account's started and completed customers together, with a summary of both counts. In-progress work is ordered by most recent activity, and completed work by most recent completion. These customers link to the existing workspace, whose breadcrumb and active navigation tab reflect whether it was opened from the office or town square. The empty office welcomes students with their avatar and a link to the town square.

Completion order uses the final submitted version's timestamp; if a legacy completed session has no version, it falls back to the session creation timestamp.

User-story edits save automatically after a short pause, including when a draft is cleared. The workspace shows pending, saving, saved, and error states; a failed save can be retried. Leaving the page triggers a pending save, and the browser warns before closing or reloading while changes remain unsaved. Concurrent edits in different tabs are not merged.

Apply migrations with `npm run db:deploy` after updating the code, then restart the development server to load the regenerated Prisma Client. The session migration preserves unmatched legacy records unchanged and keeps them hidden from students; their foreign keys are marked `NOT VALID` until the records are reconciled. New writes must reference a valid session. The migration refuses multiple drafts mapping to the same student and customer. The user-coins migration initializes each existing balance from the current rewards of their successful sessions.

Students can buy pizza (512 basil leaves), earrings (128), a mustache (64), and dark mode (1,024) once in חנות המפעל, then equip them freely. Accessories have a second category row for eyewear, ear accessories, and facial hair; only the selected group is shown. Unowned items show their price and require purchase confirmation; purchases apply immediately, and insufficient balances are reported in a dialog. Existing students keep any previously available paid items they had equipped when the ownership migration runs. Dark mode is saved to their account and restored across devices; the default is light mode.

Sending a conversation message immediately adds it to the chat and clears the input. If the customer has not replied after 500 ms, a three-dot typing indicator appears until the reply arrives. Failed requests remove the unsaved message, restore the input for retry, and show an error.

Students can also send code as a version using the action beside the chat send button. A version can contain up to 20 named, non-empty files, pasted or uploaded as UTF-8 text, with up to 32,768 code characters in total. Files are edited and reviewed in separate tabs. Each version is stored unchanged for that student and customer, appears as a separate capsule in the conversation, and can be reopened. Before the session succeeds, a saved version can also be copied into a new revision without changing the original. Existing single-file versions appear as a file named `code`. Code is not executed. The viewer highlights recognizable Java or C# where possible and otherwise shows plain text; no language is requested or stored for versions. Each version is sent to Anthropic for an immediate review against the customer's requirements; code and filenames are sent to the provider, so students should not include personal or sensitive information. The AI assesses code without running it and can make mistakes. An accepted version marks the session successful and credits the customer's current reward to the student's stored coin balance once; later reward changes do not alter past earnings. The conversation remains open, but further versions cannot be sent. Code versions (including older versions) and chat messages count toward the 100-message daily limit. If a review fails, the version is not saved and the student can retry. If a version was saved but its response was lost, retrying it prompts the student to refresh to see the saved version and review.

Code reviews request a structured JSON verdict from Anthropic and validate it before saving. A provider failure, refusal, truncated response, or invalid verdict is treated as an error; it never completes the session or awards a reward.

The conversation and user-story workspace sit side by side on desktop screens (1,024 px and wider) and stack on smaller screens. A compact breadcrumb above the customer card links back to the town square and identifies the current customer, including on completed customer pages.

On the first town-square visit for an account, an introduction floats over the darkened home: a customer conversation, a lightbulb moment, and a working solution. The original cheese-and-braces logo stretches and settles into the header before the story starts. The sequence lasts about 15 seconds, then holds on a centered action button with a gentle idle float. Selecting it animates the objects away and removes the scrim to reveal the home. A GSAP timeline coordinates the overlapping scenes, spring-like settling, and word reveals; the animation module is loaded only when the introduction is shown. Visitors can skip or pause it, and playback (including the idle motion) pauses while the tab is hidden. Reduced-motion preferences show a static summary with manual continuation. Continuing or dismissing saves the seen state to the account, and the profile menu offers replay. If saving fails, the visitor can retry or continue without saving. Existing accounts see the introduction once after this change because the old browser marker was not tied to an account.

Holding the header or login logo with the left mouse button for three seconds plays a miniature cheese pull and spring-back, using the intro's original artwork. Releasing early, leaving the logo, or switching tabs cancels the hold. A completed hold does not navigate; ordinary header clicks still return to the town square, while the login logo never navigates or submits the form and keeps the default cursor. Keyboard users can hold Space on the focused logo; Enter retains normal header navigation. The easter egg is disabled for reduced motion.

This local-only command starts Compose, waits for the imported realm and application database, applies application migrations to the configured database, seeds town-square customers, creates two example schools, five students, and one teacher, and writes the local issuer/client secret into ignored `.env.local` without printing secrets. It preserves existing passwords and unrelated accounts and refuses conflicting mappings, roles, and pending reservations. Restart the app afterward. Examples are for development only: school `B001` has students `1001`, `1002`, `1003` and teacher `1004`; school `B002` has students `2001`, `2002`. New example accounts use `<SCHOOL_CODE>-<PERSONAL_CODE>` as username and password. Reruns reuse the marked example accounts; they do not reset passwords. Do not point the application database configuration at a production database when running this command.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser.

## Quality scripts

- `npm run build` builds the production application.
- `npm run start` starts the production server.
- `npm run lint` runs Oxlint.
- `npm run format` formats the repository with Oxfmt.
- `npm run format:check` checks formatting without changing files.
- `npm run typecheck` runs the strict TypeScript check.
- `npm test` checks bounded JSON request parsing, login input regression cases, and product-tip delivery.
- `npm run test:db` checks product-tip delivery against a real database: per-student cycling, concurrent deliveries, disabled tips, and zero- or one-tip banks. It is not part of CI. Run it only against a disposable development database, with `DATABASE_URL` and the other required variables set in the shell; it creates and removes its own test data.
- `postinstall` runs `prisma generate` so the Prisma Client matches the schema.

## Continuous integration

GitHub Actions runs dependency installation, formatting, Oxlint, TypeScript, and the production build for pull requests and pushes to `main` or `dev`.

## Vercel

Connect the GitHub repository to Vercel without adding a `vercel.json` file. Use `main` as the Production Branch; pushes to `dev` and other branches receive Vercel Preview Deployments automatically. Set `DATABASE_URL` and `DIRECT_URL` in every Vercel environment, and run `npm run db:deploy` against a database before deploying code that depends on new migrations. Set `NEXT_PUBLIC_APP_URL` in Vercel's Production environment to the production URL when one is available. Leave it unset for Preview deployments unless each preview needs its own canonical metadata URL.

Web Analytics is enabled in the Vercel project. Deploy and visit the site to collect page views. Content blockers can prevent visits from being recorded.

## Troubleshooting

See the [deployment and account-provisioning runbook](TROUBLESHOOTING.md) for the classes-to-schools cutover, SQL Editor temporary-table errors, read-only migration checks, Keycloak Admin API scope/role configuration, Vercel environment diagnostics, safe pending-account retries, and merging while preserving `dev`. It records the confirmed 2026-12-10 incidents, their fixes, and what was not verified.

## Architecture

The App Router owns routes under `app/` and API handlers under `app/api/`. Shared constants live in `consts/`, shared types in `types/`, environment configuration in `lib/config/`, database access and Prisma schema in `prisma/`, translations in `lib/i18n/`, and application/server logging in `lib/logging/`. Frontend conventions and engineering rules are documented in `STYLE.md` and `AGENTS.md`.

## Student identity and pixel-art avatars

**Caprese pixel art is the selected and only avatar direction:** mozzarella, pizza, basil, and tomato. Other concept families and non-pixel treatments have been removed.

`components/avatar/pixel-avatar.tsx` renders a transparent, front-facing SVG on a fixed **32 × 40** logical pixel grid. Supply an `AvatarConfiguration` from `types/avatar.ts`:

```tsx
import { PixelAvatar } from "@/components/avatar/pixel-avatar";
import { defaultAvatarConfiguration } from "@/lib/avatar/defaults";

<PixelAvatar
  configuration={{
    ...defaultAvatarConfiguration,
    body: "pizza",
    eyes: "happy",
    mouth: "grin",
    accessories: ["glasses", "headphones"],
  }}
  size={128}
  label="Student avatar"
/>;
```

Use a localized `label` for meaningful avatars; omit it for decorative images. `size` is the width in CSS pixels; height preserves the 4:5 aspect ratio. Use positive widths divisible by 32 for uniform whole-pixel scaling. Other widths remain crisp but have uneven physical pixel widths; do not apply rotation, filters, or fractional transforms. SVG rectangles use integer coordinates, `crispEdges`, and `image-rendering: pixelated`, without raster assets or a background.

**Boundaries and composition.** Validate external configuration with `avatarConfigurationSchema.parse(input)` from `lib/avatar/configuration.ts`; invalid values, missing fields, extra fields, and repeated/unknown accessories are rejected rather than replaced with defaults. Internal callers pass the typed configuration directly. `lib/avatar/compose.ts` resolves component definitions and palette slots, then composes layers in this back-to-front order:

1. Back accessory bands
2. Ingredient silhouette, shading, arms, and feet
3. Eyes
4. Mouth
5. Ingredient details (mozzarella knot, basil garnish, tomato stem)
6. Foreground accessories

All four silhouettes share eye anchors at x=11 and x=19, y=18; mouths occupy y=22–24. Art uses a dark outline, stepped silhouettes, restrained shading, and large readable facial features. The ingredient palette is fixed so each food remains recognizable. Configurable parts are the base character, eyes, mouth/expression, and accessories. Each body also defines ear anchors just outside its silhouette: the earrings accessory adds ear tabs and attached hoops there, rather than drawing jewelry on the cheeks. Accessory order is canonical catalog order, independent of selection-array order; later artwork wins where pixels overlap. Identical configurations produce identical markup without randomness or generated IDs.

**Adding components.**

1. Add an entry to the appropriate catalog in `consts/avatar.ts`. A pixel is `[x, y, width, height, colorSlot]`; dimensions must be positive integers and remain inside the grid. Use semantic ingredient palette slots from `types/avatar.ts`, not UI theme colors. Each body supplies its layers and ear anchors. Accessories receive the selected body and may supply both back and foreground layers.
2. Keep the shared anchors and layer contract. Put each piece in the appropriate layer rather than compensating with per-avatar offsets. Keep the pizza outline balanced and closed, with highlights away from the eyes; the regression test checks the final pixel boundary, not just rectangle bounds.
3. Options and configuration unions derive from the catalog automatically: adding a base, expression, or accessory does not require renderer or schema changes.
4. Run the avatar tests, which exercise every catalog option against every base. When integrating the renderer into a product screen, add any user-facing labels to that screen's translation resources.

Focused checks: `node --conditions=react-server --import tsx --test lib/avatar/*.test.ts` and `node --import tsx --test lib/avatar/*.render-test.ts`. Both also run through `npm test`; SVG serialization uses normal React rather than the server-only condition. Tests cover strict validation, all options on all bodies, grid bounds, distinct geometry, independent layers, deterministic accessory ordering, sizing, transparency, and accessibility.

**Student identity (Phase 2).** `users.avatar_configuration` stores the configuration as JSONB, not generated SVG. Provisioning a `User` without specifying it assigns the same deterministic mozzarella default as `lib/avatar/defaults.ts`, immediately and without adding an onboarding step. The non-null database default covers all provisioning paths, including local Keycloak setup. The migration backfills existing students without changing their identifiers, balances, or sessions.

Authenticated user reads load and validate the saved configuration through `getStudentAvatarConfiguration` in `lib/avatar/student-configuration.ts`. Missing legacy values use the default; malformed values log a fixed, sanitized error and render the default instead of breaking login or displaying a missing avatar. Reads never overwrite stored configurations, including future customized ones.

Use `components/avatar/student-avatar.tsx` wherever a student's identity is displayed. It wraps the Phase 1 renderer, accepts a typed `configuration`, and falls back when it is omitted or null. It defaults to 32 × 40 pixels; `size`, `label`, and `className` follow `PixelAvatar`. The protected layout passes the current configuration to the existing profile dropdown: an avatar-only trigger replaces the generic person icon, and a 96 × 120 preview appears above the school and personal codes. The town-square loader supplies the same saved configuration for a prominent avatar beside the compact heading, search, and filters, including the empty-catalog state. Search sits beside the heading when space permits and wraps below it on narrow screens, where interest filters scroll horizontally rather than wrapping. The SVGs are decorative alongside their labeled student/page context. Customer avatars are unchanged.

The town-square loading skeleton shares the hero's avatar slot and responsive card grid. Its 4:5 avatar placeholder reserves the same space as the saved character before customer data arrives.

Before deploying the application, run `npm run db:deploy` and `npx prisma generate`, then restart the app. No manual account backfill is required. Future customization can validate with `avatarConfigurationSchema` and replace the JSON field without changing authentication or rendering; this phase adds no customization UI or update endpoint.

The focused persistence regression runs both avatar migrations and Prisma writes/reads against a connection-local temporary legacy table, automatically dropped afterward, so it does not change application records:

```bash
node --env-file=.env.local --conditions=react-server --import tsx --test lib/avatar/student-configuration.db-test.ts
```

Default assignment, legacy/corrupt fallbacks, and saved-configuration rendering are also covered by `npm test`. No store, coins, inventory, or purchasing functionality is added.

Development galleries, example configurations, and downloadable style sheets are not included. The reusable renderer, catalog, configuration validation, default configuration, and tests are retained.
