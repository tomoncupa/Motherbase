/* ══════════════ STATUS at the desk, native ══════════════
   What STATUS.exe does while its window is small or away: hears that he is at
   the PC, keeps the desk time, puts the status check up when one is due, draws
   the S-rank overlay, and answers Ctrl+B from anywhere. The rules are
   shared/check.js and shared/grade.js; nothing is decided here.

   Not with `--plain`, and never while a STATUS.exe that does the same is open:
   two of them would count the time twice and ask twice.                     */

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Effects;
using System.Windows.Threading;
using Jint;
using Jint.Native;
using Jint.Native.Object;
using Path = System.IO.Path;

class Desk
{
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Last i);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Box r);
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref Info i);
    [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int state);
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint vk);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);
    [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint a, uint b, IntPtr m, Hook f, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr h);
    delegate void Hook(IntPtr hook, uint ev, IntPtr h, int obj, int child, uint tid, uint t);
    [StructLayout(LayoutKind.Sequential)] struct Last { public uint Size, Time; }
    [StructLayout(LayoutKind.Sequential)] struct Box { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct Info { public int Size; public Box Screen, Work; public uint Flags; }

    /* the state one check has between its first question and SAVE */
    const string GLUE = @"
var K=Check.desk(),N={morn:[],vals:{},fs:[],night:'',first:false,x:null,a:null};
function nHear(idle,exe,app,full,busy){K.hear({idle:idle,exe:exe,app:app,full:full});return K.due(busy)}
function nFlush(){K.flush()}
function nNight(){var w=new Date();return Check.awake(w)?'':Check.nightKey(w)}
function nManual(){K.waiting=false;if(Check.cfg().on)K.roll()}
function nOpen(first,night){N.night=night||nNight();N.first=!!first;N.morn=Check.morning(K.span);N.vals=Check.start(N.morn);N.fs=Check.asks(N.morn,null);if(!N.fs.length)K.roll();return N.fs.length}
function nDay(){Rec.setting('status','desk.newday',Day.today())}
function nGone(){var ids=Check.asks(N.morn,null).map(function(f){return f.id});return N.fs.some(function(f){return ids.indexOf(f.id)<0&&N.vals[f.id]==null})}
function nView(){N.fs=Check.asks(N.morn,null);return{ask:Check.isNew(N.morn)?'New day.':'How are you?',brief:Check.isNew(N.morn)?Check.brief():null,doing:Strip.ask().toUpperCase(),
 fs:N.fs.map(function(f){return{id:String(f.id),label:String(f.label||f.id).toUpperCase(),typed:Check.typed(f),pick:f.measure==='pick'?1:0,unit:f.unit||'',val:N.vals[f.id]==null?'':String(N.vals[f.id]),
 opts:Check.typed(f)?[]:Check.options(f).map(function(o){return{v:o[0],w:o[1],s:o[2]}})}})}}
function nType(id,text){var f=N.fs.filter(function(x){return String(x.id)===id})[0],v=f?Check.read(f,text):null;if(v==null)delete N.vals[id];else N.vals[id]=v}
function nPress(id,v){N.vals[id]=v}
function nNeed(){var f=Check.missing(N.fs,N.vals);return f?String(f.label||f.id).toUpperCase()+'?':''}
function nSave(doing){Check.save(Check.asks(N.morn,null),N.vals,doing);K.roll();var m=!!(Check.isNew(N.morn)||N.first);Check.answered(N.night,m);N.morn=[];N.first=false;N.night='';return m?'1':''}
function nLookDue(){return Check.look.due()?'1':''}
function nLookOpen(){var w=Check.look.due(),x=w&&Check.look.read(w);if(!x)return '';N.x=x;N.a={ok:null,why:'',fix:'',did:''};return '1'}
function nLook(){var C=Check.look,x=N.x,a=N.a;return{last:x.last?x.last.payload.look.fix:'',did:a.did,span:C.span(x.w),say:x.head.say,
 days:Day.range(x.w.from,x.w.to).map(function(d){return Day.label(d,{weekday:'short'})}),grid:C.grid(x).map(function(r){r.cells.forEach(function(c){if(!r.dots)c.v=String(c.v)});return r}),
 hint:C.hint(x),wrote:C.wrote(x.w),why:x.why?x.why.text:'',use:x.why?x.why.f.fix:'',ok:nLookOk(),whyText:a.why,fixText:a.fix,ask:C.ask(x)}}
function nLookSet(k,v){N.a[k]=k==='ok'?+v:v}
function nLookOk(){return N.a.ok==null?'':String(N.a.ok)}
function nLookPress(d){N.x=Check.look.press(N.x,d)}
function nLookNeed(){return Check.look.need(N.x,N.a)}
function nLookSave(){Check.look.save(N.x,N.a)}
function nLookSkip(){Check.look.skip(N.x)}
function nOver(){var c=Check.over();return{show:!!c.show,pos:c.pos,top:c.top,text:c.text,back:c.back,z:Check.SIZES[c.size],rows:c.show?Grade.toS(Day.today(),Journal.clockLabel).map(function(r){
 return{letter:r.letter,label:String(r.label||'').toUpperCase(),text:r.text,dim:r.letter==='S'||!!r.fixed}}):[]}}";

    public static readonly string[] Files = { "fit.js", "dose.js", "grade.js", "notice.js", "check.js" };

    readonly Strip strip;
    readonly Rules rules;
    readonly Rows rows;
    readonly DispatcherTimer beat = new DispatcherTimer(DispatcherPriority.Background);
    readonly Dictionary<uint, string[]> names = new Dictionary<uint, string[]>();
    readonly Hook heard;          /* held, or it is swept up while Windows still calls it */
    IntPtr hook;
    CheckWindow check;
    Overlay over;
    Chores chores;                /* Todoist and the meal guesses */
    string dot = "", dotNight = "";
    bool mine;                    /* no STATUS.exe is doing this */
    string day = "";

    public Desk(Strip s, Rules r, Rows w)
    {
        strip = s; rules = r; rows = w;
        rules.Run(GLUE);
        beat.Interval = TimeSpan.FromSeconds(5);
        beat.Tick += (o, e) => Beat();
        beat.Start();
        /* the overlay goes aside for a full screen, and back on top, when the
           window in front changes: Windows says so, nothing asks */
        heard = (a, b, h, c, d, e, t) => strip.Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(() => { if (over != null) Lay(); }));
        hook = SetWinEventHook(3, 3, IntPtr.Zero, heard, 0, 0, 0);
        Beat();
    }
    public void Stop()
    {
        beat.Stop();
        if (hook != IntPtr.Zero) UnhookWinEvent(hook);
        if (mine) try { rules.Do("nFlush"); } catch (Exception x) { Native.Log(x.ToString()); }
        Key(false); Work(false);
        if (over != null) over.Close();
        if (check != null) check.Done();
    }

    /* ── asking the rules ── */
    public ObjectInstance Ask(string js) { JsValue v = rules.Ask(js); return v.IsObject() ? v.AsObject() : null; }
    public void Ask(string fn, params object[] a) { rules.Call(fn, a); }
    public string Say(string js) { return rules.Ask(js).AsString(); }
    public string Do(string fn, params object[] a) { return rules.Do(fn, a); }
    public static string Str(ObjectInstance o, string k) { JsValue v = o.Get(k); return v.IsString() ? v.AsString() : ""; }
    public static double Num(ObjectInstance o, string k) { JsValue v = o.Get(k); return v.IsNumber() ? v.AsNumber() : 0; }
    public static bool Yes(ObjectInstance o, string k) { JsValue v = o.Get(k); return v.IsBoolean() ? v.AsBoolean() : v.IsNumber() && v.AsNumber() != 0; }
    public static IEnumerable<ObjectInstance> List(JsValue v)
    {
        if (!v.IsArray()) yield break;
        foreach (JsValue x in v.AsArray()) yield return x.AsObject();
    }

    static string Ago(int days) { return DateTime.Now.AddDays(-days).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture); }
    /* the rows these rules read beyond the strip's own */
    public static IEnumerable<string[]> Questions(HashSet<string> t)
    {
        Func<string, bool> any = x => t == null || t.Contains(x);
        if (any("setting")) yield return new[] { "type = 'setting' and (key like 'lifeos.halflife%' or key = 'lifeos.steplan')" };
        /* BLOCK's types of day, for the question that picks one (shared/fit.js, days) */
        if (any("setting")) yield return new[] { "type = 'setting' and key in ('block.week', 'block.current', 'block.usual')" };
        if (any("routine")) yield return new[] { "type = 'routine'" };
        if (any("plan")) yield return new[] { "type = 'plan' and date = ''" };
        if (any("shift")) yield return new[] { "type = 'shift' and date >= ?", Ago(1) };
        if (any("field")) yield return new[] { "type = 'field'" };
        foreach (string x in new[] { "ev", "day", "deskon", "meal", "session", "set", "brief", "screen" })
            if (any(x)) yield return new[] { "type = '" + x + "' and date >= ?", Ago(x == "set" || x == "meal" ? 1 : 2) };
    }
    /* and the look-back's: eight weeks, and the eight before the week it is on */
    static IEnumerable<string[]> Weeks()
    {
        foreach (string x in new[] { "ev", "day", "deskon", "session", "set", "sesh", "recap" }) yield return new[] { "type = '" + x + "' and date >= ?", Ago(110) };
    }

    /* ── every five seconds ── */
    void Beat()
    {
        Mutex other;
        bool was = mine;
        mine = !Mutex.TryOpenExisting("Motherbase.STATUS.App", out other) || Native.Trial;
        if (other != null) other.Dispose();
        if (mine != was) { Key(mine); Over(); Work(mine); }
        if (!mine) return;

        var li = new Last(); li.Size = (uint)Marshal.SizeOf(li);
        /* unsigned, so it lives through the count starting over every 49 days */
        double idle = GetLastInputInfo(ref li) ? unchecked((uint)Environment.TickCount - li.Time) / 1000 : 0;
        string[] n = { "", "" };
        IntPtr fg = GetForegroundWindow();
        uint pid = 0;
        if (fg != IntPtr.Zero) { GetWindowThreadProcessId(fg, out pid); n = Named(pid); }
        string due;
        try { due = rules.Do("nHear", idle, n[0], n[1], Filled(fg, pid, false) ? 1d : 0d, check != null || strip.Writing); }
        catch (Exception x) { Native.Log(x.ToString()); return; }
        if (due != "") Due(due == "first");
        if (day != Ago(0)) { day = Ago(0); strip.NewDay(); Over(); }   /* past midnight */
    }
    void Work(bool on)
    {
        if (chores != null) { chores.Stop(); chores = null; }
        if (on) chores = Chores.Start(Environment.GetCommandLineArgs());
    }
    string[] Named(uint pid)
    {
        string[] n;
        if (pid == (uint)Process.GetCurrentProcess().Id) return new[] { "status", "STATUS" };
        if (names.TryGetValue(pid, out n)) return n;
        string exe = "", app = "";
        try
        {
            using (Process p = Process.GetProcessById((int)pid))
            {
                exe = p.ProcessName;
                try { app = p.MainModule.FileVersionInfo.FileDescription; } catch (System.ComponentModel.Win32Exception) { }
            }
        }
        catch (ArgumentException) { }
        catch (InvalidOperationException) { }
        n = new[] { exe.ToLowerInvariant(), (string.IsNullOrEmpty(app) ? exe : app).Trim() };
        if (names.Count > 500) names.Clear();
        return names[pid] = n;
    }
    /* A game, a video or a presentation has the screen. Windows' own answer
       first, then the window in front: all of its screen and, for holding a
       check, no title bar, so one only maximised is not taken for a game. */
    static bool Filled(IntPtr fg, uint pid, bool main)
    {
        int st;
        if (SHQueryUserNotificationState(out st) == 0 && (st == 3 || st == 4 || (!main && st == 2))) return true;
        if (fg == IntPtr.Zero || pid == (uint)Process.GetCurrentProcess().Id) return false;
        var c = new StringBuilder(64);
        GetClassName(fg, c, c.Capacity);
        string s = c.ToString();
        if (s == "Progman" || s == "WorkerW" || s == "Shell_TrayWnd" || s == "Shell_SecondaryTrayWnd") return false;
        if (!main && ((long)GetWindowLongPtr(fg, -16) & 0xC00000) == 0xC00000) return false;
        Box r; var i = new Info(); i.Size = Marshal.SizeOf(typeof(Info));
        if (!GetWindowRect(fg, out r) || !GetMonitorInfo(MonitorFromWindow(fg, 2), ref i)) return false;
        if (main && (i.Flags & 1) == 0) return false;   /* the overlay is on the main screen */
        return r.L <= i.Screen.L && r.T <= i.Screen.T && r.R >= i.Screen.R && r.B >= i.Screen.B;
    }

    /* ── the check ── */
    void Due(bool first)
    {
        string how = Native.Trial ? "dot" : Say("Check.how()");
        if (how == "screen") { Put(first, "", true); return; }
        bool fresh = dot == "";
        if (first) dot = "first"; else if (fresh) dot = "timed";
        if (!fresh) return;
        dotNight = Say("nNight()");
        strip.Dot(true);
        if (how == "pop") Pop();
    }
    /* he pressed the dot, or asked for one himself */
    public void Open()
    {
        if (check != null) { check.Activate(); return; }
        bool first = dot == "first"; string night = dotNight;
        if (dot == "") Ask("nManual");
        Put(first, night, !Native.Trial && Say("Check.how()") == "screen");
    }
    void Put(bool first, string night, bool whole)
    {
        if (check != null) return;
        dot = dotNight = ""; strip.Dot(false);
        /* nothing switched on to ask: the day's first is done, the timer goes on */
        if (rules.Call("nOpen", first, night).AsNumber() == 0) { if (first) Do("nDay"); return; }
        check = new CheckWindow(this, whole);
        check.Closed += (o, e) => { check = null; Lay(); strip.Hear(null); };
        Lay();
        check.Show();
        if (whole) System.Media.SystemSounds.Exclamation.Play();
    }
    public bool LookBack()
    {
        try
        {
            if (Say("nLookDue()") == "") return false;
            rules.Feed(rows, Weeks());
            return Say("nLookOpen()") == "1";
        }
        catch (Exception x) { Native.Log(x.ToString()); return false; }   /* the next morning, then */
    }
    public void Answered() { if (check != null) check.Done(); }

    System.Windows.Forms.NotifyIcon pop;
    void Pop()
    {
        if (pop == null)
        {
            pop = new System.Windows.Forms.NotifyIcon { Icon = System.Drawing.Icon.ExtractAssociatedIcon(System.Reflection.Assembly.GetExecutingAssembly().Location), Text = "STATUS" };
            pop.BalloonTipClicked += (o, e) => { pop.Visible = false; Open(); };
            pop.BalloonTipClosed += (o, e) => pop.Visible = false;
        }
        pop.Visible = true;
        pop.ShowBalloonTip(10000, "STATUS", "A status check is waiting. Click to answer it.", System.Windows.Forms.ToolTipIcon.None);
    }

    /* rows changed: a question answered on the phone leaves the check */
    public void Changed(HashSet<string> types, bool some)
    {
        if (!mine) return;
        if (chores != null) chores.Changed(types);
        if (!some) return;
        if (check != null && rules.Ask("nGone()").AsBoolean()) check.Again();
        Over();
    }

    /* ── the overlay ── */
    ObjectInstance cfg;
    void Over()
    {
        cfg = mine && !Native.Trial ? Ask("nOver()") : null;
        if (cfg == null || !Yes(cfg, "show") || cfg.Get("rows").AsArray().Length == 0) { if (over != null) { over.Close(); over = null; } return; }
        if (over == null) over = new Overlay();
        over.Draw(cfg);
        Lay();
    }
    public void Lay()
    {
        if (over == null || cfg == null) return;
        string top = Str(cfg, "top");
        uint pid = 0; IntPtr fg = GetForegroundWindow();
        if (fg != IntPtr.Zero) GetWindowThreadProcessId(fg, out pid);
        bool hide = check != null || (top == "full" && Filled(fg, pid, true));
        if (hide) { over.Hide(); return; }
        over.Lay(Str(cfg, "pos"), strip, top != "never");
    }

    /* ── Ctrl+B ── his own shortcut is where STATUS.exe keeps it ── */
    const int KEY = 7;
    bool keyed;
    string held = "";
    /* status-app.txt changed: the same shortcut is left alone */
    public void Keys() { if (mine && Prefs.Get("hotkey", "ctrl+b").ToLowerInvariant() != held) Key(true); }
    public bool Asking { get { return check != null; } }
    void Key(bool on)
    {
        IntPtr h = new WindowInteropHelper(strip).Handle;
        if (keyed) { UnregisterHotKey(h, KEY); keyed = false; }
        if (!on || h == IntPtr.Zero || Native.Trial) return;
        string want = held = Prefs.Get("hotkey", "ctrl+b").ToLowerInvariant();
        uint mod = 0x4000, vk = 0;   /* no repeats while it is held */
        foreach (string p in want.Split('+'))
        {
            string k = p.Trim();
            if (k == "ctrl") mod |= 2; else if (k == "alt") mod |= 1; else if (k == "shift") mod |= 4; else if (k == "win") mod |= 8;
            else
            {
                System.Windows.Input.Key x;
                if (k.Length == 1 && char.IsDigit(k[0])) vk = k[0];
                else if (Enum.TryParse(k, true, out x)) vk = (uint)System.Windows.Input.KeyInterop.VirtualKeyFromKey(x);
            }
        }
        keyed = vk != 0 && RegisterHotKey(h, KEY, mod, vk);
        if (!keyed) Native.Log("the shortcut " + want + " is taken by another program");
    }
    public bool Pressed(int id) { if (id != KEY) return false; if (check == null) strip.Front(); return true; }
}

