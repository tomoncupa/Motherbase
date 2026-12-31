/* ══════════════ BLOCK's Flow, native ══════════════
   A day planned as branches: boxes, the arrows between them, and a panel that
   changes what is picked (Plan) or follows it through the day (Today). What it
   says, where every line runs and what a press does are shared/block.js
   (flSay, flLines and the rest of fl...), as block/index.html asks them; the
   rules of a flow are shared/flow.js. The rest of the board is Block.cs.

   The lines need the height of a box, and only the window can measure one. So
   it asks with the height it last had, and asks once more if that was wrong. */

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
using System.Windows.Threading;

partial class Board
{
    const double FW = 144, FPAD = 8, FLOW_SIDE = 340;
    Grid bFlow; ScrollViewer bFAt, bFSide; Canvas bFCan; ContentControl bFHelp, bFNone; Bag bF; double bTall = 72; bool bFNew; string bFKey = "";
    readonly Dictionary<string, Grid> bFBoxes = new Dictionary<string, Grid>();

    void FlowFrame()
    {
        bFlow = new Grid { Visibility = Visibility.Collapsed }; bFlow.ColumnDefinitions.Add(new ColumnDefinition()); bFlow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(FLOW_SIDE) });
        /* the dots his chart stands on, 24 apart */
        var dots = new DrawingBrush(new GeometryDrawing(Look.Brush("--border"), null, new EllipseGeometry(new Point(12, 12), 1, 1))) { TileMode = TileMode.Tile, Viewport = new Rect(0, 0, 24, 24), ViewportUnits = BrushMappingMode.Absolute, Viewbox = new Rect(0, 0, 24, 24), ViewboxUnits = BrushMappingMode.Absolute };
        bFCan = new Canvas { Background = Brushes.Transparent, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top };
        bFAt = Cornered(new ScrollViewer { Content = bFCan, Focusable = false, HorizontalScrollBarVisibility = ScrollBarVisibility.Auto, VerticalScrollBarVisibility = ScrollBarVisibility.Auto }); bFHelp = BHold(); bFNone = BHold();
        bFHelp.HorizontalAlignment = HorizontalAlignment.Left; bFHelp.VerticalAlignment = VerticalAlignment.Top; bFHelp.Margin = new Thickness(12);
        bFAt.PreviewMouseWheel += (o, e) => { if (Keyboard.Modifiers != ModifierKeys.Shift) return; bFAt.ScrollToHorizontalOffset(bFAt.HorizontalOffset - e.Delta); e.Handled = true; };
        bFCan.MouseLeftButtonDown += (o, e) => { if (!BShut && bF.B("plan") && (bF.S("connect") != "" || bF.O("side").S("v") != "plan")) FlAct("flSel"); };
        var left = new Grid { Background = dots, ClipToBounds = true }; left.Children.Add(bFAt); left.Children.Add(bFHelp); bFlow.Children.Add(left);
        bFSide = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false }; var side = new Border { Child = bFSide, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1, 0, 0, 0) }; SetColumn(side, 1); bFlow.Children.Add(side);
        SetColumnSpan(bFNone, 2); bFlow.Children.Add(bFNone);
    }
    void FlAct(string what, params object[] a) { BAct(new object[] { "fl", what }.Concat(a).ToArray()); }

    /* ── the bar's own part: which flow, what the colours mean, Plan or Today ── */
    void FlowBar(Action<FrameworkElement, Dock, double> put)
    {
        Bag f = bNow.O("flow"); if (f == null || f.B("none")) return;
        var nm = new StackPanel { Orientation = Orientation.Horizontal }; var t = Paint.Say(f.S("name"), 16, Look.Brush("--accent"), Look.Display, FontWeights.SemiBold); t.MaxWidth = 280; t.TextTrimming = TextTrimming.CharacterEllipsis; nm.Children.Add(t); var d = Look.Icon("expand", 14, Look.Brush("--accent")); d.Margin = new Thickness(8, 0, 0, 0); nm.Children.Add(d);
        var pick = BBox(nm, "Switch flow, make a new one, rename or delete this one", null); pick.Height = 44; pick.Click += (o, e) => BMenu(pick, "flows"); put(pick, Dock.Left, 12); put(BSay(f.S("start"), 12), Dock.Left, 8);
        if (f.B("plan")) put(BBox(BSay("+ BOX", 12), "A new step, under the lowest box", () => FlAct("flAddBox")), Dock.Right, 8);
        var seg = Seg(new[] { new[] { "plan", "Plan" }, new[] { "today", "Today" } }, f.B("plan") ? "plan" : "today", v => FlAct("flMode", v)); seg.Width = 176; foreach (Button b in seg.Children) b.Height = 36; put(seg, Dock.Right, 16);
        if (ActualWidth < 1360) return; var key = new StackPanel { Orientation = Orientation.Horizontal };
        foreach (Bag k in f.L("kinds")) { var x = FlDot(k.S("token")); x.Margin = new Thickness(12, 0, 6, 0); key.Children.Add(x); key.Children.Add(PSay(k.S("label"), "--text-2")); } put(key, Dock.Right, 8);
    }
    static Border FlDot(string token) { return new Border { Width = 12, Height = 12, CornerRadius = new CornerRadius(3), Background = Look.Brush(token), VerticalAlignment = VerticalAlignment.Center }; }

    /* ── the canvas ── */
    /** a box's words, as large as they go from 15 down to 12 on whole words; answers how high the box wants to be */
    static double FlSays(Bag b, Brush ink, out FrameworkElement says)
    {
        const double IN = FW - FPAD * 2; var p = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(FPAD, 0, FPAD, 0) }; string s = b.S("name");
        var t = new TextBlock { Text = s, FontFamily = Look.Body, FontWeight = FontWeights.Medium, Foreground = ink, TextWrapping = TextWrapping.WrapWithOverflow, TextAlignment = TextAlignment.Center, LineStackingStrategy = LineStackingStrategy.BlockLineHeight }; p.Children.Add(t);
        var sub = b.L("sub"); if (sub.Count > 0)
        {
            var w = new WrapPanel { HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 4, 0, 0), Opacity = .85 };
            foreach (Bag x in sub) { var q = Paint.Say(x.S("s"), 12, ink, Look.Display); q.Margin = new Thickness(4, 0, 4, 0); w.Children.Add(q); } p.Children.Add(w);
        }
        double word = 0; foreach (string x in s.Split(' ')) { var m = Paint.Say(x, 15, ink, null, FontWeights.Medium); word = Math.Max(word, Paint.Wide(m)); } double high = 0;
        for (double px = 15; px >= 12; px--) { t.FontSize = px; t.LineHeight = Math.Round(px * 1.25, 2); t.InvalidateMeasure(); p.Measure(new Size(FW, double.PositiveInfinity)); high = p.DesiredSize.Height; if (high <= 58 && word * px / 15 <= IN) break; }
        says = p; return high <= 58 ? 72 : Math.Ceiling(high) + FPAD * 2;
    }
    void FlowDraw()
    {
        Bag f = bF = bNow.O("flow"); bool none = f.B("none"); bFNone.Visibility = none ? Visibility.Visible : Visibility.Collapsed; bFAt.Visibility = ((FrameworkElement)bFSide.Parent).Visibility = none ? Visibility.Collapsed : Visibility.Visible;
        if (none) { bFHelp.Content = null; bFNone.Content = FlNone(); return; }
        bool plan = f.B("plan"); double tall = 72; var faces = new List<KeyValuePair<Bag, FrameworkElement>>();
        foreach (Bag b in f.L("boxes")) { Brush fill, ink; Paint.Ink(b.S("token"), out fill, out ink); FrameworkElement says; tall = Math.Max(tall, FlSays(b, ink, out says)); faces.Add(new KeyValuePair<Bag, FrameworkElement>(b, new Border { Child = says, Background = fill, CornerRadius = new CornerRadius(4), ClipToBounds = true })); }
        if (tall != f.N("tall") && faces.Count > 0) { bTall = tall; bSaid = ""; BlockAgain(); return; }          /* the lines were for boxes of another height */

        double x0 = bFAt.HorizontalOffset, y0 = bFAt.VerticalOffset; bool other = f.S("id") != bFKey; bFKey = f.S("id"); if (other) x0 = y0 = 0;
        bFCan.Children.Clear(); bFBoxes.Clear(); double W = f.N("w") + f.N("pad"), H = f.N("h");
        foreach (Bag a in f.L("lines")) FlLine(a, plan);
        foreach (var v in faces) FlBox(v.Key, v.Value, plan, tall);
        foreach (Bag c in f.L("chips")) FlChip(c, plan);
        foreach (Bag o in f.L("offers")) H = Math.Max(H, o.N("y") + FlOffer(o));
        bFCan.Width = W; bFCan.Height = H + f.N("pad"); bFCan.MinWidth = 0;
        bFHelp.Content = f.S("connect") == "" ? null : new Border { Child = Paint.Say(f.S("connect"), 14, Look.Brush("--text-1")), Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4), Padding = new Thickness(12, 8, 12, 8) };
        double s0 = bFSide.VerticalOffset; bFSide.Content = FlSide(f.O("side")); bFAt.ScrollToHorizontalOffset(x0); bFAt.ScrollToVerticalOffset(y0); bFSide.ScrollToVerticalOffset(other ? 0 : s0);
        if (bFNew) { bFNew = false; Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() => { Grid b; if (bFBoxes.TryGetValue(f.O("side").S("id"), out b)) b.BringIntoView(); if (bFName != null) { bFName.Focus(); bFName.SelectAll(); } })); }
    }
    void FlLine(Bag a, bool plan)
    {
        double[] p = a.W("p").Select(x => double.Parse(x, CultureInfo.InvariantCulture)).ToArray(); int n = p.Length / 2; bool gold = a.B("gold"); double wide = gold ? 2.5 : 1.5, head = wide * 6; string id = a.S("id");
        Point tip = new Point(p[n * 2 - 2], p[n * 2 - 1]), from = new Point(p[n * 2 - 4], p[n * 2 - 3]); Vector v = tip - from; if (v.Length > 0) v.Normalize(); Point back = tip - v * head; Vector side = new Vector(-v.Y, v.X) * (head / 2);
        var pts = new PointCollection(); for (int i = 0; i < n; i++) pts.Add(new Point(p[i * 2], p[i * 2 + 1])); var hold = new PointCollection(pts); pts[n - 1] = tip - v * Math.Min(head / 2, (tip - from).Length);
        Brush ink = Look.Brush(gold ? "--accent" : "--border-strong"); var l = new Polyline { Points = pts, Stroke = ink, StrokeThickness = wide, IsHitTestVisible = false }; if (a.B("dash")) l.StrokeDashArray = new DoubleCollection { 6 / wide, 4 / wide };
        bFCan.Children.Add(l); bFCan.Children.Add(new Polygon { Points = new PointCollection { tip, back + side, back - side }, Fill = ink, IsHitTestVisible = false });
        if (!plan) return; var hit = new Polyline { Points = hold, Stroke = Brushes.Transparent, StrokeThickness = 12, Cursor = Cursors.Hand }; bFCan.Children.Add(hit);
        hit.MouseLeftButtonDown += (o, e) => { e.Handled = true; if (!BShut) { Focus(); FlAct("flSel", "arrow", id); } }; hit.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "fla", id); };
    }
    void FlBox(Bag b, FrameworkElement face, bool plan, double tall)
    {
        string id = b.S("id"); double x = b.N("x"), y = b.N("y"); var g = new Grid { Width = FW, Height = tall, Cursor = Cursors.Hand, ToolTip = b.S("name") + b.S("tip") }; AutomationProperties.SetName(g, b.S("name")); g.Children.Add(face);
        string ring = b.B("sel") ? "--text-1" : b.B("way") || b.B("now") || b.B("walked") ? "--accent" : "";
        if (ring != "") { var r = new Rectangle { Stroke = Look.Brush(ring), StrokeThickness = b.B("sel") || b.B("way") ? 2 : b.B("now") ? 3 : 1, RadiusX = 6, RadiusY = 6, IsHitTestVisible = false }; r.Margin = new Thickness(-4 - r.StrokeThickness); if (b.B("way") && !b.B("sel")) r.StrokeDashArray = new DoubleCollection { 3, 2 }; g.Children.Add(r); }
        Canvas.SetLeft(g, x); Canvas.SetTop(g, y); Panel.SetZIndex(g, 2); bFCan.Children.Add(g); bFBoxes[id] = g;
        double nx = x, ny = y; bool here = b.B("now"), way = b.B("way");
        if (plan) Pull(g, () => { g.Opacity = .85; Panel.SetZIndex(g, 5); }, (dx, dy) => { nx = Math.Max(0, x + dx); ny = Math.Max(0, y + dy); Canvas.SetLeft(g, nx); Canvas.SetTop(g, ny); }, () => FlAct("flDrop", id, nx, ny), () => FlAct("flTap", id),
            () => { g.Opacity = 1; Panel.SetZIndex(g, 2); Canvas.SetLeft(g, x); Canvas.SetTop(g, y); });
        else g.MouseLeftButtonDown += (o, e) => { e.Handled = true; if (BShut) return; Focus(); if (way) FlAct("flAtMenu", id); else if (!here) BMenu(null, "flat", id); };
        g.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "flb", id); };
    }
    void FlChip(Bag c, bool plan)
    {
        string id = c.S("id"), ink = c.B("gold") ? "--accent" : "--text-2"; var t = PSay(c.S("words"), ink); Action<string> more = s => { if (s == "") return; t.Inlines.Add(new Run((t.Inlines.Count > 0 && c.S("words") != "" ? "  " : "") + s) { Foreground = Look.Brush(c.S("words") == "" && s == c.S("gap") ? ink : "--text-muted") }); };
        if (c.S("words") == "") t.Text = ""; more(c.S("gap")); if (c.S("sleep") != "") t.Inlines.Add(new Run((c.S("words") + c.S("gap") == "" ? "" : "  ") + c.S("sleep")) { Foreground = Look.Brush("--text-muted") }); if (c.S("n") != "") t.Inlines.Add(new Run((c.S("words") + c.S("gap") + c.S("sleep") == "" ? "" : "  ") + c.S("n")) { Foreground = Look.Brush("--text-muted") });
        var b = new Border { Child = t, Background = Look.Brush("--bg"), CornerRadius = new CornerRadius(4), Padding = new Thickness(4, 0, 4, 1), ToolTip = c.S("tip"), BorderThickness = new Thickness(2), BorderBrush = c.B("sel") ? Look.Brush("--accent") : Brushes.Transparent }; if (c.B("go")) b.Cursor = Cursors.Hand; AutomationProperties.SetName(b, c.S("says"));
        b.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity)); Size z = b.DesiredSize; Canvas.SetLeft(b, Math.Round(c.B("side") ? c.N("x") + 6 : c.N("x") - z.Width / 2)); Canvas.SetTop(b, Math.Round(c.N("y") - z.Height / 2)); Panel.SetZIndex(b, 3); bFCan.Children.Add(b);
        b.MouseLeftButtonDown += (o, e) => { e.Handled = true; if (BShut) return; Focus(); if (plan) FlAct("flSel", "arrow", id); else if (c.B("go")) FlAct("flReach", c.S("to"), id); }; if (plan) b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "fla", id); };
    }
    /* words he keeps typing off the flow, offered as a dashed box */
    double FlOffer(Bag o)
    {
        string key = o.S("key"); var p = new StackPanel { Margin = new Thickness(12) }; var n = Paint.Wrap(Paint.Say(o.S("text"), 14, Look.Brush("--text-1"), null, FontWeights.Medium), 18); p.Children.Add(n); var w = Paint.Wrap(PSay(o.S("why"), "--text-2"), 16); w.Margin = new Thickness(0, 8, 0, 8); p.Children.Add(w);
        var r = new UniformGrid { Columns = 2, Margin = new Thickness(0, 0, -8, 0) }; var add = FlBtn("Add", o.S("addTip"), () => FlAct("take", key), true); var no = FlBtn("Not this", o.S("noTip"), () => FlAct("no", key)); r.Children.Add(add); r.Children.Add(no); p.Children.Add(r);
        var g = new Grid { Width = o.N("w") }; g.Children.Add(new Rectangle { Fill = Look.Brush("--bg"), Stroke = Look.Brush("--accent"), StrokeThickness = 2, StrokeDashArray = new DoubleCollection { 3, 2 }, RadiusX = 4, RadiusY = 4 }); g.Children.Add(p);
        Canvas.SetLeft(g, o.N("x")); Canvas.SetTop(g, o.N("y")); Panel.SetZIndex(g, 2); bFCan.Children.Add(g); return Paint.High(g, o.N("w"));
    }
    FrameworkElement FlNone()
    {
        var p = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center }; var t = Paint.Say("No flows.", 16, Look.Brush("--text-1")); t.HorizontalAlignment = HorizontalAlignment.Center; t.Margin = new Thickness(0, 0, 0, 12); p.Children.Add(t);
        var r = new StackPanel { Orientation = Orientation.Horizontal }; p.Children.Add(r); r.Children.Add(FlBtn("Start with the sample day", "Starts by asking how you woke up, then good and bad mornings, down time, the night routine and bed. Change any of it.", () => FlAct("flMake", "day"), true)); r.Children.Add(FlBtn("Your 2020 chart as drawn", "", () => FlAct("flMake", "2020"))); r.Children.Add(FlBtn("New empty flow", "", () => FlAct("flNew"))); return p;
    }

    /* ── the side panel ── */
    Button FlBtn(string s, string tip, Action go, bool gold = false)
    {
        var b = Press(Paint.Say(s, 14, Look.Brush(gold ? "--accent" : "--text-1")), s, go); b.ToolTip = tip == "" ? null : tip; b.MinHeight = 40; b.Padding = new Thickness(12, 0, 12, 0); b.Margin = new Thickness(0, 0, 8, 0); b.Background = Look.Brush("--surface-1"); b.BorderBrush = Look.Brush(gold ? "--accent" : "--border-strong"); b.BorderThickness = new Thickness(1); return b;
    }
    static TextBlock FlSay(string s, string token = "--text-2") { return Paint.Wrap(Paint.Say(s, 14, Look.Brush(token)), 20); }
    static void FlHead(StackPanel p, string s) { var l = Paint.Label(s, 12, .14, Look.Brush("--text-muted"), true); l.HorizontalAlignment = HorizontalAlignment.Left; l.Margin = new Thickness(0, 0, 0, 8); p.Children.Add(l); }
    static StackPanel FlSec(StackPanel all, string head) { var p = new StackPanel { Margin = new Thickness(0, 0, 0, 16) }; if (head != "") FlHead(p, head); all.Children.Add(p); return p; }
    static void FlPut(StackPanel p, FrameworkElement e, double under = 8) { e.Margin = new Thickness(e.Margin.Left, e.Margin.Top, e.Margin.Right, under); p.Children.Add(e); }
    /* something typed is saved when he leaves it or presses Enter; Escape puts back what was there */
    Border FlType(TextBox t, Action<string> save)
    {
        string was = t.Text; t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; Focus(); } else if (e.Key == Key.Escape) { e.Handled = true; t.Text = was; Focus(); } };
        t.LostKeyboardFocus += (o, e) => { if (t.Text != was) { was = t.Text; save(was); } else Dispatcher.BeginInvoke(new Action(BOver)); }; return Quieted(t);
    }
    /* a tick box and what it means, pressed as one */
    Button FlTick(string says, bool on, Action<bool> go) { var r = new StackPanel { Orientation = Orientation.Horizontal }; r.Children.Add(BCheck(on, Look.Colour(on ? "--success" : "--text-2"))); var t = Paint.Say(says, 14, Look.Brush("--text-2")); t.Margin = new Thickness(8, 0, 0, 0); r.Children.Add(t); var b = Press(r, says, () => go(!on)); b.ToolTip = null; b.MinHeight = 40; b.Padding = new Thickness(8, 0, 8, 0); b.Margin = new Thickness(-8, 0, 0, 0); b.HorizontalAlignment = HorizontalAlignment.Left; b.HorizontalContentAlignment = HorizontalAlignment.Left; return b; }
    Button FlWay(string token, string s, string lab, string sug, string n, string tip, Action go)
    {
        var d = new DockPanel { Margin = new Thickness(12, 8, 12, 8) }; var k = FlDot(token); k.Margin = new Thickness(0, 0, 8, 0); d.Children.Add(k); if (n != "") { var c = BSay(n, 12, "--text-muted"); c.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(c, Dock.Right); d.Children.Add(c); }
        var t = Paint.Wrap(Paint.Say(s, 14, Look.Brush("--text-1")), 18); if (lab != "") t.Inlines.Add(new Run("  " + lab) { FontSize = 12, FontFamily = Look.Display, Foreground = Look.Brush("--text-muted") }); if (sug != "") t.Inlines.Add(new Run("  " + sug) { FontSize = 12, FontFamily = Look.Display, Foreground = Look.Brush("--accent") }); d.Children.Add(t);
        var b = Press(d, s, go); b.ToolTip = tip == "" ? null : tip; b.MinHeight = 44; b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Background = Look.Brush("--bg"); b.BorderBrush = Look.Brush(sug != "" ? "--accent" : "--border-strong"); b.BorderThickness = new Thickness(1); return b;
    }
    TextBox bFName;
    FrameworkElement FlSide(Bag m)
    {
        var all = new StackPanel { Margin = new Thickness(16) }; string v = m.S("v"), id = m.S("id"); bFName = null; StackPanel p;
        if (v == "plan")
        {
            p = FlSec(all, "PLAN"); FlPut(p, FlSay(m.S("say")), 0); if (m.S("noBack") != "") { p = FlSec(all, "NO WAY BACK"); FlPut(p, FlSay(m.S("noBack")), 0); }
            p = FlSec(all, "THIS FLOW"); var r = new StackPanel { Orientation = Orientation.Horizontal }; r.Children.Add(FlMid("Short sleep is under")); var h = Small(m.S("short"), "Short sleep is under, hours"); var hb = FlType(h, x => FlAct("flShort", x)); hb.Width = 72; hb.Margin = new Thickness(8, 0, 8, 0); r.Children.Add(hb); r.Children.Add(FlMid("hours")); FlPut(p, r); FlPut(p, FlSay(m.S("shortSay")));
            FlPut(p, FlTick("Write each pick to STATUS as an entry", m.B("entries"), on => FlAct("entries", on ? 1 : 0)), 0); return all;
        }
        if (v == "box") { FlSideBox(all, m, id); return all; }
        if (v == "arrow")
        {
            p = FlSec(all, "ARROW"); FlPut(p, FlSay(m.S("says"), "--text-1")); var hint = Paint.Say("When", 14, Look.Brush("--text-muted")); hint.IsHitTestVisible = false; hint.Margin = new Thickness(12, 0, 0, 0); hint.HorizontalAlignment = HorizontalAlignment.Left; var lt = OneLine(m.S("label"), "When this way is taken"); Action see = () => hint.Visibility = lt.Text == "" ? Visibility.Visible : Visibility.Collapsed; lt.TextChanged += (o, e) => see(); see();
            var lg = new Grid(); lg.Children.Add(FlType(lt, x => FlAct("flSetArrow", id, new Dictionary<string, object> { { "label", x.Trim() } }))); lg.Children.Add(hint); FlPut(p, lg, 0);
            p = FlSec(all, "GAP"); var gr = new StackPanel { Orientation = Orientation.Horizontal }; var gt = FlType(Small(m.S("gap"), "Gap in minutes"), x => FlAct("flGapSet", id, x)); gt.Width = 80; gt.Margin = new Thickness(0, 0, 8, 0); gr.Children.Add(gt); gr.Children.Add(FlMid("minutes after")); FlPut(p, gr);
            var gs = new WrapPanel(); foreach (Bag x in m.L("gaps")) { object to = x.S("v") == "" ? null : (object)x.N("v"); var b = FlBtn(x.S("s"), "", () => FlAct("flSetArrow", id, new Dictionary<string, object> { { "gap", to } }), x.B("on")); b.Padding = new Thickness(8, 0, 8, 0); b.Margin = new Thickness(0, 0, 6, 6); gs.Children.Add(b); } FlPut(p, gs, 2); FlPut(p, FlSay(m.S("gapSay")), 0);
            p = FlSec(all, "PICKED BY SLEEP"); FlPut(p, Seg(m.L("sleeps").Select(x => new[] { x.S("v"), x.S("s") }), m.S("sleep"), x => FlAct("flSetArrow", id, new Dictionary<string, object> { { "sleep", x == "" ? null : x } })), 0);
            FlPut(all, FlTick("Dashed: a path you might take", m.B("dash"), on => FlAct("flSetArrow", id, new Dictionary<string, object> { { "dash", on ? 1 : 0 } })), 12); var d = FlBtn("Delete the arrow", "", () => FlAct("flDelArrow", id)); d.HorizontalAlignment = HorizontalAlignment.Left; all.Children.Add(d); return all;
        }
        /* today: where he has been, where he is, what is next */
        if (m.S("head") != "") { p = FlSec(all, m.S("head").ToUpperInvariant()); foreach (Bag s in m.L("steps")) FlPut(p, FlStep(s), 4); var u = FlBtn("Undo the last pick", "", () => FlAct("flBack")); u.HorizontalAlignment = HorizontalAlignment.Left; u.Margin = new Thickness(0, 4, 0, 0); p.Children.Add(u); }
        var here = new StackPanel(); FlHead(here, m.S("at").ToUpperInvariant()); all.Children.Add(new Border { Child = here, Background = Look.Brush("--bg"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4), Padding = new Thickness(12), Margin = new Thickness(0, 0, 0, 16) });
        if (m.Has("go")) { Bag g = m.O("go"); string to = g.S("box"); FlPut(here, FlWay(g.S("token"), g.S("s"), "", "", "", "", () => FlAct("flReach", to, null))); } if (m.S("name") != "") FlPut(here, Paint.Wrap(Paint.Say(m.S("name"), 18, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold), 24));
        foreach (Bag w in m.L("ways")) { string to = w.S("box"), by = w.S("id"); FlPut(here, FlWay(w.S("token"), w.S("s"), w.S("lab"), w.S("sug"), w.S("n"), w.S("tip"), () => FlAct("flReach", to, by))); } if (m.S("say") != "") FlPut(here, FlSay(m.S("say")), 0);
        if (m.L("next").Count > 0) { p = FlSec(all, "TIMES AHEAD"); foreach (Bag s in m.L("next")) FlPut(p, FlStep(s), 4); } if (m.S("floor") != "") { p = FlSec(all, "FLOOR"); FlPut(p, FlSay(m.S("floor")), 0); }
        if (m.L("back").Count > 0)
        {
            p = FlSec(all, "PATHS TAKEN, LAST 30 DAYS");
            foreach (Bag x in m.L("back"))
            {
                var f = FlSay("From "); f.Inlines.Add(new Run(x.S("from")) { FontWeight = FontWeights.SemiBold }); FlPut(p, f, 4);
                foreach (Bag w in x.L("ways")) { var t = FlSay(w.S("s"), "--text-1"); t.Inlines.Add(new Run((w.S("lab") == "" ? "" : "  " + w.S("lab")) + "  " + w.S("n")) { Foreground = Look.Brush("--text-2") }); FlPut(p, t, 4); var ds = new WrapPanel(); foreach (string d in w.W("days")) ds.Children.Add(new Border { Child = BSay(d, 12), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(4), Padding = new Thickness(4, 1, 4, 1), Margin = new Thickness(0, 0, 4, 4) }); FlPut(p, ds); }
            }
            FlPut(p, FlSay("The letter is that day's grade in STATUS."), 0);
        }
        return all;
    }
    static TextBlock FlMid(string s) { var t = Paint.Say(s, 14, Look.Brush("--text-2")); t.VerticalAlignment = VerticalAlignment.Center; return t; }
    static FrameworkElement FlStep(Bag s)
    {
        var d = new DockPanel(); var t = BSay(s.S("t"), 12, "--text-muted"); t.Width = 56; t.TextAlignment = TextAlignment.Right; t.Margin = new Thickness(0, 2, 8, 0); t.VerticalAlignment = VerticalAlignment.Top; d.Children.Add(t); if (!s.B("off")) { var k = FlDot(s.S("token")); k.Margin = new Thickness(0, 3, 8, 0); k.VerticalAlignment = VerticalAlignment.Top; d.Children.Add(k); }
        var n = Paint.Wrap(Paint.Say(s.S("s"), 14, Look.Brush("--text-1")), 18); if (s.B("off")) n.FontStyle = FontStyles.Italic; if (s.S("via") != "") n.Inlines.Add(new Run("  " + s.S("via")) { FontSize = 12, Foreground = Look.Brush("--text-muted") }); d.Children.Add(n); return d;
    }
    void FlSideBox(StackPanel all, Bag m, string id)
    {
        var p = FlSec(all, "BOX"); var nm = bFName = OneLine(m.S("name"), "Name"); FlPut(p, FlType(nm, x => FlAct("flName", id, x))); var names = m.W("names"); var list = new StackPanel(); p.Children.Add(list);
        /* the names of his blocks that start the way he is typing: a green box with one ticks it */
        nm.TextChanged += (o, e) =>
        {
            list.Children.Clear(); string q = nm.Text.Trim(); if (!nm.IsKeyboardFocusWithin || q == "") return;
            foreach (string n in names.Where(x => x.IndexOf(q, StringComparison.OrdinalIgnoreCase) >= 0 && !x.Equals(q, StringComparison.OrdinalIgnoreCase)).OrderBy(x => x.StartsWith(q, StringComparison.OrdinalIgnoreCase) ? 0 : 1).Take(5)) { string s = n; var b = Press(Paint.Say(s, 14, Look.Brush("--text-1")), s, null); b.ToolTip = null; b.Height = 32; b.Padding = new Thickness(12, 0, 12, 0); b.HorizontalContentAlignment = HorizontalAlignment.Left; b.Focusable = false; b.PreviewMouseLeftButtonDown += (a, z) => { z.Handled = true; nm.Text = s; Focus(); }; list.Children.Add(b); }
        };
        nm.LostKeyboardFocus += (o, e) => list.Children.Clear(); FlPut(p, FlSay(m.S("nameSay")), 0);
        p = FlSec(all, "KIND"); var g = new UniformGrid { Columns = 2, Margin = new Thickness(0, 0, -8, 0) }; p.Children.Add(g);
        foreach (Bag k in bF.L("kinds")) { string to = k.S("id"); bool on = to == m.S("kind"); var b = FlWay(k.S("token"), k.S("label"), "", "", "", "", () => FlAct("flSetBox", id, new Dictionary<string, object> { { "kind", to } })); if (on) { b.BorderBrush = Look.Brush("--accent"); b.BorderThickness = new Thickness(2); } b.Margin = new Thickness(0, 0, 8, 8); g.Children.Add(b); }
        p = FlSec(all, "FIXED TIME"); var at = FlType(Small(m.S("at"), "Fixed time"), x => FlAct("at", id, x)); at.Width = 120; at.HorizontalAlignment = HorizontalAlignment.Left; FlPut(p, at); FlPut(p, FlSay(m.S("atSay")), 0);
        p = FlSec(all, ""); FlPut(p, FlTick("Part of the floor", m.B("floor"), on => FlAct("flSetBox", id, new Dictionary<string, object> { { "floor", on ? 1 : 0 } })), 4); FlPut(p, FlSay(m.S("floorSay")), 12);
        var r = new WrapPanel(); r.Children.Add(FlBtn("Arrow to", "Then click the box this one leads to", () => FlAct("flConnect", id), true)); if (!m.B("start")) r.Children.Add(FlBtn("Start here", "", () => FlAct("flStart", id))); r.Children.Add(FlBtn("Delete", "", () => FlAct("flDelBox", id))); p.Children.Add(r);
    }
    bool FlowKey(KeyEventArgs e)
    {
        if (Keyboard.Modifiers != ModifierKeys.None || bF == null || !bF.B("plan")) return false; bool some = bF.O("side").S("v") != "plan";
        if (e.Key == Key.Escape && (some || bF.S("connect") != "")) { FlAct("flEsc"); return true; } if ((e.Key == Key.Delete || e.Key == Key.Back) && some) { FlAct("flDelSel"); return true; } return false;
    }
}
