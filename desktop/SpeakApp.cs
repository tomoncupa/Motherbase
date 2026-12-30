/* ══════════════ SPEAK.exe ══════════════
   Tom, 2026-11-10: "Speak app that also has an always on overlay widget, so
   I can start a mini practice whenever." 2026-11-16: "speak will primarily
   be a desktop app", then "I want speak to auto start, and I want it to be a
   tray icon. And if I click the tray icon, I can have the four buttons always
   available. Just give it a complete settings menu for the mini widget and
   for the full EXE app."

   So SPEAK.exe is a tray icon first. Starting with Windows it sits in the
   tray with no window. Clicking the icon pops the MINI WIDGET up beside it:
   the four buttons (SPEAK, FITNESS, OTHER, FREE SPEAK), growing for a take
   and shrinking back (the page says so: mbsize:big, small, wide). The FULL
   APP is the whole of SPEAK in an ordinary window. Two windows, one tray,
   one store. Both show SPEAK's own Settings, whose PROGRAM tab is this
   program's settings (the page posts mbset:key=value; every window is told
   the new values).

   Since 2026-12-29 the four buttons are drawn by Windows
   (native/SpeakMini.cs) and the browser is only there for a take or the full
   app: it is started when the buttons open, so a take begins at once, and
   let go ten minutes after its window was last on screen, once nothing in it
   is still working (App.Tidy). Sitting in the tray costs no browser.

   Tom only. SPEAK is not in the client build, so this is not in Setup.exe.
   It shares STATUS.exe's and the Main Menu's store (desktop/data), so a take
   made here is in SPEAK everywhere at once.

   Windows' own title bar stays, coloured like the page (how-we-work: no
   white title bar), because it is what drags the window.                  */

using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

/* ── the program: settings, the tray, the two windows ── */
static class App
{
    public const string TITLE = "SPEAK";
    public static readonly string Dir = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string cfgPath = Path.Combine(Dir, "speak-app.txt");
    static readonly JavaScriptSerializer json = new JavaScriptSerializer();
    public static NotifyIcon Tray;
    public static Speak Full, Take;    /* the whole app, and the window a take is in */
    static SpeakMini buttons;          /* the four buttons, native */
    public static bool Quitting;
    static Mutex only;
    static EventWaitHandle wake;
    static Control marshal;   /* no window: only the program's thread, for the second-start signal */

    /* every setting, with its default; a line in speak-app.txt wins */
    public static readonly Dictionary<string, string> Cfg = new Dictionary<string, string> {
        { "hidden", "1" },     /* starting with Windows, sit in the tray with no window */
        { "click", "mini" },   /* a click on the tray icon opens: mini or full */
        { "miniTop", "1" },    /* the mini widget stays on top of other windows */
        { "miniAway", "0" },   /* the mini widget tucks away when you click elsewhere */
        { "miniPlace", "tray" },/* the mini widget pops up by the tray, or where you left it */
        { "fullTop", "0" },    /* the full app stays on top of other windows */
        { "close", "tray" },   /* the full app's close button: tray or quit */
        { "at", "" }, { "full", "" },
    };
    public static bool On(string k) { return Cfg.ContainsKey(k) && Cfg[k] == "1"; }

    [STAThread]
    static void Main(string[] args)
    {
        bool fresh;
        only = new Mutex(true, "Motherbase.Speak.App", out fresh);
        wake = new EventWaitHandle(false, EventResetMode.AutoReset, "Motherbase.Speak.Show");
        if (!fresh) { wake.Set(); return; }   /* the one already running opens its full app */
        Native.Start(new string[0]);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try { File.Delete(Path.Combine(Dir, "speak-app.log")); } catch { }
        Load();
        bool boot = Array.IndexOf(args, "--tray") >= 0;
        Log(boot ? "started with Windows" : "started by hand");
        marshal = new Control();
        IntPtr made = marshal.Handle;
        MakeTray();
        /* first run: Start with Windows on, in the tray */
        if (!Cfg.ContainsKey("bootSet")) { SetBoot(true); Cfg["bootSet"] = "1"; Save(); }
        else if (GetBoot()) SetBoot(true);   /* rewrites the Startup shortcut, and moves an old Run value over */
        if (Array.IndexOf(args, "--mini") >= 0) ShowMini(true);
        else if (!(boot && On("hidden"))) ShowFull();
        /* Claude's work on his takes (the next day's plan, the marks) is done by
           the page, a few seconds after it opens. So the page is opened unseen
           after a day that had takes: two minutes after a start with Windows,
           and just after midnight. */
        if (boot) Later(120000, Overnight);
        Midnight();
        new Thread(() => { while (true) { wake.WaitOne(); try { marshal.BeginInvoke((Action)ShowFull); } catch { } } }) { IsBackground = true }.Start();
        Application.Run(new ApplicationContext());
    }

