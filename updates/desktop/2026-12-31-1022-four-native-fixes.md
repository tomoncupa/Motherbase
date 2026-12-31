MAIN MENU, checked on the PC with a copy of the real rows

Changed: a dock press before the rows are in is kept and opened (`early` in `Quests.cs` Go, `Board.cs`); `flex:1` in a column of no set height counts as its content (`Len.Bare`, `Css.cs` and `Lay.cs`); a flex column that neither grows nor shrinks is its own width, whatever is inside it (`Lay.cs`); BLOCK's Summary gives old days their empty lists back (`Block.cs`, BlockSee).
Why: early presses were lost; FORGE's Long/Short cards were twice too wide with rows over the totals; Summary threw on days that came through live sync without `d`.
Know: `readLog` in `shared/block.js` still takes the old setting's days as they are; the web page repairs them in `pullLog`. The built programs are not in this commit.
