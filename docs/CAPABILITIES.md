# Supported capabilities

| Capability | State | Notes |
| --- | --- | --- |
| Actions: navigate, click, fill, select, draft, review | Supported | Recorded from a demonstration |
| Actions: wait, extract | Supported | Added by hand in the studio; not covered by end-to-end tests |
| Actions: download, transform, template | Partial | In the schema; not produced by the compiler |
| Checkboxes, radios, file uploads, drag and drop, iframes | Not supported | |
| Sites that need a login | Not supported | The runner uses a clean browser |
| Sites outside localhost / 127.0.0.1 | Not supported by the extension | |
| CSV batch, one row at a time | Supported | |
| Draft detection | Sample portal only | Expects fields named `to`, `subject`, `message`, `attachment` |
| Attachment matching | Sample invoices only | Identifiers come from `src/lib/portal/data.ts` |
| Real email | Not built | Deliver only marks the simulated message |
| AI suggestions | Not built | Compilation is rule-based; no API key needed |

The last four rows mean DoneOnce is a working demonstration of the pipeline, not yet a
general automation tool.

## Sample CSV failures

Row 4 is a duplicate, row 5 has an invalid email, row 6 names a missing invoice.