    public static void Log(string s)
    {
        try { File.AppendAllText(Path.Combine(Dir, "speak-app.log"), DateTime.Now.ToString("HH:mm:ss") + "  " + s + "\r\n"); } catch { }
    }

    static void MakeTray()
    {
        Tray = new NotifyIcon { Icon = Hosted.OwnIcon(), Text = TITLE, Visible = true };
        var menu = new ContextMenuStrip();
        menu.Items.Add("Mini widget", null, (s, e) => ShowMini(true));
        menu.Items.Add("Open SPEAK", null, (s, e) => ShowFull());
        menu.Items.Add("Free speak", null, (s, e) => { ShowFull(); Full.Run("openFree()"); });
        menu.Items.Add("Drill menu", null, (s, e) => { ShowFull(); Full.Run("openMenu()"); });
        menu.Items.Add("Settings", null, (s, e) => { ShowFull(); Full.Run("openSettings()"); });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Quit SPEAK", null, (s, e) => Quit());
        Tray.ContextMenuStrip = menu;
        Tray.MouseClick += (s, e) =>
        {
            if (e.Button != MouseButtons.Left) return;
            if (Cfg["click"] == "full") ShowFull(); else ShowMini(false);
        };
    }

    static void Later(int ms, Action go)
    {
        var t = new System.Windows.Forms.Timer { Interval = ms };
        t.Tick += (s, e) => { t.Stop(); t.Dispose(); go(); };
        t.Start();
    }
    static void Midnight()
    {
        Later((int)Math.Max(60000, (DateTime.Today.AddDays(1).AddMinutes(1) - DateTime.Now).TotalMilliseconds), () => { Overnight(); Midnight(); });
    }
    static void Overnight()
    {
        using (var r = new Rows())
            if (SpeakMini.Takes(r, DateTime.Today) == 0 && SpeakMini.Takes(r, DateTime.Today.AddDays(-1)) == 0) return;
        if (Full == null || Full.IsDisposed) { Full = new Speak(false); Full.Warm(); }
    }

    /* ── letting the browser go ── looked at once a minute, and only while
       there is a window of its to look at */
    static System.Windows.Forms.Timer tidy;
    public static void Watch()
    {
        if (tidy == null) { tidy = new System.Windows.Forms.Timer { Interval = 60000 }; tidy.Tick += (s, e) => Tidy(); }
        tidy.Start();
    }
    static void Tidy()
    {
        if (Full != null && Full.IsDisposed) Full = null;
        if (Take != null && Take.IsDisposed) Take = null;
        if (Full != null) Full.LetGo();
        if (Take != null) Take.LetGo();
        if (Full == null && Take == null) tidy.Stop();
    }
    public static void ShowFull()
    {
        if (Full == null || Full.IsDisposed) Full = new Speak(false);
        Full.Bring();
    }
    /* a tray click toggles the buttons, or the take that is open; the menu
       always shows them */
    public static void ShowMini(bool always)
    {
        if (Take != null && !Take.IsDisposed && Take.Busy)
        {
            if (!always && Take.Visible && Form.ActiveForm == Take) Take.Hide(); else Take.Bring();
            return;
        }
        if (buttons == null)
        {
            buttons = new SpeakMini(Press, () => { buttons.Hide(); ShowFull(); });
            buttons.LocationChanged += (s, e) => { if (buttons.IsVisible) Cfg["at"] = (int)buttons.Left + "," + (int)buttons.Top; };
            buttons.Deactivated += (s, e) => { Save(); if (On("miniAway")) buttons.Hide(); };
            System.Windows.Forms.Integration.ElementHost.EnableModelessKeyboardInterop(buttons);
        }
        if (!always && buttons.IsVisible && buttons.IsActive) { buttons.Hide(); return; }
        buttons.Topmost = On("miniTop");
        if (!buttons.IsVisible) { Place(); buttons.Show(); Place(); }
        buttons.Activate();
        /* he is about to press one: the page is opened behind them now */
        if (Take == null || Take.IsDisposed) { Take = new Speak(true); Take.Warm(); }
    }
    /* by the tray, bottom right, or where he left them */
    static void Place()
    {
        var wa = Screen.PrimaryScreen.WorkingArea;
        double w = buttons.ActualWidth > 0 ? buttons.ActualWidth : SpeakMini.WIDE + 6, h = buttons.ActualHeight > 0 ? buttons.ActualHeight : SpeakMini.HIGH + 32;
        double x = wa.Right - w - 12, y = wa.Bottom - h - 12;
        string[] p = Cfg["at"].Split(',');
        int ax, ay;
        if (Cfg["miniPlace"] == "left" && p.Length == 2 && int.TryParse(p[0], out ax) && int.TryParse(p[1], out ay))
            foreach (var sc in Screen.AllScreens) if (sc.WorkingArea.Contains(new Rectangle(ax, ay, 80, 40))) { x = ax; y = ay; }
        buttons.Left = x; buttons.Top = y;
    }
    /* one of the four pressed: its window comes up at once, and the page
       presses its own button as soon as it is there */
    static void Press(string button)
    {
        buttons.Hide();
        if (Take == null || Take.IsDisposed) Take = new Speak(true);
        Take.Open(button);
    }
    public static Screen ButtonScreen()
    {
        return buttons == null ? Screen.PrimaryScreen : Screen.FromPoint(new Point((int)buttons.Left + 100, (int)buttons.Top + 20));
    }

