SHARED, for CHECK IN 1.0.19
Changed: `Rec.files` in records.js: put, get, del, names, clear. Whole files by name in a database of their own (`motherbase-files`), read one at a time. `Rec.clear` empties it; the demo wipes its own (skins.js). One new smoke check.
Why: a full-size photo as a row would be read into memory on every open and written into every backup.
Know: this device only, never synced or backed up. Name a file `<type>|...` so clearing that type takes it.
