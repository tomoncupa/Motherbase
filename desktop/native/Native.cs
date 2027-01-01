/* ══════════════ what every native Motherbase window stands on ══════════════
   No browser. The rows come from the copy Store.exe keeps (NATIVE.md), the
   rules are the suite's own files in shared/, run as they are, and the look is
   the tokens shared/skins.js works out. A window adds only its own drawing.

     Rows    reads rows.db, and says when something in it changed
     Rules   runs shared/*.js on the rows a window needs, and sends what
             they write to Store.exe
     Look    the theme's colours, fonts and icons

   C# 5, for the compiler inside Windows. Nothing here ticks: a window hears
   of a change because Store.exe touched a file.                            */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using Jint;
using Jint.Native;
using Path = System.IO.Path;

static class Native
{
    public static string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Motherbase");
    public static bool Trial;
    public static string Here = AppDomain.CurrentDomain.BaseDirectory;
    public static string Shared { get { return Path.GetFullPath(Path.Combine(Here, "..", "shared")); } }

    /* `--dir <folder>` is a test copy: its own rows, never the real ones */
    public static void Start(string[] args)
    {
        AppDomain.CurrentDomain.AssemblyResolve += Inside;
        int i = Array.IndexOf(args, "--from");
        if (i > -1 && i + 1 < args.Length) Here = Path.GetDirectoryName(args[i + 1]) + Path.DirectorySeparatorChar;
        i = Array.IndexOf(args, "--dir");
        if (i > -1 && i + 1 < args.Length) Dir = Path.GetFullPath(args[i + 1]);
        /* a copy on trial never takes the screen, the shortcut or the overlay's place */
        Trial = i > -1 && Array.IndexOf(args, "--whole") < 0;
        Directory.CreateDirectory(Dir);
    }

    /* Jint and what it needs are inside the exe, asked for by name alone */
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

    static readonly object gate = new object();
    public static void Log(string s)
    {
        lock (gate)
            try
            {
                string f = Path.Combine(Dir, Path.GetFileNameWithoutExtension(Assembly.GetExecutingAssembly().Location) + ".log");
                if (File.Exists(f) && new FileInfo(f).Length > 200000) File.Delete(f);
                File.AppendAllText(f, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ", CultureInfo.InvariantCulture) + s + "\r\n");
            }
            catch { }
    }
}

/* ══ where a window lives ══
   Never in the Motherbase folder: Windows will not let a running program be
   replaced, so an update would stop at it. Started from there, it copies
   itself to %LOCALAPPDATA%\Motherbase\bin and runs that copy, with `--from`
   saying where it came from, which is where shared/ and its fonts still are.
   When a new build lands there it starts it, and the new one takes over.
   Store.exe does the same (Store.cs, living in bin\).                     */
class Home : IDisposable
{
    readonly Mutex one;
    readonly EventWaitHandle quit;
    FileSystemWatcher watch;
    Timer settle;
    Home(string name) { one = new Mutex(false, name); quit = new EventWaitHandle(false, EventResetMode.AutoReset, name + ".quit"); }

    static string Me { get { return Assembly.GetExecutingAssembly().Location; } }
    static bool Claim(Mutex m, int ms) { try { return m.WaitOne(ms); } catch (AbandonedMutexException) { return true; } }
    static string From(string[] a) { int i = Array.IndexOf(a, "--from"); return i > -1 && i + 1 < a.Length ? a[i + 1] : null; }

