# What works and what does not

| Capability | State | Notes |
| --- | --- | --- |
| Record and repeat: open page, click, type, choose, tick, press Enter, upload a file | Works | Tested on the sample portal and a small test website |
| Websites that need a login | Works in principle | A saved browser profile keeps you signed in; not tested against a live site |
| Approval before save / send / pay / delete on real websites | Works | Guessed from the button's words; check the steps before running a list |
| CSV batch, one row at a time | Works | |
| Pause, resume, repair, no repeat of an unclear action | Works | |
| Real email over SMTP, with attachments | Works | Tested with a local test server only |
| AI drafting and workflow explanation | Works | Tested with a stand-in service only; optional |
| Import / export, MCP | Works | |
| Email password and AI key encrypted with the OS secure store | Works in the desktop app | Windows, macOS Keychain, Linux Secret Service. Run from code, or Linux without a keyring: not encrypted, and Settings says so. Not yet tested on a real Windows or Mac keychain |
| Matching the portal's sample invoices to drafts | Sample portal only | |
| Frames, new tabs, drag and drop, captchas | Not supported | |
| Download, transform, template steps | Partial | In the format; the recorder does not create them |
| Repeat a workflow daily or weekly | Works | Only while the app is open; steps that ask first still wait |
| Erase all saved data | Works | Settings |
| Signed installers, automatic updates | Not built | |