/* ── the S-rank overlay ── words on the screen and nothing else: clicks go
   through it, it has no taskbar button, and it never takes the focus ── */
class Overlay : Window
{
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);

    public Overlay()
    {
        Title = "STATUS overlay";
        WindowStyle = WindowStyle.None; AllowsTransparency = true; Background = Brushes.Transparent;
        ShowInTaskbar = false; ShowActivated = false; Focusable = false; IsHitTestVisible = false;
        ResizeMode = ResizeMode.NoResize; SizeToContent = SizeToContent.WidthAndHeight;
        UseLayoutRounding = true;
        Left = -10000;
        SourceInitialized += (o, e) =>
        {
            IntPtr h = new WindowInteropHelper(this).Handle;
            /* transparent to the mouse, a tool window, never activated */
            SetWindowLongPtr(h, -20, new IntPtr((long)GetWindowLongPtr(h, -20) | 0x20 | 0x80 | 0x8000000));
        };
    }
    public void Draw(ObjectInstance c)
    {
        ObjectInstance z = c.Get("z").AsObject();
        double L = Desk.Num(z, "L"), lab = Desk.Num(z, "lab"), t = Desk.Num(z, "t"), pad = Desk.Num(z, "pad"), gap = Desk.Num(z, "gap"), wide = Desk.Num(z, "w"), back = Desk.Num(c, "back");
        var g = new Grid { Margin = new Thickness(pad), Opacity = Desk.Num(c, "text") / 100 };
        for (int i = 0; i < 3; i++) g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        foreach (ObjectInstance r in Desk.List(c.Get("rows")))
        {
            int n = g.RowDefinitions.Count;
            g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            double above = n == 0 ? 0 : Math.Round(gap / 2);
            string letter = Desk.Str(r, "letter");
            /* the letter in the text colour, its rank colour a bar under it */
            var one = new StackPanel { Margin = new Thickness(0, above, gap, 0), HorizontalAlignment = HorizontalAlignment.Center };
            one.Children.Add(new TextBlock { Text = letter, FontFamily = Look.Display, FontWeight = FontWeights.Bold, FontSize = L, LineHeight = L, LineStackingStrategy = LineStackingStrategy.BlockLineHeight, Foreground = Look.Brush("--text-1"), HorizontalAlignment = HorizontalAlignment.Center });
            one.Children.Add(new Border { Height = Math.Max(2, Math.Round(L * .12)), Background = Look.Brush("--rank-" + letter) });
            Put(g, one, n, 0);
            var name = new TextBlock { Text = Desk.Str(r, "label"), FontFamily = Look.Body, FontWeight = FontWeights.Medium, FontSize = lab, Foreground = Look.Brush("--text-muted"), Margin = new Thickness(0, above + Math.Max(0, L * .8 - lab), gap, 0) };
            Put(g, name, n, 1);
            var words = new TextBlock { Text = Desk.Str(r, "text"), FontFamily = Look.Body, FontSize = t, MaxWidth = wide, TextWrapping = TextWrapping.Wrap, Foreground = Look.Brush(Desk.Yes(r, "dim") ? "--text-muted" : "--text-1"), Margin = new Thickness(0, above + Math.Max(0, L * .8 - t), 0, 0) };
            Put(g, words, n, 2);
        }
        /* with little behind them, a soft shadow keeps the words readable */
        if (back < 60) g.Effect = new DropShadowEffect { Color = Colors.Black, Opacity = .85, ShadowDepth = 0, BlurRadius = 4 };
        var all = new Grid();
        if (back > 0) all.Children.Add(new Border { Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), Opacity = back / 100 });
        all.Children.Add(g);
        Content = all;
    }
    static void Put(Grid g, UIElement u, int r, int c) { Grid.SetRow(u, r); Grid.SetColumn(u, c); g.Children.Add(u); }

    /* a corner of the main screen, moved aside for the strip */
    public void Lay(string pos, Window strip, bool top)
    {
        if (!IsVisible) Show();
        UpdateLayout();
        const double M = 16, GAP = 12;
        Rect wa = SystemParameters.WorkArea;
        double w = ActualWidth, h = ActualHeight;
        bool right = pos == "tr" || pos == "br", bottom = pos == "bl" || pos == "br";
        double x = right ? wa.Right - w - M : wa.Left + M, y = bottom ? wa.Bottom - h - M : wa.Top + M;
        var me = new Rect(strip.Left, strip.Top, strip.ActualWidth, strip.ActualHeight);
        var near = me; near.Inflate(GAP, GAP);
        if (near.IntersectsWith(new Rect(x, y, w, h)))
        {
            double nx = right ? me.Left - GAP - w : me.Right + GAP;
            if (nx >= wa.Left && nx + w <= wa.Right) { x = nx; y = bottom ? Math.Min(me.Bottom, wa.Bottom) - h : Math.Max(me.Top, wa.Top); }
            else y = bottom ? me.Top - GAP - h : me.Bottom + GAP;
        }
        Left = x; Top = y;
        SetWindowPos(new WindowInteropHelper(this).Handle, new IntPtr(top ? -1 : -2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
    }
}
