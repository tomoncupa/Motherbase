/* ══════════════ BLOCK's Week and Summary, native ══════════════
   Week: the seven days side by side, what comes round (Every), what is done
   on any day (Habits), and every habit on one month. Summary: what the record
   says. All of it is asked of shared/block.js (weekSay, everySay, habitsSay,
   monthSay, sumSay), as block/index.html does; this file draws it. The rest
   of the board is Block.cs.                                                */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;

/* Small squares in columns, drawn as one thing: a year of a habit is 365 of
   them, and 365 buttons would be slow to make. 1 done, 0 not, -1 still to
   come, -2 no square. */
class Squares : FrameworkElement
{
    public const double SIZE = 16, GAP = 4, STEP = SIZE + GAP, TOP = 20;
    readonly int[][] on; readonly string[] tops; readonly bool centred; readonly HashSet<int> under; readonly int split, nowC, nowR; readonly Func<int, int, string> says; readonly Action<int, int> press;
    readonly ToolTip tip = new ToolTip { Placement = PlacementMode.Top }; int hc = -1, hr = -1; bool down;
    /* `on` is a list of columns; `split` a row with a little air above it */
    public Squares(int[][] on, int rows, string[] tops, bool centred, HashSet<int> under, int split, int nowC, int nowR, Func<int, int, string> says, Action<int, int> press)
    {
        this.on = on; this.tops = tops; this.centred = centred; this.under = under; this.split = split; this.nowC = nowC; this.nowR = nowR; this.says = says; this.press = press;
        Width = on.Length * STEP; Height = TOP + rows * STEP + (split > 0 ? 8 : 0) + 2; HorizontalAlignment = HorizontalAlignment.Left; VerticalAlignment = VerticalAlignment.Top; tip.PlacementTarget = this; SnapsToDevicePixels = true; Unloaded += (o, e) => tip.IsOpen = false; IsVisibleChanged += (o, e) => { if (!IsVisible) tip.IsOpen = false; };
    }
    public double Y(int r) { return TOP + r * STEP + (split > 0 && r >= split ? 8 : 0) + 1; }
    Rect At(int c, int r) { return new Rect(c * STEP + 1, Y(r), SIZE, SIZE); }
    protected override void OnRender(DrawingContext d)
    {
        d.DrawRectangle(Brushes.Transparent, null, new Rect(0, 0, Width, Height)); Brush good = Look.Brush("--success"), line = Look.Brush("--border-strong"), mut = Look.Brush("--text-2"); var pen = new Pen(line, 1); var lit = new Pen(good, 1); var now = new Pen(mut, 1); var dash = new Pen(line, 1) { DashStyle = new DashStyle(new double[] { 2, 2 }, 0) }; var face = new Typeface(Look.Display, FontStyles.Normal, FontWeights.Medium, FontStretches.Normal);
        for (int c = 0; c < on.Length; c++)
        {
            if (!string.IsNullOrEmpty(tops[c])) { bool me = centred && c == nowC; var t = new FormattedText(tops[c], CultureInfo.InvariantCulture, FlowDirection.LeftToRight, face, 12, me ? Look.Brush("--text-1") : mut); double x = c * STEP + 1 + (centred ? (SIZE - t.Width) / 2 : 0); d.DrawText(t, new Point(Math.Round(x), 1)); if (under != null && under.Contains(c)) d.DrawRectangle(good, null, new Rect(c * STEP + 1, TOP - 4, SIZE, 2)); }
            for (int r = 0; r < on[c].Length; r++)
            {
                int v = on[c][r]; if (v == -2) continue; Rect q = At(c, r); q.Inflate(-.5, -.5); bool over = c == hc && r == hr;
                d.DrawRoundedRectangle(v == 1 ? good : null, v == 1 || over ? lit : v == -1 ? dash : pen, q, 3, 3);
                if (c == nowC && (nowR < 0 || r == nowR)) { q.Inflate(1.5, 1.5); d.DrawRoundedRectangle(null, now, q, 4, 4); }
            }
        }
    }
    void Over(Point p)
    {
        int c = (int)Math.Floor((p.X + 1) / STEP), r = -1; if (c >= 0 && c < on.Length) for (int i = 0; i < on[c].Length; i++) if (p.Y >= Y(i) - 2 && p.Y < Y(i) + SIZE + 2) r = i;
        if (r < 0 || on[c][r] < 0) c = r = -1; if (c == hc && r == hr) return; hc = c; hr = r; down = false; Cursor = c < 0 ? Cursors.Arrow : Cursors.Hand; tip.IsOpen = false;
        if (c >= 0) { tip.Content = says(c, r); tip.PlacementRectangle = At(c, r); tip.IsOpen = true; } InvalidateVisual();
    }
    protected override void OnMouseMove(MouseEventArgs e) { Over(e.GetPosition(this)); }
    protected override void OnMouseLeave(MouseEventArgs e) { Over(new Point(-99, -99)); }
    protected override void OnMouseLeftButtonDown(MouseButtonEventArgs e) { down = hc >= 0; }
    protected override void OnMouseLeftButtonUp(MouseButtonEventArgs e) { if (!down || hc < 0) return; down = false; tip.IsOpen = false; e.Handled = true; press(hc, hr); }
}

