Main Menu
Changed: a page opened from a hand-drawn app is given the window's real size, so LOG no longer opens as a phone's page and draws twice. Page code called from C# goes through `Call`, not Jint's `Engine.Invoke` or `Construct`.
Why: those two run waiting promises there and then, in the middle of whatever was running, and LOG measured itself again half way through a draw.
Know: write `f.Call(self, new JsValue[] { e })`. `f.Call(self, e)` compiles and passes both as arguments with no `this`: every press got the wrong event.
