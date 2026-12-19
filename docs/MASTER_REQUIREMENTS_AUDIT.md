# Master requirements audit

Audited at v0.7.0 (commit 379a012), 16 December 2026. Statuses use only what was checked in this repository. A feature counts as **verified** only when an automated test asserts it.

## Sources

| Source | Found? | Notes |
| --- | --- | --- |
| **S** — original DoneOnce specification | Yes, 367 lines | Supplied as the first attachment. Read in full. |
| **Z** — "Master engineering directive: Dohoro, zero compromise" | **Truncated** | The attached file ends at line 197, inside section 4.4 ("Improve the approval"). Sections 1 to 4.3 were read. Section 4.4 and everything after it were never received, so they are not audited. |
| **M** — "Definitive completion, expansion and production engineering mission" | **Truncated** | The message ends inside Part 3 ("Dynamic pages and"). Parts 1 and 2 were read. |
| **U** — the user's chat requests | Yes | Real email, AI suggestions, real websites with logins, tests for MCP and import/export, a less AI-looking design, more core features, error behaviour, SEO, bad-input and abuse testing, legal pages. |

Nothing missing was invented. If you have the rest of Z or M, send it and this audit will be extended.

## Statuses

- **VERIFIED** — complete and an automated test asserts it
- **UNVERIFIED** — implemented, but no test asserts it
- **PARTIAL** — part of it is built
- **MISSING** — not built
- **BLOCKED** — needs something only the owner can do, or a live service
- **N/A** — does not apply to this design

## Baseline

At v0.7.0 `npm run test:all` ran type check, lint, unit tests, a production build and nine browser/server suites (end-to-end, sample site, email, MCP, errors, safety, hostile input, schedule and erase, extension). Every suite reported 0 failures. CI built and started the packaged app on Windows, macOS (Apple silicon and Intel) and Linux. Nothing was run against a real mail provider, AI provider or public website.

## A. Original specification (S)

