/* ══ An app's own file, drawn in Main Menu.exe ══
   The apps that are not drawn by hand (native\Status.cs and its like are) are
   read out of their own index.html and drawn by the engine beside this file:
   Site.cs runs the page, View.cs is the window onto it. No browser. This is
   what joins that to the board: the rows it reads, the writes it hands to
   Store.exe, what changed since, and where a press that leaves it goes. */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;

partial class Board
{
    /* the apps that are ready for it; the rest still open as web pages */
    static readonly HashSet<string> PAPER = new HashSet<string> { "wealth", "forge", "kitchen", "style", "loadout", "sheet", "review", "checkin", "speak", "system", "mix", "portion", "receipts", "arc", "cal",
        /* drawn by hand, but for a few screens of theirs: settings, LOG's Calendar, QUESTS' Board (Go, in Quests.cs) */ "status", "block", "coach", "log", "quest", "train", "flow" };
    readonly Dictionary<string, PaperApp> papers = new Dictionary<string, PaperApp>(); PaperApp pOn; Grid paper;
    static bool Papered(string app) { return PAPER.Contains(app) && File.Exists(Path.Combine(Native.Shared, "..", app, "index.html")); }

    /* a screen of an app that the window itself does not draw */
    void Rest(string app, string show) { if (Papered(app)) PaperTo(app, show); else Open(Bag.Write(new[] { app, show })); }
    /* a client's own TRAIN, from COACH. `want` is what coach/index.html's openTrain takes: an import, a block, or a
       day and a lift to stand on. Each is a page of its own, and only the last is kept. */
    void ClientTrain(string json)
    {
        Bag w = Bag.Read(json); string pid = w.S("pid"), q = "?client=" + Uri.EscapeDataString(pid) + (w.B("import") ? "&import=1" : "") + (w.S("block") != "" ? "&block=" + Uri.EscapeDataString(w.S("block")) : ""), key = "train" + q;
        foreach (string k in papers.Keys.Where(k => k.StartsWith("train?") && (k != key || w.B("import") || w.S("block") != "")).ToList()) { var old = papers[k]; if (pOn == old) PaperOff(); papers.Remove(k); paper.Children.Remove(old.View); old.Close(); }
        PaperTo(key, null); if (w.S("date") != "" && pOn != null) pOn.Run("Rec.ready(function(){var o=" + json.Replace("<", "\\u003c") + ";TRAIN.show('workout');TRAIN.go(o.date);if(o.ex){TRAIN.pickSn(o.date,o.sn);TRAIN.openExercise(o.ex)}})");
    }
    /* TRAIN fills a client it finds empty with starters, so it never opens on a store still being filled: that cost
       66 lifts their names once (2026-12-11) */
    static bool HasAll() { try { using (var r = new Rows()) return r.Open() && r.One("select v from meta where k = 'full'") == "1"; } catch (IOException) { return false; } }
    DispatcherTimer bills; /* a set logged there may owe WEALTH a session: COACH's rules look a moment later */
    void Billed() { Dispatcher.BeginInvoke(new Action(() => { if (bills == null) { bills = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) }; bills.Tick += (o, e) => { bills.Stop(); CoDo("_cafter", false); }; } bills.Stop(); bills.Start(); })); }
    void PaperTo(string app, string show)
    {
        if (!ready) return; if (paper == null) { paper = new Grid { Visibility = Visibility.Collapsed }; Grid.SetRow(paper, Grid.GetRow(scroll)); ((Panel)scroll.Parent).Children.Add(paper); }
        PaperApp p; if (!papers.TryGetValue(app, out p)) { p = papers[app] = new PaperApp(app == "log" && !string.IsNullOrEmpty(show) ? "log?show=" + (show == "tl" ? show : "mc") : app, ActualWidth, RowDefinitions[Grid.GetRow(scroll)].ActualHeight, PaperOut);      /* never a hidden part's size: that is 0, and the page then opened as a phone's and drew itself twice */
            if (app.StartsWith("train?")) p.Wrote = s => { if (s.Contains("\"cset\"")) Billed(); }; p.Idle = () => { if (pOn == p) return; papers.Remove(app); paper.Children.Remove(p.View); p.Close(); Swept(); }; Fewer(); paper.Children.Add(p.View); }
        if (pOn != p) { UIElement was = p.Drawn ? null : pOn != null ? pOn.View : qOn || sOn || bOn || cOn || lOn ? (UIElement)Host : scroll; Unghost(); Leave(); pOn = p; scroll.Visibility = Visibility.Collapsed; paper.Visibility = Visibility.Visible; foreach (UIElement x in paper.Children) x.Visibility = x == p.View ? Visibility.Visible : Visibility.Collapsed; p.Seen(true); Docks(dockApps); if (was != null) { Ghost(was); p.View.First = () => { p.Drawn = true; if (pOn == p) Unghost(); }; } }
        p.View.Focus(); if (!string.IsNullOrEmpty(show)) p.Show(show);
    }
    /* The last six pages stay ready; past that, the one left longest ago goes. Twenty at once held 1.8 GB. */
    const int KEEP = 6;
    void Fewer() { while (papers.Count > KEEP) { var old = papers.Values.Where(x => x != pOn && x.View.Visibility != Visibility.Visible && (DateTime.UtcNow - x.Left).TotalSeconds > 20 /* what it was saving is saved */).OrderBy(x => x.Left).FirstOrDefault(); if (old == null) return; old.Idle(); } }
    /* .NET gives nothing back while a program rests, so a page's memory is asked for, once, when he is not pressing anything */
    DispatcherTimer sweep; [StructLayout(LayoutKind.Sequential)] struct LastIn { public uint Size, Time; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LastIn i);
    static double Idle() { var i = new LastIn(); i.Size = (uint)Marshal.SizeOf(i); return GetLastInputInfo(ref i) ? unchecked((uint)Environment.TickCount - i.Time) / 1000d : 99; }
    void Swept()
    {
        if (sweep == null) { sweep = new DispatcherTimer(DispatcherPriority.ApplicationIdle) { Interval = TimeSpan.FromSeconds(20) }; sweep.Tick += (o, e) => { if (IsKeyboardFocusWithin && Idle() < 10) return; sweep.Stop(); ThreadPool.QueueUserWorkItem(x => { System.Runtime.GCSettings.LargeObjectHeapCompactionMode = System.Runtime.GCLargeObjectHeapCompactionMode.CompactOnce; GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect(); }); }; }
        sweep.Stop(); sweep.Start();
    }
    /* an app takes a moment to open the first time: what was on the screen stays, and takes no presses, until its first picture lands */
    UIElement ghost; Border hush;
    void Ghost(UIElement was)
    {
        Unghost(); if (was == null) return; ghost = was; was.Visibility = Visibility.Visible; hush = new Border { Background = Brushes.Transparent, Cursor = System.Windows.Input.Cursors.AppStarting }; paper.Children.Add(hush);
    }
    void Unghost() { if (ghost == null) return; UIElement g = ghost; ghost = null; paper.Children.Remove(hush); if (pOn == null || g != pOn.View) g.Visibility = Visibility.Collapsed; }
    void PaperOff() { Unghost(); if (pOn == null) return; var p = pOn; pOn = null; paper.Visibility = Visibility.Collapsed; p.View.Visibility = Visibility.Collapsed; p.Seen(false); }
    /* a press on the page that leaves it: another app, the home screen, or the web */
    void PaperOut(string to)
    {
        if (to.StartsWith("[")) { Go(to); return; } if (to == "camera:") { /* the camera and the microphone need the web page; this one is let go, so it opens fresh */ var was = pOn; if (was == null) return; string n = was.Key; if (n.StartsWith("train?")) return; Open(Bag.Write(new[] { n })); if (pOn != was) { papers.Remove(n); paper.Children.Remove(was.View); was.Close(); } return; } if (to.StartsWith("page:")) { Open(Bag.Write(new[] { to.Substring(5) })); return; }      /* the one thing only the web page can do yet */
        if (Regex.IsMatch(to, "^(https?|mailto):", RegexOptions.IgnoreCase)) { try { Process.Start(new ProcessStartInfo(to) { UseShellExecute = true }); } catch (Exception x) { Native.Log("a link: " + x.Message); } return; }
        string s = to.Replace("app://motherbase/", ""); while (s.StartsWith("../") || s.StartsWith("./")) s = s.Substring(s.IndexOf('/') + 1);
        var m = Regex.Match(s, @"^([a-z]+)/(?:index\.html)?(?:\?(?:.*&)?show=([^&#]+))?"); if (m.Success) Go(Bag.Write(new[] { m.Groups[1].Value, Uri.UnescapeDataString(m.Groups[2].Value) })); else if (s == "" || s.StartsWith("index.html")) Go("[\"home\"]");
    }
}

