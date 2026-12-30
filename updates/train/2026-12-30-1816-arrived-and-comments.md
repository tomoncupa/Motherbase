COACH 1.0.46 and TRAIN 1.0.117, arrived, and their comments
Changed: TRAIN posts `got@c-<pid>` to the coach's tray once a program is loaded (`TRAIN.sayGot`); COACH takes it by itself (`takeGot`) and the client's card says "arrived" or "not in their TRAIN yet" (`sentLine`). RECENT SESSIONS shows set comments and the day's comment.
Why: a program sat unread while COACH said it went, and Tom asked where a client's notes are.
Know: `got` parcels are not Sends and are never counted; an older COACH shows one as a Send it cannot read and leaves it. Tested both ways in Chromium with a stand-in database, not on a client's phone.