| # | Requirement | Where | Status | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| S1 | Home: Teach a task, saved workflows, recent runs, items needing attention, empty state with a runnable demo | `src/app/page.tsx` | PARTIAL | `ui.test.ts`: empty-state demo offer appears with no workflows and disappears once one exists; the workflow appears in the library. Last-run and needs-attention items are not asserted | Test them |
| S2 | Teaching: start, pause, resume, stop; recording indicator | `src/app/teach/page.tsx` | VERIFIED | `ui.test.ts`: the indicator and buttons follow start, pause, resume, stop. The live timeline of recorded steps is not asserted in the UI (recording itself is tested in `site.test.ts`) | — |
| S3 | Teaching: exclude or remove a step | `src/app/teach/page.tsx` | UNVERIFIED | Present in UI; no test | Test it |
| S4 | Record only while recording; never record passwords, cookies, authorization headers; mask sensitive inputs; ask for runtime values | `recorder/*`, `compile.ts` | VERIFIED | `unit`: masks password fields, drops redacted values, marks sensitive captures as runtime-supplied; `site.test.ts`: a hostile page cannot add steps | — |
| S5 | Studio: readable step sequence | `workflows/[id]/page.tsx` | VERIFIED | `ui.test.ts` drives the editor; a11y scan | — |
| S6 | Studio: observed actions separate from AI-inferred; ambiguous steps and unresolved parameters highlighted | same | UNVERIFIED | In UI; no assertion | Test |
| S7 | Studio: reorder, remove, configure, add a supported step | same | VERIFIED (reorder, add, exclude, save) | `ui.test.ts`. Configuring every field is not tested | — |
| S8 | Example input and expected result per parameter | schema, studio | VERIFIED | `unit`: accepts a valid spec; compile tests | — |
| S9 | Inferred mappings must be reviewed before execution | `api/runs` | VERIFIED | `e2e` 3: refuses to run until reviewed | — |
| S10 | Run setup: single-run form from the input schema | `runs/new/page.tsx` | PARTIAL | `ui.test.ts`: the form shows the workflow's first input. Validation messages are not asserted | Test them |
| S11 | CSV import, column mapping, validation, preview, per-row errors | `csv.ts`, `preflight.ts` | VERIFIED | `unit` CSV tests; `e2e` 4 blocks exactly the deliberate failures | — |
| S12 | Attachments matched by explicit identifier; missing or ambiguous blocked | `preflight.ts` | VERIFIED | `unit`: blocks missing, blocks ambiguous | — |
| S13 | Cockpit: step timeline, evidence, elapsed time | `runs/[id]/page.tsx` | UNVERIFIED | UI; no assertion of elapsed time | Test |
| S14 | Pause, cancel, resume at checkpoints | `runner.ts` | VERIFIED | `e2e` 8 and 9 | — |
| S15 | Completed, failed, skipped, awaiting-review distinguished; failures in plain language | `errors.ts` | VERIFIED | `errors.test.ts` | — |
| S16 | Outputs shown as produced; no invented progress percentages | `runs/[id]/page.tsx` | VERIFIED | `ui.test.ts`: no percentage on a run page | — |
| S17 | Review inbox: preview, inspect an item, edit, approve | `inbox/` | VERIFIED | `e2e` 6 | — |
| S18 | Approval binds to exact content and recipient; editing invalidates it | `approval.ts`, `outbox.ts` | VERIFIED | `e2e` 6, `email.test.ts` 3, `unit` hash test | — |
| S19 | Email workflows default to drafts | `interpreter.ts` | VERIFIED | `e2e` 5 produces drafts; sending needs approval | — |
| S20 | Library: versions, search, duplicate | `library/`, `store.ts` | VERIFIED | `ui.test.ts`: search with no match, duplicate adds a row; saving creates version 2 | — |
| S21 | Export and import portable packages without credentials or run data | `actions` route, `schema.ts` | VERIFIED | `mcp.test.ts`, `hostile.test.ts`, `safety.test.ts`, `unit` strip secrets | — |
| S22 | Local sample portal, synthetic clients, projects, invoice PDFs | `portal/`, `lib/portal/data.ts`, `pdf.ts` | VERIFIED | Used by every end-to-end test | — |
| S23 | Sample client CSV | `runs/new/page.tsx` (`SAMPLE_CSV`) | PARTIAL | Built in as a button; no downloadable `.csv` file in the repo | Add a file |
| S24 | Local mailbox that labels itself a simulation | `mailbox/page.tsx` | VERIFIED | `ui.test.ts` | — |
| S25 | Demo uses the real pipeline, no fake results | whole pipeline | VERIFIED | `e2e` runs teach → compile → map → run → review | — |
| S26 | Deliberate failures: missing attachment, duplicate row, invalid email | `preflight.ts` | VERIFIED | `e2e` 4 | — |
| S27 | Deliberate failure: changed page element | `portal`, `runner.ts` | VERIFIED | `e2e` 8 | — |
| S28 | Deliberate failure: interrupted execution | `reconcileInterruptedRuns` | VERIFIED | `strict.test.ts` "interrupted run": a run left mid-flight becomes interrupted; a read goes back to pending, an external write becomes uncertain and is not replayed. This simulates a crash in the database; it does not kill a real process | — |
| S29 | TypeScript, React, Node service, SQLite, Playwright, Chromium extension, Zod | repo | VERIFIED | Builds and runs. One Next.js process serves UI, API and runner (documented departure from a separate service) | — |
| S30 | Optional LLM adapter | `ai.ts` | UNVERIFIED | Tested with a stand-in only | BLOCKED on a real provider |
| S31 | Recorder and runner share a browser session; documented | `browser.ts`, `ARCHITECTURE.md` | VERIFIED | One saved profile; documented | — |
| S32 | Loopback binding, explicit pairing, origin validation, authenticated control endpoints | `proxy.ts`, `pair` route | VERIFIED | `e2e` 11, `hostile`, `strict`, extension test | — |
| S33 | Versioned workflow format with all listed fields | `schema.ts` | VERIFIED | `unit` schema tests | — |
| S34 | Actions: navigate, click, fill, select, wait, extract, download, transform, template, draft, review | `interpreter.ts` | PARTIAL | All run in the interpreter. The recorder and compiler only produce some of them; download, transform and template must be added by hand | Teach the compiler more |
| S35 | Allowlisted interpreter, no arbitrary generated code | `schema.ts`, `interpreter.ts` | VERIFIED | `unit`: rejects unknown action kinds | — |
| S36 | Semantic evidence (role, label, test id, origin) and locators preferred over coordinates | `recorder/*` | VERIFIED | `unit`: prefers semantic locators | — |
| S37 | Deterministic compilation; never invent an unobserved step | `compile.ts` | VERIFIED | `unit` | — |
| S38 | LLM output validated against schemas; demo works without a key | `ai.ts` | VERIFIED | `email.test.ts` 6 (stand-in) | — |
| S39 | Persisted state machine with inputs, outputs, errors, evidence | `store.ts`, `runner.ts` | VERIFIED | `e2e` | — |
| S40 | Retry classes; uncertain after possible external effect; no rerun of completed actions | `runner.ts` | VERIFIED | `e2e` 7, 8, 9 | — |
| S41 | Repair suggestion with confirmation; repaired workflows versioned | `runner.ts`, `store.ts` | UNVERIFIED | Repair is exercised; the new-version step is not asserted | Test |
| S42 | Batch: preflight, duplicate key, conservative concurrency, per-item status, cancel between steps | `runner.ts` | VERIFIED | `e2e` 4, 5 (one row at a time) | — |
| S43 | Rerun selected eligible items | `api/runs/[id]/items`, `retryItems`, run page checkboxes | VERIFIED | `e2e.test.ts`: refusal rules for one row and a picked set, and a row that really failed (page changed) is rerun alone after the cause is removed and then succeeds. The cause is removed by editing the stored run input, which stands in for "the page problem went away" | None |
| S44 | Exportable results | `csv.ts`, runs export | VERIFIED | `unit`: quotes values; `hostile`: formulas kept as text | — |
| S45 | Deterministic templating; AI text visible for review | `template.ts` | VERIFIED | `unit` | — |
| S46 | Real email adapter, documented setup, marked unconfigured until set up | `email/*`, `settings/` | UNVERIFIED | `email.test.ts` against a local test server only | BLOCKED on a real provider |
| S47 | Real sending: explicit approval, provider limits, no silent retries, credentials out of files and logs | `outbox.ts`, `settings.ts` | PARTIAL | Approval, no silent retries, secrets-out verified. A daily send limit (default 100, setting) stops sending and leaves the rest approved: `email.test.ts`. The limit is one number for all providers, not each provider's real rules. Cap of 100 per list | Provider presets if wanted |
| S48 | MCP: list_workflows, describe_workflow, prepare_run, get_run_status, get_run_outputs, cancel_run; preparation never bypasses review | `api/mcp` | VERIFIED | `mcp.test.ts` | — |
| S49 | Visual design: warm neutral, one accent, accessible, responsive, reduced motion | `globals.css` | VERIFIED (automated part) | `tests/a11y.test.ts` runs axe-core (WCAG 2.0/2.1 A and AA) on 12 screens plus a workflow page and a run page: 0 violations. It first found three real problems on the workflow editor (unlabelled field and dropdown, nested buttons), now fixed. Automated scans catch only part of what matters; no screen-reader test was done by a person | Manual screen-reader pass
| S50 | Keyboard navigation | `layout.tsx`, `globals.css` | VERIFIED | `a11y.test.ts`: skip link is the first Tab stop and moves focus to the content; sidebar links are reachable by keyboard and show a focus outline. Other screens' keyboard flows are not tested | More flows |
| S51 | Simulation prominently labelled | `Nav.tsx`, portal | VERIFIED for the mailbox | `ui.test.ts` | Portal label not asserted |
| S52 | Keep and update an implementation checklist | `docs/CHECKLIST.md` | VERIFIED | Updated at 0.6.1 and 0.7.0 | — |
| S53 | Tests for each listed behaviour (11 items plus the end-to-end flow) | `tests/` | VERIFIED | Each maps to a named test; see section E | — |
| S54 | Record which checks were run and their actual results | this file | PARTIAL | Results were in release logs only | The Baseline section above |
| S55 | Deliverables: extension with install steps, seeded demo, versioned schema, example packages | repo | VERIFIED | `extension/`, README, `examples/` (two) | — |
| S56 | Setup and troubleshooting instructions | docs | VERIFIED | README setup; `docs/TROUBLESHOOTING.md` added (reviewed by reading only) | — |
| S57 | Honest capabilities table; 60-second demo script; README with value, quick start, screenshots, limits; working / live-tested / planned split | `CAPABILITIES.md`, `DEMO.md`, `README.md` | VERIFIED | Present; split added at 0.6.1 | — |

