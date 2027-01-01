HOME 1.0.200 and Main Menu.exe source, small asks
Changed: 3440 pressed on a screen too small for it keeps the 3440 board, drawn to fit, until the window is another width (`Held` in desktop/MenuApp.cs, `Hold` in native/Front.cs and Board.cs, `sizedAt` in index.html).
Why: 1.0.199 made the window 2465 wide on Tom's 3840 x 1080 screen, and that width picked the 1920 board.
Know: needs a Main Menu build; PR 267 was built before this.
