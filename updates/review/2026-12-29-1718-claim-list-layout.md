REVIEW 1.0.13, small asks
Changed: the claim list on the left is drawn as designed again: left aligned, tight, with its for / mixed / against bars. PRACTISE's button row rule is now `.acts[data-b]`, not `[data-b]`.
Why: since 1.0.8 that rule also hit every claim in the list (they carry `data-b` too), centring the words, adding gaps and squeezing the bars to nothing. Seen while taking a screenshot for Tom.
Know: `data-b` is the claim's key in the list. Never style it bare.
