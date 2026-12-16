# LIVE SYNC — the second sync, beside the Google Sheet

The Google Sheet sync stays exactly as it is. This sits next to it and answers
the one thing the sheet is slow at.

| | Google Sheet | Live sync |
|---|---|---|
| How fast two devices agree | about a minute | about a second |
| Needs a sign-in | no | yes, Google |
| Works from a folder | yes | no |
| Carries photos | yes | no, see below |
| You can read it yourself | yes, it is a spreadsheet | no |

Both run at once and neither can hurt the other. Every row either one brings
in goes through the same door, and the newer edit wins per row and per field.
The worst the two can do to each other is deliver the same row twice, and the
second delivery changes nothing.

---

## What you do, once

**1. Make the project.**
Go to console.firebase.google.com, Add project, name it `motherbase`. Turn
Google Analytics off, you do not need it.

**2. Make the database.** This is the step that catches people.
In the left menu: Build, then Realtime Database, then Create Database. Pick the
region closest to Manila (Singapore). Start in **locked mode**. The rules come
next.

Until you have done this step, the config in step 5 comes out **without a
`databaseURL` line in it**, and pasting it will say so rather than half working.

**3. Paste the rules.**
On the Realtime Database page, Rules tab. Replace everything with this and
press Publish:

```json
{
  "rules": {
    "u": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        "rows": { ".indexOn": ["updated_at"] }
      }
    },
    "drop": {
      "coach": {
        ".read": "auth != null && auth.uid === 'PASTE_YOUR_UID_HERE'",
        "$from": {
          ".write": "auth != null && ($from === auth.uid || auth.uid === 'PASTE_YOUR_UID_HERE')",
          ".validate": "newData.hasChildren(['kind','at','data']) && newData.child('data').isString() && newData.child('data').val().length < 2000000"
        }
      }
    },
    "phone": {
      "$code": {
        ".read": "auth != null && root.child('u').child(auth.uid).child('phone').val() === $code",
        ".write": "$code.length >= 20",
        "$item": {
          ".validate": "newData.hasChildren(['k','v']) && newData.child('k').isString() && newData.child('k').val().length < 20 && ((newData.child('v').isString() && newData.child('v').val().length < 20000) || newData.child('v').isNumber())"
        }
      }
    }
  }
}
```

The `phone` half (2026-11-16) is YOUR IPHONE, below: an inbox your iPhone's
Shortcut posts into with no sign-in. Anyone holding the code may add to it,
only the account that keeps that same code at `u/<uid>/phone` may read it.

Your rows sit under your own account and nobody else can read or write them.
The `indexOn` line is what makes "what changed since last time" fast instead of
downloading everything every time. Without it the app will say so.

**Replace both `PASTE_YOUR_UID_HERE` with your own account id.** COACH,
Settings, COACH tab, "Your account id" has a COPY button once you are signed
in. Failing that: Firebase, Authentication, Users, the User UID column on your
own row. Nothing breaks if you skip this — the shelf below simply never
delivers anything, and everything else works.

The `drop` half is the coach shelf, and it is the only place in the database
two different people meet. It is written so the database itself, not the app,
is what keeps it honest: a signed-in person may write to `drop/coach/<their
own account>` and nowhere else, so nobody can overwrite or forge another
person's parcel, and nobody but the coach can read a single one of them or
clear the shelf. A parcel is capped at two million characters so nobody can
fill the allowance.

**4. Turn on Google sign-in.**
Build, Authentication, Get started, Google, enable, Save.

Then Authentication, Settings, Authorized domains, and make sure
`tomoncupa.github.io` is on the list. Add it if it is not.

**5. Copy the config.**
Project settings (the gear, top left), scroll to Your apps, click the web icon
`</>`, register the app with any nickname. It shows you a block that starts
`const firebaseConfig = {`. Copy the whole block.

**6. Nothing to paste any more.**
Since 2026-09-23 the config is built into `shared/cloud.js` (`BUILT_IN`), so
every device and every app starts with it. Pasting a block still works, and
wins, for a different project.

**7. Sign in.**
Press Sign in with Google. That is it. It says `Live as <your email>` when it
is working.

On any other device, phone or desktop program, only step 7.

---

## The coach shelf

Tom, 2026-09-23: *"We should put an upload to coach function in train."*

A client's rows live under their own account and no coach can read them. That
is the rule that makes the sync safe to hand to a client at all, and it did not
change. What changed is how a client's SEND TO COACH travels.

| | Before | Now |
|---|---|---|
| What the client presses | SEND TO COACH | SEND TO COACH |
| What it makes | a file, shared or downloaded | a parcel on the coach's shelf |
| What the client does next | sends the file to Tom somehow | nothing |
| What Tom does | asks for it, saves it, opens it | opens COACH |

Same gesture, and still a deliberate one: nothing leaves a client's phone until
that button is pressed. This is not a live feed off their phone, which was the
other way of doing it and was not chosen.