    public static void Quit()
    {
        Quitting = true;
        Save();
        if (Tray != null) { Tray.Visible = false; Tray.Dispose(); }
        if (Full != null && !Full.IsDisposed) Full.Close();
        if (Take != null && !Take.IsDisposed) Take.Close();
        Application.Exit();
    }

    /* the page's PROGRAM tab: one setting changed */
    public static void Set(string k, string v)
    {
        if (k == "boot") { SetBoot(v == "1"); }
        else if (Cfg.ContainsKey(k) && k != "at" && k != "full") Cfg[k] = v;
        else return;
        Save();
        if (Full != null && !Full.IsDisposed) Full.Apply();
        if (Take != null && !Take.IsDisposed) Take.Apply();
        if (buttons != null) buttons.Topmost = On("miniTop");
        Tell();
    }
    /* what the page shows on its PROGRAM tab */
    public static string State(bool mini)
    {
        var d = new Dictionary<string, object>();
        foreach (var kv in Cfg) if (kv.Key != "at" && kv.Key != "full" && kv.Key != "bootSet") d[kv.Key] = kv.Value;
        d["boot"] = GetBoot() ? "1" : "0";
        d["win"] = mini ? "mini" : "full";
        return json.Serialize(d);
    }
    public static void Tell()
    {
        if (Full != null && !Full.IsDisposed) Full.Post("{\"mb\":\"exe\",\"cfg\":" + State(false) + "}");
        if (Take != null && !Take.IsDisposed) Take.Post("{\"mb\":\"exe\",\"cfg\":" + State(true) + "}");
    }

    static void Load()
    {
        try
        {
            if (!File.Exists(cfgPath)) return;
            foreach (string line in File.ReadAllLines(cfgPath))
            {
                int eq = line.IndexOf('=');
                if (eq < 1 || line.StartsWith("#")) continue;
                string k = line.Substring(0, eq).Trim(), v = line.Substring(eq + 1).Trim();
                if (k == "boot") Cfg["bootSet"] = "1";
                else if (k == "mini") continue;   /* the old single-window switch */
                else Cfg[k] = v;
            }
        }
        catch { }
    }
    public static void Save()
    {
        try
        {
            var sb = new System.Text.StringBuilder("# SPEAK.exe. Delete this file to go back to the defaults.\r\n");
            foreach (var kv in Cfg) if (kv.Value != "") sb.Append(kv.Key + "=" + kv.Value + "\r\n");
            File.WriteAllText(cfgPath, sb.ToString());
        }
        catch { }
    }