    /* null when this start is over: another copy runs, or bin\'s was started */
    public static Home In(string name, string[] args, bool stay)
    {
        var h = new Home(name);
        if (stay || From(args) != null)
        {
            if (Claim(h.one, stay ? 0 : 5000)) return h;
            h.Dispose(); return null;
        }
        string me = Me, home = Path.Combine(Native.Dir, "bin", Path.GetFileName(me));
        try
        {
            if (!Claim(h.one, 0))
            {
                if (Same(me, home)) return null;
                h.quit.Set();
                if (!Claim(h.one, 20000)) { Native.Log("the running copy did not close, so it stays"); return null; }
            }
            h.quit.Reset();
            Directory.CreateDirectory(Path.GetDirectoryName(home));
            /* the old one lets go of its file a moment after its claim */
            for (int i = 0; !Same(me, home); i++)
            {
                try { File.Copy(me, home, true); }
                catch (IOException) { if (i == 20) throw; Thread.Sleep(250); }
                catch (UnauthorizedAccessException) { if (i == 20) throw; Thread.Sleep(250); }
            }
            h.one.ReleaseMutex();
        }
        catch (Exception x) { Native.Log("could not move in: " + x.Message); return h; }   /* run from here, then */
        h.Dispose();
        Start(home, args, me);
        return null;
    }
    static void Start(string exe, string[] args, string from)
    {
        var b = new StringBuilder();
        for (int i = 0; i < args.Length; i++) { if (args[i] == "--from") { i++; continue; } b.Append('"').Append(args[i].TrimEnd('\\')).Append("\" "); }
        if (from != null) b.Append("--from \"").Append(from).Append('"');
        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(exe, b.ToString()) { UseShellExecute = false, WorkingDirectory = Native.Dir }).Dispose();
    }
    static bool Same(string a, string b)
    {
        try
        {
            var x = new FileInfo(a); var y = new FileInfo(b);
            if (!x.Exists || !y.Exists || x.Length != y.Length) return false;
            byte[] p = File.ReadAllBytes(a), q = File.ReadAllBytes(b);
            for (int i = 0; i < p.Length; i++) if (p[i] != q[i]) return false;
            return true;
        }
        catch (IOException) { return false; }
    }

    /* `busy` is asked before anything is closed: never while he is typing.
       Windows says when the file changes; it is read once still for 20 s. */
    public void Watch(string[] args, Func<bool> busy, Action close)
    {
        ThreadPool.RegisterWaitForSingleObject(quit, (s, t) => { if (!busy()) close(); }, null, Timeout.Infinite, false);
        string from = From(args), me = Me;
        if (from == null) return;
        settle = new Timer(_ =>
        {
            try
            {
                if (!File.Exists(from) || Same(from, me)) return;
                if (busy()) { settle.Change(60000, Timeout.Infinite); return; }
                Native.Log("a new build is here");
                Start(from, args, null);
            }
            /* half a file, or not a program: the next change tries again */
            catch (Exception x) { Native.Log("the new build would not start: " + x.Message); }
        });
        try
        {
            watch = new FileSystemWatcher(Path.GetDirectoryName(from), Path.GetFileName(from));
            FileSystemEventHandler say = (s, e) => settle.Change(20000, Timeout.Infinite);
            watch.Changed += say; watch.Created += say;
            watch.Renamed += (s, e) => settle.Change(20000, Timeout.Infinite);
            watch.EnableRaisingEvents = true;
        }
        catch (Exception x) { Native.Log("not watching for new builds: " + x.Message); }
        settle.Change(20000, Timeout.Infinite);   /* one that landed while it was closed */
    }
    public void Dispose()
    {
        if (watch != null) watch.Dispose();
        if (settle != null) settle.Dispose();
        try { one.ReleaseMutex(); } catch (ApplicationException) { }
        one.Dispose(); quit.Dispose();
    }
}

/* ══ the rows, read only ══ */
class Rows : IDisposable
{
    const string LIB = "winsqlite3";
    const CallingConvention CC = CallingConvention.StdCall;
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_open_v2(byte[] file, out IntPtr db, int flags, IntPtr vfs);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_close_v2(IntPtr db);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_busy_timeout(IntPtr db, int ms);
    [DllImport(LIB, CallingConvention = CC)] static extern IntPtr sqlite3_errmsg(IntPtr db);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_prepare_v2(IntPtr db, byte[] sql, int n, out IntPtr st, IntPtr tail);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_step(IntPtr st);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_finalize(IntPtr st);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_bind_text(IntPtr st, int i, byte[] v, int n, IntPtr free);
    [DllImport(LIB, CallingConvention = CC)] static extern IntPtr sqlite3_column_text(IntPtr st, int i);
    [DllImport(LIB, CallingConvention = CC)] static extern int sqlite3_column_bytes(IntPtr st, int i);