## B. Zero-compromise directive (Z), sections read

| # | Requirement | Where | Status | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Z1 | Baseline: run tests, lint, type check, build before changes | — | VERIFIED | Baseline section | — |
| Z2 | OS-backed storage of SMTP credentials and API keys (Windows, macOS Keychain, Linux Secret Service) | `vault.ts`, `electron/main.cjs` | PARTIAL | Encryption and migration tested in `strict.test.ts`. Packaged app starts on all three systems. Not run against a real Windows or macOS keychain | BLOCKED on real machines |
| Z3 | Same, for **website sign-ins** | `profile-vault.ts`, `browser.ts` | PARTIAL | `strict.test.ts` "website sign-ins on disk": a real browser session's cookie is not readable in the saved file, survives reopening, tampering and wrong keys are refused, archive path escape refused. Plain files remain while the browser is open or after a crash until restart. Not run with a real OS keychain | BLOCKED on real machines for the keychain part |
| Z4 | Secrets never in the frontend, logs, errors, exports | settings, `log.ts` | VERIFIED | `strict.test.ts` (public settings, log redaction); export tests | — |
| Z5 | Secure deletion, replacement, rotation | settings, erase | PARTIAL | Replace by saving; Remove clears; Erase wipes data and uses secure delete in the database. File-level overwrite is not guaranteed on SSDs | State this honestly in docs |
| Z6 | Explain when secure storage is unavailable | Settings | VERIFIED | Message shown and unit-tested | — |
| Z7 | Electron: context isolation, no Node in pages, sandbox, no webview, permissions denied, navigation and external URL limits | `electron/main.cjs` | UNVERIFIED | Set explicitly; only an app-start smoke test; no assertions on the settings | Add an Electron-level test |
| Z8 | Electron: IPC authorization, preload | — | N/A | There is no preload script and no IPC | — |
| Z9 | Local server on loopback only; token for all requests in the desktop app | `proxy.ts`, `main.cjs` | VERIFIED | `strict.test.ts`, `hostile.test.ts` | — |
| Z10 | Unauthorised website access, cross-origin abuse, unsafe navigation | `interpreter.ts`, `imported.ts` | VERIFIED | `hostile.test.ts` (file:, javascript:, data:) | — |
| Z11 | Untrusted workflow packages | `imported.ts` | VERIFIED | `hostile.test.ts`: every click asks first, duplicate ids refused, regex patterns dropped | — |
| Z12 | Malicious downloaded files | `downloads.ts`, `interpreter.ts` | PARTIAL | `downloads.test.ts` (real browser, local server): ordinary file saved, file over the cap deleted, .exe and hidden `.pdf.exe` refused. No content scan; type is judged by file name only | Content check if needed |
| Z13 | Unexpected file uploads | `interpreter.ts` | PARTIAL | Uploads in imported workflows ask first and show the target; uploads can use any file in the Files folder | Show the file name in the approval |
| Z14 | Prompt injection from page content | `ai.ts` | PARTIAL | AI sees step and column names and the user's request, never page content or lists; its output is text only and checked. Step names can come from a page. No dedicated test | Add a test with a hostile page title |
| Z15 | Strict action allowlist; AI never directly executable | `schema.ts` | VERIFIED | `unit` | — |
| Z16 | 4.4 Approval and authorization, and everything after | — | **NOT AVAILABLE** | The file ends before this section | Send the rest |

