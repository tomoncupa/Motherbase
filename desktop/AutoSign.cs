/* ══════════════ SIGNED IN WITHOUT ASKING ══════════════
   Tom, 2026-12-01: "Remove having to log in to motherbase. It has to be
   automatic." Google drops the desktop programs' sign-in now and then (first
   watched 2026-09-24, both programs signed out with nothing in the suite
   doing it), and the fix was always Settings, DATA, Sign in with Google.

   OUTER HEAVEN, on the same PC, already holds a sign-in to the same Firebase
   project (WRITE's Idea bullets, its Settings card) and hands it to ROOM's
   widgets at /api/motherbase/handoff (OUTER HEAVEN jobs/mbideas.py). This asks
   for the same record and gives it to the page's LIVE SYNC (shared/cloud.js,
   `Cloud.handoff`), which uses it only when this device is not signed in, so
   a sign-in that holds is never touched and the account stays the one that
   was signed in.

   Tom's copies only: a copy given to someone else (Hosted.Client) never asks,
   and has no OUTER HEAVEN to ask. Handed only to his own hosted address,
   never to another page the window lands on. The record is never logged or
   written to disk here; it lives in memory for the life of the program.

   The other way too: when OUTER HEAVEN holds no sign-in and this program
   does (signed in by hand once), the program hands its own to OUTER HEAVEN
   (/api/desk/mbconnect, the door WRITE's sign-in page uses), so whichever
   side is signed in signs in the other, and neither asks again.           */

using System;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

static class AutoSign
{
    const string ASK = "http://127.0.0.1:8777/api/motherbase/handoff";
    const string FEED = "http://127.0.0.1:8777/api/desk/mbconnect";
    const string MINE_JS = "(function(){try{var u=firebase.auth(firebase.app('motherbase')).currentUser;" +
        "return u&&u.refreshToken?JSON.stringify({refresh:u.refreshToken,uid:u.uid,email:u.email||''}):'';}catch(e){return '';}})()";
    const int TIMEOUT = 4000, AGAIN = 30 * 1000;

    public static void Attach(CoreWebView2 c, Action<string> log)
    {
        if (Hosted.Client) return;
        var ui = SynchronizationContext.Current;
        string got = null;          /* OUTER HEAVEN's answer, JSON */
        bool asking = false, feeding = false, fed = false;
        int tries = 0;   /* looks for this page's own sign-in, 20 s apart, 15 at most */
        DateTime last = DateTime.MinValue;

        Action give = () =>
        {
            if (got == null) return;
            string src = c.Source ?? "";
            if (!src.StartsWith(Hosted.MINE, StringComparison.OrdinalIgnoreCase)) return;
            c.ExecuteScriptAsync("(function(r){try{if(r&&r.ok&&r.user&&window.Cloud&&Cloud.handoff)Cloud.handoff(r.user);}catch(e){}})(" + got + ");");
        };
        Action ask = null, later = null;
        /* OUTER HEAVEN has none: hand it this page's own, once it is signed in */
        Action feed = () =>
        {
            if (got != null || fed || feeding) return;
            string src = c.Source ?? "";
            if (!src.StartsWith(Hosted.MINE, StringComparison.OrdinalIgnoreCase)) return;
            feeding = true;
            c.ExecuteScriptAsync(MINE_JS).ContinueWith(t =>
            {
                string j = null;
                try { j = t.IsFaulted ? null : t.Result; } catch { }
                /* the script's answer is a JSON string holding JSON */
                if (j == null || j.Length < 4 || j == "\"\"") { if (ui != null) ui.Post(_ => { feeding = false; if (++tries < 15) later(); }, null); return; }
                bool ok = Post(Unquote(j));
                Action after = () =>
                {
                    feeding = false;
                    if (!ok) { if (++tries < 15) later(); return; }
                    fed = true;
                    if (log != null) log("handed this program's Motherbase sign-in to OUTER HEAVEN");
                    last = DateTime.MinValue; ask();
                };
                if (ui != null) ui.Post(_ => after(), null); else after();
            });
        };
        later = () => Task.Delay(20000).ContinueWith(_ => { if (ui != null) ui.Post(__ => feed(), null); });
        ask = () =>
        {
            if (asking || got != null || (DateTime.UtcNow - last).TotalMilliseconds < AGAIN) return;
            asking = true; last = DateTime.UtcNow;
            Task.Run(() => Fetch()).ContinueWith(t =>
            {
                string r = t.IsFaulted ? null : t.Result;
                Action done = () =>
                {
                    asking = false;
                    if (r == null) { later(); return; }
                    got = r;
                    if (log != null) log("OUTER HEAVEN handed over the Motherbase sign-in");
                    give();
                };
                if (ui != null) ui.Post(_ => done(), null); else done();
            });
        };
        /* Every page the window opens gets it (cloud.js ignores it when signed
           in); OUTER HEAVEN not up yet is asked again, at most every 30 s. */
        c.NavigationCompleted += (s, e) => { if (!e.IsSuccess) return; if (got != null) give(); else ask(); };
        ask();
    }

    /* ExecuteScriptAsync hands back the string as JSON: undo that */
    static string Unquote(string s)
    {
        try { return new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<string>(s); }
        catch { return null; }
    }

    static bool Post(string body)
    {
        if (string.IsNullOrEmpty(body)) return false;
        try
        {
            var q = (HttpWebRequest)WebRequest.Create(FEED);
            q.Method = "POST"; q.ContentType = "application/json";
            q.Timeout = 30000; q.ReadWriteTimeout = 30000; q.Proxy = null;
            byte[] data = Encoding.UTF8.GetBytes(body);
            using (var w = q.GetRequestStream()) w.Write(data, 0, data.Length);
            using (var r = (HttpWebResponse)q.GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream(), Encoding.UTF8))
            {
                string s = rd.ReadToEnd();
                return s.IndexOf("\"ok\": true", StringComparison.Ordinal) >= 0 || s.IndexOf("\"ok\":true", StringComparison.Ordinal) >= 0;
            }
        }
        catch { return false; }
    }

    /* OUTER HEAVEN's answer when it holds a sign-in, else null. */
    static string Fetch()
    {
        try
        {
            var q = (HttpWebRequest)WebRequest.Create(ASK);
            q.Timeout = TIMEOUT; q.ReadWriteTimeout = TIMEOUT;
            q.Proxy = null;
            q.Headers["X-Room"] = "1";
            using (var r = (HttpWebResponse)q.GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream(), Encoding.UTF8))
            {
                string s = rd.ReadToEnd().Trim();
                if (!s.StartsWith("{") || s.IndexOf("\"ok\": true", StringComparison.Ordinal) < 0 && s.IndexOf("\"ok\":true", StringComparison.Ordinal) < 0) return null;
                return s;
            }
        }
        catch { return null; }
    }
}
