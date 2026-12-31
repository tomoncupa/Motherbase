MAIN MENU, native pages

Changed: `Lay.cs` line breaking. Words that may not wrap (LOG's times) now take the word they touch down to the next line with them.
Why: in LOG's Timeline 17 times ran out of their column over the next day. Chromium breaks the line before the word.
Know: measured against Chromium at 1920 on the same rows, 146 of 146 pieces of the Timeline now sit in the same place, and the other apps did not move.
