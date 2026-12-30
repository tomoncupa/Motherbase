Main Menu.exe, the native big task
Changed: Tom's Main Menu opens on a native board (`native/Board.cs`, `native/Front.cs`), with no browser until an app or a sheet needs the page. `MenuApp.cs` starts the page on demand and lets it go after 10 minutes unseen. `build.ps1` builds it 64-bit with WPF and the rules engine inside, like SPEAK.
Why: Tom, 2026-12-28: "running like an actual EXE program ... Not just as a web service browser".
Know: `use-web-menu.txt` beside the exe puts the old one back. Clients keep the page. Drag to reorder the dock, and the dock's right-click menu, are only on the page. An iPhone parcel (`shared/phone.js`) waits for any signed-in page, so an open Main Menu no longer picks it up by itself.
