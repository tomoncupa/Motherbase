# BULLET (CLAUDE.md)

Governs `bullet/` only. The repo-root `CLAUDE.md` still applies and wins.

**Not an app since 2026-12-31.** Tom: "remove bullet". It was one screen that
wrote a bullet, saved to a phone's Home Screen (1.0.0 to 1.0.5, in git
history before that day). Bullets themselves, STATUS, LOG, HOME's ADD A
BULLET card and the desktop strip's Bullet entry are untouched.

What is left is the page an old icon opens, and it must stay, in the client
build too (`COPY_DIRS`):

- **It sends what was waiting.** An iPhone keeps each icon's rows apart, so a
  bullet written here signed out, or offline, is nowhere else. The page still
  loads the store, live sync and the sheet as app `bullet`. Signed out with
  bullets on the device, it says so and offers SIGN IN; with rows still going
  up it says to keep it open; else it says BULLET can be deleted.
- **WRITE A BULLET** opens `status/index.html?show=bullet`: STATUS, today, a
  new Entry with the cursor in the box. A link saved as `mb:bullet` goes to the same place
  (`UI.spot`).
- **A line half typed** when the page changed is offered once, SAVE IT.
- The manifest and icons stay, so an installed icon keeps its picture.
- A row's `src: 'bullet'` stays valid forever.

What went with it: one tap on a phone to an empty bullet. STATUS takes two,
the app and then a kind on the Journal card.
