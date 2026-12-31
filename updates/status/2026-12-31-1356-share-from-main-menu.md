STATUS 1.0.155
Changed: a message `share:<date>:<tab>` or `share:weight:<tab>` opens the SHARE PICTURE panel. The weight picture is one function (`shareWeight`), used by its card and by the message.
Why: Main Menu draws Report and Today itself, and had left the three SHARE PICTURE buttons out.
Know: Main Menu's buttons are `SharePic` in `desktop/native/Report.cs`; closing the panel goes back to `<tab>`.
