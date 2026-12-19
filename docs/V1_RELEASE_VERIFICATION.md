# 1.0.0 release verification

**Verdict: Dohoro is not ready to be called 1.0.0.** The software itself passes every automated check available here, but several acceptance criteria can only be met with real accounts, real hardware or paid certificates, and none of that has happened. Calling it 1.0.0 now would claim more than has been verified. Recommended label for the next public release: **0.9.0 (release candidate)**, with 1.0.0 after the owner steps in `RELEASE_CHECKLIST.md`.

Branch: `release/dohoro-v1`, from `main` at v0.8.6. Nothing has been merged to `main` or published from this branch.

## Results actually obtained on this branch

| Check | Result |
|---|---|
| `npm run test:all` (type check, lint, unit, security, backup, MCP, import/export, email, errors, hostile, downloads, browser engine, accessibility, UI, schedule, end to end) | 14 groups run, **163 tests passed, 0 failed** (sum of each group's `# pass` line; every group reported `# fail 0`) |
| Type check (`tsc --noEmit`) | Clean |
| Lint | 0 errors, 1 warning (`react-hooks/exhaustive-deps` in `src/app/settings/page.tsx`) |
| Production build | Succeeded (part of `test:all`) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit` (including build tools) | 2 moderate advisories in `esbuild` (via `drizzle-kit`) and `glob` (via `electron-builder`); not shipped; fixes are breaking upgrades, not applied |
| Packaging on this branch | **Not run.** The release workflow runs only on `main`, so installers for this branch were not built. The same code path built and launch-tested installers for Windows, macOS (both chips) and Linux in the v0.8.x releases on `main`. |

## Acceptance criteria

| # | Criterion | Status | Evidence / gap |
|---|---|---|---|
| 1 | Core recording works | Met on test sites | `extension`, `e2e`. Real sites untested. |
| 2 | Compilation reliable | Met on test sites | `unit`, `e2e`. |
| 3 | Single execution works | Met on test sites | `e2e`, `engine`. |
| 4 | CSV execution works | Met | `e2e`, `errors`; 5000-row storage bug found and fixed in this pass. |
| 5 | Failure handling understandable | Met | `engine`, `errors`, failed-row rerun test. |
| 6 | Interrupted execution safe | Met at database level | Not tested by killing an installed app. |
| 7 | Approval enforced | Met | `safety`, `email`, `mcp`. |
| 8 | Duplicate consequential actions prevented where possible | Met | Uncertain sends are never retried. Exactly-once delivery is not promised. |
| 9 | Security boundaries tested | Met | `strict`, `hostile`, `mcp`, `backup`; see `SECURITY_AUDIT.md`. |
| 10 | MCP cannot bypass authorization | Met in tests | No real MCP client. |
| 11 | AI accurately represented | Met in docs | Never run against a real provider; docs say so. |
| 12 | Email accurately represented | Met in docs | Never sent through a real provider; docs say so. |
| 13 | Database persistence reliable | Met | Reopen and older-version restore tests. |
| 14 | Backup and recovery work as documented | Met | `backup`. Backups and the database are not encrypted (documented). |
| 15 | UI coherent and polished | Partly verified | Accessibility scan and UI tests pass. No user testing, no review by a designer. |
| 16 | Production builds succeed | Met | Build step of `test:all`. |
| 17 | Automated tests pass | Met | 163 of 163. |
| 18 | Platform packaging checks pass | **Not met for this branch** | See above. |
| 19 | Documentation matches the product | Met as far as checked | Guides written from the code in this pass; error found and fixed while writing (AI helpers, button names). |
| 20 | Legal and privacy limitations disclosed | Disclosed, **not reviewed by a lawyer** | Pages make no compliance claims. |
| 21 | Known limitations published | Met | `CAPABILITIES.md`, guides, `ULTIMATE_PRODUCT_AUDIT.md`. |
| 22 | No unresolved critical or high issue hidden | Met | No critical or high issue is known to be open. The one high issue found (finding 1 of the audit) is fixed. Unknown issues on real websites, real providers and real installs are possible because those were never tested. |

## Blockers for calling it 1.0.0

1. Real mail provider test (owner's mailbox).
2. Real AI provider test.
3. Real website test with a throwaway login.
4. Real MCP client test.
5. Installed-app test on Windows, both Mac chips and Linux, including upgrade and uninstall.
6. Branded Chrome and Edge exercised.
7. Code signing and notarization (or an explicit decision to ship unsigned with the warning).
8. Lawyer review of terms and privacy pages.

## Remaining manual tasks
See `RELEASE_CHECKLIST.md`.
