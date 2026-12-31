/* ══════════════ BLOCK's Plan, native ══════════════
   One date planned on one page: its hours with the routines, events and timed
   quests on them, the main quests and what is not planned yet in the middle,
   that day's quests and the log of the day before on the right. All of it is
   asked of shared/block.js (planSay, planCal, planPop), as block/index.html
   does; this file draws it and hands over what was dragged, by how many
   minutes. The rest of the board is Block.cs.

   Google's events are shown as they were last read: only the page can sign in
   to Google, so its button opens Plan there.                               */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;

/* A list that never scrolls: what has no room is left out and counted, "+3
   more". Chips flow across; everything else stands in rows. When `Shares`,
   each heading's own rows give way in turn, the longest list first. */
class ShortList : Panel
{
    public static readonly object HEAD = "head", ROW = "row", FULL = "full"; const double MORE = 18;
    public double Gap = 2, HeadGap = 2; public bool Flows, Shares;
    readonly List<KeyValuePair<Point, int>> more = new List<KeyValuePair<Point, int>>(); HashSet<int> gone = new HashSet<int>();
    public ShortList() { ClipToBounds = true; }
    double Lay(double w, HashSet<int> off, Action<int, Rect> put, List<KeyValuePair<Point, int>> says)
    {
        double x = 0, y = 0, high = 0; int lost = 0; Action turn = () => { if (high > 0) { y += high + Gap; x = high = 0; } };
        Action count = () => { if (lost == 0) return; turn(); if (says != null) says.Add(new KeyValuePair<Point, int>(new Point(Shares ? 24 : 8, y), lost)); y += MORE; lost = 0; };
        for (int i = 0; i < InternalChildren.Count; i++)
        {
            UIElement c = InternalChildren[i]; object tag = ((FrameworkElement)c).Tag; Size s = c.DesiredSize; if (off.Contains(i)) { lost++; continue; }
            if (Flows && tag == ROW) { if (x > 0 && x + s.Width > w) turn(); if (put != null) put(i, new Rect(x, y, Math.Min(w, s.Width), s.Height)); x += s.Width + Gap; high = Math.Max(high, s.Height); continue; }
            if (tag == HEAD) { if (Shares) count(); turn(); if (y > 0) y += HeadGap - Gap; } else turn();
            if (put != null) put(i, new Rect(0, y, w, s.Height)); high = s.Height; turn();
        }
        count(); turn(); return Math.Max(0, lost == 0 && y > 0 ? y : y);
    }
    HashSet<int> Off(double w, double h)
    {
        var off = new HashSet<int>(); int n = InternalChildren.Count; Func<int, object> tag = i => ((FrameworkElement)InternalChildren[i]).Tag;
        while (Lay(w, off, null, null) > h + 1)
        {
            int go = -1;
            if (Shares)
            {
                int best = 0, at = -1, rows = 0; for (int i = 0; i <= n; i++) if (i == n || tag(i) == HEAD) { if (rows > best) { best = rows; go = at; } rows = 0; at = -1; } else if (tag(i) == ROW && !off.Contains(i)) { rows++; at = i; }
            }
            else for (int i = n - 1; i >= 0 && go < 0; i--) if (!off.Contains(i) && tag(i) == ROW) go = i;
            if (go < 0) break; off.Add(go);
        }
        return off;
    }
    protected override Size MeasureOverride(Size room)
    {
        double w = double.IsInfinity(room.Width) ? 400 : room.Width; foreach (UIElement c in InternalChildren) c.Measure(new Size(w, double.PositiveInfinity));
        return new Size(w, Math.Min(room.Height, Lay(w, new HashSet<int>(), null, null)));
    }
    protected override Size ArrangeOverride(Size s)
    {
        more.Clear(); gone = Off(s.Width, s.Height);
        /* a heading with nothing left under it says nothing */
        if (!Shares) { bool any = false; for (int i = InternalChildren.Count - 1; i >= 0; i--) { object t = ((FrameworkElement)InternalChildren[i]).Tag; if (t == HEAD) { if (!any && gone.Count > 0) gone.Add(-1 - i); any = false; } else if (!gone.Contains(i)) any = true; } }
        var hide = new HashSet<int>(gone.Where(i => i < 0).Select(i => -1 - i)); gone.RemoveWhere(i => i < 0);
        foreach (int i in gone.Concat(hide)) InternalChildren[i].Arrange(new Rect(0, -9000, s.Width, InternalChildren[i].DesiredSize.Height));
        Lay(s.Width, gone, (i, r) => { if (!hide.Contains(i)) InternalChildren[i].Arrange(r); }, more); InvalidateVisual(); return s;
    }
    protected override void OnRender(DrawingContext d)
    {
        foreach (var m in more) d.DrawText(new FormattedText("+" + m.Value + " more", CultureInfo.InvariantCulture, FlowDirection.LeftToRight, new Typeface(Look.Body, FontStyles.Normal, FontWeights.Normal, FontStretches.Normal), 12, Look.Brush("--text-2")), m.Key);
    }
}

