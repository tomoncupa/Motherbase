SHARED (`ui.js`), mini calendar thread
Changed: LOG's mini calendar is now the suite's. One listener in `ui.js` gives it to every `<input type="date">` in every app, and the box's own calendar mark takes the theme's colour. `UI.day(input, {span, pick})` adds shading or a call after a pick; `UI.openDay(input, anchor)` opens it from something else.
Why: Tom, asked if the other apps should have it: "Of course I want the same mini calendar."
Know: an app writes a plain date box and does nothing else. Clear shows unless the box is `required`. Touch screens keep the phone's own picker. The box is not wrapped; the calendar sits beside it only while open, class `mb-day`, a shadow root.