partial class Board
{
    ScrollViewer bWeek, bSum; ContentControl bDays, bTools, bEvery, bHabits, bMonth, bSays, bRound, bAny; string bYm = ""; readonly Dictionary<string, double> bBack = new Dictionary<string, double>(); readonly Dictionary<string, string> bPart = new Dictionary<string, string>();
    TextBox bRoundName, bAnyName;
    /* a press that only put a menu away ticks nothing under it */
    DateTime bShutAt; bool BShut { get { return bMenu || (DateTime.UtcNow - bShutAt).TotalMilliseconds < 300; } }

    static ContentControl BHold() { return new ContentControl { Focusable = false }; }
    static FrameworkElement BHead(string s, FrameworkElement end = null)
    {
        var p = new DockPanel { Margin = new Thickness(0, 24, 0, 12) }; var line = new Rectangle { Height = 1, Fill = Look.Brush("--border"), Margin = new Thickness(0, 8, 0, 0) }; DockPanel.SetDock(line, Dock.Bottom); p.Children.Add(line); if (end != null) { DockPanel.SetDock(end, Dock.Right); p.Children.Add(end); }
        var t = Paint.Say(s, 16, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); t.HorizontalAlignment = HorizontalAlignment.Left; p.Children.Add(t); return p;
    }
    void WeekFrame()
    {
        bTools = BHold(); bDays = BHold(); bEvery = BHold(); bHabits = BHold(); bMonth = BHold(); bRound = BHold(); bAny = BHold();
        var all = new StackPanel { Margin = new Thickness(16, 0, 16, 32) }; all.Children.Add(bTools); all.Children.Add(bDays);
        var two = new Grid(); two.ColumnDefinitions.Add(new ColumnDefinition()); two.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(24) }); two.ColumnDefinitions.Add(new ColumnDefinition());
        for (int i = 0; i < 2; i++) { var p = new StackPanel(); p.Children.Add(BHead(i == 0 ? "Every" : "Habits")); p.Children.Add(i == 0 ? bRound : bAny); p.Children.Add(i == 0 ? bEvery : bHabits); SetColumn(p, i * 2); two.Children.Add(p); }
        all.Children.Add(two); all.Children.Add(bMonth);
        bWeek = new ScrollViewer { Content = all, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled, Focusable = false, Visibility = Visibility.Collapsed };
        bSays = BHold(); bSum = new ScrollViewer { Content = bSays, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled, Focusable = false, Visibility = Visibility.Collapsed };
    }
    /* a part whose words did not change is left as it stands */
    void BPart(string k, Bag b, ContentControl at, Func<FrameworkElement> draw) { string s = b.All(), was; if (bPart.TryGetValue(k, out was) && was == s) return; bPart[k] = s; at.Content = draw(); }

    void WeekDraw()
    {
        if (bRound.Content == null) { bRound.Content = AddBar(true); bAny.Content = AddBar(false); }
        Bag w = bNow.O("week"); BPart("week", w, bDays, () => WeekDays(w)); bTools.Content = WeekTools(w);
        Bag ev = bNow.O("every"), h = bNow.O("habits"), m = bNow.O("month");
        BPart("every", ev, bEvery, () => Round(ev)); BPart("habits", h, bHabits, () => Round(h)); BPart("month", m, bMonth, () => MonthDraw(m));
    }
    FrameworkElement WeekTools(Bag w)
    {
        var p = new WrapPanel { Margin = new Thickness(0, 12, 0, 12) }; bool pri = w.B("pri"), keep = w.B("keep"); Action<FrameworkElement> put = e => { e.Margin = new Thickness(0, 0, 8, 0); e.VerticalAlignment = VerticalAlignment.Center; p.Children.Add(e); };
        var s = Seg(new[] { new[] { "time", "By time" }, new[] { "pri", "By priority" } }, pri ? "pri" : "time", v => BAct("set", "weekMode", v)); s.Width = 216; foreach (Button b in s.Children) b.Height = 36; put(s);
        put(BBox(BSay(keep ? "Showing done" : "Hiding done", 12, keep ? "--accent" : "--text-2"), "Keep finished blocks in the week, or clear them out as you go", () => BAct("set", "keepDone", !keep)));
        var st = BBox(BSay("Starts " + w.S("starts"), 12), "Which day stands on the left", null); st.Click += (o, e) => BMenu(st, "starts"); put(st); put(BSay(w.S("note"), 12)); return p;
    }
    FrameworkElement WeekDays(Bag w)
    {
        var g = new Grid { Margin = new Thickness(-4, 0, -4, 0) }; int i = 0;
        foreach (Bag c in w.L("cols")) { g.ColumnDefinitions.Add(new ColumnDefinition()); var e = WeekDay(c, w.B("pri")); SetColumn(e, i++); g.Children.Add(e); } return g;
    }
    FrameworkElement WeekDay(Bag c, bool pri)
    {
        string d = c.S("d"), key = c.S("key"), vid = c.S("vid"); bool today = c.B("today"), future = c.B("future"); var all = new DockPanel(); var head = new StackPanel { Margin = new Thickness(12, 10, 12, 8) }; DockPanel.SetDock(head, Dock.Top); all.Children.Add(head);
        var t = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 0, 8) }; t.Children.Add(Paint.Say(c.S("name"), 16, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold)); var n = BSay(c.S("num"), 16); n.Margin = new Thickness(6, 0, 0, 0); t.Children.Add(n); if (today) { var a = BSay("TODAY", 12, "--accent"); a.Margin = new Thickness(8, 0, 0, 0); t.Children.Add(a); } head.Children.Add(t);
        var pg = new DockPanel(); var ar = Look.Icon("expand", 12, Look.Brush("--text-2")); DockPanel.SetDock(ar, Dock.Right); pg.Children.Add(ar); pg.Children.Add(Paint.Trim(Paint.Say(vid == "" ? "None" : c.S("day"), 14, Look.Brush(vid == "" ? "--text-2" : "--text-1"))));
        var pick = BBox(pg, c.S("sel"), null); pick.HorizontalContentAlignment = HorizontalAlignment.Stretch; pick.Click += (o, e) => BMenu(pick, "wday", c.N("d"), vid); head.Children.Add(pick);
        if (vid != "")
        {
            var meta = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) }; foreach (Bag m in c.L("meta")) { var b = Tagged(m.S("text").Replace("\u26a0 ", "Rules "), m.B("bad") ? "--danger" : "--text-2", m.S("tip")); b.Margin = new Thickness(0, 0, 4, 4); if (m.B("off")) { b.Cursor = Cursors.Hand; b.MouseLeftButtonUp += (o, e) => { e.Handled = true; BAct("turnon", vid, c.N("d")); }; } meta.Children.Add(b); } head.Children.Add(meta);
            var line = new Rectangle { Height = 1, Fill = Look.Brush("--border") }; DockPanel.SetDock(line, Dock.Top); all.Children.Add(line);
            var ed = Press(BSay("Edit " + c.S("day"), 12), "Edit " + c.S("day"), () => { bView = "day"; BAct("tab", vid); }); ed.ToolTip = null; ed.Height = 32; ed.VerticalAlignment = VerticalAlignment.Bottom; var eg = new Grid { Margin = new Thickness(8) }; eg.Children.Add(Dashed(6)); eg.Children.Add(ed); DockPanel.SetDock(eg, Dock.Bottom); all.Children.Add(eg);
            var body = new StackPanel { Margin = new Thickness(8, 8, 8, 0) }; all.Children.Add(body);
            foreach (Bag g in c.L("groups"))
            {
                double p = g.N("pri"); var h = BSay(g.S("name"), 12, p == 1 ? "--danger" : p == 2 ? "--warn" : "--text-2"); h.HorizontalAlignment = HorizontalAlignment.Left; Paint.Trim(h); FrameworkElement hr = h;
                if (g.S("color") != "") { var hd = new DockPanel(); var sw = new Rectangle { Width = 8, Height = 8, RadiusX = 2, RadiusY = 2, Fill = new SolidColorBrush(Hue(g.S("color"))), Margin = new Thickness(0, 0, 6, 0), VerticalAlignment = VerticalAlignment.Center }; DockPanel.SetDock(sw, Dock.Left); hd.Children.Add(sw); hd.Children.Add(h); hr = hd; }
                hr.Margin = new Thickness(4, body.Children.Count > 0 ? 8 : 0, 0, 4); body.Children.Add(hr);
                foreach (Bag x in g.L("rows"))
                {
                    string id = x.S("id"), lid = x.S("lid"), nm = x.S("name"); bool on = x.B("on"); Color hue = Hue(x.S("color")); var r = new DockPanel { Height = 28, ToolTip = x.S("tip"), Background = Brushes.Transparent };
                    var bar = new Rectangle { Width = 3, Height = 18, Fill = new SolidColorBrush(hue) }; DockPanel.SetDock(bar, Dock.Left); r.Children.Add(bar);
                    var ck = Press(BCheck(on, hue), x.S("ckTip"), () => BAct("wtick", key, vid, lid, id)); AutomationProperties.SetName(ck, (on ? "Untick " : "Tick ") + nm); ck.Width = 30; ck.Height = 28; if (future) ck.Opacity = .35; DockPanel.SetDock(ck, Dock.Left); r.Children.Add(ck);
                    var at = Paint.Trim(BSay(x.S("at") == "\u25f7" ? "No time" : x.S("at"), 12)); at.MaxWidth = 88; at.Margin = new Thickness(6, 0, 4, 0); DockPanel.SetDock(at, Dock.Right); r.Children.Add(at);
                    var says = Paint.Trim(Paint.Say("", 14, Look.Brush(on ? "--text-2" : "--text-1"))); if (x.S("pri") != "") says.Inlines.Add(new Run(x.S("pri") + " ") { Foreground = Look.Brush("--danger"), FontWeight = FontWeights.SemiBold }); says.Inlines.Add(new Run(nm) { TextDecorations = on ? TextDecorations.Strikethrough : null }); r.Children.Add(says); body.Children.Add(r);
                }
            }
            if (c.S("none") != "") { var z = Paint.Wrap(BSay(c.S("none"), 12), 16); z.Text = z.Text.Substring(0, 1).ToUpperInvariant() + z.Text.Substring(1); z.Margin = new Thickness(4); body.Children.Add(z); }
        }
        return new Border { Child = all, Margin = new Thickness(4, 0, 4, 0), Background = Paint.Card, BorderBrush = Look.Brush(today ? "--accent" : "--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(8), Opacity = c.B("past") ? .7 : 1, VerticalAlignment = vid == "" ? VerticalAlignment.Top : VerticalAlignment.Stretch };
    }

    /* ── Every and Habits ── */
    FrameworkElement AddBar(bool every)
    {
        var bar = new DockPanel { Margin = new Thickness(0, 0, 0, 8) }; string unit = every ? "week" : "week", from = ""; TextBox name = OneLine("", "Name"), n = Small(every ? "2" : "3", every ? "How many" : "Times"); name.FontSize = n.FontSize = 14; name.Tag = n.Tag = "stays"; if (every) bRoundName = name; else bAnyName = name;
        var opts = bNow.O(every ? "units" : "pers"); Func<string, string> word = k => opts.S(k); Action<FrameworkElement, Dock, double> put = (e, d, gap) => { e.Margin = d == Dock.Left ? new Thickness(0, 0, gap, 0) : new Thickness(gap, 0, 0, 0); e.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(e, d); bar.Children.Add(e); };
        Action add = () => { if (name.Text.Trim() == "") { name.Focus(); return; } BAct("rhadd", every ? "every" : "anytime", name.Text, n.Text, unit, from); };
        Func<string, Button> drop = s => { var g = new StackPanel { Orientation = Orientation.Horizontal }; g.Children.Add(Paint.Say(s, 14, Look.Brush("--text-1"))); var i = Look.Icon("expand", 12, Look.Brush("--text-2")); i.Margin = new Thickness(8, 0, 0, 0); g.Children.Add(i); var b = BBox(g, "How often", null); b.ToolTip = null; b.Height = 40; return b; };
        var go = Goes("ADD", add); go.ToolTip = null; go.Height = 40; put(go, Dock.Right, 8);
        if (every) { var f = BBox(Paint.Say("Today", 14, Look.Brush("--text-1")), "Which day it is first due", null); f.Height = 40; f.Click += (o, e) => MonthPop(f, from == "" ? bNow.S("today") : from, "", d => { from = d; f.Content = Paint.Say(d == bNow.S("today") ? "Today" : D(d).ToString("ddd d MMM", CultureInfo.InvariantCulture), 14, Look.Brush("--text-1")); }); put(f, Dock.Right, 8); put(BSay("First due", 12), Dock.Right, 8); }
        var u = drop(word(unit)); u.Click += (o, e) => { var l = new List<object>(); foreach (string k in every ? new[] { "day", "week", "month" } : bNow.W("perKeys").ToArray()) { string me = k; l.Add(Item(word(me), () => { unit = me; var nw = drop(word(me)); var c = nw.Content; nw.Content = null; u.Content = c; })); } BDrop(u.TranslatePoint(new Point(0, u.ActualHeight), block), l.ToArray()); }; put(u, Dock.Right, 8);
        if (!every) put(BSay("times", 12), Dock.Right, 8); n.VerticalAlignment = name.VerticalAlignment = VerticalAlignment.Center; n.TextAlignment = TextAlignment.Center; var nb = Quieted(n); nb.Height = 40; nb.Padding = new Thickness(10, 7, 10, 7); nb.Width = 56; put(nb, Dock.Right, 8); if (every) put(BSay("every", 12), Dock.Right, 8);
        var hint = Paint.Say("Name", 14, Look.Brush("--text-muted")); hint.IsHitTestVisible = false; hint.Margin = new Thickness(12, 0, 0, 0); hint.HorizontalAlignment = HorizontalAlignment.Left; name.TextChanged += (o, e) => hint.Visibility = name.Text == "" ? Visibility.Visible : Visibility.Collapsed; var f1 = Quieted(name); f1.Padding = new Thickness(12, 8, 12, 8); var g1 = new Grid(); g1.Children.Add(f1); g1.Children.Add(hint); bar.Children.Add(g1);
        foreach (TextBox t in new[] { name, n }) t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; add(); } else if (e.Key == Key.Escape) { e.Handled = true; Focus(); } };
        return bar;
    }
    FrameworkElement Round(Bag m)
    {
        var p = new StackPanel(); var note = Paint.Wrap(BSay(m.S("note"), 12), 16); note.Margin = new Thickness(0, 0, 0, 4); p.Children.Add(note); if (m.S("none") != "") { var z = Quiet(m.S("none")); z.Margin = new Thickness(0, 8, 0, 0); p.Children.Add(z); return p; }
        foreach (Bag g in m.L("groups")) { var h = Paint.Say(g.S("name"), 14, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(0, 12, 0, 6); p.Children.Add(h); foreach (Bag x in g.L("rows")) p.Children.Add(RoundRow(x)); } return p;
    }
    FrameworkElement RoundRow(Bag x)
    {
        string id = x.S("id"), nm = x.S("name"); Color c = Hue(x.S("color")); bool done = x.B("done"); var all = new StackPanel(); var g = new DockPanel { MinHeight = 44 }; all.Children.Add(g);
        var k = Press(BCheck(done, c), done ? "Done today. Click to untick." : "Done it today", () => BAct("rhd", id, "")); AutomationProperties.SetName(k, (done ? "Untick " : "Tick ") + nm); k.Width = k.Height = 44; DockPanel.SetDock(k, Dock.Left); g.Children.Add(k);
        var more = Press(Look.Icon("more", 16, Look.Brush("--text-2")), "More for " + nm, null); more.ToolTip = null; more.Width = more.Height = 44; more.Click += (o, e) => BMenu(more, "rh", id); DockPanel.SetDock(more, Dock.Right); g.Children.Add(more);
        string tone = x.S("tone"); Action<FrameworkElement> put = e => { e.Margin = new Thickness(12, 0, 0, 0); e.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(e, Dock.Right); g.Children.Add(e); };
        put(BSay(x.S("status"), 12, tone == "owed" ? "--warn" : tone == "due" ? "--accent" : "--text-1")); if (x.S("streak") != "") { var s = BSay(x.S("streak"), 12, "--accent"); s.ToolTip = x.S("streakTip"); put(s); } put(BSay(x.S("how"), 12));
        if (x.Has("dots")) { var dl = x.W("dots"); int n = int.Parse(dl[0]), of = int.Parse(dl[1]); var s = new StackPanel { Orientation = Orientation.Horizontal }; for (int i = 0; i < Math.Max(n, of); i++) s.Children.Add(new Ellipse { Width = 8, Height = 8, Margin = new Thickness(i > 0 ? 4 : 0, 0, 0, 0), Fill = i < n ? Look.Brush("--success") : null, Stroke = Look.Brush(i < n ? "--success" : "--border-strong"), StrokeThickness = 1 }); put(s); }
        g.Children.Add(Paint.Trim(Paint.Say(nm, 14, Look.Brush(x.S("cls") == "" ? "--text-1" : "--text-2")))); if (x.Has("grid")) all.Children.Add(HabitGrid(id, nm, x.O("grid")));
        var b = new Border { Child = all, Background = Look.Brush("--surface-1"), BorderBrush = new SolidColorBrush(c), BorderThickness = new Thickness(3, 0, 0, 0), Margin = new Thickness(0, 0, 0, 6) }; b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "rh", id); }; return b;
    }
    /* a column a week since it began, today at the right-hand end */
    FrameworkElement HabitGrid(string id, string nm, Bag m)
    {
        var cols = m.L("cols"); var days = cols.Select(c => c.W("days")).ToList(); int nc = -1, nr = -1; string today = bNow.S("today"); Func<string, string> date = s => s.Substring(2);
        var on = days.Select((c, i) => c.Select((s, j) => { if (s == "") return -2; if (date(s) == today) { nc = i; nr = j; } return s[0] == '1' ? 1 : 0; }).ToArray()).ToArray();
        var sq = new Squares(on, 7, cols.Select(c => c.S("mon")).ToArray(), false, null, 0, nc, nr, (c, r) => BDay(date(days[c][r])) + (on[c][r] == 1 ? ", done" : ", not done"), (c, r) => { if (!BShut) BAct("rhd", id, date(days[c][r])); }); sq.Width += 24;
        var g = new DockPanel { Margin = new Thickness(44, 0, 12, 10) }; var lab = new StackPanel { Width = 20 }; lab.Children.Add(new Border { Height = Squares.TOP }); foreach (string s in m.W("head")) lab.Children.Add(new Border { Height = Squares.STEP, Child = BSay(s, 12) }); DockPanel.SetDock(lab, Dock.Left); g.Children.Add(lab);
        var v = new ScrollViewer { Content = sq, HorizontalScrollBarVisibility = ScrollBarVisibility.Auto, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled, Focusable = false }; double back; bBack.TryGetValue(id, out back); bool set = false;
        v.ScrollChanged += (o, e) => { if (!set || e.ExtentWidthChange != 0 || e.ViewportWidthChange != 0) { set = true; double b0; bBack.TryGetValue(id, out b0); v.ScrollToHorizontalOffset(Math.Max(0, v.ScrollableWidth - b0)); } else bBack[id] = v.ScrollableWidth - v.HorizontalOffset; };
        Wheel(v); g.Children.Add(v); return g;
    }
    /* a sideways list hands the wheel on to the page, and takes it with Shift */
    static void Wheel(ScrollViewer v) { v.PreviewMouseWheel += (o, e) => { e.Handled = true; if (Keyboard.Modifiers == ModifierKeys.Shift) { v.ScrollToHorizontalOffset(v.HorizontalOffset - e.Delta); return; } var up = VisualTreeHelper.GetParent(v) as UIElement; if (up != null) up.RaiseEvent(new MouseWheelEventArgs(e.MouseDevice, e.Timestamp, e.Delta) { RoutedEvent = MouseWheelEvent }); }; }
    string BDay(string d) { return D(d).ToString("ddd d MMM", CultureInfo.InvariantCulture); }

    /* ── every habit on one month ── */
    FrameworkElement MonthDraw(Bag m)
    {
        var nav = new StackPanel { Orientation = Orientation.Horizontal }; string pv = m.S("prev"), nx = m.S("next"); Action<string> to = y => { bYm = y; BlockAgain(); };
        nav.Children.Add(BBox(Look.Icon("back", 16, Look.Brush("--text-1")), "Month before", () => to(pv), 36)); var l = Paint.Say(m.S("label"), 14, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); l.MinWidth = 72; l.Margin = new Thickness(12, 0, 12, 0); nav.Children.Add(l); var z = BBox(Look.Icon("next", 16, Look.Brush("--text-1")), "Month after", () => to(nx), 36); z.IsEnabled = nx != ""; if (nx == "") z.Opacity = .35; nav.Children.Add(z);
        var all = new StackPanel(); nav.HorizontalAlignment = HorizontalAlignment.Left; nav.Margin = new Thickness(0, 0, 0, 12); all.Children.Add(BHead("Month")); all.Children.Add(nav); if (m.S("none") != "") { all.Children.Add(Quiet(m.S("none"))); return all; }
        var days = m.L("days"); var rows = m.L("rows"); int split = (int)m.N("split"), n = days.Count; var cells = rows.Select(r => r.W("cells")).ToList(); var on = Enumerable.Range(0, n).Select(i => cells.Select(c => c[i] == "" ? -2 : int.Parse(c[i])).ToArray()).ToArray();
        var under = new HashSet<int>(Enumerable.Range(0, n).Where(i => days[i].B("held"))); int now = days.FindIndex(d => d.B("now"));
        var sq = new Squares(on, rows.Count, days.Select(d => d.S("n")).ToArray(), true, under, split, now, -1, (c, r) => rows[r].S("name") + ", " + BDay(days[c].S("d")) + (on[c][r] == 1 ? ", done" : ", not done"), (c, r) => { if (!BShut) BAct("rhd", rows[r].S("id"), days[c].S("d")); });
        var names = new StackPanel { Width = 184, Margin = new Thickness(0, Squares.TOP, 8, 0) }; var counts = new StackPanel { Margin = new Thickness(8, Squares.TOP, 0, 0) };
        for (int i = 0; i < rows.Count; i++)
        {
            Bag r = rows[i]; string id = r.S("id"); double air = split > 0 && i == split ? 8 : 0; var bar = new Border { Child = Paint.Trim(Paint.Say(r.S("name"), 14, Look.Brush("--text-1"))), Padding = new Thickness(8, 0, 0, 0), BorderBrush = new SolidColorBrush(Hue(r.S("color"))), BorderThickness = new Thickness(3, 0, 0, 0), Height = 18 };
            var nm = new Border { Child = bar, Height = Squares.STEP, Margin = new Thickness(0, air, 0, 0), Background = Brushes.Transparent, ToolTip = r.S("how") }; nm.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "rh", id); }; names.Children.Add(nm);
            counts.Children.Add(new Border { Height = Squares.STEP, Margin = new Thickness(0, air, 0, 0), Background = Brushes.Transparent, Child = BSay(r.S("count"), 12), ToolTip = r.S("tip") == "" ? null : r.S("tip") });
        }
        var g = new StackPanel { Orientation = Orientation.Horizontal }; g.Children.Add(names); g.Children.Add(sq); g.Children.Add(counts); all.Children.Add(g); var f = Paint.Wrap(BSay(m.S("foot"), 12), 16); f.Margin = new Thickness(0, 12, 0, 0); all.Children.Add(f); return all;
    }

    /* ── Summary ── */
    static TextBlock BRuns(Bag b, string k, string token, double px) { var t = Paint.Wrap(Paint.Say("", px, Look.Brush(token)), px + 6); bool on = false; foreach (string s in b.W(k)) { if (s != "") t.Inlines.Add(new Run(s.Replace(" \u00b7 ", ", ")) { FontWeight = on ? FontWeights.SemiBold : FontWeights.Normal, Foreground = Look.Brush(on ? "--text-1" : token) }); on = !on; } return t; }
    FrameworkElement SumDraw()
    {
        Bag m = bNow.O("sum"); var left = new StackPanel(); var right = new StackPanel(); var g = new Grid { Margin = new Thickness(16, 0, 16, 32) }; bool wide = ActualWidth > 1200;
        g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(wide ? 5 : 1, GridUnitType.Star) }); if (wide) { g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(32) }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(4, GridUnitType.Star) }); SetColumn(right, 2); } else { g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); SetRow(right, 1); } g.Children.Add(left); g.Children.Add(right);
        left.Children.Add(BHead("Streak")); var cards = new UniformGrid { Rows = 1, Margin = new Thickness(-4, 0, -4, 0) };
        foreach (Bag c in m.L("cards")) { var p = new StackPanel { Margin = new Thickness(16, 12, 16, 12) }; var big = Paint.Say(c.S("big"), 24, Look.Brush("--accent"), Look.Display, FontWeights.SemiBold); big.HorizontalAlignment = HorizontalAlignment.Left; p.Children.Add(big); string says = c.S("label"); p.Children.Add(Paint.Wrap(BSay(says.Substring(0, 1).ToUpperInvariant() + says.Substring(1), 12), 16)); cards.Children.Add(new Border { Child = p, Margin = new Thickness(4, 0, 4, 0), Background = Paint.Card, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(8), ToolTip = c.S("tip") == "" ? null : c.S("tip") }); } left.Children.Add(cards);
        var since = new WrapPanel { Margin = new Thickness(0, 12, 0, 0) }; string from = m.S("since"); Action<FrameworkElement> put = e => { e.Margin = new Thickness(0, 0, 8, 0); e.VerticalAlignment = VerticalAlignment.Center; since.Children.Add(e); }; put(BSay("Counting since", 12));
        var pick = BBox(Paint.Say(from == "" ? "The first day" : BDay(from), 14, Look.Brush("--text-1")), "Days before this stay logged and stay on the chart. They stop counting toward the streak and the notes below.", null); pick.Click += (o, e) => MonthPop(pick, from == "" ? bNow.S("today") : from, bNow.S("today"), d => BAct("since", d)); put(pick); if (from != "") put(BBox(BSay("All of it", 12), "Count from the first day you ever logged", () => BAct("since", ""))); if (m.S("chapter") != "") put(BSay(m.S("chapter"), 12)); left.Children.Add(since);
        left.Children.Add(BHead("Last 14 days")); var bars = new UniformGrid { Rows = 1, Height = 64 };
        foreach (Bag x in m.L("spark")) { bool has = x.Has("r"); double r = x.N("r"); bars.Children.Add(new Border { Background = Brushes.Transparent, ToolTip = x.S("tip"), Child = new Border { VerticalAlignment = VerticalAlignment.Bottom, Height = has ? Math.Max(4, r * 64) : 3, Margin = new Thickness(2, 0, 2, 0), CornerRadius = new CornerRadius(2, 2, 0, 0), Background = Look.Brush(!has ? "--surface-3" : Tone(r)) } }); } left.Children.Add(bars);
        left.Children.Add(BHead("What the record says"));
        foreach (Bag a in m.L("advice"))
        {
            var p = new StackPanel { Margin = new Thickness(12, 10, 12, 10) }; p.Children.Add(BRuns(a, "html", "--text-1", 14)); if (a.W("dim").Any(s => s != "")) { var d = BRuns(a, "dim", "--text-2", 14); d.Margin = new Thickness(0, 2, 0, 0); p.Children.Add(d); } string id = a.S("id"), vid = a.S("vid");
            if (id != "") { var w = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) }; Action<string, Action> b = (s, go) => { var k = BBox(BSay(s, 12, "--text-1"), s, go); k.ToolTip = null; k.Margin = new Thickness(0, 0, 8, 0); w.Children.Add(k); }; b("Show me", () => { bView = "day"; BAct("tab", vid); }); b("Halve it", () => BAct("halve", vid, id)); b("Cut it", () => BAct("cut", vid, id)); p.Children.Add(w); }
            left.Children.Add(new Border { Child = p, Margin = new Thickness(0, 0, 0, 8), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush(a.S("tone") == "good" ? "--success" : a.S("tone") == "note" ? "--accent" : id != "" || a.B("own") ? "--warn" : "--border-strong"), BorderThickness = new Thickness(3, 0, 0, 0) });
        }
        var wipe = BBox(BSay("Clear history", 12), "Delete every tick recorded here. Your routines stay.", () => BAct("wipe")); wipe.Height = 28; right.Children.Add(BHead("History", m.L("history").Count > 0 ? wipe : null)); string say = m.S("note"); var nt = BSay((say.Substring(0, 1).ToUpperInvariant() + say.Substring(1)).Replace(" \u2014 ", ", "), 12); nt.HorizontalAlignment = HorizontalAlignment.Left; nt.Margin = new Thickness(0, 0, 0, 8); right.Children.Add(nt);
        foreach (Bag h in m.L("history"))
        {
            double r = h.N("rate"); var d = new DockPanel { Height = 28, ToolTip = h.S("tip"), Background = Brushes.Transparent }; var t = BSay(h.S("say"), 12, "--text-1"); t.Width = 88; DockPanel.SetDock(t, Dock.Left); d.Children.Add(t); var n = BSay(h.S("n"), 12); n.Width = 48; n.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(n, Dock.Right); d.Children.Add(n);
            var bar = new Grid { Height = 6, VerticalAlignment = VerticalAlignment.Center }; bar.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(r, GridUnitType.Star) }); bar.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(Math.Max(0, 1 - r), GridUnitType.Star) }); var under = new Border { Background = Look.Brush("--surface-2"), CornerRadius = new CornerRadius(3) }; SetColumnSpan(under, 2); bar.Children.Add(under); if (r > 0) bar.Children.Add(new Border { Background = Look.Brush(Tone(r)), CornerRadius = new CornerRadius(3) }); d.Children.Add(bar); right.Children.Add(d);
        }
        return g;
    }
    static string Tone(double r) { return r >= 1 ? "--success" : r >= .5 ? "--warn" : "--danger"; }

    /* how often, asked in a box */
    void AskOften(Bag a)
    {
        Action close; var card = Sheet("HOW OFTEN", out close, BOver); bool every = a.B("every"); string unit = a.S("unit"); var n = Small(a.S("n"), every ? "How many" : "Times"); card.Children.Add(Named(every ? "Every" : "Times", Quieted(n))); var hold = BHold(); var opts = a.O("opts"); Action<string> pick = null;
        pick = v => { unit = v; var p = new StackPanel(); var l = a.W("keys").Select(k => new[] { k, opts.S(k) }).ToList(); for (int i = 0; i < l.Count; i += 4) p.Children.Add(Seg(l.Skip(i).Take(4), v, x => pick(x))); hold.Content = p; }; pick(unit); card.Children.Add(hold); if (every) card.Children.Add(Note("The next one is counted from the last day it was done."));
        Action save = () => { string s = n.Text + "|" + unit; close(); BDo("_banswer", s); }; card.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.FocusedElement is TextBox) { e.Handled = true; save(); } }; card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); n.Focus(); n.SelectAll();
    }
}
