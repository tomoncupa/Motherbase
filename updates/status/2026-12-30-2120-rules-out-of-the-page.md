STATUS 1.0.150, native Windows work

Changed: what Today says, the grade, the TDEE estimate and every save of a reading or a line moved out of the page into `shared/status.js` (`StatusBook`). Nothing on screen changes.
Why: Main Menu.exe is going to draw STATUS itself and must ask the same rules.
Know: the page reads them as before by name (the list under `const S`). A rule for Today, a grade or a line is changed in the shared file. Food, Money and Report still hold their own. 168 screens at two widths, and every row the presses saved, came out identical before and after.