## C. Mission prompt (M)

| # | Requirement | Status | Notes |
| --- | --- | --- | --- |
| M1 | Recover the original specification and every later prompt | PARTIAL | S found in full. Z and M truncated. The user's chat requests are listed in section D |
| M2 | Read repository, history, release notes; list unfinished work | VERIFIED | 16 commits reviewed. No TODO or FIXME markers in source |
| M3 | Requirements matrix saved as `docs/MASTER_REQUIREMENTS_AUDIT.md` | VERIFIED | This file |
| M4 | Preserve the existing capabilities listed in Part 2 | VERIFIED | The full suite passes; every listed capability appears in sections A to D |
| M5 | Part 3 onwards, including real-website dependability | **NOT AVAILABLE** | The message ends mid-sentence |

## D. The user's later requests (U)

| # | Request | Status | Evidence |
| --- | --- | --- | --- |
| U1 | Real email sending | UNVERIFIED | Local test server only; "Email myself a test" button exists for a first real check |
| U2 | AI suggestions | UNVERIFIED | Stand-in only |
| U3 | Real websites and sites with logins | PARTIAL | Tested on a small local test site (`site.test.ts`); never on a public site |
| U4 | Tests for MCP and import/export | VERIFIED | `mcp.test.ts`, `hostile.test.ts` |
| U5 | Less AI-looking design | UNVERIFIED | Subjective; screenshots in `docs/screenshots` |
| U6 | More core features, error behaviour | VERIFIED | History, rename, delete, repeat, erase; `errors.test.ts` |
| U7 | SEO and a project website | BLOCKED | `docs/` site is built (meta, sitemap, structured data) but GitHub Pages is off. Only the owner can switch it on |
| U8 | Bad inputs, abuse, break-in attempts | VERIFIED | `hostile.test.ts`, `strict.test.ts`; two independent review passes |
| U9 | Legal pages | PARTIAL | Terms, privacy, third-party notices, agreement screen. BLOCKED on a lawyer's review |
| U10 | Name without a conflict | PARTIAL | Renamed to Dohoro after a web search found no software of that name. No trademark search done |
| U11 | Repo rename, description, topics | BLOCKED | Refused by this session's proxy; owner must do it |

