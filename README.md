# DoneOnce

**Do it once. Teach it once. Run it again.**

Demonstrate a browser task once. DoneOnce turns it into an editable workflow, runs it
for every row of a CSV, and shows you each draft before anything goes further.

Everything runs on your computer. The mailbox is a **simulation**: no email is ever sent.

![Batch run](docs/screenshots/batch-run.png)

## Quick start

Needs Node.js 20.9 or newer.

```bash
npm install
npm run setup     # downloads the Chromium used to run workflows
npm run build
npm start         # http://127.0.0.1:3000
```

The database (SQLite) is created on first start. There is nothing else to install.
For development use `npm run dev`.

Then:

1. **Teach a task** → Start recording → Open portal.
2. Open **Aurora Bakery** → **Prepare invoice email**, fill the form, press **Create draft**.
3. Stop, then **Compile into workflow**.
4. Read the inferred mappings, tick the box, **Continue to run setup**.
5. Load the sample CSV, check the preview, start the run.
6. Inspect each draft in the **Review inbox**.

A spoken version is in [docs/DEMO.md](docs/DEMO.md).

## Status

| Works locally (covered by automated tests) | Built, not covered by tests | Planned, not built |
| --- | --- | --- |
| Recording, compiling, single and batch runs | MCP interface | Real email provider |
| Review inbox, approval bound to content | Importing and exporting packages in the UI | AI suggestions |
| Pause, resume, repair, duplicate handling | Editing and adding steps in the studio | Recording sites outside this computer |
| Chrome extension recording on the sample portal | | |

Nothing has been tested against a live external service.
Full list: [docs/CAPABILITIES.md](docs/CAPABILITIES.md).

## Chrome extension

1. Open `chrome://extensions`, turn on **Developer mode**.
2. **Load unpacked** → choose the `extension/` folder.
3. In DoneOnce start a teaching session and copy the pairing code.
4. Open the page to record, click the extension, enter the code, **Start on this tab**.
5. When done, press **Stop** in the extension, then Stop and Compile in DoneOnce.

It only records pages on `localhost` or `127.0.0.1`.

## Tests

```bash
npm run typecheck && npm run lint && npm test

# end to end: in one terminal
DONEONCE_TOKEN=test-token DONEONCE_DB=data/test.db npm start -- -p 3100
# in another
npm run test:e2e
npm run test:extension
```

The end-to-end tests expect an empty database. Delete `data/test.db` before each run.
On Windows PowerShell set the variables first: `$env:DONEONCE_TOKEN="test-token"`.

## MCP

Endpoint: `POST http://127.0.0.1:3000/api/mcp` with `Authorization: Bearer <DONEONCE_TOKEN>`.
Tools: `list_workflows`, `describe_workflow`, `prepare_run`, `get_run_status`,
`get_run_outputs`, `cancel_run`. Preparing a run never starts it or skips review.

## Example package

`examples/invoice-email.doneonce.json` can be imported from the Workflow library.
It is tied to `http://127.0.0.1:3000`, and must be reviewed before it runs.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Run fails with "Executable doesn't exist" | `npm run setup` |
| "DoneOnce only answers on localhost" | Open `http://127.0.0.1:3000`, not a network address |
| Script or MCP client gets 401 | Set `DONEONCE_TOKEN` and send it as a Bearer token |
| "Review this workflow's inferred mappings" | Open the workflow, tick the review box, continue |
| Old `DATABASE_URL` / PostgreSQL setup | No longer used. Earlier PostgreSQL data is not migrated |
