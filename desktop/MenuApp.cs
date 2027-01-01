/* â•â•â•â•â•â•â•â•â•â•â•â•â•â• MAIN MENU â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   The suite as a Windows program. Tom, 2026-09-17: "No Only Status needs a
   stand alone widget. The Main Menu can be its own program."

   So there are two, and they are deliberately different shapes. STATUS.exe is
   a widget: small, on top, frameless, in a corner, in the way when it wants
   to be. This is the home screen and every app behind it, which the brief
   calls a desktop app, so it is an ordinary window: resizable, maximisable,
   snappable, with the title bar a window you resize actually needs. Closing
   it closes it.

   It shares STATUS.exe's store, on purpose. Same user data folder, so the
   two programs are two windows onto one set of rows rather than two copies
   that drift, and records.js already listens for another window writing so
   they stay in step live.

   Everything the two have in common is forty lines of WebView2 setup. The
   rest of the widget host does not apply here: no drag, no modes, no check
   in, no global hotkey, no tray. Keeping them apart is cheaper than one file
   that is two programs wearing a switch.

   Since 2026-12-30 Tom's own copy can open on native/Board.cs, the home board
   drawn by Windows, and there is no browser until something needs a page: an
   app, the board at another size, a card the board cannot draw. The page is
   the same Main Menu page as before. Its HOME brings the native board back,
   and ten minutes after that the browser is let go. A client's copy, and a PC
   with no Store.exe rows, is the page alone, as it always was. It is OFF until a file named
   use-native-menu.txt is beside the program; a --dir test copy has it on.   */