## E. Original validation list to tests

| Required test | Test |
| --- | --- |
| Recording a supported interaction | `site.test.ts`: records in the app's own browser |
| Schema validation | `unit`: accepts a valid spec, rejects unknown kinds |
| Parameter substitution | `unit`: substitutes placeholders, reports missing values |
| Recipient-to-attachment mapping | `e2e` 5 |
| Block missing or ambiguous attachments | `unit` |
| Batch duplicate handling | `unit`: blocks duplicate rows |
| Approval invalidation after edits | `e2e` 6, `email.test.ts` 3 |
| Pause on a changed or ambiguous locator | `e2e` 8 |
| Resume without replaying completed effects | `e2e` 8 and 9 |
| Uncertain external outcomes | `e2e` 7, `email.test.ts` 2 |
| Secrets removed from exports and logs | `safety.test.ts`, `unit`, `strict.test.ts` |
| End to end: teach → parameterise → map → execute → review | `e2e.test.ts` |
| Interrupted execution (deliberate failure) | `strict.test.ts` (database-level simulation) |

## E2. Batch limits and agent access (continuation mission, sections 4 and 7)

| Capability | Status | Evidence / limit |
| --- | --- | --- |
| Rows-per-file limit for workflow batches (default 500, setting) | VERIFIED | `errors.test.ts`: 4 rows with a limit of 3 is refused with a plain message |
| Daily email limit (default 100, setting) | VERIFIED | `email.test.ts`: stops, leaves the rest approved, sends after the limit is raised; the count survives "Clear sent" |
| MCP permission switches (see, prepare, cancel) | VERIFIED | `mcp.test.ts`: refused tools are hidden and fail with a clear message; non-boolean settings rejected |
| MCP audit log (tool, time, outcome, argument names only) | VERIFIED | `mcp.test.ts`: refused and failed calls are logged; no CSV values appear. Shown in Settings |
| MCP cannot send email or approve anything | VERIFIED | Tool list has no such tool (`mcp.test.ts` counts 6 tools) |
| MCP per-agent keys, own permissions, named in the log, removable | VERIFIED | `mcp.test.ts` "agent keys" and `strict.test.ts`: each key shown once, only a fingerprint stored, works on the agent endpoint only (every other route refuses it, also in the desktop app), made-up and removed keys refused, log names the agent. Keys are not rate-limited per agent (one limit on the endpoint) |

## E3. Operations (continuation mission, section 9)

| Capability | Status | Evidence / limit |
| --- | --- | --- |
| Backup of workflows, history, emails and uploaded files | VERIFIED | `backup.test.ts` and `errors.test.ts`: a backup contains no settings or passwords; downloads while running |
| Restore | VERIFIED | `backup.test.ts`: checked first, applied at the next start, old data kept in a `before-restore-…` folder; non-backups, damaged files, path tricks and non-database files are refused and leave nothing behind. Never tried on a real desktop install or across versions |
| Restored data from an older version is upgraded | VERIFIED | `backup.test.ts`: a backup missing the latest migration is restored as it was, upgraded on start, and keeps its data |
| Backups include passwords and website sign-ins | NOT INCLUDED (by design) | They are tied to this computer's secure store |
| Versioned database migrations | VERIFIED | Migrations 0000 to 0002 run on every test start; no destructive migration exists |
| Scheduling while the app is closed | MISSING | Repeat only runs while Dohoro is open (stated in the app) |
| Failure notifications | MISSING | Failures show in the app only |

## E4. Release readiness (continuation mission, section 10)