**The file has not gone.** A client opened from a folder, not signed in, with
no signal, or with the Firebase library blocked gets the file exactly as
before, and the message says a file was saved instead and why. Hard constraint
4: the upload degrades, it is never depended on.

**What COACH does with a parcel.** `SENDS` in COACH's header says how many are
waiting, and COACH looks once every time it opens. Pressing it takes every
parcel in, through the same `takeFile` the files always went through, so the
rows merge on `updated_at` like any other sync and a second send only adds what
is new. A parcel is cleared only after its rows are in. One that cannot be read
is left on the shelf rather than thrown away, because until COACH has taken it
that parcel is the only copy anywhere but the client's phone.

**A parcel is not where data lives.** It is a delivery, off the shelf as soon
as it lands. Rows live in the store, the way everything else does.

**Photos still do not travel this way.** A check-in is not sent over the shelf
yet, only a training log; the parcel cap and the reasons under "What it does
not do" are both why.

---

## Your iPhone

Tom, 2026-11-16: steps, location, screen time, "as automatic and as low
friction as possible", for him first and then for clients.

**What a phone can give, and what it cannot.** A web page cannot read any of
it. An iPhone Shortcut can read Apple Health (steps, sleep) and where the
phone is, and can note when a chosen app opens and closes, which stands in
for screen time in those apps. Apple's own Screen Time and Safari history
cannot leave the phone by any route without a Mac.

**How it travels.** Settings, DATA, LIVE SYNC, YOUR IPHONE, Connect your
iPhone makes a private code (kept at `u/<uid>/phone`) and shows it. The
Shortcut posts `{"k": ..., "v": ...}` to
`<databaseURL>/phone/<code>.json`, one plain web request, no sign-in.
`shared/phone.js`, in any signed-in page, claims each parcel and turns it
into rows: steps and sleep as STATUS readings (`ev`, marked `src: 'phone'`),
a place as a `pplace` row, an app's open spans as a `papp` row.

**Building the Shortcut, once** (Claude cannot: a Shortcut file must be signed
on a Mac). In the Shortcuts app, a new Shortcut named Motherbase Phone:

1. **Text**: paste your code. Rename its result Code.
2. **Find Health Samples**: Type Steps, Start Date is in the last 7 days,
   Group By Day, Sort by Start Date.
3. **Repeat with Each** over those samples, and inside it a **Text** of
   Repeat Item's Start Date (Custom format `yyyy-MM-dd`), a space, then
   Repeat Item's Value.
4. **Combine Text**: Repeat Results, with New Lines.
5. **Get Contents of URL**: the database address above followed by
   `/phone/`, the Code, then `.json`. Method POST, Request Body JSON, two Text
   fields: `k` = `steps`, `v` = the Combined Text.
6. Optional, where you are: **Get Current Location**, then a **Text** of its
   Latitude, a comma, its Longitude, then a second Get Contents of URL with
   `k` = `place` and `v` = that Text.

7. Optional, sleep (2026-12-03, `k` = `sleepmin`): **Find Health Samples**,
   Type Sleep Analysis, last 7 days, filters Value is not In Bed and Value is
   not Awake; **Repeat with Each**; inside, **Get Time Between Dates** from
   Repeat Item's Start Date to its End Date in Minutes, then a **Text** of
   Repeat Item's End Date (Custom `yyyy-MM-dd HH:mm`), a space, the minutes;
   **Combine Text** with New Lines; a third Get Contents of URL with `k` =
   `sleepmin`. Stretches add up per night; one ending at 6pm or later is the
   next morning's. Not watched on the iPhone.

**Or the ready-made one** (2026-12-16): `shared/Motherbase Phone.shortcut`,
opened on the iPhone, asks for the code once and holds steps and sleep (`k` =
`sleepspan`, lines `start|end|stage`). `tools/make-shortcut.py` builds it; an
iPhone needs it signed, so it went through HubSign (hubsign.routinehub.services,
form fields `shortcutName` and `shortcut`, the file as XML) with Tom's yes, and the signed copy was
unpacked and matched ours action for action. Never put a code in the file.
Not watched on the iPhone, so YOUR IPHONE does not offer it yet (`SHORTCUT`).

Then **Automation**, +, **Charger**, Is Connected, this Shortcut, **Run
Immediately**, Notify When Run off. Every time the phone goes on charge, the
week's steps come in.

Time in an app (optional, two automations per app): **App**, pick Instagram,
Is Opened, Run Immediately, one **Get Contents of URL** with `k` = `app`,
`v` = `Instagram open`. The same with Is Closed and `Instagram close`.

To hand it to clients, share the Shortcut as an iCloud link, turn the Text
in step 1 into an import question, and put the link in `SHORTCUT` at the
top of the YOUR IPHONE part of `shared/phone.js`.

