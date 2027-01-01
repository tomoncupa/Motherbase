# NATIVE: reading and writing Motherbase with no browser

For any Windows program that shows or changes Motherbase data without a web
page: ROOM's native wallpaper first. Written 2026-12-24. This is the contract
such a program keeps. The row format did not change for it, and must not.

**[TESTED]** means watched that day on a made-up store of 26,000 rows, 13,168
of them sets, in a Linux container, or against Google's database emulator.
Store.exe has since run on his PC (below).

**For ROOM (OUTER HEAVEN): do not build a second Firebase sync, and do not
rewrite the grading or todo rules.** One program on the PC, Store.exe
(`desktop/Store.cs`), holds a SQLite copy that ROOM reads. Tom chose on
2026-12-24 that everything on his PC goes native, apps included. Store.exe is
written and ran on his PC on 2026-12-25: 31,574 rows in 7 s, none missing or
older than a backup made the same hour, live through the hourly sign-in, about
35 MB private. Since 2026-12-28 it writes too (Changing a row, below).

## The four rules

1. **A program never opens `desktop/data`.** That is a browser's private store,
   its format is not ours, and it is locked while STATUS.exe or Main Menu.exe
   runs. Get rows from live sync.
2. **One program on the PC holds the copy and does the syncing.** Everything
   else native reads that copy. A second syncer is a second download, a second
   sign-in to lose and a second thing running.
3. **The rules are run, never rewritten.** What letter a day is, what counts as
   a dose, which todos show: each has one answer, in one file in `shared/`.
   Those files run with no browser (below). A copy in another language drifts.
4. **A push wakes it; nothing polls.** No timer asks for data. It must cost
   nothing while a game is running.

## A row

```
{ id, user_id: "local", type, date, key, payload, updated_at, deleted, by, ft, fb, gone }
```

- `id` is `local|<type>|<date or nothing>|<key>`, each part with `|` turned
  into `-`. So `key` cannot be read back out of `id`: use `key`.
- `updated_at` is UTC, `YYYY-MM-DDTHH:MM:SS.mmmZ`, compared as text.
- `deleted: true` is a tombstone with no payload. Keep it, never show it.
- `ft`, `fb` and `gone` are when each field changed (`shared/records.js`, FIELD
  TIMES). Carry them untouched. Dropping them loses another device's edit.
- `date` and "today" are the PC's local calendar day. `updated_at` is UTC.
- The types and their payloads are the table in `CLAUDE.md`, The data model.

## Live sync over plain web requests

No Firebase library is needed. Cloud path: `u/<uid>/rows/<escaped id>`, where
each of `. $ # [ ] / ~` and control characters is `~` and two hex digits. The
address and the web key are in `shared/cloud.js`, `BUILT_IN`.

- **Sign-in:** the refresh token OUTER HEAVEN already keeps on this PC
  (`desktop/AutoSign.cs`), traded for a one-hour token at Google's token
  address. Keep it in Windows' own protected storage. Never in a log or a row.
- **Listen:** one request to `rows.json` with `Accept: text/event-stream`,
  `orderBy="updated_at"` and `startAt="<two days before the newest row held>"`.
  It gives every row since, then stays open and is sent each new one.
  **[TESTED]** on the emulator, with the `u` rule in `CLOUD.md`: the first answer
  held only rows inside the window, an old row edited now arrived, a row still
  outside it did not, a request with no sign-in was refused.
- **Events:** `put` at `/` is the whole window and is merged like any other
  answer, never taken as "these are all the rows". `patch` is some rows. A null
  is a row leaving the window, never a deletion. `auth_revoked` and `cancel`
  mean a new token and a new request, waiting longer after each failure.
- **Write:** a `PATCH` of `{"u/<uid>/rows/<k>": row, ...}`, 400 rows at most.
  **[TESTED]** on the emulator. Every rule in `shared/cloud.js` still holds:
  nothing goes up until the first answer is merged, nothing the cloud holds at
  the same time or newer goes up, and nothing stamped over a day ahead.