using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Menu : Form
{
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("user32.dll")] static extern IntPtr FindWindowW(string cls, string win);
    [DllImport("user32.dll")] static extern short GetKeyState(int k);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int val, int size);
    const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20, DWMWA_BORDER_COLOR = 34,
              DWMWA_CAPTION_COLOR = 35, DWMWA_TEXT_COLOR = 36;
    const int VK_MENU = 0x12;
    const int SW_RESTORE = 9;
    const string TITLE = "Motherbase";

    WebView2 web;
    ClaudeBridge claude;
    Front home;                                  /* the native board, none in a client's copy */
    bool up;                                     /* the page has loaded and takes orders */
    readonly List<string> orders = new List<string>();   /* what it is to do once it has */
    System.Windows.Forms.Timer rest;             /* ten minutes unseen */
    string root, cfgPath, dataDir, pageUrl;

    static Mutex only;

    /* ── hosted first ──
       Tom, 2026-09-23: every device opens the hosted copy and joins by LIVE
       SYNC, and these programs are devices too. A page opened from the folder
       cannot sign in with Google, so the folder copy is now the exception:
       a file named use-folder-copy.txt beside the program switches BOTH
       programs back, because they share one store and must never split. The
       folder copy's rows stay in the data folder under its own address. */
    static readonly string HOSTED = Hosted.Url;
    static bool UseFolder()
    {
        return File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "use-folder-copy.txt"));
    }
    /* Google's sign-in window has to open in here, where the page that asked
       for it can hear the answer. Every other new window goes to his browser. */
    static bool SignInWindow(string uri)
    {
        try
        {
            string h = new Uri(uri).Host.ToLowerInvariant();
            return h == "accounts.google.com" || h.EndsWith(".firebaseapp.com");
        }
        catch { return false; }
    }

    /* Setup.exe opens it once as `Main Menu.exe --setup new` or `existing`. */
    static string setupMode = "";

    [STAThread]
    static void Main(string[] args)
    {
        if (args.Length > 1 && args[0] == "--setup" && (args[1] == "new" || args[1] == "existing")) setupMode = args[1];
        bool fresh;
        Native.Start(args);
        only = new Mutex(true, "Motherbase.MainMenu.App" + (Hosted.Client ? ".client" : "") + (Native.Trial ? ".trial" : ""), out fresh);
        if (!fresh)
        {
            /* Opening it again brings the one he has, rather than a second. */
            IntPtr h = FindWindowW(null, TITLE);
            if (h != IntPtr.Zero) { ShowWindow(h, SW_RESTORE); SetForegroundWindow(h); }
            return;
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Menu());
    }

    void Log(string s)
    {
        try
        {
            File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "menu-app.log"),
                DateTime.Now.ToString("HH:mm:ss") + "  " + s + "\r\n");
        }
        catch { }
    }

    public Menu()
    {
        root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".."));
        cfgPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "menu-app.txt");
        /* THE SAME folder STATUS.exe uses. One store, two windows. */
        dataDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "data");
        try { File.Delete(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "menu-app.log")); } catch { }

        string page = Path.Combine(root, "index.html");
        if (UseFolder() && !File.Exists(page))
        {
            MessageBox.Show("Could not find the home screen at\n\n" + page +
                "\n\nThis program has to sit in the desktop folder inside Motherbase.",
                TITLE, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Environment.Exit(1);
        }

        Text = TITLE + (Native.Trial ? " TEST" : "");       /* a test copy never passes for the real one */
        StartPosition = FormStartPosition.Manual;
        BackColor = Color.FromArgb(0x08, 0x0B, 0x10);   // Block #080B10, the same as the bar and the page (was #0B0E14)
        Icon = AppIcon();
        MinimumSize = new Size(720, 480);
        Restore();

        /* No fresh=1 (2026-11-16): it made every open wait on the network,
           up to 3 s per file, where GitHub's dead address from his ISP made
           it slow. The kept copy opens at once and new code arrives in the
           background (sw.js, mobile.js catching up). See StatusApp.cs. */
        pageUrl = UseFolder() ? new Uri(page).AbsoluteUri : HOSTED;
        if (setupMode != "" && !UseFolder()) pageUrl = Setup.Url(HOSTED, setupMode);
        Updater.Start(Log);
        if (CanDraw()) try { home = MakeHome(); } catch (Exception x) { Log("the native board: " + x); home = null; }
        if (home == null) Browse();
        else { Resize += (s, e) => Fits(); Shown += (s, e) => Fits(); }
    }

    /* ── the board is Windows' own ── */
    bool CanDraw()
    {
        return !Hosted.Client && setupMode == "" && !UseFolder() && File.Exists(Path.Combine(Native.Dir, "rows.db")) && Directory.Exists(Native.Shared)
            && (Native.Trial || File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "use-native-menu.txt")));
    }
    /* apart, so a copy that draws no board never loads what draws it */
    [MethodImpl(MethodImplOptions.NoInlining)]
    Front MakeHome()
    {
        var h = new Front(this, Log);
        h.Open = to => { Ask("goTo(" + to + ")"); };
        h.Page = js => { Ask("window.mbPage=1;" + js); };
        h.Size = b => { SizeFor(b, ClientSize.Width); if (!Fits()) Ask("if(boardPick){boardPick='';localStorage.removeItem(PICK_KEY);drawHome();drawBoardBtn()}"); };
        h.Near = () => { if (web == null) Browse(); };
        h.Worn = () => { if (home != null && home.Visible) PaintBar(home.Bar); };
        h.Cannot = why => { Log("the board is the page: " + why); ShowPage(); };
        h.Hold(held);
        return h;
    }
    /* the native boards are the 1920 one and the 3440 one (index.html,
       autoBoard); a small or a wider window has one of its own, still the page's */
    bool Fits()
    {
        if (home == null || WindowState == FormWindowState.Minimized) return true;
        int w = ClientSize.Width;
        if (!sizing && held != "" && w != heldW) Held("");
        bool ok = held != "" && w >= 1440 || w >= 1440 && w < 2880 || w >= 2880 && w < 3640 && home.Tall >= 1150;
        if (!ok && home.Visible) ShowPage();
        return ok;
    }
    /* the board he pressed, 1920 or 3440, where the window for it came out too
       small to ask for it by width: 3440 on a 3840 x 1080 screen is 2465 wide.
       Kept over a restart, let go when the window is another width. */
    string held = ""; int heldW; bool sizing;
    void Held(string b) { held = b; heldW = ClientSize.Width; if (home != null) home.Hold(b); }
    /* the page does this now, or as soon as it is up */
    void Ask(string js)
    {
        if (js != "") orders.Add(js);
        ShowPage();
        Orders();
    }
    /* a page only loaded early, for a pointer resting on the dock, stays behind the board */
    bool asked;
    void Orders()
    {
        if (!up || web == null || web.CoreWebView2 == null) return;
        string all = string.Join(";", orders.ToArray());
        orders.Clear();
        if (all != "") web.CoreWebView2.ExecuteScriptAsync("try{" + all + "}catch(e){console.log(e)}");
        if (asked && home != null && home.Visible) { home.Hide(); web.Focus(); PaintBar(pageBar); }
    }
    void ShowPage()
    {
        asked = true;
        if (rest != null) rest.Stop();
        if (web == null) Browse();
        web.Visible = true;
        if (home == null) return;
        home.Waiting(!up);
        if (up) { home.Hide(); web.Focus(); PaintBar(pageBar); }
    }
    /* the page's HOME, or a sheet it was opened for has closed */
    void ShowHome()
    {
        if (home == null || home.Visible || !Fits()) return;
        home.Try(ok =>
        {
            if (!ok || !Fits()) return;
            asked = false;
            home.Waiting(false);
            home.Show(); home.BringToFront(); web.Visible = false;
            PaintBar(home.Bar);
            if (rest == null)
            {
                rest = new System.Windows.Forms.Timer { Interval = 600000 };
                rest.Tick += (s, e) => { if (claude != null && claude.Busy) return; rest.Stop(); LetGo(); };
            }
            rest.Stop(); rest.Start();
        });
    }
    void LetGo()
    {
        if (web == null || home == null || !home.Visible) return;
        Log("the page is let go");
        up = false;
        var w = web; web = null;
        Controls.Remove(w); w.Dispose();
    }

    void Browse()
    {
        up = false;
        web = new WebView2();
        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = BackColor;
        web.CreationProperties = new CoreWebView2CreationProperties();
        web.CreationProperties.UserDataFolder = dataDir;
        web.CoreWebView2InitializationCompleted += Started;
        Controls.Add(web);
        web.EnsureCoreWebView2Async(null);
    }

    void Started(object sender, CoreWebView2InitializationCompletedEventArgs e)
    {
        if (!e.IsSuccess)
        {
            MessageBox.Show("The web engine would not start.\n\n" +
                (e.InitializationException == null ? "" : e.InitializationException.Message),
                TITLE);
            Application.Exit();
            return;
        }
        Log("web engine started, opening " + pageUrl);
        var c = web.CoreWebView2;
        c.Settings.AreDefaultContextMenusEnabled = false;
        c.Settings.IsZoomControlEnabled = false;
        c.Settings.IsStatusBarEnabled = false;
        /* A link out of the suite belongs in his real browser. */
        c.NewWindowRequested += (s2, e2) =>
        {
            if (SignInWindow(e2.Uri)) return;
            e2.Handled = true;
            try { System.Diagnostics.Process.Start(e2.Uri); } catch { }
        };
        c.NavigationCompleted += (s2, e2) =>
        {
            Log("page loaded: " + (e2.IsSuccess ? "yes" : "NO, " + e2.WebErrorStatus));
            if (home == null) return;
            /* no page to show, so the board stays: hiding it left a black window with no way back (2026-12-31) */
            if (!e2.IsSuccess && !up)
            {
                if (e2.WebErrorStatus == CoreWebView2WebErrorStatus.OperationCanceled) return;
                BeginInvoke(new Action(() => { if (up || !home.Visible) return; bool pressed = asked; asked = false; orders.Clear(); home.Waiting(false); if (pressed) home.Say("Can't open this offline"); LetGo(); }));
                return;
            }
            c.ExecuteScriptAsync(HOOK);
            up = true;
            Orders();
        };
        /* Claude, as a panel on every suite page (ClaudeBridge.cs) */
        /* Not in a copy given to someone else: it runs Tom's claude.exe. */
        if (!Hosted.Client)
        {
            if (claude == null) claude = new ClaudeBridge(this, c, UseFolder() ? new Uri(root + Path.DirectorySeparatorChar).AbsoluteUri : HOSTED, Log);
            claude.Attach(c);
        }
        /* WEALTH's From Downloads button (Downloads.cs). Tom only, like Claude. */
        if (!Hosted.Client)
            new DownloadsBridge(this, c, UseFolder() ? new Uri(root + Path.DirectorySeparatorChar).AbsoluteUri : HOSTED, Log).Attach();
        /* the first-run setup page (SetupPage.cs) */
        new Setup(c, HOSTED, Log).Attach();
        /* signed in to LIVE SYNC with OUTER HEAVEN's account (AutoSign.cs) */
        AutoSign.Attach(c, Log);
        Caption(c);
        Sizer(c);
        if (home != null) c.WebMessageReceived += (s2, e2) =>
        {
            string m;
            try { m = e2.TryGetWebMessageAsString(); } catch { return; }
            if (m == "mbhome") ShowHome();
        };
        c.Navigate(pageUrl + (home != null ? "?boot=0" : ""));

        /* â”€â”€ never a one way trip â”€â”€
           Tom, 2026-09-17: "same bug happens in other version, 1 way home
           layer loop." A window with no browser chrome has no Back, so any
           page that does not draw its own way out is a dead end. The mouse's
           back button and Alt+Left work here the way they do everywhere else,
           and Home always returns to the home screen whatever happened. */
        /* The browser's own keys stay ON in this program, unlike the widget
           where they are off, so Alt+Left goes back and the mouse's back
           button works the way it does everywhere else. Everything the suite
           navigates to with location.href leaves history behind it, so there
           is always something to go back to. */
        c.Settings.AreBrowserAcceleratorKeysEnabled = true;
    }

    /* The page says when he goes home. When it was opened for one thing on its
       own board (a day's sheet, a card's settings, DATA), it says so once
       that has closed: two looks in a row with nothing open. */
    const string HOOK =
        "(function(){if(window.mbNative||typeof go!=='function')return;window.mbNative=1;window.mbPage=window.mbPage||0;" +
        "function home(){chrome.webview.postMessage('mbhome');}" +
        "var g=go,c=closeOver,t=goTo;" +
        "go=function(id){g(id);if(id==='home'&&!window.mbPage)home();};" +
        "closeOver=function(){var was=document.querySelector('#over.on');c();if(was&&view==='home'&&!window.mbPage)home();};" +
        "goTo=window.mbHome=function(to){if(to&&to[0]==='home'&&to[1])window.mbPage=1;t(to);};" +
        "var seen=0,shut=0;setInterval(function(){if(!window.mbPage)return;var cl=document.getElementById('mb-claude');" +
        "var on=document.querySelector('.mb-veil,.mb-menu,.mb-sheet.on,#over.on')||(cl&&!cl.hidden);" +
        "if(on){seen=1;shut=0;}else if(seen&&++shut>1){seen=shut=0;window.mbPage=0;if(view==='home')home();}},400);" +
        "})();";

    /* ── the title bar wears the page ──
       Tom, 2026-10-18, of the white Windows bar over the dark suite: "how can
       we remove this?" The bar stays, because it is what snaps, drags,
       resizes and holds the three buttons, but it takes the colour of
       whatever is at the top of the page, so in Block it is #080B10 and
       reads as part of the app. Each app can wear its own theme, so the
       page reports its colour as it changes, top document only. The colour
       goes through a 1px canvas because a computed colour can come back as
       oklab() or color(srgb ...) (Known traps). */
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
        c.WebMessageReceived += (s, e) =>
        {
            string m;
            try { m = e.TryGetWebMessageAsString(); } catch { return; }
            if (m == null || !m.StartsWith("mbcap:")) return;
            string[] p = m.Substring(6).Split(',');
            int r, g, b;
            if (p.Length == 3 && int.TryParse(p[0], out r) && int.TryParse(p[1], out g) && int.TryParse(p[2], out b))
            {
                pageBar = Color.FromArgb(r, g, b);
                if (home == null || !home.Visible) PaintBar(pageBar);
            }
        };
    }

    /* ── the board button sizes the window (2026-12-01) ──
       Tom, of the home screen's board button: "I expect this to actually
       resize the actual window". The page posts `mbsize:<board>:<css width>`
       when he picks Small, 1920, 3440 or Wide.
       Tom, 2026-12-31: "when I click a board size I want the window to occupy
       that much size if it was full screen". So the window he sees is the
       screen that board is for, 1920 x 1080 or 3440 x 1440, and smaller in
       the same shape where that does not fit. It keeps the side of the screen
       it is nearest and never hangs off it. Only Wide fills the screen. CSS pixels are turned
       into window pixels by the ratio the page and the web view measure right
       now, so any display scale comes out right. */
    void Sizer(CoreWebView2 c)
    {
        c.WebMessageReceived += (s, e) =>
        {
            string m;
            try { m = e.TryGetWebMessageAsString(); } catch { return; }
            if (m == null || !m.StartsWith("mbsize:")) return;
            string[] p = m.Substring(7).Split(':');
            int css;
            if (p.Length == 2 && int.TryParse(p[1], out css)) SizeFor(p[0], css);
        };
    }

    void SizeFor(string board, int css)
    {
        string b = board == "uw" || board == "std" ? board : "";
        sizing = true;
        if (home != null) home.Hold(b);
        try { Sizes(board, css); } finally { sizing = false; }
        Held(b);
        Fits();
    }
    void Sizes(string board, int css)
    {
        int wide = home != null && home.Visible ? ClientSize.Width : web == null ? 0 : web.Width;
        if (css <= 0 || wide <= 0) return;
        int want = board == "wide" ? 3840 : board == "uw" ? 3440 : board == "std" ? 1920 : board == "tab" ? 1280 : 0;
        int high = board == "uw" ? 1440 : board == "tab" ? 800 : 1080;
        if (want == 0) return;
        double k = wide / (double)css;
        var wa = Screen.FromControl(this).WorkingArea;
        /* too big for this screen: smaller, in the same shape, never the screen's */
        double f = Math.Min(1, Math.Min(wa.Width / (want * k), wa.Height / (high * k)));
        int w = (int)Math.Round(want * k * f), h = (int)Math.Round(high * k * f);
        Log("board " + board + ": " + w + " x " + h + " on a screen of " + wa.Width + " x " + wa.Height);
        if (board == "wide" || (w >= wa.Width && h >= wa.Height)) { WindowState = FormWindowState.Maximized; return; }
        bool full = WindowState != FormWindowState.Normal;
        if (full) WindowState = FormWindowState.Normal;
        /* Windows keeps a see-through border outside the frame he sees */
        Box now; int l = 0, t = 0, r = 0, b = 0;
        if (DwmGetWindowAttribute(Handle, 9, out now, 16) == 0 && now.R > now.L) { l = now.L - Left; t = now.T - Top; r = Right - now.R; b = Bottom - now.B; }
        int x = Left + l, y = Top + t, end = Right - r;
        if (full) { x = wa.Left; y = wa.Top; }
        else if (wa.Right - end < x - wa.Left) x = end - w;
        /* a hair off the side is the side: older presses left 7 pixels */
        if (x - wa.Left < 16) x = wa.Left; else if (wa.Right - x - w < 16) x = wa.Right - w;
        x = Math.Max(wa.Left, Math.Min(x, wa.Right - w));
        y = Math.Max(wa.Top, Math.Min(y, wa.Bottom - h));
        Bounds = new Rectangle(x - l, y - t, w + l + r, h + t + b);
    }
    [StructLayout(LayoutKind.Sequential)] struct Box { public int L, T, R, B; }
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int attr, out Box box, int size);

    Color pageBar = Color.FromArgb(0x08, 0x0B, 0x10);
    void PaintBar(Color bg)
    {
        bool dark = (bg.R * 299 + bg.G * 587 + bg.B * 114) / 1000 < 128;
        /* Block's muted text on a dark bar, a dark grey on a light one */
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

    /* Block before the page has said anything, so the first frame is not white */
    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        PaintBar(home != null ? home.Bar : pageBar);
    }

    Icon AppIcon()
    {
        try
        {
            string p = Path.Combine(root, "shared", "icons", "home.png");
            if (!File.Exists(p)) p = Path.Combine(root, "shared", "icons", "status.png");
            if (File.Exists(p)) using (var bmp = new Bitmap(p)) return Icon.FromHandle(bmp.GetHicon());
        }
        catch { }
        return Hosted.OwnIcon();
    }

    /* â”€â”€ where it was last time â”€â”€
       A desktop app that opens somewhere else every morning is a small daily
       annoyance, and remembering costs one line each way. */
    void Restore()
    {
        int x = int.MinValue, y = int.MinValue, w = 1180, h = 860;
        bool max = false;
        try
        {
            if (File.Exists(cfgPath))
                foreach (string line in File.ReadAllLines(cfgPath))
                {
                    int eq = line.IndexOf('=');
                    if (eq < 1) continue;
                    string k = line.Substring(0, eq).Trim(), v = line.Substring(eq + 1).Trim();
                    if (k == "max") max = (v == "1");
                    else if (k == "held")
                    {
                        string[] q = v.Split(',');
                        if (q.Length == 2 && (q[0] == "uw" || q[0] == "std") && int.TryParse(q[1], out heldW)) held = q[0];
                    }
                    else if (k == "rect")
                    {
                        string[] p = v.Split(',');
                        if (p.Length == 4)
                        {
                            int.TryParse(p[0], out x); int.TryParse(p[1], out y);
                            int.TryParse(p[2], out w); int.TryParse(p[3], out h);
                        }
                    }
                }
        }
        catch { }

        var wa = Screen.PrimaryScreen.WorkingArea;
        if (w < 720) w = 1180;
        if (h < 480) h = 860;
        /* Windows' see-through border is part of these: a window exactly as tall as the screen is 7 more */
        if (w > wa.Width + 16) w = wa.Width;
        if (h > wa.Height + 16) h = wa.Height;
        if (x == int.MinValue || x < wa.Left - 50 || x > wa.Right - 100) x = wa.Left + (wa.Width - w) / 2;
        if (y == int.MinValue || y < wa.Top - 10 || y > wa.Bottom - 80) y = wa.Top + (wa.Height - h) / 2;
        Bounds = new Rectangle(x, y, w, h);
        if (max) WindowState = FormWindowState.Maximized;
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        base.OnFormClosing(e);
        if (home != null) home.Close();
        try
        {
            var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            File.WriteAllText(cfgPath,
                "# Motherbase. Delete this file to go back to the defaults.\r\n" +
                "rect=" + r.X + "," + r.Y + "," + r.Width + "," + r.Height + "\r\n" +
                "max=" + (WindowState == FormWindowState.Maximized ? "1" : "0") + "\r\n" +
                (held == "" ? "" : "held=" + held + "," + heldW + "\r\n"));
        }
        catch { }
    }
}
