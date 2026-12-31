/* ══════════════ STORE ══════════════
   Tom, 2026-12-24: Motherbase goes native on his PC, "Everything, apps
   included". This is the first piece: the one program that holds a copy of
   every row on the PC and keeps it live, with no browser. ROOM and every
   native app after it read that copy. NATIVE.md is the contract.

   It listens to LIVE SYNC over one plain web request that stays open: the
   database sends each change as it happens, so nothing here asks on a timer.
   Rows land in %LOCALAPPDATA%\Motherbase\rows.db, a SQLite file, through the
   SQLite that is part of Windows. After each write it rewrites changed.json
   beside it, which is what a reader watches.

   It is also the one writer. A native program drops a small file in writes\
   (NATIVE.md, Changing a row); the change is made here by records.js, kept,
   and sent up as shared/cloud.js would: never before the cloud has answered,
   never over a copy the same age or newer. Nothing else is ever sent.

   Two copies of one row are settled, and a change is made, by shared/records.js itself, run in Jint,
   a JavaScript interpreter. It is loaded only when a row that is already here
   arrives changed, and let go two minutes later.

       Store.exe                    run, one at a time, unseen
       Store.exe --quit             close the one that is running
       Store.exe --export <file>    every row held, as a backup file any app
                                    can restore. No sign-in and no waiting:
                                    it reads rows.db
       Store.exe --compare <file>   this copy against a nightly backup file;
                                    the answer goes to compare.txt beside
                                    rows.db, counts and row ids, no contents
       Store.exe --cases <file>     the merge cases of tools/native-cases.js

   Windows starts it at sign-in: install-store-task.ps1.

   It runs from a copy of itself, bin\Store.exe beside rows.db, because
   Windows locks a program that is running and a git pull could then never
   replace this one. The copy watches the file it came from: a new build
   there is started, closes the old one and takes its place. Tom, 2026-12-26:
   "Moving forward I dont want to have to manually do this step".

   Once a day after 4am it saves every row to Documents\Backups\Motherbase
   store, the last 14 kept, in the nightly backup's own format. Rows over
   64 KB (photos, recordings) are never in the cloud, so they are not in it:
   Backup.exe stays the copy that has those.

   For tests: --dir, --db, --token, --handoff, --shared, --backups point it
   elsewhere, and --here runs it where it stands.

   Sign-in: OUTER HEAVEN's record, the same hand-off AutoSign.cs uses. Its
   refresh token is kept with Windows' own protection (DPAPI) in signin.bin
   and is never logged.

   Written for the C# 5 compiler inside Windows, like every file here.     */

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using Jint;