- **Rows sent late:** the window above never shows a row stamped before it, so
  `u/<uid>/late/<ms sent>-<random>` = `{<escaped id>: updated_at, ...}` names
  every row sent over a day after it was written (`shared/cloud.js`, 0.2.19).
  Listen with `orderBy="$key"` and `startAt="<ms of the last one dealt with,
  less two days>"` (the first time, now less two days), and fetch each row held
  older or not at all. A program that WRITES rows leaves the same note in the
  same `PATCH`. Notes are cleared after 60 days, so also read everything at
  least every 30.
- **What comes back is not byte for byte what was sent.** The database drops
  nulls, empty lists and empty objects. **[TESTED]** `payload: {v: []}` comes
  back with no payload, `date: null` with no date. Read a missing payload on a
  live row as `{}` and a missing date as none. Never treat such a row as
  changed: that is how 461 Todoist rows once rewrote themselves all day.
- **Never in the cloud:** any row over 64KB, so photos and SPEAK's recordings.
- **Once a day,** compare the list of ids both ways (`cloud.js`, `check`).
- **Console settings that would break it:** App Check enforced on the
  database, or the web key limited to website addresses.

## The copy on the PC

SQLite, in `%LOCALAPPDATA%\Motherbase\`, never in this folder: the repo is
public. WAL mode, one writer, any number of readers.

```sql
create table rows (id text primary key, type text, date text, key text,
                   updated_at text, deleted int, heard int, row text) without rowid;
create index rows_day on rows (type, date);
create index rows_new on rows (updated_at);
create table meta (k text primary key, v text) without rowid;
```

**What a reader does.** Open `rows.db` read-only. `meta` `full` is `1` once the
first copy is complete; before that, rows are missing. `meta` `state` is
`live`, `offline`, `signed out` or `closed`, with `why` and `at`, when that
began. If the program was killed, not closed, it still says what it said last
until Windows' hourly check starts it again; a reader that must know looks
for a running process named `Store`. To hear a change,
watch the file `changed.json` in the same folder (a FileSystemWatcher, no
timer): `{n, types}`, `n` only goes up, `types` is what changed, null for
everything. `heard` is Store.exe's own; leave it. A missing date is `''` in
the column.

`row` is the whole row as JSON. The other columns only find it.
**[TESTED]** Store.exe under Mono against the emulator: 26,000 made-up rows
down and written in 1.6 s at 56 MB, then 43 MB and no measurable CPU over 20 s;
a new row in 65 ms; a row changed on two devices in 0.6 s, the interpreter
loaded for it and let go after two minutes. The file is 15.4 MB. From a cold
start a program has the store open and today's notes read within 0.1 s.

**Every row in one file, with no browser:** `Store.exe --export <file>` writes
the nightly backup's format from `rows.db`, any time, and exits 0; 1 means the
first copy is not finished. It is what a program that starts Backup.exe only
to get a fresh copy should call instead. Rows over 64 KB are not in it.

**Big rows** (`Heavy` in `Store.cs`, since 2026-12-31). The cloud never holds a
row over 64KB, so once a day Store.exe reads them out of the newest nightly
backup in `Documents\Backups\Motherbase nightly` into `rows.db`: check-in
photos, mind map pictures, labels, never SPEAK's recordings. The newer copy
wins and nothing is sent. One made in a native window (`cphoto`, `cref`,
`node`, `map`, `shot`, `food`) goes the other way as `big-*.json` in
`Documents\Motherbase inbox`, and Backup.exe puts it in the browser's store
with its own time. So a photo taken today in a browser is seen here tomorrow.

**A new build puts itself in place.** The running program is a copy in `bin\`
beside `rows.db`; when `desktop/Store.exe` changes, after a pull say, it is
started within half a minute and takes over. Nobody installs an update.

### Changing a row

**[TESTED]** on the emulator, 24 checks. Write one file into
`%LOCALAPPDATA%\Motherbase\writes\`, under any other ending first, then rename
it to `<milliseconds>-<anything>.json`, so it is never read half written:

```
{ "kind": "motherbase-write", "by": "status", "t": "<UTC, when he did it>",
  "ops": [ { "do": "patch", "type": "note", "date": "2026-12-26", "key": "...",
             "changes": { "done": 1, "base.ca": 120 }, "drop": ["pri"] },
           { "do": "set",   "type": "...", "date": null, "key": "...", "payload": {} },
           { "do": "del",   "type": "...", "date": null, "key": "..." },
           { "do": "merge", "type": "...", "date": null, "key": "...", "row": {} } ] }