partial class Board
{
    /* ── the frame: three columns, two of them in two halves, a line to drag between each ── */
    Grid bPlan, bMidCol, bEndCol, bHours; ContentControl bCalTop, bAims, bNotYet, bToDo, bLog; ScrollViewer bCalAt; Canvas bCal, bOver; double[] bSplit = { 1.15, 1, .85 }; double bMidH, bEndH; Bag bP; int bPn; double bZoom = 1, bWant, bWantAt, bPpm = 1, bCalW, bCalH;
    const double PPAD = 10, PLEFT = 56; readonly Dictionary<string, Rect> bPieces = new Dictionary<string, Rect>(); Grid bMark; TextBlock bMarkSays;
    void PlanFrame()
    {
        bPlan = new Grid { Visibility = Visibility.Collapsed, Background = Brushes.Transparent }; for (int i = 0; i < 5; i++) bPlan.ColumnDefinitions.Add(new ColumnDefinition());
        bPlan.ColumnDefinitions[1].Width = bPlan.ColumnDefinitions[3].Width = new GridLength(12);
        var left = new DockPanel(); bCalTop = BHold(); var top = new Border { Child = bCalTop, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1), Padding = new Thickness(16, 8, 8, 8) }; DockPanel.SetDock(top, Dock.Top); left.Children.Add(top); bPlan.Children.Add(left);
        bHours = new Grid { ClipToBounds = true }; left.Children.Add(bHours); bCal = new Canvas { Background = Brushes.Transparent, VerticalAlignment = VerticalAlignment.Top }; bOver = new Canvas();
        bCalAt = new ScrollViewer { Content = bCal, Focusable = false, VerticalScrollBarVisibility = ScrollBarVisibility.Hidden, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled }; bHours.Children.Add(bCalAt); bHours.Children.Add(bOver);
        bHours.SizeChanged += (o, e) => HoursDraw(); bCalAt.ScrollChanged += (o, e) => { if (e.VerticalChange != 0) PopDraw(); };
        bHours.PreviewMouseWheel += (o, e) => { if (Keyboard.Modifiers != ModifierKeys.Control) return; e.Handled = true; if (dragEnds != null) return;
            /* a quick turn of the wheel is one redraw, not one a notch */
            bool first = bWant == 0; bWant = Math.Max(1, Math.Min(8, (first ? bZoom : bWant) * Math.Exp(Math.Max(-960, Math.Min(960, e.Delta)) / 400.0))); bWantAt = e.GetPosition(bHours).Y;
            if (first) Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(() => { double z = bWant; bWant = 0; Zoomed(z, bWantAt); }));
        };
        Blank();
        Func<int, Grid> col = i => { var g = new Grid(); g.RowDefinitions.Add(new RowDefinition()); g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(12) }); g.RowDefinitions.Add(new RowDefinition()); SetColumn(g, i); bPlan.Children.Add(g); g.SizeChanged += (o, e) => { if (e.HeightChanged) Halves(); }; return g; };
        bMidCol = col(2); bEndCol = col(4); bAims = BHold(); bNotYet = BHold(); bToDo = BHold(); bLog = BHold(); int n = 0;
        foreach (ContentControl c in new[] { bAims, bNotYet, bToDo, bLog }) { var b = new Border { Child = c, Padding = new Thickness(12), ClipToBounds = true }; SetRow(b, n % 2 * 2); (n < 2 ? bMidCol : bEndCol).Children.Add(b); n++; }
        Split(bPlan, 1, true); Split(bPlan, 3, true); Split(bMidCol, 1, false); Split(bEndCol, 1, false);
    }
    void Split(Grid g, int at, bool across)
    {
        var line = new Rectangle { Fill = Look.Brush("--border"), IsHitTestVisible = false }; if (across) { line.Width = 1; line.HorizontalAlignment = HorizontalAlignment.Center; } else { line.Height = 1; line.VerticalAlignment = VerticalAlignment.Center; }
        var h = new Grid { Background = Brushes.Transparent, Cursor = across ? Cursors.SizeWE : Cursors.SizeNS, ToolTip = "Drag to resize. Double-click to put it back." }; h.Children.Add(line); if (across) SetColumn(h, at); else SetRow(h, at); g.Children.Add(h);
        Action<bool> lit = on => { line.Fill = Look.Brush(on ? "--accent" : "--border"); if (across) line.Width = on ? 2 : 1; else line.Height = on ? 2 : 1; }; h.MouseEnter += (o, e) => lit(true); h.MouseLeave += (o, e) => { if (dragEnds == null) lit(false); };
        int i = at == 1 ? 0 : 1; bool mid = g == bMidCol; double[] w = null; double from = 0;
        Pull(h, () => { w = new[] { 0, 2, 4 }.Select(k => bPlan.ColumnDefinitions[k].ActualWidth).ToArray(); from = g.RowDefinitions.Count > 0 ? g.RowDefinitions[0].ActualHeight : 0; }, (dx, dy) =>
        {
            if (across) { double a = w[i] + dx, b = w[i + 1] - dx; if (a < 240 || b < 240) return; var c = (double[])w.Clone(); c[i] = a; c[i + 1] = b; double all = c.Sum(); bSplit = c.Select(v => Math.Round(v / all * 300) / 100).ToArray(); }
            else { double v = Math.Round(Math.Max(96, Math.Min(g.ActualHeight - 120, from + dy))); if (mid) bMidH = v; else bEndH = v; }
            Halves();
        }, () => { lit(false); Splits(); }, null, () => lit(false));
        h.MouseLeftButtonDown += (o, e) => { if (e.ClickCount != 2) return; e.Handled = true; if (across) bSplit = new[] { 1.15, 1, .85 }; else if (mid) bMidH = 0; else bEndH = 0; Halves(); Splits(); };
    }
    void Splits() { BAct("split", new Dictionary<string, object> { { "c", bSplit }, { "m", bMidH }, { "r", bEndH } }); }
    /* the main quests take what they need, up to 62% of the column, unless he set it */
    void Halves()
    {
        for (int i = 0; i < 3; i++) bPlan.ColumnDefinitions[i * 2].Width = new GridLength(bSplit[i], GridUnitType.Star);
        double m = bMidCol.ActualHeight, r = bEndCol.ActualHeight; if (m <= 0 || bP == null) return;
        double w = bMidCol.ActualWidth > 0 ? bMidCol.ActualWidth : 400, a = bMidH; if (a <= 0) { var f = (Border)bAims.Parent; f.Measure(new Size(w, double.PositiveInfinity)); a = Math.Min(f.DesiredSize.Height, m * .62); }
        bMidCol.RowDefinitions[0].Height = new GridLength(Math.Max(60, Math.Min(a, m - 60))); bEndCol.RowDefinitions[0].Height = new GridLength(Math.Max(60, Math.Min(bEndH > 0 ? bEndH : r * .52, r - 60)));
    }

    /* Something pulled up, down or across, itself still in its place: `move`
       hears how far, and it always ends once. A press that goes nowhere is `tap`. */
    void Pull(FrameworkElement g, Action start, Action<double, double> move, Action drop, Action tap, Action back)
    {
        Point from = new Point(); bool down = false, going = false, clean = false; Action<bool> end = keep =>
        {
            if (!down) return; bool moved = going; down = going = false; if (moved) dragEnds = null; g.ReleaseMouseCapture();
            if (moved && keep) { drop(); bHeld = false; } else if (moved) { if (back != null) back(); PlanRedo(); BOver(); } else if (keep && clean && tap != null) tap();
        };
        g.MouseLeftButtonDown += (o, e) => { if (e.Handled || e.ClickCount > 1) return; e.Handled = true; clean = !BShut; Focus(); from = e.GetPosition(block); going = false; down = g.CaptureMouse(); };
        g.MouseMove += (o, e) =>
        {
            if (!down) return; e.Handled = true; Point p = e.GetPosition(block); if (!going) { if (Math.Abs(p.X - from.X) + Math.Abs(p.Y - from.Y) < 4) return; going = true; dragEnds = end; if (start != null) start(); }
            move(p.X - from.X, p.Y - from.Y);
        };
        g.MouseLeftButtonUp += (o, e) => { if (down) { e.Handled = true; end(true); } }; g.LostMouseCapture += (o, e) => { if (e.OriginalSource == g) end(false); };
    }
    /* what was pulled goes back to where the day has it */
    void PlanRedo() { if (bOn && bView == "plan" && bP != null) HoursDraw(); }
    void PAct(string what, params object[] a) { BAct(new object[] { "pl", bPn, what }.Concat(a).ToArray()); }

    /* ── the words round the day ── */
    static TextBlock PSay(string s, string token = "--text-1", bool bold = false) { return Paint.Say(s, 12, Look.Brush(token), null, bold ? FontWeights.SemiBold : FontWeights.Normal); }
    static TextBlock PWrap(string s, string token = "--text-1", bool bold = false) { var t = PSay(s, token, bold); t.TextWrapping = TextWrapping.Wrap; return t; }
    static Color PHue(string c) { return c == "" ? Look.Colour("--text-muted") : c[0] == '-' ? Look.Colour(c) : Hue(c); }
    static Brush PMix(Color c, double t, string on = "--surface-1") { return new SolidColorBrush(Paint.Mix(Look.Colour(on), c, t)); }
    Button PBox(string role, string says, Action go, bool tip = false) { var b = BBox(Look.Icon(role, 14, Look.Brush("--text-2")), says, go, 32); b.Height = 32; if (!tip) b.ToolTip = null; return b; }
    static FrameworkElement PHead(string s, string more, params FrameworkElement[] end)
    {
        var p = new DockPanel { MinHeight = 32, Margin = new Thickness(0, 0, 0, 8) }; foreach (FrameworkElement e in end) { DockPanel.SetDock(e, Dock.Right); p.Children.Add(e); }
        var h = Paint.Label(s, 12, .14, Look.Brush("--text-2"), true); DockPanel.SetDock(h, Dock.Left); p.Children.Add(h); var m = Paint.Trim(BSay(more, 12)); m.Margin = new Thickness(10, 0, 8, 0); p.Children.Add(m); return p;
    }
    static FrameworkElement Under(FrameworkElement top, params FrameworkElement[] rest) { var d = new DockPanel(); DockPanel.SetDock(top, Dock.Top); d.Children.Add(top); foreach (FrameworkElement r in rest) { if (r != rest[rest.Length - 1]) DockPanel.SetDock(r, Dock.Top); d.Children.Add(r); } return d; }
    static FrameworkElement Tag(FrameworkElement e, object t) { e.Tag = t; return e; }
    static FrameworkElement KHead(string s) { var t = Paint.Label(s.ToUpperInvariant(), 12, .1, Look.Brush("--text-2")); t.HorizontalAlignment = HorizontalAlignment.Left; t.Margin = new Thickness(0, 4, 0, 4); return Tag(t, ShortList.HEAD); }
    static FrameworkElement KSay(string s, double left = 0) { var t = PWrap(s, "--text-2"); t.Margin = new Thickness(left, 2, 0, 4); return Tag(t, ShortList.FULL); }

    void PlanDraw()
    {
        bP = bNow.O("plan"); bPn = (int)bNow.N("n"); Bag sp = bP.O("split"); var c = sp.W("c"); if (dragEnds == null) { if (c.Count == 3) bSplit = c.Select(v => double.Parse(v, CultureInfo.InvariantCulture)).ToArray(); bMidH = sp.N("m"); bEndH = sp.N("r"); }
        Pane("top", bCalTop, CalTop, "day", "rel", "name", "date", "google", "allDay"); Pane("aims", bAims, AimsDraw, "aims", "noRows"); bAimSum.Text = bP.S("sum"); Pane("notyet", bNotYet, NotYet, "untimed", "loose", "noTime"); Pane("todo", bToDo, ToDo, "rest", "three", "day"); Pane("log", bLog, LogDraw, "log"); Halves(); HoursDraw();
    }
    /* a pane whose words did not change is left as it stands; its presses ask for the newest drawing's number */
    void Pane(string k, ContentControl at, Func<FrameworkElement> draw, params string[] of) { string s = string.Join("\n", of.Select(x => bP.Json(x))), was; if (bPart.TryGetValue("plan " + k, out was) && was == s) return; bPart["plan " + k] = s; at.Content = draw(); }
    FrameworkElement CalTop()
    {
        var p = new DockPanel(); Action<FrameworkElement, Dock, double> put = (e, d, gap) => { e.Margin = d == Dock.Left ? new Thickness(0, 0, gap, 0) : new Thickness(gap, 0, 0, 0); e.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(e, d); p.Children.Add(e); };
        put(PBox("back", "Day before", () => PAct("go", 0, -1)), Dock.Left, 8);
        var nm = new StackPanel { Orientation = Orientation.Horizontal }; nm.Children.Add(Paint.Say(bP.S("day"), 18, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold)); if (bP.S("rel") != "") { var r = BSay(bP.S("rel"), 12, "--accent"); r.Margin = new Thickness(8, 0, 0, 0); nm.Children.Add(r); }
        var pick = Press(nm, "Pick a day", null); pick.Height = 32; pick.Padding = new Thickness(6, 0, 6, 0); string on = bP.S("date"); pick.Click += (o, e) => MonthPop(pick, on, "", d => PAct("on", 0, d)); put(pick, Dock.Left, 0);
        var day = Paint.Trim(BSay(bP.S("name"), 12)); put(day, Dock.Left, 8); put(PBox("next", "Day after", () => PAct("go", 0, 1)), Dock.Left, 6);
        FrameworkElement add = PBox("add", bP.S("addTip"), null, true); AutomationProperties.SetName(add, "Add an event"); ((Button)add).Click += (o, e) => EvBox(add, null, -1, 0); put(add, Dock.Left, 8);
        bool g = bP.B("google"); var gb = BBox(BSay(g ? "Google, as last read" : "Google Calendar", 12), "Google Calendar is read on the page. This opens Plan there.", () => Open("[\"block\",\"plan\"]")); gb.Height = 32; put(gb, Dock.Right, 8);
        var all = new WrapPanel { HorizontalAlignment = HorizontalAlignment.Right }; foreach (Bag x in bP.L("allDay"))
        {
            Bag me = x; var t = Paint.Trim(PSay(x.S("s"))); t.MaxWidth = 200; Button b = Press(t, "Change the event: " + x.S("s"), null); b.ToolTip = null; b.Height = 28; b.Padding = new Thickness(8, 0, 8, 0); b.Margin = new Thickness(4, 2, 0, 2); b.Background = PMix(Look.Colour("--info"), .18); b.BorderBrush = Look.Brush("--info"); b.BorderThickness = new Thickness(3, 0, 0, 0);
            b.Click += (o, e) => EvBox(b, me, -1, 0); b.MouseRightButtonUp += (o, e) => { e.Handled = true; EvMenu(b, me); }; all.Children.Add(b);
        }
        if (all.Children.Count == 0) { var none = PSay("No all-day events", "--text-2"); none.VerticalAlignment = VerticalAlignment.Center; none.Margin = new Thickness(0, 7, 0, 7); all.Children.Add(none); } p.Children.Add(all); return p;
    }
    /* one quest: a tick, its words, its time (which opens Move and Cancel); dragged onto the day it gets that time */
    FrameworkElement PRow(Bag x, double left = 0)
    {
        int q = (int)x.N("q"); string s = x.S("s"); bool done = x.B("done"); Color hue = PHue(x.S("col")); var d = new DockPanel { MinHeight = 28 };
        var ck = Press(BCheck(done, Look.Colour(done ? "--success" : "--text-2")), (done ? "Untick " : "Tick ") + s, () => PAct("tick", q)); ck.ToolTip = null; ck.Width = 32; ck.MinHeight = 28; DockPanel.SetDock(ck, Dock.Left); d.Children.Add(ck);
        var tb = Press(BSay(x.S("time") == "" ? "no time" : x.S("time"), 12, x.S("time") == "" ? "--warn" : "--text-2"), "Time and move: " + s, null); tb.ToolTip = null; tb.Padding = new Thickness(8, 0, 8, 0); tb.Click += (o, e) => BMenu(tb, "plq", bPn, q); DockPanel.SetDock(tb, Dock.Right); d.Children.Add(tb);
        var t = PWrap(s, done ? "--text-2" : "--text-1"); t.Margin = new Thickness(0, 5, 4, 6); if (done) t.TextDecorations = TextDecorations.Strikethrough; d.Children.Add(t);
        return Tag(PCard(d, hue, x, q, done, left), ShortList.ROW);
    }
    Border PCard(FrameworkElement d, Color hue, Bag x, int q, bool done, double left)
    {
        var b = new Border { Child = d, Background = PMix(hue, .08), BorderBrush = new SolidColorBrush(hue), BorderThickness = new Thickness(3, 0, 0, 0), CornerRadius = new CornerRadius(4), Margin = new Thickness(left, 0, 0, 0) };
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "plq", bPn, q); }; if (!done) { b.Cursor = Cursors.Hand; Onto(b, m => PAct("time", q, m)); } return b;
    }
    FrameworkElement AimsDraw()
    {
        var f = new ShortList { Shares = true, HeadGap = 8 }; var aims = bP.L("aims"); if (aims.Count == 0) f.Children.Add(KSay(bP.S("noAims")));
        foreach (Bag a in aims)
        {
            bool ok = a.B("ok"); Color hue = PHue(a.S("col")); var d = new DockPanel(); var mk = Look.Icon(ok ? "done" : "close", 12, Look.Brush(ok ? "--success" : "--danger")); mk.Margin = new Thickness(0, 0, 8, 0); DockPanel.SetDock(mk, Dock.Left); d.Children.Add(mk); var t = Paint.Wrap(Paint.Say(a.S("s"), 14, Look.Brush("--text-1"), null, FontWeights.SemiBold), 18); d.Children.Add(t);
            f.Children.Add(Tag(new Border { Child = d, Padding = new Thickness(8, 5, 8, 6), Background = PMix(hue, .12), BorderBrush = new SolidColorBrush(hue), BorderThickness = new Thickness(3, 0, 0, 0), CornerRadius = new CornerRadius(4), ToolTip = Tip(a.S("why")) }, ShortList.HEAD));
            var rows = a.L("rows"); foreach (Bag x in rows) f.Children.Add(PRow(x, 16)); if (rows.Count == 0) f.Children.Add(KSay(bP.S("noRows"), 24));
        }
        var head = (DockPanel)PHead("MAIN QUESTS", ""); bAimSum = (TextBlock)head.Children[1]; return Under(head, f);
    }
    TextBlock bAimSum;
    static object Tip(string s) { var t = Paint.Wrap(Paint.Say(s, 12, Look.Brush("--text-1")), 16); t.MaxWidth = 320; return t; }
    FrameworkElement NotYet()
    {
        var f = new ShortList { Flows = true, Gap = 4, HeadGap = 8 }; List<Bag> un = bP.L("untimed"), lo = bP.L("loose"), nt = bP.L("noTime");
        Func<Bag, bool, Action<int>, Border> chip = (x, lane, drop) =>
        {
            Color hue = PHue(x.S("col")); var d = new DockPanel(); if (x.S("how") != "") { var h = BSay(x.S("how"), 12); h.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(h, Dock.Right); d.Children.Add(h); } FrameworkElement t = PWrap(lane ? x.S("s").ToUpperInvariant() : x.S("s"), "--text-1", lane); if (lane) ((TextBlock)t).FontFamily = Look.Display; d.Children.Add(t);
            var b = new Border { Child = d, MinHeight = 28, Padding = new Thickness(8, 5, 8, 6), Background = PMix(hue, .12), BorderBrush = PMix(hue, .4, "--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4), Cursor = Cursors.Hand }; if (x.S("tip") != "") b.ToolTip = Tip(x.S("tip"));
            Onto(b, drop); f.Children.Add(Tag(b, ShortList.ROW)); return b;
        };
        if (un.Count + lo.Count > 0) f.Children.Add(KHead("From BLOCK")); for (int i = 0; i < un.Count; i++) { int me = i; chip(un[i], true, m => PAct("untimed", me, m)); } for (int i = 0; i < lo.Count; i++) { int me = i; chip(lo[i], false, m => PAct("loose", me, m)); }
        if (nt.Count > 0) f.Children.Add(KHead("From QUESTS, no time")); foreach (Bag x in nt) { int q = (int)x.N("q"); chip(x, false, m => PAct("time", q, m)).MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "plq", bPn, q); }; }
        if (f.Children.Count == 0) f.Children.Add(KSay(bP.S("allOn"))); return Under(PHead("NOT PLANNED YET", "drag onto the day"), f);
    }
    FrameworkElement ToDo()
    {
        var add = PBox("add", "Add a quest to " + bP.S("day"), () => PAct("add"), true); var f = new ShortList(); var rest = bP.L("rest"); foreach (Bag x in rest) f.Children.Add(PRow(x)); if (rest.Count == 0) f.Children.Add(KSay(bP.S("noRest")));
        var hint = PWrap(bP.S("hint"), "--text-2"); hint.Margin = new Thickness(0, -4, 0, 8); FrameworkElement h = PHead("QUESTS TO DO", bP.S("day"), add); if (!bP.Has("three")) return Under(h, hint, f); return Under(h, hint, Three(bP.O("three")), f);
    }
    /* the three for the day: his picks, then what is offered */
    FrameworkElement Three(Bag r)
    {
        var p = new StackPanel(); p.Children.Add(KHead(r.S("head")));
        foreach (Bag x in r.L("rows"))
        {
            int q = (int)x.N("q"); string s = x.S("s"); bool on = x.B("on"), done = x.B("done"); var d = new DockPanel { MinHeight = 32 }; Action<string, string, bool, string> b = (what, tip, go, k) => { var u = BBox(Paint.Say(what, 12, Look.Brush(go ? "--text-1" : "--text-2")), what + ": " + s, () => PAct(k, q)); u.ToolTip = Tip(tip); u.Height = 28; u.Padding = new Thickness(8, 0, 8, 0); u.Margin = new Thickness(4, 0, 0, 0); if (go) u.BorderBrush = Look.Brush("--accent"); DockPanel.SetDock(u, Dock.Right); d.Children.Add(u); };
            if (on && !done) b("Take off", r.S("offTip"), false, "off"); if (!on) { b("Pick", r.S("pickTip"), true, "pick"); if (x.B("swap")) b("Swap", r.S("swapTip"), false, "swap"); }
            var t = PWrap(s, done ? "--text-2" : "--text-1"); t.Margin = new Thickness(8, 5, 4, 6); if (done) t.TextDecorations = TextDecorations.Strikethrough; d.Children.Add(t); var c = PCard(d, Look.Colour(on ? "--accent" : "--text-muted"), x, q, !on || done, 0); c.Margin = new Thickness(0, 0, 0, 2); p.Children.Add(c);
        }
        return new Border { Child = p, Padding = new Thickness(0, 0, 0, 8), Margin = new Thickness(0, 0, 0, 8), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) };
    }
    FrameworkElement LogDraw()
    {
        Bag l = bP.O("log"); var h = new DockPanel { Margin = new Thickness(0, 0, 0, 8) }; var a = PBox("back", "Log, day before", () => PAct("log", 0, -1)); var z = PBox("next", "Log, day after", () => PAct("log", 0, 1)); DockPanel.SetDock(a, Dock.Left); DockPanel.SetDock(z, Dock.Right); h.Children.Add(a); h.Children.Add(z); var nm = Paint.Label(l.S("day").ToUpperInvariant(), 12, .14, Look.Brush("--text-2"), true); nm.HorizontalAlignment = HorizontalAlignment.Center; h.Children.Add(nm);
        var f = new ShortList(); var rows = l.L("rows"); if (rows.Count == 0) f.Children.Add(KSay(l.S("none")));
        foreach (Bag x in rows)
        {
            var d = new DockPanel(); var m = BSay(x.S("mark"), 12); m.Width = 16; m.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(m, Dock.Left); d.Children.Add(m); if (x.S("time") != "") { var w = BSay(x.S("time"), 12, x.B("wrote") ? "--text-muted" : "--text-2"); w.VerticalAlignment = VerticalAlignment.Top; w.Margin = new Thickness(8, 0, 0, 0); if (x.B("wrote")) w.ToolTip = "When it was written"; DockPanel.SetDock(w, Dock.Right); d.Children.Add(w); } d.Children.Add(PWrap(x.S("text")));
            f.Children.Add(Tag(new Border { Child = d, Padding = new Thickness(8, 2, 8, 3), BorderBrush = x.S("col") == "" ? Brushes.Transparent : new SolidColorBrush(PHue(x.S("col"))), BorderThickness = new Thickness(3, 0, 0, 0) }, ShortList.ROW));
        }
        if (l.S("line") == "") return Under(h, f); return Under(h, new Border { Child = PWrap(l.S("line"), "--text-2"), Padding = new Thickness(8, 5, 8, 6), Margin = new Thickness(0, 0, 0, 8), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4) }, f);
    }

    /* ── the day's hours, midnight to midnight ── */
    double PY(double m) { return PPAD + m * bPpm; }
    string PAt(double m)
    {   /* the times said while something is pulled, written as BLOCK writes them */
        int v = ((int)Math.Round(m) % 1440 + 1440) % 1440, h = v / 60; string mm = (v % 60).ToString("00"); return bP.B("h24") ? h.ToString("00") + ":" + mm : (h % 12 == 0 ? 12 : h % 12) + ":" + mm + (h < 12 ? "am" : "pm");
    }
    static string PLen(double m) { int v = Math.Max(0, (int)Math.Round(m)), h = v / 60, r = v % 60; return h > 0 ? h + "h" + (r > 0 ? " " + r + "m" : "") : r + "m"; }
    string PSpan(double s, double e) { return PAt(s) + (e > s ? " - " + PAt(e) : ""); }
    static T Put<T>(Canvas c, T e, double x, double y, double w, double h) where T : FrameworkElement { Canvas.SetLeft(e, x); Canvas.SetTop(e, y); e.Width = Math.Max(1, w); if (h >= 0) e.Height = Math.Max(1, h); c.Children.Add(e); return e; }
    void HoursDraw()
    {
        if (bP == null || bHours.ActualHeight < 40 || dragEnds != null) return; double wide = bHours.ActualWidth - (bZoom > 1 ? 10 : 0), H = bHours.ActualHeight * bZoom; bCalW = wide; bCalH = H; bPpm = (H - PPAD * 2) / 1440; bCal.Children.Clear(); bPieces.Clear(); bCal.Height = H; bCal.Width = wide; bCalAt.VerticalScrollBarVisibility = bZoom > 1 ? ScrollBarVisibility.Visible : ScrollBarVisibility.Hidden;
        var hrs = bP.W("hrs"); Brush line = Paint.Tint("--border", .7); for (int i = 0; i < hrs.Count; i++) { Put(bCal, new Rectangle { Fill = line, IsHitTestVisible = false }, 48, Math.Round(PY(i * 60)), wide - 48, 1); var t = BSay(hrs[i], 12); t.IsHitTestVisible = false; Put(bCal, t, 6, Math.Round(PY(i * 60)) - 8, 44, -1); }
        double X = PLEFT, W = wide - PLEFT - 4; bool g = bP.B("google"); double ql = X + W * (g ? .81 : .51), qw = W * (g ? .19 : .49), el = X + W * .51, ew = W * (g ? .29 : .49);
        foreach (Bag e in bP.L("evs"))
        {
            double n = e.N("ncol"), x = el + ew * e.N("col") / n, w = ew / n - 4; if (e.B("ev")) { Event(e, x, w); continue; }
            double top = PY(e.N("s")), ht = Cap(top, Math.Max(16, (e.N("e") - e.N("s")) * bPpm - 2)); Put(bCal, new Border { Background = PMix(Look.Colour("--info"), .14, "--bg"), BorderBrush = Look.Brush("--info"), BorderThickness = new Thickness(3, 0, 0, 0), CornerRadius = new CornerRadius(6), IsHitTestVisible = false }, X, top, W * .8, ht);
            var t = PWrap(""); t.Inlines.Add(new Run(e.S("name") + " ") { FontWeight = FontWeights.SemiBold }); t.Inlines.Add(new Run(e.S("time")) { Foreground = Look.Brush("--text-2") }); t.ToolTip = e.S("name") + ", " + e.S("time"); t.MaxHeight = Math.Max(16, ht); Put(bCal, t, x + 4, top, w - 4, -1);
        }
        foreach (Bag q in bP.L("quests")) { double n = q.N("ncol"), x = ql + qw * q.N("col") / n, w = qw / n - 2; if (q.B("ev")) Event(q, x, w); else Timed(q, x, w); }
        int at = 0; foreach (Bag p in bP.L("pieces")) Piece(p, at++, X, W);
        double now = bP.N("now"); if (now >= 0) Put(bCal, new Rectangle { Fill = Look.Brush("--danger"), IsHitTestVisible = false }, 52, PY(now) - 1, wide - 52, 2); if (bDraft != null) Drafted(); PopDraw();
    }
    double Cap(double top, double h) { return Math.Max(1, Math.Min(h, PY(1440) - top)); }
    /* a thin strip over an edge: pulled, it changes a length or a start. `by` is minutes to a step */
    void Edge(double x, double y, double w, double h, string tip, double by, double lo, double hi, Action<double> show, Action<double> done)
    {
        var g = Put(bCal, new Border { Background = Brushes.Transparent, Cursor = Cursors.SizeNS, ToolTip = tip, Tag = "grip" }, x, y, w, h); double dm = 0;
        Pull(g, null, (dx, dy) => { dm = Math.Max(lo, Math.Min(hi, Math.Round(dy / bPpm / by) * by)); show(dm); }, () => { if (dm != 0) done(dm); else PlanRedo(); }, null, null);
    }
    static void Move(FrameworkElement e, double y, double h) { Canvas.SetTop(e, y); if (h >= 0) e.Height = Math.Max(1, h); }
    void Timed(Bag q, double x, double w)
    {
        int i = (int)q.N("q"); bool done = q.B("done"); double s = q.N("s"), len = q.N("len"), top = PY(s), low = Cap(top, Math.Max(18, (q.N("e") - s) * bPpm - 2)); Color hue = PHue(q.S("hue")); var t = PWrap(q.S("name")); if (done) t.TextDecorations = TextDecorations.Strikethrough; t.Inlines.Add(new Run("  " + q.S("src")) { Foreground = Look.Brush("--text-2"), FontFamily = Look.Display });
        var b = new Border { Child = t, Padding = new Thickness(6, 0, 6, 1), Background = PMix(hue, .14), BorderBrush = PMix(hue, q.S("hue") == "" ? .2 : .6, "--border"), BorderThickness = new Thickness(3, 1, 1, 1), CornerRadius = new CornerRadius(5), Opacity = done ? .55 : 1, ToolTip = q.S("tip"), ClipToBounds = true }; t.VerticalAlignment = VerticalAlignment.Top;
        double high = Math.Max(low, Math.Min(Paint.High(b, w), PY(1440) - top)); Put(bCal, b, x, top, w, high); b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "plq", bPn, i); }; if (done) return;
        b.Cursor = Cursors.Hand; Onto(b, m => PAct("time", i, m)); Func<double, double> tall = m => Math.Max(18, m * bPpm - 2);
        Edge(x, top + low - 4, w, 7, "Drag to change how long it takes", 5, 5 - len, 1440, d => { Move(b, top, tall(len + d)); t.Text = q.S("name") + "  " + PLen(len + d); }, d => PAct("size", i, len + d));
        Edge(x, top - 3, w, 6, "Drag to change when it starts; its end stays", 5, -120, len - 5, d => { Move(b, PY(s + d), tall(len - d)); t.Text = q.S("name") + "  " + PAt(s + d); }, d => PAct("top", i, d));
    }
    /* one of his events: pressed, it opens; pulled, it moves; either edge changes its time */
    void Event(Bag q, double x, double w)
    {
        int i = (int)q.N("q"); double s = q.N("s"), len = q.N("len"), top = PY(s), low = Cap(top, Math.Max(18, len * bPpm - 2)); string nm = q.S("name"); var t = PWrap(""); t.VerticalAlignment = VerticalAlignment.Top; Action<string, bool> say = (when, src) => { t.Inlines.Clear(); t.Inlines.Add(new Run(nm) { FontWeight = FontWeights.SemiBold }); if (when != "") t.Inlines.Add(new Run("  " + when) { Foreground = Look.Brush("--text-2"), FontFamily = Look.Display }); if (src) t.Inlines.Add(new Run("  LOG") { Foreground = Look.Brush("--text-2"), FontFamily = Look.Display }); };
        var b = new Border { Child = t, Padding = new Thickness(6, 0, 6, 1), Background = PMix(Look.Colour("--info"), .24), BorderBrush = PMix(Look.Colour("--info"), .6, "--border"), BorderThickness = new Thickness(3, 1, 1, 1), CornerRadius = new CornerRadius(5), Cursor = Cursors.Hand, ToolTip = nm + ", " + q.S("time"), ClipToBounds = true };
        /* a box taller than its hours reads as a longer event: the source goes first, then the times, never the name */
        say(q.S("time"), true); double high = Paint.High(b, w); if (high > low + 2) { say(q.S("time"), false); high = Paint.High(b, w); } if (high > low + 2) { say("", false); high = Paint.High(b, w); } Put(bCal, b, x, top, w, Math.Max(low, high)); Func<double, double> tall = m => Math.Max(18, m * bPpm - 2);
        double dm = 0; b.MouseRightButtonUp += (o, e) => { e.Handled = true; EvMenu(b, q); };
        Pull(b, null, (dx, dy) => { dm = Math.Max(-s, Math.Min(1435 - s, Math.Round(dy / bPpm / 5) * 5)); Canvas.SetTop(b, PY(s + dm)); say(PSpan(s + dm, s + dm + len), false); }, () => { if (dm != 0) PAct("evmove", i, s + dm, len); else PlanRedo(); }, () => EvBox(b, q, -1, 0), null);
        Edge(x, top + low - 4, w, 7, "Drag to change how long it takes", 5, 5 - len, 1440, d => { Move(b, top, tall(len + d)); say(PSpan(s, s + len + d), false); }, d => PAct("evmove", i, s, len + d));
        if (len > 0) Edge(x, top - 3, w, 6, "Drag to change when it starts; its end stays", 5, -Math.Min(120, s), len - 5, d => { Move(b, PY(s + d), tall(len - d)); say(PSpan(s + d, s + len), false); }, d => PAct("evmove", i, s + d, len - d));
    }
    /* a routine, or the piece of one that runs together: its name and times over its blocks, each block as long as it takes */
    void Piece(Bag p, int at, double X, double W)
    {
        double s = p.N("s"), e = p.N("e"); if (s >= 1440) return; double n = p.N("ncol"), x = X + W * .5 * p.N("col") / n, w = W * .5 / n - 4, top = PY(s), ht = Cap(top, Math.Max(20, (e - s) * bPpm)); string id = p.S("id"), nm = p.S("name"); Color hue = PHue(p.S("hue")); bool open = bP.S("open") == id; var inside = new Canvas { ClipToBounds = true };
        var c = new Border { Child = inside, Background = Look.Brush("--surface-1"), BorderBrush = open ? Look.Brush("--accent") : PMix(hue, .55, "--border"), BorderThickness = new Thickness(open ? 2 : 1), CornerRadius = new CornerRadius(6), Cursor = Cursors.Hand }; double iw = w - (open ? 4 : 2); AutomationProperties.SetName(c, nm);
        /* the line on top: its name, when, and how long; where it came from only when that costs no room */
        var name = Paint.Say(nm.ToUpperInvariant(), 12, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); var when = BSay(p.S("time"), 12); when.Margin = new Thickness(8, 0, 0, 0); var long_ = BSay(p.S("len"), 12, "--accent", true); long_.Margin = new Thickness(8, 0, 0, 0); var src = BSay("BLOCK", 12); src.Margin = new Thickness(8, 0, 0, 0); var words = new WrapPanel(); words.Children.Add(name); words.Children.Add(when); double room = iw - 16 - Paint.Wide(long_), need = Paint.Wide(name) + Paint.Wide(when); if (need + Paint.Wide(src) <= room) words.Children.Add(src); if (Paint.Wide(name) > room) { name.TextTrimming = TextTrimming.CharacterEllipsis; name.MaxWidth = Math.Max(20, room); }
        var bd = new DockPanel(); long_.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(long_, Dock.Right); bd.Children.Add(long_); bd.Children.Add(words); var bar = new Border { Child = bd, Padding = new Thickness(8, 1, 8, 2), Background = PMix(hue, p.B("own") ? .34 : .22), BorderBrush = PMix(hue, .45), BorderThickness = new Thickness(0, 0, 0, 1), CornerRadius = new CornerRadius(5, 5, 0, 0), IsHitTestVisible = false }; double bh = Paint.High(bar, iw);
        var blocks = p.L("blocks"); var segs = new List<Border>(); var lens = new List<TextBlock>();
        foreach (Bag b in blocks)
        {
            bool aim = b.S("aim") != ""; Color h = PHue(aim ? b.S("aim") : b.S("hue")); double y = (b.N("s") - s) * bPpm, high = Math.Max(1, (b.N("e") - b.N("s")) * bPpm - 2), pad = Math.Max(0, bh - y); TextBlock says, len; var lab = SegSays(b.S("name"), PLen(b.N("e") - b.N("s")), iw - 6, high - pad, aim, out says, out len);
            var fill = new LinearGradientBrush(Paint.Mix(Look.Colour("--surface-1"), h, aim ? .36 : .26), Paint.Mix(Look.Colour("--surface-1"), h, aim ? .2 : .13), 90); var g = new Grid(); if (aim) g.Children.Add(new Rectangle { Width = 3, HorizontalAlignment = HorizontalAlignment.Left, Fill = new SolidColorBrush(h) }); if (lab != null) { lab.Margin = new Thickness(aim ? 10 : 8, pad, 8, 0); g.Children.Add(lab); }
            var sg = new Border { Child = g, Background = fill, BorderBrush = PMix(h, aim ? .6 : .4), BorderThickness = new Thickness(high < 4 ? 0 : 1), CornerRadius = new CornerRadius(Math.Min(5, high / 3)), ToolTip = b.S("tip"), ClipToBounds = true }; Put(inside, sg, 2, y, iw - 4, high); segs.Add(sg); lens.Add(len);
        }
        Put(inside, bar, 0, 0, iw, -1); Put(bCal, c, x, top, w, ht); bPieces[id + (p.B("first") ? "" : "|" + at)] = new Rect(x, top, w, ht);
        double dm = 0; c.MouseRightButtonUp += (o, ev) => { ev.Handled = true; BMenu(null, "plr", bPn, at); };
        Pull(c, () => { Panel.SetZIndex(c, 5); c.Opacity = .9; }, (dx, dy) => { dm = Math.Round(dy / bPpm / 5) * 5; Canvas.SetTop(c, PY(s + dm)); when.Text = PSpan(s + dm, e + dm); }, () => { if (dm != 0) PAct("lane", at, dm); else PlanRedo(); }, () => PAct("open", id), null);
        for (int k = 0; k < blocks.Count; k++)
        {
            int me = k; Bag b = blocks[k]; Border sg = segs[k]; double bs = b.N("s"), be = b.N("e"), len = be - bs, y0 = (bs - s) * bPpm, h0 = Math.Max(1, len * bPpm - 2), grip = Math.Max(1, Math.Min(5, h0 / 3)); bool prev = b.B("prev"); TextBlock said = lens[k]; if (top + y0 > PY(1440)) continue;
            /* the name is for moving the routine: an edge that falls under it waits for a closer look */
            if (y0 + h0 > bh) Edge(x + 2, top + y0 + h0 - grip + 1, w - 4, grip, "Drag to change how long " + b.S("name") + " takes", 5, 5 - len, 1440, d => { Panel.SetZIndex(sg, 2); sg.Height = Math.Max(1, (len + d) * bPpm - 2); sg.BorderBrush = Look.Brush("--accent"); if (said != null) said.Text = PLen(len + d); }, d => PAct("bsize", at, me, len + d));
            if (y0 > bh) Edge(x + 2, top + y0 - 1, w - 4, grip, prev ? "Drag the line between " + blocks[k - 1].S("name") + " and " + b.S("name") : "Drag to change when " + b.S("name") + " starts; its end stays", Math.Max(1, b.N("step")), b.N("lo"), b.N("hi"), d =>
            { Move(sg, y0 + d * bPpm, (len - d) * bPpm - 2); sg.BorderBrush = Look.Brush("--accent"); if (said != null) said.Text = PLen(len - d); if (prev) { Bag v = blocks[me - 1]; segs[me - 1].Height = Math.Max(1, (v.N("e") - v.N("s") + d) * bPpm - 2); if (lens[me - 1] != null) lens[me - 1].Text = PLen(v.N("e") - v.N("s") + d); } }, d => PAct("btop", at, me, d));
        }
        Edge(x, top + ht - 1, w, 6, "Drag to stretch or shrink all of " + nm + " on " + bP.S("day") + ", every block by the same share", 5, 5 - (e - s), 1440, d => { c.Height = Math.Max(20, (e - s + d) * bPpm); when.Text = PSpan(s, e + d); long_.Text = PLen(e - s + d); }, d => PAct("lsize", at, e - s + d));
    }
    /* a block's name where it fits whole: on one line, on two, smaller, or without its length; else not at all */
    static FrameworkElement SegSays(string nm, string len, double w, double h, bool aim, out TextBlock says, out TextBlock said)
    {
        double room = w - (aim ? 20 : 18); foreach (bool with in new[] { true, false }) foreach (double k in new[] { 12.0, 10.8, 9.6 })
        {
            says = Paint.Say(nm, k, Look.Brush("--text-1")); said = with ? BSay(len, k) : null; double need = Paint.Wide(says), side = with ? Paint.Wide(said) + 8 : 0; bool two = false; if (h < k * 1.17 || room < 20) continue;
            if (need > room - side) { if (k < 12 || !with) continue; says.TextWrapping = TextWrapping.Wrap; two = Paint.High(says, Math.Max(20, room - side)) <= h && nm.Split(' ').All(v => Paint.Wide(Paint.Say(v, k, null)) <= room - side); if (!two) continue; }
            var d = new DockPanel { VerticalAlignment = VerticalAlignment.Top, IsHitTestVisible = false }; if (with) { said.Margin = new Thickness(8, 0, 0, 0); said.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(said, Dock.Right); d.Children.Add(said); } says.VerticalAlignment = VerticalAlignment.Top; if (h < k * 1.33) { says.LineHeight = k; says.LineStackingStrategy = LineStackingStrategy.BlockLineHeight; if (with) { said.LineHeight = k; said.LineStackingStrategy = LineStackingStrategy.BlockLineHeight; } } d.Children.Add(says); return d;
        }
        says = said = null; return null;
    }

    /* ── the blocks of one routine, beside it ── */
    void PopDraw()
    {
        bOver.Children.Clear(); if (bP == null || !bP.Has("pop")) return; Bag v = bP.O("pop"); string id = bP.S("open"); var all = new StackPanel { Margin = new Thickness(4) }; var h = new DockPanel { Margin = new Thickness(8, 0, 0, 4) }; var x = PBox("close", "Close", () => PAct("open", id)); DockPanel.SetDock(x, Dock.Right); h.Children.Add(x); var nm = Paint.Say(v.S("name").ToUpperInvariant(), 12, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); DockPanel.SetDock(nm, Dock.Left); h.Children.Add(nm); var t = Paint.Trim(BSay(v.S("head"), 12)); t.Margin = new Thickness(8, 0, 8, 0); h.Children.Add(t); all.Children.Add(h);
        int i = 0; foreach (Bag r in v.L("rows"))
        {
            int me = i++; bool done = r.B("done"); string says = r.S("name"); Color hue = PHue(r.S("aim") != "" ? r.S("aim") : r.S("hue")); var d = new DockPanel { MinHeight = 30 };
            var ck = Press(BCheck(done, Look.Colour(done ? "--success" : "--text-2")), (done ? "Untick " : "Tick ") + says, () => PAct("poptick", me)); ck.ToolTip = null; ck.Width = 32; ck.MinHeight = 30; if (v.B("fut")) ck.Opacity = .5; DockPanel.SetDock(ck, Dock.Left); d.Children.Add(ck); var a = BSay(r.S("at"), 12, "--accent"); a.MinWidth = 56; DockPanel.SetDock(a, Dock.Left); d.Children.Add(a);
            var l = BSay(r.S("len"), 12, "--text-1", true); l.HorizontalAlignment = HorizontalAlignment.Right; var lb = new Border { Child = l, MinWidth = 40, Margin = new Thickness(8, 0, 8, 0) }; DockPanel.SetDock(lb, Dock.Right); d.Children.Add(lb); if (r.S("flags") != "") { var f = BSay(r.S("flags"), 12); f.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(f, Dock.Right); d.Children.Add(f); } var n = PWrap(says, done ? "--text-2" : "--text-1"); n.Margin = new Thickness(0, 6, 0, 7); if (done) n.TextDecorations = TextDecorations.Strikethrough; d.Children.Add(n);
            var b = new Border { Child = d, Margin = new Thickness(0, 0, 0, 2), Background = PMix(hue, r.S("aim") != "" ? .14 : .08, "--surface-2"), BorderBrush = new SolidColorBrush(hue), BorderThickness = new Thickness(3, 0, 0, 0), CornerRadius = new CornerRadius(4), Cursor = Cursors.Hand, ToolTip = "Drag onto the day to move " + says + " alone, on " + v.S("day") + " only" }; b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "plb", bPn, me); }; Onto(b, m => PAct("pop", me, m)); all.Children.Add(b);
        }
        var nb = Press(Paint.Say("+ blank block", 12, Look.Brush("--text-2")), "A new block in " + v.S("name"), () => PAct("new", 0)); nb.ToolTip = null; nb.Height = 30; var g = new Grid { Margin = new Thickness(0, 2, 0, 0) }; g.Children.Add(Dashed(4)); g.Children.Add(nb); all.Children.Add(g);
        double w = Math.Min(360, bHours.ActualWidth - 8), high; var list = new ScrollViewer { Content = all, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false, MaxHeight = Math.Max(80, bHours.ActualHeight - 10) }; var card = new Border { Child = list, Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }; high = Paint.High(card, w); card.MouseLeftButtonDown += (o, e) => e.Handled = true; card.MouseRightButtonUp += (o, e) => e.Handled = true;
        Rect c; if (!bPieces.TryGetValue(id, out c)) c = new Rect(PLEFT, 0, 200, 0); double left = c.Right + 8, top = c.Top - bCalAt.VerticalOffset; if (left + w > bHours.ActualWidth - 4) left = Math.Max(4, c.Left - w - 8); if (left < 5) left = Math.Max(4, bHours.ActualWidth - w - 4); Put(bOver, card, left, Math.Max(4, Math.Min(top, bHours.ActualHeight - high - 4)), w, -1);
    }

    /* ── dragged onto the day ──
       a gold line says the minute it would land on */
    void Onto(FrameworkElement e, Action<int> drop) { Lift(e, p => { int m = PlanMinute(p); if (m < 0) { Unmark(); return null; } Marked(m); return () => drop(m); }, null); }
    int PlanMinute(Point p) { Point c = block.TranslatePoint(p, bHours); if (c.X < 0 || c.Y < 0 || c.X > bHours.ActualWidth || c.Y > bHours.ActualHeight) return -1; return (int)Math.Max(0, Math.Min(1435, Math.Round((c.Y + bCalAt.VerticalOffset - PPAD) / bPpm / 5) * 5)); }
    void Marked(int m)
    {
        if (bMark == null) { bMark = new Grid { IsHitTestVisible = false, Height = 20 }; bMark.Children.Add(new Rectangle { Height = 2, Fill = Look.Brush("--accent"), VerticalAlignment = VerticalAlignment.Center }); bMarkSays = BSay("", 12, "--accent", true); bMark.Children.Add(new Border { Child = bMarkSays, Padding = new Thickness(4, 0, 4, 1), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4), HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Center }); Panel.SetZIndex(bMark, 9); }
        if (bMark.Parent == null) bCal.Children.Add(bMark); bMarkSays.Text = PAt(m); Canvas.SetLeft(bMark, 52); Canvas.SetTop(bMark, PY(m) - 10); bMark.Width = Math.Max(10, bCalW - 52);
    }
    /* Ctrl and the wheel: closer, the minute under the pointer staying put */
    void Zoomed(double z, double y)
    {
        z = Math.Max(1, Math.Min(8, z)); if (z == bZoom) return; double m = (bCalAt.VerticalOffset + y - PPAD) / bPpm; bZoom = z < 1.02 ? 1 : z; HoursDraw(); bCalAt.UpdateLayout(); bCalAt.ScrollToVerticalOffset(Math.Max(0, PY(m) - y)); bCalAt.UpdateLayout(); PopDraw();
    }

    /* ── an event of his: a press on blank hours makes one an hour long, a drag one as long as the drag ── */
    double[] bDraft; string bDraftSays = ""; Border bDraftBox; Border bEv; Action<bool> bEvShut;
    void Blank()
    {
        double s = 0, e = 0, from = 0; Func<double, double> min = y => Math.Max(0, Math.Min(1440, (y - PPAD) / bPpm)); bCal.PreviewMouseLeftButtonDown += (o, ev) => from = ev.GetPosition(bCal).Y;
        Pull(bCal, null, (dx, dy) =>
        {
            double step = bPpm < 1.5 ? 15 : 5, a = Math.Round(min(from) / step) * step, z = Math.Round(min(from + dy) / step) * step; s = Math.Min(a, z); e = Math.Max(a, z); if (e - s < step) { if (s + step <= 1440) e = s + step; else s = e - step; }
            bDraft = new[] { s, e - s }; bDraftSays = ""; Drafted();
        }, () => EvBox(null, null, s, e - s), () => { double h = bPpm < 1.5 ? 30 : 15; EvBox(null, null, Math.Min(1380, Math.Floor(min(from) / h) * h), 60); }, () => bDraft = null);
    }
    void Drafted()
    {
        if (bDraftBox != null) bCal.Children.Remove(bDraftBox); bDraftBox = null; if (bDraft == null || bDraft[0] < 0) return; double W = bCalW - PLEFT - 4; bool g = bP.B("google"); double s = bDraft[0], len = bDraft[1];
        var t = PWrap(""); t.VerticalAlignment = VerticalAlignment.Top; if (bDraftSays != "") t.Inlines.Add(new Run(bDraftSays + "  ") { FontWeight = FontWeights.SemiBold }); t.Inlines.Add(new Run(PSpan(s, s + len)) { FontFamily = Look.Display }); t.Margin = new Thickness(8, 1, 4, 0);
        var i = new Grid(); i.Children.Add(Dashed(5, "--info")); i.Children.Add(t); bDraftBox = Put(bCal, new Border { Child = i, Background = PMix(Look.Colour("--info"), .24), CornerRadius = new CornerRadius(5), IsHitTestVisible = false }, PLEFT + W * .51, PY(s), W * (g ? .29 : .49) - 2, Math.Max(18, len * bPpm - 2)); Panel.SetZIndex(bDraftBox, 4);
    }
    void EvMenu(FrameworkElement at, Bag x) { if (BShut) return; Focus(); BDrop(null, Item("Edit", () => EvBox(at, x, -1, 0)), Item("Delete", () => PAct("evdrop", (int)x.N("q")))); }
    /* its name and its times, beside the hours it is for. Enter saves; a press anywhere else saves what was typed and drops an empty one */
    void EvBox(FrameworkElement near, Bag x, double at, double len)
    {
        if (bEvShut != null) bEvShut(false); int q = x == null ? -1 : (int)x.N("q"), n = bPn; string d = bP.S("date"), was = ""; if (x != null) { at = x.Has("len") ? x.N("s") : -1; len = x.N("len"); } if (at >= 0) was = PAt(at); string nm0 = x == null ? "" : x.S(x.Has("name") ? "name" : "s"); if (x == null) { bDraft = at < 0 ? null : new[] { at, len }; bDraftSays = ""; Drafted(); if (at >= 0) near = bDraftBox; }
        var all = new StackPanel { Width = 280, Margin = new Thickness(12) }; var h = new DockPanel { Margin = new Thickness(0, 0, 0, 8) }; h.Children.Add(Tagless(x == null ? "NEW EVENT" : "EVENT")); var day = BSay(bP.S("day"), 12); day.Margin = new Thickness(8, 0, 0, 0); var x0 = PBox("close", "Close", () => bEvShut(false)); DockPanel.SetDock(x0, Dock.Right); h.Children.Add(x0); h.Children.Add(day); all.Children.Add(h);
        TextBox name = OneLine(nm0, "Event name"), a = OneLine(was, "Start"), z = OneLine(at >= 0 && len > 0 ? PAt(at + len) : "", "End"); var says = Paint.Say("Event name", 16, Look.Brush("--text-muted")); says.IsHitTestVisible = false; says.Margin = new Thickness(12, 0, 0, 0); says.Visibility = nm0 == "" ? Visibility.Visible : Visibility.Collapsed; var ng = new Grid(); ng.Children.Add(Quieted(name)); ng.Children.Add(says); all.Children.Add(ng);
        var w = new Grid { Margin = new Thickness(0, 8, 0, 0) }; w.ColumnDefinitions.Add(new ColumnDefinition()); w.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(32) }); w.ColumnDefinitions.Add(new ColumnDefinition()); int c = 0; foreach (FrameworkElement e in new FrameworkElement[] { Quieted(a), BSay("to", 12), Quieted(z) }) { if (c == 1) e.HorizontalAlignment = HorizontalAlignment.Center; SetColumn(e, c++); w.Children.Add(e); } all.Children.Add(w);
        string first = name.Text + "|" + a.Text + "|" + z.Text, start = a.Text; Action save = () => { if (name.Text.Trim() == "") { Undo(new List<string> { "No name" }, false); name.Focus(); return; } BDo("_bevsave", n, q, d, name.Text, a.Text, z.Text, was); }; var go = Goes("SAVE", save); go.ToolTip = null; var press = x == null ? Presses(go) : Presses(Boxed("DELETE", "Delete", () => { bEvShut(false); PAct("evdrop", q); }), go); all.Children.Add(press);
        var hold = new Canvas(); SetRowSpan(hold, 2); Panel.SetZIndex(hold, 8); block.Children.Add(hold); var card = new Border { Child = all, Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }; hold.Children.Add(card); bEv = card; bool shut = false, asked = false;
        name.TextChanged += (o, e) => { says.Visibility = name.Text == "" ? Visibility.Visible : Visibility.Collapsed; if (x == null) { bDraftSays = name.Text.Trim(); Drafted(); } };
        /* a time typed is read as he types times; moving the start carries the end with it */
        Action read = () => { string A = a.Text, Z = z.Text, W = start; start = A; brain.Do(() => { Bag r = Bag.Read(brain.BlockAsk("_bev", A, Z, W)); Dispatcher.BeginInvoke(new Action(() => { if (shut || r.B("bad")) return; if (!a.IsKeyboardFocused) a.Text = r.S("a"); if (!z.IsKeyboardFocused || A != W) z.Text = r.S("z"); start = r.S("a"); if (x == null) { bDraft = new[] { r.N("at"), r.N("len") }; Drafted(); } })); }); }; a.LostKeyboardFocus += (o, e) => { if (a.Text != start) read(); }; z.LostKeyboardFocus += (o, e) => read(); foreach (TextBox t in new[] { a, z }) { TextBox me = t; t.GotKeyboardFocus += (o, e) => Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(me.SelectAll)); }
        card.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; bEvShut(false); } else if (e.Key == Key.Enter && e.OriginalSource is TextBox) { e.Handled = true; save(); } };
        MouseButtonEventHandler away = null; away = (o, e) =>
        {
            for (var v = e.OriginalSource as DependencyObject; v != null; v = v is Visual ? VisualTreeHelper.GetParent(v) : LogicalTreeHelper.GetParent(v)) { if (v == card) return; if (v == bHours) e.Handled = true; } if (asked) return; asked = true;
            /* after the press has landed: a redraw now would take the button from under it */
            MouseButtonEventHandler up = null; up = (o1, e1) => { block.PreviewMouseUp -= up; Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(() => { asked = false; if (shut) return; if (name.Text.Trim() != "" && name.Text + "|" + a.Text + "|" + z.Text != first) save(); else bEvShut(false); })); }; block.PreviewMouseUp += up;
        }; block.PreviewMouseDown += away;
        bEvShut = redraw => { if (shut) return; shut = true; block.PreviewMouseDown -= away; block.Children.Remove(hold); bEv = null; bEvShut = null; bDraft = null; Drafted(); Focus(); BOver(); };
        Point p = near != null && near.IsVisible ? near.TranslatePoint(new Point(near.ActualWidth, 0), block) : bHours.TranslatePoint(new Point(PLEFT, 0), block); if (near != null && near == bDraftBox && near.ActualWidth < 1) { bCal.UpdateLayout(); p = near.TranslatePoint(new Point(near.ActualWidth, 0), block); }
        double cw = 306, ch = Paint.High(card, cw), left = p.X + 8; if (left + cw > block.ActualWidth - 8) left = p.X - (near == null ? 0 : near.ActualWidth) - cw - 8; Canvas.SetLeft(card, Math.Max(8, left)); Canvas.SetTop(card, Math.Max(8, Math.Min(p.Y, block.ActualHeight - ch - 8))); name.Focus(); name.CaretIndex = name.Text.Length;
    }
    static FrameworkElement Tagless(string s) { return Paint.Label(s, 12, .08, Look.Brush("--text-1"), true); }

    bool PlanKey(KeyEventArgs e)
    {
        if (Keyboard.Modifiers != ModifierKeys.None) return false; if (e.Key == Key.Escape && bP.Has("pop")) { PAct("open", bP.S("open")); return true; } if (e.Key == Key.Left || e.Key == Key.Right) { PAct("go", 0, e.Key == Key.Left ? -1 : 1); return true; } return false;
    }
}
