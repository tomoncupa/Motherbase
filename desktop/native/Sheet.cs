/* ══════════════ the page, with no browser: lines and canvases ══════════════
   A path, however it was written (an SVG's `d`, a canvas's own calls), kept as
   straight lines and curves already where they belong; and a canvas, kept as
   the list of what was drawn on it. Nothing here draws: Paint.cs does. */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using Jint;
using Jint.Native;
using Jint.Native.Object;

namespace Paper
{
/* last in, first out */
class Pile : List<object[]> { public void Push(object[] a) { Add(a); } public object[] Pop() { var a = this[Count - 1]; RemoveAt(Count - 1); return a; } }
struct Mat
{
    public double A, B, C, D, E, F; public static readonly Mat One = new Mat { A = 1, D = 1 };
    public double X(double x, double y) { return A * x + C * y + E; } public double Y(double x, double y) { return B * x + D * y + F; }
    /* `m` first, then this */
    public Mat Then(Mat m) { return new Mat { A = A * m.A + C * m.B, B = B * m.A + D * m.B, C = A * m.C + C * m.D, D = B * m.C + D * m.D, E = A * m.E + C * m.F + E, F = B * m.E + D * m.F + F }; }
    public double Size { get { return Math.Sqrt(Math.Abs(A * D - B * C)); } } public bool Plain { get { return A == 1 && D == 1 && B == 0 && C == 0; } }
    public static Mat Shift(double x, double y) { return new Mat { A = 1, D = 1, E = x, F = y }; } public static Mat Big(double x, double y) { return new Mat { A = x, D = y }; } public static Mat Spin(double r) { double c = Math.Cos(r), s = Math.Sin(r); return new Mat { A = c, B = s, C = -s, D = c }; }
    /* an SVG or CSS transform, in words */
    public static Mat Read(string s)
    {
        Mat m = One; if (string.IsNullOrEmpty(s)) return m; foreach (System.Text.RegularExpressions.Match t in System.Text.RegularExpressions.Regex.Matches(s, @"(\w+)\(([^)]*)\)"))
        {
            var p = Road.Nums(t.Groups[2].Value); double a = p.Count > 0 ? p[0] : 0, b = p.Count > 1 ? p[1] : 0; switch (t.Groups[1].Value) { case "translate": m = m.Then(Shift(a, b)); break; case "scale": m = m.Then(Big(a, p.Count > 1 ? b : a)); break; case "rotate": if (p.Count > 2) m = m.Then(Shift(b, p[2])).Then(Spin(a * Math.PI / 180)).Then(Shift(-b, -p[2])); else m = m.Then(Spin(a * Math.PI / 180)); break; case "matrix": if (p.Count > 5) m = m.Then(new Mat { A = a, B = b, C = p[2], D = p[3], E = p[4], F = p[5] }); break; case "skewX": m = m.Then(new Mat { A = 1, D = 1, C = Math.Tan(a * Math.PI / 180) }); break; }
        }
        return m;
    }
}
/* a path: 0 move, 1 line, 2 curve, 3 close; each with its numbers after it */
class Road
{
    public readonly List<double> P = new List<double>(); double sx, sy; public double X, Y; public Mat M = Mat.One; public bool Any { get { return P.Count > 0; } }
    void At(double x, double y) { X = x; Y = y; P.Add(M.X(x, y)); P.Add(M.Y(x, y)); }
    public void Move(double x, double y) { P.Add(0); At(x, y); sx = x; sy = y; } public void Line(double x, double y) { if (!Any) { Move(x, y); return; } P.Add(1); At(x, y); }
    public void Curve(double a, double b, double c, double d, double x, double y) { if (!Any) Move(a, b); P.Add(2); At(a, b); At(c, d); At(x, y); }
    public void Quad(double a, double b, double x, double y) { double x0 = X, y0 = Y; Curve(x0 + (a - x0) * 2 / 3, y0 + (b - y0) * 2 / 3, x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, x, y); }
    public void Shut() { if (!Any) return; P.Add(3); X = sx; Y = sy; }
    public void Rect(double x, double y, double w, double h) { Move(x, y); Line(x + w, y); Line(x + w, y + h); Line(x, y + h); Shut(); }
    public void Round(double x, double y, double w, double h, double r) { r = Math.Max(0, Math.Min(r, Math.Min(Math.Abs(w), Math.Abs(h)) / 2)); if (r == 0) { Rect(x, y, w, h); return; } Move(x + r, y); Line(x + w - r, y); Sweep(x + w - r, y + r, r, r, 0, -Math.PI / 2, 0); Line(x + w, y + h - r); Sweep(x + w - r, y + h - r, r, r, 0, 0, Math.PI / 2); Line(x + r, y + h); Sweep(x + r, y + h - r, r, r, 0, Math.PI / 2, Math.PI); Line(x, y + r); Sweep(x + r, y + r, r, r, 0, Math.PI, Math.PI * 1.5); Shut(); }
    /* an arc from angle a to b, as curves */
    void Sweep(double cx, double cy, double rx, double ry, double turn, double a, double b)
    {
        int n = Math.Max(1, (int)Math.Ceiling(Math.Abs(b - a) / (Math.PI / 2) - 1e-9)); double d = (b - a) / n, k = 4 / 3.0 * Math.Tan(d / 4), c = Math.Cos(turn), s = Math.Sin(turn); Func<double, double, double> px = (x, y) => cx + x * rx * c - y * ry * s, py = (x, y) => cy + x * rx * s + y * ry * c;
        for (int i = 0; i < n; i++) { double t = a + i * d, u = t + d, ct = Math.Cos(t), st = Math.Sin(t), cu = Math.Cos(u), su = Math.Sin(u); Curve(px(ct - k * st, st + k * ct), py(ct - k * st, st + k * ct), px(cu + k * su, su - k * cu), py(cu + k * su, su - k * cu), px(cu, su), py(cu, su)); }
    }
    public void Arc(double x, double y, double rx, double ry, double turn, double a, double b, bool back) { double full = Math.PI * 2, d = b - a; if (!back) { if (d >= full) d = full; else { d %= full; if (d < 0) d += full; } } else { if (d <= -full) d = -full; else { d %= full; if (d > 0) d -= full; } } double c = Math.Cos(turn), s = Math.Sin(turn), px = x + Math.Cos(a) * rx * c - Math.Sin(a) * ry * s, py = y + Math.Cos(a) * rx * s + Math.Sin(a) * ry * c; if (Any) Line(px, py); else Move(px, py); if (d != 0 && rx > 0 && ry > 0) Sweep(x, y, rx, ry, turn, a, a + d); }
    public void Corner(double x1, double y1, double x2, double y2, double r) { double ax = X - x1, ay = Y - y1, bx = x2 - x1, by = y2 - y1, la = Math.Sqrt(ax * ax + ay * ay), lb = Math.Sqrt(bx * bx + by * by); if (la == 0 || lb == 0 || r == 0) { Line(x1, y1); return; } ax /= la; ay /= la; bx /= lb; by /= lb; double cos = ax * bx + ay * by, sin = Math.Abs(ax * by - ay * bx); if (sin < 1e-6) { Line(x1, y1); return; } double t = r * (1 + cos) / sin, k = r / sin, cx = x1 + (ax + bx) * k, cy = y1 + (ay + by) * k; double p0x = x1 + ax * t, p0y = y1 + ay * t, p1x = x1 + bx * t, p1y = y1 + by * t; double a0 = Math.Atan2(p0y - cy, p0x - cx), a1 = Math.Atan2(p1y - cy, p1x - cx), d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; Line(p0x, p0y); Sweep(cx, cy, r, r, 0, a0, a0 + d); }
    /* an SVG arc, from where it stands to x, y */
    void Bow(double rx, double ry, double turn, bool large, bool sweep, double x, double y)
    {
        double x0 = X, y0 = Y; rx = Math.Abs(rx); ry = Math.Abs(ry); if (rx == 0 || ry == 0) { Line(x, y); return; } if (x0 == x && y0 == y) return; turn *= Math.PI / 180; double c = Math.Cos(turn), s = Math.Sin(turn), dx = (x0 - x) / 2, dy = (y0 - y) / 2, u = c * dx + s * dy, v = -s * dx + c * dy, l = u * u / (rx * rx) + v * v / (ry * ry); if (l > 1) { l = Math.Sqrt(l); rx *= l; ry *= l; } double q = (rx * rx * ry * ry - rx * rx * v * v - ry * ry * u * u) / (rx * rx * v * v + ry * ry * u * u), k = (large == sweep ? -1 : 1) * Math.Sqrt(Math.Max(0, q)), cu = k * rx * v / ry, cv = -k * ry * u / rx, cx = c * cu - s * cv + (x0 + x) / 2, cy = s * cu + c * cv + (y0 + y) / 2; double a = Math.Atan2((v - cv) / ry, (u - cu) / rx), b = Math.Atan2((-v - cv) / ry, (-u - cu) / rx), d = b - a; if (sweep && d < 0) d += 2 * Math.PI; if (!sweep && d > 0) d -= 2 * Math.PI; Sweep(cx, cy, rx, ry, turn, a, a + d);
    }
    public static List<double> Nums(string s) { var l = new List<double>(); int i = 0; double v; while (Num(s, ref i, out v)) l.Add(v); return l; }
    static bool Num(string s, ref int i, out double v)
    {
        while (i < s.Length && (s[i] == ' ' || s[i] == ',' || s[i] == '\n' || s[i] == '\t' || s[i] == '\r')) i++; int a = i; if (i < s.Length && (s[i] == '-' || s[i] == '+')) i++; bool dot = false, any = false; while (i < s.Length) { char c = s[i]; if (c >= '0' && c <= '9') { any = true; i++; } else if (c == '.' && !dot) { dot = true; i++; } else if ((c == 'e' || c == 'E') && any && i + 1 < s.Length && (char.IsDigit(s[i + 1]) || s[i + 1] == '-')) { i += 2; while (i < s.Length && char.IsDigit(s[i])) i++; break; } else break; } v = 0; if (!any) { i = a; return false; } v = double.Parse(s.Substring(a, i - a), NumberStyles.Float, CultureInfo.InvariantCulture); while (i < s.Length && char.IsLetter(s[i]) && a >= 0 && i + 1 < s.Length && (s[i] == 'p' && s[i + 1] == 'x')) i += 2; return true;
    }
    static bool Flag(string s, ref int i, out double v) { while (i < s.Length && (s[i] == ' ' || s[i] == ',' || s[i] == '\n')) i++; v = 0; if (i >= s.Length || s[i] != '0' && s[i] != '1') return false; v = s[i++] - '0'; return true; }
    static readonly Dictionary<string, Road> kept = new Dictionary<string, Road>(StringComparer.Ordinal);
    public static Road Of(string s)
    {
        Road r; if (s == null) s = ""; if (kept.TryGetValue(s, out r)) return r; if (kept.Count > 4000) kept.Clear(); r = new Road(); int i = 0; char op = ' ', was = ' '; double lx = 0, ly = 0; var n = new double[7];
        while (true)
        {
            while (i < s.Length && (s[i] == ' ' || s[i] == ',' || s[i] == '\n' || s[i] == '\t' || s[i] == '\r')) i++; if (i >= s.Length) break; if (char.IsLetter(s[i])) { op = s[i++]; if (op == 'z' || op == 'Z') { r.Shut(); was = 'Z'; continue; } } else if (op == 'M') op = 'L'; else if (op == 'm') op = 'l'; else if (op == ' ' || op == 'z' || op == 'Z') break;
            char u = char.ToUpperInvariant(op); int need = u == 'M' || u == 'L' || u == 'T' ? 2 : u == 'H' || u == 'V' ? 1 : u == 'C' ? 6 : u == 'S' || u == 'Q' ? 4 : u == 'A' ? 7 : 0; if (need == 0) break; bool ok = true; for (int k = 0; k < need && ok; k++) ok = u == 'A' && (k == 3 || k == 4) ? Flag(s, ref i, out n[k]) : Num(s, ref i, out n[k]); if (!ok) break; bool rel = op != u; double ox = rel ? r.X : 0, oy = rel ? r.Y : 0;
            switch (u) { case 'M': r.Move(ox + n[0], oy + n[1]); break; case 'L': r.Line(ox + n[0], oy + n[1]); break; case 'H': r.Line(ox + n[0], r.Y); break; case 'V': r.Line(r.X, oy + n[0]); break; case 'C': lx = ox + n[2]; ly = oy + n[3]; r.Curve(ox + n[0], oy + n[1], lx, ly, ox + n[4], oy + n[5]); break; case 'S': { double ax = was == 'C' || was == 'S' ? 2 * r.X - lx : r.X, ay = was == 'C' || was == 'S' ? 2 * r.Y - ly : r.Y; lx = ox + n[0]; ly = oy + n[1]; r.Curve(ax, ay, lx, ly, ox + n[2], oy + n[3]); break; } case 'Q': lx = ox + n[0]; ly = oy + n[1]; r.Quad(lx, ly, ox + n[2], oy + n[3]); break; case 'T': lx = was == 'Q' || was == 'T' ? 2 * r.X - lx : r.X; ly = was == 'Q' || was == 'T' ? 2 * r.Y - ly : r.Y; r.Quad(lx, ly, ox + n[0], oy + n[1]); break; case 'A': r.Bow(n[0], n[1], n[2], n[3] == 1, n[4] == 1, ox + n[5], oy + n[6]); break; } was = u;
        }
        return kept[s] = r;
    }
}
/* a colour, or a run of them */
class Fade { public bool Round, Turn; public double X0, Y0, R0, X1, Y1, R1; public readonly List<KeyValuePair<double, uint>> Stops = new List<KeyValuePair<double, uint>>(); }
class FadeJs : ObjectInstance { public readonly Fade G = new Fade(); public FadeJs(Engine e) : base(e) { } }
class Ink
{
    public char K; /* f fill, s stroke, t words, i a picture, c clear a box */ public Road P; public Mat M; public uint C; public Fade G; public double A = 1, W = 1, Miter = 10; public string Cap = "butt", Join = "miter", Text, Comp = "source-over"; public double[] Dash; public double DashAt; public Road[] Clips; public Style F; public double X, Y, RW, RH, SX, SY, SW, SH; public bool Odd, Line; public uint Glow; public double GlowR, GlowX, GlowY; public string Src; public List<Ink> Of; public double OfW, OfH, Fit = -1;
}
class Sheet : ObjectInstance
{
    /* made without Engine.Construct, which runs waiting promises in the middle of the page's code: LOG measured itself again half way through a draw */
    static JsValue Clamped(Engine e, int n) { return e.Intrinsics.Uint8ClampedArray.Construct(new JsValue[] { n }, e.Intrinsics.Uint8ClampedArray); }
    public readonly Node N; public List<Ink> Inks = new List<Ink>(); public int V; Mat m = Mat.One; Road p = new Road(); Road[] clips = new Road[0]; readonly Pile held = new Pile(); double[] dash = new double[0];
    static readonly string[] props = "fillStyle strokeStyle lineWidth font textAlign textBaseline globalAlpha lineCap lineJoin miterLimit lineDashOffset shadowColor shadowBlur shadowOffsetX shadowOffsetY globalCompositeOperation letterSpacing filter imageSmoothingEnabled".Split(' ');
    static readonly System.Runtime.CompilerServices.ConditionalWeakTable<Dom, ObjectInstance> protos = new System.Runtime.CompilerServices.ConditionalWeakTable<Dom, ObjectInstance>();
    public Sheet(Node n) : base(n.D.E) { N = n; Prototype = protos.GetValue(n.D, Proto); Set("canvas", n); Reset(); }
    void Reset() { Set("fillStyle", "#000000"); Set("strokeStyle", "#000000"); Set("lineWidth", 1); Set("font", "10px sans-serif"); Set("textAlign", "start"); Set("textBaseline", "alphabetic"); Set("globalAlpha", 1); Set("lineCap", "butt"); Set("lineJoin", "miter"); Set("miterLimit", 10); Set("lineDashOffset", 0); Set("shadowColor", "rgba(0,0,0,0)"); Set("shadowBlur", 0); Set("shadowOffsetX", 0); Set("shadowOffsetY", 0); Set("globalCompositeOperation", "source-over"); Set("letterSpacing", "0px"); Set("filter", "none"); Set("imageSmoothingEnabled", true); m = Mat.One; clips = new Road[0]; dash = new double[0]; held.Clear(); p = new Road(); }
    /* a canvas given a size is a new, empty one */
    public void Clear() { Inks = new List<Ink>(); Reset(); V++; }
    public double Wide { get { double d; return double.TryParse(N.Get("width"), NumberStyles.Float, CultureInfo.InvariantCulture, out d) ? d : 300; } } public double Tall { get { double d; return double.TryParse(N.Get("height"), NumberStyles.Float, CultureInfo.InvariantCulture, out d) ? d : 150; } }
    double D(string k) { return Dom.Num(Get(k)); } string S(string k) { return Dom.Str(Get(k)); }
    static readonly Dictionary<string, Style> fonts = new Dictionary<string, Style>(); Style Font() { string f = S("font"), ls = S("letterSpacing"), k = f + "|" + ls; Style s; if (fonts.TryGetValue(k, out s)) return s; s = new Style(); Css.Put(s, "font", f); if (ls != "" && ls != "0px") Css.Put(s, "letter-spacing", ls); if (fonts.Count > 300) fonts.Clear(); return fonts[k] = s; }
    void Shade(Ink k, string from) { JsValue v = Get(from); var g = v as FadeJs; if (g != null) { k.G = g.G; } else k.C = Css.Color(Dom.Str(v), 0xFF000000) ?? 0xFF000000; }
    Ink Put(char k) { double a = D("globalAlpha"); var i = new Ink { K = k, M = m, A = a, Clips = clips, Comp = S("globalCompositeOperation") }; double blur = D("shadowBlur"); if (blur > 0 || D("shadowOffsetX") != 0 || D("shadowOffsetY") != 0) { i.Glow = Css.Color(S("shadowColor"), 0) ?? 0; if (i.Glow >> 24 != 0) { i.GlowR = blur; i.GlowX = D("shadowOffsetX"); i.GlowY = D("shadowOffsetY"); } } if (Inks.Count > 60000) Inks.RemoveRange(0, 20000); Inks.Add(i); V++; N.D.Drawn = true; return i; }
    void Stroke(Road r) { if (!r.Any) return; var i = Put('s'); i.P = r; i.W = D("lineWidth") * m.Size; i.Cap = S("lineCap"); i.Join = S("lineJoin"); i.Miter = D("miterLimit"); if (dash.Length > 0) { double z = m.Size; i.Dash = dash.Select(x => x * z).ToArray(); i.DashAt = D("lineDashOffset") * z; } Shade(i, "strokeStyle"); }
    void Fill(Road r, bool odd) { if (!r.Any) return; var i = Put('f'); i.P = r; i.Odd = odd; Shade(i, "fillStyle"); }
    static Road Copy(Road r) { var o = new Road(); o.P.AddRange(r.P); o.X = r.X; o.Y = r.Y; return o; }
    Road New() { return new Road { M = m }; }
    void Words(JsValue[] a, bool line) { var s = Dom.Str(a[0]); if (s == "") return; var f = Font(); var i = Put('t'); i.Text = s.Replace('\n', ' '); i.F = f; i.Line = line; double x = Dom.Num(a[1]), w = Paper.Type.Wide(i.Text, f); if (a.Length > 3 && !a[3].IsUndefined()) { double most = Dom.Num(a[3]); if (w > most && most > 0) { i.Fit = most / w; w = most; } } string al = S("textAlign"); if (al == "center") x -= w / 2; else if (al == "right" || al == "end") x -= w; var t = Paper.Type.Of(f); double up = t.Up * f.Size, dn = t.Down * f.Size, y = Dom.Num(a[2]); string b = S("textBaseline"); if (b == "top" || b == "hanging") y += up * (b == "top" ? 1 : .8); else if (b == "middle") y += (up - dn) / 2; else if (b == "bottom" || b == "ideographic") y -= dn; i.X = x; i.Y = y; if (line) i.W = D("lineWidth"); Shade(i, line ? "strokeStyle" : "fillStyle"); }
    static ObjectInstance Proto(Dom d)
    {
        var o = d.Plain(); Func<JsValue[], int, double> n = (a, i) => Dom.Num(Dom.Arg(a, i)); Action<string, Action<Sheet, JsValue[]>> f = (name, go) => d.Fn(o, name, (t, a) => { var s = t as Sheet; if (s != null) go(s, a); return JsValue.Undefined; });
        f("save", (s, a) => { var h = new object[props.Length + 3]; for (int i = 0; i < props.Length; i++) h[i] = s.Get(props[i]); h[props.Length] = s.m; h[props.Length + 1] = s.clips; h[props.Length + 2] = s.dash; s.held.Push(h); }); f("restore", (s, a) => { if (s.held.Count == 0) return; var h = s.held.Pop(); for (int i = 0; i < props.Length; i++) s.Set(props[i], (JsValue)h[i]); s.m = (Mat)h[props.Length]; s.clips = (Road[])h[props.Length + 1]; s.dash = (double[])h[props.Length + 2]; s.p.M = s.m; }); f("reset", (s, a) => s.Clear());
        Action<Sheet, Mat> to = (s, m) => { double x = s.p.X, y = s.p.Y; s.m = m; s.p.M = m; };
        f("setTransform", (s, a) => to(s, a.Length > 5 ? new Mat { A = n(a, 0), B = n(a, 1), C = n(a, 2), D = n(a, 3), E = n(a, 4), F = n(a, 5) } : Mat.One)); f("resetTransform", (s, a) => to(s, Mat.One)); f("transform", (s, a) => to(s, s.m.Then(new Mat { A = n(a, 0), B = n(a, 1), C = n(a, 2), D = n(a, 3), E = n(a, 4), F = n(a, 5) }))); f("translate", (s, a) => to(s, s.m.Then(Mat.Shift(n(a, 0), n(a, 1))))); f("scale", (s, a) => to(s, s.m.Then(Mat.Big(n(a, 0), n(a, 1))))); f("rotate", (s, a) => to(s, s.m.Then(Mat.Spin(n(a, 0)))));
        d.Fn(o, "getTransform", (t, a) => { var s = (Sheet)t; var r = d.Plain(); r.Set("a", s.m.A); r.Set("b", s.m.B); r.Set("c", s.m.C); r.Set("d", s.m.D); r.Set("e", s.m.E); r.Set("f", s.m.F); return r; });
        f("beginPath", (s, a) => s.p = s.New()); f("closePath", (s, a) => s.p.Shut()); f("moveTo", (s, a) => s.p.Move(n(a, 0), n(a, 1))); f("lineTo", (s, a) => s.p.Line(n(a, 0), n(a, 1))); f("bezierCurveTo", (s, a) => s.p.Curve(n(a, 0), n(a, 1), n(a, 2), n(a, 3), n(a, 4), n(a, 5))); f("quadraticCurveTo", (s, a) => s.p.Quad(n(a, 0), n(a, 1), n(a, 2), n(a, 3))); f("rect", (s, a) => s.p.Rect(n(a, 0), n(a, 1), n(a, 2), n(a, 3))); f("roundRect", (s, a) => { JsValue r = Dom.Arg(a, 4); var l = r as JsArray; s.p.Round(n(a, 0), n(a, 1), n(a, 2), n(a, 3), l != null ? (l.Length > 0 ? Dom.Num(l[0]) : 0) : Dom.Num(r)); });
        f("arc", (s, a) => s.p.Arc(n(a, 0), n(a, 1), n(a, 2), n(a, 2), 0, n(a, 3), n(a, 4), Dom.Yes(Dom.Arg(a, 5)))); f("ellipse", (s, a) => s.p.Arc(n(a, 0), n(a, 1), n(a, 2), n(a, 3), n(a, 4), n(a, 5), n(a, 6), Dom.Yes(Dom.Arg(a, 7)))); f("arcTo", (s, a) => s.p.Corner(n(a, 0), n(a, 1), n(a, 2), n(a, 3), n(a, 4)));
        Func<Sheet, JsValue[], Road> road = (s, a) => { var x = Dom.Arg(a, 0) as ObjectInstance; if (x == null) return Copy(s.p); var r = new Road(); var q = Road.Of(Dom.Str(x.Get("d"))); int i = 0; var l = q.P; while (i < l.Count) { int op = (int)l[i]; r.P.Add(op); i++; int k = op == 2 ? 3 : op == 3 ? 0 : 1; for (; k > 0; k--, i += 2) { r.P.Add(s.m.X(l[i], l[i + 1])); r.P.Add(s.m.Y(l[i], l[i + 1])); } } return r; };
        f("fill", (s, a) => s.Fill(road(s, a), a.Length > 0 && Dom.Str(a[a.Length - 1]) == "evenodd")); f("stroke", (s, a) => s.Stroke(road(s, a))); f("clip", (s, a) => s.clips = s.clips.Concat(new[] { road(s, a) }).ToArray());
        f("fillRect", (s, a) => { var r = s.New(); r.Rect(n(a, 0), n(a, 1), n(a, 2), n(a, 3)); s.Fill(r, false); }); f("strokeRect", (s, a) => { var r = s.New(); r.Rect(n(a, 0), n(a, 1), n(a, 2), n(a, 3)); s.Stroke(r); }); f("clearRect", (s, a) => { double x = n(a, 0), y = n(a, 1), w = n(a, 2), h = n(a, 3); if (s.clips.Length == 0 && s.m.X(x, y) <= 0 && s.m.Y(x, y) <= 0 && s.m.X(x + w, y + h) >= s.Wide - 1 && s.m.Y(x + w, y + h) >= s.Tall - 1) { s.Inks = new List<Ink>(); s.V++; s.N.D.Drawn = true; return; } var r = s.New(); r.Rect(x, y, w, h); s.Put('c').P = r; });
        f("fillText", (s, a) => s.Words(a, false)); f("strokeText", (s, a) => s.Words(a, true)); d.Fn(o, "measureText", (t, a) => { var s = (Sheet)t; var st = s.Font(); var q = Paper.Type.Of(st); var r = d.Plain(); double w = Paper.Type.Wide(Dom.Str(a[0]), st); r.Set("width", w); r.Set("actualBoundingBoxAscent", st.Size * .72); r.Set("actualBoundingBoxDescent", st.Size * .02); r.Set("actualBoundingBoxLeft", 0); r.Set("actualBoundingBoxRight", w); r.Set("fontBoundingBoxAscent", q.Up * st.Size); r.Set("fontBoundingBoxDescent", q.Down * st.Size); return r; });
        f("setLineDash", (s, a) => { var l = Dom.Arg(a, 0) as JsArray; s.dash = l == null ? new double[0] : l.Select(x => Dom.Num(x)).ToArray(); if (s.dash.All(x => x == 0)) s.dash = new double[0]; if (s.dash.Length % 2 == 1) s.dash = s.dash.Concat(s.dash).ToArray(); }); d.Fn(o, "getLineDash", (t, a) => new JsArray(d.E, ((Sheet)t).dash.Select(x => (JsValue)x).ToArray()));
        Func<JsValue, bool, FadeJs> fade = null; d.Fn(o, "createLinearGradient", (t, a) => { var s = (Sheet)t; var g = new FadeJs(d.E); g.G.X0 = s.m.X(n(a, 0), n(a, 1)); g.G.Y0 = s.m.Y(n(a, 0), n(a, 1)); g.G.X1 = s.m.X(n(a, 2), n(a, 3)); g.G.Y1 = s.m.Y(n(a, 2), n(a, 3)); Stop(d, g); return g; }); d.Fn(o, "createRadialGradient", (t, a) => { var s = (Sheet)t; var g = new FadeJs(d.E); g.G.Round = true; g.G.X0 = s.m.X(n(a, 0), n(a, 1)); g.G.Y0 = s.m.Y(n(a, 0), n(a, 1)); g.G.R0 = n(a, 2) * s.m.Size; g.G.X1 = s.m.X(n(a, 3), n(a, 4)); g.G.Y1 = s.m.Y(n(a, 3), n(a, 4)); g.G.R1 = n(a, 5) * s.m.Size; Stop(d, g); return g; }); d.Fn(o, "createPattern", (t, a) => "rgba(0,0,0,0)");
        f("drawImage", (s, a) => { var i0 = a[0] as Node; if (i0 == null) return; double w, h; if (i0.Canvas != null) { w = i0.Canvas.Wide; h = i0.Canvas.Tall; } else { var z = Pic.Size(i0.Get("src")); w = z[0]; h = z[1]; } if (w == 0 || h == 0) return; var i = s.Put('i'); if (i0.Canvas != null) { i.Of = i0.Canvas.Inks.ToList(); i.OfW = w; i.OfH = h; } else { i.Src = i0.Get("src"); i.OfW = w; i.OfH = h; } i.SW = w; i.SH = h; if (a.Length >= 9) { i.SX = n(a, 1); i.SY = n(a, 2); i.SW = n(a, 3); i.SH = n(a, 4); i.X = n(a, 5); i.Y = n(a, 6); i.RW = n(a, 7); i.RH = n(a, 8); } else { i.X = n(a, 1); i.Y = n(a, 2); i.RW = a.Length > 4 ? n(a, 3) : w; i.RH = a.Length > 4 ? n(a, 4) : h; } });
        d.Fn(o, "getImageData", (t, a) => { var s = (Sheet)t; int w = (int)n(a, 2), h = (int)n(a, 3); var r = d.Plain(); byte[] px = d.Pixels == null ? null : d.Pixels(s, (int)n(a, 0), (int)n(a, 1), w, h); r.Set("width", w); r.Set("height", h); r.Set("data", Clamped(d.E, w * h * 4)); if (px != null) { var l = (ObjectInstance)r.Get("data"); for (int i = 0; i < px.Length; i++) l.Set(i, (int)px[i]); } return r; }); d.Fn(o, "createImageData", (t, a) => { int w = (int)(a[0].IsObject() ? Dom.Num(((ObjectInstance)a[0]).Get("width")) : n(a, 0)), h = (int)(a[0].IsObject() ? Dom.Num(((ObjectInstance)a[0]).Get("height")) : n(a, 1)); var r = d.Plain(); r.Set("width", w); r.Set("height", h); r.Set("data", Clamped(d.E, w * h * 4)); return r; });
        f("putImageData", (s, a) => { var o1 = a[0] as ObjectInstance; if (o1 == null) return; int w = (int)Dom.Num(o1.Get("width")), h = (int)Dom.Num(o1.Get("height")); if (w <= 0 || h <= 0) return; var px = new byte[w * h * 4]; var l = o1.Get("data"); if (l is JsTypedArray) { var v = (JsTypedArray)l; for (int k = 0; k < px.Length; k++) px[k] = (byte)Dom.Num(v[k]); } var i = s.Put('i'); i.M = Mat.One; i.Src = Png(px, w, h); i.OfW = i.SW = i.RW = w; i.OfH = i.SH = i.RH = h; i.X = n(a, 1); i.Y = n(a, 2); }); d.Fn(o, "isPointInPath", (t, a) => false); return o;
    }
    /* specks written one by one, as a picture the rest can draw */
    static string Png(byte[] px, int w, int h)
    {
        var raw = new System.IO.MemoryStream(); uint a = 1, b = 0; using (var z = new System.IO.Compression.DeflateStream(raw, System.IO.Compression.CompressionMode.Compress, true)) { var line = new byte[w * 4 + 1]; for (int y = 0; y < h; y++) { Buffer.BlockCopy(px, y * w * 4, line, 1, w * 4); z.Write(line, 0, line.Length); foreach (byte v in line) { a = (a + v) % 65521; b = (b + a) % 65521; } } }
        var o = new System.IO.MemoryStream(); o.Write(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }, 0, 8); Func<uint, byte[]> four = v => new[] { (byte)(v >> 24), (byte)(v >> 16), (byte)(v >> 8), (byte)v };
        Action<string, byte[]> part = (k, body) => { var all = System.Text.Encoding.ASCII.GetBytes(k).Concat(body).ToArray(); uint c = 0xFFFFFFFF; foreach (byte v in all) { c ^= v; for (int j = 0; j < 8; j++) c = (c & 1) != 0 ? c >> 1 ^ 0xEDB88320 : c >> 1; } o.Write(four((uint)body.Length), 0, 4); o.Write(all, 0, all.Length); o.Write(four(~c), 0, 4); };
        part("IHDR", four((uint)w).Concat(four((uint)h)).Concat(new byte[] { 8, 6, 0, 0, 0 }).ToArray()); part("IDAT", new byte[] { 0x78, 0x9C }.Concat(raw.ToArray()).Concat(four(b << 16 | a)).ToArray()); part("IEND", new byte[0]); return "data:image/png;base64," + Convert.ToBase64String(o.ToArray());
    }
    static void Stop(Dom d, FadeJs g) { d.Fn(g, "addColorStop", (t, a) => { g.G.Stops.Add(new KeyValuePair<double, uint>(Dom.Num(a[0]), Css.Color(Dom.Str(a[1]), 0xFF000000) ?? 0)); return JsValue.Undefined; }); }
}
}