    const string RUN_KEY = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string RUN_NAME = "Motherbase SPEAK";
    /* Start with Windows is a shortcut in the Startup folder, since 2026-11-23.
       The Run key it used before was there at the 23 Nov sign-in, Windows ran
       the rest of that list, and SPEAK alone never started, with no error
       anywhere; STATUS, Main Menu and Click Fix start from the Startup folder
       and all came up. An old Run value counts as on and is moved over. */
    static string BootLink { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "SPEAK.lnk"); } }
    static bool RunValue()
    {
        try { using (var k = Microsoft.Win32.Registry.CurrentUser.OpenSubKey(RUN_KEY)) return k != null && k.GetValue(RUN_NAME) != null; }
        catch { return false; }
    }
    public static bool GetBoot() { return File.Exists(BootLink) || RunValue(); }
    public static void SetBoot(bool on)
    {
        try
        {
            using (var k = Microsoft.Win32.Registry.CurrentUser.CreateSubKey(RUN_KEY))
                if (k.GetValue(RUN_NAME) != null) k.DeleteValue(RUN_NAME);
        }
        catch (Exception ex) { Log("could not clear the old Run value: " + ex.Message); }
        try
        {
            if (!on) { if (File.Exists(BootLink)) File.Delete(BootLink); return; }
            string exe = Application.ExecutablePath;
            Type t = Type.GetTypeFromProgID("WScript.Shell");
            object sh = Activator.CreateInstance(t);
            object sc = t.InvokeMember("CreateShortcut", System.Reflection.BindingFlags.InvokeMethod, null, sh, new object[] { BootLink });
            Type st = sc.GetType();
            st.InvokeMember("TargetPath", System.Reflection.BindingFlags.SetProperty, null, sc, new object[] { exe });
            st.InvokeMember("Arguments", System.Reflection.BindingFlags.SetProperty, null, sc, new object[] { "--tray" });
            st.InvokeMember("WorkingDirectory", System.Reflection.BindingFlags.SetProperty, null, sc, new object[] { Path.GetDirectoryName(exe) });
            st.InvokeMember("Description", System.Reflection.BindingFlags.SetProperty, null, sc, new object[] { "SPEAK in the tray" });
            st.InvokeMember("Save", System.Reflection.BindingFlags.InvokeMethod, null, sc, null);
            Marshal.FinalReleaseComObject(sc);
            Marshal.FinalReleaseComObject(sh);
        }
        catch (Exception ex) { Log("could not change start with Windows: " + ex.Message); }
    }
}

