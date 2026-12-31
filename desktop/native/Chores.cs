/* ══════════════ what STATUS does unseen, native ══════════════
   Three jobs that ran only while a STATUS page was open somewhere:

     Todoist   shared/todoist.js, run as it is: tasks in, ticks and dates back,
               every five minutes and 8 s after a Todoist row changes
     guesses   a meal typed or photographed with no numbers goes to Claude
               (shared/food.js asks and writes, ..\FoodGuess.cs runs claude.exe)
     quests    a daily todo his own data answers is ticked (shared/tasks.js)

   Each has a thread of its own that sleeps until its time or a changed row,
   and an interpreter only while it has work, so nothing is held between runs.
   Never on a test copy: it holds the real Todoist key. `--chores <address>`
   is how a test stands in for Todoist.                                     */

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Jint;

class Chores
{
    const string TODOIST = "https://api.todoist.com/";
    /* what a page would have given todoist.js. The request is made there and
       then, on this thread, so the promise it hands back is already kept. */
    const string PAGE = @"
var navigator={},document={getElementById:function(){return null},addEventListener:function(){}},_err='';
function URLSearchParams(o){this.toString=function(){return Object.keys(o).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(o[k])}).join('&')}}
function fetch(u,o){var s=_http(o.method||'GET',String(u),o.headers.Authorization||'',o.headers['Content-Type']||'',o.body||''),t=_body();
 if(!s)return Promise.reject(new Error('net'));
 return Promise.resolve({status:s,ok:s>=200&&s<300,json:function(){return Promise.resolve(JSON.parse(t))}})}
