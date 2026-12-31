/* ══════════════ the status check and the week look-back, native ══════════════
   What they ask, say and write is shared/check.js; this draws it. The window
   is one of NOTICE's four (shared/notice.js): its colours are the picture, not
   the theme.

   It never goes away until it is answered: SAVE is the only way out, and until
   every scale is pressed it says which is missing.                          */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Effects;
using System.Windows.Threading;
using Jint;
using Jint.Native;
using Jint.Native.Object;

class CheckWindow : Window
{
    [DllImport("user32.dll")] static extern bool GetCursorPos(out Pt p);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(Pt p, uint f);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref Info i);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
    [StructLayout(LayoutKind.Sequential)] struct Pt { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] struct Box { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct Info { public int Size; public Box Screen, Work; public uint Flags; }

    readonly Desk desk;
    readonly bool whole;      /* the whole screen, or a box he asked for */
    bool answered, looking;

    /* the window's colours, off its style */
    readonly Dictionary<string, Brush> ink = new Dictionary<string, Brush>();
    FontFamily face, words;
    double cut;
    bool brackets;

    Grid room;
    ScrollViewer scroll;
    Button go;
    string doing = "";
    readonly List<TextBox> boxes = new List<TextBox>();

    public CheckWindow(Desk d, bool wholeScreen)
    {
        desk = d; whole = wholeScreen;
        Title = "STATUS check";
        WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize; ShowInTaskbar = !whole;
        Topmost = whole;
        UseLayoutRounding = true; SnapsToDevicePixels = true;
        TextOptions.SetTextFormattingMode(this, TextFormattingMode.Display);
        Width = 760; Height = 720;
        WindowStartupLocation = whole ? WindowStartupLocation.Manual : WindowStartupLocation.CenterScreen;
        Wear();
        SourceInitialized += (o, e) => Fill();
        Loaded += (o, e) => { Draw(); Activate(); First(); };
        Closing += (o, e) => { if (!answered) e.Cancel = true; };
        SizeChanged += (o, e) => { if (IsLoaded && e.PreviousSize.Width > 0) Draw(); };
    }
    /* the screen the pointer is on */
    void Fill()
    {
        if (!whole) return;
        Pt p; var i = new Info(); i.Size = Marshal.SizeOf(typeof(Info));
        if (!GetCursorPos(out p) || !GetMonitorInfo(MonitorFromPoint(p, 2), ref i)) return;
        SetWindowPos(new WindowInteropHelper(this).Handle, new IntPtr(-1), i.Screen.L, i.Screen.T, i.Screen.R - i.Screen.L, i.Screen.B - i.Screen.T, 0);
    }
    public void Done() { answered = true; Close(); }

    /* ── the look ── */
    void Wear()
    {
        ObjectInstance st = desk.Ask("Notice.get(Check.style())");
        foreach (string k in new[] { "panel", "panel2", "line", "glow", "ink", "mute", "acc", "bgA", "bgB" }) ink[k] = Css(Desk.Str(st, k));
        face = Look.Family(Desk.Str(st, "face")); words = Look.Family(Desk.Str(st, "body"));
        cut = Desk.Num(st, "cut"); brackets = Desk.Yes(st, "brackets");
        Background = new RadialGradientBrush(((SolidColorBrush)ink["bgB"]).Color, ((SolidColorBrush)ink["bgA"]).Color) { Center = new Point(.5, 0), GradientOrigin = new Point(.5, 0), RadiusX = 1.2, RadiusY = 1 };
        Foreground = ink["ink"]; FontFamily = words;
        Resources.MergedDictionaries.Clear();
        Resources.MergedDictionaries.Add(Styles());
    }
    static Brush Css(string s)
    {
        Match m = Regex.Match(s, @"^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$");
        Color c = m.Success ? Color.FromArgb((byte)Math.Round(double.Parse(m.Groups[4].Value, CultureInfo.InvariantCulture) * 255), byte.Parse(m.Groups[1].Value), byte.Parse(m.Groups[2].Value), byte.Parse(m.Groups[3].Value))
            : (Color)ColorConverter.ConvertFromString(s);
        var b = new SolidColorBrush(c); b.Freeze();
        return b;
    }
    ResourceDictionary Styles()
    {
        string x = @"<ResourceDictionary xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:x='http://schemas.microsoft.com/winfx/2006/xaml'>
  <Style x:Key='ring'><Setter Property='Control.Template'><Setter.Value><ControlTemplate><Rectangle Stroke='ACC' StrokeThickness='2' Margin='-3'/></ControlTemplate></Setter.Value></Setter></Style>
  <Style x:Key='press' TargetType='Button'>
    <Setter Property='Background' Value='Transparent'/><Setter Property='Foreground' Value='INK'/><Setter Property='BorderBrush' Value='LINE'/><Setter Property='BorderThickness' Value='1'/>
    <Setter Property='Cursor' Value='Hand'/><Setter Property='FocusVisualStyle' Value='{StaticResource ring}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Border x:Name='b' Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='{TemplateBinding BorderThickness}' CornerRadius='{TemplateBinding Tag}' Padding='{TemplateBinding Padding}'>
        <ContentPresenter HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACC'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='entry' TargetType='TextBox'>
    <Setter Property='Background' Value='PANEL2'/><Setter Property='Foreground' Value='INK'/><Setter Property='CaretBrush' Value='INK'/><Setter Property='BorderBrush' Value='LINE'/><Setter Property='SelectionBrush' Value='ACC'/><Setter Property='FocusVisualStyle' Value='{x:Null}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='TextBox'>
      <Border x:Name='b' Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='1' CornerRadius='6'>
        <ScrollViewer x:Name='PART_ContentHost' Focusable='False' HorizontalScrollBarVisibility='Hidden' VerticalScrollBarVisibility='Hidden'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsKeyboardFocused' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACC'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
</ResourceDictionary>";
        foreach (var k in new[] { new[] { "PANEL2", "panel2" }, new[] { "LINE", "line" }, new[] { "INK", "ink" }, new[] { "ACC", "acc" } })
            x = x.Replace("'" + k[0] + "'", "'" + ink[k[1]] + "'");
        return (ResourceDictionary)XamlReader.Parse(x);
    }

    /* CSS's clamp(low, n vmin, high) on this window */
    double V(double low, double n, double high) { return Math.Max(low, Math.Min(high, Math.Min(ActualWidth, ActualHeight) * n / 100)); }

    /* letters set apart, which Windows' own text cannot do */
    FrameworkElement Spaced(string s, double px, double em, Brush b, HorizontalAlignment at)
    {
        var p = new WrapPanel { HorizontalAlignment = at };
        foreach (string word in Regex.Split(s, "(?<= )"))
        {
            var w = new StackPanel { Orientation = Orientation.Horizontal };
            foreach (char c in word)
                w.Children.Add(new TextBlock { Text = c == ' ' ? "\u00a0" : c.ToString(), FontFamily = face, FontWeight = FontWeights.Bold, FontSize = px, Foreground = b, Margin = new Thickness(0, 0, px * em, 0) });
            p.Children.Add(w);
        }
        AutomationProperties.SetName(p, s);
        return p;
    }
    TextBlock Text(string s, double px, Brush b, bool display = false)
    {
        return new TextBlock { Text = s, FontSize = px, Foreground = b, FontFamily = display ? face : words, FontWeight = display ? FontWeights.Medium : FontWeights.Normal, TextWrapping = TextWrapping.Wrap, LineHeight = px * 1.4 };
    }
    /* gives back whether the box is to be put back where it was read to */
    StackPanel Panel(string head, UIElement foot, double gap)
    {
        double at = scroll == null ? 0 : scroll.VerticalOffset;
        double pad = V(12, 3.4, 34), side = V(8, 3, 40);
        var list = new StackPanel();
        scroll = new ScrollViewer { Content = list, VerticalScrollBarVisibility = ScrollBarVisibility.Hidden, Focusable = false };
        var inside = new DockPanel { Margin = new Thickness(pad), LastChildFill = true };
        FrameworkElement h = Spaced(brackets ? "[ " + head + " ]" : head, V(11, 2.1, 18), .34, ink["mute"], HorizontalAlignment.Center);
        h.Margin = new Thickness(0, 0, 0, gap);
        DockPanel.SetDock(h, Dock.Top); inside.Children.Add(h);
        if (foot != null) { DockPanel.SetDock(foot, Dock.Bottom); inside.Children.Add(foot); }
        inside.Children.Add(scroll);

        /* the cut corners */
        var shape = new System.Windows.Shapes.Path { Fill = ink["panel"], Stroke = ink["line"], StrokeThickness = 1 };
        Color glow = ((SolidColorBrush)ink["glow"]).Color;
        if (glow.A > 0) shape.Effect = new DropShadowEffect { Color = Color.FromRgb(glow.R, glow.G, glow.B), Opacity = glow.A / 255.0, ShadowDepth = 0, BlurRadius = V(10, 4, 44) };
        var win = new Grid { Width = Math.Min(ActualWidth - side * 2, V(300, 70, 1200)), MaxHeight = ActualHeight - side * 2, VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
        win.SizeChanged += (o, e) =>
        {
            double w = win.ActualWidth, t = win.ActualHeight, c = cut;
            var g = new StreamGeometry();
            using (var x = g.Open())
            {
                x.BeginFigure(new Point(c, 0), true, true);
                x.PolyLineTo(new[] { new Point(w - c, 0), new Point(w, c), new Point(w, t - c), new Point(w - c, t), new Point(c, t), new Point(0, t - c), new Point(0, c) }, true, false);
            }
            g.Freeze(); shape.Data = g;
        };
        win.Children.Add(shape); win.Children.Add(inside);
        room = new Grid(); room.Children.Add(win);
        Content = room;
        Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() => scroll.ScrollToVerticalOffset(at)));
        return list;
    }

    /* ── the check ── */
    public void Draw()
    {
        if (looking) { DrawLook(); return; }
        ObjectInstance v = desk.Ask("nView()");
        string had = "";   /* the box being typed in keeps the caret */
        int caret = 0;
        foreach (TextBox b in boxes) if (b.IsKeyboardFocused) { had = (string)b.Tag; caret = b.CaretIndex; }
        boxes.Clear();
        double gap = V(6, 1.6, 18), near = gap * .4, label = V(10, 1.9, 15);

        go = new Button { Style = (Style)Resources["press"], Tag = new CornerRadius(0), MinHeight = Math.Max(44, V(48, 8, 76)), Margin = new Thickness(0, gap, 0, 0) };
        go.Click += (o, e) => Save();
        StackPanel list = Panel("STATUS CHECK", go, gap);

        list.Children.Add(new Border { Height = 1, Background = ink["line"], Opacity = .7 });
        TextBlock ask = Text(Desk.Str(v, "ask"), V(15, 3.4, 30), ink["ink"]);
        ask.HorizontalAlignment = HorizontalAlignment.Center; ask.Margin = new Thickness(0, gap, 0, 0);
        list.Children.Add(ask);

        JsValue brief = v.Get("brief");
        if (brief.IsArray())
        {
            Label(list, "TODAY'S BRIEF", label, gap);
            var lines = new StackPanel();
            double px = V(12, 2, 17);
            foreach (ObjectInstance l in Desk.List(brief))
            {
                bool head = Desk.Yes(l, "head");
                TextBlock t = Text(Desk.Str(l, "text"), px, ink[head ? "acc" : "ink"]);
                if (head) t.FontWeight = FontWeights.Bold;
                t.LineHeight = px * 1.45;
                t.Margin = new Thickness(0, head && lines.Children.Count > 0 ? 8 : 0, 0, 0);
                lines.Children.Add(t);
            }
            list.Children.Add(new ScrollViewer { Content = lines, MaxHeight = ActualHeight * .3, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Margin = new Thickness(0, near, 0, 0), Focusable = false });
        }

        foreach (ObjectInstance f in Desk.List(v.Get("fs")))
        {
            string id = Desk.Str(f, "id");
            Label(list, Desk.Str(f, "label"), label, gap);
            if (Desk.Yes(f, "typed"))
            {
                TextBox b = Entry(id, Desk.Str(f, "label"), Desk.Str(f, "val"), Desk.Str(f, "unit"), V(44, 9, 110), list, near);
                b.TextChanged += (o, e) => desk.Ask("nType", id, b.Text);
                /* Enter goes to the next box, and from the last one it is SAVE */
                b.PreviewKeyDown += (o, e) =>
                {
                    if (e.Key != Key.Enter || e.IsRepeat) return;
                    e.Handled = true;
                    int n = boxes.IndexOf(b) + 1;
                    if (n < boxes.Count && !boxes[n].AcceptsReturn) boxes[n].Focus(); else Save();
                };
                continue;
            }
            var opts = Desk.List(f.Get("opts")).ToList();
            bool pick = Desk.Yes(f, "pick");          /* names, so fewer to a row and smaller */
            var grid = new UniformGrid { Columns = pick ? Math.Min(opts.Count, 3) : opts.Count <= 7 ? opts.Count : (opts.Count + 1) / 2, Margin = new Thickness(0, near, 0, 0) };
            double between = V(5, 1.4, 14);
            string val = Desk.Str(f, "val");
            foreach (ObjectInstance o in opts)
            {
                double value = Desk.Num(o, "v");
                var b = new Button { Style = (Style)Resources["press"], Tag = new CornerRadius(0), MinHeight = Math.Max(44, V(44, 11, 132)) };
                int col = grid.Children.Count % grid.Columns;
                b.Margin = new Thickness(between * col / grid.Columns, grid.Children.Count < grid.Columns ? 0 : between, between * (grid.Columns - 1 - col) / grid.Columns, 0);
                var c = new StackPanel();
                var big = new TextBlock { Text = Desk.Str(o, "w"), FontFamily = face, FontWeight = FontWeights.Bold, FontSize = pick ? V(16, 2.6, 24) : V(16, 4.5, 46), HorizontalAlignment = HorizontalAlignment.Center, TextWrapping = TextWrapping.Wrap, TextAlignment = TextAlignment.Center };
                c.Children.Add(big);
                string small = Desk.Str(o, "s");
                if (small != "") c.Children.Add(new TextBlock { Text = small, FontFamily = face, FontWeight = FontWeights.Medium, FontSize = V(12, 1.9, 16), HorizontalAlignment = HorizontalAlignment.Center, TextWrapping = TextWrapping.Wrap, TextAlignment = TextAlignment.Center });
                b.Content = c;
                AutomationProperties.SetName(b, Desk.Str(f, "label") + " " + Desk.Str(o, "w") + (small == "" ? "" : " " + small));
                Lit(b, val == value.ToString(CultureInfo.InvariantCulture));
                b.Click += (s, e) =>
                {
                    desk.Ask("nPress", id, value);
                    foreach (Button x in grid.Children) Lit(x, x == b);
                    Go();
                };
                grid.Children.Add(b);
            }
            list.Children.Add(grid);
        }

        Label(list, Desk.Str(v, "doing"), label, gap);
        TextBox d = Entry("", Desk.Str(v, "doing"), doing, "", V(44, 9, 110), list, near);
        d.AcceptsReturn = true; d.TextWrapping = TextWrapping.Wrap; d.VerticalContentAlignment = VerticalAlignment.Top;
        d.TextChanged += (o, e) => doing = d.Text;
        Go();

        foreach (TextBox b in boxes) if ((string)b.Tag == had && caret > 0) { b.Focus(); b.CaretIndex = Math.Min(caret, b.Text.Length); }
    }
    void Label(Panel list, string s, double px, double gap)
    {
        FrameworkElement l = Spaced(s, px, .22, ink["acc"], HorizontalAlignment.Left);
        l.Margin = new Thickness(0, gap, 0, 0);
        list.Children.Add(l);
    }
    TextBox Entry(string id, string name, string val, string unit, double high, Panel list, double near)
    {
        var b = new TextBox { Style = (Style)Resources["entry"], Tag = id, Text = val, MinHeight = high, FontFamily = face, FontWeight = FontWeights.Medium, FontSize = V(14, 2.6, 24), VerticalContentAlignment = VerticalAlignment.Center, Padding = new Thickness(V(6, 1.4, 14) - 2, V(6, 1.4, 14), V(6, 1.4, 14) - 2, V(6, 1.4, 14)) };
        AutomationProperties.SetName(b, name);
        boxes.Add(b);
        var g = new Grid { Margin = new Thickness(0, near, 0, 0) };
        g.Children.Add(b);
        if (unit != "")
        {
            var u = new TextBlock { Text = unit, FontFamily = face, FontWeight = FontWeights.Medium, FontSize = b.FontSize, Foreground = ink["mute"], IsHitTestVisible = false, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(V(6, 1.4, 14) + 1, 0, 0, 0), Visibility = val == "" ? Visibility.Visible : Visibility.Hidden };
            b.TextChanged += (o, e) => u.Visibility = b.Text == "" ? Visibility.Visible : Visibility.Hidden;
            g.Children.Add(u);
        }
        list.Children.Add(g);
        return b;
    }
    void Lit(Button b, bool on)
    {
        b.Background = ink[on ? "acc" : "panel2"]; b.BorderBrush = ink[on ? "acc" : "line"];
        foreach (TextBlock t in ((StackPanel)b.Content).Children) t.Foreground = ink[on ? "bgA" : "ink"];
        AutomationProperties.SetItemStatus(b, on ? "chosen" : "");
    }
    /* never a dead button: it says what is still missing */
    void Go()
    {
        string need = desk.Say("nNeed()");
        bool wait = need != "";
        go.Content = Spaced(wait ? need : "SAVE", V(13, 2.6, 22), .2, ink[wait ? "mute" : "bgA"], HorizontalAlignment.Center);
        go.Background = ink[wait ? "panel" : "acc"]; go.BorderBrush = ink[wait ? "line" : "acc"];
        AutomationProperties.SetName(go, wait ? "Still to answer: " + need : "Save");
    }
    /* the cursor is in the first box when there is one before any scale */
    void First() { if (boxes.Count > 1) { boxes[0].Focus(); boxes[0].SelectAll(); } else Focus(); }

    /* a question answered on his phone has gone, and the cursor may have been in it */
    public void Again()
    {
        bool had = boxes.Any(b => b.IsKeyboardFocused);
        Draw();
        if (had && !boxes.Any(b => b.IsKeyboardFocused)) First();
    }

    void Save()
    {
        if (desk.Say("nNeed()") != "") return;
        bool morning;
        try { morning = desk.Do("nSave", doing) == "1"; }
        catch (Exception x) { Wrong(x); return; }
        if (morning && desk.LookBack()) { looking = true; scroll = null; boxes.Clear(); Draw(); return; }
        desk.Answered();
    }
    /* said where he is looking, with his answers still in it */
    void Wrong(Exception x)
    {
        Native.Log(x.ToString());
        go.Content = new TextBlock { Text = "Not saved: " + x.Message + ". Press to try again", TextWrapping = TextWrapping.Wrap, FontSize = V(13, 2, 18), Foreground = ink["ink"], Margin = new Thickness(8) };
        go.Background = ink["panel"]; go.BorderBrush = ink["line"];
    }

    /* ── the week look-back ── read top to bottom: what happened, why, what to
       change. No boxes round the reading, only round the writing. ── */
    const double F1 = 14, F2 = 18, F3 = 24;
    void DrawLook()
    {
        ObjectInstance v = desk.Ask("nLook()");
        boxes.Clear();
        StackPanel list = Panel("WEEK LOOK-BACK", null, 32);
        TextBlock msg = Text("", F1, ink["ink"]); msg.VerticalAlignment = VerticalAlignment.Center;
        Action check = null;

        string last = Desk.Str(v, "last");
        if (last != "")
        {
            Quiet(list, "Last time you said you would"); list.Children.Add(Text(last, F2, ink["ink"]));
            Choice(list, new[] { "Did it", "Some days", "Didn't" }, new[] { "yes", "some", "no" }, Desk.Str(v, "did"), k => desk.Ask("nLookSet", "did", k));
            Space(list, 32);
        }

        Quiet(list, "What happened, " + Desk.Str(v, "span"));
        list.Children.Add(Text(Desk.Str(v, "say"), F3, ink["ink"], true));
        list.Children.Add(Week(v));
        string hint = Desk.Str(v, "hint");
        if (hint != "") Quiet(list, hint);
        Space(list, 32);

        var wrote = Desk.List(v.Get("wrote")).ToList();
        if (wrote.Count > 0)
        {
            Quiet(list, "What you wrote");
            foreach (ObjectInstance w in wrote)
            {
                TextBlock t = Text("", F2, ink["ink"]);
                t.Inlines.Add(new System.Windows.Documents.Run(w.Get("0").AsString() + ": ") { Foreground = ink["mute"] });
                t.Inlines.Add(new System.Windows.Documents.Run(w.Get("1").AsString()));
                list.Children.Add(t);
            }
            Space(list, 16);
        }
        string why = Desk.Str(v, "why"), use = Desk.Str(v, "use");
        var other = new StackPanel();
        if (why != "")
        {
            Quiet(list, "Possible reason"); list.Children.Add(Text(why, F2, ink["ink"]));
            Choice(list, new[] { "That's it", "Something else" }, new[] { "1", "0" }, Desk.Str(v, "ok"), k => { desk.Ask("nLookSet", "ok", k); check(); if (k == "0") boxes[0].Focus(); });
            Space(list, 12);
        }
        other.Children.Add(Text("Why", F2, ink["ink"]));
        Area(other, "Why", Desk.Str(v, "whyText"), "why", () => check());
        list.Children.Add(other);
        Space(list, 32);

        string ask = Desk.Str(v, "ask");
        list.Children.Add(Text(ask, F2, ink["ink"]));
        TextBox fix = Area(list, ask, Desk.Str(v, "fixText"), "fix", () => check());
        Button uses = null;
        if (use != "")
        {
            uses = Small("Use \"" + use + "\"", () => { fix.Text = use; fix.Focus(); fix.CaretIndex = use.Length; });
            uses.HorizontalAlignment = HorizontalAlignment.Left; uses.Margin = new Thickness(0, 12, 0, 0);
            list.Children.Add(uses);
        }

        var end = new WrapPanel { Margin = new Thickness(0, 32, 0, 0) };
        Button save = Small("Save", () =>
        {
            string need = desk.Say("nLookNeed()");
            if (need != "") { msg.Text = need; return; }
            try { desk.Do("nLookSave"); } catch (Exception x) { Native.Log(x.ToString()); msg.Text = "Not saved: " + x.Message; return; }
            desk.Answered();
        });
        save.BorderBrush = ink["acc"];
        Button skip = Small("Skip this week", () => { try { desk.Do("nLookSkip"); } catch (Exception x) { Native.Log(x.ToString()); } desk.Answered(); });
        skip.BorderBrush = Brushes.Transparent; skip.Foreground = ink["mute"];
        end.Children.Add(save); end.Children.Add(skip); end.Children.Add(msg);
        list.Children.Add(end);

        check = () =>
        {
            string ok = desk.Say("nLookOk()");
            msg.Text = "";
            other.Visibility = why != "" && ok != "0" ? Visibility.Collapsed : Visibility.Visible;
            if (uses != null) uses.Visibility = fix.Text.Trim() != "" || ok == "0" ? Visibility.Collapsed : Visibility.Visible;
        };
        check();
    }
    static void Space(Panel p, double h) { p.Children.Add(new Border { Height = h }); }
    void Quiet(Panel p, string s) { TextBlock t = Text(s, F1, ink["mute"]); t.Margin = new Thickness(0, 0, 0, 4); p.Children.Add(t); }
    Button Small(string s, Action go)
    {
        var b = new Button { Style = (Style)Resources["press"], Tag = new CornerRadius(3), MinHeight = 44, Padding = new Thickness(16, 8, 16, 8), Margin = new Thickness(0, 0, 8, 0), FontFamily = face, FontWeight = FontWeights.Medium, FontSize = F2 };
        b.Content = new TextBlock { Text = s, TextWrapping = TextWrapping.Wrap };
        b.Click += (o, e) => go();
        return b;
    }
    void Choice(Panel p, string[] says, string[] keys, string now, Action<string> pick)
    {
        var row = new WrapPanel { Margin = new Thickness(0, 12, 0, 0) };
        for (int i = 0; i < says.Length; i++)
        {
            string k = keys[i];
            Button b = null;
            b = Small(says[i], () => { foreach (Button x in row.Children) x.BorderBrush = ink[x == b ? "acc" : "line"]; pick(k); });
            if (k == now) b.BorderBrush = ink["acc"];
            row.Children.Add(b);
        }
        p.Children.Add(row);
    }
    TextBox Area(Panel p, string name, string val, string key, Action typed)
    {
        var b = new TextBox { Style = (Style)Resources["entry"], Tag = key, Text = val, MinHeight = 96, AcceptsReturn = true, TextWrapping = TextWrapping.Wrap, FontFamily = words, FontSize = F2, Padding = new Thickness(10, 12, 10, 12), Margin = new Thickness(0, 8, 0, 0) };
        AutomationProperties.SetName(b, name);
        b.TextChanged += (o, e) => { desk.Ask("nLookSet", key, b.Text); typed(); };
        boxes.Add(b); p.Children.Add(b);
        return b;
    }
    Grid Week(ObjectInstance v)
    {
        var g = new Grid { Margin = new Thickness(0, 16, 0, 0) };
        g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        for (int i = 0; i < 7; i++) g.ColumnDefinitions.Add(new ColumnDefinition());
        Action<UIElement, int, int> put = (u, r, c) =>
        {
            while (g.RowDefinitions.Count <= r) g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            Grid.SetRow(u, r); Grid.SetColumn(u, c); g.Children.Add(u);
        };
        int n = 0;
        foreach (JsValue d in v.Get("days").AsArray()) { TextBlock t = Text(d.AsString(), F1, ink["mute"]); t.HorizontalAlignment = HorizontalAlignment.Center; put(t, 0, ++n); }
        int row = 0;
        foreach (ObjectInstance r in Desk.List(v.Get("grid")))
        {
            row++; n = 0;
            TextBlock name = Text(Desk.Str(r, "name"), F1, ink["mute"]); name.VerticalAlignment = VerticalAlignment.Center; name.Margin = new Thickness(0, 0, 8, 0);
            put(name, row, 0);
            bool main = Desk.Yes(r, "main");
            foreach (ObjectInstance c in Desk.List(r.Get("cells")))
            {
                n++;
                if (!Desk.Yes(r, "dots")) { TextBlock t = Text(Desk.Str(c, "v"), F1, ink["ink"]); t.HorizontalAlignment = HorizontalAlignment.Center; t.VerticalAlignment = VerticalAlignment.Center; t.Margin = new Thickness(0, 8, 0, 8); put(t, row, n); continue; }
                bool on = Desk.Num(c, "v") > 0;
                Brush b = ink[main ? "acc" : "mute"];
                var dot = new System.Windows.Shapes.Ellipse { Width = 16, Height = 16, Stroke = on ? b : ink["mute"], StrokeThickness = 1, Fill = on ? b : Brushes.Transparent, Margin = new Thickness(0, 8, 0, 8) };
                if (!Desk.Yes(c, "press")) { AutomationProperties.SetName(dot, Desk.Str(c, "say")); put(dot, row, n); continue; }
                string day = Desk.Str(c, "d");
                var p = new Button { Style = (Style)Resources["press"], Tag = new CornerRadius(3), BorderThickness = new Thickness(0), MinHeight = 44, HorizontalAlignment = HorizontalAlignment.Stretch, Content = dot, ToolTip = "Trained this day" };
                AutomationProperties.SetName(p, Desk.Str(c, "say"));
                p.Click += (o, e) => { try { desk.Do("nLookPress", day); } catch (Exception x) { Native.Log(x.ToString()); } Draw(); };
                put(p, row, n);
            }
        }
        return g;
    }
}
