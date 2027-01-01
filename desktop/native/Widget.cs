/* ══════════════ the STATUS strip, native ══════════════
   The same strip as STATUS.exe's small mode, drawn by Windows instead of a
   web page. What it says and does is shared/strip.js, which STATUS asks too;
   this file only draws it. Rows and writes go through Store.exe (NATIVE.md).

   It also does what STATUS.exe did from the desk: the status check, Ctrl+B,
   the overlay and the desk time (Desk.cs, Check.cs), and Todoist, the meal
   guesses and the quests that tick themselves (Chores.cs). STATUS.exe starts
   it, and is then only the whole app (StatusApp.cs, `lite`). `--plain` is the
   strip alone.

   Nothing here runs while nothing happens: the clock ticks only while a line
   is being timed, and no graphics card is asked for anything.             */

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Threading;
using Jint;
using Jint.Native;
using Jint.Native.Object;
using Path = System.IO.Path;

static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        Native.Start(args);
        /* one strip a person; a test copy counts apart, and stays where it is */
        bool test = Array.IndexOf(args, "--dir") > -1;
        using (Home home = Home.In("Motherbase.StatusWidget" + (test ? "." + Native.Dir.GetHashCode() : ""), args, test && Array.IndexOf(args, "--move") < 0))
            if (home != null) Go(Array.IndexOf(args, "--plain") < 0, home, args);
    }
    static void Go(bool desk, Home home, string[] args)
    {
        RenderOptions.ProcessRenderMode = RenderMode.SoftwareOnly;
        var app = new Application();
        app.DispatcherUnhandledException += (o, e) => { Native.Log(e.Exception.ToString()); e.Handled = true; };
        var s = new Strip(desk, new Turns());
        home.Watch(args, () => (bool)s.Dispatcher.Invoke(new Func<bool>(() => s.Busy)), () => s.Dispatcher.BeginInvoke(new Action(s.Close)));
        app.Run(s);
    }
}

/* ── status-app.txt ── what STATUS's Settings, DESKTOP, THE PROGRAM chooses:
   the shortcut and always on top. STATUS.exe writes it, and so does the
   strip's own right click; every other line in it is left as it is. */
static class Prefs
{
    static string At { get { return Path.Combine(Native.Here, "status-app.txt"); } }
    static string[] Lines() { try { return File.Exists(At) ? File.ReadAllLines(At) : new string[0]; } catch (IOException) { return new string[0]; } }
    public static string Get(string k, string or)
    {
        foreach (string l in Lines()) if (l.StartsWith(k + "=", StringComparison.OrdinalIgnoreCase)) return l.Substring(k.Length + 1).Trim();
        return or;
    }
    public static void Set(string k, string v)
    {
        if (Native.Trial) return;
        var all = new List<string>(Lines());
        int i = all.FindIndex(l => l.StartsWith(k + "=", StringComparison.OrdinalIgnoreCase));
        if (i < 0) all.Add(k + "=" + v); else all[i] = k + "=" + v;
        try { File.WriteAllLines(At, all.ToArray()); } catch (IOException x) { Native.Log(x.Message); }
    }
    public static IDisposable Watch(Action changed)
    {
        try
        {
            var w = new FileSystemWatcher(Native.Here, "status-app.txt");
            w.Changed += (s, e) => changed(); w.Created += (s, e) => changed(); w.Deleted += (s, e) => changed();
            w.EnableRaisingEvents = true;
            return w;
        }
        catch (ArgumentException) { return null; }
    }
}

/* ── never both on the screen ──
   Tom, 2026-12-31: "These 2 aren't allowed to show up on the same time like
   this". STATUS.exe holds `Seen` while its window can be seen (`Turn`,
   StatusApp.cs), and Windows lets go of it if STATUS.exe dies. One thread,
   asleep until STATUS.exe says something changed; nothing is polled. A test
   copy listens to names of its own, never to his STATUS. */
