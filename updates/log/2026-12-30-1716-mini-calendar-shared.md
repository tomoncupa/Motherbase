LOG 1.0.52, mini calendar thread
Changed: `dayBox` is a few lines that hand the box to `UI.day` in `shared/ui.js`; the calendar and its CSS left this file. The side panel's small month (`.gmini`) stays.
Why: Tom wants the same mini calendar in every app, so there is one copy.
Know: no `.daybox` wrapper any more. `{blank: true}` replaced `{clear: true}`.
