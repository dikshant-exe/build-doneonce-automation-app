# Architecture

```
in-app recorder ─┐
                 ├─ typed events ─> compiler ─> workflow spec ─> runner ─> Chromium
Chrome extension ┘   (sanitised)                 (versioned)       │
                                                      SQLite <─────┴─> review inbox
```

| Part | Where |
| --- | --- |
| Event contract and redaction | `src/lib/recorder/events.ts` |
| Compiler (deterministic) | `src/lib/compile.ts` |
| Workflow schema | `src/lib/workflow/schema.ts` |
| Action interpreter (allowlist) | `src/lib/runtime/interpreter.ts` |
| Run state machine | `src/lib/runtime/runner.ts` |
| Storage | `src/db/`, migrations in `drizzle/` |
| Request gate | `src/proxy.ts` |

## Decisions

- **One Next.js process** serves the UI, the API, the sample portal and the runner.
- **Recorder and runner do not share a browser session.** You demonstrate in your own
  browser; the runner opens a clean headless Chromium. So sites that need a login are
  not supported.
- **SQLite** through libSQL. Tables are created by migrations at server start.
- **Record links follow the data.** If a clicked link contained an email or file
  identifier you later entered, the step looks for the link matching each row's value.
  It refuses to guess when several match. The inference is shown for review.
- **Resume replays reads only.** A resumed run starts in a blank browser, so completed
  navigate, click, fill and select steps are replayed. Writes are never replayed.
  Do not use a click that changes data as a `read` step.
- **Uncertain writes are reconciled.** If a draft may have been created, DoneOnce looks
  for it first and asks you to review it.
- **Approval** binds to a hash of recipient, subject, body and attachments, per workflow
  run. The workflow mapping review binds to one workflow version.

## Security model

The server listens on `127.0.0.1` and rejects other Host names. Browser writes must come
from the app's own origin. Other clients need `DONEONCE_TOKEN`. The extension proves
pairing with a per-session code. Any program already running as you on this computer can
read the database file; DoneOnce does not defend against that.