**Not watched yet:** any of it on the iPhone, and the claim against the real
database (the smoke checks drive the reader without one). Health data is
locked while the phone is locked, so a run with the screen off may send
nothing until the next charge.

---

## What it does not do

**Photos do not go through it.** Anything over 64KB is left out: check-in
photos, photographed labels, pasted pictures on an ARC node. Those keep
travelling by backup and by the sheet. The settings row tells you how many were
left out once it has left any out.

This is on purpose. The free plan allows 1GB stored and 10GB a month down.
Everything except photos is roughly 10MB for the whole suite, which is nothing.
Photos alone would be most of the allowance, and they are the rows you least
want going over mobile data.

**It cannot sign in from a folder.** Google checks the web address a sign-in
came from, and a file opened from a folder has no address to check. So the
folder copy shows the live sync row and explains this instead of failing.

**The desktop programs open the hosted copy** since 2026-09-23, so they sign
in like any other device. A file named `use-folder-copy.txt` in `desktop/`
sends both back to the folder copy together. Untested: whether Google lets its
sign-in window open inside a program rather than a browser. If it refuses,
the programs keep the sheet sync, and that problem gets its own fix.

**Tom's desktop programs sign themselves in** (2026-12-01, Tom: "Remove
having to log in to motherbase. It has to be automatic"). Main Menu, STATUS,
SPEAK and Backup.exe ask OUTER HEAVEN on the same PC for its Motherbase
sign-in (`/api/motherbase/handoff`, `desktop/AutoSign.cs`) and hand it to
`Cloud.handoff`, which uses it only while that device is signed out, once per
record per tab. A copy given to someone else never asks. When OUTER HEAVEN
holds none, a program that is signed in hands its own to OUTER HEAVEN
(`/api/desk/mbconnect`), so one sign-in anywhere on the PC covers both. The phone and Chrome still
sign in by hand, since no https page can reach a program on the PC.

**It never puts an older copy over a newer one** (since 2026-09-30). A
device sends nothing until it has heard what the cloud holds, and then only
the rows the cloud lacks or holds older. A device that hears the cloud
holding an older copy than its own sends its own back.

**It checks itself once a day.** Each device compares the list of rows in the
cloud with its own, fetches any it is missing and sends any the cloud is
missing. The list is about a megabyte for a full history. The settings row
says when it brought rows back.

**It is off until you set it up.** An app with no config pasted makes no
network request from this at all. Clients get the file and never notice it.

---

## If something looks wrong

The LIVE SYNC row in Settings, DATA says what happened in plain words. The ones
worth knowing:

| It says | What to do |
|---|---|
| no databaseURL | Step 2. The database does not exist yet. |
| the database refused the read or write | Step 3. The rules are not the ones above. |
| the database needs its index | Step 3. The `indexOn` line is missing. |
| could not reach the Firebase library | No signal, or something is blocking it. Nothing is broken; it tries again next time the app opens. |
| This page was opened from a folder | Expected. Use the hosted copy. |
| Google says the browser or app may not be secure | You are in STATUS.exe or Main Menu.exe and Google refused the program. Tell Claude. |

Nothing here can lose data. A failed sync moves no boundary, so the same rows
simply go again next time.

---

## The status check on the iPhone, pushed

Tom, 2026-12-14: "I want push notifs, I want status to ask me what I'm up to
just like the PC version". An iPhone app added to the Home Screen (iOS 16.4
or later) can take Web Push with no Apple developer account. The phone half
is STATUS, Settings, TRACK, Send me a notification; the sender is
`tools/push-send.js`, run by GitHub Actions every ten minutes
(`.github/workflows/status-push.yml`). Nothing is a row: both halves live
beside the rows in the account's own space, so the rules above already cover
them.

| Where | What |
|---|---|
| `u/<uid>/vapid` | the account's push key pair, made by the first phone switched on |
| `u/<uid>/push/<k>` | one phone: `{sub, tz, at, sent}`, `k` from its push address |

When it sends: the PC check's own settings (`status.desk.min` to `desk.max`
minutes, between `desk.from` and `desk.to`), counted from the later of the
last check answered anywhere (`status.check.at`) and the last push; never
while he is at the PC with its timer on (today's `deskon` touched in the last
10 minutes). An unanswered push is followed by another a gap later. GitHub's
schedule can run late, so a push lands up to about 10 to 20 minutes after it
is due.

**The one thing to set up, once:** Firebase, the gear, Project settings,
Service accounts, Generate new private key. Then on GitHub, the Motherbase
repo, Settings, Secrets and variables, Actions, New repository secret, name
`FIREBASE_SA`, and paste the whole file. Never commit that file: it opens
every account in the database. Without it the workflow says so and sends
nothing. Actions, STATUS push, Run workflow with "Send one to every phone
now" ticked sends a test.

It serves every account with a phone switched on, so a client gets it the
same way. The logs are public and print counts only.