/* one app, kept while it is used and let go ten minutes after */
class PaperApp
{
    public readonly Paper.View View; readonly Paper.Site site; readonly string app; public readonly string Key; public string Name { get { return Key.StartsWith("train?") ? "coach" : app; } } public Action<string> Wrote = s => { }; readonly Rows rows = new Rows(); readonly Dictionary<string, Dictionary<string, int>> had = new Dictionary<string, Dictionary<string, int>>(); readonly HashSet<string> heard = new HashSet<string>(); bool all, open; DateTime wrote; readonly DispatcherTimer rest; readonly Timer feed;
    public Action Idle = () => { };
    static readonly object db = new object();
    public PaperApp(string name, double w, double h, Action<string> go)
    {
        Key = name; string find = ""; int cut = name.IndexOf('?'); if (cut > 0) { find = name.Substring(cut); name = name.Substring(0, cut); } app = name; Paper.Type.Dir = Path.Combine(Native.Here, "native", "fonts"); feed = new Timer(o => View.R.Do(Feed));
        site = new Paper.Site(Native.Shared, name) { Search = find, W = Math.Max(320, Math.Round(w)), H = Math.Max(240, Math.Round(h)), Log = s => Native.Log(name + ": " + s), RowsOf = RowsOf, Kinds = Kinds, Fetch = u => { if (!u.Contains("tesseract")) return Fetched(u); View.Dispatcher.BeginInvoke(new Action(() => go("page:" + name))); return null; },      /* reading words off a picture needs a browser still */
            Write = s => { wrote = DateTime.UtcNow; Rules.Send(s); Wrote(s); },
            Save = (n, b) => ThreadPool.QueueUserWorkItem(o => { try { Found.Save(n, b); } catch (Exception x) { Native.Log(name + ": saving " + n + ": " + x.Message); } }),
            Host = s => ThreadPool.QueueUserWorkItem(o => { string r = Found.Answer(s, t => Native.Log(name + ": " + t)); if (r != null) View.R.Do(() => site.Hosted(r)); }) };
        string dir = Path.Combine(Native.Dir, "pages"); Directory.CreateDirectory(dir); site.KeepFile = Path.Combine(dir, name + ".txt");
        View = new Paper.View(site, r => { try { if (rows.Open()) { open = true; rows.Changed(Heard); } } catch (Exception x) { Native.Log(name + ": " + x); } }) { Open = go };
        rest = new DispatcherTimer(DispatcherPriority.Background) { Interval = TimeSpan.FromMinutes(10) }; rest.Tick += (o, e) => { rest.Stop(); Idle(); };
    }
    public bool Drawn;
    public DateTime Left = DateTime.MaxValue; /* when he last left it */
    public void Seen(bool on) { Left = on ? DateTime.MaxValue : DateTime.UtcNow; if (on) rest.Stop(); else rest.Start(); }
    public void Show(string at) { View.R.Do(() => site.Say(at)); }
    public void Run(string js) { View.R.Do(() => site.Turn(() => site.E.Execute(js))); }
    public void Close() { rest.Stop(); feed.Dispose(); View.Close(rows.Dispose); }

