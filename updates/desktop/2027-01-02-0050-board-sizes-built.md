Desktop, Main Menu and Setup built with the board sizes of HOME 1.0.199
Changed: `Main Menu.exe` and the dated Setup, built from `SizeFor` as it is on main. No source changed.
Why: a board size keeps its shape on every monitor, and the fix had never been compiled.
Know: measured in an unseen test copy on a 3840 x 1080 screen (work area 3840 x 1032), by the frame Windows draws: Small 1280 x 800, 1920 is 1835 x 1032, 3440 is 2465 x 1032, Wide fills; the same from a window, maximised and the right edge. For a 3440 x 1440 screen only the program's own sum was read, 3325 x 1392. On the 3840 x 1080 screen the 3440 size is under 2880 wide, so the window wears the 1920 board and its button says 1920.
