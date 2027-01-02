SHARED, `todoist.js`, STATUS small asks
Changed: the Todoist sync makes no new row until live sync has caught up on
that device (`caughtUp`). It looks again after 10 s, three times at most, then
on its ordinary five-minute run. Ticks, dates and edits are not held.
Why: a device waking after hours had not yet heard of a task another device
filed, made the same `td-` row again from Todoist alone, and its newer stamp
won whole. Everything Todoist does not hold was lost, `here: 'status'`
included, so a task made in STATUS could vanish from STATUS again.
Know: found by merging two stores by hand, not watched on Tom's devices. Rows
already overwritten cannot be told apart and stay as they are.