    /* ── its rows ── all of this runs on the page's own thread */
    string RowsOf(string type)
    {
        if (!open) return "[]"; var seen = had[type] = new Dictionary<string, int>(); var b = new StringBuilder("["); rows.Each("type = ?", (id, row) => { seen[id] = row.GetHashCode(); if (b.Length > 1) b.Append("\n,"); b.Append(row); }, type); return b.Append(']').ToString();
    }
    List<string> Kinds() { return open ? rows.One("select group_concat(type, ' ') from (select distinct type from rows)").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries).ToList() : new List<string>(); }
    void Heard(HashSet<string> t) { lock (heard) { if (t == null) all = true; else heard.UnionWith(t); } Later(150); }
    void Later(int ms) { try { feed.Change(ms, Timeout.Infinite); } catch (ObjectDisposedException) { } }
    /* what other programs and other devices wrote. Its own writes come back too, after a moment: while more of them
       may be on the way, wait, or the first would come back over the second. */
    void Feed()
    {
        double since = (DateTime.UtcNow - wrote).TotalMilliseconds; if (since < 700) { Later((int)(750 - since)); return; }
        HashSet<string> what; lock (heard) { what = new HashSet<string>(all ? (IEnumerable<string>)had.Keys : heard); all = false; heard.Clear(); }
        var b = new StringBuilder("["); foreach (string type in what)
        {
            Dictionary<string, int> seen; if (!had.TryGetValue(type, out seen)) continue;
            try { rows.Each("type = ?", (id, row) => { int h = row.GetHashCode(), was; if (seen.TryGetValue(id, out was) && was == h) return; seen[id] = h; if (b.Length > 1) b.Append(','); b.Append(row); }, type); } catch (IOException x) { Native.Log(app + ": " + x.Message); lock (heard) heard.Add(type); Later(2000); }
        }
        if (b.Length > 1) site.Fed(b.Append(']').ToString());
    }

    /* a library the page asks the web for (the one that reads spreadsheets), kept here once it has come */
    static string Fetched(string url)
    {
        string dir = Path.Combine(Native.Dir, "pages", "lib"), at = Path.Combine(dir, Regex.Replace(url.Substring(url.IndexOf("//") + 2), "[^A-Za-z0-9.-]+", "_")); if (File.Exists(at)) return at;
        try { Directory.CreateDirectory(dir); ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; using (var w = new WebClient { Encoding = Encoding.UTF8 }) { string part = at + "." + Process.GetCurrentProcess().Id; w.DownloadFile(url, part); File.Move(part, at); } return at; } catch (Exception x) { Native.Log("a library: " + x.Message); return null; }
    }
}
