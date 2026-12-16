# Dohoro continuation

Baseline: `docs/MASTER_REQUIREMENTS_AUDIT.md`. Version 0.7.1.

## Done this phase
- Website sign-ins encrypted at rest while the browser is closed (`src/lib/profile-vault.ts`), tested with a real browser.
- Download size cap and blocked program types (`src/lib/runtime/downloads.ts`), tested with a real browser.
- Restart-recovery test, troubleshooting guide.
- `npm run test:all`: every group 0 failures.

## Next, in priority order
1. Browser engine: tabs/popups, frames, dialogs, scrolling, drag and drop, structured extraction. Each needs a real-browser test before it is claimed. Today only the sample portal and a small local site are tested.
2. Batch: pick individual rows to rerun, per-provider send limits, configurable cap (fixed at 100 now).
3. MCP: scopes and an audit log. Today one token allows all six tools.
4. Real integrations: only SMTP exists. Gmail, Outlook, Sheets, Slack, Notion, webhooks are not built and must be marked unsupported until they are.
5. UI tests and a committed accessibility scan; skip link; keyboard test.
6. Scheduling that works when the app is closed, backups and restore.
7. Release: signing and notarization (needs certificates), update and rollback story.

## Needs the owner
GitHub Pages, repo rename and description, lawyer review, real mail/AI/site tests with their own accounts.