class Turns
{
    readonly Mutex seen;
    readonly EventWaitHandle turn, bullet;
    public Turns()
    {
        string own = Array.IndexOf(Environment.GetCommandLineArgs(), "--dir") > -1 ? "." + Native.Dir.GetHashCode() : "";
        seen = new Mutex(false, "Motherbase.STATUS.Seen" + own);
        turn = new EventWaitHandle(false, EventResetMode.AutoReset, "Motherbase.STATUS.Turn" + own);
        bullet = new EventWaitHandle(false, EventResetMode.AutoReset, "Motherbase.STATUS.Bullet" + own);
    }
    bool Free(int ms)
    {
        try { if (!seen.WaitOne(ms)) return false; } catch (AbandonedMutexException) { }
        seen.ReleaseMutex();
        return true;
    }
    public bool Open { get { return !Free(0); } }
    public void Bullet() { bullet.Set(); }
    public void Watch(Action<bool> away)
    {
        var t = new Thread(() =>
        {
            for (; ; turn.WaitOne())
            {
                if (!Free(0)) { away(true); Free(Timeout.Infinite); }
                away(false);
            }
        }, 256 * 1024);
        t.IsBackground = true; t.Start();
    }
}

class Strip : Window
{
    [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);

    const double WIDE = 420;           /* STATUS's deskW */
    const int DAYS = 14;               /* of lines read; older ones only to find the last */

    readonly Rows rows = new Rows();
    Rules rules;
    readonly bool atDesk;
    Desk desk;
    Button dotBtn;
    bool open;                         /* the copy is there and has been read */
    readonly DispatcherTimer second = new DispatcherTimer(DispatcherPriority.Background);

    StackPanel strip;
    TextBox box;
    TextBlock hint, line, chipName;
    Grid clock;
    readonly TextBlock[] digits = new TextBlock[12];
    ContentControl mark;
    Button lineBtn, play, chip;
    Border chipDot;
    WrapPanel ways;

    string typed = "", does = "";
    long clockFrom;
    ObjectInstance flow;
    readonly IDisposable prefs;
    readonly Turns turns;
    bool aside;                        /* the whole app is open, so this is not */

    public Strip(bool d, Turns w)
    {
        atDesk = d; turns = w;
        /* a new build taking over while STATUS is open: never seen starting */
        aside = turns.Open;
        ShowActivated = !aside;
        Title = "STATUS strip";
        WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize; ShowInTaskbar = false;
        Width = WIDE; SizeToContent = SizeToContent.Height;
        UseLayoutRounding = true; SnapsToDevicePixels = true;
        TextOptions.SetTextFormattingMode(this, TextFormattingMode.Display);

        Wear();

        second.Interval = TimeSpan.FromSeconds(1);
        second.Tick += (o, e) => Tick();
        SourceInitialized += (o, e) => { Corners(); Place(); if (aside) Left = -10000; };
        prefs = Prefs.Watch(() => Dispatcher.BeginInvoke(new Action(() =>
        {
            bool t = Prefs.Get("ontop", "1") != "0";
            if (t != onTop) { onTop = t; Pin(); }
            if (desk != null) desk.Keys();
        })));
        /* the top right corner is what stays still when the height changes, and
           a window grows down from its top, so only the width would move it */
        MouseLeftButtonDown += (o, e) => { if (e.ButtonState == MouseButtonState.Pressed) { DragMove(); Keep(); if (desk != null) desk.Lay(); } };
        Closed += (o, e) => { if (desk != null) desk.Stop(); Keep(); rows.Dispose(); if (prefs != null) prefs.Dispose(); };
        ContentRendered += Begin;
    }

    /* the theme picked in STYLE, for the whole suite. What is half typed stays. */
    void Wear()
    {
        string was = typed; zero = 0;
        Look.Load("play", "stop", "expand");
        Background = Look.Brush("--surface-1");
        Foreground = Look.Brush("--text-1");
        FontFamily = Look.Body; FontSize = Look.Px("--f-3");
        Resources.MergedDictionaries.Clear();
        Resources.MergedDictionaries.Add(Styles());
        Draw();
        if (was != "") { box.Text = was; box.CaretIndex = was.Length; }
    }