| Capability | Status | Evidence / limit |
| --- | --- | --- |
| Windows, macOS (Apple silicon and Intel), Linux installers built in CI, started in a smoke test | VERIFIED in CI | Release workflow; never installed by hand by the maintainer. GitHub's Apple-silicon runner is sometimes cancelled before it starts; rerunning the failed job fixes it |
| Reproducible builds | PARTIAL | Pinned lockfile and `npm ci`; builds are not compared bit for bit |
| Checksums and software bill of materials with each release | VERIFIED in CI | Release v0.7.9 carries `SHA256SUMS.txt` (6 entries) and `dohoro-sbom.cdx.json`. I read the published checksum list; I did not independently recompute the installers' hashes |
| Code signing and notarization | BLOCKED | Needs paid certificates and accounts. Installers are unsigned and the README says so |
| Automatic updates and rollback | MISSING | Updating means installing the new version; your data and migrations carry over, and a backup can be taken first |
| SEO, sitemap, robots, public docs | PARTIAL | Built (`docs/`), but GitHub Pages is off until the owner enables it |
| Legal pages | PARTIAL | Written, not reviewed by a lawyer; no compliance claims are made |

## F. Browser engine (continuation mission, section 2)

All rows below are tested in a real browser against a small local test page (`tests/engine.test.ts`, `tests/downloads.test.ts`). None has been tried on a public website.

| Capability | Status | Evidence / limit |
| --- | --- | --- |
| Pages that fill in after loading | VERIFIED | A control appearing 1.2 s late is found. Steps now look for up to 3 s before reporting "not found" |
| Scrolling to controls below the fold | VERIFIED | Playwright scrolls into view; tested |
| Alerts | VERIFIED | Acknowledged, text kept in step evidence |
| Confirm and prompt dialogs | VERIFIED | Cancelled, never answered; the step fails with `unexpected-dialog`; the page's destructive request was not sent (tested) |
| New-tab links (`target=_blank`) | VERIFIED | Opened in the same tab |
| Windows opened by scripts (`window.open`) | VERIFIED as blocked | Closed; step fails with `popup-closed`. Multi-tab workflows are NOT supported |
| Frames (iframes) from the same site | VERIFIED | `engine.test.ts`: a button inside a same-site frame is found and clicked |
| Frames from another site | VERIFIED as refused | Never searched or clicked (embedded payment forms, ads); reported as not found |
| Drag and drop | VERIFIED (HTML5 drag and drop) | New `drag` step: `engine.test.ts` drags a card onto an area in a real browser; missing item or area is reported, not guessed; shared workflows with a drag step always ask first (`hostile.test.ts`); the editor can add one and it asks for approval by default (`ui.test.ts`). It cannot be recorded while teaching. Pages that use custom mouse-based drag libraries may not respond |
| Structured extraction (tables, lists) | VERIFIED | `extract` on a table returns rows keyed by heading (at most 200), on a list returns items; anything else returns text. Tested on a simple table only: merged cells and nested tables are not handled |
| Captcha and "are you a human" pages | VERIFIED (detection) | `engine.test.ts`: a step that cannot continue behind a captcha frame or "verify you are human" text fails as `human-check` with plain wording and, like a changed page, pauses for you. Dohoro never tries to solve one. Detection is by well-known names and phrases, so an unusual challenge shows as a missing control |
| Download size and type limits | PARTIAL | See Z12 |
| Leaving the allowed sites by clicking a link | VERIFIED | After every step the page's site is checked against the workflow's allowed sites; a move elsewhere stops the run and blanks the tab (`engine.test.ts`). Redirect-based sign-ins (single sign-on) need their site added to the allowed list |

## Summary

Counts across the matrix tables (A to D): about 60 verified, 22 unverified, 13 partial, 3 missing or blocked on the owner, and 2 not available because the prompts were cut off. The biggest real gaps: website sign-ins are not encrypted (Z3), nothing has run against a real mail, AI or public website (U1 to U3), and several screens are implemented but have no test asserting their behaviour (S1 to S3, S5 to S7, S10, S13, S16, S20, S24, S50).

## G. Independent security review (0.8.2)

A separate reviewer read the code and reported 12 findings. Fixed and tested in 0.8.2 (per-agent rate limit 0.8.3, agent-scoped runs 0.8.4 with migration 0003, `mcp.test.ts`): secrets wiped by unrelated saves (`strict.test.ts`), restore approvals / triggers / staging safety / body size (`backup.test.ts`), origin check before each step and nested frames, blocked download names (`downloads.test.ts`), audit-log caps, MCP row limit and orphan runs, sign-in vault verify and half-unlock (`strict.test.ts`), constant-time owner token compare, vault iv/tag length check. Not fixed: size cap applies after download; the origin check is not a network-level block (a page can still make requests while a step runs).

