Main Menu's own LOG (`desktop/native/Log.cs`), small asks. No exe built here; it goes with the next build.
Changed: Month keeps the end, or the same day, when the window's height changes. Day, Week and Year stay at the end when a line comes in there.
Why: Tom: "list view bounces me out of seeing the last date when I scroll". A window going from 900 to 1000 high while on today left Month 1203 short of the end.
Know: tested in a hidden copy on the PC, 400 days of 6 lines, heights 900 to 1400. Making the window shorter at the end of Year or Week still leaves the last lines below.
