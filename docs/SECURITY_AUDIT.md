# Security audit

Scope: the Dohoro source on branch `release/dohoro-v1` (from v0.8.6). Methods: reading the code, automated security tests, `npm audit`, an independent read-only review by a separate reviewer at 0.8.1 (12 findings, all fixed in 0.8.2 to 0.8.4 except those listed under "Open"), and a configuration review of the desktop shell in this pass. This is not a penetration test and not a third-party audit.

## Controls and where they are verified

| Area | Control | Test |
|---|---|---|
| Local service | Binds to 127.0.0.1. Requests must carry a loopback Host header. Writes must be same-origin. Desktop mode requires a bearer token (compared in constant time). | `strict`, `hostile` |
| Agent access | `dhk_` keys, shown once, SHA-256 fingerprint stored, valid only for `POST /api/mcp`, per-agent scopes (read, prepare, cancel) plus global switches, per-agent run isolation, audit log without argument values, 120 requests a minute per key | `mcp`, `strict` |
| Approval | Checked on the server, bound to a hash of the exact content and recipient, invalidated by any edit, refused after cancel, imported steps that act always ask | `safety`, `email`, `hostile` |
| Secrets | Mail password and AI key sealed with AES-256-GCM (standard library crypto, no custom algorithm). In the desktop app the key comes from the operating system's secure store (Electron safeStorage). An unreadable secret is kept, never overwritten. | `strict` |
| Website sign-ins | Browser profile folder is encrypted into one file while the browser is closed; the encrypted copy is read back and checked before the plain folder is removed; a half-finished unlock never replaces it. | `strict` |
| Recording | Passwords, cookies, authorization headers never recorded; sensitive inputs masked | `unit`, `e2e` |
| Automation browser | Cannot open Dohoro itself; only allowed sites; stops if a step leaves them; checked before each step; popups kept in the same tab; downloads: dangerous types blocked, 50 MB cap | `engine`, `downloads`, `hostile` |
| Imports and restores | Package schema validation, path traversal refused, size caps, restored databases with triggers or views refused, approvals removed so everything is reviewed again | `hostile`, `backup` |
| Web hardening | Content-Security-Policy, frame-ancestors none, X-Frame-Options DENY, nosniff, no referrer | `hostile` |
| Desktop shell | contextIsolation on, nodeIntegration off, sandbox on, webview off, no preload or IPC channels, permissions denied except copy and notifications, navigation locked to the local address, external links open in the normal browser | Read in `electron/main.cjs`; packaged smoke test |
| AI | Replies are data checked against a schema; redirects refused; only names sent | `unit` |
| Logs | Errors logged without secrets; audit log stores argument names only | `strict`, `mcp` |

## What is encrypted, where, and the limits

- Mail password and AI key: encrypted in `settings.json`. If the vault key is missing (for example a different user account), the values cannot be read and you must enter them again; they are not destroyed by other settings changes.
- Website sign-ins: encrypted in `browser-profile.enc` **only while the browser is closed**. While a recording or run has the browser open, the sign-in data is in a normal folder on disk. After a crash it stays there until the next start.
- The database (workflows, runs, CSV rows, outputs) is **not encrypted**. It is protected only by your operating system's file permissions.
- Backups are **not encrypted** and contain your run data. Treat them like the database. They hold the database and uploaded files only: no settings, mail password, AI key or website sign-ins.
- The local service is protected by a token and loopback binding, not by encryption (plain HTTP on 127.0.0.1).
- Exported workflow packages exclude credentials, sign-in state and run data.

## Dependencies

- `npm audit --omit=dev` (what ships in the app): 0 known vulnerabilities at the time of this pass.
- `npm audit` including development tools: 2 moderate advisories, both in build tooling that does not ship: `esbuild` inside `drizzle-kit` (affects its development server, which is not used) and `glob` inside `electron-builder`. The suggested fixes are major version changes to the build tools and were not applied in this pass.
- Licenses of shipped dependencies: MIT, Apache-2.0, ISC, BSD, 0BSD, MIT-0, plus `caniuse-lite` (CC-BY-4.0, build data) and the optional `sharp` image libraries (LGPL-3.0-or-later), which `next.config.ts` excludes from the built app (images are not optimized). The contents of the finished installers were not unpacked to confirm the exclusion.
- A software bill of materials and checksums are published with each release.

## Open items

- Download size cap is applied after the browser has saved the file.
- The "stays on allowed sites" check stops steps; it does not block the network requests a page makes meanwhile.
- Requests are rate-limited per route, but there is no lockout after repeated wrong tokens.
- Database and backups are unencrypted (see above). Whether to add database encryption is a product decision.
- No external penetration test; no bug bounty.
- Sign-in data is plain on disk while the browser is open.

## Reporting a problem

See `SECURITY.md`. Use the repository's private security advisory form.
