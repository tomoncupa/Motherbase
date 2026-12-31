/* ══════════════ the page, with no browser: drawing it ══════════════
   A page laid out by Lay.cs made into pictures Windows keeps and draws itself.
   Made on the page's own thread and frozen, so the window only has to show
   them: a scroll or a move never waits for the page. What scrolls, sticks or
   stands still over the rest is a Sheaf of its own, moved without redrawing. */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace Paper
{
/* a stack of drawings and further sheaves, first drawn first */
class Sheaf
{
    public object Key; public readonly List<object> Items = new List<object>(); /* Drawing, Sheaf or Field */ public double X, Y, Dim = 1; public Geometry Clip; public Matrix? Turn; public bool Roll, Still; public double SX, SY, MaxX, MaxY, VW, VH, VX, VY; public int SV; public bool FixX, FixY; /* only the page moves it: no bar, no wheel */ public double[] Stick; /* y, height, top, bottom, room below, room above, view, x, left */ public uint Bar;
    public bool Folds { get { return !Roll && !Still && Stick == null && Items.All(i => i is Drawing); } }
}
/* the box being typed in */
class Field { public Node N; public Rect R; public string Text, Family; public double Size, Line, Room; public int Weight, A, B, ValN, SelN; public bool Many, Fixed, Secret; public Color Ink, Caret, Mark; public string Align; public double Spacing; public List<string> Hints; }
class Shot { public Sheaf Top; public Field Field; public Node Focus; public string Cursor, Tip; public int Typed, Step; public string Title; public uint Back; public List<Rect> Wheels; public double Ms; }

class Paint
{
    Dom d; public Paint(Dom dom) { d = dom; }
    Sheaf cur; DrawingGroup g; DrawingContext dc; readonly Pile held = new Pile(); Field field; List<Late> late; public Node Hide; /* being typed in on the window's side */
    class Late { public Box B; public double X, Y, Z; public int N; }

    /* ── pieces kept ── */
    static readonly Dictionary<uint, Brush> brushes = new Dictionary<uint, Brush>(); static Color Col(uint c) { return System.Windows.Media.Color.FromArgb((byte)(c >> 24), (byte)(c >> 16), (byte)(c >> 8), (byte)c); }
    static T Froze<T>(T f) where T : Freezable { if (f.CanFreeze) f.Freeze(); return f; }
    static Brush Ink(uint c) { Brush b; if (brushes.TryGetValue(c, out b)) return b; if (brushes.Count > 2000) brushes.Clear(); return brushes[c] = Froze(new SolidColorBrush(Col(c))); }
    static readonly Dictionary<string, GlyphTypeface> faces = new Dictionary<string, GlyphTypeface>();
    static GlyphTypeface Glyph(Face f, bool bold, bool lean) { string k = f.File + (bold ? "b" : "") + (lean ? "i" : ""); GlyphTypeface t; if (faces.TryGetValue(k, out t)) return t; try { t = new GlyphTypeface(new Uri((f.File[0] == '/' ? "Z:" : "") + f.File), (bold ? StyleSimulations.BoldSimulation : 0) | (lean ? StyleSimulations.ItalicSimulation : 0)); } catch (Exception) { t = null; } return faces[k] = t; }

    /* ── the whole page ── */
    public Sheaf Page(out Field f)
    {
        field = null; Node r = d.Root; cur = new Sheaf { Key = r, Roll = true, SX = r.ScrollX, SY = r.ScrollY, SV = r.ScrollV, MaxX = r.MaxX, MaxY = r.MaxY, VW = Css.Wide, VH = Css.Tall, Clip = Froze(new RectangleGeometry(new Rect(0, 0, Css.Wide, Css.Tall))) }; Open(); if (r.B != null) { uint bg = Ground; if (bg >> 24 != 0) dc.DrawRectangle(Ink(bg), null, new Rect(0, 0, Math.Max(Css.Wide, r.B.W), Math.Max(Css.Tall + r.MaxY, r.B.H))); Whole(r.B, 0, 0); } Flush(); f = field; return cur;
    }
    /* the page's own colour: the root's, or the body's when it has none */
    public uint Ground { get { uint c = d.Root.S == null ? 0 : d.Root.S.Back; return c >> 24 != 0 || d.Body.S == null ? c : d.Body.S.Back; } }
    void Open() { g = new DrawingGroup(); dc = g.Open(); }
    void Flush() { dc.Close(); if (g.Children.Count > 0) cur.Items.Add(Froze(g)); g = null; }
    /* a picture of a card is one drawing: what would be a layer of its own is drawn where it stands */
    bool flat; string leaf;
    void Begin(Sheaf s) { if (flat) { int n = 0; if (s.Turn != null) { dc.PushTransform(Froze(new MatrixTransform(s.Turn.Value))); n++; } if (s.Clip != null) { dc.PushClip(s.Clip); n++; } if (s.Dim < 1) { dc.PushOpacity(s.Dim); n++; } held.Push(new object[] { n }); return; } Flush(); held.Push(new object[] { cur }); cur = s; Open(); }
    void End()
    {
        if (flat) { for (int k = (int)held.Pop()[0]; k > 0; k--) dc.Pop(); return; } Flush(); Sheaf s = cur; cur = (Sheaf)held.Pop()[0]; if (s.Items.Count == 0 && !s.Roll) { Again(); return; } if (!s.Folds) { cur.Items.Add(s); Open(); return; } Again(); int n = 0; if (s.X != 0 || s.Y != 0) { dc.PushTransform(Froze(new TranslateTransform(s.X, s.Y))); n++; } if (s.Turn != null) { dc.PushTransform(Froze(new MatrixTransform(s.Turn.Value))); n++; } if (s.Clip != null) { dc.PushClip(s.Clip); n++; } if (s.Dim < 1) { dc.PushOpacity(s.Dim); n++; } foreach (Drawing x in s.Items) dc.DrawDrawing(x); while (n-- > 0) dc.Pop();
    }
    /* carry on with the drawing before, so a page of small groups stays one drawing */
    void Again() { int n = cur.Items.Count; var was = n > 0 ? cur.Items[n - 1] as DrawingGroup : null; if (was == null) { Open(); return; } cur.Items.RemoveAt(n - 1); Open(); dc.DrawDrawing(was); }

    /* a box that everything in it is drawn within, and before what comes after */
    void Whole(Box b, double ox, double oy) { var was = late; late = new List<Late>(); One(b, ox, oy); Lates(); late = was; }
    void Lates() { int done = 0; while (late.Count > 0) { Late m = late[0]; foreach (Late x in late) if (x.Z < m.Z || x.Z == m.Z && x.N < m.N) m = x; late.Remove(m); Kid(m.B, m.X, m.Y, true); if (++done > 20000) break; } }
    int nth;
    void Kid(Box b, double ox, double oy, bool now)
    {
        Style s = b.S; bool flat = s.Position == "static"; bool item = b.Up != null && (b.Up.Mode == 'f' || b.Up.Mode == 'g'); double z = s.Z != null && (!flat || item) ? s.Z.Value : 0; bool lift = !flat || s.Opacity < 1 || s.MoveX != null || s.Scale != 1 || s.Turn != 0 || s.Z != null && item; if (lift && !now && z >= 0) { late.Add(new Late { B = b, X = ox, Y = oy, Z = z, N = nth++ }); return; }
        if (s.Position == "fixed" && within != null) { Mixed(b, within.Value.X, within.Value.Y, s); return; } if (s.Position == "fixed") { Begin(new Sheaf { Key = b.N, Still = true }); Mixed(b, 0, 0, s); End(); return; }
        if (s.Position == "sticky" && b.N != null) { Begin(new Sheaf { Key = b.N, Stick = Pin(b) }); Mixed(b, ox, oy, s); End(); return; } Mixed(b, ox, oy, s);
    }
    static double[] Pin(Box b)
    {
        Box s = b.Up; double y = b.Y, x = b.X; while (s != null && !(s.N != null && s.N.Scrolls)) { y += s.Y; x += s.X; s = s.Up; } if (s == null) return null; bool top = s.N == s.N.D.Root; double view = top ? Css.Tall : s.InnerH; if (!top) { y -= s.BT; x -= s.BL; } Len t = b.S.Inset[0], u = b.S.Inset[2], l = b.S.Inset[3]; return new[] { y, b.H, t.Is ? t.Px(view) + (top ? 0 : s.PT) : double.NaN, u.Is ? u.Px(view) + (top ? 0 : s.PB) : double.NaN, b.Up.H - b.Up.BB - b.Up.PB - (b.Y + b.H + b.MB), b.Y - b.Up.BT - b.Up.PT, view, x, l.Is ? l.Px(0) : double.NaN };
    }
    public static double[] Stuck(double[] k, double sx, double sy) { double off = 0, ox = 0; if (!double.IsNaN(k[2])) { if (k[0] - sy < k[2]) off = Math.Max(0, Math.Min(k[2] - (k[0] - sy), k[4])); } else if (!double.IsNaN(k[3])) { double at = k[6] - k[3]; if (k[0] + k[1] - sy > at) off = -Math.Max(0, Math.Min(k[0] + k[1] - sy - at, k[5])); } if (!double.IsNaN(k[8]) && k[7] - sx < k[8]) ox = k[8] - (k[7] - sx); return new[] { ox, off }; }
    /* see-through, turned or made bigger: a group of its own */
    void Mixed(Box b, double ox, double oy, Style s)
    {
        double mx = s.MoveX == null ? 0 : s.MoveX.Px(b.W), my = s.MoveY == null ? 0 : s.MoveY.Px(b.H); ox += mx; oy += my; bool turn = s.Scale != 1 || s.ScaleY != 1 || s.Turn != 0; if (s.Opacity <= 0) return; if (s.Opacity < 1 || turn)
        {
            var h = new Sheaf { Key = b.N, Dim = s.Opacity }; if (turn) h.Turn = Bent(b, ox + b.X, oy + b.Y); Begin(h); Whole(b, ox, oy); End(); return;
        }
        if (s.Z != null || s.Position == "sticky" || s.Position == "fixed") Whole(b, ox, oy); else One(b, ox, oy);
    }
    /* how a box is made bigger or turned, its corner at x and y. A press and a part that asks where it is go by the same sum. */
    public static Matrix? Bent(Box b, double x, double y) { Style s = b.S; if (s.Scale == 1 && s.ScaleY == 1 && s.Turn == 0) return null; var o = Css.Split(s.Origin, ' '); double cx = x + At(o.Count > 0 ? o[0] : "50%", b.W, s), cy = y + At(o.Count > 1 ? o[1] : "50%", b.H, s); var m = Matrix.Identity; m.ScaleAt(s.Scale, s.ScaleY, cx, cy); m.RotateAt(s.Turn, cx, cy); return m; }
    static double At(string v, double of, Style s) { switch (v) { case "left": case "top": return 0; case "center": return of / 2; case "right": case "bottom": return of; } return Css.Length(v, s).Px(of); }

    void One(Box b, double ox, double oy)
    {
        double x = ox + b.X, y = oy + b.Y; Style s = b.S; if (b.Mode == 'i') { Words(b, x, y); return; } bool seen = !s.Hidden; if (seen && b.N != d.Root) Decor(b, s, x, y, b.W, b.H, b.N == d.Body && (d.Root.S.Back >> 24) == 0); Node n = b.N;
        if (b.Mode == 'r') { if (seen) Solid(b, x, y); if (seen && s.OutS != "none") Outline(s, x, y, b.W, b.H, b); return; }
        bool roll = n != null && n.Scrolls && n != d.Root, clip = roll || s.Clips && n != d.Root && !(n == d.Body && !n.Scrolls); if (clip)
        {
            Rect r = new Rect(x + b.BL, y + b.BT, b.InnerW, b.InnerH); var q = Radii(s, b.W, b.H); double rad = Math.Max(0, q[0] - Math.Max(b.BL, b.BT)); var c = Froze(new RectangleGeometry(r, rad, rad)); if (roll) { Begin(new Sheaf { Key = n, Roll = true, Clip = c, SX = n.ScrollX, SY = n.ScrollY, SV = n.ScrollV, MaxX = n.MaxX, MaxY = n.MaxY, VX = r.X, VY = r.Y, VW = r.Width, VH = r.Height, FixX = s.OverX == "hidden", FixY = s.OverY == "hidden", Bar = s.Color }); Whole2(b, x, y); End(); } else { Begin(new Sheaf { Key = n, Clip = c }); Whole2(b, x, y); End(); }
        }
        else if (n != null && n == d.Focus && Dom.Written(n))
        {
            /* words written straight onto the page: the window's own box stands where they were */
            field = new Field { N = n, R = Room(x + b.BL + b.PL, y + b.BT + b.PT, Math.Max(2, b.W - b.SideW), Math.Max(s.LineH(Lay.High(s)), b.H - b.SideH)), Text = Dom.Value(n), Family = s.Family, Size = s.Size, Line = s.LineH(Lay.High(s)), Weight = s.Weight, A = n.SelA, B = n.SelB, ValN = d.ValN, SelN = d.SelN, Many = true, Ink = Col(s.Color), Caret = Col(s.Caret != 0 ? s.Caret : s.Color), Mark = Col(0x883B82F6), Align = s.Align, Spacing = s.Spacing }; Flush(); cur.Items.Add(field); Open();
        }
        else Inside(b, x, y); if (seen && s.OutS != "none") Outline(s, x, y, b.W, b.H, b);
    }
    void Whole2(Box b, double x, double y) { var was = late; late = new List<Late>(); Inside(b, x, y); Lates(); late = was; }
    void Inside(Box b, double x, double y)
    {
        foreach (Box k in b.Kids) if (k.S.Z != null && k.S.Z < 0 && k.S.Position != "static") Kid(k, x, y, true); if (b.Abs != null) foreach (Box k in b.Abs) if (k.S.Z != null && k.S.Z < 0) Kid(k, x, y, true);
        foreach (Box k in b.Kids) if (!(k.S.Z != null && k.S.Z < 0 && k.S.Position != "static")) Kid(k, x, y, false); if (b.Abs != null) foreach (Box k in b.Abs) if (!(k.S.Z != null && k.S.Z < 0)) Kid(k, x, y, false);
    }

    /* ── words ── */
    void Words(Box b, double x, double y)
    {
        if (b.Lines == null) return; foreach (Bit t in b.Bits) if (t.K == '(' && t.B.Parts != null && !t.S.Hidden) foreach (var p in t.B.Parts) Decor(t.B, t.S, x + p[0], y + p[1], p[2] - p[0], p[3] - p[1], false);
        foreach (Line l in b.Lines) foreach (Frag f in l.F) if (f.Of.K == 't' && f.T != "" && !f.Of.S.Hidden && !(Hide != null && f.Of.N != null && f.Of.N.Up == Hide)) Say(f.T, f.Of.S, x + f.X, Math.Round(y + l.Y + l.Base + f.Y), f.W); if (b.Bits != null) foreach (Bit t in b.Bits) if (t.K == 'a') Kid(t.B, x, y, false);
    }
    void Say(string s, Style t, double x, double base0, double w)
    {
        if (t.TextShade != null) foreach (Shade h in t.TextShade) if (h.Blur < 3) Run(s, t, x + h.X, base0 + h.Y, Ink(h.C)); Brush ink = Ink(t.Color); if (t.BackClip == "text" && t.BackImg != "none") ink = Fades(t.BackImg, t, new Rect(x, base0 - t.Size, Math.Max(1, w), t.Size * 1.3)).FirstOrDefault() ?? ink; Run(s, t, x, base0, ink);
        if (t.Line != "none" && t.Line != "") { Brush u = Ink(t.Line2 != 0 ? t.Line2 : t.Color); double k = Math.Max(1, Math.Round(t.Size / 14)); if (t.Line.Contains("underline")) dc.DrawRectangle(u, null, new Rect(x, base0 + Math.Max(1, Math.Round(t.Size * .1)), w, k)); if (t.Line.Contains("line-through")) dc.DrawRectangle(u, null, new Rect(x, Math.Round(base0 - t.Size * .28), w, k)); if (t.Line.Contains("overline")) dc.DrawRectangle(u, null, new Rect(x, base0 - t.Size, w, k)); }
    }
    void Run(string s, Style t, double x, double y, Brush ink) { foreach (Glyphs r in Type.Runs(s, t)) { var q = Shape(r, t, x + r.X, y); if (q != null) dc.DrawGlyphRun(ink, q); } }
    static readonly System.Windows.Markup.XmlLanguage lang = System.Windows.Markup.XmlLanguage.GetLanguage("en-us");
    static GlyphRun Shape(Glyphs r, Style t, double x, double y) { var f = Glyph(r.F, t.Weight >= 600 && r.F.Weight < 600, t.Italic && r.F.File.IndexOf("i.ttf", StringComparison.OrdinalIgnoreCase) < 0); if (f == null || r.G.Length == 0) return null; try { return new GlyphRun(f, 0, false, t.Size, r.G, new Point(x, y), r.W, null, null, null, null, null, lang); } catch (Exception) { return null; } }

    /* ── a box's own look ── */
    static double[] Radii(Style s, double w, double h) { var r = new double[4]; for (int i = 0; i < 4; i++) r[i] = Math.Max(0, s.Radius[i].Px(Math.Min(w, h) < w && s.Radius[i].Share ? h : w)); double k = 1; if (r[0] + r[1] > w) k = Math.Min(k, w / (r[0] + r[1])); if (r[2] + r[3] > w) k = Math.Min(k, w / (r[2] + r[3])); if (r[0] + r[3] > h) k = Math.Min(k, h / (r[0] + r[3])); if (r[1] + r[2] > h) k = Math.Min(k, h / (r[1] + r[2])); if (k < 1) for (int i = 0; i < 4; i++) r[i] *= k; return r; }
    static Geometry Rounded(Rect r, double[] c)
    {
        if (c[0] == c[1] && c[1] == c[2] && c[2] == c[3]) return Froze(new RectangleGeometry(r, c[0], c[0])); var g = new StreamGeometry(); using (var o = g.Open()) { o.BeginFigure(new Point(r.X + c[0], r.Y), true, true); o.LineTo(new Point(r.Right - c[1], r.Y), true, false); if (c[1] > 0) o.ArcTo(new Point(r.Right, r.Y + c[1]), new Size(c[1], c[1]), 0, false, SweepDirection.Clockwise, true, false); o.LineTo(new Point(r.Right, r.Bottom - c[2]), true, false); if (c[2] > 0) o.ArcTo(new Point(r.Right - c[2], r.Bottom), new Size(c[2], c[2]), 0, false, SweepDirection.Clockwise, true, false); o.LineTo(new Point(r.X + c[3], r.Bottom), true, false); if (c[3] > 0) o.ArcTo(new Point(r.X, r.Bottom - c[3]), new Size(c[3], c[3]), 0, false, SweepDirection.Clockwise, true, false); o.LineTo(new Point(r.X, r.Y + c[0]), true, false); if (c[0] > 0) o.ArcTo(new Point(r.X + c[0], r.Y), new Size(c[0], c[0]), 0, false, SweepDirection.Clockwise, true, false); } return Froze(g);
    }
    static Rect Room(double x, double y, double w, double h) { return new Rect(x, y, Math.Max(0, w), Math.Max(0, h)); }
    static double[] Less(double[] c, double k) { return c.Select(v => Math.Max(0, v - k)).ToArray(); }
    void Decor(Box b, Style s, double x, double y, double w, double h, bool bare)
    {
        if (w <= 0 || h <= 0) return; bool back = !bare && s.Back >> 24 != 0, img = s.BackImg != "none" && s.BackClip != "text", edge = false; for (int i = 0; i < 4; i++) if (s.Bw(i) > 0 && s.Bc(i) >> 24 != 0) edge = true; if (!back && !img && !edge && s.Shades == null) return;
        /* on whole pixels, as a page draws its edges */
        double x1 = Math.Round(x), y1 = Math.Round(y), x2 = Math.Round(x + w), y2 = Math.Round(y + h); if (x2 <= x1) x2 = x1 + 1; if (y2 <= y1) y2 = y1 + 1; if (w >= 1) { x = x1; w = x2 - x1; } if (h >= 1) { y = y1; h = y2 - y1; } var c = Radii(s, w, h); Rect r = new Rect(x, y, w, h); bool sharp = c.All(v => v == 0), cut = s.Clip != null; if (cut) { var k = Cut(s, r); if (k == null) cut = false; else dc.PushClip(k); }
        if (s.Shades != null) for (int i = s.Shades.Length - 1; i >= 0; i--) if (!s.Shades[i].In) Shadow(s.Shades[i], r, c);
        if (back) { if (s.BackClip == "padding-box") { var q = Room(x + b.BL, y + b.BT, w - b.BL - b.BR, h - b.BT - b.BB); dc.DrawGeometry(Ink(s.Back), null, Rounded(q, Less(c, b.BL))); } else if (sharp) dc.DrawRectangle(Ink(s.Back), null, r); else dc.DrawGeometry(Ink(s.Back), null, Rounded(r, c)); }
        if (img) { var q = Room(x + b.BL, y + b.BT, w - b.BL - b.BR, h - b.BT - b.BB); foreach (Brush p in Fades(s.BackImg, s, q).AsEnumerable().Reverse()) if (p != null) dc.DrawGeometry(p, null, Rounded(r, c)); }
        if (s.Shades != null) for (int i = s.Shades.Length - 1; i >= 0; i--) if (s.Shades[i].In) Inner(s.Shades[i], Room(x + b.BL, y + b.BT, w - b.BL - b.BR, h - b.BT - b.BB), Less(c, b.BL)); if (edge) Edges(s, r, c); if (cut) dc.Pop();
    }
    static Geometry Cut(Style s, Rect r)
    {
        string v = s.Clip; int a = v.IndexOf('('); if (a < 0) return null; string f = v.Substring(0, a), t = v.Substring(a + 1).TrimEnd(')', ' '); if (f == "polygon") { var g = new StreamGeometry(); using (var o = g.Open()) { bool first = true; foreach (string p in Css.Split(t, ',')) { var q = Css.Split(p.Trim(), ' '); if (q.Count < 2) continue; var z = new Point(r.X + At(q[0], r.Width, s), r.Y + At(q[1], r.Height, s)); if (first) o.BeginFigure(z, true, true); else o.LineTo(z, true, false); first = false; } } return Froze(g); }
        if (f == "circle") { double m = Math.Min(r.Width, r.Height) / 2; return Froze(new EllipseGeometry(new Point(r.X + r.Width / 2, r.Y + r.Height / 2), m, m)); } if (f == "inset") { var q = Css.Split(t, ' '); double z = At(q[0], r.Height, s); return Froze(new RectangleGeometry(Room(r.X + z, r.Y + z, r.Width - 2 * z, r.Height - 2 * z))); } return null;
    }
    static DashStyle Dashes(string k, double w) { return k == "dashed" ? Froze(new DashStyle(new double[] { 3, 2 }, 0)) : k == "dotted" ? Froze(new DashStyle(w <= 1 ? new double[] { 1, 1 } : new double[] { 0, 2 }, 0)) : null; }
    static Pen Line(uint c, double w, string k) { var p = new Pen(Ink(c), w); var q = Dashes(k, w); if (q != null) { p.DashStyle = q; p.DashCap = k == "dotted" && w > 1 ? PenLineCap.Round : PenLineCap.Flat; } return Froze(p); }
    void Edges(Style s, Rect r, double[] c)
    {
        double a = s.Bw(0), e = s.Bw(1), f = s.Bw(2), l = s.Bw(3); bool even = a == e && e == f && f == l && s.Bc(0) == s.Bc(1) && s.Bc(1) == s.Bc(2) && s.Bc(2) == s.Bc(3) && s.BorderS[0] == s.BorderS[1] && s.BorderS[1] == s.BorderS[2] && s.BorderS[2] == s.BorderS[3];
        if (even) { if (s.Bc(0) >> 24 == 0) return; dc.DrawGeometry(null, Line(s.Bc(0), a, s.BorderS[0]), Rounded(Room(r.X + a / 2, r.Y + a / 2, r.Width - a, r.Height - a), Less(c, a / 2))); return; }
        bool round = c.Any(v => v > 0); Geometry ring = null; if (round) { var inner = Rounded(Room(r.X + l, r.Y + a, r.Width - l - e, r.Height - a - f), new[] { Math.Max(0, c[0] - Math.Max(a, l)), Math.Max(0, c[1] - Math.Max(a, e)), Math.Max(0, c[2] - Math.Max(f, e)), Math.Max(0, c[3] - Math.Max(f, l)) }); ring = Froze(new CombinedGeometry(GeometryCombineMode.Exclude, Rounded(r, c), inner)); }
        for (int i = 0; i < 4; i++)
        {
            double w = s.Bw(i); uint k = s.Bc(i); if (w <= 0 || k >> 24 == 0) continue; string st = s.BorderS[i]; if (st == "dashed" || st == "dotted") { double m = w / 2; Point p = i == 0 ? new Point(r.X, r.Y + m) : i == 1 ? new Point(r.Right - m, r.Y) : i == 2 ? new Point(r.X, r.Bottom - m) : new Point(r.X + m, r.Y), q = i == 0 ? new Point(r.Right, r.Y + m) : i == 1 ? new Point(r.Right - m, r.Bottom) : i == 2 ? new Point(r.Right, r.Bottom - m) : new Point(r.X + m, r.Bottom); dc.DrawLine(Line(k, w, st), p, q); continue; }
            if (!round && a * e == 0 && a * l == 0 && f * e == 0 && f * l == 0 || !round) { double t0 = i == 1 || i == 3 ? 0 : 0; Point[] z = Side(i, r, a, e, f, l, 0); if (z[1] == z[2] && false) t0 = 1; dc.DrawGeometry(Ink(k), null, Poly(z)); } else { double far = Math.Max(Math.Max(c[0], c[1]), Math.Max(c[2], c[3])); dc.PushClip(Poly(Side(i, r, a, e, f, l, far))); dc.DrawGeometry(Ink(k), null, ring); dc.Pop(); }
        }
    }
    static Point[] Side(int i, Rect r, double a, double e, double f, double l, double far)
    {
        /* the slanted joins between two edges; with rounded corners the cut runs on inwards */
        double A = a, E = e, F = f, L = l; if (far > 0) { double k = far / Math.Max(.5, new[] { a, e, f, l }.Where(v => v > 0).DefaultIfEmpty(1).Min()); k = Math.Min(k, 200); A = Math.Min(a * k, r.Height / 2); E = Math.Min(e * k, r.Width / 2); F = Math.Min(f * k, r.Height / 2); L = Math.Min(l * k, r.Width / 2); if (a == 0) A = 0; }
        switch (i) { case 0: return new[] { r.TopLeft, r.TopRight, new Point(r.Right - E, r.Y + A), new Point(r.X + L, r.Y + A) }; case 1: return new[] { r.TopRight, r.BottomRight, new Point(r.Right - E, r.Bottom - F), new Point(r.Right - E, r.Y + A) }; case 2: return new[] { r.BottomRight, r.BottomLeft, new Point(r.X + L, r.Bottom - F), new Point(r.Right - E, r.Bottom - F) }; default: return new[] { r.BottomLeft, r.TopLeft, new Point(r.X + L, r.Y + A), new Point(r.X + L, r.Bottom - F) }; }
    }
    static Geometry Poly(Point[] p) { var g = new StreamGeometry(); using (var o = g.Open()) { o.BeginFigure(p[0], true, true); o.PolyLineTo(p.Skip(1).ToList(), true, false); } return Froze(g); }
    void Outline(Style s, double x, double y, double w, double h, Box b) { uint c = s.OutC ?? s.Color; if (s.OutW <= 0 || c >> 24 == 0) return; double k = s.OutOff + s.OutW / 2; var r = Room(Math.Round(x) - k, Math.Round(y) - k, Math.Round(w) + 2 * k, Math.Round(h) + 2 * k); var q = Radii(s, w, h); dc.DrawGeometry(null, Line(c, s.OutW, s.OutS), Rounded(r, q.Select(v => v == 0 ? 0 : Math.Max(0, v + k)).ToArray())); }

    /* ── shadows ── soft edges as a run of colour, the corners as round ones */
    static readonly double[] soft = { 0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1 };
    static double Bell(double t) { /* how much of a blurred edge is left, t from -1 (inside) to 1 */ double v = t * 1.9; double e = 1 / (1 + .3275911 * Math.Abs(v)); double p = 1 - (((((1.061405429 * e - 1.453152027) * e) + 1.421413741) * e - .284496736) * e + .254829592) * e * Math.Exp(-v * v); return .5 * (1 - (v < 0 ? -p : p)); }
    static GradientStopCollection Soften(uint c, double from, double blur, double end) { var l = new GradientStopCollection(); Color k = Col(c); foreach (double q in soft) { double at = end - 2 * blur * (1 - q); if (at < 0) continue; double t = 2 * q - 1; l.Add(new GradientStop(System.Windows.Media.Color.FromArgb((byte)Math.Round(k.A * (q == 1 ? 0 : Bell(t))), k.R, k.G, k.B), at / end)); } return l; }
    void Shadow(Shade h, Rect r, double[] c)
    {
        if (h.C >> 24 == 0) return; Rect q = Room(r.X + h.X - h.Spread, r.Y + h.Y - h.Spread, r.Width + 2 * h.Spread, r.Height + 2 * h.Spread); if (q.Width <= 0 || q.Height <= 0) return; var k = c.Select(v => v == 0 && h.Spread <= 0 ? 0 : Math.Max(0, v + (v == 0 ? 0 : h.Spread))).ToArray(); Rect all = q; all.Inflate(h.Blur + 1, h.Blur + 1); all.Union(r); dc.PushClip(Froze(new CombinedGeometry(GeometryCombineMode.Exclude, Froze(new RectangleGeometry(all)), Rounded(r, c)))); Soft(h.C, q, k.Max(), h.Blur, k); dc.Pop();
    }
    void Soft(uint c, Rect q, double rad, double blur, double[] k)
    {
        if (blur < 1) { dc.DrawGeometry(Ink(c), null, Rounded(q, k)); return; } double b = Math.Min(blur, Math.Min(q.Width, q.Height) / 2 + blur * .5), R = Math.Max(rad, blur); R = Math.Min(R, Math.Min(q.Width, q.Height) / 2); double end = R + blur, x0 = q.X + R, x1 = q.Right - R, y0 = q.Y + R, y1 = q.Bottom - R; /* a small box is never solid in its middle */ double dim = Math.Min(1, (Math.Min(q.Width, q.Height) / 2) / (blur * .9)); if (dim < 1) c = (uint)(Math.Round((c >> 24) * Math.Max(.25, dim)) * 16777216) | c & 0xFFFFFF;
        var stops = Froze(Soften(c, 0, blur, end)); Brush mid = Ink(c); if (x1 > x0 && y1 > y0) dc.DrawRectangle(mid, null, new Rect(x0, y0, x1 - x0, y1 - y0));
        Action<Rect, Point, Point> side = (z, p, e) => { if (z.Width <= 0 || z.Height <= 0) return; dc.DrawRectangle(Froze(new LinearGradientBrush(stops, p, e) { MappingMode = BrushMappingMode.Absolute }), null, z); };
        side(new Rect(x0, y0 - end, Math.Max(0, x1 - x0), end), new Point(0, y0), new Point(0, y0 - end)); side(new Rect(x0, y1, Math.Max(0, x1 - x0), end), new Point(0, y1), new Point(0, y1 + end)); side(new Rect(x0 - end, y0, end, Math.Max(0, y1 - y0)), new Point(x0, 0), new Point(x0 - end, 0)); side(new Rect(x1, y0, end, Math.Max(0, y1 - y0)), new Point(x1, 0), new Point(x1 + end, 0));
        Action<double, double, double, double> corner = (cx, cy, x, y) => dc.DrawRectangle(Froze(new RadialGradientBrush(stops) { MappingMode = BrushMappingMode.Absolute, Center = new Point(cx, cy), GradientOrigin = new Point(cx, cy), RadiusX = end, RadiusY = end }), null, new Rect(x, y, end, end)); corner(x0, y0, x0 - end, y0 - end); corner(x1, y0, x1, y0 - end); corner(x0, y1, x0 - end, y1); corner(x1, y1, x1, y1);
    }
    void Inner(Shade h, Rect r, double[] c)
    {
        if (h.C >> 24 == 0 || r.Width <= 0 || r.Height <= 0) return; Rect q = Room(r.X + h.X + h.Spread, r.Y + h.Y + h.Spread, r.Width - 2 * h.Spread, r.Height - 2 * h.Spread); if (h.Blur < 1) { if (c.All(v => v == 0)) { /* a hairline of light along one edge, mostly */ Brush k = Ink(h.C); if (h.X == 0 && h.Spread == 0) { dc.DrawRectangle(k, null, h.Y > 0 ? new Rect(r.X, r.Y, r.Width, Math.Min(h.Y, r.Height)) : new Rect(r.X, Math.Max(r.Y, r.Bottom + h.Y), r.Width, Math.Min(-h.Y, r.Height))); return; } } dc.DrawGeometry(Ink(h.C), null, Froze(new CombinedGeometry(GeometryCombineMode.Exclude, Rounded(r, c), Rounded(q, Less(c, h.Spread))))); return; }
        dc.PushClip(Rounded(r, c)); double b = h.Blur; Color col = Col(h.C); var l = new GradientStopCollection(); foreach (double z in soft) l.Add(new GradientStop(System.Windows.Media.Color.FromArgb((byte)Math.Round(col.A * Bell(2 * z - 1)), col.R, col.G, col.B), z)); l.Freeze(); Action<Rect, Point, Point> side = (z, p, e) => { if (z.Width > 0 && z.Height > 0) dc.DrawRectangle(Froze(new LinearGradientBrush(l, p, e) { MappingMode = BrushMappingMode.Absolute }), null, z); }; side(Room(r.X, r.Y, r.Width, q.Y + b - r.Y), new Point(0, q.Y - b), new Point(0, q.Y + b)); side(Room(r.X, q.Bottom - b, r.Width, r.Bottom - q.Bottom + b), new Point(0, q.Bottom + b), new Point(0, q.Bottom - b)); side(Room(r.X, r.Y, q.X + b - r.X, r.Height), new Point(q.X - b, 0), new Point(q.X + b, 0)); side(Room(q.Right - b, r.Y, r.Right - q.Right + b, r.Height), new Point(q.Right + b, 0), new Point(q.Right - b, 0)); dc.Pop();
    }

    /* ── runs of colour, as a background asks ── */
    List<Brush> Fades(string v, Style s, Rect r)
    {
        var l = new List<Brush>(); var im = Css.Split(v, ','); var sz = Css.Split(s.BackSize, ','); var at = Css.Split(s.BackAt, ','); var rep = Css.Split(s.BackRep, ','); if (r.Width <= 0 || r.Height <= 0) return l;
        for (int i = 0; i < im.Count; i++)
        {
            string m = im[i].Trim(); if (m == "none") { l.Add(null); continue; } string size = sz[i % sz.Count].Trim(), rp = rep[i % rep.Count].Trim(); double w = r.Width, h = r.Height; ImageSource pic = null; if (m.StartsWith("url(")) { pic = Picture(m.Substring(4).TrimEnd(')').Trim('"', '\'')); if (pic == null) { l.Add(null); continue; } w = pic.Width; h = pic.Height; } double ow = w, oh = h;
            if (size == "cover" || size == "contain") { double k = size == "cover" ? Math.Max(r.Width / ow, r.Height / oh) : Math.Min(r.Width / ow, r.Height / oh); w = ow * k; h = oh * k; } else if (size != "auto") { var p = Css.Split(size, ' '); w = p[0] == "auto" ? w : Css.Length(p[0], s).Px(r.Width); h = p.Count < 2 || p[1] == "auto" ? (pic != null ? w * oh / ow : p.Count < 2 ? r.Height : h) : Css.Length(p[1], s).Px(r.Height); } if (w <= 0 || h <= 0) { l.Add(null); continue; }
            var o = Css.Split(at[i % at.Count].Trim(), ' '); if (o.Count == 2 && (o[0] == "top" || o[0] == "bottom" || o[1] == "left" || o[1] == "right")) o.Reverse(); double x = r.X + Place(o.Count > 0 ? o[0] : "0%", r.Width - w, s), y = r.Y + Place(o.Count > 1 ? o[1] : o.Count > 0 && (o[0] == "top" || o[0] == "bottom") ? o[0] : o.Count == 1 ? "50%" : "0%", r.Height - h, s); bool whole = w >= r.Width && h >= r.Height; Brush b;
            if (pic != null) b = new ImageBrush(pic) { ViewportUnits = BrushMappingMode.Absolute, Viewport = new Rect(x, y, w, h), TileMode = rp.StartsWith("no-repeat") ? TileMode.None : TileMode.Tile, Stretch = Stretch.Fill }; else { b = Fade(m, s, whole ? new Rect(x, y, w, h) : new Rect(0, 0, w, h)); if (b != null && !whole) { var gd = new GeometryDrawing(Froze(b), null, Froze(new RectangleGeometry(new Rect(0, 0, w, h)))); b = new DrawingBrush(Froze(gd)) { ViewportUnits = BrushMappingMode.Absolute, Viewport = new Rect(x, y, w, h), ViewboxUnits = BrushMappingMode.Absolute, Viewbox = new Rect(0, 0, w, h), TileMode = rp.StartsWith("no-repeat") ? TileMode.None : TileMode.Tile, Stretch = Stretch.Fill }; } } l.Add(b == null ? null : Froze(b));
        }
        return l;
    }
    static double Place(string v, double free, Style s) { switch (v) { case "left": case "top": return 0; case "center": return free / 2; case "right": case "bottom": return free; } return Css.Length(v, s).Px(free); }
    static Brush Fade(string m, Style s, Rect r)
    {
        int a = m.IndexOf('('); if (a < 0) return null; string f = m.Substring(0, a), t = m.Substring(a + 1, m.LastIndexOf(')') - a - 1); var p = Css.Split(t, ',').Select(x => x.Trim()).ToList(); if (p.Count == 0) return null; bool again = f.StartsWith("repeating-"); if (again) f = f.Substring(10); double cx = r.X + r.Width / 2, cy = r.Y + r.Height / 2;
        if (f == "linear-gradient")
        {
            double turn = 180; string h = p[0]; if (h.StartsWith("to ")) { p.RemoveAt(0); bool u = h.Contains("top"), dn = h.Contains("bottom"), lf = h.Contains("left"), rt = h.Contains("right"); double k = Math.Atan2(r.Width, r.Height) * 180 / Math.PI; k = 90 - (90 - Math.Atan2(r.Height, r.Width) * 180 / Math.PI); turn = u && rt ? 90 - (90 - k) : u && lf ? 360 - k : dn && rt ? 180 - k : dn && lf ? 180 + k : u ? 0 : rt ? 90 : lf ? 270 : 180; } else { double q; if (h.EndsWith("deg") && Css.IsNum(h.Substring(0, h.Length - 3), out q)) { turn = q; p.RemoveAt(0); } else if (h.EndsWith("turn") && Css.IsNum(h.Substring(0, h.Length - 4), out q)) { turn = q * 360; p.RemoveAt(0); } }
            double z = turn * Math.PI / 180, dx = Math.Sin(z), dy = -Math.Cos(z), len = Math.Abs(r.Width * dx) + Math.Abs(r.Height * dy); var st = Stops(p, s, len, ref len, again); Point from = new Point(cx - dx * Full(r, dx, dy) / 2, cy - dy * Full(r, dx, dy) / 2), to = new Point(from.X + dx * len, from.Y + dy * len); return new LinearGradientBrush(st, from, to) { MappingMode = BrushMappingMode.Absolute, SpreadMethod = again ? GradientSpreadMethod.Repeat : GradientSpreadMethod.Pad };
        }
        if (f == "radial-gradient")
        {
            string h = p[0]; double rx = double.NaN, ry = double.NaN; bool circle = false; string ext = "farthest-corner"; if (Css.Color(Css.Split(h, ' ')[0], 0) == null) { p.RemoveAt(0); int q = h.IndexOf("at "); string shape = q >= 0 ? h.Substring(0, q).Trim() : h; if (q >= 0) { var o = Css.Split(h.Substring(q + 3).Trim(), ' '); if (o.Count == 2 && (o[0] == "top" || o[0] == "bottom")) o.Reverse(); if (o.Count == 1 && (o[0] == "top" || o[0] == "bottom")) o.Insert(0, "50%"); cx = r.X + At(o[0], r.Width, s); cy = r.Y + At(o.Count > 1 ? o[1] : "50%", r.Height, s); } var n = new List<double>(); foreach (string w in Css.Split(shape, ' ')) if (w == "circle") circle = true; else if (w == "ellipse" || w == "") { } else if (w.StartsWith("farthest") || w.StartsWith("closest")) ext = w; else n.Add(Css.Length(w, s).Px(n.Count == 0 ? r.Width : r.Height)); if (n.Count > 0) { rx = n[0]; ry = n.Count > 1 ? n[1] : n[0]; } }
            if (double.IsNaN(rx)) { double fx = Math.Max(cx - r.X, r.Right - cx), fy = Math.Max(cy - r.Y, r.Bottom - cy), nx = Math.Min(cx - r.X, r.Right - cx), ny = Math.Min(cy - r.Y, r.Bottom - cy); if (circle) rx = ry = ext == "closest-side" ? Math.Min(nx, ny) : ext == "farthest-side" ? Math.Max(fx, fy) : Math.Sqrt(fx * fx + fy * fy); else if (ext == "closest-side") { rx = nx; ry = ny; } else if (ext == "farthest-side") { rx = fx; ry = fy; } else { rx = fx * Math.Sqrt(2); ry = fy * Math.Sqrt(2); } } if (rx <= 0) rx = .01; if (ry <= 0) ry = .01; double len = rx, was = rx; var st = Stops(p, s, rx, ref len, again); return new RadialGradientBrush(st) { MappingMode = BrushMappingMode.Absolute, Center = new Point(cx, cy), GradientOrigin = new Point(cx, cy), RadiusX = len, RadiusY = ry * len / was, SpreadMethod = again ? GradientSpreadMethod.Repeat : GradientSpreadMethod.Pad };
        }
        if (f == "conic-gradient") { double n = 1; var st = Stops(p.Where(x => !x.StartsWith("from ") && !x.StartsWith("at ")).ToList(), s, 1, ref n, false); return st.Count > 0 ? new SolidColorBrush(st[0].Color) : null; } return null;
    }
    static double Full(Rect r, double dx, double dy) { return Math.Abs(r.Width * dx) + Math.Abs(r.Height * dy); }
    static GradientStopCollection Stops(List<string> p, Style s, double of, ref double len, bool again)
    {
        var c = new List<uint>(); var at = new List<double>(); foreach (string x in p) { var q = Css.Split(x, ' '); uint? k = Css.Color(q[0], s.Color); if (k == null) { continue; } if (q.Count < 2) { c.Add(k.Value); at.Add(double.NaN); } else for (int i = 1; i < q.Count; i++) { c.Add(k.Value); at.Add(Css.Length(q[i], s).Px(of)); } } var l = new GradientStopCollection(); if (c.Count == 0) return l; if (double.IsNaN(at[0])) at[0] = 0; if (double.IsNaN(at[at.Count - 1])) at[at.Count - 1] = of; for (int i = 1; i < at.Count; i++) if (double.IsNaN(at[i])) { int j = i; while (double.IsNaN(at[j])) j++; double a = at[i - 1], step = (at[j] - a) / (j - i + 1); for (int k = i; k < j; k++) at[k] = a + step * (k - i + 1); } for (int i = 1; i < at.Count; i++) at[i] = Math.Max(at[i], at[i - 1]);
        if (again) len = Math.Max(.01, at[at.Count - 1]); double end = Math.Max(.0001, len); for (int i = 0; i < c.Count; i++) { uint k = c[i]; if (k >> 24 == 0) { /* clear, but in its neighbour's colour, so nothing greys on the way */ if (i > 0 && c[i - 1] >> 24 != 0) l.Add(new GradientStop(Col(c[i - 1] & 0xFFFFFF), at[i] / end)); if (i + 1 < c.Count && c[i + 1] >> 24 != 0) k = c[i + 1] & 0xFFFFFF; else if (i > 0 && c[i - 1] >> 24 != 0) continue; } l.Add(new GradientStop(Col(k), at[i] / end)); } return l;
    }

    /* ── pictures ── */
    static readonly Dictionary<string, ImageSource> pics = new Dictionary<string, ImageSource>(); public string Folder = "";
    public ImageSource Picture(string src)
    {
        if (string.IsNullOrEmpty(src)) return null; ImageSource p; bool card = src.StartsWith("data:image/svg") && src.IndexOf("foreignObject", StringComparison.Ordinal) > 0; string k = card ? "" : src.Length > 200 ? src.Length + "|" + src.Substring(0, 60) + src.Substring(src.Length - 100) : Folder + src; if (!card && pics.TryGetValue(k, out p)) return p; if (pics.Count > 120) pics.Clear(); p = null; try { byte[] b = Pic.Bytes(src); if (b != null && src.StartsWith("data:image/svg")) p = Froze(new DrawingImage(Vector(Encoding.UTF8.GetString(b)))); else { if (b == null && src.IndexOf(':') < 0) { string f = Path.Combine(Folder, src.Split('?')[0]); if (File.Exists(f)) b = File.ReadAllBytes(f); } if (b != null) { var m = new BitmapImage(); m.BeginInit(); m.CacheOption = BitmapCacheOption.OnLoad; m.StreamSource = new MemoryStream(b); m.EndInit(); p = Froze(m); } } } catch (Exception) { p = null; } if (card) return p; return pics[k] = p;
    }
    Drawing Vector(string xml) { var top = new Node(d, "#", d.Element); Html.Fill(d, top, xml, true); var n = top.All().FirstOrDefault(x => x.Tag == "svg"); var o = new DrawingGroup(); if (n == null) return o; double w = Hand.Of(n, "width", 24), h = Hand.Of(n, "height", 24); var was = dc; string had = leaf; int at = xml.IndexOf("<foreignObject", StringComparison.Ordinal), to = xml.LastIndexOf("</foreignObject", StringComparison.Ordinal); if (at >= 0) at = xml.IndexOf('>', at) + 1; leaf = at > 0 && to > at ? xml.Substring(at, to - at) : null; try { using (dc = o.Open()) { var all = Froze(new RectangleGeometry(new Rect(0, 0, w, h))); dc.PushClip(all); dc.DrawGeometry(Brushes.Transparent, null, all); /* its size is the size it says, not the size of its ink */ Svg(n, 0, 0, w, h, new Style()); dc.Pop(); } } finally { dc = was; leaf = had; } return Froze(o); }
    /* a card inside an SVG, the way IO.shot makes a picture: laid out on its own sheet with the page's theme, and drawn here */
    void Leaf(Rect r, double vw, double vh)
    {
        if (leaf == null || d.Leaf == null || r.Width <= 0 || r.Height <= 0) return; double w = Css.Wide, h = Css.Tall, rem = Css.Rem; Dom was = d; var in0 = within; bool f0 = flat; var l0 = late; try
        {
            Inner i = d.Leaf(leaf, vw, vh); Css.Wide = vw; Css.Tall = vh; Css.Rem = i.D.Root.S.Size; d = i.D; flat = true; within = r; dc.PushClip(Froze(new RectangleGeometry(r))); foreach (Node k in i.D.Body.Kids) if (k.B != null) Whole(k.B, r.X, r.Y); dc.Pop();
        } finally { d = was; flat = f0; within = in0; late = l0; Css.Wide = w; Css.Tall = h; Css.Rem = rem; }
    }

    Rect? within;
    void Within(Inner i, Rect r, double round)
    {
        Dom was = d; double w = Css.Wide, h = Css.Tall, rem = Css.Rem; var f = field; d = i.D; Css.Wide = r.Width; Css.Tall = r.Height; Css.Rem = d.Root.S.Size; Node n = d.Root; try
        {
            Begin(new Sheaf { Key = n, Roll = true, Clip = Froze(new RectangleGeometry(r, round, round)), SX = n.ScrollX, SY = n.ScrollY, SV = n.ScrollV, MaxX = n.MaxX, MaxY = n.MaxY, VX = r.X, VY = r.Y, VW = r.Width, VH = r.Height, Bar = n.S.Color }); uint bg = Ground; if (bg >> 24 != 0) dc.DrawRectangle(Ink(bg), null, new Rect(r.X, r.Y, Math.Max(r.Width, n.B.W), Math.Max(r.Height + n.MaxY, n.B.H))); within = r; Whole(n.B, r.X, r.Y); End();
        } finally { within = null; d = was; field = f; Css.Wide = w; Css.Tall = h; Css.Rem = rem; }
    }
    /* ── what is not words ── */
    void Solid(Box b, double x, double y)
    {
        Node n = b.N; Style s = b.S; double cx = x + b.BL + b.PL, cy = y + b.BT + b.PT, cw = Math.Max(0, b.W - b.SideW), ch = Math.Max(0, b.H - b.SideH); switch (n.Tag)
        {
            case "iframe": if (n.In != null && n.In.D.Root.B != null) Within(n.In, new Rect(cx, cy, cw, ch), Radii(s, b.W, b.H)[0]); break;
            case "svg": Svg(n, cx, cy, cw, ch, s); break; case "canvas": if (n.Canvas != null && n.Canvas.Inks.Count > 0) Canvas(n, cx, cy, cw, ch); break;
            case "img": { var p = Picture(n.Get("src")); if (p == null || cw <= 0 || ch <= 0) break; Rect r = new Rect(cx, cy, cw, ch); double k = s.Fit == "cover" ? Math.Max(cw / p.Width, ch / p.Height) : s.Fit == "contain" || s.Fit == "scale-down" ? Math.Min(cw / p.Width, ch / p.Height) : 0; Rect z = k == 0 ? r : new Rect(cx + (cw - p.Width * k) / 2, cy + (ch - p.Height * k) / 2, p.Width * k, p.Height * k); var q = Radii(s, b.W, b.H); dc.PushClip(Rounded(r, Less(q, b.BL))); dc.DrawImage(p, z); dc.Pop(); break; }
            case "input": case "textarea": Input(b, n, s, x, y, cx, cy, cw, ch); break;
            case "select": { string v = Dom.Value(n); Node o = n.All().FirstOrDefault(z => z.Tag == "option" && (z.Get("value") ?? z.Words.Trim()) == v); double lh = Lay.High(s); var f = Type.Of(s); dc.PushClip(Froze(new RectangleGeometry(Room(cx, y, cw - 16, b.H)))); Run(o == null ? v : o.Words.Trim(), s, cx, Math.Round(cy + (ch - lh) / 2 + f.Up * s.Size), Ink(s.Color)); dc.Pop(); double ax = x + b.W - Math.Max(b.PR, 8) - 5, ay = y + b.H / 2; var p = new Pen(Ink(s.Color), 1.5) { StartLineCap = PenLineCap.Round, EndLineCap = PenLineCap.Round }; p.Freeze(); if (s.BackImg == "none") { dc.DrawLine(p, new Point(ax - 4, ay - 2), new Point(ax, ay + 2)); dc.DrawLine(p, new Point(ax, ay + 2), new Point(ax + 4, ay - 2)); } break; }
            case "progress": { double m = Hand.Of(n, "max", 1), v = Hand.Of(n, "value", 0); dc.DrawRectangle(Ink(0x33888888), null, new Rect(cx, cy, cw, ch)); dc.DrawRectangle(Ink(s.Accent != 0 ? s.Accent : 0xFF3399FF), null, Room(cx, cy, cw * Math.Min(1, v / m), ch)); break; }
        }
    }
    static readonly HashSet<string> plain = new HashSet<string> { "checkbox", "radio", "range", "color", "file", "hidden", "submit", "button" };
    void Input(Box b, Node n, Style s, double x, double y, double cx, double cy, double cw, double ch)
    {
        string t = n.Tag == "textarea" ? "textarea" : n.Get("type") ?? "text", v = Dom.Value(n) ?? ""; uint acc = s.Accent != 0 ? s.Accent : 0xFF3B82F6;
        if (t == "checkbox" || t == "radio") { double w = Math.Min(b.W, b.H); Rect r = new Rect(x + (b.W - w) / 2 + .5, y + (b.H - w) / 2 + .5, w - 1, w - 1); double k = t == "radio" ? w / 2 : 2.5; if (n.Checked) { dc.DrawRoundedRectangle(Ink(acc), null, r, k, k); if (t == "radio") dc.DrawEllipse(Ink(0xFFFFFFFF), null, new Point(r.X + r.Width / 2, r.Y + r.Height / 2), w * .2, w * .2); else { var p = new Pen(Ink(Dark(acc) ? 0xFFFFFFFF : 0xFF000000), Math.Max(1.5, w * .12)); p.Freeze(); dc.DrawLine(p, new Point(r.X + w * .22, r.Y + w * .5), new Point(r.X + w * .42, r.Y + w * .7)); dc.DrawLine(p, new Point(r.X + w * .42, r.Y + w * .7), new Point(r.X + w * .76, r.Y + w * .28)); } } else dc.DrawRoundedRectangle(null, Line(0xFF767676, 1, "solid"), r, k, k); return; }
        if (t == "range") { double lo = Hand.Of(n, "min", 0), hi = Hand.Of(n, "max", 100), k = hi > lo ? Math.Max(0, Math.Min(1, (Dom.Num(v == "" ? ((lo + hi) / 2).ToString(CultureInfo.InvariantCulture) : v) - lo) / (hi - lo))) : 0, my = cy + ch / 2, px = cx + 8 + k * (cw - 16); dc.DrawRoundedRectangle(Ink(0x55888888), null, Room(cx, my - 3, cw, 6), 3, 3); dc.DrawRoundedRectangle(Ink(acc), null, Room(cx, my - 3, px - cx, 6), 3, 3); dc.DrawEllipse(Ink(acc), null, new Point(px, my), 8, 8); return; }
        if (t == "color") { dc.DrawRoundedRectangle(Ink(Css.Color(v, 0) ?? 0xFF000000), Line(0xFF767676, 1, "solid"), Room(cx + 2.5, cy + 2.5, cw - 5, ch - 5), 2, 2); return; }
        string show = t == "date" ? Day(v) : t == "password" ? new string('\u2022', v.Length) : t == "file" ? "Choose file" : v; bool many = t == "textarea"; double line = s.LineH(Lay.High(s)); var f = Type.Of(s); double up = f.Up * s.Size, lh = (f.Up + f.Down) * s.Size, by = many ? cy : cy + (ch - line) / 2;
        if (d.Focus == n && t != "date" && t != "file" && t != "button" && t != "submit") { field = new Field { N = n, R = Room(cx, many ? cy : cy, cw, ch), Text = v, Family = s.Family, Size = s.Size, Line = line, Weight = s.Weight, A = n.SelA, B = n.SelB, ValN = d.ValN, SelN = d.SelN, Many = many, Secret = t == "password", Fixed = n.Has("readonly") || n.Has("disabled"), Ink = Col(s.Color), Caret = Col(s.Caret != 0 ? s.Caret : s.Color), Mark = Col(0x883B82F6), Align = s.Align, Spacing = s.Spacing }; if (n.Has("maxlength")) field.Room = Hand.Of(n, "maxlength", 0); string ls = n.Get("list"); Node dl = ls == null ? null : d.Doc.All().FirstOrDefault(q => q.Tag == "datalist" && q.Get("id") == ls); if (dl != null) field.Hints = dl.All().Where(q => q.Tag == "option").Select(q => q.Get("value") ?? q.Words.Trim()).Where(q => q != "").Distinct().ToList(); Flush(); cur.Items.Add(field); Open(); if (v != "") return; }
        Style w0 = s; if (show == "") { show = n.Get("placeholder") ?? ""; if (n.Hint != null) w0 = n.Hint; else { w0 = null; } } if (show == "") return; uint ink = w0 == null ? s.Color & 0xFFFFFF | 0x8C000000 : w0.Color; if (w0 == null) w0 = s; dc.PushClip(Froze(new RectangleGeometry(many ? Room(cx, cy, cw, ch) : Room(cx, y, cw, b.H)))); int at = 0; foreach (string one in many ? Wrap(show, w0, cw) : new List<string> { show.Replace('\n', ' ') }) { double w = s.Align == "center" || s.Align == "end" ? Type.Wide(one, w0) : 0, tx = s.Align == "center" ? cx + (cw - w) / 2 : s.Align == "end" ? cx + cw - w : cx; Run(one, w0, tx, Math.Round(by + at++ * line + (line - lh) / 2 + up), Ink(ink)); if (at * line > ch + line) break; } dc.Pop();
    }
    static bool Dark(uint c) { return ((c >> 16 & 255) * .299 + (c >> 8 & 255) * .587 + (c & 255) * .114) < 150; }
    static string Day(string v) { DateTime t; return DateTime.TryParseExact(v, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out t) ? t.ToString("MM/dd/yyyy", CultureInfo.InvariantCulture) : "mm/dd/yyyy"; }
    public static List<string> Wrap(string s, Style t, double w)
    {
        var l = new List<string>(); foreach (string para in s.Replace("\r", "").Split('\n')) { string at = ""; foreach (string word in System.Text.RegularExpressions.Regex.Split(para, "(?<= )")) { string z = at + word; if (at != "" && Type.Wide(z.TrimEnd(), t) > w) { l.Add(at.TrimEnd()); z = word; } while (Type.Wide(z.TrimEnd(), t) > w && z.Length > 1) { int k = z.Length - 1; while (k > 1 && Type.Wide(z.Substring(0, k), t) > w) k--; l.Add(z.Substring(0, k)); z = z.Substring(k); } at = z; } l.Add(at); } return l;
    }

    /* ── drawings written in the page ── */
    static Geometry Shape(Road r, bool odd) { var g = new StreamGeometry { FillRule = odd ? FillRule.EvenOdd : FillRule.Nonzero }; using (var o = g.Open()) { var l = r.P; int i = 0; bool open = false; int shut; while (i < l.Count) { int op = (int)l[i++]; if (op == 0) { shut = i + 2; int k = shut; while (k < l.Count && l[k] != 0 && l[k] != 3) k += l[k] == 2 ? 7 : 3; o.BeginFigure(new Point(l[i], l[i + 1]), true, k < l.Count && l[k] == 3); open = true; i += 2; } else if (op == 1) { if (open) o.LineTo(new Point(l[i], l[i + 1]), true, true); i += 2; } else if (op == 2) { if (open) o.BezierTo(new Point(l[i], l[i + 1]), new Point(l[i + 2], l[i + 3]), new Point(l[i + 4], l[i + 5]), true, true); i += 6; } } } return Froze(g); }
    static PenLineCap Cap(string s) { return s == "round" ? PenLineCap.Round : s == "square" ? PenLineCap.Square : PenLineCap.Flat; } static PenLineJoin Join(string s) { return s == "round" ? PenLineJoin.Round : s == "bevel" ? PenLineJoin.Bevel : PenLineJoin.Miter; }
    static readonly System.Runtime.CompilerServices.ConditionalWeakTable<Road, Geometry> shapes = new System.Runtime.CompilerServices.ConditionalWeakTable<Road, Geometry>();
    static MatrixTransform Turned(Mat m) { return Froze(new MatrixTransform(m.A, m.B, m.C, m.D, m.E, m.F)); }
    void Svg(Node n, double x, double y, double w, double h, Style s)
    {
        if (w <= 0 || h <= 0) return; double sx = 1, sy = 1, tx = x, ty = y; var v = Road.Nums(n.Get("viewBox") ?? ""); if (v.Count == 4 && v[2] > 0 && v[3] > 0) { sx = w / v[2]; sy = h / v[3]; string p = n.Get("preserveAspectRatio") ?? ""; if (!p.StartsWith("none")) { sx = sy = p.EndsWith("slice") ? Math.Max(sx, sy) : Math.Min(sx, sy); double fx = w - v[2] * sx, fy = h - v[3] * sy; tx += p.StartsWith("xMin") ? 0 : p.StartsWith("xMax") ? fx : fx / 2; ty += p.Contains("YMin") ? 0 : p.Contains("YMax") ? fy : fy / 2; } tx -= v[0] * sx; ty -= v[1] * sy; }
        bool clip = s.Clips || s.OverX != "visible" || !(s.OverY == "visible" && n.S != null); if (clip) dc.PushClip(Froze(new RectangleGeometry(new Rect(x, y, w, h)))); dc.PushTransform(Froze(new MatrixTransform(sx, 0, 0, sy, tx, ty))); foreach (Node k in n.Kids) Mark(k, n, v.Count == 4 ? v[2] : w, v.Count == 4 ? v[3] : h, s); dc.Pop(); if (clip) dc.Pop();
    }
    Brush Paints(string v, Style s, double a, Node top, Geometry g)
    {
        if (v == null || v == "none") return null; if (v.StartsWith("url(")) { string id = v.Substring(4).TrimEnd(')').Trim('"', '\'', '#', ' '); int q = v.IndexOf(')'); if (q > 0) id = v.Substring(4, q - 4).Trim('"', '\'', '#', ' '); Node f = top.All().FirstOrDefault(x => x.Get("id") == id) ?? d.Id(id); if (f == null) return null; bool user = f.Get("gradientUnits") == "userSpaceOnUse"; var st = new GradientStopCollection(); foreach (Node k in f.All()) if (k.Tag == "stop") { string c = k.Get("stop-color") ?? k.Inked("stop-color"), o = k.Get("stop-opacity") ?? k.Inked("stop-opacity"), at = k.Get("offset") ?? "0"; uint u = Css.Color(Solve(c, k.S ?? s), s.Color) ?? 0xFF000000; double z; if (o != "" && o != null && Css.IsNum(o, out z)) u = (uint)(Math.Round((u >> 24) * z) * 16777216) | u & 0xFFFFFF; double p = at.EndsWith("%") ? Dom.Num(at.TrimEnd('%')) / 100 : Dom.Num(at); st.Add(new GradientStop(Col(u), p)); } Func<string, double, double> val = (k, or) => { string t = f.Get(k); return t == null ? or : t.EndsWith("%") ? Dom.Num(t.TrimEnd('%')) / 100 : Dom.Num(t); }; GradientBrush b; if (f.Tag == "radialGradient") { double r = val("r", .5); b = new RadialGradientBrush(st) { Center = new Point(val("cx", .5), val("cy", .5)), GradientOrigin = new Point(val("fx", val("cx", .5)), val("fy", val("cy", .5))), RadiusX = r, RadiusY = r }; } else b = new LinearGradientBrush(st, new Point(val("x1", 0), val("y1", 0)), new Point(val("x2", 1), val("y2", 0))); b.MappingMode = user ? BrushMappingMode.Absolute : BrushMappingMode.RelativeToBoundingBox; if (a < 1) b.Opacity = a; return Froze(b); }
        uint? col = Css.Color(v, s.Color); if (col == null) return null; uint e = col.Value; if (a < 1) e = (uint)(Math.Round((e >> 24) * Math.Max(0, a)) * 16777216) | e & 0xFFFFFF; return e >> 24 == 0 ? null : Ink(e);
    }
    static string Solve(string v, Style s) { if (v == null) return ""; int k; for (int guard = 0; guard < 9 && (k = v.LastIndexOf("var(")) >= 0; guard++) { int e = v.IndexOf(')', k); if (e < 0) break; var p = Css.Split(v.Substring(k + 4, e - k - 4), ','); string z; v = v.Substring(0, k) + (s.Vars != null && s.Vars.TryGetValue(p[0].Trim(), out z) ? z : p.Count > 1 ? p[1].Trim() : "") + v.Substring(e + 1); } return v.Trim(); }
    void Mark(Node n, Node top, double vw, double vh, Style up)
    {
        if (n.Tag == null || n.Tag == "defs" || n.Tag == "title" || n.Tag == "clipPath" || n.Tag == "linearGradient" || n.Tag == "radialGradient" || n.Tag == "mask" || n.Tag == "symbol" || n.Tag == "style" || n.Tag == "filter") return; Style s = n.S; if (s == null) { s = Bare(n, up); } if (s.Display == "none" || s.Opacity <= 0) return; int pops = 0; string tr = n.Get("transform"); if (tr != null) { dc.PushTransform(Turned(Mat.Read(tr))); pops++; }
        if (s.MoveX != null || s.MoveY != null) { dc.PushTransform(Froze(new TranslateTransform(s.MoveX == null ? 0 : s.MoveX.Px(0), s.MoveY == null ? 0 : s.MoveY.Px(0)))); pops++; } if (s.Opacity < 1) { dc.PushOpacity(s.Opacity); pops++; } string cp = n.Get("clip-path") ?? s.Clip; if (cp != null && cp.StartsWith("url(")) { string id = cp.Substring(4).TrimEnd(')').Trim('"', '\'', '#'); Node c = top.All().FirstOrDefault(x => x.Get("id") == id) ?? d.Id(id); if (c != null) { var all = new GeometryGroup { FillRule = FillRule.Nonzero }; foreach (Node k in c.All()) { var g0 = Figure(k, vw, vh, s); if (g0 != null) all.Children.Add(g0); } dc.PushClip(Froze(all)); pops++; } }
        Func<string, double, double, double> num = (k, of, or) => { string t = n.Get(k); return t == null ? or : t.EndsWith("%") ? Dom.Num(t.TrimEnd('%')) / 100 * of : Dom.Num(t.EndsWith("px") ? t.Substring(0, t.Length - 2) : t); };
        switch (n.Tag)
        {
            case "foreignObject": Leaf(new Rect(num("x", vw, 0), num("y", vh, 0), num("width", vw, 0), num("height", vh, 0)), vw, vh); break;
            case "g": case "a": case "svg": foreach (Node k in n.Kids) Mark(k, top, vw, vh, s); break;
            case "use": { string id = (n.Get("href") ?? n.Get("xlink:href") ?? "").TrimStart('#'); Node u = top.All().FirstOrDefault(z => z.Get("id") == id) ?? d.Id(id); if (u == null) break; dc.PushTransform(Froze(new TranslateTransform(num("x", vw, 0), num("y", vh, 0)))); if (u.Tag == "symbol") foreach (Node k in u.Kids) Mark(k, top, vw, vh, s); else Mark(u, top, vw, vh, s); dc.Pop(); break; }
            case "text": if (!s.Hidden) Lettering(n, s, num("x", vw, 0) + num("dx", vw, 0), num("y", vh, 0) + num("dy", vh, 0), vw, vh, top); break; case "image": { var p = Picture(n.Get("href") ?? n.Get("xlink:href")); if (p != null) dc.DrawImage(p, new Rect(num("x", vw, 0), num("y", vh, 0), num("width", vw, p.Width), num("height", vh, p.Height))); break; }
            default: { var g1 = Figure(n, vw, vh, s); if (g1 == null || s.Hidden) break; Brush f = n.Tag == "line" ? null : Paints(s.Fill, s, s.FillA, top, g1), k = Paints(s.Stroke, s, s.StrokeA, top, g1); Pen pen = null; if (k != null && s.StrokeW > 0) { pen = new Pen(k, s.StrokeW) { StartLineCap = Cap(s.Cap), EndLineCap = Cap(s.Cap), LineJoin = Join(s.Join), MiterLimit = 4 }; if (s.Dash != "none" && s.Dash != "") { var q = Road.Nums(s.Dash); if (q.Count % 2 == 1) q.AddRange(q.ToList()); if (q.Sum() > 0) { double off = Dom.Num(n.Get("stroke-dashoffset") ?? n.Inked("stroke-dashoffset")); pen.DashStyle = new DashStyle(q.Select(z => z / s.StrokeW), off / s.StrokeW); pen.DashCap = Cap(s.Cap); } } pen.Freeze(); } if (f != null || pen != null) dc.DrawGeometry(f, pen, g1); break; }
        }
        while (pops-- > 0) dc.Pop();
    }
    /* a drawing kept as a file has no stylesheet: its own attributes only */
    static Style Bare(Node n, Style up) { var s = up.Child(); s.Display = "inline"; foreach (string k in new[] { "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity", "font-size", "font-family", "font-weight", "text-anchor", "stroke-dasharray" }) if (n.Has(k)) Css.Put(s, k, n.Get(k)); if (n.Inline != null) foreach (var k in n.Inline) Css.Put(s, k.Key, k.Value); return s; }
    static Geometry Figure(Node n, double vw, double vh, Style s)
    {
        Func<string, double, double> a = (k, of) => { string t = n.Get(k); return t == null ? 0 : t.EndsWith("%") ? Dom.Num(t.TrimEnd('%')) / 100 * of : Dom.Num(t.EndsWith("px") ? t.Substring(0, t.Length - 2) : t); }; bool odd = (n.Get("fill-rule") ?? n.Get("clip-rule") ?? n.Inked("fill-rule")) == "evenodd"; switch (n.Tag)
        {
            case "path": { Road r = Road.Of(n.Get("d")); if (!r.Any) return null; Geometry g; if (!odd && shapes.TryGetValue(r, out g)) return g; g = Shape(r, odd); if (!odd) shapes.Add(r, g); return g; }
            case "rect": { double w = n.Has("width") ? a("width", vw) : s.Width.Is ? s.Width.Px(vw) : 0, h = n.Has("height") ? a("height", vh) : s.Height.Is ? s.Height.Px(vh) : 0, rx = n.Has("rx") ? a("rx", vw) : a("ry", vh), ry = n.Has("ry") ? a("ry", vh) : rx; if (w <= 0 || h <= 0) return null; return Froze(new RectangleGeometry(new Rect(a("x", vw), a("y", vh), w, h), Math.Min(rx, w / 2), Math.Min(ry, h / 2))); }
            case "circle": { double r = a("r", Math.Min(vw, vh)); return r <= 0 ? null : Froze(new EllipseGeometry(new Point(a("cx", vw), a("cy", vh)), r, r)); } case "ellipse": return Froze(new EllipseGeometry(new Point(a("cx", vw), a("cy", vh)), a("rx", vw), a("ry", vh))); case "line": return Froze(new LineGeometry(new Point(a("x1", vw), a("y1", vh)), new Point(a("x2", vw), a("y2", vh))));
            case "polyline": case "polygon": { var p = Road.Nums(n.Get("points") ?? ""); if (p.Count < 4) return null; var g = new StreamGeometry { FillRule = odd ? FillRule.EvenOdd : FillRule.Nonzero }; using (var o = g.Open()) { o.BeginFigure(new Point(p[0], p[1]), true, n.Tag == "polygon"); for (int i = 2; i + 1 < p.Count; i += 2) o.LineTo(new Point(p[i], p[i + 1]), true, true); } return Froze(g); }
        }
        return null;
    }
    void Lettering(Node n, Style s, double x, double y, double vw, double vh, Node top)
    {
        double at = x; string all = string.Concat(n.Kids.Where(k => k.Tag == null).Select(k => k.Text)); foreach (Node k in n.Kids)
        {
            Style t = k.Tag == null ? s : k.S ?? Bare(k, s); string w = System.Text.RegularExpressions.Regex.Replace(k.Tag == null ? k.Text : k.Words, "\\s+", " "); if (k == n.Kids[0]) w = w.TrimStart(); if (k == n.Kids[n.Kids.Count - 1]) w = w.TrimEnd(); if (k.Tag != null) { if (k.Has("x")) at = x = Dom.Num(k.Get("x")); if (k.Has("y")) y = Dom.Num(k.Get("y")); if (k.Has("dy")) { string e = k.Get("dy"); y += e.EndsWith("em") ? Dom.Num(e.Substring(0, e.Length - 2)) * t.Size : Dom.Num(e); } if (k.Has("dx")) at += Dom.Num(k.Get("dx")); } if (w == "") continue; if (t.Case == "uppercase") w = w.ToUpperInvariant();
            double wide = Type.Wide(w, t), whole = n.Kids.Count == 1 || k.Tag != null && k.Has("x") ? wide : n.Kids.Sum(z => Type.Wide(System.Text.RegularExpressions.Regex.Replace(z.Tag == null ? z.Text : z.Words, "\\s+", " "), z.S ?? s)), px = at - (at == x ? (t.Anchor == "middle" ? whole / 2 : t.Anchor == "end" ? whole : 0) : 0), by = y; var f = Type.Of(t); if (t.Baseline == "middle" || t.Baseline == "central") by += (f.Up - f.Down) * t.Size / 2 * (t.Baseline == "middle" ? .85 : 1); else if (t.Baseline == "hanging" || t.Baseline == "text-before-edge") by += f.Up * t.Size * .8; Brush ink = Paints(t.Fill, t, t.FillA, top, null);
            Brush ring = Paints(t.Stroke, t, t.StrokeA, top, null); if (ring != null && t.StrokeW > 0) foreach (Glyphs r in Type.Runs(w, t)) { var q = Shape(r, t, px + r.X, by); if (q != null) { var pen = new Pen(ring, t.StrokeW) { LineJoin = PenLineJoin.Round }; pen.Freeze(); dc.DrawGeometry(null, pen, q.BuildGeometry()); } } if (ink != null) Run(w, t, px, by, ink); at = px + wide;
        }
    }

    /* ── a canvas ── */
    static readonly System.Runtime.CompilerServices.ConditionalWeakTable<List<Ink>, object[]> drawn = new System.Runtime.CompilerServices.ConditionalWeakTable<List<Ink>, object[]>();
    void Canvas(Node n, double x, double y, double w, double h) { Sheet c = n.Canvas; double cw = c.Wide, ch = c.Tall; if (cw <= 0 || ch <= 0 || w <= 0 || h <= 0) return; dc.PushClip(Froze(new RectangleGeometry(new Rect(x, y, w, h)))); dc.PushTransform(Froze(new MatrixTransform(w / cw, 0, 0, h / ch, x, y))); dc.DrawDrawing(Inks(c.Inks, cw, ch)); dc.Pop(); dc.Pop(); }
    Drawing Inks(List<Ink> l, double cw, double ch)
    {
        object[] kept; if (drawn.TryGetValue(l, out kept)) { if ((int)kept[0] == l.Count) return (Drawing)kept[1]; drawn.Remove(l); } var g = new DrawingGroup(); using (var c = g.Open()) { int from = 0; for (int i = l.Count - 1; i >= 0; i--) if (l[i].K == 'c' && Covers(l[i].P, cw, ch) && l[i].Clips.Length == 0) { from = i + 1; break; } for (int i = from; i < l.Count; i++) Drop(c, l, i, cw, ch); } Froze(g); drawn.Add(l, new object[] { l.Count, g }); return g;
    }
    static bool Covers(Road r, double w, double h) { var p = r.P; return p.Count > 7 && p[1] <= 0 && p[2] <= 0 && p[7] >= w - 1 && p[8] >= h - 1; }
    static Brush Of(Ink i) { if (i.G == null) return Ink(i.C); var st = new GradientStopCollection(i.G.Stops.OrderBy(k => k.Key).Select(k => new GradientStop(Col(k.Value), k.Key))); if (!i.G.Round) return Froze(new LinearGradientBrush(st, new Point(i.G.X0, i.G.Y0), new Point(i.G.X1, i.G.Y1)) { MappingMode = BrushMappingMode.Absolute }); double r = Math.Max(.01, i.G.R1), a = i.G.R0 / r; if (a > 0) st = new GradientStopCollection(st.Select(k => new GradientStop(k.Color, a + k.Offset * (1 - a)))); return Froze(new RadialGradientBrush(st) { MappingMode = BrushMappingMode.Absolute, Center = new Point(i.G.X1, i.G.Y1), GradientOrigin = new Point(i.G.X0, i.G.Y0), RadiusX = r, RadiusY = r }); }
    void Drop(DrawingContext c, List<Ink> l, int at, double cw, double ch)
    {
        Ink i = l[at]; if (i.K == 'c' || i.A <= 0) return; /* a hole cut later in the list is cut out of what came before it */ int pops = 0; for (int k = at + 1; k < l.Count && k < at + 400; k++) if (l[k].K == 'c' || l[k].Comp == "destination-out" && l[k].K == 'f') { c.PushClip(Froze(new CombinedGeometry(GeometryCombineMode.Exclude, Froze(new RectangleGeometry(new Rect(-9, -9, cw + 18, ch + 18))), Shape(l[k].P, false)))); pops++; if (pops > 12) break; } if (i.Comp == "destination-out") { while (pops-- > 0) c.Pop(); return; }
        foreach (Road r in i.Clips) { c.PushClip(Shape(r, false)); pops++; } if (i.A < 1) { c.PushOpacity(i.A); pops++; }
        if (i.K == 'f' || i.K == 's') { var g = Shape(i.P, i.Odd); if (i.K == 'f') { if (i.Glow != 0) Glow(c, i, g); c.DrawGeometry(Of(i), null, g); } else { var p = new Pen(Of(i), Math.Max(.01, i.W)) { StartLineCap = Cap(i.Cap), EndLineCap = Cap(i.Cap), LineJoin = Join(i.Join), MiterLimit = i.Miter }; if (i.Dash != null) { p.DashStyle = new DashStyle(i.Dash.Select(z => z / i.W), i.DashAt / i.W); p.DashCap = Cap(i.Cap); } p.Freeze(); if (i.Glow != 0) { var q = new Pen(Ink(Thin(i.Glow, .35)), i.W + i.GlowR * .6) { StartLineCap = PenLineCap.Round, EndLineCap = PenLineCap.Round, LineJoin = PenLineJoin.Round }; q.Freeze(); c.DrawGeometry(null, q, g); } c.DrawGeometry(null, p, g); } }
        else if (i.K == 't') { c.PushTransform(Turned(i.M)); pops++; if (i.Fit > 0) { c.PushTransform(Froze(new ScaleTransform(i.Fit, 1, i.X, 0))); pops++; } Brush b = i.G == null ? Ink(i.C) : Of(i); if (i.G != null) { Mat m = i.M; if (m.Size > 0) { var inv = new Matrix(m.A, m.B, m.C, m.D, m.E, m.F); inv.Invert(); b = b.Clone(); b.Transform = new MatrixTransform(inv); b.Freeze(); } } foreach (Glyphs r in Type.Runs(i.Text, i.F)) { var q = Shape(r, i.F, i.X + r.X, i.Y); if (q == null) continue; if (i.Line) { var p = new Pen(b, i.W) { LineJoin = PenLineJoin.Round }; p.Freeze(); c.DrawGeometry(null, p, q.BuildGeometry()); } else { if (i.Glow != 0) { var p = new Pen(Ink(Thin(i.Glow, .3)), Math.Max(1, i.GlowR * .35)) { LineJoin = PenLineJoin.Round }; p.Freeze(); c.DrawGeometry(null, p, q.BuildGeometry()); } c.DrawGlyphRun(b, q); } } }
        else if (i.K == 'i') { c.PushTransform(Turned(i.M)); pops++; if (i.RW > 0 && i.RH > 0 && i.SW > 0 && i.SH > 0) { c.PushClip(Froze(new RectangleGeometry(new Rect(i.X, i.Y, i.RW, i.RH)))); pops++; double kx = i.RW / i.SW, ky = i.RH / i.SH; if (i.Of != null) { c.PushTransform(Froze(new MatrixTransform(kx, 0, 0, ky, i.X - i.SX * kx, i.Y - i.SY * ky))); pops++; c.DrawDrawing(Inks(i.Of, i.OfW, i.OfH)); } else { var p = Picture(i.Src); if (p != null) c.DrawImage(p, new Rect(i.X - i.SX * kx, i.Y - i.SY * ky, i.OfW * kx, i.OfH * ky)); } } }
        while (pops-- > 0) c.Pop();
    }
    static uint Thin(uint c, double k) { return (uint)(Math.Round((c >> 24) * k) * 16777216) | c & 0xFFFFFF; }
    static void Glow(DrawingContext c, Ink i, Geometry g) { c.PushTransform(Froze(new TranslateTransform(i.GlowX, i.GlowY))); if (i.GlowR < 1) c.DrawGeometry(Ink(i.Glow), null, g); else for (int k = 5; k >= 1; k--) { var p = new Pen(Ink(Thin(i.Glow, .16)), i.GlowR * k / 5 * 1.6) { LineJoin = PenLineJoin.Round }; p.Freeze(); c.DrawGeometry(null, p, g); } c.Pop(); }

    /* ── the page on paper ── set out again at the paper's width, then cut where nothing is cut through */
    public List<Drawing> Leaves(Site s, double w, double h)
    {
        double wide = Css.Wide, tall = Css.Tall; var o = new List<Drawing>(); try
        {
            Css.Print = true; Css.Wide = w; Css.Tall = h; d.Dirty = true; s.Settle(); if (d.Root.B == null) return o; var whole = new List<double[]>(); var cuts = new List<double>(); double end = 0; Action<Box, double> go = null; go = (b, oy) =>
            {
                double y = oy + b.Y; if (b.N != null && b.S.Position == "fixed" || b.S != null && b.S.Display == "none") return; if (b.Mode == 'i') { if (b.Lines != null) foreach (Line l in b.Lines) { whole.Add(new[] { y + l.Y, y + l.Y + l.H }); end = Math.Max(end, y + l.Y + l.H); } } else { if (b.S.CutB) cuts.Add(y); if (b.S.CutA) cuts.Add(y + b.H); if (b.Mode == 'r' || b.S.Whole || b.S.Glued || b.S.Display == "table-row") whole.Add(new[] { y, y + b.H + (b.S.Glued ? b.MB + 30 : 0) }); if (b.Mode == 'r' || b.S.Bw(2) > 0) end = Math.Max(end, y + b.H); } if (b.Kids != null) foreach (Box k in b.Kids) go(k, y);
            }; go(d.Root.B, 0); Field f; var top = new DrawingGroup(); using (var c = top.Open()) Flat(Page(out f), c, true); Froze(top); double at = 0; for (int n = 0; n < 300 && at < end - 1; n++)
            {
                double to = at + h; foreach (double x in cuts) if (x > at + 1 && x < to) to = x; for (bool more = true; more;) { more = false; foreach (var q in whole) if (q[0] < to - .5 && q[1] > to + .5 && q[0] > at + 1 && q[1] - q[0] < h) { to = q[0]; more = true; } }
                var g = new DrawingGroup(); using (var c = g.Open()) { c.PushClip(new RectangleGeometry(new Rect(0, 0, w, to - at))); c.PushTransform(new TranslateTransform(0, -at)); c.DrawDrawing(top); c.Pop(); c.Pop(); } o.Add(Froze(g)); at = to;
            }
        } finally { Css.Print = false; Css.Wide = wide; Css.Tall = tall; d.Dirty = true; s.Settle(); } return o;
    }
    static void Flat(Sheaf s, DrawingContext c, bool top)
    {
        int n = 0; if (s.X != 0 || s.Y != 0) { c.PushTransform(new TranslateTransform(s.X, s.Y)); n++; } if (s.Turn != null) { c.PushTransform(new MatrixTransform(s.Turn.Value)); n++; } if (s.Clip != null && !top) { c.PushClip(s.Clip); n++; } if (s.Dim < 1) { c.PushOpacity(s.Dim); n++; } if (s.Roll && !top && (s.SX != 0 || s.SY != 0)) { c.PushTransform(new TranslateTransform(-s.SX, -s.SY)); n++; } foreach (object x in s.Items) { var g = x as Drawing; if (g != null) c.DrawDrawing(g); else if (x is Sheaf) Flat((Sheaf)x, c, false); } while (n-- > 0) c.Pop();
    }

    /* a canvas or a whole page as a picture file */
    public BitmapSource Bitmap(Sheet s, int x, int y, int w, int h) { var v = new DrawingVisual(); using (var c = v.RenderOpen()) { c.PushTransform(new TranslateTransform(-x, -y)); c.DrawDrawing(Inks(s.Inks, s.Wide, s.Tall)); } var b = new RenderTargetBitmap(Math.Max(1, w), Math.Max(1, h), 96, 96, PixelFormats.Pbgra32); b.Render(v); return Froze(b); }
    public byte[] Pixels(Sheet s, int x, int y, int w, int h) { var b = new FormatConvertedBitmap(Bitmap(s, x, y, w, h), PixelFormats.Bgra32, null, 0); var o = new byte[w * h * 4]; b.CopyPixels(o, w * 4, 0); for (int i = 0; i < o.Length; i += 4) { byte t = o[i]; o[i] = o[i + 2]; o[i + 2] = t; } return o; }
    public byte[] File0(Sheet s, string type) { BitmapEncoder e = type != null && type.Contains("jpeg") ? (BitmapEncoder)new JpegBitmapEncoder { QualityLevel = 90 } : new PngBitmapEncoder(); e.Frames.Add(BitmapFrame.Create(Bitmap(s, 0, 0, (int)s.Wide, (int)s.Tall))); var m = new MemoryStream(); e.Save(m); return m.ToArray(); }
}
}
