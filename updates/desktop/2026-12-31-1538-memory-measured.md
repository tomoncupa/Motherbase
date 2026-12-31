Main Menu, built with the memory fixes

Changed: "Can't open this offline" shows only after a press. Resting the pointer on the dock loads the page early, and that alone brought the message up. Main Menu.exe and Setup built from this source.
Why: the message came up with nothing pressed.
Know: measured in a hidden copy, 20 apps opened over and over. Most memory held fell from 1,820 to 1,557 MB, and 12 minutes after leaving them from 1,024 to 391 MB. The window stops for up to 0.43 s when memory is given back. Pages left in the last 20 seconds are not counted by `KEEP`, so 8 to 10 can be held.