```

- They are `Rec.patch`, `Rec.set` and `Rec.del`, run by `records.js`. **Patch,
  unless the whole row is yours** (`CLAUDE.md`, Many writers is fine). `by` is
  the app's id, `drop` the fields to take out. `merge` is `Rec.merge`: a whole
  row with its own `updated_at`, for one that came from elsewhere, a client's
  send. The newer copy wins, never a new stamp.
- The row is in `rows.db`, and `changed.json` has moved, within about 0.1 s,
  1 s when the interpreter has to load first. Draw his tap at once and let the
  row confirm it. The file going away is the receipt.
- All of a file goes in or none of it. One refused goes to `writes\refused\`
  with the reason in `store.log`: no key, a date that is not `YYYY-MM-DD`, a
  row over 64KB of a type not named under Big rows, or the COACH rule below.
- Store.exe closed, or no internet: nothing is lost. The file waits, keeps the
  time in `t`, and goes in when Store.exe is next up. A row the cloud has not
  been heard to hold stays in the table `outbox` and is sent again.
- Never write `rows.db` yourself.

**COACH.** `cperson`, `cex`, `cset` and `ckeep` rows are never deleted,
blanked or trimmed by a native program, whatever it thinks it found missing.
Store.exe (`Guard`) takes a `patch` with no `drop`; a `set` where nothing is
held, or that loses no field and no name; a `merge` of a `cset`, and of a `cex`
unless it is a tombstone with no `ckeep` copy behind it. It refuses the rest.
Until 2026-12-31 it took only the patch, so a new client could not be saved.
A client's own TRAIN, which COACH's Log Session opens in the same window, is
Tom's hand on the rows and not a program's guess: a write `by: "train"` may
also delete or blank a `cset`, and may delete a `cex` that has its `ckeep`
copy or change anything on one but its name to nothing. It opens only when
`rows.db` is whole (`HasAll`), because TRAIN fills a client it finds empty.

### Clients' sends, and programs back

**[TESTED]** on the emulator, 23 checks (2026-12-31). Store.exe holds the only
sign-in, so a program that needs a tray in the database asks it with a file,
`%LOCALAPPDATA%\Motherbase\post\<name>.json`, renamed into place like a write:

```
{ "kind": "motherbase-post", "do": "names" }                    what waits: [{from, id}]
{ ..., "do": "fetch", "from": "<uid>", "id": "train@1" }          one parcel, as cloud.js wrote it
{ ..., "do": "took",  "from": "...", "id": "...", "after": "<write file>" }
{ ..., "do": "give",  "to": "<uid>", "id": "prog@c-<pid>", "what": "program", "at": "...", "n": 0, "data": "<text>" }
```

- The answer is `post\done\<name>.json`: `{ok: true, data}`, or `{ok: false,
  why: 'offline' | 'refused' | 'bad', msg}`. Delete it once read.
- **`took` waits for its rows.** `after` names the write file that carried them;
  the parcel is cleared only once that file is in, and not at all if it was
  refused. A send is never cleared off the rows it brought.
- A `give` that cannot go is kept in `post\waiting\` and goes when it can, one
  per program, the newest. It answers `{left: 1, why}`.
- Nothing polls. Store.exe is woken by the file, the asker by the answer.

## Running the suite's own rules

These load and answer with no page, no document and no storage, unedited:
`day records e1rm muscles muscle-key chapter measure nutrients dose grade
journal tasks goals flow strip today element cards train`. `journal.js` and `flow.js` also hold drawing code;
only their rules are usable.

**[TESTED]** in a C# program with Jint, a JavaScript interpreter that is one
.NET library and not a browser: `Grade.day`, `Journal.notes`, `Goals.aims`,
`E1RM.calc`, `Day.today` and `Day.label` answered. Host needs: `window`,
`localStorage` answering null, `setTimeout`, `addEventListener`, `performance`,
`location`, `console`.

| | Time | Memory of the whole program |
|---|---|---|
| Store open, today read | 0.1 s | 41 MB |
| The writer: `records.js` only, one row at a time | | 64 MB |
| 14 rule files and 45 days of rows | 1.7 s | about 110 MB |
| 14 rule files and all 26,000 rows | 3.0 s | 357 MB, 211 MB settled |

So: draw from SQLite first, then the graded parts; and hand the rules only the
days they need. All rows in memory is as heavy as the browser it replaces. A
rule asked about "ever" (records, streaks) needs its own answer kept.

**Not in a shared file yet:** what most HOME cards show. 69 cards live in
`index.html`, `WIDGETS`, reading and drawing mixed. A card drawn natively needs
its reading half moved to `shared/` first, with HOME reading the same file.
Moved so far: TODAY (`shared/today.js`, 2026-12-30: `Today.items`, `nowNext`,
`tick`), which ROOM native draws (OUTER HEAVEN `room-native/Today.cs`); and the
cards of the 1920 and 3440 boards (`shared/cards.js`, 2026-12-30: `Cards.today`,
`next`, `thisweek`, `eat`, `doses`, `workdone`, `logweek`, `month`), which answer
with plain data and hand every press to `Cards.act`. A program holding only some
of the rows sets `Cards.first` to the first day there is. Main Menu.exe draws them
(`desktop/native/Board.cs`), and `Cards.settle` moves cards out of each other's way.

## Building a window

Every native window stands on `desktop/native/Native.cs`: `Rows` reads
`rows.db` and hears `changed.json`; `Rules` runs the shared files on the rows a
window asks for and turns what a rule writes into one file in `writes\`; `Look`
gives the theme's tokens, fonts and icons, worked out by `skins.js` and
`icons.js` themselves. A window is WPF (it ships inside Windows, so nothing is
installed) and holds only drawing. The first is the STATUS strip, `Widget.cs`,
built by `desktop/build-native.ps1`.

- What a screen SAYS goes in a shared file both versions ask (`shared/strip.js`
  is the model), so web and native cannot disagree. Move the reading half out
  of the web app first, then draw it.
- `Rules.Feed` takes the questions for the rows a window needs. Ask narrowly:
  all rows in memory is as heavy as a browser.
- No timer unless something on screen is counting. Draw in software
  (`RenderMode.SoftwareOnly`) for anything that sits above a game.
- Fonts are one `.ttf` a weight, made from `shared/fonts` by
  `tools/native-fonts.py`.
- `--dir <folder>` runs a window on a folder of made-up rows. Test there. Such
  a copy never takes the screen, Ctrl+B or the overlay's place, so it is safe on
  Tom's PC; `--whole` lets it, for a screen nobody is using.
- `STATUS strip.exe` is all of STATUS that is there all day: the strip
  (`Widget.cs`), the check and look-back (`Check.cs`), Ctrl+B, the overlay and
  desk time (`Desk.cs`), and, each on a thread that sleeps until it has work,
  Todoist, the meal guesses and the quests his data ticks (`Chores.cs`, which
  runs `shared/todoist.js`, `food.js` and `tasks.js` as they are). It stands
  aside while a STATUS.exe that does the same is open. `--plain` is the strip
  alone.
- The strip and STATUS's window are never on the screen together (Tom,
  2026-12-31). STATUS.exe holds the mutex `Motherbase.STATUS.Seen` while its
  window shows and sets `Motherbase.STATUS.Turn` when that changes; the strip
  hides (`Turns`, `Aside` in `Widget.cs`) and only its window goes, never the
  desk's work. Ctrl+B then writes the bullet in STATUS
  (`Motherbase.STATUS.Bullet`).
- STATUS.exe hands over when `STATUS strip.exe` sits beside it: it starts the
  strip and ends, or, with the strip up, is only the whole app
  (`StatusApp.cs`, `lite`; the page has `native=1`). `use-web-widget.txt`
  beside it puts the old way back. A client's copy has no strip, so nothing
  changes there.
- A window runs from `%LOCALAPPDATA%\Motherbase\bin`, never the folder, and
  takes a new build from the folder by itself 20 s after it lands, never while
  he is typing (`Home` in `Native.cs`). Give each window one `Home.In` name.
- Todoist's and the guesses' engines are made for one run and dropped. A
  promise in Jint is only settled when a script ends: `Run("0")` after calling
  an async function. A rule that counts a whole day (`Journal.publishNotes`,
  `Journal.tick`) must have that whole day fed first, or it writes a wrong count.
- `--chores <address>` stands in for Todoist in a test. Without it a `--dir`
  copy never runs them, because the copied rows hold the real key.
- A native window can be built, run, clicked and photographed in a Linux
  container: Ubuntu's `wine64`, Wine Mono 9.4 (its WPF is Microsoft's), and a
  SQLite `.dll` named `winsqlite3.dll` in system32. Start `wine64` with
  `env -i`: an inherited environment crashed it.
- **Sounds** are `Tones.cs`: `shared/sound.js` runs as it is, against a stand-in
  for Web Audio that writes the notes down, and they are worked out as samples
  and handed to Windows. `Tones.Cue('done')` from a window. Nothing is open
  between sounds. Checked against Chromium's own rendering of seven cues.
- The theme is a row since 2027-01-01 (`setting`, key `suite.skin`, and a
  `skin` row when it is one he made). `Look` reads it from `rows.db`, hears a
  change, and the window redraws: `Front.cs` makes a new board once it is on
  home, `Widget.cs` re-dresses the strip, `SpeakMini.cs` when next shown. A
  card takes its colour from `Paint.CardAt`, or `Paint.AppCard` inside an app;
  corners are `Look.Edge`. Never a written-out colour or corner.

## An app's own page, with no browser: Paper

Most apps (`PAPER` in `Page.cs`) are not drawn again by hand. Main Menu.exe
reads the app's own `index.html`, runs its scripts in Jint and draws it itself,
so a change to the page is a change to the native app and nothing is written
twice. It is not a browser and holds only what these apps use.

| File | What it is |
|---|---|
| `Dom.cs`, `Css.cs` | the page's tree, and the stylesheet: which rule wins, `var()`, `calc()`, media |
| `Lay.cs` | where everything goes: blocks, flex, grid, tables, columns, counters |
| `Sheet.cs`, `Paint.cs` | SVG paths and canvases kept as lines, and the pictures Windows draws |
| `Site.cs` | running the page's scripts: timers, `localStorage`, files, the web |
| `Hand.cs`, `View.cs` | the mouse, keys and dragging told to the page; the window, its caret, scrolling, printing |
| `Page.cs` | the board's side: rows in from `rows.db`, writes out through `writes\`, where a press leads |

- `window.mbNative` is 1 in it, for the few words that differ.
- `prefers-reduced-motion` answers reduce, so nothing moves by itself and an
  open app costs no CPU at rest.
- **Printing** lays the page out again for paper with the `print` rules and its
  page breaks, and Windows' own print window does the rest. Names offered under
  a box (`datalist`) are drawn in the page.
- **The camera and the microphone** are not in it. Asking for one opens that
  app's web page in the same window and lets the native copy go.
- **The apps drawn by hand use it for the rest of themselves** (`Rest`): their
  settings, LOG's Timeline, QUESTS' Board, Calendar and Main
  quests. Closing the settings goes back to the hand-drawn app.
- **A client's TRAIN** (`ClientTrain`) is the page at `train?client=<id>`. In it
  `parent` is a stand-in that passes COACH's close on and swallows the store's
  own poke: a poke makes the page read storage again, which holds no rows here,
  and it emptied every type but `set` (2026-12-31).
- An app opening for the first time leaves the screen before it up until its
  first picture is drawn (`Ghost`).
- **It does not do:** video (so FORM stays a web page), copying words off a page,
  bold and lists while writing (ARC), number boxes answering the arrow keys.
- When a page looks wrong here, compare it with Chromium at the same size
  before changing the page.

## Settling two copies of a row

Run `records.js` itself: `Rec.merge([held])`, `Rec.merge([arrived])`, then take
`Rec._rows[id]`. To check any other way of doing it:

```
node tools/native-cases.js cases.json
```

2,000 pairs with the right answers, 416 of them joined from both sides.
**[TESTED]** `records.js` inside Jint: 2,000 of 2,000.

## A change here reaches native programs

Since native programs read these, a change to any of them says so in its commit
and is checked with `tools/native-cases.js`: the row's shape, `rowId`, `merge`
and FIELD TIMES in `records.js`; `enc`, the cloud path and the 64KB line in
`cloud.js`; the board rows `lifeos.board.tab`, `.std` and `.wide`.