function _go(){_ops=[];TodoistSync.run(true).catch(function(e){_err=String(e&&e.stack||e)})}
function _end(){var o=_ops;_ops=null;_run();return o.length?'{""kind"":""motherbase-write"",""by"":""status"",""t"":""'+new Date().toISOString()+'"",""ops"":['+o.join(',')+']}':''}";

    /* counting a day's lines for the home screen needs that whole day */
    const string DAY = "(function(){var was=Journal.publishNotes;Journal.publishNotes=function(d,src){_merge(_day(d||Day.today()));return was(d,src)}})();";
    static void Days(Rules r, Rows rows)
    {
        r.Give("_day", new Func<string, string>(d => r.Fresh(rows, new[] {
            new[] { "date = ? and type in ('note', 'tick')", d }, new[] { "type = 'note' and row like ?", "%\"due\":\"" + d + "\"%" } })));
        r.Run(DAY);
    }

    readonly string api;
    readonly Job todoist, guess, quests;
    volatile bool stop;
    string mark = "";      /* the newest Todoist row the last run knew of */

    public static Chores Start(string[] args)
    {
        int i = Array.IndexOf(args, "--chores");
        string at = i > -1 && i + 1 < args.Length ? args[i + 1] : "";
        if (at == "" && Array.IndexOf(args, "--dir") > -1) return null;
        return new Chores(at);
    }
    Chores(string at)
    {
        api = at == "" ? TODOIST : at;
        ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072;
        todoist = new Job("todoist", 10, 300, Todoist);
        guess = new Job("guesses", 12, Timeout.Infinite, Guess);
        quests = new Job("quests", 14, Timeout.Infinite, Quests);
    }
    /* told of every change, on any thread */
    public void Changed(HashSet<string> t)
    {
        if (stop) return;
        if (t == null || t.Contains("note")) todoist.Soon(8);
        if (t == null || t.Contains("meal") || t.Contains("shot")) guess.Soon(3);
        if (t == null || t.Overlaps(ANSWERS)) quests.Soon(5);
    }
    public void Stop() { stop = true; todoist.Stop(); guess.Stop(); quests.Stop(); }

    /* ── one job, one thread, asleep nearly always ── */
    class Job
    {
        readonly AutoResetEvent wake = new AutoResetEvent(false);
        readonly object gate = new object();
        readonly int every;
        DateTime due;
        volatile bool ended;
        bool told;
        /* work is told whether a change woke it, and says in how many seconds
           it wants another go, 0 for its usual */
        public Job(string name, int first, int seconds, Func<bool, int> work)
        {
            every = seconds; due = DateTime.UtcNow.AddSeconds(first);
            new Thread(() =>
            {
                while (!ended)
                {
                    TimeSpan left; bool go, why = false;
                    lock (gate)
                    {
                        left = due == DateTime.MaxValue ? Timeout.InfiniteTimeSpan : due - DateTime.UtcNow;
                        go = left != Timeout.InfiniteTimeSpan && left <= TimeSpan.Zero;
                        if (go) { due = Next(every); why = told; told = false; }
                    }
                    if (!go) { wake.WaitOne(left); continue; }
                    int again = 0;
                    try { again = work(why); }
                    catch (Exception x) { Native.Log(name + ": " + x); }
                    if (again > 0) lock (gate) due = Next(again);
                }
            }) { IsBackground = true, Name = name, Priority = ThreadPriority.BelowNormal }.Start();
        }
        static DateTime Next(int s) { return s < 1 ? DateTime.MaxValue : DateTime.UtcNow.AddSeconds(s); }
        /* the first of several changes starts the wait, never past the usual run */
        public void Soon(int s)
        {
            lock (gate) { DateTime at = Next(s); told = true; if (due > at) due = at; }
            wake.Set();
        }
        public void Stop() { ended = true; wake.Set(); }
    }

    /* the copy is whole and somebody is keeping it: acting for him on an old
       picture could bring back what he deleted */
    bool Ready(Rows rows)
    {
        if (!rows.Open() || rows.One("select v from meta where k = 'full'") != "1") return false;
        if (api != TODOIST) return true;
        Process[] p = Process.GetProcessesByName("Store");
        foreach (Process x in p) x.Dispose();
        return p.Length > 0;
    }

    /* ── Todoist ── */
    const string TD = "type = 'note' and key like 'td-%'";
    /* tasks Todoist has not got: typed here, or a subtask of one of its own.
       The comma or bracket matters: a row also keeps WHEN `done` changed (`ft`),
       a time starting with 1, and a bare "done":1 took those for finished. */
    const string OWN = "(type = 'note' and deleted = 0 and key not like 'td-%' and row like '%\"kind\":\"todo\"%' and row not like '%\"done\":1,%' and row not like '%\"done\":1}%')";
    int Todoist(bool told)
    {
        using (var rows = new Rows())
        {
            if (!Ready(rows)) return 60;
            Func<string> newest = () => rows.One("select max(updated_at) || count(*) from rows where (" + TD + ") or " + OWN);
            /* some other line changed, not one of Todoist's: its turn comes */
            if (told && newest() == mark) return 0;
            if (rows.One("select count(*) from rows where type = 'setting' and key = 'todoist.key' and deleted = 0 and row not like '%\"v\":\"\"%'") == "0") return 0;

            var r = new Rules("status", "day.js", "records.js", "journal.js", "tasks.js", "quests.js", "todoist.js");
            string body = "";
            r.Give("_http", new Func<string, string, string, string, string, double>((m, u, auth, kind, send) => Http(m, u, auth, kind, send, out body)));
            r.Give("_body", new Func<string>(() => body));
            Days(r, rows);
            r.Run(PAGE);
            r.Feed(rows, new[] { new[] { TD }, new[] { OWN }, new[] { "type = 'project'" }, new[] { "type = 'activity' and key like 'note-%'" },
                new[] { "type = 'setting' and (key like 'todoist.%' or key like 'status.%')" } });
            mark = newest();
            r.Call("_go");
            r.Run("0");   /* Jint runs what an await left waiting when a script ends, not a call */
            string err = r.Ask("TodoistSync.st.busy?'never finished':_err||TodoistSync.st.err").AsString();
            string file = r.Ask("_end()").AsString();
            if (file != "") Rules.Send(file);
            if (err != "" && err != "net") Native.Log("todoist: " + err);
            return 0;
        }
    }
    double Http(string method, string url, string auth, string kind, string send, out string body)
    {
        body = "";
        try
        {
            var q = (HttpWebRequest)WebRequest.Create(url.Replace(TODOIST, api));
            q.Method = method; q.Timeout = q.ReadWriteTimeout = 60000;
            q.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
            q.Headers["Authorization"] = auth;
            if (send != "")
            {
                byte[] b = Encoding.UTF8.GetBytes(send);
                q.ContentType = kind; q.ContentLength = b.Length;
                using (Stream s = q.GetRequestStream()) s.Write(b, 0, b.Length);
            }
            using (var a = (HttpWebResponse)q.GetResponse()) using (var s = new StreamReader(a.GetResponseStream(), Encoding.UTF8)) { body = s.ReadToEnd(); return (int)a.StatusCode; }
        }
        catch (WebException x)
        {
            using (var a = x.Response as HttpWebResponse) return a == null ? 0 : (int)a.StatusCode;
        }
        catch (IOException) { return 0; }
    }

    /* ── quests ── */
    static readonly string[] ANSWERS = { "note", "ev", "meal", "session", "set", "take", "tick", "field" };
    int Quests(bool told)
    {
        using (var rows = new Rows())
        {
            if (!Ready(rows)) return 60;
            const string OPEN = "type = 'note' and deleted = 0 and row like '%\"rep\":{%' and row not like '%\"done\":1,%' and row not like '%\"done\":1}%'";
            if (rows.One("select count(*) from rows where " + OPEN) == "0") return 0;
            var r = new Rules("status", "day.js", "records.js", "journal.js", "tasks.js");
            Days(r, rows);
            /* yesterday too: what was done late may still answer it */
            string from = DateTime.Now.AddDays(-1).ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture);
            r.Feed(rows, new[] { new[] { OPEN }, new[] { "date >= ? and type in ('note', 'ev', 'meal', 'session', 'set', 'take', 'tick')", from },
                new[] { "type in ('field', 'activity')" }, new[] { "type = 'setting' and key like 'status.%'" } });
            /* a tick recounts the todo's own day and the day it was done, from
               inside journal.js: have the whole of both before it does */
            r.Run("(function(){var was=Journal.tick;Journal.tick=function(d,k,o){_merge(_day(d));if(o&&o.day)_merge(_day(o.day));return was(d,k,o)}})();");
            r.Do("Tasks.run", "status");
            return 0;
        }
    }

    /* ── guesses ── */
    int Guess(bool told)
    {
        using (var rows = new Rows())
        {
            if (!Ready(rows)) return 60;
            if (rows.One("select count(*) from rows where type = 'meal' and deleted = 0 and row like '%\"gs\":\"wait\"%'") == "0") return 0;
            var r = new Rules("status", "day.js", "records.js", "food.js");
            r.Run("function _pics(){return Food.guess.waiting().map(function(r){return r.payload.shot||''}).filter(String).join('\\n')}" +
                "function _ask(){if(Rec.setting('status','countCal')===0)return '';var a=Food.guess.ask();return a?JSON.stringify({id:'g',prompt:a.prompt,images:a.images}):''}" +
                "function _back(t){var n=Food.guess.back(t),f=Rec.setting('status','guessFactor');if(f&&f.v>0)Food.guess.stamp(f.v);return n||''}");
            var all = new[] { new[] { "type in ('meal', 'food')" }, new[] { "type = 'setting' and key in ('status.countCal', 'status.guessFactor')" } };
            r.Feed(rows, all);
            foreach (string k in r.Ask("_pics()").AsString().Split('\n')) if (k != "") r.Feed(rows, new[] { new[] { "type = 'shot' and key = ?", k } });
            string ask = r.Ask("_ask()").AsString();
            if (ask == "") return 0;

            string said = null;
            using (var done = new ManualResetEvent(false))
            {
                FoodGuess.Ask(ask, Native.Log, s => { said = s; done.Set(); });
                done.WaitOne(TimeSpan.FromMinutes(9));
            }
            var a = said == null ? null : new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.DeserializeObject(said) as Dictionary<string, object>;
            if (a == null || !a.ContainsKey("text")) return 600;   /* signed out, or no line: later, not every minute */
            r.Feed(rows, all);                                     /* he may have typed the numbers meanwhile */
            return r.Do("_back", Convert.ToString(a["text"])) == "" ? 600 : 5;
        }
    }
}