    /* ── the start ── the box is on screen first; the rules load behind it */
    void Begin(object o, EventArgs e)
    {
        ContentRendered -= Begin;
        Pin();
        if (aside) { Hide(); Place(); }
        turns.Watch(away => Dispatcher.BeginInvoke(new Action(() => Aside(away))));
        rows.Changed(t => Dispatcher.BeginInvoke(new Action(() => Hear(t))));
        Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(() =>
        {
            var files = new List<string> { "day.js", "records.js", "journal.js", "flow.js", "strip.js" };
            if (atDesk) files.AddRange(Desk.Files);
            rules = new Rules("status", files.ToArray());
            Hear(null);
        }));
    }

    /* What is half typed stays in the box, and it comes back where it was
       without taking the keyboard from what he is doing. The status check,
       Ctrl+B, the overlay and the rest of the desk go on meanwhile. */
    void Aside(bool away)
    {
        if (away == aside) return;
        aside = away;
        if (away) { Hide(); return; }
        ShowActivated = false;
        Show();
        Pin();
        if (desk != null) desk.Lay();
    }

    /* the rows the strip's rules read, a question a line */
    static IEnumerable<string[]> Questions(HashSet<string> t)
    {
        Func<string, bool> any = x => t == null || t.Contains(x);
        string from = DateTime.Now.AddDays(-DAYS).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        if (any("setting")) yield return new[] { "type = 'setting' and (key like 'status.%' or key like 'block.flow%')" };
        if (any("activity")) yield return new[] { "type = 'activity' and key like 'note-%'" };
        if (any("tick")) yield return new[] { "type = 'tick' and date >= ?", DateTime.Now.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) };
        /* a box ticks the block of its name in the day's plan (shared/flow.js, acts) */
        if (any("plan")) yield return new[] { "type = 'plan' and date >= ?", DateTime.Now.AddDays(-1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) };
        if (any("flow") || any("fbox") || any("farrow")) yield return new[] { "type in ('flow', 'fbox', 'farrow')" };
        if (any("fwalk")) yield return new[] { "type = 'fwalk' and date >= ?", DateTime.Now.AddDays(-61).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) };
        /* SPEAK's Todoist tasks stay out of his lines once he has a take */
        if (t == null) yield return new[] { "type = 'take' and deleted = 0 limit 1" };
        if (!any("note")) yield break;
        yield return new[] { "type = 'note' and date >= ?", from };
        yield return new[] { "type = 'note' and date < ? and row like '%\"run\":%'", from };
        yield return new[] { "type = 'note' and id in (select id from rows where type = 'note' and deleted = 0 order by date desc limit 40)" };
    }
    public void Hear(HashSet<string> types)
    {
        if (rules == null) return;
        if (!open) { if (!rows.Open()) { Say(); return; } open = true; types = null; }
        /* another theme: drawn again, unless he is typing, and then at the next change */
        if ((types == null || types.Contains("setting") || types.Contains("skin")) && !box.IsKeyboardFocused && Look.Turned) { Wear(); Say(); if (desk != null) desk.Over(); }
        bool some = rules.Feed(rows, Questions(types));
        if (atDesk && rules.Feed(rows, Desk.Questions(types))) some = true;
        if (some || types == null) Say();
        if (!atDesk) return;
        if (desk == null) { desk = new Desk(this, rules, rows); HwndSource.FromHwnd(new WindowInteropHelper(this).Handle).AddHook(Heard); }
        else desk.Changed(types, some);
    }
    IntPtr Heard(IntPtr h, int msg, IntPtr w, IntPtr l, ref bool done)
    {
        if (msg == 0x0312 && desk.Pressed(w.ToInt32())) done = true;
        return IntPtr.Zero;
    }

    /* ── what the desk half asks of the strip ── */
    public bool Busy { get { return typed.Trim() != "" || (desk != null && desk.Asking); } }
    public bool Writing { get { return box.IsKeyboardFocused && typed.Trim() != ""; } }
    public void NewDay() { if (open) Say(); }
    public void Dot(bool on) { dotBtn.Visibility = on ? Visibility.Visible : Visibility.Collapsed; }
    /* Ctrl+B from anywhere: the strip comes to the front with the cursor in it */
    public void Front()
    {
        /* with the whole app open the bullet is written there; Windows lets
           only the program that got the key press hand the front on */
        if (aside) { AllowSetForegroundWindow(-1); turns.Bullet(); return; }
        if (ways.Visibility == Visibility.Visible) Ways(false);
        Topmost = true; Activate(); if (!onTop) Topmost = false;
        box.Focus();
    }

    /* ── drawing ── made once; Say only changes what it says ── */
    static ResourceDictionary Styles()
    {
        /* a button with nothing of Windows' own, and the entry box */
        string x = @"<ResourceDictionary xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:x='http://schemas.microsoft.com/winfx/2006/xaml'>
  <Style x:Key='ring'><Setter Property='Control.Template'><Setter.Value><ControlTemplate><Rectangle Stroke='FOCUS' StrokeThickness='1' RadiusX='SM' RadiusY='SM'/></ControlTemplate></Setter.Value></Setter></Style>
  <Style x:Key='bare' TargetType='Button'>
    <Setter Property='Background' Value='Transparent'/><Setter Property='BorderThickness' Value='0'/><Setter Property='Padding' Value='0'/>
    <Setter Property='Cursor' Value='Hand'/><Setter Property='FocusVisualStyle' Value='{StaticResource ring}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Grid Background='Transparent'><Border x:Name='b' Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='{TemplateBinding BorderThickness}' CornerRadius='SM' Padding='{TemplateBinding Padding}'>
        <ContentPresenter HorizontalAlignment='{TemplateBinding HorizontalContentAlignment}' VerticalAlignment='{TemplateBinding VerticalContentAlignment}'/></Border></Grid></ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='quiet' TargetType='Button' BasedOn='{StaticResource bare}'>
    <Style.Triggers><Trigger Property='IsMouseOver' Value='True'><Setter Property='Background' Value='SURF2'/></Trigger></Style.Triggers>
  </Style>
  <Style x:Key='entry' TargetType='TextBox'>
    <Setter Property='Background' Value='SURF2'/><Setter Property='Foreground' Value='TEXT1'/><Setter Property='CaretBrush' Value='TEXT1'/>
    <Setter Property='BorderBrush' Value='STRONG'/><Setter Property='SelectionBrush' Value='ACCENT'/><Setter Property='FocusVisualStyle' Value='{x:Null}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='TextBox'>
      <Border x:Name='b' Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='1' CornerRadius='MD'>
        <ScrollViewer x:Name='PART_ContentHost' Focusable='False' HorizontalScrollBarVisibility='Hidden' VerticalScrollBarVisibility='Hidden'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsKeyboardFocused' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style TargetType='ToolTip'>
    <Setter Property='Background' Value='SURF2'/><Setter Property='Foreground' Value='TEXT1'/><Setter Property='BorderBrush' Value='STRONG'/><Setter Property='MaxWidth' Value='420'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ToolTip'>
      <Border Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='1' Padding='8,4'>
        <TextBlock Text='{TemplateBinding Content}' FontFamily='{TemplateBinding FontFamily}' TextWrapping='Wrap' Foreground='{TemplateBinding Foreground}' FontSize='12'/></Border>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
</ResourceDictionary>";
        x = x.Replace("SURF2", Look.Token("--surface-2")).Replace("TEXT1", Look.Token("--text-1")).Replace("STRONG", Look.Token("--border-strong"))
             .Replace("ACCENT", Look.Token("--accent")).Replace("FOCUS", Look.Token("--focus"))
             .Replace("'SM'", "'" + Look.Px("--radius-sm") + "'").Replace("'MD'", "'" + Look.Px("--radius-md") + "'");
        var d = (ResourceDictionary)XamlReader.Parse(x);
        /* a tip is a window of its own and takes nothing from this one */
        ((Style)d[typeof(ToolTip)]).Setters.Add(new Setter(FontFamilyProperty, Look.Body));
        return d;
    }
    Button Press(string style, string says, Action go)
    {
        var b = new Button { Style = (Style)Resources["quiet" == style ? "quiet" : "bare"], HorizontalContentAlignment = HorizontalAlignment.Center, VerticalContentAlignment = VerticalAlignment.Center };
        Says(b, says);
        b.Click += (o, e) => go();
        return b;
    }
    static void Says(FrameworkElement b, string s) { if ((b.ToolTip as string) == s) return; b.ToolTip = s; AutomationProperties.SetName(b, s); }

    void Draw()
    {
        double s1 = Look.Px("--s-1"), s2 = Look.Px("--s-2"), s3 = Look.Px("--s-3"), s5 = Look.Px("--s-5"), tap = Look.Px("--tap");

        /* the box, and room at its right for the button in the corner */
        box = new TextBox
        {
            Style = (Style)Resources["entry"], Height = 33, Padding = new Thickness(s2 - 2, 0, s2 - 2, 0), VerticalContentAlignment = VerticalAlignment.Center,
            Margin = new Thickness(0, 0, tap - s2, 0), FontSize = Look.Px("--f-3"), MaxLength = 4000,
        };
        AutomationProperties.SetName(box, "Bullet entry");
        box.TextChanged += (o, e) => { typed = box.Text; hint.Visibility = typed == "" ? Visibility.Visible : Visibility.Hidden; ShowPlay(); };
        box.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && !e.IsRepeat) { e.Handled = true; Write(); } };
        hint = new TextBlock { Text = "Bullet entry", Foreground = Look.Brush("--text-muted"), FontSize = Look.Px("--f-3"), IsHitTestVisible = false, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(s2 + 1, 0, 0, 0) };
        var top = new Grid(); top.Children.Add(box); top.Children.Add(hint);

        /* the last line, the flow, Play and the clock */
        mark = new ContentControl { Height = s5, VerticalContentAlignment = VerticalAlignment.Center, Focusable = false, Margin = new Thickness(0, 0, s1, 0) };
        line = new TextBlock { FontSize = Look.Px("--f-2"), Foreground = Look.Brush("--text-1"), VerticalAlignment = VerticalAlignment.Center };
        var words = new Grid { Height = s5, ClipToBounds = true }; words.Children.Add(line);
        var lb = new DockPanel(); DockPanel.SetDock(mark, Dock.Left); lb.Children.Add(mark); lb.Children.Add(words);
        lineBtn = Press("bare", "Nothing written yet", Open);
        lineBtn.HorizontalContentAlignment = HorizontalAlignment.Stretch; lineBtn.Content = lb;
        lineBtn.MouseEnter += (o, e) => line.Foreground = Look.Brush("--accent");
        lineBtn.MouseLeave += (o, e) => line.Foreground = Look.Brush("--text-1");
        words.SizeChanged += (o, e) => Fit(line, words.ActualWidth, s5, Look.Px("--f-2"));

        chipDot = new Border { Width = s2, Height = s2, CornerRadius = new CornerRadius(2), Margin = new Thickness(0, 0, s1, 0), VerticalAlignment = VerticalAlignment.Center };
        chipName = new TextBlock { FontSize = Look.Px("--f-1"), Foreground = Look.Brush("--text-2"), VerticalAlignment = VerticalAlignment.Center };
        var cb = new StackPanel { Orientation = Orientation.Horizontal }; cb.Children.Add(chipDot); cb.Children.Add(chipName);
        chip = Press("quiet", "Pick what comes next", () => Ways(true));
        chip.Content = cb; chip.Height = s5; chip.Padding = new Thickness(s2, 0, s2, 0); chip.BorderThickness = new Thickness(1); chip.BorderBrush = Look.Brush("--border");
        chip.Margin = new Thickness(s3, 0, 0, 0); chip.Visibility = Visibility.Collapsed;

        /* a check waiting, when he has asked for the red dot */
        dotBtn = Press("quiet", "Answer the status check", () => desk.Open());
        dotBtn.Content = new System.Windows.Shapes.Ellipse { Width = 10, Height = 10, Fill = Look.Brush("--danger") };
        dotBtn.Width = dotBtn.Height = s5; dotBtn.Margin = new Thickness(s3, 0, 0, 0); dotBtn.Visibility = Visibility.Collapsed;

        play = Press("quiet", "Write this and start the clock", Play);
        play.Width = play.Height = s5; play.Margin = new Thickness(s3, 0, 0, 0);

        clock = new Grid { Margin = new Thickness(s3, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center, Background = Brushes.Transparent };
        Clock("0:00:00");

        var row = new Grid { Margin = new Thickness(0, s1, 0, 0), Height = s5 };
        int n = 0;
        foreach (UIElement u in new UIElement[] { lineBtn, chip, dotBtn, play, clock })
        {
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = n == 0 ? new GridLength(1, GridUnitType.Star) : GridLength.Auto });
            Grid.SetColumn(u, n++); row.Children.Add(u);
        }

        strip = new StackPanel { Margin = new Thickness(s3) };
        strip.Children.Add(top); strip.Children.Add(row);
        ways = new WrapPanel { Margin = new Thickness(s3, s3, s3, s1), Visibility = Visibility.Collapsed };

        Button big = Press("quiet", "Open the whole app", Open);
        big.Content = Look.Icon("expand", 18, Look.Brush("--text-muted"));
        big.Width = big.Height = tap; big.HorizontalAlignment = HorizontalAlignment.Right; big.VerticalAlignment = VerticalAlignment.Top;
        big.Margin = new Thickness(0, s1 - 2, s1, 0);

        var all = new Grid(); all.Children.Add(strip); all.Children.Add(ways); all.Children.Add(big);
        /* BLOCK's gold edge, so the strip reads as the same family */
        Content = new Border { BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(0, 2, 0, 0), Child = all };

        var menu = new ContextMenu();
        var top2 = new MenuItem { Header = "Always on top", IsCheckable = true };
        menu.Opened += (o, e) => top2.IsChecked = Topmost;
        top2.Click += (o, e) => { onTop = top2.IsChecked; Pin(); Prefs.Set("ontop", onTop ? "1" : "0"); };
        if (atDesk) { var ask = new MenuItem { Header = "Status check now" }; ask.Click += (o, e) => { if (desk != null) desk.Open(); }; menu.Items.Add(ask); }
        var close = new MenuItem { Header = "Close" }; close.Click += (o, e) => Close();
        menu.Items.Add(top2); menu.Items.Add(close);
        ContextMenu = menu;
    }

    static ObjectInstance Obj(JsValue v) { return v.IsObject() ? v.AsObject() : null; }
    static string Str(ObjectInstance o, string k) { JsValue v = o.Get(k); return v.IsString() ? v.AsString() : ""; }

    /* everything the strip says, asked of shared/strip.js */
    void Say()
    {
        if (!open)
        {
            line.Text = "Waiting for Store.exe, which keeps your rows on this PC";
            line.Foreground = Look.Brush("--text-muted");
            Refit();
            return;
        }
        ObjectInstance v = rules.Ask("(function(){var l=Strip.last(),c=Strip.clock();return{ask:Strip.ask(),text:l?String(l.payload.text):'',kind:l?(l.payload.kind||'entry'):''," +
            "when:l?Strip.when(l):'',t:c.idle?0:c.t,why:c.text,flow:Strip.flow()}})()").AsObject();
        hint.Text = Str(v, "ask"); AutomationProperties.SetName(box, hint.Text);
        string text = Str(v, "text"), when = Str(v, "when");
        line.Text = text == "" ? "Nothing written yet" : text.Replace("\r", "").Replace("\n", " ");
        line.Foreground = Look.Brush(text == "" ? "--text-muted" : "--text-1");
        Says(lineBtn, text == "" ? "Nothing written yet" : text + (when == "" ? "" : " · " + when) + "\nEdit this");
        mark.Content = Mark(Str(v, "kind"));
        Refit();

        flow = Obj(v.Get("flow"));
        string name = flow == null ? "" : Str(flow, "name");
        chip.Visibility = name == "" ? Visibility.Collapsed : Visibility.Visible;
        if (name != "")
        {
            string at = Str(flow, "at");
            chipDot.Background = Kind(Str(flow, "kind"));
            chipName.Text = name;
            Fit(chipName, 150, Look.Px("--s-5") - 2, Look.Px("--f-1"));
            Says(chip, (at == "" ? "" : "At " + at + " in your flow. ") + "Pick what comes next");
        }
        else if (ways.Visibility == Visibility.Visible) Ways(false);

        clockFrom = (long)v.Get("t").AsNumber();
        Says(clock, Str(v, "why"));
        second.IsEnabled = clockFrom > 0;
        Tick();
        ShowPlay();
    }
    void ShowPlay()
    {
        if (!open) return;
        ObjectInstance p = rules.Ask("Strip.playIs(" + (typed.Trim() == "" ? "false" : "true") + ")").AsObject();
        does = Str(p, "does");
        play.Content = Look.Icon(does == "stop" ? "stop" : "play", 20, Look.Brush(does == "" ? "--text-muted" : "--accent"));
        Says(play, Str(p, "words"));
    }
    UIElement Mark(string kind)
    {
        Brush b = Look.Brush("--accent");
        if (kind == "todo") return new Border { Width = 13, Height = 13, BorderBrush = b, BorderThickness = new Thickness(1.5), CornerRadius = new CornerRadius(3) };
        if (kind == "event" || kind == "idea")
            return new TextBlock { Text = rules.Ask("(Journal.markHTML('" + kind + "').match(/>([^<]*)</)||[])[1]||'·'").AsString(), Foreground = b, FontWeight = FontWeights.Bold, FontSize = Look.Px("--f-2") };
        return new System.Windows.Shapes.Ellipse { Width = 8, Height = 8, Fill = b };
    }
    Brush Kind(string k)
    {
        if (k == "") return Look.Brush("--border");
        return Look.Brush(rules.Ask("(Flow.KINDS[" + Rules.Quote(k) + "]||{}).token||'--border'").AsString());
    }

    /* A digit's cell is as wide as a 0, the widest, so the clock is the same
       width whatever it reads and nothing beside it moves */
    double zero;
    void Clock(string s)
    {
        if (clock.Children.Count != s.Length)
        {
            clock.Children.Clear(); clock.ColumnDefinitions.Clear();
            if (zero == 0) { var z = Digit("0"); z.Measure(new Size(99, 99)); zero = Math.Ceiling(z.DesiredSize.Width); }
            for (int i = 0; i < s.Length; i++)
            {
                TextBlock d = Digit("0");
                clock.ColumnDefinitions.Add(new ColumnDefinition { Width = s[i] == ':' ? GridLength.Auto : new GridLength(zero) });
                Grid.SetColumn(d, i); clock.Children.Add(d); digits[i] = d;
            }
        }
        Brush b = Look.Brush(clockFrom > 0 ? "--text-1" : "--text-muted");
        for (int i = 0; i < s.Length; i++) { if (digits[i].Text != s.Substring(i, 1)) digits[i].Text = s.Substring(i, 1); digits[i].Foreground = b; }
    }
    static TextBlock Digit(string s)
    {
        return new TextBlock { Text = s, FontFamily = Look.Display, FontWeight = FontWeights.Bold, FontSize = Look.Px("--f-3"), HorizontalAlignment = HorizontalAlignment.Center };
    }
    static long Now { get { return (DateTime.UtcNow.Ticks - 621355968000000000L) / 10000; } }
    void Tick()
    {
        long s = clockFrom > 0 ? Math.Max(0, (Now - clockFrom) / 1000) : 0;
        string t = s / 3600 + ":" + (s / 60 % 60).ToString("00") + ":" + (s % 60).ToString("00");
        Clock(t.Length > digits.Length ? "9999:59:59" : t);
    }

    /* The last line fits its band whatever its length: one line, shrinking to
       9; then two lines of half the band, shrinking to 5; past that it is cut.
       STATUS's deskFitLine. His words are never cut while they can be shown. */
    void Refit() { var g = (Grid)line.Parent; if (g.ActualWidth > 0) Fit(line, g.ActualWidth, Look.Px("--s-5"), Look.Px("--f-2")); }
    static void Fit(TextBlock t, double wide, double band, double most)
    {
        t.TextWrapping = TextWrapping.NoWrap; t.LineHeight = double.NaN; t.MaxWidth = double.PositiveInfinity; t.TextTrimming = TextTrimming.None;
        double px = most;
        for (; ; px -= 0.5)
        {
            t.FontSize = px; t.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
            if (t.DesiredSize.Width <= wide) return;
            if (px <= 9) break;
        }
        t.TextWrapping = TextWrapping.Wrap; t.MaxWidth = wide;
        t.LineStackingStrategy = LineStackingStrategy.BlockLineHeight; t.LineHeight = band / 2;
        for (px = Math.Min(px, Math.Floor(band / 2 / 1.15)); px >= 5; px -= 0.5)
        {
            t.FontSize = px; t.Measure(new Size(wide, double.PositiveInfinity));
            if (t.DesiredSize.Height <= band + 1) break;
        }
        t.VerticalAlignment = VerticalAlignment.Center;
    }

    /* ── doing ── */
    void Did(string fn, params object[] a)
    {
        try { rules.Do(fn, a); }
        catch (Exception x)
        {
            /* said on the strip and kept in the box: a line is never lost in silence */
            Native.Log(x.ToString());
            Says(lineBtn, x.Message); line.Text = "Not saved: " + x.Message; line.Foreground = Look.Brush("--danger"); Refit();
            throw new OperationCanceledException();
        }
    }
    void Write()
    {
        string t = box.Text.Trim();
        if (t == "" || !open) return;
        try { Did("Strip.write", t); } catch (OperationCanceledException) { return; }
        box.Clear(); Say(); box.Focus();
    }
    void Play()
    {
        if (!open) return;
        if (does == "") { box.Focus(); return; }
        string t = box.Text;
        try { Did("Strip.play", t); } catch (OperationCanceledException) { return; }
        if (t.Trim() != "") { box.Clear(); box.Focus(); }
        Say();
    }

    /* every way out of where he is, in place of the strip until one is picked */
    void Ways(bool on)
    {
        ways.Children.Clear();
        ways.Visibility = on ? Visibility.Visible : Visibility.Collapsed;
        strip.Visibility = on ? Visibility.Collapsed : Visibility.Visible;
        if (!on || flow == null) return;
        double s2 = Look.Px("--s-2"), s3 = Look.Px("--s-3");
        ways.Children.Add(new TextBlock { Text = Str(flow, "head"), Width = WIDE - Look.Px("--tap") - s3 * 2, FontSize = Look.Px("--f-1"), Foreground = Look.Brush("--text-muted"), TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 0, 0, s2) });
        ways.Children.Add(new Border { Width = Look.Px("--tap"), Height = 1 });
        string id = Str(flow, "id");
        var all = flow.Get("ways").AsArray();
        for (uint i = 0; i < all.Length; i++)
        {
            ObjectInstance w = all[(int)i].AsObject();
            string to = Str(w, "box"), arrow = Str(w, "arrow"), label = Str(w, "label");
            Button b = Way(Str(w, "name") + (label == "" ? "" : " · " + label), Kind(Str(w, "kind")), () =>
            {
                try { Did("(function(id,b,a){Flow.reach(id,b,a||null)})", id, to, arrow); } catch (OperationCanceledException) { }
                Ways(false); Say();
            });
            if (w.Get("sug").IsBoolean() && w.Get("sug").AsBoolean()) { b.BorderBrush = Look.Brush("--accent"); b.ToolTip = Str(w, "slept"); }
            ways.Children.Add(b);
        }
        ways.Children.Add(Way("Back", null, () => Ways(false)));
    }
    Button Way(string says, Brush dot, Action go)
    {
        double s2 = Look.Px("--s-2"), s3 = Look.Px("--s-3");
        var p = new StackPanel { Orientation = Orientation.Horizontal };
        if (dot != null) p.Children.Add(new Border { Width = s2, Height = s2, CornerRadius = new CornerRadius(2), Background = dot, Margin = new Thickness(0, 0, s2, 0), VerticalAlignment = VerticalAlignment.Center });
        p.Children.Add(new TextBlock { Text = says, FontSize = Look.Px("--f-2"), Foreground = Look.Brush("--text-1"), VerticalAlignment = VerticalAlignment.Center, TextWrapping = TextWrapping.Wrap, MaxWidth = WIDE - 80 });
        Button b = Press("quiet", says, go);
        b.ToolTip = null; b.Content = p; b.MinHeight = Look.Px("--tap"); b.Padding = new Thickness(s3, 0, s3, 0); b.Margin = new Thickness(0, 0, s2, s2);
        b.BorderThickness = new Thickness(1); b.BorderBrush = Look.Brush("--border-strong");
        return b;
    }

    /* the whole app is still STATUS.exe, in a browser until its turn comes */
    void Open()
    {
        string f = Path.Combine(Native.Here, "STATUS.exe");
        if (!File.Exists(f)) return;
        /* the app grows from the strip's own corner */
        string at = string.Format(CultureInfo.InvariantCulture, "--at {0} {1}", Math.Round(Left + WIDE), Math.Round(Top));
        Process.Start(new ProcessStartInfo(f, at) { UseShellExecute = false, WorkingDirectory = Native.Here }).Dispose();
    }

    /* ── its place on the screen ── */
    bool onTop = true;
    static string Spot { get { return Path.Combine(Native.Dir, "status-widget.txt"); } }
    void Place()
    {
        Rect s = SystemParameters.WorkArea;
        double right = s.Right - 24, y = s.Top + 24;
        try
        {
            string[] a = File.Exists(Spot) ? File.ReadAllText(Spot).Trim().Split(' ') : new string[0];
            if (a.Length > 1)
            {
                double r = double.Parse(a[0], CultureInfo.InvariantCulture), t = double.Parse(a[1], CultureInfo.InvariantCulture);
                /* only where some screen still is */
                double l = SystemParameters.VirtualScreenLeft, u = SystemParameters.VirtualScreenTop;
                if (r > l + 60 && r <= l + SystemParameters.VirtualScreenWidth + 60 && t >= u - 10 && t < u + SystemParameters.VirtualScreenHeight - 40) { right = r; y = t; }
            }
        }
        catch (IOException) { }
        catch (FormatException) { }
        Left = right - WIDE; Top = y;
        onTop = Prefs.Get("ontop", "1") != "0";
    }
    void Keep()
    {
        try { File.WriteAllText(Spot, string.Format(CultureInfo.InvariantCulture, "{0} {1}", Math.Round(Left + WIDE), Math.Round(Top))); }
        catch (IOException) { }
    }
    void Corners()
    {
        int round = 3;   /* Windows 11's small rounding; older Windows says no and stays square */
        try { DwmSetWindowAttribute(new WindowInteropHelper(this).Handle, 33, ref round, 4); } catch (DllNotFoundException) { }
    }
    /* Topmost alone is ignored from a program that is not in front (CLAUDE.md) */
    void Pin()
    {
        Topmost = onTop;
        SetWindowPos(new WindowInteropHelper(this).Handle, new IntPtr(onTop ? -1 : -2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
    }
}