/* ── one window: the full app, or the mini widget ── */
class Speak : Form
{
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int val, int size);
    const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20, DWMWA_BORDER_COLOR = 34, DWMWA_CAPTION_COLOR = 35, DWMWA_TEXT_COLOR = 36;

    /* the take's sizes, inside the frame */
    static readonly Size BIG = new Size(440, 760), WIDE = new Size(1000, 820);
    Size bigAs = Size.Empty;
    bool big;                        /* a take, its numbers or a sheet is open in it */
    string press;                    /* the page's button to press once it is there */
    DateTime pressed, hidden = DateTime.Now;
    readonly bool mini;
    WebView2 web;
    int tries;
    bool broken;
    readonly string pageUrl;

    static bool UseFolder() { return File.Exists(Path.Combine(App.Dir, "use-folder-copy.txt")); }

    public Speak(bool mini)
    {
        this.mini = mini;
        Text = mini ? "SPEAK mini" : App.TITLE;
        StartPosition = FormStartPosition.Manual;
        BackColor = Color.FromArgb(0x08, 0x0B, 0x10);
        Icon = Hosted.OwnIcon();
        if (mini) { FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; MinimizeBox = false; ShowInTaskbar = false; ClientSize = BIG; }
        else { FormBorderStyle = FormBorderStyle.Sizable; MaximizeBox = true; Bounds = FullRect(); }
        Apply();

        string page = Path.Combine(Path.GetFullPath(Path.Combine(App.Dir, "..")), "speak", "index.html");
        string q = mini ? "?widget=1&boot=0" : "?boot=0";
        pageUrl = UseFolder() ? new Uri(page).AbsoluteUri + q : Hosted.Url + "speak/index.html" + q;   /* no fresh=1: the kept copy opens at once (2026-11-16, see StatusApp.cs) */
        Build();
        VisibleChanged += (s, e) => { if (!Visible) hidden = DateTime.Now; };
        App.Watch();
    }

    /* the web engine. STATUS, the Main Menu and the nightly backup share its
       data folder, and when two of them start at the same moment (sign-in)
       the engine can refuse one. That used to be a dialog, "The web engine
       would not start", and a blank SPEAK (Tom, 2026-11-18: "sometimes the
       web service stops it from opening"). Now a refusal is tried again on
       its own, 1, 2, 4, 8, 8 and 8 seconds later, with a fresh control each
       time; after that the tray says so and opening SPEAK tries again. */
    void Build()
    {
        if (web != null) { try { Controls.Remove(web); web.Dispose(); } catch { } }
        web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
        web.CreationProperties = new CoreWebView2CreationProperties { UserDataFolder = Path.Combine(App.Dir, "data") };
        web.CoreWebView2InitializationCompleted += Started;
        Controls.Add(web);
        web.EnsureCoreWebView2Async(null);
    }
    void Retry()
    {
        if (IsDisposed) return;
        int[] wait = { 1000, 2000, 4000, 8000, 8000, 8000 };
        if (tries >= wait.Length)
        {
            broken = true;
            try { App.Tray.ShowBalloonTip(8000, App.TITLE, "The web engine would not start. Open SPEAK from here to try again.", ToolTipIcon.Warning); } catch { }
            return;
        }
        var t = new System.Windows.Forms.Timer { Interval = wait[tries++] };
        t.Tick += (s, e) => { t.Stop(); t.Dispose(); if (!IsDisposed) Build(); };
        t.Start();
    }

    /* the settings that change how this window sits */
    public void Apply()
    {
        TopMost = mini ? App.On("miniTop") : App.On("fullTop");
    }

    /* builds the window's handles without showing it, so the web engine
       starts and the page loads in the background */
    public void Warm()
    {
        IntPtr h = Handle; IntPtr w = web.Handle;
    }
    public void Bring()
    {
        if (broken) { broken = false; tries = 0; Build(); }
        if (!Visible) Show();
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
    }
    public void Run(string js)
    {
        try { if (web.CoreWebView2 != null) web.CoreWebView2.ExecuteScriptAsync(js); else pending = js; } catch { }
    }
    string pending;
    public void Post(string j)
    {
        try { if (web.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsJson(j); } catch { }
    }

    static Rectangle FullRect()
    {
        Rectangle r = Rectangle.Empty;
        string[] f = (App.Cfg.ContainsKey("full") ? App.Cfg["full"] : "").Split(',');
        int x, y, w, h;
        if (f.Length == 4 && int.TryParse(f[0], out x) && int.TryParse(f[1], out y) && int.TryParse(f[2], out w) && int.TryParse(f[3], out h) && w > 200 && h > 200)
            r = new Rectangle(x, y, w, h);
        bool seen = false;
        foreach (var sc in Screen.AllScreens) if (!r.IsEmpty && sc.WorkingArea.IntersectsWith(r)) seen = true;
        if (r.IsEmpty || !seen)
        {
            var wa = Screen.PrimaryScreen.WorkingArea;
            int w2 = Math.Min(1100, wa.Width - 40), h2 = Math.Min(860, wa.Height - 40);
            r = new Rectangle(wa.Left + (wa.Width - w2) / 2, wa.Top + (wa.Height - h2) / 2, w2, h2);
        }
        return r;
    }

    public bool Busy { get { return big; } }
    /* one of the native buttons: the window at once, then the page's own
       button. It is pressed as a real press, or the browser would not let the
       page make a sound. Asked again until the page has drawn it and read his
       rows: FREE SPEAK pressed before that finds none of his paths. */
    public void Open(string button)
    {
        press = button;
        Grow(BIG);
        Bring();
        Press();
    }
    async void Press()
    {
        string want = press;
        string js = "(function(){var b=document.querySelector(" + new JavaScriptSerializer().Serialize(want) + ");if(!b||!b.onclick)return 0;if(!window.__in){window.__in=1;Rec.ready(function(){window.__in=2;});}if(window.__in<2)return 0;b.click();return 1;})()";
        string ask = "{\"userGesture\":true,\"returnByValue\":true,\"expression\":" + new JavaScriptSerializer().Serialize(js) + "}";
        for (int i = 0; i < 600 && press == want && !IsDisposed; i++)
        {
            try
            {
                if (web.CoreWebView2 != null)
                {
                    string got = await web.CoreWebView2.CallDevToolsProtocolMethodAsync("Runtime.evaluate", ask);
                    if (got.Contains("\"value\":1")) { if (press == want) { press = null; pressed = DateTime.Now; } return; }
                }
            }
            catch (Exception x) { if (i % 50 == 0) App.Log("could not press " + want + " yet: " + x.Message); }
            await System.Threading.Tasks.Task.Delay(100);
        }
        if (press == want) { press = null; App.Log("the page never drew " + want); }
    }

    /* ten minutes out of sight with nothing of it still working, and the page
       is closed, which lets the browser go */
    public async void LetGo()
    {
        if (Visible || press != null || (DateTime.Now - hidden).TotalMinutes < 10 || Refine.Busy) return;
        try
        {
            if (web.CoreWebView2 != null && await web.CoreWebView2.ExecuteScriptAsync("typeof T!=='undefined'&&!!T.live") == "true") return;
        }
        catch { }
        if (!Visible && press == null && !IsDisposed) { App.Log((mini ? "mini" : "full") + ": let go"); Dispose(); }
    }

    void Started(object sender, CoreWebView2InitializationCompletedEventArgs e)
    {
        if (!e.IsSuccess)
        {
            App.Log((mini ? "mini" : "full") + ": web engine refused (try " + (tries + 1) + "): " + (e.InitializationException == null ? "" : e.InitializationException.Message));
            Retry();
            return;
        }
        App.Log((mini ? "mini" : "full") + ": web engine started, opening " + pageUrl);
        var c = web.CoreWebView2;
        c.Settings.AreDefaultContextMenusEnabled = false;
        c.Settings.IsZoomControlEnabled = false;
        c.Settings.IsStatusBarEnabled = false;
        c.Settings.AreBrowserAcceleratorKeysEnabled = false;
        /* the microphone and the camera, without asking every time: these windows only ever show SPEAK */
        c.PermissionRequested += (s2, e2) =>
        {
            if (e2.PermissionKind == CoreWebView2PermissionKind.Microphone || e2.PermissionKind == CoreWebView2PermissionKind.Camera)
                e2.State = CoreWebView2PermissionState.Allow;
        };
        c.NewWindowRequested += (s2, e2) => { e2.Handled = true; try { System.Diagnostics.Process.Start(e2.Uri); } catch { } };
        c.NavigationCompleted += (s2, e2) =>
        {
            App.Log((mini ? "mini" : "full") + ": page loaded: " + (e2.IsSuccess ? "yes" : "NO, " + e2.WebErrorStatus));
            if (pending != null) { string js = pending; pending = null; Run(js); }
        };
        Caption(c);
        c.WebMessageReceived += Message;
        /* tells the page Claude can rewrite a take here, and what this program's settings are */
        c.AddScriptToExecuteOnDocumentCreatedAsync("window.MB_REFINE=1;window.MB_HEAR=1;window.MB_EXE=" + App.State(mini) + ";");
        /* signed in to LIVE SYNC with OUTER HEAVEN's account (AutoSign.cs) */
        AutoSign.Attach(c, null);
        c.Navigate(pageUrl);
    }

    /* an answer worked out on another thread. The window may be gone by then */
    void Send(string s) { try { BeginInvoke((Action)(() => Post(s))); } catch (InvalidOperationException) { } }

    void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        string m;
        try { m = e.TryGetWebMessageAsString(); } catch { return; }
        if (m == null) return;
        if (m.StartsWith("mbsize:")) { if (!mini) return; if (m == "mbsize:big") Grow(BIG); else if (m == "mbsize:small") Small(); else if (m == "mbsize:wide") Grow(WIDE); }
        else if (m.StartsWith("mbrefine:")) Refine.Ask(m.Substring(9), App.Log, Send);
        else if (m.StartsWith("mblive:")) Refine.Live(m.Substring(7), App.Log, Send);
        else if (m.StartsWith("mbhear:")) Refine.Hear(m.Substring(7), App.Log, Send);
        else if (m.StartsWith("mbset:"))
        {
            string kv = m.Substring(6); int eq = kv.IndexOf('=');
            if (eq > 0) App.Set(kv.Substring(0, eq), kv.Substring(eq + 1));
        }
        else if (m == "mbopen:full") { if (mini) Hide(); App.ShowFull(); }
        else if (m == "mbopen:mini") App.ShowMini(true);
        else if (m.StartsWith("mbcap:"))
        {
            string[] p = m.Substring(6).Split(',');
            int r, g, b;
            if (p.Length == 3 && int.TryParse(p[0], out r) && int.TryParse(p[1], out g) && int.TryParse(p[2], out b)) PaintBar(Color.FromArgb(r, g, b));
        }
    }

    /* ── the take's window ── in the middle of the screen the buttons were
       on (Tom, 2026-11-18: "the starting buttons can be in the lower right
       side, but once I press it, show up in the middle"). When the page has
       nothing open any more the four buttons come back. */
    void Grow(Size to)
    {
        if (big && to == bigAs) return;
        var wa = (big ? Screen.FromControl(this) : App.ButtonScreen()).WorkingArea;
        Size want = SizeFromClientSize(new Size(Math.Min(to.Width, wa.Width - 40), Math.Min(to.Height, wa.Height - 60)));
        big = true; bigAs = to;
        Bounds = new Rectangle(wa.Left + (wa.Width - want.Width) / 2, wa.Top + (wa.Height - want.Height) / 2, want.Width, want.Height);
    }
    void Small()
    {
        /* the page says small as it opens, and that can arrive just after its
           button was pressed. A real one takes it over a second of nothing open */
        if (!big || press != null || (DateTime.Now - pressed).TotalMilliseconds < 700) return;
        big = false;
        if (!Visible) return;
        Hide();
        App.ShowMini(true);
    }

    protected override void OnMove(EventArgs e)
    {
        base.OnMove(e);
        if (!IsHandleCreated || WindowState != FormWindowState.Normal) return;
        if (!mini) App.Cfg["full"] = Left + "," + Top + "," + Width + "," + Height;
    }
    protected override void OnResizeEnd(EventArgs e)
    {
        base.OnResizeEnd(e);
        if (!mini && WindowState == FormWindowState.Normal) { App.Cfg["full"] = Left + "," + Top + "," + Width + "," + Height; App.Save(); }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        /* the widget always tucks away; the full app tucks into the tray or
           quits, as the PROGRAM tab says; Windows shutting down closes it */
        if (!App.Quitting && e.CloseReason == CloseReason.UserClosing)
        {
            if (mini || App.Cfg["close"] != "quit") { e.Cancel = true; App.Save(); Hide(); return; }
            e.Cancel = true; App.Quit(); return;
        }
        base.OnFormClosing(e);
    }

    /* ── the title bar wears the page ── (as MenuApp.cs) */
    void Caption(CoreWebView2 c)
    {
        c.AddScriptToExecuteOnDocumentCreatedAsync(
            "(function(){if(window.top!==window||!window.chrome||!chrome.webview)return;var last='',cv,cx;" +
            "function px(col){try{if(!cx){cv=document.createElement('canvas');cv.width=cv.height=1;cx=cv.getContext('2d',{willReadFrequently:true});}" +
            "cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillStyle=col;cx.fillRect(0,0,1,1);var d=cx.getImageData(0,0,1,1).data;return d[3]>200?d[0]+','+d[1]+','+d[2]:'';}catch(e){return '';}}" +
            "function tick(){try{var el=document.elementFromPoint(Math.floor(innerWidth/2),1),v='';" +
            "while(el&&!v){var b=getComputedStyle(el).backgroundColor;if(b&&b!=='transparent'&&!/,\\s*0\\)$|\\/\\s*0\\)$/.test(b))v=px(b);el=el.parentElement;}" +
            "if(!v&&document.body)v=px(getComputedStyle(document.body).backgroundColor);" +
            "if(v&&v!==last){last=v;chrome.webview.postMessage('mbcap:'+v);}}catch(e){}}" +
            "addEventListener('load',tick);setInterval(tick,1000);setTimeout(tick,50);})();");
    }
    void PaintBar(Color bg)
    {
        bool dark = (bg.R * 299 + bg.G * 587 + bg.B * 114) / 1000 < 128;
        Color fg = dark ? Color.FromArgb(0x7F, 0x93, 0xA8) : Color.FromArgb(0x3A, 0x40, 0x48);
        int on = dark ? 1 : 0, cap = Ref(bg), txt = Ref(fg);
        try
        {
            DwmSetWindowAttribute(Handle, DWMWA_USE_IMMERSIVE_DARK_MODE, ref on, 4);
            DwmSetWindowAttribute(Handle, DWMWA_CAPTION_COLOR, ref cap, 4);
            DwmSetWindowAttribute(Handle, DWMWA_BORDER_COLOR, ref cap, 4);
            DwmSetWindowAttribute(Handle, DWMWA_TEXT_COLOR, ref txt, 4);
        }
        catch { }
    }
    static int Ref(Color c) { return c.R | (c.G << 8) | (c.B << 16); }
    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        PaintBar(Color.FromArgb(0x08, 0x0B, 0x10));
    }
}