    IntPtr db;
    FileSystemWatcher watch;
    static string DbFile { get { return Path.Combine(Native.Dir, "rows.db"); } }

    /* false until Store.exe has made the file */
    public bool Open()
    {
        if (db != IntPtr.Zero) return true;
        if (!File.Exists(DbFile)) return false;
        IntPtr d;
        if (sqlite3_open_v2(Encoding.UTF8.GetBytes(DbFile + "\0"), out d, 1, IntPtr.Zero) != 0)
        {
            if (d != IntPtr.Zero) sqlite3_close_v2(d);
            return false;
        }
        sqlite3_busy_timeout(d, 2000);
        db = d;
        return true;
    }

    /* the one answer to a question that has one */
    public string One(string sql)
    {
        IntPtr st;
        if (sqlite3_prepare_v2(db, Encoding.UTF8.GetBytes(sql + "\0"), -1, out st, IntPtr.Zero) != 0) throw new IOException("SQLite: " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db)));
        try { return sqlite3_step(st) == 100 ? Col(st, 0) : ""; }
        finally { sqlite3_finalize(st); }
    }

    /* two columns of every row the question finds: id and the row itself */
    public void Each(string where, Action<string, string> take, params string[] v)
    {
        IntPtr st;
        int rc = sqlite3_prepare_v2(db, Encoding.UTF8.GetBytes("select id, row from rows where " + where + "\0"), -1, out st, IntPtr.Zero);
        if (rc != 0) throw new IOException("SQLite " + rc + ": " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db)));
        try
        {
            for (int i = 0; i < v.Length; i++)
            {
                byte[] b = Encoding.UTF8.GetBytes(v[i]);
                sqlite3_bind_text(st, i + 1, b.Length == 0 ? new byte[1] : b, b.Length, new IntPtr(-1));
            }
            while ((rc = sqlite3_step(st)) == 100) take(Col(st, 0), Col(st, 1));
            if (rc != 101) throw new IOException("SQLite " + rc + ": " + Marshal.PtrToStringAnsi(sqlite3_errmsg(db)));
        }
        finally { sqlite3_finalize(st); }
    }
    static string Col(IntPtr st, int i)
    {
        IntPtr p = sqlite3_column_text(st, i);
        if (p == IntPtr.Zero) return "";
        var b = new byte[sqlite3_column_bytes(st, i)];
        Marshal.Copy(p, b, 0, b.Length);
        return Encoding.UTF8.GetString(b);
    }

    /* Calls back, off the window's own thread, with the types that changed;
       null is "anything". Windows tells it, nothing asks. */
    public void Changed(Action<HashSet<string>> tell)
    {
        watch = new FileSystemWatcher(Native.Dir, "changed.json");
        watch.NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.FileName | NotifyFilters.Size;
        FileSystemEventHandler h = (o, e) => tell(Types());
        watch.Changed += h; watch.Created += h;
        watch.Renamed += (o, e) => tell(Types());
        watch.EnableRaisingEvents = true;
    }
    static HashSet<string> Types()
    {
        for (int i = 0; i < 3; i++)
            try
            {
                string s;
                using (var f = new FileStream(Path.Combine(Native.Dir, "changed.json"), FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                using (var r = new StreamReader(f, Encoding.UTF8)) s = r.ReadToEnd();
                Match m = Regex.Match(s, "\"types\"\\s*:\\s*\\[([^\\]]*)\\]");
                if (!m.Success) return null;
                var set = new HashSet<string>();
                foreach (Match t in Regex.Matches(m.Groups[1].Value, "\"([^\"]+)\"")) set.Add(t.Groups[1].Value);
                return set;
            }
            catch (IOException) { Thread.Sleep(20); }
        return null;
    }

    public void Dispose()
    {
        if (watch != null) watch.Dispose();
        if (db != IntPtr.Zero) sqlite3_close_v2(db);
        db = IntPtr.Zero;
    }
}

/* ══ the suite's own rules ══
   One interpreter, used from the window's thread only. */
class Rules
{
    /* what a page would have had. Nothing is stored: the rows are Store.exe's */
    const string HOST =
        "var window=globalThis,self=globalThis,_t=[];" +
        "var localStorage={getItem:function(){return null},setItem:function(){},removeItem:function(){},key:function(){return null},length:0};" +
        "var console={log:function(){},warn:function(){},error:function(){}};" +
        "function setTimeout(f){_t.push(f);return _t.length}function clearTimeout(){}function setInterval(){return 0}function clearInterval(){}" +
        "function addEventListener(){}var performance={now:function(){return Date.now()}};var location={protocol:'app:',pathname:'/',search:''};" +
        "function _run(){for(var i=0;i<5&&_t.length;i++)_t.splice(0).forEach(function(f){f()})}";

    /* Writes made while a rule runs are kept as the changes they were, so
       Store.exe makes them again on the row as it is by then. Only the
       outermost call: Rec.patch ends in Rec.set. A write that changed
       nothing is not one. */
    const string TAPE =
        "var _ops=null,_deep=0;['set','patch','del'].forEach(function(w){var was=Rec[w];Rec[w]=function(type,date,key,x){" +
        "var id=Rec.idOf(type,date,key),old=Rec._rows[id];_deep++;try{var r=was.apply(Rec,arguments)}finally{_deep--}" +
        "if(_ops&&!_deep&&Rec._rows[id]!==old){var o={'do':w,type:type,date:date||null,key:String(key)};" +
        "if(w=='set')o.payload=x;if(w=='patch'){o.changes={};o.drop=[];Object.keys(x).forEach(function(f){if(x[f]===undefined)o.drop.push(f);else o.changes[f]=x[f]})}" +
        "_ops.push(JSON.stringify(o))}return r}});" +
        /* rows that come with a time of their own, a client's send say: each that won goes over whole */
        "(function(){var was=Rec.merge;Rec.merge=function(l){if(!_ops||_deep)return was.apply(Rec,arguments);var old=l.map(function(r){return Rec._rows[r.id]});_deep++;try{var n=was.apply(Rec,arguments)}finally{_deep--}" +
        "l.forEach(function(r,i){var now=Rec._rows[r.id];if(now&&now!==old[i]&&!(old[i]&&old[i].updated_at===now.updated_at))_ops.push(JSON.stringify({'do':'merge',type:r.type,date:r.date||null,key:String(r.key),row:now}))});return n}})();" +
        "function _do(f,by,a){_ops=[];var r;try{r=f.apply(null,a||[])}finally{var o=_ops;_ops=null;_run()}" +
        "return {r:r==null?'':String(r),n:o.length,file:'{\"kind\":\"motherbase-write\",\"by\":'+JSON.stringify(by)+',\"t\":\"'+new Date().toISOString()+'\",\"ops\":['+o.join(',')+']}'}}" +
        "function _merge(s){Rec.merge(JSON.parse(s));_run()}";

    readonly Engine e;
    readonly string by;
    readonly Dictionary<string, string> held = new Dictionary<string, string>(StringComparer.Ordinal);
    static int count;

    public Rules(string app, params string[] files)
    {
        by = app;
        e = Fresh();
        foreach (string f in files) Run(File.ReadAllText(Path.Combine(Native.Shared, f), Encoding.UTF8));
        Run("_run();Rec.need();_run();Rec.declare(" + Quote(app) + ",[]);" + TAPE);
    }
    public static Engine Fresh()
    {
        var x = new Engine(o => o.LocalTimeZone(TimeZoneInfo.Local));
        x.Execute(HOST);
        return x;
    }
    public void Run(string js) { e.Execute(js); }
    public JsValue Ask(string js) { return e.Evaluate(js); }

    /* The rows these questions find, only those not handed over already.
       True when there were any. */
    public bool Feed(Rows rows, IEnumerable<string[]> questions)
    {
        string s = Fresh(rows, questions);
        if (s == "[]") return false;
        e.Invoke("_merge", s);
        return true;
    }
    public string Fresh(Rows rows, IEnumerable<string[]> questions)
    {
        var fresh = new StringBuilder("[");
        foreach (string[] q in questions)
        {
            var v = new string[q.Length - 1];
            Array.Copy(q, 1, v, 0, v.Length);
            rows.Each(q[0], (id, row) =>
            {
                string was;
                if (held.TryGetValue(id, out was) && was == row) return;
                held[id] = row;
                if (fresh.Length > 1) fresh.Append(',');
                fresh.Append(row);
            }, v);
        }
        return fresh.Append(']').ToString();
    }

    /* Lends the rules something of this program's */
    public void Give(string name, Delegate f) { e.SetValue(name, f); }

    /* Runs one by name; for the ones that write nothing */
    public JsValue Call(string fn, params object[] args) { return e.Invoke(fn, args); }

    /* Runs one of the rules by name and hands what it wrote to Store.exe */
    /* never Array.Construct: one number alone would be a length, as in new Array(2) */
    public string Do(string fn, params object[] args)
    {
        var a = new JsValue[args.Length];
        for (int i = 0; i < a.Length; i++) a[i] = JsValue.FromObject(e, args[i]);
        var o = e.Invoke("_do", e.Evaluate(fn), by, new JsArray(e, a)).AsObject();
        if (o.Get("n").AsNumber() > 0) Send(o.Get("file").AsString());
        return o.Get("r").AsString();
    }
    /* written under another name first, so it is never read half done */
    public static void Send(string text)
    {
        string dir = Path.Combine(Native.Dir, "writes");
        Directory.CreateDirectory(dir);
        long ms = (DateTime.UtcNow.Ticks - 621355968000000000L) / 10000;
        string name = Path.Combine(dir, ms.ToString("D13", CultureInfo.InvariantCulture) + "-" +
            System.Diagnostics.Process.GetCurrentProcess().Id + "-" + Interlocked.Increment(ref count).ToString("D4", CultureInfo.InvariantCulture));
        File.WriteAllText(name + ".part", text, new UTF8Encoding(false));
        File.Move(name + ".part", name + ".json");
        Last = Path.GetFileName(name) + ".json";
    }
    /* the last file handed over, for a send that may be cleared only once its rows are in */
    public static volatile string Last = "";
    public static string Quote(string s)
    {
        var b = new StringBuilder("\"");
        foreach (char c in s ?? "")
            if (c == '"' || c == '\\') b.Append('\\').Append(c);
            else if (c < ' ' || c == '\u2028' || c == '\u2029') b.Append("\\u").Append(((int)c).ToString("x4"));
            else b.Append(c);
        return b.Append('"').ToString();
    }
}

/* ══ the look: shared/skins.js and shared/icons.js, asked once at the start ══
   The theme is the one picked in STYLE for the whole suite: the setting row
   `suite.skin`, which every device and every program reads (Tom, 2027-01-01:
   "Themes will always be system wide"). Block until there is one. A window
   asks `Turned` when a setting or a theme changes, and draws itself again. */
static class Look
{
    static readonly Dictionary<string, string> tokens = new Dictionary<string, string>();
    static readonly Dictionary<string, string> icons = new Dictionary<string, string>();
    static double stroke = 1.6;
    static FontFamily body, display;
    static readonly Dictionary<string, string> facts = new Dictionary<string, string>();
    static string now = "block\n";
    /* whatever was worked out from the old theme's colours */
    public static event Action Cleared;

    /* the theme picked, and its own row when it is one he saved */
    static string Chosen()
    {
        string id = "block", own = "";
        try
        {
            using (var r = new Rows())
            {
                if (!r.Open()) return now;
                r.Each("type = 'setting' and key = 'suite.skin' and deleted = 0", (i, row) =>
                {
                    var p = Payload(row); object v;
                    if (p != null && p.TryGetValue("v", out v) && v is string && Regex.IsMatch((string)v, @"^[\w-]+$")) id = (string)v;
                });
                r.Each("type = 'skin' and key = ? and deleted = 0", (i, row) => { var p = Payload(row); if (p != null && p.ContainsKey("base")) own = Json.Serialize(p); }, id);
            }
        }
        catch (Exception x) { Native.Log("the theme: " + x.Message); return now; }
        return id + "\n" + own;
    }
    static readonly System.Web.Script.Serialization.JavaScriptSerializer Json = new System.Web.Script.Serialization.JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    static Dictionary<string, object> Payload(string row)
    {
        var d = Json.DeserializeObject(row) as Dictionary<string, object>; object p;
        return d != null && d.TryGetValue("payload", out p) ? p as Dictionary<string, object> : null;
    }
    /* is another theme picked than the one drawn? */
    public static bool Turned { get { return Chosen() != now; } }

    /* `roles` are the icons this window draws. Working them out loads two big
       files, so the answer is kept until either file changes. */
    public static void Load(params string[] roles)
    {
        now = Chosen();
        string skin = now.Substring(0, now.IndexOf('\n')), own = now.Substring(skin.Length + 1);
        tokens.Clear(); icons.Clear(); facts.Clear(); brushes.Clear();
        if (Cleared != null) Cleared();
        string js = Path.Combine(Native.Shared, "skins.js"), ico = Path.Combine(Native.Shared, "icons.js");
        string stamp = skin + (own == "" ? "" : "-" + Sum(own)) + " " + string.Join(",", roles) + " " + File.GetLastWriteTimeUtc(js).Ticks + " " + File.GetLastWriteTimeUtc(ico).Ticks
            + (Array.IndexOf(roles, "svg:app.cal") < 0 ? "" : " " + DateTime.Now.ToString("yyyy-MM-dd"));     /* CAL's icon has the date on it */
        /* one file a window, or two windows would keep working out each other's */
        string kept = Path.Combine(Native.Dir, "look-" + skin + "-" + Path.GetFileNameWithoutExtension(Assembly.GetExecutingAssembly().Location) + ".txt");
        string[] lines = null;
        try { if (File.Exists(kept)) { lines = File.ReadAllLines(kept, Encoding.UTF8); if (lines.Length < 20 || lines[0] != stamp) lines = null; } } catch (IOException) { }
        if (lines == null)
        {
            lines = (stamp + "\n" + Work(js, ico, skin, own, roles)).Split('\n');
            try { File.WriteAllLines(kept, lines, new UTF8Encoding(false)); } catch (IOException) { }
        }
        foreach (string l in lines)
        {
            int i = l.IndexOf('\t');
            if (i < 0) continue;
            string k = l.Substring(0, i), v = l.Substring(i + 1);
            if (k[0] == '@') facts[k] = v;
            else if (k == "stroke") stroke = double.Parse(v, CultureInfo.InvariantCulture);
            else if (k.StartsWith("--", StringComparison.Ordinal)) tokens[k] = v;
            else icons[k] = v;
        }
        body = Font(tokens["--font-body"]); display = Font(tokens["--font-display"]);
    }
    static string Sum(string s) { uint h = 2166136261; foreach (char c in s) h = unchecked((h ^ c) * 16777619); return h.ToString("x8"); }
    /* On a light page an app's picture is drawn darker, and a white one in the
       reading colour, as skins.js does for the web (mb-art, mb-wht). */
    static string Work(string js, string ico, string skin, string own, string[] roles)
    {
        Engine e = Rules.Fresh();
        e.Execute(File.ReadAllText(js, Encoding.UTF8));
        e.Execute(File.ReadAllText(ico, Encoding.UTF8));
        var want = new StringBuilder("[");
        foreach (string r in roles) want.Append(want.Length > 1 ? "," : "").Append(Rules.Quote(r));
        return e.Evaluate("(function(){var s=" + (own == "" ? "Skins.get(" + Rules.Quote(skin) + ")" : own) + "||Skins.get('block'),t=Skins.tokensFor(s),o=[];" +
            "var day=s.mode==='light',dark=function(v){return !day?v:v.replace(/#[0-9a-f]{6}\\b/gi,function(h){if(/^#E8EDF3$/i.test(h))return t['--text-1'];" +
            "return '#'+[1,3,5].map(function(i){return ('0'+Math.round(parseInt(h.substr(i,2),16)*.66).toString(16)).slice(-2)}).join('')})};" +
            "o.push('@mode\\t'+(s.mode||'dark'));var hex=function(c){return /^#[0-9a-f]{6}$/i.test(String(c||''))},num=function(v,d){v=parseFloat(v);return isFinite(v)?v:d},p=s.page||{},c=s.cards||{};" +
            "if(p.kind==='gradient'){var cs=(p.colors||[]).filter(hex);if(cs.length>1)o.push('@page\\tg '+num(p.angle,180)+' '+cs.map(function(x,i){return x+' '+num((p.stops||[])[i],Math.round(i*100/(cs.length-1)))}).join(' '))}" +
            "if(p.kind==='mesh')o.push('@page\\tm '+(p.spots||[]).filter(function(x){return x&&hex(x.c)}).slice(0,5).map(function(x){return x.c+' '+num(x.x,50)+' '+num(x.y,50)+' '+num(x.r,44)}).join(' '));" +
            "if(c.kind==='cycle')o.push('@cards\\t'+(c.every?1:0)+' '+num(c.mix,35)+' '+(c.colors||[]).filter(hex).join(' '));" +
            "Object.keys(t).forEach(function(k){o.push(k+'\\t'+String(t[k]).replace(/\\s+/g,' '))});" +
            "o.push('stroke\\t'+((s.icon&&s.icon.weight)||1.6));" +
            want + "].forEach(function(r){if(r.indexOf('svg:')==0){o.push(r+'\t'+dark(Icons.svg(r.slice(4),{size:24,weight:2.1,art:true})));return}var d=[],m,x=/ d=\"([^\"]+)\"/g,v=Icons.svg(r,{size:24});while(m=x.exec(v))d.push(m[1]);o.push(r+'\\t'+d.join(' '))});" +
            "return o.join('\\n')})()").AsString();
    }

    /* a family that is not here (no .ttf made for it) falls to Windows' own */
    static FontFamily Font(string css)
    {
        return Family(css.Split(',')[0].Trim(' ', '\'', '"'));
    }
    public static FontFamily Family(string name)
    {
        string dir = Path.Combine(Native.Here, "native", "fonts") + Path.DirectorySeparatorChar;
        return new FontFamily(new Uri(dir), "./#" + name + ", Segoe UI");
    }

    public static FontFamily Body { get { return body; } }
    public static FontFamily Display { get { return display; } }
    /* a role asked for as `svg:<role>` is the whole drawing, with its own colours */
    public static bool Has(string role) { string d; return icons.TryGetValue(role, out d) && d != ""; }
    public static string Svg(string role) { return icons[role]; }
    /* something the theme says that is not a token: its mode, its page, its cards */
    public static string Fact(string k) { string v; return facts.TryGetValue(k, out v) ? v : ""; }
    public static bool Light { get { return Fact("@mode") == "light"; } }
    /* a control's corner, and a card's */
    public static CornerRadius Edge { get { return new CornerRadius(Math.Min(14, Px("--radius-md"))); } }
    public static CornerRadius CardEdge { get { return new CornerRadius(Math.Min(24, Px("--radius-lg"))); } }
    public static bool HasToken(string k) { return tokens.ContainsKey(k); }
    public static string Token(string k)
    {
        string v;
        /* a name no theme has: said in the log and drawn as words are, never a crash */
        if (!tokens.TryGetValue(k, out v)) { Native.Log("no token " + k); if (k == "--text-1") return "#FFFFFF"; return Token("--text-1"); }
        Match m = Regex.Match(v, @"^var\((--[\w-]+)\)$");
        return m.Success ? Token(m.Groups[1].Value) : v;
    }
    public static double Px(string k) { return double.Parse(Regex.Match(Token(k), @"^-?[\d.]+").Value, CultureInfo.InvariantCulture); }
    public static Color Colour(string k) { return (Color)ColorConverter.ConvertFromString(Token(k)); }
    static readonly Dictionary<string, SolidColorBrush> brushes = new Dictionary<string, SolidColorBrush>();
    public static SolidColorBrush Brush(string k)
    {
        SolidColorBrush b;
        if (brushes.TryGetValue(k, out b)) return b;
        b = new SolidColorBrush(Colour(k));
        b.Freeze();
        return brushes[k] = b;
    }

    /* One of the suite's drawings. The stroke is the theme's on a 24 grid, so
       it is scaled with the drawing, as an .svg is. */
    public static Shape Icon(string role, double size, Brush b)
    {
        var p = new System.Windows.Shapes.Path();
        p.Data = Drawing(role);
        p.Stroke = b; p.StrokeThickness = stroke * size / 24;
        p.StrokeStartLineCap = p.StrokeEndLineCap = PenLineCap.Round;
        p.StrokeLineJoin = PenLineJoin.Round;
        p.LayoutTransform = null;
        var g = p.Data.Clone();
        g.Transform = new ScaleTransform(size / 24, size / 24);
        g.Freeze();
        p.Data = g;
        p.Width = p.Height = size;
        return p;
    }
    /* one word with its letters set apart, which Windows' own text cannot do */
    public static FrameworkElement Spaced(string s, double px, double em, Brush b)
    {
        var w = new StackPanel { Orientation = Orientation.Horizontal };
        foreach (char c in s)
            w.Children.Add(new TextBlock { Text = c == ' ' ? "\u00a0" : c.ToString(), FontFamily = display, FontWeight = FontWeights.Bold, FontSize = px, Foreground = b, Margin = new Thickness(0, 0, px * em, 0) });
        return w;
    }
    static Geometry Drawing(string role)
    {
        string d;
        return icons.TryGetValue(role, out d) && d != "" ? Geometry.Parse(Plain(d)) : Geometry.Empty;
    }
    /* .svg lets an arc's two flags run into the number after them ("0 01-2.5"),
       which Windows' reader does not take. Every number apart. */
    public static string Plain(string d)
    {
        var o = new StringBuilder();
        foreach (Match m in Regex.Matches(d, @"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)"))
        {
            string c = m.Groups[1].Value, rest = m.Groups[2].Value;
            o.Append(c);
            bool arc = c == "a" || c == "A";
            int at = 0, n = 0;
            while (at < rest.Length)
            {
                if (" ,\t\r\n".IndexOf(rest[at]) > -1) { at++; continue; }
                Match x = arc && (n % 7 == 3 || n % 7 == 4) ? new Regex(@"\G[01]").Match(rest, at) : new Regex(@"\G[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?").Match(rest, at);
                if (!x.Success) throw new FormatException("a drawing I cannot read: " + d);
                o.Append(' ').Append(x.Value);
                at += x.Length; n++;
            }
            o.Append(' ');
        }
        return o.ToString();
    }
}
