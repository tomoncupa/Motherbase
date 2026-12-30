/* ══════════════ CONSISTENCY, BODY HEATMAP and WEIGHT, native ══════════════
   The three cards the 3440 board has and the 1920 one has not. What they say
   is shared/cards.js and shared/body.js; the weight chart's every line,
   number and place is shared/chart.js, drawn here mark by mark. */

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

partial class Board
{
    /* ══ CONSISTENCY ══ two across, a hairline between, a lone last one the full width */
    FrameworkElement Tiles(Bag d, double w, double h)
    {
        var l = d.L("tiles");
        bool two = l.Count == 2 || l.Count == 4;
        int rows = l.Count <= 2 ? 1 : 2;
        var g = new Canvas { Width = w, Height = h, Background = Look.Brush("--border") };
        double tw = Math.Round((w - 1) / 2), th = rows == 1 ? h : Math.Round((h - 1) / 2);      /* whole pixels, or the hairline between is lost */
        for (int i = 0; i < l.Count; i++)
        {
            bool full = l.Count == 1 || !two && i == 2;
            int c = full ? 0 : i % 2, q = i / 2;
            var t = Tile(l[i], full ? w : c == 0 ? tw : w - tw - 1, q == 0 ? th : h - th - 1);
            Canvas.SetLeft(t, c * (tw + 1)); Canvas.SetTop(t, q * (th + 1));
            g.Children.Add(t);
        }
        g.Clip = new RectangleGeometry(new Rect(0, 0, w, h), 4, 4);
        return g;
    }
    static FrameworkElement Tile(Bag x, double w, double h)
    {
        Func<double, double> size = edge => Math.Max(20, Math.Min(48, Math.Min((w - 24) * .16, (h - 2 * edge) * .34)));
        double px = size(12);
        var label = Paint.Label(x.S("label"), 12, .14, Look.Brush("--text-2"));
        label.HorizontalAlignment = HorizontalAlignment.Left;
        var val = new TextBlock { TextWrapping = TextWrapping.Wrap };
        val.Inlines.Add(new Run(x.S("val")) { FontFamily = Look.Display, FontSize = px, Foreground = Look.Brush(x.S("val") == "\u2014" ? "--text-muted" : "--text-1") });
        if (x.S("unit") != "")
        {
            val.Inlines.Add(new Run(" ") { FontFamily = Look.Display, FontSize = px });
            val.Inlines.Add(new Run(x.S("unit")) { FontSize = 14, Foreground = Look.Brush("--text-2") });
        }
        FrameworkElement ch = null;
        if (x.Has("ch"))
        {
            Bag c = x.O("ch");
            string lead = c.S("lead");
            var p = new WrapPanel();
            if (c.B("same") || !c.Has("n")) p.Children.Add(Paint.Say(c.B("same") ? (lead != "" ? lead + ", " : "") + "same as before" : lead, 14, Look.Brush("--text-muted"), Look.Display));
            else
            {
                bool up = c.B("up");
                Brush b = Look.Brush(!c.B("tone") ? "--text-1" : up ? "--success" : "--danger");
                if (lead != "") { var k = Paint.Say(lead, 14, Look.Brush("--text-2"), Look.Display); k.Margin = new Thickness(0, 0, 8, 0); p.Children.Add(k); }
                var ic = Look.Icon(up ? "collapse" : "expand", 14, b); ic.VerticalAlignment = VerticalAlignment.Center; ic.Margin = new Thickness(0, 0, 4, 0);
                p.Children.Add(ic); p.Children.Add(Paint.Say(c.S("n"), 14, b, Look.Display));
            }
            ch = p;
        }
        /* a tile too short gives up its edges first, then the change, then its name, never the number */
        double pad = 12, gap = 4, room = w - 24;
        var parts = new List<FrameworkElement> { label, val };
        if (ch != null) parts.Add(ch);
        Func<double> tall = () => { double a = 2 * pad + gap * (parts.Count - 1); foreach (var e in parts) a += Paint.High(e, room); return a; };
        if (tall() > h + 1) { pad = 4; gap = 0; px = size(4); foreach (Inline n in val.Inlines) if (n.FontFamily == Look.Display) n.FontSize = px; }
        if (tall() > h + 1 && ch != null) parts.Remove(ch);
        if (tall() > h + 1) parts.Remove(label);
        var s = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(12, pad, 12, pad) };
        foreach (var e in parts) { e.Margin = new Thickness(e.Margin.Left, s.Children.Count > 0 ? gap : 0, e.Margin.Right, 0); s.Children.Add(e); }
        return new Border { Width = w, Height = h, Background = Look.Brush("--surface-2"), Child = s, ClipToBounds = true, ToolTip = x.S("was") == "" ? null : x.S("was") };
    }

    /* ══ BODY HEATMAP ══ the figures beside the muscles' list */
    /* how far back a muscle is, red to amber to green, mixed as the page's color-mix does (oklab) */
    static Color Back(double g)
    {
        Color a = Look.Colour(g < .5 ? "--danger" : "--warn"), b = Look.Colour(g < .5 ? "--warn" : "--success");
        double t = Math.Round((g < .5 ? g : g - .5) * 200) / 100;
        double[] x = Lab(a), y = Lab(b), m = new double[3];
        for (int i = 0; i < 3; i++) m[i] = x[i] + (y[i] - x[i]) * t;
        double l = Math.Pow(m[0] + .3963377774 * m[1] + .2158037573 * m[2], 3), k = Math.Pow(m[0] - .1055613458 * m[1] - .0638541728 * m[2], 3), s = Math.Pow(m[0] - .0894841775 * m[1] - 1.2914855480 * m[2], 3);
        Func<double, byte> f = v => { v = Math.Max(0, Math.Min(1, v)); return (byte)Math.Round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.Pow(v, 1 / 2.4) - .055)); };
        return Color.FromRgb(f(4.0767416621 * l - 3.3077115913 * k + .2309699292 * s), f(-1.2684380046 * l + 2.6097574011 * k - .3413193965 * s), f(-.0041960863 * l - .7034186147 * k + 1.7076147010 * s));
    }
    static double[] Lab(Color c)
    {
        Func<byte, double> f = v => { double x = v / 255.0; return x <= .04045 ? x / 12.92 : Math.Pow((x + .055) / 1.055, 2.4); };
        double r = f(c.R), g = f(c.G), b = f(c.B);
        double l = Math.Pow(.4122214708 * r + .5363325363 * g + .0514459929 * b, 1 / 3.0), m = Math.Pow(.2119034982 * r + .6806995451 * g + .1073969566 * b, 1 / 3.0), s = Math.Pow(.0883024619 * r + .2817188376 * g + .6299787005 * b, 1 / 3.0);
        return new[] { .2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s };
    }
    static Brush See(Color c, double a) { var b = new SolidColorBrush(Color.FromArgb((byte)Math.Round(255 * Math.Max(0, Math.Min(1, a))), c.R, c.G, c.B)); b.Freeze(); return b; }
    static readonly Dictionary<string, Geometry> shapes = new Dictionary<string, Geometry>();
    static Geometry Outline(string d) { Geometry g; if (!shapes.TryGetValue(d, out g)) { g = Geometry.Parse(Look.Plain(d)); g.Freeze(); shapes[d] = g; } return g; }

    static FrameworkElement Man(Bag p, double w, double h)
    {
        string[] n = p.S("box").Split(' ');
        Func<int, double> v = i => double.Parse(n[i], CultureInfo.InvariantCulture);
        double k = Math.Min(w / v(2), h / v(3));
        var move = new Matrix(k, 0, 0, k, (w - v(2) * k) / 2 - v(0) * k, (h - v(3) * k) / 2 - v(1) * k);
        var all = new Canvas { Width = w, Height = h };
        Color skin = Look.Colour("--surface-3"), line = Look.Colour("--text-muted"), card = Look.Colour("--surface-1");
        foreach (Bag g in p.L("g"))
            for (int side = 0; side <= (g.B("mir") ? 1 : 0); side++)
            {
                Matrix m = side == 0 ? new Matrix(1, 0, 0, 1, 0, 0) : new Matrix(-1, 0, 0, 1, 200, 0);
                m.Append(move);
                var at = new MatrixTransform(m); at.Freeze();
                foreach (Bag x in g.L("l"))
                {
                    string kind = g.S("k");
                    var s = new System.Windows.Shapes.Path { Data = Outline(x.S("d")), RenderTransform = at, IsHitTestVisible = kind == "m" };
                    if (kind == "skin") s.Fill = See(skin, 1);
                    else if (kind == "edge") { s.Stroke = See(line, .7); s.StrokeThickness = .55; s.StrokeLineJoin = PenLineJoin.Round; }
                    else if (kind == "fibre") { s.Stroke = See(card, .45); s.StrokeThickness = .35; s.StrokeStartLineCap = s.StrokeEndLineCap = PenLineCap.Round; }
                    else { s.Fill = See(Back(x.N("g")), x.N("o")); s.Stroke = See(card, .85); s.StrokeThickness = .5; s.ToolTip = x.S("tip"); }
                    all.Children.Add(s);
                }
            }
        return all;
    }
    /* side by side at one scale, or one above the other, whichever draws them bigger (index.html, .bh-pair) */
    static FrameworkElement Figure(Bag f, double w, double h)
    {
        var l = f.L("panels");
        string pose = f.S("pose");
        double shape = w / h, sum = 0;
        bool across = shape > 1 || pose == "stand" && shape >= .4 || pose == "flex" && shape >= .5;
        foreach (Bag p in l) sum += p.N("wide");
        double room = (across ? w : h) - 4 * (l.Count - 1);
        var s = new StackPanel { Orientation = across ? Orientation.Horizontal : Orientation.Vertical, UseLayoutRounding = false, SnapsToDevicePixels = false };
        foreach (Bag p in l)
        {
            var x = across ? Man(p, room * p.N("wide") / sum, h) : Man(p, w, room / l.Count);
            if (s.Children.Count > 0) x.Margin = across ? new Thickness(4, 0, 0, 0) : new Thickness(0, 4, 0, 0);
            s.Children.Add(x);
        }
        return s;
    }
    readonly Dictionary<int, double> muscles = new Dictionary<int, double>();      /* how far each list is scrolled */
    FrameworkElement Muscles(int i, Bag d, double w, double h)
    {
        if (d.S("none") != "")
        {
            var c = new StackPanel(); c.Children.Add(Figure(d.O("body"), w, h - 32));
            var q = Quiet(d.S("none")); q.HorizontalAlignment = HorizontalAlignment.Left; q.Margin = new Thickness(0, 12, 0, 0); c.Children.Add(q);
            return c;
        }
        var list = new StackPanel();
        if (d.W("zero").Count > 0)
        {
            var z = Paint.Wrap(Paint.Say("", 12, Look.Brush("--text-2"), Look.Display), 15); z.Margin = new Thickness(4, 0, 4, 8);
            z.Inlines.Add(new Run("0 SETS  ") { Foreground = Look.Brush("--text-1") }); z.Inlines.Add(new Run(string.Join(", ", d.W("zero").ToArray())));
            list.Children.Add(z);
        }
        bool first = true;
        foreach (Bag r in d.L("rows"))
        {
            var p = new DockPanel { Margin = new Thickness(9, 0, 9, 0), Height = 40 };
            var dot = new Ellipse { Width = 8, Height = 8, Fill = See(Back(r.N("g")), r.N("o")), Margin = new Thickness(0, 0, 10, 0) };
            DockPanel.SetDock(dot, Dock.Left); p.Children.Add(dot);
            var rec = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Center };
            if (r.S("rec") != "")
            {
                var ic = Look.Icon("rest", 12, Look.Brush("--text-muted")); ic.VerticalAlignment = VerticalAlignment.Center; ic.Margin = new Thickness(0, 0, 4, 0);
                rec.Children.Add(ic); rec.Children.Add(Paint.Say(r.S("rec").ToUpperInvariant(), 12, Look.Brush("--text-muted"), Look.Display));
            }
            var hold = new Border { MinWidth = 41, Child = rec, Margin = new Thickness(10, 0, 0, 0), Background = Brushes.Transparent, ToolTip = r.S("say") == "" ? null : r.S("say") };
            DockPanel.SetDock(hold, Dock.Right); p.Children.Add(hold);
            var n = Paint.Say(r.S("n"), 14, Look.Brush("--text-2"), Look.Display); n.Margin = new Thickness(10, 0, 0, 0); DockPanel.SetDock(n, Dock.Right); p.Children.Add(n);
            p.Children.Add(Paint.Trim(Paint.Say(r.S("name").ToUpperInvariant(), 14, Look.Brush("--text-1"))));
            var face = Plate("--data-3", p, 43, "--radius-md"); face.Margin = new Thickness(0, first ? 0 : 6, 0, -2); first = false;      /* its under-edge takes no room, as everywhere */
            list.Children.Add(face);
        }
        if (d.S("off") != "") { var t = Paint.Wrap(Paint.Say(d.S("off"), 12, Look.Brush("--text-muted")), 16); t.Margin = new Thickness(4, 8, 0, 0); list.Children.Add(t); }
        bool fig = d.B("fig"), side = list.Children.Count > 0;
        double fw = !fig ? 0 : !side ? w : Math.Round((w - 12) * .55);
        var all = new Canvas { Height = h };
        if (fig) all.Children.Add(Figure(d.O("body"), fw, h));
        if (side)
        {
            var s = new ScrollViewer { Content = list, Width = fig ? w - 12 - fw : w, Height = h, VerticalScrollBarVisibility = ScrollBarVisibility.Hidden, Focusable = false };
            double at;
            if (muscles.TryGetValue(i, out at)) s.ScrollToVerticalOffset(at);
            s.ScrollChanged += (o, e) => { if (e.VerticalChange != 0) muscles[i] = s.VerticalOffset; };
            Canvas.SetLeft(s, w - s.Width); all.Children.Add(s);
        }
        return all;
    }

    /* ══ WEIGHT ══ the chart's marks as shared/chart.js laid them out, and what a point says under the pointer */
    FrameworkElement Curve(Bag d, double w, double h, TextBlock sub)
    {
        if (d.S("none") != "") return Quiet(d.S("none"));
        var all = new StackPanel();
        if (!d.Has("w")) return all;
        string was = sub == null ? "" : sub.Text;
        all.Children.Add(Plot(d, w, Math.Max(1, h - (d.S("note") != "" ? 26 : 0)), "Weight", a => { if (sub != null) sub.Text = a == null ? was : (string)a[1]; }));
        if (d.S("note") != "") { var t = Paint.Trim(Paint.Say(d.S("note"), 12, Look.Brush("--text-2"))); t.Height = 18; t.Margin = new Thickness(0, 8, 0, 0); all.Children.Add(t); }
        return all;
    }
    /* A chart as Board.cs' _plot laid it out, in a room of w by high. `saw` is
       told what a point says while it is pointed at, and null when left. */
    FrameworkElement Plot(Bag d, double w, double high, string nm, Action<object[]> saw)
    {
        double cw = d.N("w"), ch = d.N("h");
        var box = new Canvas { Width = cw, Height = ch, Background = Brushes.Transparent, UseLayoutRounding = false };
        foreach (Bag m in d.L("marks")) box.Children.Add(Mark(m));
        /* drawn for another size until the rules have heard of this one */
        FrameworkElement all = box;
        if (Math.Abs(w - cw) > 2 || Math.Abs(high - ch) > 2) all = new Viewbox { Child = box, Width = w, Height = high, Stretch = System.Windows.Media.Stretch.Fill };

        /* pointing at it: a line down, a dot, and the reading beside it; the card's top line follows */
        var pts = new List<Point>();
        foreach (object o in (System.Collections.IEnumerable)(d.Raw("pts") ?? new object[0])) { var p = (object[])o; pts.Add(new Point(Convert.ToDouble(p[0], CultureInfo.InvariantCulture), Convert.ToDouble(p[1], CultureInfo.InvariantCulture))); }
        if (pts.Count == 0) return all;
        var cross = new Line { Stroke = Look.Brush("--text-muted"), StrokeThickness = 1, Opacity = .6, Y1 = d.N("top"), Y2 = d.N("end"), IsHitTestVisible = false, Visibility = Visibility.Hidden };
        var dot = new Ellipse { Width = 12.5, Height = 12.5, Fill = Look.Brush("--accent"), Stroke = Look.Brush("--surface-1"), StrokeThickness = 2.5, IsHitTestVisible = false, Visibility = Visibility.Hidden };
        var says = Paint.Say("", 12, Look.Brush("--text-1"), Paint.Mono, FontWeights.Bold); says.HorizontalAlignment = HorizontalAlignment.Center;
        var tag = new Border { Height = 20, CornerRadius = new CornerRadius(4), Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), Child = says, IsHitTestVisible = false, Visibility = Visibility.Hidden };
        box.Children.Add(cross); box.Children.Add(dot); box.Children.Add(tag);
        int cur = -1; string key = d.S("k");
        Action hide = () =>
        {
            if (cur < 0) return;
            cur = -1; cross.Visibility = dot.Visibility = tag.Visibility = Visibility.Hidden; if (saw != null) saw(null);
        };
        Action<int> show = n =>
        {
            if (n == cur) return;
            cur = n;
            brain.Do(() =>
            {
                string s = brain.Point(key, n);
                Dispatcher.BeginInvoke(new Action(() =>
                {
                    if (cur != n || s == "") return;
                    var a = (object[])new System.Web.Script.Serialization.JavaScriptSerializer().DeserializeObject(s);
                    double x = pts[n].X, y = pts[n].Y;
                    says.Text = (string)a[0]; if (saw != null) saw(a);
                    double tw = Paint.Wide(says) + 14, tx = Math.Max(d.N("left"), Math.Min(d.N("right") - tw, x - tw / 2));
                    cross.X1 = cross.X2 = x; Canvas.SetLeft(dot, x - 6.25); Canvas.SetTop(dot, y - 6.25);
                    tag.Width = tw; Canvas.SetLeft(tag, tx); Canvas.SetTop(tag, y - 30 >= 0 ? y - 30 : Math.Min(y + 10, ch - 20));
                    cross.Visibility = dot.Visibility = tag.Visibility = Visibility.Visible;
                }));
            });
        };
        box.MouseMove += (o, e) =>
        {
            double x = e.GetPosition(box).X, best = double.MaxValue; int n = 0;
            for (int k = 0; k < pts.Count; k++) if (Math.Abs(pts[k].X - x) < best) { best = Math.Abs(pts[k].X - x); n = k; }
            show(n);
        };
        box.MouseLeave += (o, e) => hide();
        box.Cursor = Cursors.Cross;
        AutomationProperties.SetName(box, nm + ", " + pts.Count + " points");
        return all;
    }
    static UIElement Mark(Bag m)
    {
        Bag a = m.O("a");
        string c = m.S("c");
        if (m.S("n") == "text")
        {
            bool loud = c == "mb-endlab";
            var t = Paint.Say(m.S("s"), 12, Look.Brush(loud ? "--text-1" : "--text-muted"), Paint.Mono, loud ? FontWeights.Bold : FontWeights.Normal);
            double w = Paint.Wide(t); string end = a.S("text-anchor");
            Canvas.SetLeft(t, a.N("x") - (end == "end" ? w : end == "middle" ? w / 2 : 0)); Canvas.SetTop(t, a.N("y") - t.BaselineOffset);
            return t;
        }
        if (m.S("n") == "circle")
        {
            double r = a.N("r");
            bool end = c == "mb-end";
            if (end) r += 1.25;
            var e = new Ellipse { Width = 2 * r, Height = 2 * r, Fill = Look.Brush(c == "raw" ? "--text-muted" : "--accent"), Opacity = end ? 1 : c == "raw" ? .45 : .5 };
            if (end) { e.Stroke = Look.Brush("--surface-1"); e.StrokeThickness = 2.5; }
            if (m.S("tip") != "") e.ToolTip = m.S("tip");
            Canvas.SetLeft(e, a.N("cx") - r); Canvas.SetTop(e, a.N("cy") - r);
            return e;
        }
        if (m.S("n") == "line")
        {
            bool up = a.N("x1") == a.N("x2"); var l = new Line { X1 = up ? Math.Round(a.N("x1")) + .5 : a.N("x1"), X2 = up ? Math.Round(a.N("x2")) + .5 : a.N("x2"), Y1 = up ? a.N("y1") : Math.Round(a.N("y1")) + .5, Y2 = up ? a.N("y2") : Math.Round(a.N("y2")) + .5 };
            Ink(l, c); return l;
        }
        var p = new System.Windows.Shapes.Path { Data = Geometry.Parse(a.S("d")) };
        if (c == "mb-area" || c == "decaya") { p.Fill = Look.Brush(c == "decaya" ? "--data-6" : "--accent"); p.Opacity = .12; return p; }
        if (c == "cone") { p.Fill = Look.Brush("--data-4"); p.Opacity = .14; return p; }
        Ink(p, c); return p;
    }
    /* a line's colour, weight and dashes by its class, as chart.js and STATUS' own style have them */
    static void Ink(Shape p, string c)
    {
        string t = "--accent"; double w = 2, o = 1; double[] dash = null;
        switch (c)
        {
            case "mb-gl": t = "--border"; w = 1; break;
            case "mb-rule": t = "--text-muted"; w = 1; dash = new double[] { 3, 4 }; break;
            case "goal": t = "--data-3"; w = 1; dash = new double[] { 3, 5 }; break;
            case "now": t = "--border-strong"; w = 1; dash = new double[] { 2, 3 }; break;
            case "reality": t = "--data-5"; w = 1.5; dash = new double[] { 5, 4 }; o = .9; break;
            case "predict": t = "--data-2"; w = 1.5; dash = new double[] { 1, 3 }; o = .75; break;
            case "actual": t = "--data-4"; w = 1.75; o = .95; break;
            case "decay": t = "--data-6"; w = 1.75; o = .85; break;
            default: if (c.StartsWith("mb-line k", StringComparison.Ordinal)) t = "--data-" + c.Substring(9); if (c.IndexOf("w-avg", StringComparison.Ordinal) >= 0) { t = "--text-1"; w = 2.5; } break;
        }
        p.Stroke = Look.Brush(t); p.StrokeThickness = w; p.Opacity = o; p.StrokeLineJoin = PenLineJoin.Round;
        if (dash == null) { if (c != "mb-gl") p.StrokeStartLineCap = p.StrokeEndLineCap = PenLineCap.Round; }
        else p.StrokeDashArray = new DoubleCollection(dash.Select(x => x / w));
    }
}
