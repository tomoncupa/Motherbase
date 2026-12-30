LOG 1.0.51, small asks
Changed: a ticked todo in What got done is edited where it stands (`doneHTML`, `saveDone`, `.gl`), on the PC and the phone. The lines now sort by the time they were ticked; the sort compared "HH:MM" as numbers and did nothing.
Why: Tom: "Clicking this should let me edit what's already on. Instead it's just letting me put in a new entry".
Know: `doneBy` holds `{key, date, day, kind, open, p}` now, not the payload alone; `doneRow` finds one by date and key. A Todoist todo's new words stay here, as before (its sync does not send text).
