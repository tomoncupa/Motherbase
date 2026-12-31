STATUS strip.exe and STATUS.exe, STATUS small asks
Changed: the strip hides while STATUS's window shows and comes back when it is closed, minimised or ends (`Turns` and `Aside` in `native/Widget.cs`, `Turn` in `StatusApp.cs`). Ctrl+B with STATUS open writes the bullet in STATUS.
Why: Tom, 2026-12-31, on the two being on the screen together: "These 2 aren't allowed to show up on the same time like this".
Know: only the strip's window goes; the check, the overlay and desk time carry on. Half typed words stay in the box. Nothing is polled. Both programs must be from this build or later. A client's copy has no strip, so nothing changes there.
