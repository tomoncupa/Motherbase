CAL 1.0.2, LOG 1.0.64
Changed: Trained is on to begin with in CAL (HOME's card is unchanged); the phone's month names the muscle groups in each day's square; entries and ideas can go on a day to come, in CAL and in LOG's phone box; Month starts from a bigger text size where it fits; today's number reads again when it stands in the month beside.
Why: Tom: "I want to see what muscle group I trained in calendar view", "let me put bullets on future dates", "dynamic font adjustment". Trained had gone off when the calendar left LOG.
Know: `CalBook.myOn` answers for CAL, `CalBook.on` for a card. `LogBook.trainedDay` no longer reads LOG's old `calHide`. Not tried on the iPhone.
Speed: the sets are read once the month is on screen (`opened`), never before `Rec.ready`, which would wait for them. With 13,000 made-up sets ready went from about 700 ms to 60.
