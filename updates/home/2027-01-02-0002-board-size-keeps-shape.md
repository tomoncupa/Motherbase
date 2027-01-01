HOME 1.0.199 and Main Menu.exe source, small asks
Changed: a board size too big for the screen is made smaller in its own shape instead of taking the screen's (`SizeFor` in desktop/MenuApp.cs, `sizeWindow` in index.html). Only Wide fills.
Why: Tom picked one size on two monitors and the ratios differed.
Know: 3440 on a 3440 x 1440 screen is now 3325 x 1392, not the full width. MenuApp.cs needs a Main Menu build; none is in this commit.