static class Store
{
    /* the suite's own project, the same two public values as BUILT_IN in shared/cloud.js */
    const string KEY = "AIzaSyALSSt8W3N_Wlj6t54K7sMcCQ7rZz20E_g";
    static string dbUrl = "https://motherbase-96011-default-rtdb.asia-southeast1.firebasedatabase.app";
    static string tokenUrl = "https://securetoken.googleapis.com/v1/token";
    static string handoffUrl = "http://127.0.0.1:8777/api/motherbase/handoff";
    public static string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Motherbase");
    public static string Shared = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "shared"));

    static string backups;
    /* a test copy keeps its backups to itself */
    public static string Backups
    {
        get
        {
            if (backups != null) return backups;
            string real = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Motherbase");
            return Dir != real ? Path.Combine(Dir, "backups")
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Backups", "Motherbase store");
        }
    }

    const int QUIET = 90 * 1000;          /* the database speaks every 30 s; past this the line is dead */
    const int LOOK_DAYS = 2;              /* shared/cloud.js, LOOK: a phone with no signal sends late */
    const double CHECK_HOURS = 20;        /* shared/cloud.js, CHECK_GAP */
    /* A device signed out for days sends its old edits when it is back, stamped
       before the two-day window, and the daily check sees ids, not times. On
       2026-12-25 the desktop programs' store held 198 rows older than the cloud
       for that reason or one like it. Everything, about 25 MB, once a week. */
    const double WHOLE_DAYS = 7;
    const int FETCH = 300;                /* shared/cloud.js, FETCH */
    const int OLD_TICK_DAYS = 795;        /* shared/cloud.js, OLD */
    static readonly int[] WAITS = { 5, 15, 30, 60, 120, 300, 900, 1800 };   /* seconds, after each failure in a row */

    static readonly AutoResetEvent wake = new AutoResetEvent(false);
    static Db db;
    static Merge merge;
    static string idToken, uid;
    static DateTime tokenEnds = DateTime.MinValue;

    static int Main(string[] args)
    {
        AppDomain.CurrentDomain.AssemblyResolve += Inside;
        string compare = null, cases = null, export = null, from = null;
        bool quit = false, here = false;
        for (int i = 0; i < args.Length; i++)
        {
            string a = args[i], v = i + 1 < args.Length ? args[i + 1] : null;
            if (a == "--quit") quit = true;
            else if (a == "--here") here = true;
            else if (v == null) continue;
            else if (a == "--compare") { compare = v; i++; }
            else if (a == "--cases") { cases = v; i++; }
            else if (a == "--export") { export = v; i++; }
            else if (a == "--from") { from = v; i++; }
            else if (a == "--backups") { backups = v; i++; }
            else if (a == "--dir") { Dir = v; i++; }
            else if (a == "--db") { dbUrl = v.TrimEnd('/'); i++; }
            else if (a == "--token") { tokenUrl = v; i++; }
            else if (a == "--handoff") { handoffUrl = v; i++; }
            else if (a == "--shared") { Shared = v; i++; }
        }
        try { Directory.CreateDirectory(Dir); } catch { }

        if (cases != null) return Merge.Cases(cases);
        if (compare != null) return Compare.Run(compare);

        if (export != null) return Save.Export(export);

        /* one per folder, so a test copy never stops his real one */
        string name = "Motherbase.Store." + Hash(Dir.ToLowerInvariant()).ToString("x16");
        if (quit) { using (var stop = Stop(name)) stop.Set(); return 0; }
        if (from == null && !here) return MoveIn(name, args);

        using (var one = new Mutex(false, name))
        using (var stop = Stop(name))
        {
            if (!Mine(one, 5000)) return 0;
            /* a game always comes first */
            try { Process.GetCurrentProcess().PriorityClass = ProcessPriorityClass.BelowNormal; } catch { }
            /* the compiler inside Windows marks no target version, and without one .NET still offers old TLS */
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072;
            ServicePointManager.DefaultConnectionLimit = 6;
            ServicePointManager.Expect100Continue = false;
            NetworkChange.NetworkAddressChanged += (s, e) => wake.Set();
            var t = new Thread(Loop);
            t.IsBackground = true;
            t.Start();
            using (from == null ? null : WatchFor(from))
                stop.WaitOne();
            lock (Db.Gate)
            {
                if (db != null)
                {
                    try { State("closed", ""); } catch (Exception ex) { Log("closing: " + ex.Message); }
                    db.Close();
                }
            }
            Log("closed");
            one.ReleaseMutex();
        }
        return 0;
    }

    static EventWaitHandle Stop(string name) { return new EventWaitHandle(false, EventResetMode.ManualReset, name + ".quit"); }
    /* a Store that was ended rather than closed leaves its claim behind, and that is not a claim */
    static bool Mine(Mutex m, int ms) { try { return m.WaitOne(ms); } catch (AbandonedMutexException) { return true; } }

    /* ── living in bin\ ── */
    static int MoveIn(string name, string[] args)
    {
        string me = Assembly.GetExecutingAssembly().Location, home = Path.Combine(Dir, "bin", "Store.exe");
        try
        {
            using (var one = new Mutex(false, name))
            using (var stop = Stop(name))
            {
                bool free = Mine(one, 0);
                if (!free)
                {
                    if (SameFile(me, home)) return 0;   /* this very build is running */
                    stop.Set();
                    if (!Mine(one, 20000)) { Log("the running copy did not close, so it stays"); return 1; }
                }
                stop.Reset();
                Directory.CreateDirectory(Path.GetDirectoryName(home));
                /* the old process lets go of its file a moment after its claim */
                for (int i = 0; !SameFile(me, home); i++)
                {
                    try { File.Copy(me, home, true); }
                    catch (IOException) { if (i == 20) throw; Thread.Sleep(250); }
                    catch (UnauthorizedAccessException) { if (i == 20) throw; Thread.Sleep(250); }
                }
                one.ReleaseMutex();
            }
        }
        catch (Exception ex)
        {
            /* whatever is in bin\ is still a working Store, so it is started all the same */
            Log("could not move in: " + ex.GetType().Name + ": " + ex.Message);
            if (!File.Exists(home)) return 1;
        }
        var b = new StringBuilder();
        foreach (string a in args) b.Append(Arg(a)).Append(' ');
        b.Append("--from ").Append(Arg(me));
        if (System.Array.IndexOf(args, "--shared") < 0) b.Append(" --shared ").Append(Arg(Shared));
        Process.Start(new ProcessStartInfo(home, b.ToString()) { UseShellExecute = false, WorkingDirectory = Dir });
        return 0;
    }
    static string Arg(string a) { return "\"" + a.TrimEnd('\\') + "\""; }

    static bool SameFile(string a, string b)
    {
        try
        {
            var x = new FileInfo(a); var y = new FileInfo(b);
            if (!x.Exists || !y.Exists || x.Length != y.Length) return false;
            byte[] p = File.ReadAllBytes(a), q = File.ReadAllBytes(b);
            for (int i = 0; i < p.Length; i++) if (p[i] != q[i]) return false;
            return true;
        }
        catch { return false; }
    }

    /* A new build where this one came from. Windows says when the file
       changes; it is looked at once it has been still for 20 seconds. */
    static FileSystemWatcher WatchFor(string from)
    {
        try
        {
            string me = Assembly.GetExecutingAssembly().Location;
            var settle = new Timer(_ =>
            {
                if (!File.Exists(from) || SameFile(from, me)) return;
                try
                {
                    Log("a new build is here");
                    var a = new List<string>(Environment.GetCommandLineArgs());
                    a.RemoveAt(0);
                    int i = a.IndexOf("--from"); if (i >= 0) a.RemoveRange(i, 2);
                    var b = new StringBuilder();
                    foreach (string x in a) b.Append(Arg(x)).Append(' ');
                    Process.Start(new ProcessStartInfo(from, b.ToString()) { UseShellExecute = false, WorkingDirectory = Dir });
                }
                /* half a file, or one that is not a program: the next change tries again */
                catch (Exception ex) { Log("the new build would not start: " + ex.Message); }
            });
            var w = new FileSystemWatcher(Path.GetDirectoryName(from), Path.GetFileName(from));
            FileSystemEventHandler say = (s, e) => settle.Change(20000, Timeout.Infinite);
            w.Changed += say; w.Created += say;
            w.Renamed += (s, e) => settle.Change(20000, Timeout.Infinite);
            w.EnableRaisingEvents = true;
            settleHeld = settle;
            return w;
        }
        catch (Exception ex) { Log("will not see new builds: " + ex.Message); return null; }
    }
    public static Timer settleHeld;   /* a timer nobody holds is collected */

    /* Jint and what it needs are inside the exe. Asked for by name alone,
       because the pieces name each other at versions a few numbers apart. */
    static Assembly Inside(object sender, ResolveEventArgs e)
    {
        string file = new AssemblyName(e.Name).Name + ".dll";
        foreach (Assembly a in AppDomain.CurrentDomain.GetAssemblies())
            if (a.GetName().Name + ".dll" == file) return a;
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream(file))
        {
            if (s == null) return null;
            var b = new byte[s.Length];
            int at = 0, n;
            while (at < b.Length && (n = s.Read(b, at, b.Length - at)) > 0) at += n;
            return Assembly.Load(b);
        }
    }

    /* ── the loop: listen until the line ends, wait longer after each failure ── */
    static void Loop()
    {
        try { db = new Db(Path.Combine(Dir, "rows.db"), true); }
        catch (Exception ex) { Log("the store would not open: " + ex.Message); Environment.Exit(1); }
        merge = new Merge();
        Post.Start();
        Writes.Start();   /* before the cloud is heard, so a change that waited keeps its own time */
        State("offline", "starting");   /* and so "at" is always this run's, even after a kill */
        Log("started, " + db.One("select count(*) from rows") + " rows held");
        int bad = 0;
        while (true)
        {
            bool heard = false, signedOut = false;
            string why = "";
            DateTime began = DateTime.UtcNow;
            try
            {
                string no = SignIn();
                if (no != null) { signedOut = true; why = no; }
                else { why = Listen(ref heard); }
            }
            catch (WebException ex) { why = Said(ex); if (Status(ex) == 401 || Status(ex) == 403) idToken = null; }
            catch (IOException ex) { why = ex.Message; }
            catch (FormatException ex) { why = "an answer that did not read: " + ex.Message; }
            catch (Exception ex) { why = ex.GetType().Name + ": " + ex.Message; }
            merge.Drop();
            if (heard) bad = 0;
            if (why == "again")
            {
                /* the hourly sign-in, say. One that ends at once is a failure, or this would spin */
                if ((DateTime.UtcNow - began).TotalSeconds > 10) continue;
                why = "the line ended as soon as it began";
            }
            if (bad == 0 || bad == WAITS.Length - 1) Log("not live: " + why);
            State(signedOut ? "signed out" : "offline", why);
            wake.Reset();
            wake.WaitOne(WAITS[Math.Min(bad, WAITS.Length - 1)] * 1000);
            bad++;
        }
    }

    static void State(string s, string why)
    {
        lock (Db.Gate)
        {
            if (db.Meta("state") == s && db.Meta("why") == (why ?? "")) return;
            db.Meta("state", s); db.Meta("why", why ?? ""); db.Meta("at", Now());
        }
        Changed(null);
    }

    /* ── signing in ── null when signed in, else why not */
    static string SignIn()
    {
        if (idToken != null && DateTime.UtcNow < tokenEnds) return null;
        idToken = null;
        string held = Secret.Read();
        for (int go = held == null ? 1 : 0; go < 2; go++)
        {
            string refresh = held;
            if (go == 1)
            {
                refresh = Handoff();
                if (refresh == null) return "OUTER HEAVEN has no Motherbase sign-in to hand over";
                if (refresh == held) return "Google refused the sign-in OUTER HEAVEN holds";
            }
            string body;
            try
            {
                HttpWebRequest q = Ask(tokenUrl + "?key=" + KEY, 30000);
                q.Method = "POST";
                q.ContentType = "application/x-www-form-urlencoded";
                byte[] b = Encoding.ASCII.GetBytes("grant_type=refresh_token&refresh_token=" + Uri.EscapeDataString(refresh));
                using (Stream w = q.GetRequestStream()) w.Write(b, 0, b.Length);
                body = Text(q);
            }
            catch (WebException ex)
            {
                /* 400 is Google ending this sign-in; anything else is the network */
                if (Status(ex) != 400) throw;
                Log("Google ended the sign-in held here");
                Secret.Drop();
                continue;
            }
            var j = Json.Members(body);
            string who = Json.Str(j, "user_id"), tok = Json.Str(j, "id_token"), next = Json.Str(j, "refresh_token");
            if (string.IsNullOrEmpty(who) || string.IsNullOrEmpty(tok)) return "Google answered without a sign-in";
            /* one account's rows, never two in one file */
            lock (Db.Gate)
            {
                string mine = db.Meta("uid");
                if (mine != "" && mine != who) return "signed in as another account than the rows held here";
                if (mine == "") db.Meta("uid", who);
            }
            int secs;
            if (!int.TryParse(Json.Str(j, "expires_in"), out secs)) secs = 3600;
            uid = who; idToken = tok;
            tokenEnds = DateTime.UtcNow.AddSeconds(Math.Max(60, secs - 120));
            if (!string.IsNullOrEmpty(next) && next != held) Secret.Write(next);
            return null;
        }
        return "Google refused every sign-in on this PC";
    }

    static string Handoff()
    {
        try
        {
            HttpWebRequest q = Ask(handoffUrl, 4000);
            q.Proxy = null;
            q.Headers["X-Room"] = "1";
            var top = Json.Members(Text(q));
            string user;
            if (!top.TryGetValue("user", out user) || !user.StartsWith("{")) return null;
            var u = Json.Members(user);
            string tm;
            if (Json.Str(u, "apiKey") != KEY || !u.TryGetValue("stsTokenManager", out tm) || !tm.StartsWith("{")) return null;
            string r = Json.Str(Json.Members(tm), "refreshToken");
            return string.IsNullOrEmpty(r) ? null : r;
        }
        catch { return null; }
    }

    /* ── one listen ──
       Returns why it ended: "again" to go straight back, else the reason. */
    static string Listen(ref bool heard)
    {
        bool full;
        string from = "";
        lock (Db.Gate)
        {
            full = db.Meta("full") == "1";
            if (full && !Past("whole", WHOLE_DAYS * 24))
            {
                string top = db.One("select max(updated_at) from rows where updated_at <= ?", Iso(DateTime.UtcNow.AddDays(1)));
                DateTime t;
                if (DateTime.TryParse(top, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out t))
                    from = Iso(t.AddDays(-LOOK_DAYS));
            }
        }
        HttpWebRequest q = Ask(Rows("orderBy=%22updated_at%22" + (from == "" ? "" : "&startAt=%22" + Uri.EscapeDataString(from) + "%22")), QUIET);
        q.Accept = "text/event-stream";
        q.KeepAlive = false;
        try
        {
            using (var r = (HttpWebResponse)q.GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream(), new UTF8Encoding(false), false, 32 * 1024))
            {
                var s = new Json(rd);
                bool first = true;
                while (true)
                {
                    /* "event: <name>", then "data: <json>", then an empty line */
                    string line = s.Line();
                    if (line == null) return first ? "the database closed the line" : "again";
                    if (!line.StartsWith("event:")) continue;
                    string ev = line.Substring(6).Trim();
                    s.Take("data:");
                    if (ev == "put" || ev == "patch")
                    {
                        var got = new Batch(first && !full);
                        bool odd = Event(s, got);
                        got.Flush();
                        if (first)
                        {
                            first = false; heard = true;
                            lock (Db.Gate) { db.Meta("full", "1"); if (from == "") db.Meta("whole", Now()); }
                            if (from == "") { db.Tidy(); Log((full ? "weekly read of everything, changed here: " : "first copy: ") + got.Took + " rows"); }
                            live = true;
                            State("live", "");
                            got.Tell(true);
                            Writes.Ring(); Post.Ring();
                            GC.Collect();
                            if (Past("checked", CHECK_HOURS)) DailyCheck();
                            if (!Late()) return "again";
                            Save.Daily();
                            Heavy.Fill();
                        }
                        else got.Tell(false);
                        /* a write inside a row, not a whole one: read the window again */
                        if (odd) return "again";
                        merge.DropLater();
                    }
                    else if (ev == "auth_revoked") { idToken = null; return "again"; }
                    else if (ev == "cancel") { idToken = null; return "the database refused the read"; }
                    /* keep-alive: its data is null and nothing is due */
                }
            }
        }
        finally { live = false; try { q.Abort(); } catch { } }
    }
    /* the cloud has answered and is being heard: only then does anything go up */
    static volatile bool live;

    /* One event's {"path": ..., "data": ...}, read as it comes so that the
       first copy, tens of megabytes on one line, is never held whole. */
    static bool Event(Json s, Batch got)
    {
        string path = null;
        bool odd = false;
        s.Object(k =>
        {
            if (k == "path") { path = s.String(); return; }
            if (k != "data" || path == null) { s.Raw(); return; }
            if (path == "/")
            {
                if (s.Peek() != '{') { s.Raw(); return; }
                s.Object(row => { string raw = s.Raw(); if (row.IndexOf('/') >= 0) odd = true; else got.Add(raw); });
            }
            else if (path.IndexOf('/', 1) < 0) got.Add(s.Raw());
            else { s.Raw(); odd = true; }
        });
        return odd;
    }

    /* Rows on their way in, a thousand to a write. */
    class Batch
    {
        readonly List<Row> rows = new List<Row>();
        readonly HashSet<string> types = new HashSet<string>();
        readonly bool quiet;
        public int Took;
        public Batch(bool quiet) { this.quiet = quiet; }
        public void Add(string raw)
        {
            /* null is a row leaving the window, never a deletion */
            if (raw.Length == 0 || raw[0] != '{') return;
            Row r = Row.Read(raw);
            if (r == null) return;
            rows.Add(r);
            if (rows.Count >= 1000) Flush();
        }
        public void Flush()
        {
            if (rows.Count == 0) return;
            lock (Db.Gate)
            {
                db.Run("begin immediate");
                try
                {
                    foreach (Row r in rows) if (db.Take(r, merge)) { Took++; types.Add(r.Type); }
                    db.Run("commit");
                }
                catch { try { db.Run("rollback"); } catch { } throw; }
            }
            rows.Clear();
        }
        public void Tell(bool always)
        {
            if (db.Owed) { db.Owed = false; Writes.Ring(); }
            if (Took == 0 && !always) return;
            Changed(quiet ? null : types);
        }
    }

    public static string Meta(string k) { lock (Db.Gate) return db.Meta(k); }
    public static void Meta(string k, string v) { lock (Db.Gate) db.Meta(k, v); }
    public static void Tell(HashSet<string> types) { Changed(types); }
    /* kept when it is newer than the one here, and never sent */
    public static bool Settle(Row r)
    {
        lock (Db.Gate)
        {
            string held = db.One("select updated_at from rows where id = ?", r.Id);
            if (held != "" && string.CompareOrdinal(held, r.At) >= 0) return false;
            db.Keep(r, null);
            return true;
        }
    }

    /* ── once a day: any row the cloud has and this copy lacks ──
       shared/cloud.js `check`, the half that brings rows down. */
    static void DailyCheck()
    {
        try
        {
            var want = new List<string>();
            int there = 0;
            HttpWebRequest q = Ask(Rows("shallow=true"), QUIET);
            using (var r = (HttpWebResponse)q.GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream(), Encoding.UTF8))
            {
                var s = new Json(rd);
                if (s.Peek() == '{')
                    s.Object(k =>
                    {
                        s.Raw(); there++;
                        string id = Unescape(k);
                        if (Leave(id)) return;
                        lock (Db.Gate) if (db.One("select 1 from rows where id = ?", id) == "") want.Add(k);
                    });
            }
            int live;
            Batch got = Fetch(want, out live);
            lock (Db.Gate)
            {
                db.Meta("checked", Now());
                /* too big a loss to fetch one by one: the next listen reads everything */
                if (want.Count > FETCH && live > 0) db.Meta("full", "0");
            }
            Log("daily check: the cloud holds " + there + ", missing here " + want.Count + ", brought back " + got.Took);
        }
        catch (WebException ex) { Log("daily check did not finish: " + Said(ex)); }
        catch (IOException ex) { Log("daily check did not finish: " + ex.Message); }
    }
    /* The first FETCH of these rows, one by one. `live` is how many are not deletions. */
    static Batch Fetch(List<string> keys, out int live)
    {
        var got = new Batch(false);
        live = 0;
        for (int i = 0; i < keys.Count && i < FETCH; i++)
        {
            string raw = Text(Ask(dbUrl + "/u/" + uid + "/rows/" + Uri.EscapeDataString(keys[i]) + ".json?auth=" + idToken, 30000)).Trim();
            if (raw.StartsWith("{") && raw.IndexOf("\"deleted\":true", StringComparison.Ordinal) < 0) live++;
            got.Add(raw);
        }
        got.Flush();
        got.Tell(false);
        return got;
    }

    /* ── rows sent late (NATIVE.md) ──
       A device back after days leaves a note naming the old rows it just sent,
       which the two-day window never shows. Read on every listen, so within the
       hour. False when there are too many to fetch: everything is read again. */
    static bool Late()
    {
        try
        {
            long now = Ms(DateTime.UtcNow), done;
            if (!long.TryParse(db.Meta("late"), out done) || done > now + 86400000L) done = now;
            long top = done;
            var want = new HashSet<string>(StringComparer.Ordinal);
            string url = dbUrl + "/u/" + uid + "/late.json?orderBy=%22$key%22&startAt=%22" + (done - LOOK_DAYS * 86400000L) + "%22&auth=" + idToken;
            using (var r = (HttpWebResponse)Ask(url, QUIET).GetResponse())
            using (var rd = new StreamReader(r.GetResponseStream(), Encoding.UTF8))
            {
                var s = new Json(rd);
                if (s.Peek() == '{')
                    s.Object(note =>
                    {
                        long t;
                        if (long.TryParse(note.Split('-')[0], out t) && t > top && t <= now + 86400000L) top = t;
                        if (s.Peek() != '{') { s.Raw(); return; }
                        s.Object(k =>
                        {
                            string at = s.String(), id = Unescape(k);
                            string have; lock (Db.Gate) have = db.One("select updated_at from rows where id = ?", id);
                            if (have == "" ? !Leave(id) : string.CompareOrdinal(have, at) < 0) want.Add(k);
                        });
                    });
            }
            if (want.Count > FETCH)
            {
                db.Meta("late", top.ToString()); db.Meta("whole", "");
                Log("sent late by another device: " + want.Count + " rows, reading everything");
                return false;
            }
            int live;
            if (want.Count > 0) Log("sent late by another device: " + want.Count + " rows, changed here " + Fetch(new List<string>(want), out live).Took);
            db.Meta("late", top.ToString());
        }
        catch (WebException ex) { Log("late rows were not read: " + Said(ex)); }
        catch (IOException ex) { Log("late rows were not read: " + ex.Message); }
        return true;
    }
    static long Ms(DateTime utc) { return (utc.Ticks - 621355968000000000L) / 10000; }
    static bool Leave(string id)
    {
        string[] p = id.Split('|');
        string type = p.Length > 1 ? p[1] : "", date = p.Length > 2 ? p[2] : "";
        if (type.StartsWith("smoke", StringComparison.Ordinal)) return true;
        return type == "tick" && date != "" && string.CompareOrdinal(date, DateTime.UtcNow.AddDays(-OLD_TICK_DAYS).ToString("yyyy-MM-dd")) < 0;
    }
    /* shared/cloud.js `dec` */
    static string Unescape(string k)
    {
        if (k.IndexOf('~') < 0) return k;
        var b = new StringBuilder(k.Length);
        for (int i = 0; i < k.Length; i++)
        {
            int c;
            if (k[i] == '~' && i + 2 < k.Length && int.TryParse(k.Substring(i + 1, 2), NumberStyles.AllowHexSpecifier, CultureInfo.InvariantCulture, out c)) { b.Append((char)c); i += 2; }
            else b.Append(k[i]);
        }
        return b.ToString();
    }

    /* ── what a reader watches ──
       changed.json: a number that only goes up, and the types that changed
       (null: take everything as changed). Written whole, then moved into
       place, so a reader never sees half of it. */
    static readonly object seqGate = new object();
    static long seq = DateTime.UtcNow.Ticks / 10000;
    static void Changed(HashSet<string> types)
    {
        lock (seqGate) try
        {
            var b = new StringBuilder("{\"n\":").Append(++seq).Append(",\"types\":");
            if (types == null) b.Append("null");
            else
            {
                b.Append('[');
                foreach (string t in types) { if (b[b.Length - 1] != '[') b.Append(','); b.Append(Json.Quote(t)); }
                b.Append(']');
            }
            string f = Path.Combine(Dir, "changed.json"), tmp = f + ".new";
            File.WriteAllText(tmp, b.Append('}').ToString());
            if (File.Exists(f)) File.Replace(tmp, f, null); else File.Move(tmp, f);
        }
        catch { }
    }

    /* ══ changes made by native programs ══
       One thread, asleep until a file lands in writes\, the cloud answers, or
       a send that failed is due again. `outbox` is every row changed here
       that the cloud has not yet been HEARD to hold, so a change survives a
       restart, a dead line, and another device writing over it. */
    static class Writes
    {
        static readonly AutoResetEvent bell = new AutoResetEvent(false);
        static FileSystemWatcher eye;
        static string In { get { return Path.Combine(Dir, "writes"); } }
        const int MOST = 400, BIG = 64 * 1024, HEAVY = 4 * 1024 * 1024;   /* shared/cloud.js, CHUNK and BIG */
        const long DAY = 86400000L;
        /* a client, their lifts and their training are never lost: Tom, 2026-12-21 */
        static readonly HashSet<string> KEEP = new HashSet<string> { "cperson", "cex", "cset", "ckeep" };

        public static void Ring() { bell.Set(); }

        public static void Start()
        {
            Directory.CreateDirectory(In);
            eye = new FileSystemWatcher(In, "*.json");
            eye.Created += (s, e) => Ring();
            eye.Renamed += (s, e) => Ring();
            eye.Error += (s, e) => Ring();
            eye.EnableRaisingEvents = true;
            Drain();
            var t = new Thread(() =>
            {
                while (true)
                {
                    bool again = false;
                    try { again = Drain(); }
                    catch (Exception ex) { Log("changes could not be kept: " + ex.GetType().Name + ": " + ex.Message); again = true; }
                    try { if (live) Send(); }
                    catch (WebException ex) { Log("changes not sent yet: " + Said(ex)); again = true; }
                    catch (Exception ex) { Log("changes not sent yet: " + ex.GetType().Name + ": " + ex.Message); again = true; }
                    merge.DropLater();
                    bell.WaitOne(again ? 30000 : Timeout.Infinite);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        /* Every file waiting, oldest name first. True when one could not be read yet. */
        static bool Drain()
        {
            /* Before the first copy is whole, a row that seems new may be one
               not here yet, and the change would replace it. The files wait. */
            if (db.Meta("full") != "1") return false;
            string[] files = Directory.GetFiles(In, "*.json");
            System.Array.Sort(files, StringComparer.Ordinal);
            var types = new HashSet<string>();
            bool again = false;
            foreach (string f in files)
            {
                string text;
                try { text = File.ReadAllText(f, Encoding.UTF8); }
                catch (IOException) { again = true; continue; }
                catch (UnauthorizedAccessException) { again = true; continue; }
                string no = null;
                lock (Db.Gate)
                {
                    db.Run("begin immediate");
                    try { Make(text, types); db.Run("commit"); }
                    catch (FormatException ex) { db.Run("rollback"); db.LoadOutbox(); no = ex.Message; }
                    catch (Jint.Runtime.JavaScriptException ex) { db.Run("rollback"); db.LoadOutbox(); no = ex.Message; }
                    catch { try { db.Run("rollback"); db.LoadOutbox(); } catch { } throw; }
                }
                if (no == null) { if (heavy.Count > 0) Heavy.Hand(heavy); File.Delete(f); continue; }
                /* all of a file or none of it, and one refused is kept to be looked at */
                Log("a change was refused: " + no);
                string dir = Path.Combine(In, "refused"), to = Path.Combine(dir, Path.GetFileName(f));
                Directory.CreateDirectory(dir);
                if (File.Exists(to)) File.Delete(to);
                File.Move(f, to);
            }
            if (types.Count > 0) Changed(types);
            return again;
        }

        static readonly List<string> heavy = new List<string>();
        static void Make(string text, HashSet<string> types)
        {
            heavy.Clear();
            Dictionary<string, string> top;
            try { top = Json.Members(text); }
            catch (IOException) { throw new FormatException("the file stops halfway"); }
            string by = Json.Str(top, "by"), ops;
            if (Json.Str(top, "kind") != "motherbase-write" || string.IsNullOrEmpty(by) || !top.TryGetValue("ops", out ops)) throw new FormatException("not a motherbase-write file with a by and ops");
            long now = Ms(DateTime.UtcNow), at = now;
            DateTime t;
            if (DateTime.TryParse(Json.Str(top, "t"), CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out t)) at = Math.Min(now, Ms(t));
            var j = new Json(new StringReader(ops));
            j.Array(() =>
            {
                string op = j.Raw();
                var m = Json.Members(op);
                string act = Json.Str(m, "do"), type = Json.Str(m, "type") ?? "", date = Json.Str(m, "date") ?? "", key = Json.Str(m, "key"), v;
                if (type == "" || type.IndexOf('|') >= 0) throw new FormatException("a change with no type");
                if (key == null) throw new FormatException(type + ": no key");
                DateTime d;
                if (date != "" && !DateTime.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out d)) throw new FormatException(type + ": a date is YYYY-MM-DD");
                string need = act == "set" ? "payload" : act == "patch" ? "changes" : act == "merge" ? "row" : null;
                if (need == null && act != "del") throw new FormatException(type + ": do is set, patch, merge or del");
                if (need != null && (!m.TryGetValue(need, out v) || v[0] != '{')) throw new FormatException(type + ": no " + need);
                string id = ("local|" + type + "|" + date + "|" + key.Replace('|', '-'));
                string held = db.One("select row from rows where id = ?", id);
                if (KEEP.Contains(type)) Guard(by, act, type, key, m, held);
                /* a row with a time of its own, a client's set say: the newer wins, as between two devices */
                string made = act != "merge" ? merge.Make(held, op, by, at, false) : merge.Settle(id, held == "" ? m["row"] : held, m["row"]);
                if (made == "" || made == held) return;
                Row r = Row.Read(made);
                if (r == null || r.Id != id) throw new FormatException(type + ": records.js made another row");
                if (string.CompareOrdinal(r.At, Iso(DateTime.UtcNow.AddDays(1))) > 0) throw new FormatException(type + ": the row held is stamped in the future");
                /* A patch of a row not here: if the cloud turns out to have it,
                   the patch is made again on that one, or its other fields go. */
                string redo = db.One("select redo from outbox where id = ?", id);
                if (redo != "" || (held == "" && act == "patch"))
                    redo += (redo == "" ? "" : "\n") + "{\"at\":" + at + ",\"by\":" + Json.Quote(by) + ",\"op\":" + op.Replace("\r", "").Replace("\n", "") + "}";
                types.Add(type);
                /* a photo, or a picture on a mind map: live sync never carries it, so it goes to the web
                   copy on this PC through the inbox, once the rest of the file is in */
                if (made.Length > BIG) { if (!Heavy.MADE.Contains(type)) throw new FormatException(type + ": over 64 KB, which live sync never carries"); db.Keep(r, null); db.Paid(id); heavy.Add(made); return; }
                db.Keep(r, null);
                db.Owe(id, redo);
            });
        }

        /* What a client is, their lifts and their sets may be added and changed,
           never lost: no delete, no field taken away, no name blanked. A lift a
           client deleted themselves goes only once `ckeep` holds a copy. */
        static void Guard(string by, string act, string type, string key, Dictionary<string, string> m, string held)
        {
            if (act == "patch" && !m.ContainsKey("drop")) return;
            /* a client's own TRAIN, where he takes a set back or clears a note by hand, as he does in the page. A lift
               only with its copy kept, and never one left with no name */
            if (by == "train" && type == "cset") return;
            if (by == "train" && type == "cex" && (act == "del" ? db.One("select 1 from rows where type = 'ckeep' and key = ?", "cex:" + key) != "" : act == "set" ? Named(m["payload"]) || held == "" || !Named(Json.Members(held).ContainsKey("payload") ? Json.Members(held)["payload"] : "{}") : act == "patch" && !m["drop"].Contains("\"name\"") && (!Json.Members(m["changes"]).ContainsKey("name") || Named(m["changes"])))) return;
            if (act == "merge" && (type == "cset" || type == "cex"))
            {
                Row r = Row.Read(m["row"]);
                if (r != null && (type == "cset" || !r.Deleted || held == "" || db.One("select 1 from rows where type = 'ckeep' and key = ?", "cex:" + key) != "")) return;
            }
            if (act == "set")
            {
                Row was = held == "" ? null : Row.Read(held);
                if (was == null || was.Deleted) return;
                string p;
                if (!Json.Members(held).TryGetValue("payload", out p) || p[0] != '{') return;
                Dictionary<string, string> now = Json.Members(m["payload"]);
                bool lost = false;
                foreach (var kv in Json.Members(p)) { string v; if (!now.TryGetValue(kv.Key, out v) || kv.Key == "name" && kv.Value.Length > 2 && v.Length <= 2) lost = true; }
                if (!lost) return;
            }
            throw new FormatException(type + " is never deleted, trimmed or blanked here");
        }

        static bool Named(string payload) { string v; return payload.StartsWith("{") && Json.Members(payload).TryGetValue("name", out v) && v.Length > 2 && v[0] == '"'; }
        static string Row1(string id) { return dbUrl + "/u/" + uid + "/rows/" + Uri.EscapeDataString(Escape(id)) + ".json?auth=" + idToken; }

        static void Send()
        {
            while (live)
            {
                List<string> ids = db.Owing(MOST);
                if (ids.Count == 0) return;
                var came = new Batch(false);
                var there = new Dictionary<string, string>();   /* id -> the time of the cloud's copy */
                foreach (string id in ids)
                {
                    string raw = Text(Ask(Row1(id), 30000)).Trim();
                    Row c = raw.StartsWith("{") ? Row.Read(raw) : null;
                    there[id] = c == null ? "" : c.At;
                    lock (Db.Gate)
                    {
                        string redo = db.One("select redo from outbox where id = ?", id);
                        if (redo != "")
                        {
                            if (c != null && !c.Deleted)
                            {
                                string row = c.Raw;
                                foreach (string one in redo.Split('\n'))
                                {
                                    var m = Json.Members(one);
                                    string next = merge.Make(row, m["op"], Json.Str(m, "by"), long.Parse(m["at"]), true);
                                    if (next != "") row = next;
                                }
                                Row r = Row.Read(row);
                                if (r.Raw.Length <= BIG) db.Keep(r, c.Heard.ToString(CultureInfo.InvariantCulture));
                                Changed(new HashSet<string> { r.Type });
                            }
                            db.Owe(id, "");
                        }
                    }
                    if (c != null) came.Add(raw);
                }
                came.Flush();
                came.Tell(false);

                /* what is still newer here goes up, in one write */
                var go = new Dictionary<string, Row>();
                int size = 0;
                foreach (string id in ids)
                {
                    Row r;
                    lock (Db.Gate) r = Row.Read(db.One("select row from rows where id = ?", id));
                    if (string.CompareOrdinal(r.At, there[id]) <= 0) { db.Paid(id); continue; }
                    if (size > 0 && size + r.Raw.Length > HEAVY) break;
                    size += r.Raw.Length;
                    go[id] = r;
                }
                if (go.Count == 0) continue;
                if (!Up(go))
                {
                    /* the database will not store one of them: find it, and let the rest through */
                    foreach (var kv in go)
                        if (!Up(new Dictionary<string, Row> { { kv.Key, kv.Value } }))
                        {
                            Log("the database would not store a " + kv.Value.Type + " row, so it stays on this PC");
                            db.Sent(kv.Key, kv.Value.At, 2);
                        }
                }
                Log("sent " + go.Count + (go.Count == 1 ? " change" : " changes"));
            }
        }

        /* False when the database refused the contents (400). */
        static bool Up(Dictionary<string, Row> go)
        {
            var b = new StringBuilder("{");
            var late = new StringBuilder();
            string cut = Iso(DateTime.UtcNow.AddDays(-1));
            foreach (var kv in go)
            {
                if (b.Length > 1) b.Append(',');
                b.Append(Json.Quote("rows/" + Escape(kv.Key))).Append(':').Append(kv.Value.Raw);
                if (string.CompareOrdinal(kv.Value.At, cut) < 0) late.Append(late.Length > 0 ? "," : "").Append(Json.Quote(Escape(kv.Key))).Append(':').Append(Json.Quote(kv.Value.At));
            }
            /* shared/cloud.js, lateNote */
            if (late.Length > 0) b.Append(",\"late/").Append(Ms(DateTime.UtcNow)).Append('-').Append(Guid.NewGuid().ToString("N").Substring(0, 6)).Append("\":{").Append(late).Append('}');
            HttpWebRequest q = Ask(dbUrl + "/u/" + uid + ".json?print=silent&auth=" + idToken, 60000);
            q.Method = "PATCH";
            q.ContentType = "application/json; charset=utf-8";
            byte[] body = new UTF8Encoding(false).GetBytes(b.Append('}').ToString());
            /* before it goes: the line can hear a row back before the answer to the write is in */
            foreach (var kv in go) db.Sent(kv.Key, kv.Value.At, 1);
            try
            {
                using (Stream w = q.GetRequestStream()) w.Write(body, 0, body.Length);
                Text(q);
                return true;
            }
            catch (Exception ex)
            {
                foreach (var kv in go) db.Sent(kv.Key, kv.Value.At, 0);
                var we = ex as WebException;
                if (we != null && Status(we) == 400) return false;
                throw;
            }
        }
    }
    /* ══ sends between a client and their coach ══ (NATIVE.md)
       The trays of shared/cloud.js, for a window with no page. One thread,
       asleep until a file lands in post\, or the cloud answers and something
       still waits to go. Nothing here looks at the trays by itself. */
    static class Post
    {
        static readonly AutoResetEvent bell = new AutoResetEvent(false);
        static FileSystemWatcher eye;
        static string In { get { return Path.Combine(Dir, "post"); } }
        const int PARCEL = 2000000;   /* the ceiling the rules check */

        public static void Ring() { bell.Set(); }
        public static void Start()
        {
            foreach (string d in new[] { In, Path.Combine(In, "done"), Path.Combine(In, "waiting") }) Directory.CreateDirectory(d);
            /* an answer nobody came for holds a client's rows, and is not kept */
            foreach (string f in Directory.GetFiles(Path.Combine(In, "done"))) File.Delete(f);
            eye = new FileSystemWatcher(In, "*.json");
            eye.Created += (s, e) => Ring(); eye.Renamed += (s, e) => Ring(); eye.Error += (s, e) => Ring();
            eye.EnableRaisingEvents = true;
            var t = new Thread(() =>
            {
                while (true)
                {
                    bool again = false;
                    try { again = Round(); }
                    catch (Exception ex) { Log("sends: " + ex.GetType().Name + ": " + ex.Message); again = true; }
                    bell.WaitOne(again ? 60000 : Timeout.Infinite);
                }
            });
            t.IsBackground = true;
            t.Start();
        }

        /* True when one is worth trying again in a minute */
        static bool Round()
        {
            string[] files = Directory.GetFiles(In, "*.json");
            System.Array.Sort(files, StringComparer.Ordinal);
            foreach (string f in files)
            {
                string name = Path.GetFileName(f), text, answer;
                try { text = File.ReadAllText(f, Encoding.UTF8); }
                catch (IOException) { return true; }
                try { answer = "{\"ok\":true,\"data\":" + One(text) + "}"; }
                catch (WebException ex) { answer = No(Status(ex) == 401 || Status(ex) == 403 ? "refused" : "offline", Said(ex)); }
                catch (FormatException ex) { answer = No("bad", ex.Message); }
                catch (IOException ex) { answer = No("offline", ex.Message); }
                string to = Path.Combine(Path.Combine(In, "done"), name);
                File.WriteAllText(to + ".part", answer, new UTF8Encoding(false));
                if (File.Exists(to)) File.Delete(to);
                File.Move(to + ".part", to);
                File.Delete(f);
            }
            if (!live) return false;   /* the line rings when it is back */
            foreach (string f in Directory.GetFiles(Path.Combine(In, "waiting"), "*.json"))
                try { Put(Json.Members(File.ReadAllText(f, Encoding.UTF8))); File.Delete(f); Log("a program that waited went"); }
                catch (WebException ex) { if (Status(ex) == 0 || Status(ex) >= 500) return true; Log("a program still waits: " + Said(ex)); }
            return false;
        }
        static string No(string why, string msg) { return "{\"ok\":false,\"why\":" + Json.Quote(why) + ",\"msg\":" + Json.Quote(msg) + "}"; }

        /* no line to the cloud: said as the reason shared/cloud.js would give */
        static void Line()
        {
            if (live && idToken != null) return;
            throw new FormatException(db.Meta("state") == "signed out" ? "signin" : "offline");
        }
        static string One(string text)
        {
            Dictionary<string, string> m;
            try { m = Json.Members(text); } catch (IOException) { throw new FormatException("the file stops halfway"); }
            if (Json.Str(m, "kind") != "motherbase-post") throw new FormatException("not a motherbase-post file");
            string act = Json.Str(m, "do");
            if (act == "give")
            {
                /* kept first, so it goes even if this PC is off the line for a day */
                string to = Who(m, "to"), id = Json.Str(m, "id"), body = Json.Str(m, "data");
                if (string.IsNullOrEmpty(id) || body == null || Json.Str(m, "what") == null || Json.Str(m, "at") == null) throw new FormatException("a program with no id or data");
                if (body.Length > PARCEL) throw new FormatException("that is too big to send this way");
                string f = Path.Combine(Path.Combine(In, "waiting"), Hash(to + "|" + id).ToString("x16") + ".json");
                File.WriteAllText(f + ".part", text, new UTF8Encoding(false));
                if (File.Exists(f)) File.Delete(f);
                File.Move(f + ".part", f);
                try { Line(); Put(m); File.Delete(f); return "{\"left\":0,\"why\":\"\"}"; }
                catch (FormatException ex) { return "{\"left\":1,\"why\":" + Json.Quote(ex.Message) + "}"; }
                catch (WebException ex) { return "{\"left\":1,\"why\":\"" + (Status(ex) == 401 || Status(ex) == 403 ? "refused" : "offline") + "\"}"; }
            }
            try { Line(); } catch (FormatException ex) { throw new IOException(ex.Message == "signin" ? "not signed in" : "no signal"); }
            if (act == "names") return Names();
            string from = Who(m, "from"), what = Json.Str(m, "id") ?? "";
            string path = what == "" ? "drop/coach/" + from : "drop/in/" + from + "/" + Uri.EscapeDataString(Escape(what));
            if (act == "fetch") return Text(Ask(Door(path, ""), 90000)).Trim();
            if (act == "took")
            {
                /* The parcel is the only copy until its rows are in rows.db. */
                string after = Json.Str(m, "after");
                if (!string.IsNullOrEmpty(after))
                {
                    if (after != Path.GetFileName(after)) throw new FormatException("after names a file");
                    string w = Path.Combine(Path.Combine(Dir, "writes"), after);
                    for (int i = 0; File.Exists(w); i++) { if (i > 600) throw new FormatException("its rows are not in yet"); Thread.Sleep(100); }
                    if (File.Exists(Path.Combine(Path.Combine(Path.Combine(Dir, "writes"), "refused"), after))) throw new FormatException("its rows were refused, so it stays");
                }
                HttpWebRequest q = Ask(Door(path, ""), 30000);
                q.Method = "DELETE";
                Text(q);
                return "true";
            }
            throw new FormatException("do is names, fetch, took or give");
        }
        static string Door(string path, string more) { return dbUrl + "/" + path + ".json?" + more + "auth=" + idToken; }
        /* an account id goes in an address, so it is only ever letters and numbers */
        static string Who(Dictionary<string, string> m, string k)
        {
            string v = Json.Str(m, k) ?? "";
            if (v.Length < 6 || v.Length > 128) throw new FormatException("no account in " + k);
            foreach (char c in v) if (!(c < 128 && char.IsLetterOrDigit(c) || c == '-' || c == '_')) throw new FormatException("no account in " + k);
            return v;
        }
        static void Put(Dictionary<string, string> m)
        {
            string id = Json.Str(m, "id"), n; if (!m.TryGetValue("n", out n)) n = "0";
            HttpWebRequest q = Ask(Door("drop/client/" + Who(m, "to") + "/" + Uri.EscapeDataString(Escape(id)), "print=silent&"), 90000);
            q.Method = "PUT";
            q.ContentType = "application/json; charset=utf-8";
            byte[] b = new UTF8Encoding(false).GetBytes("{\"kind\":" + m["what"] + ",\"at\":" + m["at"] + ",\"by\":\"\",\"n\":" + n + ",\"grp\":" + Json.Quote(id.Split('@')[0]) + ",\"data\":" + m["data"] + "}");
            using (Stream w = q.GetRequestStream()) w.Write(b, 0, b.Length);
            Text(q);
        }
        /* what waits, by name only: [{from, id}] and id "" for the old shelf */
        static string Names()
        {
            var b = new StringBuilder("[");
            foreach (string from in Keys("drop/in"))
                foreach (string id in Keys("drop/in/" + Uri.EscapeDataString(from)))
                    b.Append(b.Length > 1 ? "," : "").Append("{\"from\":").Append(Json.Quote(from)).Append(",\"id\":").Append(Json.Quote(Unescape(id))).Append('}');
            foreach (string from in Keys("drop/coach"))
                b.Append(b.Length > 1 ? "," : "").Append("{\"from\":").Append(Json.Quote(from)).Append(",\"id\":\"\"}");
            return b.Append(']').ToString();
        }
        static IEnumerable<string> Keys(string path)
        {
            string t = Text(Ask(Door(path, "shallow=true&"), 30000)).Trim();
            return t.StartsWith("{") ? new List<string>(Json.Members(t).Keys) : new List<string>();
        }
    }

    /* shared/cloud.js `enc` */
    static string Escape(string id)
    {
        var b = new StringBuilder(id.Length);
        foreach (char c in id)
            if (c < 32 || c == 127 || ".$#[]/~".IndexOf(c) >= 0) b.Append('~').Append(((int)c).ToString("x2"));
            else b.Append(c);
        return b.ToString();
    }

    /* ── small things ── */
    /* is the time kept under `k` more than so many hours ago, or not there */
    static bool Past(string k, double hours)
    {
        DateTime t;
        return !DateTime.TryParse(db.Meta(k), CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out t)
            || (DateTime.UtcNow - t).TotalHours > hours;
    }
    static string Rows(string query) { return dbUrl + "/u/" + uid + "/rows.json?" + query + "&auth=" + idToken; }
    static HttpWebRequest Ask(string url, int ms)
    {
        var q = (HttpWebRequest)WebRequest.Create(url);
        q.Timeout = ms; q.ReadWriteTimeout = ms;
        return q;
    }
    static string Text(HttpWebRequest q)
    {
        using (var r = (HttpWebResponse)q.GetResponse())
        using (var rd = new StreamReader(r.GetResponseStream(), Encoding.UTF8)) return rd.ReadToEnd();
    }
    static int Status(WebException ex) { var r = ex.Response as HttpWebResponse; return r == null ? 0 : (int)r.StatusCode; }
    /* never the address: it carries the sign-in */
    static string Said(WebException ex) { int s = Status(ex); return s == 0 ? "no answer (" + ex.Status + ")" : "refused, " + s; }
    static string Iso(DateTime utc) { return utc.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", CultureInfo.InvariantCulture); }
    static string Now() { return Iso(DateTime.UtcNow); }
    /* FNV-1a, 64 bits */
    public static long Hash(string s)
    {
        ulong h = 14695981039346656037UL;
        foreach (char c in s) { h ^= c; h = unchecked(h * 1099511628211UL); }
        return unchecked((long)h);
    }
    static readonly object logGate = new object();
    public static void Log(string s)
    {
        try
        {
            lock (logGate)
            {
                string f = Path.Combine(Dir, "store.log");
                if (File.Exists(f) && new FileInfo(f).Length > 1024 * 1024) { File.Delete(f + ".old"); File.Move(f, f + ".old"); }
                File.AppendAllText(f, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + s + "\r\n");
            }
        }
        catch { }
    }

    static class Secret
    {
        static string F { get { return Path.Combine(Dir, "signin.bin"); } }
        public static string Read()
        {
            try { return Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(F), null, DataProtectionScope.CurrentUser)); }
            catch { return null; }
        }
        public static void Write(string s)
        {
            try { File.WriteAllBytes(F, ProtectedData.Protect(Encoding.UTF8.GetBytes(s), null, DataProtectionScope.CurrentUser)); }
            catch (Exception ex) { Log("could not keep the sign-in: " + ex.GetType().Name); }
        }
        public static void Drop() { try { File.Delete(F); } catch { } }
    }
}

/* ══ every row held, as the backup file any app's DATA, Restore reads ══ */
static class Save
{
    const int KEEP = 14, FROM_HOUR = 4;
    const long FLOOR = 2L * 1024 * 1024 * 1024;   /* Backup.cs, FLOOR */

    static int Write(Db db, string file)
    {
        string part = file + ".part";
        int n = 0;
        using (var w = new StreamWriter(part, false, new UTF8Encoding(false)))
        {
            w.Write("{\"kind\":\"motherbase-backup\",\"app\":\"*\",\"from\":\"Store.exe\",\"at\":" +
                Json.Quote(DateTime.UtcNow.ToString("yyyy-MM-dd'T'HH:mm:ss.fff'Z'", CultureInfo.InvariantCulture)) + ",\"rows\":[");
            db.Each("select row from rows order by id", row => { if (n++ > 0) w.Write(",\n"); w.Write(row); });
            w.Write("]}");
        }
        if (File.Exists(file)) File.Delete(file);
        File.Move(part, file);
        return n;
    }

    public static int Export(string file)
    {
        try
        {
            var db = new Db(Path.Combine(Store.Dir, "rows.db"), false);
            try
            {
                if (db.Meta("full") != "1") { Console.WriteLine("the first copy is not finished"); return 1; }
                db.Run("begin");   /* one moment in time, whatever is written meanwhile */
                Console.WriteLine(Write(db, file) + " rows, state " + db.Meta("state"));
                return 0;
            }
            finally { db.Close(); }
        }
        catch (Exception ex) { Console.WriteLine(ex.Message); Store.Log("export failed: " + ex.Message); return 1; }
    }

    /* Asked on every listen, which is about hourly, right after the rows were brought up to date. */
    public static void Daily()
    {
        try
        {
            DateTime now = DateTime.Now;
            string dir = Store.Backups, file = Path.Combine(dir, "motherbase-all-" + now.ToString("yyyy-MM-dd") + ".json");
            if (now.Hour < FROM_HOUR || File.Exists(file)) return;
            Directory.CreateDirectory(dir);
            if (new DriveInfo(Path.GetPathRoot(Path.GetFullPath(dir))).AvailableFreeSpace < FLOOR) { Store.Log("no backup: under 2 GB free on the disk"); return; }
            /* its own reader, so rows keep arriving while it writes */
            var db = new Db(Path.Combine(Store.Dir, "rows.db"), false);
            int n;
            try { db.Run("begin"); n = Write(db, file); } finally { db.Close(); }
            Store.Log("backup: " + n + " rows, " + (new FileInfo(file).Length >> 20) + " MB");
            var all = new List<string>(Directory.GetFiles(dir, "motherbase-all-????-??-??.json"));
            all.Sort(StringComparer.Ordinal);
            for (int i = 0; i < all.Count - KEEP; i++) File.Delete(all[i]);
        }
        catch (Exception ex) { Store.Log("no backup: " + ex.Message); }
    }
}

/* ══ the rows live sync never carries ══
   Over 64 KB: check-in photos, a picture on a mind map, a photographed label.
   They come here from the web copy on this PC, whose nightly backup holds
   every one, and what is made here goes back to it through Documents\\Motherbase
   inbox, which that same nightly program reads (tools/backup.html). */
static class Heavy
{
    const int BIG = 64 * 1024;
    /* a take's sound and picture stay with SPEAK: large, and nothing here plays them */
    static readonly HashSet<string> NOT = new HashSet<string> { "tclip", "smodel" };
    /* what an app here may make that big; tools/backup.html, BIG_TYPES, is the same list */
    public static readonly HashSet<string> MADE = new HashSet<string> { "cphoto", "cref", "node", "map", "shot", "food" };
    static string Docs { get { return Path.GetDirectoryName(Store.Backups); } }
    static string Inbox { get { return Path.Combine(Path.GetFileName(Docs) == "Backups" ? Path.GetDirectoryName(Docs) : Docs, "Motherbase inbox"); } }

    /* once for each nightly file */
    public static void Fill()
    {
        try
        {
            string dir = Path.Combine(Docs, "Motherbase nightly");
            if (!Directory.Exists(dir)) return;
            string[] all = Directory.GetFiles(dir, "motherbase-all-*.json");
            if (all.Length == 0) return;
            System.Array.Sort(all, StringComparer.Ordinal);
            string file = all[all.Length - 1], mark = Path.GetFileName(file) + " " + File.GetLastWriteTimeUtc(file).Ticks;
            if (Store.Meta("heavy") == mark) return;
            int took = 0;
            var types = new HashSet<string>();
            using (var rd = new StreamReader(file, Encoding.UTF8, true, 1 << 16))
            {
                var s = new Json(rd);
                s.Object(k =>
                {
                    if (k != "rows") { s.Raw(); return; }
                    s.Array(() =>
                    {
                        string raw = s.Raw();
                        if (raw.Length <= BIG) return;
                        Row r = Row.Read(raw);
                        if (r == null || r.Deleted || NOT.Contains(r.Type)) return;
                        if (Store.Settle(r)) { took++; types.Add(r.Type); }
                    });
                });
            }
            Store.Meta("heavy", mark);
            if (took > 0) { Store.Tell(types); Store.Log("photos and other big rows brought in from " + Path.GetFileName(file) + ": " + took); }
        }
        catch (Exception ex) { Store.Log("the big rows wait: " + ex.Message); }
    }

    public static void Hand(List<string> rows)
    {
        try
        {
            Directory.CreateDirectory(Inbox);
            string file = Path.Combine(Inbox, "big-" + DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff", CultureInfo.InvariantCulture) + ".json");
            File.WriteAllText(file + ".part", "{\"kind\":\"motherbase-inbox\",\"big\":[" + string.Join(",\n", rows) + "]}", new UTF8Encoding(false));
            File.Move(file + ".part", file);
        }
        catch (Exception ex) { Store.Log("a big row stays in this copy only: " + ex.Message); }
    }
}

/* ══ one row, as text, with the few fields that find it ══ */
class Row
{
    public string Id, Type, Date, Key, At, Raw;
    public bool Deleted;
    public long Heard;

    public static Row Read(string raw)
    {
        var m = Json.Members(raw);
        var r = new Row();
        r.Heard = Store.Hash(raw);
        r.Id = Json.Str(m, "id"); r.Type = Json.Str(m, "type");
        if (string.IsNullOrEmpty(r.Id) || string.IsNullOrEmpty(r.Type)) return null;
        /* records.js `fits`: an id naming another type is a copy, not a row */
        string[] p = r.Id.Split('|');
        if (p.Length < 2 || p[1] != r.Type.Replace('|', '-')) return null;
        r.Date = Json.Str(m, "date") ?? ""; r.Key = Json.Str(m, "key") ?? ""; r.At = Json.Str(m, "updated_at") ?? "";
        string v;
        r.Deleted = m.TryGetValue("deleted", out v) && (v == "true" || v == "1");   /* COACH writes a client's as 1 */
        /* the database keeps no empty payload; a live row always has one */
        if (!r.Deleted && (!m.TryGetValue("payload", out v) || v == "null"))
        {
            m["payload"] = "{}";
            var b = new StringBuilder("{");
            foreach (var kv in m) { if (b.Length > 1) b.Append(','); b.Append(Json.Quote(kv.Key)).Append(':').Append(kv.Value); }
            raw = b.Append('}').ToString();
        }
        r.Raw = raw;
        return r;
    }
}

/* ══ settling two copies: records.js itself, never a rewrite of it ══ */
class Merge
{
    Runner run;
    Timer later;

    /* `held` and `came` are whole rows; the answer is the row to keep */
    public string Settle(string id, string held, string came)
    {
        lock (this)
        {
            if (run == null || run.Used > 2000) run = new Runner();
            return run.Settle(id, held, came);
        }
    }
    /* One change, by Rec.set, Rec.patch or Rec.del, stamped `at`. `held` is ""
       for a row not here. `alone` when the interpreter may already hold a
       copy this must not be joined with. */
    public string Make(string held, string op, string by, long at, bool alone)
    {
        lock (this)
        {
            if (run == null || alone || run.Used > 2000) run = new Runner();
            return run.Make(held, op, by, at);
        }
    }
    public void Drop() { lock (this) { if (run != null) { run = null; GC.Collect(); } } }
    /* two quiet minutes and the interpreter goes; one shot, not a tick */
    public void DropLater()
    {
        lock (this)
        {
            if (run == null) return;
            if (later == null) later = new Timer(_ => Drop());
            later.Change(120000, Timeout.Infinite);
        }
    }

    /* apart, so Jint is not loaded until a row needs it */
    class Runner
    {
        readonly Engine e;
        public int Used;
        const string HOST =
            "var window=globalThis,self=globalThis,_t=[];" +
            "var localStorage={getItem:function(){return null},setItem:function(){},removeItem:function(){},key:function(){return null},length:0};" +
            "var console={log:function(){},warn:function(){}};" +
            "function setTimeout(f){_t.push(f);return _t.length}function clearTimeout(){}function setInterval(){return 0}function clearInterval(){}" +
            "function addEventListener(){}var performance={now:function(){return Date.now()}};var location={protocol:'app:',pathname:'/',search:''};" +
            "function _run(){for(var i=0;i<5&&_t.length;i++)_t.splice(0).forEach(function(f){f()})}" +
            "function _settle(id,a,b){Rec.merge([JSON.parse(a)]);Rec.merge([JSON.parse(b)]);_t=[];return JSON.stringify(Rec._rows[id])}" +
            /* a change made while this program was closed is stamped when it was made */
            "var _at=0,_D=Date;Date=class extends _D{constructor(){if(arguments.length)super(...arguments);else super(_at||_D.now())}static now(){return _at||_D.now()}};" +
            "function _make(held,op,by,at){if(held)Rec.merge([JSON.parse(held)]);Rec.declare(by,[]);var o=JSON.parse(op),d=o.date||null,k=String(o.key);_at=at;" +
            "try{if(o.do=='del')Rec.del(o.type,d,k);else if(o.do=='set')Rec.set(o.type,d,k,o.payload);" +
            "else{var c=o.changes;(o.drop||[]).forEach(function(f){c[f]=undefined});Rec.patch(o.type,d,k,c)}}finally{_at=0;_t=[]}" +
            "return JSON.stringify(Rec._rows[Rec.idOf(o.type,d,k)])||''}";
        public Runner()
        {
            e = new Engine(o => o.LocalTimeZone(TimeZoneInfo.Local));
            e.Execute(HOST);
            foreach (string f in new[] { "day.js", "records.js" }) e.Execute(File.ReadAllText(Path.Combine(Store.Shared, f), Encoding.UTF8));
            /* sets are read late (records.js, KEPT OUT): ask, or merging one only queues it */
            e.Execute("_run();Rec.need();_run()");
        }
        public string Make(string held, string op, string by, long at)
        {
            Used++;
            return e.Invoke("_make", held, op, by, (double)at).ToString();
        }
        public string Settle(string id, string held, string came)
        {
            Used++;
            return e.Invoke("_settle", id, held, came).ToString();
        }
    }

    /* tools/native-cases.js, through the same door a real row takes */
    public static int Cases(string file)
    {
        var m = new Merge();
        int n = 0, ok = 0;
        string bad = null;
        using (var rd = new StreamReader(file, Encoding.UTF8))
        {
            var s = new Json(rd);
            s.Array(() =>
            {
                var c = Json.Members(s.Raw());
                string got = m.Settle(Json.Str(Json.Members(c["a"]), "id"), c["a"], c["b"]);
                var x = Json.Members(got); var y = Json.Members(c["want"]);
                if (c.ContainsKey("joined")) { x.Remove("updated_at"); y.Remove("updated_at"); }
                n++;
                if (Same(x, y)) ok++; else if (bad == null) bad = got + "\n" + c["want"];
            });
        }
        string said = ok + " of " + n + " merge cases agree" + (bad == null ? "" : "\nfirst that does not:\n" + bad);
        File.WriteAllText(Path.Combine(Store.Dir, "cases.txt"), said);
        Console.WriteLine(said);
        return ok == n && n > 0 ? 0 : 1;
    }
    static bool Same(Dictionary<string, string> x, Dictionary<string, string> y)
    {
        if (x.Count != y.Count) return false;
        foreach (var kv in x) { string v; if (!y.TryGetValue(kv.Key, out v) || Json.Canon(v, false) != Json.Canon(kv.Value, false)) return false; }
        return true;
    }
}

/* ══ this copy against a nightly backup ══ */
static class Compare
{
    /* COACH's rows are the ones that must never be lost (Tom, 2026-12-21), so they are named apart */
    static readonly string[] COACH = { "cperson", "cex", "cset", "ckeep", "csession", "cphase", "cexcat", "cprog" };

    public static int Run(string file)
    {
        var db = new Db(Path.Combine(Store.Dir, "rows.db"), false);
        int all = 0, same = 0, newer = 0, big = 0, gone = 0;
        var missing = new List<string>(); var differ = new List<string>(); var older = new List<string>();
        var perType = new SortedDictionary<string, int[]>(StringComparer.Ordinal);   /* backup, here, missing or wrong */
        using (var rd = new StreamReader(file, Encoding.UTF8, true, 1 << 16))
        {
            var s = new Json(rd);
            s.Object(k =>
            {
                if (k != "rows") { s.Raw(); return; }
                s.Array(() =>
                {
                    string raw = s.Raw();
                    Row r = Row.Read(raw);
                    if (r == null) return;
                    all++;
                    int[] n;
                    if (!perType.TryGetValue(r.Type, out n)) perType[r.Type] = n = new int[3];
                    if (!r.Deleted) n[0]++;
                    string held = db.One("select row from rows where id = ?", r.Id);
                    if (held == "")
                    {
                        if (raw.Length > 64 * 1024) big++;
                        else if (r.Deleted) gone++;
                        else { missing.Add(r.Id); n[2]++; }
                        return;
                    }
                    Row h = Row.Read(held);
                    if (!r.Deleted) n[1]++;
                    int c = string.CompareOrdinal(h.At, r.At);
                    if (c > 0) newer++;
                    else if (c < 0) { older.Add(r.Id); n[2]++; }
                    else if (Json.Canon(h.Raw, true) == Json.Canon(r.Raw, true)) same++;
                    else { differ.Add(r.Id); n[2]++; }
                });
            });
        }
        var b = new StringBuilder();
        b.AppendLine("Backup: " + Path.GetFileName(file) + ", " + all + " rows, deleted ones included");
        b.AppendLine("Here:   " + db.One("select count(*) from rows") + " rows, state " + db.Meta("state"));
        b.AppendLine("Same: " + same);
        b.AppendLine("Newer here (changed since the backup): " + newer);
        b.AppendLine("Over 64 KB, never in the cloud: " + big);
        b.AppendLine("Deleted long ago and not in the cloud: " + gone);
        b.AppendLine("MISSING here: " + missing.Count);
        b.AppendLine("OLDER here: " + older.Count);
        b.AppendLine("Same time, DIFFERENT contents: " + differ.Count);
        b.AppendLine().AppendLine("type, live in the backup, found here, missing or wrong");
        foreach (var kv in perType)
            b.AppendLine((System.Array.IndexOf(COACH, kv.Key) >= 0 ? "COACH " : "") + kv.Key + ", " + kv.Value[0] + ", " + kv.Value[1] + ", " + kv.Value[2]);
        foreach (var l in new[] { new KeyValuePair<string, List<string>>("missing", missing), new KeyValuePair<string, List<string>>("older", older), new KeyValuePair<string, List<string>>("different", differ) })
            for (int i = 0; i < l.Value.Count && i < 200; i++) b.AppendLine(l.Key + "  " + l.Value[i]);
        db.Close();
        File.WriteAllText(Path.Combine(Store.Dir, "compare.txt"), b.ToString());
        Console.WriteLine(b.ToString());
        return missing.Count + older.Count + differ.Count == 0 ? 0 : 1;
    }
}

/* ══ JSON, read as it streams ══
   A row is kept as the text it arrived as, so all this does is find where a
   value starts and ends. */
class Json
{
    readonly TextReader r;
    public Json(TextReader r) { this.r = r; }

    int Next() { int c = r.Read(); if (c < 0) throw new IOException("the line ended inside an answer"); return c; }
    /* One character read ahead. Not the reader's own Peek: on a live line that
       says "nothing" when the rest simply has not arrived yet. */
    int held = -1;
    static bool Blank(int c) { return c == ' ' || c == '\t' || c == '\r' || c == '\n'; }
    public char Peek()
    {
        while (held < 0 || Blank(held)) held = Next();
        return (char)held;
    }
    int Get() { if (held >= 0) { int c = held; held = -1; return c; } return Next(); }
    char Skip() { Peek(); return (char)Get(); }

    /* a line of the stream, null when it closed */
    public string Line() { held = -1; return r.ReadLine(); }
    public void Take(string word) { foreach (char c in word) if (Get() != c) throw new FormatException("no " + word); }

    void Want(char c) { char g = Skip(); if (g != c) throw new FormatException("'" + g + "' where '" + c + "' belongs"); }
    public void Object(Action<string> each)
    {
        Want('{');
        if (Peek() == '}') { Get(); return; }
        while (true)
        {
            string k = String();
            Want(':');
            each(k);
            char c = Skip();
            if (c == '}') return;
            if (c != ',') throw new FormatException("'" + c + "' between two fields");
        }
    }
    public void Array(Action each)
    {
        Want('[');
        if (Peek() == ']') { Get(); return; }
        while (true)
        {
            each();
            char c = Skip();
            if (c == ']') return;
            if (c != ',') throw new FormatException("'" + c + "' between two items");
        }
    }
    public string String()
    {
        string raw = Raw();
        if (raw.Length < 2 || raw[0] != '"') throw new FormatException("a name was expected");
        return Unquote(raw);
    }
    /* the next value, exactly as written */
    public string Raw()
    {
        var b = new StringBuilder();
        char c = Peek();
        if (c == '"') { Quoted(b); return b.ToString(); }
        if (c == '{' || c == '[')
        {
            int deep = 0;
            while (true)
            {
                c = Peek();
                if (c == '"') { Quoted(b); continue; }
                Get(); b.Append(c);
                if (c == '{' || c == '[') deep++;
                else if ((c == '}' || c == ']') && --deep == 0) return b.ToString();
            }
        }
        while (true)
        {
            b.Append((char)Get());
            held = r.Read();
            if (held < 0 || held == ',' || held == '}' || held == ']' || Blank(held)) return b.ToString();
        }
    }
    void Quoted(StringBuilder b)
    {
        b.Append((char)Get());
        while (true)
        {
            char c = (char)Get();
            b.Append(c);
            if (c == '\\') b.Append((char)Get());
            else if (c == '"') return;
        }
    }

    /* ── over text already in hand ── */
    public static Dictionary<string, string> Members(string raw)
    {
        var d = new Dictionary<string, string>(StringComparer.Ordinal);
        var j = new Json(new StringReader(raw));
        j.Object(k => d[k] = j.Raw());
        return d;
    }
    /* a member's words, or its number as written; null when absent or null */
    public static string Str(Dictionary<string, string> m, string k)
    {
        string v;
        if (!m.TryGetValue(k, out v) || v == "null") return null;
        return v[0] == '"' ? Unquote(v) : v;
    }
    public static string Unquote(string s)
    {
        if (s.IndexOf('\\') < 0) return s.Substring(1, s.Length - 2);
        var b = new StringBuilder(s.Length);
        for (int i = 1; i < s.Length - 1; i++)
        {
            if (s[i] != '\\') { b.Append(s[i]); continue; }
            char c = s[++i];
            switch (c)
            {
                case 'b': b.Append('\b'); break;
                case 'f': b.Append('\f'); break;
                case 'n': b.Append('\n'); break;
                case 'r': b.Append('\r'); break;
                case 't': b.Append('\t'); break;
                case 'u': b.Append((char)int.Parse(s.Substring(i + 1, 4), NumberStyles.AllowHexSpecifier, CultureInfo.InvariantCulture)); i += 4; break;
                default: b.Append(c); break;
            }
        }
        return b.ToString();
    }
    public static string Quote(string s)
    {
        var b = new StringBuilder("\"");
        foreach (char c in s)
            if (c == '"' || c == '\\') b.Append('\\').Append(c);
            else if (c < 32) b.Append("\\u").Append(((int)c).ToString("x4"));
            else b.Append(c);
        return b.Append('"').ToString();
    }

    /* The same contents always the same text, for comparing. `cloud` also
       evens out what the database does to a row on its way through: it drops
       nulls and empty lists and objects, and hands an object whose names are
       0, 1, 2 back as a list. null when nothing is left. */
    public static string Canon(string raw, bool cloud)
    {
        var j = new Json(new StringReader(raw));
        return j.Canon(cloud) ?? "null";
    }
    string Canon(bool cloud)
    {
        char c = Peek();
        if (c == '"') return Quote(String());
        if (c != '{' && c != '[')
        {
            string v = Raw();
            double d;
            if (cloud && v == "null") return null;
            if (v == "true" || v == "false" || v == "null") return v;
            return double.TryParse(v, NumberStyles.Float, CultureInfo.InvariantCulture, out d) ? d.ToString("R", CultureInfo.InvariantCulture) : v;
        }
        var parts = new SortedDictionary<string, string>(StringComparer.Ordinal);
        if (c == '{') Object(k => { string v = Canon(cloud); if (v != null) parts[k] = v; });
        else { int i = 0; Array(() => { string v = Canon(cloud), k = cloud ? i.ToString() : i.ToString("d9"); i++; if (v != null) parts[k] = v; }); }
        if (cloud && parts.Count == 0) return null;
        var b = new StringBuilder();
        b.Append(cloud || c == '{' ? '{' : '[');
        foreach (var kv in parts) b.Append(Quote(kv.Key)).Append(':').Append(kv.Value).Append(',');
        return b.Append(cloud || c == '{' ? '}' : ']').ToString();
    }
}

/* ══ SQLite, the copy inside Windows (winsqlite3.dll, Windows 10 and later) ══ */
class Db
{
    public static readonly object Gate = new object();
    const string LIB = "winsqlite3";
    const CallingConvention CC = CallingConvention.StdCall;
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_open_v2(byte[] file, out IntPtr db, int flags, IntPtr vfs);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_close_v2(IntPtr db);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_busy_timeout(IntPtr db, int ms);
    [DllImport(LIB, CallingConvention = CC)] static extern IntPtr sqlite3_errmsg(IntPtr db);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_prepare_v2(IntPtr db, byte[] sql, int n, out IntPtr st, IntPtr tail);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_step(IntPtr st);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_reset(IntPtr st);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_finalize(IntPtr st);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_bind_text(IntPtr st, int i, byte[] v, int n, IntPtr free);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_bind_int64(IntPtr st, int i, long v);
    [DllImport(LIB, CallingConvention = CC)] static extern IntPtr sqlite3_column_text(IntPtr st, int i);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_column_bytes(IntPtr st, int i);
    const int ROW = 100, DONE = 101;
    static readonly IntPtr COPY = new IntPtr(-1);   /* SQLite takes its own copy of the text */

    IntPtr db;
    /* a statement is compiled once and kept */
    readonly Dictionary<string, IntPtr> ready = new Dictionary<string, IntPtr>();

    public Db(string file, bool write)
    {
        int rc = sqlite3_open_v2(Z(file), out db, write ? 6 : 1, IntPtr.Zero);   /* 6: read, write, create */
        if (rc != 0) throw new IOException("SQLite " + rc + " opening " + file);
        sqlite3_busy_timeout(db, 5000);
        if (!write) return;
        One("pragma journal_mode=wal");
        Run("pragma synchronous=normal");
        Run("create table if not exists rows (id text primary key, type text, date text, key text, updated_at text, deleted int, heard int, row text) without rowid");
        Run("create index if not exists rows_day on rows (type, date)");
        Run("create index if not exists rows_new on rows (updated_at)");
        Run("create table if not exists meta (k text primary key, v text) without rowid");
        /* at: the time of the copy sent. state: 0 to send, 1 sent and not yet heard back, 2 refused */
        Run("create table if not exists outbox (id text primary key, at text, state int, redo text) without rowid");
        Run("update outbox set state = 0 where state = 1");
        Run("pragma user_version=1");
        LoadOutbox();
    }

    /* ── the outbox ── its ids are also held here, so the thousands of rows
       heard on every listen cost no look-up */
    readonly HashSet<string> owed = new HashSet<string>(StringComparer.Ordinal);
    public bool Owed;   /* a row heard needs sending again */
    public void LoadOutbox() { lock (Gate) { owed.Clear(); Each("select id from outbox", id => owed.Add(id)); } }
    public void Owe(string id, string redo) { lock (Gate) { Do("insert or replace into outbox (id, at, state, redo) values (?, '', 0, ?)", id, redo); owed.Add(id); } }
    public void Paid(string id) { lock (Gate) { Do("delete from outbox where id = ?", id); owed.Remove(id); } }
    /* only the copy that was sent: a change made since still has to go */
    public void Sent(string id, string at, long state) { lock (Gate) Do("update outbox set state = ?, at = ? where id = ? and (select updated_at from rows where rows.id = outbox.id) = ?", state, at, id, at); }
    public List<string> Owing(int most)
    {
        var a = new List<string>();
        lock (Gate) Each("select id from outbox where state = 0 limit " + most, id => a.Add(id));
        return a;
    }
    /* A row made here. `heard` null keeps what is known of the cloud's copy. */
    public void Keep(Row r, string heard)
    {
        if (heard == null) heard = One("select heard from rows where id = ?", r.Id);
        Put(r, heard == "" ? 0L : long.Parse(heard, CultureInfo.InvariantCulture));
    }
    void Put(Row r, long heard)
    {
        Do("insert or replace into rows (id, type, date, key, updated_at, deleted, heard, row) values (?, ?, ?, ?, ?, ?, ?, ?)",
            r.Id, r.Type, r.Date, r.Key, r.At, r.Deleted ? 1L : 0L, heard, r.Raw);
    }

    /* Takes one row from the cloud. True when what is held changed. */
    public bool Take(Row r, Merge merge)
    {
        IntPtr st = Bind("select heard, row from rows where id = ?", r.Id);
        string heard = null, held = null;
        if (Step(st) == ROW) { heard = Col(st, 0); held = Col(st, 1); }
        sqlite3_reset(st);
        /* the very text heard last time: the two-day window sends each row again on every listen */
        if (heard != null && heard == r.Heard.ToString(CultureInfo.InvariantCulture)) return false;
        Row keep = r;
        if (held != null)
        {
            string won = merge.Settle(r.Id, held, r.Raw);
            keep = Row.Read(won);
            if (keep == null) throw new FormatException("records.js gave back no row for " + r.Type);
            if (owed.Contains(r.Id))
            {
                /* the cloud holds it, or something newer still. Otherwise another
                   device wrote over it, or both edits were joined: it goes again */
                if (string.CompareOrdinal(keep.At, r.At) <= 0) Paid(r.Id);
                else if (One("select state from outbox where id = ?", r.Id) != "0") { Do("update outbox set state = 0 where id = ?", r.Id); Owed = true; }
            }
            if (Json.Canon(won, false) == Json.Canon(held, false))
            {
                Do("update rows set heard = ? where id = ?", r.Heard, r.Id);
                return false;
            }
        }
        Put(keep, r.Heard);
        return true;
    }

    public string Meta(string k) { lock (Gate) return One("select v from meta where k = ?", k); }
    public void Meta(string k, string v) { lock (Gate) Do("insert or replace into meta (k, v) values (?, ?)", k, v); }
    /* after the first copy the log beside the file is as big as the file */
    public void Tidy() { lock (Gate) One("pragma wal_checkpoint(truncate)"); }

    public void Run(string sql) { Do(sql); }
    void Do(string sql, params object[] v)
    {
        IntPtr st = Bind(sql, v);
        int rc = Step(st);
        sqlite3_reset(st);
        if (rc != DONE && rc != ROW) Fail(rc);
    }
    /* the first column of every row, one at a time */
    public void Each(string sql, Action<string> take)
    {
        IntPtr st = Bind(sql);
        try { while (Step(st) == ROW) take(Col(st, 0)); }
        finally { sqlite3_reset(st); }
    }
    /* the first column of the first row, "" for none */
    public string One(string sql, params object[] v)
    {
        IntPtr st = Bind(sql, v);
        string s = Step(st) == ROW ? Col(st, 0) : "";
        sqlite3_reset(st);
        return s ?? "";
    }
    IntPtr Bind(string sql, params object[] v)
    {
        IntPtr st;
        if (!ready.TryGetValue(sql, out st))
        {
            int rc = sqlite3_prepare_v2(db, Z(sql), -1, out st, IntPtr.Zero);
            if (rc != 0) Fail(rc);
            ready[sql] = st;
        }
        for (int i = 0; i < v.Length; i++)
        {
            int rc;
            if (v[i] is long) rc = sqlite3_bind_int64(st, i + 1, (long)v[i]);
            else { byte[] b = Encoding.UTF8.GetBytes((string)v[i]); rc = sqlite3_bind_text(st, i + 1, b.Length == 0 ? new byte[1] : b, b.Length, COPY); }
            if (rc != 0) Fail(rc);
        }
        return st;
    }
    int Step(IntPtr st) { int rc = sqlite3_step(st); if (rc != ROW && rc != DONE) { sqlite3_reset(st); Fail(rc); } return rc; }
    static string Col(IntPtr st, int i)
    {
        IntPtr p = sqlite3_column_text(st, i);
        if (p == IntPtr.Zero) return null;
        var b = new byte[sqlite3_column_bytes(st, i)];
        Marshal.Copy(p, b, 0, b.Length);
        return Encoding.UTF8.GetString(b);
    }
    void Fail(int rc) { throw new IOException("SQLite " + rc + ": " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db))); }
    static byte[] Z(string s) { return Encoding.UTF8.GetBytes(s + "\0"); }
    public void Close()
    {
        foreach (IntPtr st in ready.Values) sqlite3_finalize(st);
        ready.Clear();
        if (db != IntPtr.Zero) sqlite3_close_v2(db);
        db = IntPtr.Zero;
    }
}
