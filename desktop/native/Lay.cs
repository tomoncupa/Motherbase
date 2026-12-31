/* ══════════════ the page, with no browser: where everything goes ══════════════
   Boxes stacked, in a row (flex), in a grid, in a table or as lines of words,
   the way the suite's pages lay themselves out. All in page pixels. */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace Paper
{
/* one font file, only what measuring words needs: how wide each letter is */
class Face
{
    public readonly string File; public readonly double Em, Up, Down, Gap; readonly ushort[] wide; readonly Dictionary<int, ushort> map = new Dictionary<int, ushort>(); readonly Dictionary<int, short> kern = new Dictionary<int, short>(); public readonly int Weight;
    readonly byte[] d; int U2(int i) { return d[i] << 8 | d[i + 1]; } int I2(int i) { return (short)U2(i); } int U4(int i) { return d[i] << 24 | d[i + 1] << 16 | d[i + 2] << 8 | d[i + 3]; }
    public Face(string file, int weight)
    {
        File = file; Weight = weight; d = System.IO.File.ReadAllBytes(file); int at0 = d[0] == 't' ? U4(12) : 0; var t = new Dictionary<string, int>(); int n = U2(at0 + 4); for (int i = 0; i < n; i++) t[Encoding.ASCII.GetString(d, at0 + 12 + i * 16, 4)] = U4(at0 + 12 + i * 16 + 8);
        Em = U2(t["head"] + 18); int hh = t["hhea"]; Up = I2(hh + 4) / Em; Down = -I2(hh + 6) / Em; Gap = I2(hh + 8) / Em; int nh = U2(hh + 34), ng = U2(t["maxp"] + 4), hm = t["hmtx"]; wide = new ushort[ng]; for (int i = 0; i < ng; i++) wide[i] = (ushort)U2(hm + Math.Min(i, nh - 1) * 4);
        int os; if (t.TryGetValue("OS/2", out os) && (U2(os + 62) & 128) != 0) { Up = I2(os + 68) / Em; Down = -I2(os + 70) / Em; Gap = I2(os + 72) / Em; }
        int c = t["cmap"], nt = U2(c + 2), best = 0, kind = 0; for (int i = 0; i < nt; i++) { int o = c + U4(c + 4 + i * 8 + 4), f = U2(o); if (f == 12 || f == 4 && kind != 12) { best = o; kind = f; } }
        if (kind == 12) { int g = U4(best + 12); for (int i = 0; i < g; i++) { int a = U4(best + 16 + i * 12), b = U4(best + 20 + i * 12), s = U4(best + 24 + i * 12); for (int k = a; k <= b && k - a < 70000; k++) map[k] = (ushort)(s + k - a); } }
        else if (kind == 4) { int sc = U2(best + 6) / 2; for (int i = 0; i < sc; i++) { int e = U2(best + 14 + i * 2), s = U2(best + 16 + sc * 2 + i * 2), dl = U2(best + 16 + sc * 4 + i * 2), ro = best + 16 + sc * 6 + i * 2, r = U2(ro); for (int k = s; k <= e && k < 0xFFFF; k++) { int g = r == 0 ? (k + dl) & 0xFFFF : U2(ro + r + (k - s) * 2); if (r != 0 && g != 0) g = (g + dl) & 0xFFFF; if (g != 0) map[k] = (ushort)g; } } }
        try { int gp; if (t.TryGetValue("GPOS", out gp)) Kern(gp); } catch (IndexOutOfRangeException) { } d = null;
    }
    /* letter pairs set closer, as every browser does */
    List<int> Cover(int o) { var l = new List<int>(); int n = U2(o + 2); if (U2(o) == 1) for (int i = 0; i < n; i++) l.Add(U2(o + 4 + i * 2)); else for (int i = 0; i < n; i++) for (int g = U2(o + 4 + i * 6); g <= U2(o + 6 + i * 6); g++) l.Add(g); return l; }
    Dictionary<int, int> Sort(int o) { var m = new Dictionary<int, int>(); if (U2(o) == 1) { int s = U2(o + 2), n = U2(o + 4); for (int i = 0; i < n; i++) m[s + i] = U2(o + 6 + i * 2); } else { int n = U2(o + 2); for (int i = 0; i < n; i++) for (int g = U2(o + 4 + i * 6); g <= U2(o + 6 + i * 6); g++) m[g] = U2(o + 8 + i * 6); } return m; }
    static int Bits(int v) { int n = 0; while (v != 0) { n += v & 1; v >>= 1; } return n; }
    void Kern(int gp)
    {
        int fl = gp + U2(gp + 6), ll = gp + U2(gp + 8); var use = new SortedSet<int>(); for (int i = 0; i < U2(fl); i++) if (Encoding.ASCII.GetString(d, fl + 2 + i * 6, 4) == "kern") { int f = fl + U2(fl + 6 + i * 6); for (int k = 0; k < U2(f + 2); k++) use.Add(U2(f + 4 + k * 2)); }
        foreach (int li in use)
        {
            int lk = ll + U2(ll + 2 + li * 2), ty = U2(lk); for (int s = 0; s < U2(lk + 4); s++)
            {
                int o = lk + U2(lk + 6 + s * 2), k = ty; if (k == 9) { k = U2(o + 2); o += U4(o + 4); } if (k != 2) continue; var cov = Cover(o + U2(o + 2)); int v1 = U2(o + 4), v2 = U2(o + 6), z = 2 * (Bits(v1) + Bits(v2)); if ((v1 & 4) == 0) continue; int xa = 2 * Bits(v1 & 3);
                if (U2(o) == 1) for (int i = 0; i < cov.Count; i++) { int ps = o + U2(o + 10 + i * 2); for (int p = 0; p < U2(ps); p++) { int r = ps + 2 + p * (2 + z), key = cov[i] << 16 | U2(r); if (!kern.ContainsKey(key)) kern[key] = (short)I2(r + 2 + xa); } }
                else { var c1 = Sort(o + U2(o + 8)); var c2 = Sort(o + U2(o + 10)); int n2 = U2(o + 14); var by = new Dictionary<int, List<int>>(); foreach (var x in c2) { List<int> l; if (!by.TryGetValue(x.Value, out l)) by[x.Value] = l = new List<int>(); l.Add(x.Key); } if (cov.Count > 700) continue; foreach (int g in cov) { int a; c1.TryGetValue(g, out a); for (int b = 1; b < n2; b++) { int v = I2(o + 16 + (a * n2 + b) * z + xa); List<int> l; if (v != 0 && by.TryGetValue(b, out l)) foreach (int h in l) { int key = g << 16 | h; if (!kern.ContainsKey(key)) kern[key] = (short)v; } } } }
            }
        }
    }
    public bool Has(int c) { return map.ContainsKey(c); }
    public ushort Glyph(int c) { ushort g; return map.TryGetValue(c, out g) ? g : (ushort)0; }
    public double Wide(int g) { return wide[g] / Em; }
    public double Pair(int a, int b) { short k; return kern.Count > 0 && kern.TryGetValue(a << 16 | b, out k) ? k / Em : 0; }
}
/* the letters of a style: its font, and what stands in for a letter it lacks */
class Font { public Face[] F; public double Up, Down, Gap; }
struct Glyphs { public Face F; public ushort[] G; public double[] W; public double X; }
static class Type
{
    public static string Dir = "", Windows = Environment.GetFolderPath(Environment.SpecialFolder.Fonts);
    static readonly Dictionary<string, Face> files = new Dictionary<string, Face>(); static readonly Dictionary<string, Font> fonts = new Dictionary<string, Font>();
    static Face Load(string p, int w) { Face f; if (files.TryGetValue(p, out f)) return f; try { f = File.Exists(p) ? new Face(p, w) : null; } catch (Exception) { f = null; } return files[p] = f; }
    static Face Best(string[] at, int[] w, int want) { int b = -1; double k = 1e9; for (int i = 0; i < at.Length; i++) { if (!File.Exists(at[i])) continue; double x = Math.Abs(w[i] - want) + (want <= 500 && w[i] > want && w[i] > 500 || want > 500 && w[i] < want ? 300 : 0); if (x < k) { k = x; b = i; } } return b < 0 ? null : Load(at[b], w[b]); }
    static Face Named(string n, int w, bool it)
    {
        string s = n.ToLowerInvariant(), W = Windows; if (s == "system-ui" || s == "sans-serif" || s == "segoe ui" || s == "-apple-system" || s == "arial" || s == "helvetica" || s == "ui-sans-serif") return Best(it ? new[] { Path.Combine(W, "segoeuii.ttf"), Path.Combine(W, "segoeuiz.ttf") } : new[] { Path.Combine(W, "segoeui.ttf"), Path.Combine(W, "seguisb.ttf"), Path.Combine(W, "segoeuib.ttf") }, it ? new[] { 400, 700 } : new[] { 400, 600, 700 }, w) ?? Best(new[] { Path.Combine(W, "arial.ttf"), Path.Combine(W, "arialbd.ttf"), "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" }, new[] { 400, 700, 401, 699 }, w);
        if (s == "consolas" || s == "monospace" || s == "ui-monospace" || s == "courier new") return Best(new[] { Path.Combine(W, "consola.ttf"), Path.Combine(W, "consolab.ttf"), Path.Combine(W, "cour.ttf"), "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf" }, new[] { 400, 700, 402, 403 }, w);
        if (s == "georgia" || s == "serif" || s == "times new roman") return Best(new[] { Path.Combine(W, "georgia.ttf"), Path.Combine(W, "georgiab.ttf"), Path.Combine(W, "times.ttf"), "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf" }, new[] { 400, 700, 402, 403 }, w);
        string slug = s.Replace(' ', '-'); int[] ws = { 400, 500, 600, 700, 800 }; return Best(ws.Select(x => Path.Combine(Dir, slug + "-" + x + ".ttf")).ToArray(), ws, w);
    }
    public static Font Of(Style s)
    {
        string k = s.Family + "|" + s.Weight + (s.Italic ? "i" : ""); Font f; if (fonts.TryGetValue(k, out f)) return f; var l = new List<Face>(); foreach (string n in Css.Split(s.Family, ',').Concat(new[] { "Segoe UI" })) { var x = Named(n.Trim('"', '\'', ' '), s.Weight, s.Italic); if (x != null && !l.Contains(x)) l.Add(x); }
        foreach (string x in new[] { "seguisym.ttf", "seguiemj.ttf", "msgothic.ttc", "msyh.ttc", "malgun.ttf" }) { string p = Path.Combine(Windows, x); if (File.Exists(p)) l.Add(null); } if (l.Count == 0) throw new FileNotFoundException("no font for " + s.Family); f = new Font { F = l.Where(x => x != null).ToArray() }; f.Up = f.F[0].Up; f.Down = f.F[0].Down; f.Gap = f.F[0].Gap; return fonts[k] = f;
    }
    /* a symbol font is big, so it is only read once a letter needs it */
    static Face[] odd; static readonly Dictionary<int, Face> odds = new Dictionary<int, Face>();
    static Face Odd(int c) { Face f; if (odds.TryGetValue(c, out f)) return f; if (odd == null) odd = new[] { "seguisym.ttf", "msgothic.ttc", "msyh.ttc", "malgun.ttf", "seguiemj.ttf" }.Select(x => Load(Path.Combine(Windows, x), 400)).Concat(new[] { Load("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 400) }).Where(x => x != null).ToArray(); f = odd.FirstOrDefault(x => x.Has(c)); return odds[c] = f; }
    public static double Zero(Style s) { if (s == null) return 8; var f = Of(s).F[0]; return f.Wide(f.Glyph('0')) * s.Size; }
    static readonly Dictionary<Style, Dictionary<string, double>> kept = new Dictionary<Style, Dictionary<string, double>>();
    public static void Forget() { kept.Clear(); }
    public static double Wide(string s, Style t) { if (s.Length == 0) return 0; Dictionary<string, double> m; if (!kept.TryGetValue(t, out m)) kept[t] = m = new Dictionary<string, double>(StringComparer.Ordinal); double w; if (m.TryGetValue(s, out w)) return w; w = 0; foreach (var g in Runs(s, t)) for (int i = 0; i < g.W.Length; i++) w += g.W[i]; return m[s] = w; }
    /* the letters as glyphs, split where the font changes; widths are pixels, letter spacing in */
    public static List<Glyphs> Runs(string s, Style t)
    {
        var f = Of(t); var o = new List<Glyphs>(); Face at = null; var g = new List<ushort>(); var w = new List<double>(); double x = 0, x0 = 0; int last = -1;
        for (int i = 0; i < s.Length; i++)
        {
            int c = s[i]; if (char.IsHighSurrogate(s[i]) && i + 1 < s.Length) { c = char.ConvertToUtf32(s[i], s[i + 1]); i++; } if (c == 0xAD || c == 0x200B || c == 0x200C || c == 0x200D || c == 0xFE0F || c == 0xFE0E) continue; if (c == '\t' || c == '\n') c = ' ';
            Face u = null; if (at != null && at == f.F[0] && at.Has(c)) u = at; else foreach (Face z in f.F) if (z.Has(c)) { u = z; break; } if (u == null) u = Odd(c) ?? f.F[0]; if (u != at) { if (g.Count > 0) o.Add(new Glyphs { F = at, G = g.ToArray(), W = w.ToArray(), X = x0 }); g.Clear(); w.Clear(); at = u; x0 = x; last = -1; }
            ushort n = u.Glyph(c); if (last >= 0) { double k = u.Pair(last, n) * t.Size; if (k != 0) { w[w.Count - 1] += k; x += k; } } double a = u.Wide(n) * t.Size + t.Spacing; g.Add(n); w.Add(a); x += a; last = n;
        }
        if (g.Count > 0) o.Add(new Glyphs { F = at, G = g.ToArray(), W = w.ToArray(), X = x0 }); return o;
    }
}

class Bit { public Node N; public Box In; public Style S; public string T; public char K; public Box B; public bool Gap; } /* K: t words, ( ) an inline element's start and end, a a box in the line, n a new line */
class Frag { public Bit Of; public string T; public double X, W, Y; /* Y: its baseline from the line's top */ }
class Line { public double Y, H, Base, W; public readonly List<Frag> F = new List<Frag>(); }

class Box
{
    public Node N; public Style S; public Box Up, From; public List<Box> Kids = new List<Box>(), Abs; public char Mode; public double X, Y, W, H, BT, BR, BB, BL, PT, PR, PB, PL, MT, MR, MB, ML, SX, SY; public bool AT, AR, AB, AL; public List<Bit> Bits; public List<Line> Lines; public string Says; public List<double[]> Parts;
    public double Lo = -1, Hi = -1; internal double[] last; internal List<double[]> memo; public double PadTop, PadBottom; /* margins that fell through */ public Frag Dots;
    public double InnerW { get { return Math.Max(0, W - BL - BR); } } public double InnerH { get { return Math.Max(0, H - BT - BB); } }
    public double SideW { get { return BL + BR + PL + PR; } } public double SideH { get { return BT + BB + PT + PB; } }
}

static class Lay
{
    /* ── the boxes ── */
    static bool Inline(string d) { return d == "inline" || d.StartsWith("inline-") || d == "contents"; }
    static Box root;
    static Style Bare(Style s) { Style a; if (!s.Under.TryGetValue("~", out a)) { a = s.Child(); a.Display = "block"; s.Under["~"] = a; } return a; }
    static bool Blank(string s) { foreach (char c in s) if (c != ' ' && c != '\n' && c != '\t' && c != '\r') return false; return true; }
    static readonly HashSet<string> solid = new HashSet<string>("svg img canvas input textarea select video iframe progress meter audio".Split(' '));
    static Box Make(Node n, Style s, Box up)
    {
        string d = s.Display; var b = new Box { N = n, S = s, Up = up }; b.Mode = n != null && n.Tag != null && solid.Contains(n.Tag) && !(n.Tag == "svg" && !n.Svg) ? 'r' : d.EndsWith("flex") ? 'f' : d.EndsWith("grid") ? 'g' : d == "table" || d == "inline-table" ? 't' : 'b'; return b;
    }
    static Box Holder(Box b) { for (Box x = b; x != null; x = x.Up) if (x == root || x.S.Position != "static" || x.S.MoveX != null || x.S.MoveY != null) return x; return root; }
    static void Fill(Box b, Node n)
    {
        b.N.B = b; if (b.Mode == 'r') return; var run = new List<Bit>(); bool loose = b.Mode == 'f' || b.Mode == 'g'; Action flush = () => { if (run.Any(x => x.K != 't' || !Blank(x.T) || x.S.White.StartsWith("pre") && b.Mode == 'b')) { var i = new Box { S = Bare(b.S), Up = b, Mode = 'i', Bits = run.ToList() }; foreach (Bit x in run) { x.In = i; if (x.B != null) x.B.Up = i; } b.Kids.Add(i); } run.Clear(); };
        if (b.S.Display == "list-item" && b.S.ListStyle != "none") { int k = 1; for (Node x = n.Next(-1); x != null; x = x.Next(-1)) if (x.Tag == "li") k++; b.Says = b.S.ListStyle == "decimal" ? k + "." : "\u2022"; }
        Add(b, n, b, run, flush, loose); flush();
    }
    /* `b` takes what it holds; `n` is whose children are being read, an inline element of b's when they differ */
    static void Add(Box b, Node n, Box at, List<Bit> run, Action flush, bool loose)
    {
        if (n.Before != null) Pseudo(b, n, n.Before, run, flush, loose); bool shut = n.Tag == "details" && !n.Has("open");
        foreach (Node k in n.Kids)
        {
            if (k.Tag == null) { if (k.Kind == 3 && k.Text != "" && !shut) run.Add(new Bit { N = k, S = n.S, T = k.Text, K = 't' }); continue; }
            Style s = k.S; if (s == null || s.Display == "none") { k.B = null; continue; } if (shut && k.Tag != "summary") continue; if (k.Tag == "br") { run.Add(new Bit { N = k, S = s, K = 'n' }); continue; }
            if (s.Display == "contents") { Add(b, k, at, run, flush, loose); continue; }
            if (s.Position == "absolute" || s.Position == "fixed") { var a = Make(k, s, null); a.From = b; Box h = s.Position == "fixed" ? root : Holder(b); a.Up = h; a.SX = double.NaN; if (h.Abs == null) h.Abs = new List<Box>(); h.Abs.Add(a); if (run.Count > 0 && !loose) run.Add(new Bit { K = 'p', B = a, S = s }); else { a.SY = b.Kids.Count; } Fill(a, k); continue; }
            bool il = Inline(s.Display); if (loose || !il) { if (n != b.N && !loose) { /* a box inside words */ } flush(); var x = Make(k, s, b); b.Kids.Add(x); Fill(x, k); continue; }
            if (s.Display == "inline" && !solid.Contains(k.Tag)) { var x = new Box { N = k, S = s, Up = b, Mode = 's' }; k.B = x; run.Add(new Bit { N = k, S = s, K = '(', B = x }); Add(b, k, at, run, flush, false); run.Add(new Bit { N = k, S = s, K = ')', B = x }); continue; }
            { var x = Make(k, s, b); run.Add(new Bit { N = k, S = s, K = 'a', B = x }); Fill(x, k); }
        }
        if (n.After != null) Pseudo(b, n, n.After, run, flush, loose);
    }
    static void Pseudo(Box b, Node n, Style s, List<Bit> run, Action flush, bool loose)
    {
        if (s.Says == "normal" || s.Says == "none" || s.Display == "none") return; string t = Quoted(s.Says, n); bool abs = s.Position == "absolute" || s.Position == "fixed", il = Inline(s.Display);
        if (!abs && il && s.Display == "inline" && !loose) { if (t != "") run.Add(new Bit { N = n, S = s, T = t, K = 't' }); return; }
        var x = new Box { S = s, Up = b, Mode = s.Display.EndsWith("flex") ? 'f' : 'b' }; if (t != "") { var i = new Box { S = Bare(s), Up = x, Mode = 'i', Bits = new List<Bit> { new Bit { N = n, S = s, T = t, K = 't' } } }; i.Bits[0].In = i; x.Kids.Add(i); }
        if (abs) { x.From = b; Box h = s.Position == "fixed" ? root : Holder(b); x.Up = h; x.SX = double.NaN; x.SY = b.Kids.Count; if (h.Abs == null) h.Abs = new List<Box>(); h.Abs.Add(x); } else if (loose || !il) { flush(); b.Kids.Add(x); } else run.Add(new Bit { N = n, S = s, K = 'a', B = x });
    }
    static string Quoted(string s, Node n)
    {
        var b = new StringBuilder(); foreach (string p in Css.Split(s, ' ')) if (p.StartsWith("attr(")) b.Append(n.Get(p.Substring(5, p.Length - 6).Trim()) ?? ""); else if (p.StartsWith("counter(")) b.Append(Counted(p.Substring(8, p.Length - 9).Split(',')[0].Trim(), n)); else if (p.Length > 1 && (p[0] == '"' || p[0] == '\'')) { string q = p.Substring(1, p.Length - 2); for (int i = 0; i < q.Length; i++) { if (q[i] != '\\') { b.Append(q[i]); continue; } int j = i + 1, c = 0; while (j < q.Length && j < i + 7 && Uri.IsHexDigit(q[j])) { c = c * 16 + Convert.ToInt32(q[j].ToString(), 16); j++; } if (j == i + 1) { if (j < q.Length) b.Append(q[j]); i = j; } else { b.Append(char.ConvertFromUtf32(c)); if (j < q.Length && q[j] == ' ') j++; i = j - 1; } } } return b.ToString();
    }

    /* how many there have been, down to this one */
    static int Counted(string k, Node n) { Node r = n; while (r.Up != null && r.Up.Tag != null && (r == n || r.S == null || r.S.From0 != k)) r = r.Up; int c = 0; foreach (Node x in r.All()) { if (x.S != null && x.S.Count == k && (x == n || x.B != null)) c++; if (x == n) break; } return c; }

    /* ── the whole page ── */
    public static void Page(Dom d)
    {
        foreach (Node n in d.Doc.All()) n.B = null; if (d.Root == null) return; root = Make(d.Root, d.Root.S, null); root.Mode = 'b'; Fill(root, d.Root); Sides(root, Css.Wide);
        Size(root, Css.Wide, Css.Wide, double.NaN, Css.Tall); d.Root.Scrolls = true; double w = 0, h = 0; Reach(root, ref w, ref h, 0, 0, true); d.Root.MaxX = Math.Max(0, w - Css.Wide); if (root.S.OverX == "hidden" || d.Body != null && d.Body.S.OverX == "hidden") d.Root.MaxX = 0; d.Root.MaxY = Math.Max(0, Math.Max(h, root.H) - Css.Tall); if (root.S.OverY == "hidden" || d.Body != null && d.Body.S.OverY == "hidden") d.Root.MaxY = 0;
        d.Root.ScrollY = Math.Min(d.Root.ScrollY, d.Root.MaxY); d.Root.ScrollX = Math.Min(d.Root.ScrollX, d.Root.MaxX);
    }
    static IEnumerable<Box> Held(Box b) { foreach (Box k in b.Kids) yield return k; if (b.Bits != null) foreach (Bit x in b.Bits) if (x.K == 'a') yield return x.B; if (b.Abs != null) foreach (Box k in b.Abs) yield return k; }
    /* how far what is inside goes, which is how far it scrolls */
    static void Reach(Box b, ref double w, ref double h, double x, double y, bool top)
    {
        foreach (Box k in Held(b)) { if (k.S.Position == "fixed") continue; double kx = x + k.X, ky = y + k.Y; if (k.S.MoveX != null) kx += k.S.MoveX.Px(k.W); if (k.S.MoveY != null) ky += k.S.MoveY.Px(k.H); w = Math.Max(w, kx + k.W); h = Math.Max(h, ky + k.H + (k.Mode == 'i' || k.S.Position == "absolute" ? 0 : 0)); if (!k.S.Clips) Reach(k, ref w, ref h, kx, ky, false); }
        if (b.Lines != null) foreach (Line l in b.Lines) w = Math.Max(w, x + l.W);
    }
    static void Scrolling(Box b)
    {
        Node n = b.N; if (n == null || n.B != b) return; bool on = b.S.Clips; n.Scrolls = on && (b.S.OverX == "auto" || b.S.OverY == "auto" || b.S.OverX == "hidden" || b.S.OverY == "hidden"); if (!on) { n.MaxX = n.MaxY = 0; return; }
        double w = 0, h = 0; Reach(b, ref w, ref h, 0, 0, true); if (b.Mode != 'i') h += b.PB; w += b.PR > 0 && b.Mode == 'f' && b.S.FlexDir.StartsWith("row") ? b.PR : 0; n.MaxX = Math.Max(0, Math.Round(w - (b.W - b.BR))); n.MaxY = Math.Max(0, Math.Round(h - (b.H - b.BB))); if (n.ScrollX > n.MaxX) n.ScrollX = n.MaxX; if (n.ScrollY > n.MaxY) n.ScrollY = n.MaxY;
    }
    /* a sticky thing's shift, from what is scrolled now */
    public static double[] Stick(Box b)
    {
        Box s = b.Up; double y = b.Y, x = b.X; while (s != null && !(s.N != null && s.N.Scrolls)) { y += s.Y; x += s.X; s = s.Up; } if (s == null) return new double[] { 0, 0 }; bool top = s.N == s.N.D.Root; double view = top ? Css.Tall : s.InnerH, off = 0, offx = 0, sy = s.N.ScrollY; if (!top) y -= s.BT;
        double room = b.Up.H - b.Up.BB - b.Up.PB - (b.Y + b.H + b.MB); Len t = b.S.Inset[0], u = b.S.Inset[2], l = b.S.Inset[3]; if (t.Is) { double at = t.Px(view) + (top ? 0 : s.PT); if (y - sy < at) off = Math.Max(0, Math.Min(at - (y - sy), room)); } else if (u.Is) { double at = view - u.Px(view) - (top ? 0 : s.PB); if (y + b.H - sy > at) off = -Math.Max(0, Math.Min(y + b.H - sy - at, b.Y - b.Up.BT - b.Up.PT)); } if (l.Is && x - s.N.ScrollX < l.Px(0)) offx = l.Px(0) - (x - s.N.ScrollX); return new[] { offx, off };
    }

    static void Sides(Box b, double cw)
    {
        Style s = b.S; if (b.Mode == 'i') return; b.BT = s.Bw(0); b.BR = s.Bw(1); b.BB = s.Bw(2); b.BL = s.Bw(3); b.PT = s.Pad[0].Px(cw); b.PR = s.Pad[1].Px(cw); b.PB = s.Pad[2].Px(cw); b.PL = s.Pad[3].Px(cw); b.AT = s.Margin[0].K == 1; b.AR = s.Margin[1].K == 1; b.AB = s.Margin[2].K == 1; b.AL = s.Margin[3].K == 1; b.MT = b.AT ? 0 : s.Margin[0].Px(cw); b.MR = b.AR ? 0 : s.Margin[1].Px(cw); b.MB = b.AB ? 0 : s.Margin[2].Px(cw); b.ML = b.AL ? 0 : s.Margin[3].Px(cw);
        /* a tick box drawn the usual way is only its box */ if (b.Mode == 'r' && b.N != null && b.N.Tag == "input" && (b.N.Get("type") == "checkbox" || b.N.Get("type") == "radio")) b.BT = b.BR = b.BB = b.BL = b.PT = b.PR = b.PB = b.PL = 0;
    }
    static double Clamp(double v, double lo, double hi) { return Math.Max(lo, Math.Min(v, hi)); }
    static double Border(Box b, Len l, double of) { double v = l.Px(of); return b.S.Sizing == "border-box" ? Math.Max(v, b.SideW) : v + b.SideW; }
    static double BorderH(Box b, Len l, double of) { double v = l.Px(of); return b.S.Sizing == "border-box" ? Math.Max(v, b.SideH) : v + b.SideH; }
    static bool Definite(Len l, double of) { return l.K == 0 && !(l.Share && (double.IsNaN(of) || double.IsInfinity(of))); }
    static double Limit(Box b, double w, double cw) { Style s = b.S; double lo = 0, hi = double.PositiveInfinity; if (Definite(s.MaxW, cw)) hi = Border(b, s.MaxW, cw); else if (s.MaxW.K == 4) hi = Most(b); else if (s.MaxW.K == 3) hi = Least(b); if (Definite(s.MinW, cw)) lo = Border(b, s.MinW, cw); else if (s.MinW.K == 4) lo = Most(b); else if (s.MinW.K == 3) lo = Least(b); return Math.Max(lo, Math.Min(w, hi)); }
    static double LimitH(Box b, double h, double ch) { Style s = b.S; if (Definite(s.MaxH, ch)) h = Math.Min(h, BorderH(b, s.MaxH, ch)); if (Definite(s.MinH, ch)) h = Math.Max(h, BorderH(b, s.MinH, ch)); return h; }
    /* how wide it is, side to side of its border, in `cw` of room */
    static double Wide(Box b, double cw, bool fill, double h)
    {
        Style s = b.S; double w, room = cw - b.ML - b.MR; if (Definite(s.Width, cw)) w = Border(b, s.Width, cw); else if (s.Width.K == 3) w = Least(b); else if (s.Width.K == 4) w = Most(b); else if (s.Aspect > 0 && b.Mode != 'r' && !fill && !double.IsNaN(h)) w = h * s.Aspect; else if (b.Mode == 'r') w = Solid(b, cw)[0]; else if (fill && s.Width.K != 5 && b.Mode != 't') w = Math.Max(room, b.SideW); else w = Clamp(room, Least(b), Most(b)); return Limit(b, w, cw);
    }

    /* ── the least and the most a box can be wide ── */
    public static double Least(Box b) { Ends(b); return b.Lo; }
    public static double Most(Box b) { Ends(b); return b.Hi; }
    static void Give(Box k, out double lo, out double hi)
    {
        Sides(k, 0); Style s = k.S; double m = k.ML + k.MR; if (k.Mode != 'i' && s.Width.K == 0 && !s.Width.Share) { lo = hi = Border(k, s.Width, 0); } else { Ends(k); lo = k.Lo; hi = k.Hi; if (k.Mode != 'i' && s.Width.Share && (k.Mode == 'r' || true)) { if (k.Mode == 'r') lo = 0; } }
        if (k.Mode != 'i') { if (s.MaxW.K == 0 && !s.MaxW.Share) { double x = Border(k, s.MaxW, 0); lo = Math.Min(lo, x); hi = Math.Min(hi, x); } else if (s.MaxW.K == 0 && k.Mode == 'r') lo = 0; if (s.MinW.K == 0 && !s.MinW.Share) { double x = Border(k, s.MinW, 0); lo = Math.Max(lo, x); hi = Math.Max(hi, x); } } lo += m; hi += m;
    }
    static void Ends(Box b)
    {
        if (b.Lo >= 0) return; double lo = 0, hi = 0, a, z; Sides(b, 0); switch (b.Mode)
        {
            case 'r': { var d = Solid(b, double.NaN); lo = hi = d[0]; b.Lo = lo; b.Hi = hi; return; }
            case 'i': { Words(b, 0, true, out lo, out hi); break; }
            case 'f': { bool row = b.S.FlexDir.StartsWith("row"); double g = b.S.ColGap.Px(0); int n = 0; foreach (Box k in b.Kids) { Give(k, out a, out z); if (row && k.Mode != 'i' && k.S.Basis.K == 0 && !k.S.Basis.Share && k.S.Grow == 0 && k.S.Shrink == 0 && (k.S.MinW.K == 0 || k.S.Clips)) a = z = k.S.Basis.A + k.ML + k.MR; /* a column that neither grows nor shrinks is its own width, whatever is in it */ if (row) { if (b.S.FlexWrap != "nowrap") lo = Math.Max(lo, a); else lo += (k.S.Basis.K == 0 && !k.S.Basis.Share && k.S.Shrink == 0 ? Math.Max(a, k.S.Basis.A) : a) + (n > 0 ? g : 0); hi += (k.S.Basis.K == 0 && !k.S.Basis.Share ? Math.Max(z, k.S.Basis.A + k.ML + k.MR) : z) + (n > 0 ? g : 0); n++; } else { lo = Math.Max(lo, a); hi = Math.Max(hi, z); } } break; }
            case 'g': { var g = new Grid(b, double.NaN, double.NaN); lo = g.Ends(false); hi = g.Ends(true); break; }
            case 't': { Table(b, out lo, out hi); break; }
            default: foreach (Box k in b.Kids) { Give(k, out a, out z); lo = Math.Max(lo, a); hi = Math.Max(hi, z); } break;
        }
        b.Lo = lo + b.SideW; b.Hi = Math.Max(lo, hi) + b.SideW; if (b.Hi - Math.Floor(b.Hi) > 0) b.Hi = Math.Ceiling(b.Hi * 64) / 64;
    }
    /* a picture or a field: its own size, w by h with borders */
    static double[] Solid(Box b, double cw)
    {
        Node n = b.N; Style s = b.S; double w = double.NaN, h = double.NaN, iw = 300, ih = 150, ratio = 0; bool fixedW = Definite(s.Width, cw), fixedH = s.Height.K == 0 && !s.Height.Share; if (fixedW) w = Border(b, s.Width, cw) - b.SideW; if (fixedH) h = BorderH(b, s.Height, 0) - b.SideH;
        string t = n.Tag; double d; if (t == "svg") { string vb = n.Get("viewBox"); double[] v = null; if (vb != null) { v = vb.Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries).Select(x => { double q; Css.IsNum(x, out q); return q; }).ToArray(); if (v.Length == 4 && v[3] > 0) ratio = v[2] / v[3]; } string aw = n.Get("width"), ah = n.Get("height"); bool pw = false; if (aw != null) { Len l = Css.Length(aw, s); if (l.Share) { pw = true; if (double.IsNaN(w) && !double.IsNaN(cw)) w = l.Px(cw); } else iw = l.A; } if (ah != null) { Len l = Css.Length(ah, s); if (!l.Share) ih = l.A; } if (aw == null && ah != null && ratio > 0) iw = ih * ratio; if (ah == null && aw != null && !pw && ratio > 0) ih = iw / ratio; if (aw == null && ah == null) { if (double.IsNaN(w) && double.IsNaN(h) && !double.IsNaN(cw)) w = ratio > 0 ? cw - b.ML - b.MR - b.SideW : 300; } if (ratio == 0 && aw != null && ah != null && ih > 0) ratio = 0; }
        else if (t == "canvas") { iw = Css.IsNum(n.Get("width") ?? "", out d) ? d : 300; ih = Css.IsNum(n.Get("height") ?? "", out d) ? d : 150; ratio = ih > 0 ? iw / ih : 0; } else if (t == "img") { var p = Pic.Size(n.Get("src")); iw = p[0]; ih = p[1]; if (Css.IsNum(n.Get("width") ?? "", out d)) iw = d; if (Css.IsNum(n.Get("height") ?? "", out d)) ih = d; ratio = ih > 0 ? iw / ih : 0; } else if (t == "video" || t == "iframe") { ratio = 0; }
        else if (t == "textarea") { double ch = Type.Zero(s); int c; iw = (int.TryParse(n.Get("cols"), out c) ? c : 20) * ch + 17; int r; ih = (int.TryParse(n.Get("rows"), out r) ? r : 2) * s.LineH(High(s)); }
        else if (t == "select") { iw = 0; foreach (Node o in n.All()) if (o.Tag == "option") iw = Math.Max(iw, Type.Wide(o.Words.Trim(), s)); iw += 22; ih = Math.Max(s.LineH(High(s)), High(s)); }
        else if (t == "input") { string k = n.Get("type"); if (k == "checkbox" || k == "radio") { iw = ih = 13; } else if (k == "range") { iw = 129; ih = 16; } else if (k == "color") { iw = 44; ih = 23; } else if (k == "file") { iw = 240; ih = 21; } else { int z; iw = Math.Ceiling((int.TryParse(n.Get("size"), out z) && z > 0 ? z : 20) * Type.Wide("0", s) * .92 + 8); if (k == "date") iw = Type.Wide("00/00/0000", s) + 30; if (k == "time") iw = Type.Wide("00:00 AM", s) + 30; if (k == "datetime-local") iw = Type.Wide("00/00/0000, 00:00 AM", s) + 30; ih = Math.Max(High(s), 0); if (!double.IsNaN(s.LinePx) || !double.IsNaN(s.LineK)) ih = Math.Max(ih, s.LineH(0)); } } else if (t == "progress" || t == "meter") { iw = 160; ih = 16; }
        if (s.Aspect > 0) ratio = s.Aspect; if (double.IsNaN(w)) w = !double.IsNaN(h) && ratio > 0 ? h * ratio : iw; if (double.IsNaN(h)) h = ratio > 0 ? w / ratio : ih; double W = w + b.SideW, H = h + b.SideH, L = Limit(b, W, cw); if (L != W) { W = L; if (!fixedH && ratio > 0) H = (W - b.SideW) / ratio + b.SideH; } return new[] { W, H };
    }
    public static double High(Style s) { var f = Type.Of(s); return Math.Round(f.Up * s.Size) + Math.Round(f.Down * s.Size) + f.Gap * s.Size; }

    /* ── one box laid out ── `cw` the room it stands in, W and H its border size when already settled (NaN: work it out), ch the height a share of height is of */
    static bool Same(double a, double b) { return a == b || double.IsNaN(a) && double.IsNaN(b); }
    static double Tall(Box b, double cw, double W, double H, double ch) { if (b.memo != null) foreach (var m in b.memo) if (Same(m[0], cw) && Same(m[1], W) && Same(m[2], H) && Same(m[3], ch)) return m[4]; Size(b, cw, W, H, ch); (b.memo ?? (b.memo = new List<double[]>())).Add(new[] { cw, W, H, ch, b.H }); return b.H; }
    static void Size(Box b, double cw, double W, double H, double ch)
    {
        if (b.last != null && Same(b.last[0], cw) && Same(b.last[1], W) && Same(b.last[2], H) && Same(b.last[3], ch)) return; b.last = new[] { cw, W, H, ch }; Style s = b.S;
        if (b.Mode == 'i') { b.W = double.IsNaN(W) ? cw : W; double lo, hi; Words(b, b.W, false, out lo, out hi); if (!double.IsNaN(H)) b.H = H; return; }
        Sides(b, cw); double h = !double.IsNaN(H) ? H : Definite(s.Height, ch) ? LimitH(b, BorderH(b, s.Height, ch), ch) : double.NaN; b.W = double.IsNaN(W) ? Wide(b, cw, true, h) : W;
        if (double.IsNaN(h) && s.Aspect > 0 && b.Mode != 'r') h = LimitH(b, b.W / s.Aspect, ch);
        if (b.Mode == 'r') { var d = Solid(b, cw); b.H = double.IsNaN(h) ? (b.S.Height.K == 1 && d[0] > 0 && d[0] != b.W && Ratio(b) > 0 ? (b.W - b.SideW) / Ratio(b) + b.SideH : d[1]) : h; double want = b.H; b.H = LimitH(b, b.H, ch); if (b.H != want && b.S.Height.K == 1 && b.S.Width.K == 1 && double.IsNaN(h) && Ratio(b) > 0) b.W = Limit(b, (b.H - b.SideH) * Ratio(b) + b.SideW, cw); Scrolling(b); return; }
        double iw = Math.Max(0, b.W - b.SideW), ih = double.IsNaN(h) ? double.NaN : Math.Max(0, h - b.SideH), got; b.PadTop = b.PadBottom = 0;
        switch (b.Mode) { case 'f': got = Flex(b, iw, ih, ch); break; case 'g': got = new Grid(b, iw, ih).Lay(); break; case 't': got = Table(b, iw); break; default: got = b.S.ColW > 0 || b.S.ColN > 1 ? Columns(b, iw, ih, ch) : Stack(b, iw, ih, ch); break; }
        b.H = !double.IsNaN(H) ? H : LimitH(b, double.IsNaN(h) ? got + b.SideH : h, ch);
        if (double.IsNaN(H) && b.Mode == 'f' && b.H != (double.IsNaN(h) ? got + b.SideH : h)) { Flex(b, iw, Math.Max(0, b.H - b.SideH), ch); } if (double.IsNaN(H) && b.Mode == 'g' && double.IsNaN(h) && b.H > got + b.SideH + .01) new Grid(b, iw, b.H - b.SideH).Lay();
        if (b.Mode == 'b' && b.N != null && b.N.Tag == "button") { double free = (b.H - b.SideH - got) / 2; if (free > 0) foreach (Box k in b.Kids) k.Y += free; } if (b.Abs != null) foreach (Box a in b.Abs) Absolute(b, a); Scrolling(b);
    }
    static double Ratio(Box b) { if (b.S.Aspect > 0) return b.S.Aspect; if (b.N.Tag == "svg") { string v = b.N.Get("viewBox"); if (v == null) return 0; var p = v.Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries); double a, c; return p.Length == 4 && Css.IsNum(p[2], out a) && Css.IsNum(p[3], out c) && c > 0 && b.N.Get("height") == null ? a / c : 0; } if (b.N.Tag == "canvas" || b.N.Tag == "img") { var d = Solid(b, double.NaN); return d[1] > 0 ? (d[0] - b.SideW) / Math.Max(1, d[1] - b.SideH) : 0; } return 0; }

    static bool Walls(Box b) { return b.Mode != 'b' || b.S.ColW > 0 || b.S.ColN > 1 || b.S.Clips || b.S.Display == "flow-root" || b.S.Display.StartsWith("inline") || b.S.Display == "table-cell" || b.S.Position == "absolute" || b.S.Position == "fixed" || b == root || b.Up != null && (b.Up.Mode == 'f' || b.Up.Mode == 'g'); }
    static double Join(double a, double b) { return a >= 0 && b >= 0 ? Math.Max(a, b) : a < 0 && b < 0 ? Math.Min(a, b) : a + b; }
    /* one under another, margins shared as a page shares them */
    static double Stack(Box b, double iw, double ih, double ch)
    {
        double y = 0, gap = 0; bool any = false, wall = Walls(b); double x0 = b.BL + b.PL, y0 = b.BT + b.PT; int i = 0;
        foreach (Box k in b.Kids)
        {
            Sides(k, iw); if (k.Mode == 'i') { Size(k, iw, iw, double.NaN, double.NaN); if (k.Lines.Count == 0) { i++; continue; } y += any ? gap : Lead(b, wall, gap); k.X = x0; k.Y = y0 + y; k.SX = 0; y += k.H; gap = 0; any = true; i++; continue; }
            double w = Wide(k, iw, true, Definite(k.S.Height, ih) ? BorderH(k, k.S.Height, ih) : double.NaN); Size(k, iw, w, double.NaN, ih); double mt = Join(k.MT, k.PadTop), mb = Join(k.MB, k.PadBottom); if (k.H == 0 && k.Mode == 'b' && !k.S.Clips && k.SideH == 0) { gap = Join(gap, Join(mt, mb)); k.X = x0 + k.ML; k.Y = y0 + y + gap; i++; continue; }
            gap = Join(gap, mt); y += any ? gap : Lead(b, wall, gap); double free = iw - k.W - k.ML - k.MR; k.X = x0 + k.ML + (k.AL && k.AR ? Math.Max(0, free / 2) : k.AL ? Math.Max(0, free) : b.S.Align == "-webkit-center" ? free / 2 : 0); k.Y = y0 + y; if (k.S.Position == "relative") { if (k.S.Inset[0].Is) k.Y += k.S.Inset[0].Px(ih); else if (k.S.Inset[2].Is) k.Y -= k.S.Inset[2].Px(ih); if (k.S.Inset[3].Is) k.X += k.S.Inset[3].Px(iw); else if (k.S.Inset[1].Is) k.X -= k.S.Inset[1].Px(iw); } y += k.H; gap = mb; any = true; i++;
        }
        if (!wall && b.BB == 0 && b.PB == 0 && b.S.Height.K != 0 && !(b.S.MinH.K == 0 && b.S.MinH.A > 0)) { if (any) b.PadBottom = gap; else { b.PadTop = Join(b.PadTop, gap); } } else y += gap; return y;
    }
    /* the same stack, broken into columns of one height: what may not break stays whole, and a heading keeps to what follows it */
    static double Columns(Box b, double iw, double ih, double ch)
    {
        double gap = b.S.ColGap.Px(iw); if (gap == 0) gap = b.S.Size; int n = b.S.ColW > 0 ? Math.Max(1, (int)Math.Floor((iw + gap) / (b.S.ColW + gap) + .001)) : b.S.ColN; if (b.S.ColN > 0) n = Math.Min(n, b.S.ColN); double w = (iw - gap * (n - 1)) / n, tall; Again(b); tall = Stack(b, w, ih, ch); if (n == 1) return tall;
        double y0 = b.BT + b.PT; var l = new List<Piece>(); Pieces(b, 0, l); if (l.Count == 0) return tall; var g = new List<double[]>(); /* first, last, top, bottom */ for (int i = 0; i < l.Count; i++) { int j = i; while (j + 1 < l.Count && l[j].Glued) j++; g.Add(new[] { i, j, l[i].Y, l[j].Y + l[j].B.H }); i = j; }
        Func<double, List<int>> cut = h => { var at = new List<int> { 0 }; double top = g[0][2]; for (int i = 1; i < g.Count; i++) if (g[i][3] - top > h + .01) { at.Add(i); top = g[i][2]; } return at; };
        double lo = Math.Max(g.Max(x => x[3] - x[2]), (tall - y0) / n / 2), hi = tall; for (int i = 0; i < 30 && hi - lo > .25; i++) { double m = (lo + hi) / 2; if (cut(m).Count <= n) hi = m; else lo = m; } var cuts = cut(hi); double most = 0;
        for (int c = 0; c < cuts.Count; c++) { int from = cuts[c], to = c + 1 < cuts.Count ? cuts[c + 1] : g.Count; double top = c == 0 ? y0 : g[from][2]; most = Math.Max(most, g[to - 1][3] - top); for (int i = (int)g[from][0]; i <= (int)g[to - 1][1]; i++) { l[i].B.X += c * (w + gap); l[i].B.Y -= top - y0; } } foreach (Box k in b.Kids) if (!l.Any(p => p.B == k)) Flat(k, y0, iw, most, l); return most;
    }
    /* the pieces were moved by hand last time, so whatever holds them stacks them afresh */
    static void Again(Box b) { foreach (Box k in b.Kids) if (k.Mode == 'b') { k.last = null; Again(k); } }
    static void Flat(Box k, double y, double w, double h, List<Piece> l) { double d = k.Y - y; k.Y = y; k.W = w - k.ML - k.MR; k.H = h; foreach (Box x in k.Kids) { x.Y += d; if (!l.Any(p => p.B == x)) Flat(x, 0, k.W, h, l); } }
    class Piece { public Box B; public double Y; public bool Glued; }
    static void Pieces(Box b, double y, List<Piece> l)
    {
        foreach (Box k in b.Kids) { if (k.H == 0) continue; bool open = k.Mode == 'b' && !k.S.Whole && !k.S.Clips && k.SideH == 0 && k.S.Position == "static" && k.Kids.Count > 0 && k.Kids.All(x => x.Mode != 'i'); if (open) { int was = l.Count; Pieces(k, y + k.Y, l); if (k.S.Glued && l.Count > was) l[l.Count - 1].Glued = true; } else l.Add(new Piece { B = k, Y = y + k.Y, Glued = k.S.Glued }); }
    }
    static double Lead(Box b, bool wall, double gap) { if (wall || b.BT > 0 || b.PT > 0) return gap; b.PadTop = gap; return 0; }

    static void Absolute(Box h, Box a)
    {
        double cw = h == root && a.S.Position == "fixed" ? Css.Wide : h.InnerW, ch = h == root ? Css.Tall : h.InnerH; Style s = a.S; Sides(a, cw); Len t = s.Inset[0], r = s.Inset[1], u = s.Inset[2], l = s.Inset[3]; double w = double.NaN, H = double.NaN; bool lr = l.Is && r.Is, tb = t.Is && u.Is;
        if (Definite(s.Height, ch)) H = LimitH(a, BorderH(a, s.Height, ch), ch); else if (tb && a.Mode != 'r' && s.Height.K == 1) H = LimitH(a, Math.Max(a.SideH, ch - t.Px(ch) - u.Px(ch) - a.MT - a.MB), ch);
        double room = cw - (l.Is ? l.Px(cw) : 0) - (r.Is ? r.Px(cw) : 0); w = lr && s.Width.K == 1 && a.Mode != 'r' ? Limit(a, Math.Max(a.SideW, room - a.ML - a.MR), cw) : Wide(a, s.Width.Share ? cw : room, false, H); Size(a, cw, w, H, ch);
        double sx = 0, sy = 0; if (!l.Is && !r.Is || !t.Is && !u.Is) { Box f = a.From; double fx = 0, fy = 0; for (Box x = f; x != null && x != h; x = x.Up) { fx += x.X; fy += x.Y; } sx = fx + f.BL + f.PL; sy = fy + f.BT + f.PT; if (f == h) { } if (!double.IsNaN(a.SX)) { sx = fx + a.SX; sy = fy + a.SY; } else if (f.Mode == 'f' || f.Mode == 'g') { bool row = f.Mode == 'g' || f.S.FlexDir.StartsWith("row"); string x = f.Mode == 'g' ? s.JSelf != "auto" ? s.JSelf : f.S.JItems : f.S.Justify, y = s.Self != "auto" ? s.Self : f.S.Items; if (!row) { string z = x; x = y; y = z; } double fw = f.InnerW - f.PL - f.PR - a.W - a.ML - a.MR, fh = f.InnerH - f.PT - f.PB - a.H - a.MT - a.MB; if (x == "center") sx += fw / 2; else if (x == "end") sx += fw; if (y == "center") sy += fh / 2; else if (y == "end") sy += fh; } else { int n = (int)a.SY; if (n > 0 && n <= f.Kids.Count) { Box k = f.Kids[n - 1]; sy = fy + k.Y + k.H + Math.Max(0, k.MB); } } }
        double fx2 = cw - w - a.ML - a.MR; if (lr) { double free = fx2 - l.Px(cw) - r.Px(cw); a.X = h.BL + l.Px(cw) + a.ML + (a.AL && a.AR ? Math.Max(0, free / 2) : a.AL ? free : 0); } else a.X = l.Is ? h.BL + l.Px(cw) + a.ML : r.Is ? h.BL + cw - r.Px(cw) - a.MR - a.W : sx + a.ML;
        if (tb) { double free = ch - a.H - a.MT - a.MB - t.Px(ch) - u.Px(ch); a.Y = h.BT + t.Px(ch) + a.MT + (a.AT && a.AB ? Math.Max(0, free / 2) : a.AT ? free : 0); } else a.Y = t.Is ? h.BT + t.Px(ch) + a.MT : u.Is ? h.BT + ch - u.Px(ch) - a.MB - a.H : sy + a.MT;
    }

    /* ── a row, or a column, that shares its room ── */
    class It { public Box B; public double Base, Lo, Hi, Main, Cross, MM, CM; public bool Done; }
    static double Flex(Box b, double iw, double ih, double ch)
    {
        Style s = b.S; bool row = s.FlexDir.StartsWith("row"), back = s.FlexDir.EndsWith("reverse"), wrap = s.FlexWrap != "nowrap"; double gap = row ? s.ColGap.Px(iw) : s.RowGap.Px(ih), cgap = row ? s.RowGap.Px(ih) : s.ColGap.Px(iw), room = row ? iw : ih, across = row ? ih : iw; var l = new List<It>(); IEnumerable<Box> kids = b.Kids; if (b.Kids.Any(k => k.S.Order != 0 && k.Mode != 'i')) kids = b.Kids.OrderBy(k => k.Mode == 'i' ? 0 : k.S.Order).ToList();
        foreach (Box k in kids)
        {
            Sides(k, iw); var t = new It { B = k }; Style z = k.S; bool words = k.Mode == 'i'; t.MM = row ? k.ML + k.MR : k.MT + k.MB; t.CM = row ? k.MT + k.MB : k.ML + k.MR; Len basis = words ? Len.Auto : z.Basis; t.Hi = double.PositiveInfinity;
            if (row)
            {
                bool wd = !words && Definite(z.Width, iw); if (Definite(basis, iw) && basis.K == 0) t.Base = Math.Max(k.SideW, z.Sizing == "border-box" ? basis.Px(iw) : basis.Px(iw) + k.SideW); else if (wd) t.Base = Border(k, z.Width, iw); else if (!words && z.Width.K == 3) t.Base = Least(k); else if (z.Aspect > 0 && !double.IsNaN(ih) && Self(b, k) == "stretch") t.Base = ih * z.Aspect; else if (k.Mode == 'r') t.Base = Solid(k, iw)[0]; else if (z.Aspect > 0 && Definite(z.Height, ih)) t.Base = BorderH(k, z.Height, ih) * z.Aspect; else t.Base = Most(k);
                if (!words && Definite(z.MinW, iw)) t.Lo = Border(k, z.MinW, iw); else if (words || !z.Clips) { t.Lo = k.Mode == 'r' ? (wd ? Border(k, z.Width, iw) : Solid(k, iw)[0]) : wd ? Math.Min(Border(k, z.Width, iw), Least(k)) : Least(k); if (z.MinW.K == 4) t.Lo = Most(k); } else t.Lo = k.SideW; if (!words && Definite(z.MaxW, iw)) t.Hi = Border(k, z.MaxW, iw); t.Lo = Math.Min(t.Lo, words || !Definite(z.MinW, iw) ? t.Hi : double.PositiveInfinity);
            }
            else
            {
                double w = Cross(b, k, iw); if (Definite(basis, ih) && basis.K == 0 && !(double.IsNaN(ih) && (basis.Share || (object)basis == (object)Len.Bare))) t.Base = Math.Max(k.SideH, basis.Px(ih)); else t.Base = Tall(k, iw, w, double.NaN, ih); if (!words && Definite(z.MinH, ih)) t.Lo = BorderH(k, z.MinH, ih); else if (words || !z.Clips) { double c = Tall(k, iw, w, double.NaN, ih); t.Lo = Definite(z.Height, ih) && !words ? Math.Min(c, BorderH(k, z.Height, ih)) : c; } else t.Lo = 0; if (!words && Definite(z.MaxH, ih)) t.Hi = BorderH(k, z.MaxH, ih); if (words || !Definite(z.MinH, ih)) t.Lo = Math.Min(t.Lo, t.Hi);
            }
            if (row && k.Mode == 'r' && z.Width.K == 1 && z.Height.K == 1 && z.MaxH.Is && Ratio(k) > 0) { double q = LimitH(k, double.MaxValue, ih); if (q < double.MaxValue) { t.Hi = Math.Min(t.Hi, (q - k.SideH) * Ratio(k) + k.SideW); t.Lo = Math.Min(t.Lo, t.Hi); } } /* a picture held to a height is held to the width that goes with it */
            t.Main = Math.Max(t.Lo, Math.Min(t.Base, t.Hi)); l.Add(t);
        }
        var lines = new List<List<It>>(); double used = 0; foreach (It t in l) { double m = t.Main + t.MM; if (lines.Count == 0 || wrap && !double.IsNaN(room) && used + gap + m > room + .01) { lines.Add(new List<It>()); used = m; } else used += gap + m; lines[lines.Count - 1].Add(t); }
        var tall = new double[lines.Count]; double most = 0; for (int i = 0; i < lines.Count; i++)
        {
            var q = lines[i]; if (!double.IsNaN(room)) Share(q, room - gap * (q.Count - 1)); double up = 0, down = 0, c = 0;
            foreach (It t in q) { Box k = t.B; if (row) { t.Cross = Tall(k, iw, t.Main, k.Mode != 'i' && Definite(k.S.Height, ih) ? LimitH(k, BorderH(k, k.S.Height, ih), ih) : double.NaN, ih); if (Self(b, k) == "baseline") { Size(k, iw, t.Main, double.NaN, ih); double z = Base(k) + k.MT; up = Math.Max(up, z); down = Math.Max(down, t.Cross + t.CM - z); } else c = Math.Max(c, t.Cross + t.CM); } else { t.Cross = Cross(b, k, iw); c = Math.Max(c, t.Cross + t.CM); } } tall[i] = Math.Max(c, up + down); most = Math.Max(most, q.Sum(t => t.Main + t.MM) + gap * (q.Count - 1));
        }
        if (!wrap && lines.Count == 1 && !double.IsNaN(across)) tall[0] = across; double sum = tall.Sum() + cgap * Math.Max(0, lines.Count - 1), at = 0, step = 0; if (wrap && !double.IsNaN(across) && lines.Count > 0) { double free = across - sum; string c = s.Content; if (c == "normal" || c == "stretch") { if (free > 0) for (int i = 0; i < tall.Length; i++) tall[i] += free / tall.Length; } else Spread(c, free, lines.Count, out at, out step); }
        double x0 = b.BL + b.PL, y0 = b.BT + b.PT, main = double.IsNaN(room) ? most : room; for (int i = 0; i < lines.Count; i++)
        {
            var q = lines[i]; double free = main - q.Sum(t => t.Main + t.MM) - gap * (q.Count - 1), off = 0, sp = 0; int autos = q.Sum(t => (row ? t.B.AL : t.B.AT) ? 1 : 0) + q.Sum(t => (row ? t.B.AR : t.B.AB) ? 1 : 0); double each = autos > 0 && free > 0 ? free / autos : 0; if (autos == 0 || free < 0) Spread(back ? (s.Justify == "end" ? "start" : s.Justify == "start" || s.Justify == "normal" ? "end" : s.Justify) : s.Justify, free, q.Count, out off, out sp); double p = off, up = 0;
            if (row) foreach (It t in q) if (Self(b, t.B) == "baseline") up = Math.Max(up, Base(t.B) + t.B.MT);
            foreach (It t in back ? Enumerable.Reverse(q) : q)
            {
                Box k = t.B; string how = Self(b, k); bool words = k.Mode == 'i', can = how == "stretch" && (words || (row ? k.S.Height.K == 1 : k.S.Width.K == 1) && !(row ? k.AT || k.AB : k.AL || k.AR)); double room2 = tall[i] - t.CM, w, h; if (row) { w = t.Main; h = can && !(k.S.Aspect > 0 && k.Mode != 'r') ? words ? double.NaN : LimitH(k, Math.Max(room2, k.SideH), ih) : !words && Definite(k.S.Height, ih) ? LimitH(k, BorderH(k, k.S.Height, ih), ih) : double.NaN; if (can && k.Mode == 'r' && k.N.Tag != "input" && k.N.Tag != "select" && k.N.Tag != "textarea" && k.S.Height.K != 1) h = double.NaN; } else { w = t.Cross; h = double.IsNaN(ih) && t.Main == t.Base && k.S.Grow == 0 && !(k.S.Basis.K == 0) ? double.NaN : t.Main; }
                Size(k, iw, w, h, row ? ih : ih); double cs = row ? k.H : k.W, co = 0, cf = room2 - cs; bool a1 = row ? k.AT : k.AL, a2 = row ? k.AB : k.AR; if (a1 || a2) co = Math.Max(0, a1 && a2 ? cf / 2 : a1 ? cf : 0); else if (how == "center") co = cf / 2; else if (how == "end") co = cf; else if (how == "baseline" && row) co = up - Base(k) - k.MT; if (s.FlexWrap == "wrap-reverse") co = cf - co;
                if ((row ? k.AL : k.AT)) p += each; double mpos = p + (row ? k.ML : k.MT), cpos = at + co + (row ? k.MT : k.ML); k.X = x0 + (row ? mpos : cpos); k.Y = y0 + (row ? cpos : mpos); p = mpos + (row ? k.W : k.H) + (row ? k.MR : k.MB) + gap + sp; if ((row ? k.AR : k.AB)) p += each; if (!words && k.S.Position == "relative") Nudge(k, iw, ih);
            }
            at += tall[i] + cgap + step;
        }
        return row ? sum : most;
    }
    static void Nudge(Box k, double iw, double ih) { if (k.S.Inset[0].Is) k.Y += k.S.Inset[0].Px(ih); else if (k.S.Inset[2].Is) k.Y -= k.S.Inset[2].Px(ih); if (k.S.Inset[3].Is) k.X += k.S.Inset[3].Px(iw); else if (k.S.Inset[1].Is) k.X -= k.S.Inset[1].Px(iw); }
    static string Self(Box b, Box k) { string a = k.Mode == 'i' || k.S.Self == "auto" ? b.S.Items : k.S.Self; return a == "normal" ? "stretch" : a; }
    static double Cross(Box b, Box k, double iw) { if (k.Mode == 'i') return Self(b, k) == "stretch" ? iw : Math.Min(Most(k), Math.Max(iw, Least(k))); return Wide(k, iw, Self(b, k) == "stretch" && !k.AL && !k.AR, double.NaN); }
    static void Spread(string how, double free, int n, out double off, out double gap) { off = gap = 0; switch (how) { case "center": off = free / 2; break; case "end": off = free; break; case "space-between": if (n > 1 && free > 0) gap = free / (n - 1); break; case "space-around": if (free > 0) { gap = free / n; off = gap / 2; } break; case "space-evenly": if (free > 0) { gap = free / (n + 1); off = gap; } break; } }
    static void Share(List<It> q, double room)
    {
        double sum = q.Sum(t => t.Main + t.MM); bool grow = sum < room; foreach (It t in q) { double f = grow ? t.B.Mode == 'i' ? 0 : t.B.S.Grow : t.B.Mode == 'i' ? 1 : t.B.S.Shrink; t.Done = f == 0 || (grow ? t.Base > t.Main : t.Base < t.Main); }
        for (int guard = 0; guard < 20; guard++)
        {
            var open = q.Where(t => !t.Done).ToList(); if (open.Count == 0) return; double free = room - q.Sum(t => t.MM + (t.Done ? t.Main : t.Base)); double f = open.Sum(t => grow ? t.B.S.Grow : (t.B.Mode == 'i' ? 1 : t.B.S.Shrink) * t.Base); if (grow) { double g = open.Sum(t => t.B.S.Grow); if (g < 1) free = Math.Min(free, free * g); } double off = 0; foreach (It t in open) { double sh = grow ? t.B.S.Grow : (t.B.Mode == 'i' ? 1 : t.B.S.Shrink) * t.Base, v = t.Base + (f == 0 ? 0 : free * sh / f), c = Math.Max(t.Lo, Math.Min(v, t.Hi)); t.Main = c; t.Cross = c - v; off += c - v; }
            if (Math.Abs(off) < .001) return; foreach (It t in open) if (off > 0 ? t.Cross > 0 : t.Cross < 0) t.Done = true;
        }
    }
    /* where its first line of words stands, from its top */
    static double Base(Box b) { double r = Base0(b); return double.IsNaN(r) ? b.H : r; }
    static double Base0(Box b)
    {
        if (b.Mode == 'i') return b.Lines.Count > 0 ? b.Lines[0].Y + b.Lines[0].Base : double.NaN; if (b.Mode == 'r') { if (b.N.Tag == "input" || b.N.Tag == "select" || b.N.Tag == "textarea") { if (b.N.Get("type") == "checkbox" || b.N.Get("type") == "radio") return b.H; var f = Type.Of(b.S); double c = High(b.S); return (b.N.Tag == "textarea" ? b.BT + b.PT : (b.H - c) / 2 + 0) + Math.Round(f.Up * b.S.Size); } return double.NaN; }
        foreach (Box k in b.Kids) { double r = Base0(k); if (!double.IsNaN(r)) return k.Y + r; } return double.NaN;
    }

    /* ── a table ── */
    static List<Box> Trs(Box b) { var l = new List<Box>(); foreach (Box k in b.Kids) if (k.S.Display == "table-row") l.Add(k); else if (k.S.Display.StartsWith("table-") && k.S.Display.EndsWith("group")) l.AddRange(k.Kids.Where(x => x.S.Display == "table-row")); return l; }
    static int Span(Box c) { int n; return c.N != null && int.TryParse(c.N.Get("colspan"), out n) && n > 0 ? n : 1; }
    static void Cols(Box b, out double[] lo, out double[] hi, out double[] set)
    {
        var rows = Trs(b); int n = rows.Count == 0 ? 0 : rows.Max(r => r.Kids.Where(c => c.Mode != 'i').Sum(c => Span(c))); lo = new double[n]; hi = new double[n]; set = new double[n]; for (int i = 0; i < n; i++) set[i] = double.NaN;
        for (int pass = 0; pass < 2; pass++) foreach (Box r in rows) { int c = 0; foreach (Box k in r.Kids) { if (k.Mode == 'i') continue; int sp = Span(k); double a, z; Give(k, out a, out z); a -= k.ML + k.MR; z -= k.ML + k.MR; if (sp == 1 && pass == 0) { if (k.S.Width.K == 0) { if (k.S.Width.Share) set[c] = -k.S.Width.P; else { set[c] = Math.Max(a, z); z = Math.Max(a, z); } } lo[c] = Math.Max(lo[c], a); hi[c] = Math.Max(hi[c], z); } else if (sp > 1 && pass == 1) { double sl = 0, sh = 0; for (int i = c; i < c + sp && i < n; i++) { sl += lo[i]; sh += hi[i]; } for (int i = c; i < c + sp && i < n; i++) { if (a > sl) lo[i] += (a - sl) / sp; if (z > sh) hi[i] += (z - sh) / sp; } } c += sp; } }
    }
    static double Between(Box b) { return b.S.Collapse == "collapse" ? 0 : 2; }
    static void Table(Box b, out double lo, out double hi) { double[] a, z, s; Cols(b, out a, out z, out s); double g = Between(b) * (a.Length + 1); lo = a.Sum() + g; hi = z.Sum() + g; }
    static double Table(Box b, double iw)
    {
        double[] lo, hi, set; Cols(b, out lo, out hi, out set); int n = lo.Length; double g = Between(b), room = iw - g * (n + 1), sl = lo.Sum(), sh = hi.Sum(); var w = new double[n]; for (int i = 0; i < n; i++) if (set[i] < 0) { hi[i] = Math.Max(lo[i], -set[i] * room); } sh = hi.Sum(); if (room >= sh) { var open = Enumerable.Range(0, n).Where(i => double.IsNaN(set[i])).ToList(); double os = open.Sum(i => hi[i]); for (int i = 0; i < n; i++) w[i] = hi[i] + (open.Count == 0 ? (room - sh) / n : open.Contains(i) ? (os == 0 ? (room - sh) / open.Count : (room - sh) * hi[i] / os) : 0); } else for (int i = 0; i < n; i++) w[i] = lo[i] + (sh == sl ? 0 : Math.Max(0, room - sl) * (hi[i] - lo[i]) / (sh - sl));
        double y = b.BT + b.PT; Func<Box, double, double> row = (r, y1) => { double h = 0, x = g; int c = 0; Sides(r, iw); r.BT = r.BR = r.BB = r.BL = r.PT = r.PR = r.PB = r.PL = 0; var cells = r.Kids.Where(k => k.Mode != 'i').ToList(); foreach (Box k in cells) { int sp = Span(k); double cw = 0; for (int i = c; i < c + sp && i < n; i++) cw += w[i] + (i > c ? g : 0); c += sp; Size(k, cw, cw, double.NaN, double.NaN); k.X = x; x += cw + g; h = Math.Max(h, k.H); } if (r.S.Height.K == 0) h = Math.Max(h, r.S.Height.Px(0)); foreach (Box k in cells) { double was = k.H, d = h - was; k.Y = 0; k.H = h; double sh2 = k.S.VAlign == "middle" ? d / 2 : k.S.VAlign == "bottom" ? d : 0; if (sh2 > 0) foreach (Box q in k.Kids) q.Y += sh2; k.last = null; } r.X = 0; r.Y = y1; r.W = iw; r.H = h; return h; };
        y = 0; double x0 = b.BL + b.PL, y0 = b.BT + b.PT; y += g; foreach (Box k in b.Kids) { if (k.S.Display == "table-row") { double h = row(k, 0); k.X = x0; k.Y = y0 + y; y += h + g; } else if (k.S.Display.StartsWith("table-") && k.S.Display.EndsWith("group")) { double t = 0; Sides(k, iw); foreach (Box r in k.Kids.Where(z => z.S.Display == "table-row")) { double h = row(r, t); t += h + g; } k.X = x0; k.Y = y0 + y; k.W = iw; k.H = Math.Max(0, t - g); y += t; } else if (k.Mode != 'i') { Size(k, iw, iw, double.NaN, double.NaN); k.X = x0; k.Y = y0 + y; y += k.H; } } return y;
    }

    /* ── a grid ── */
    class Track { public double Lo, Hi = double.PositiveInfinity, Fr; public byte A, Z; /* 0 fixed, 1 least, 2 most, 3 auto */ public double Size, Max; public string[] Names; }
    class Grid
    {
        readonly Box b; readonly double iw, ih; readonly List<Box> kids = new List<Box>(); readonly List<int[]> at = new List<int[]>(); List<Track> cols, rows; readonly double cg, rg;
        public Grid(Box box, double w, double h)
        {
            b = box; iw = w; ih = h; Style s = b.S; cg = s.ColGap.Px(w); rg = s.RowGap.Px(h); IEnumerable<Box> l = b.Kids; if (b.Kids.Any(k => k.S.Order != 0)) l = b.Kids.OrderBy(k => k.S.Order); kids.AddRange(l); cols = Read(s.Cols, w, cg); rows = Read(s.Rows, h, rg); Place();
        }
        List<Track> Read(string v, double room, double gap)
        {
            var o = new List<Track>(); if (v == "none" || v == "subgrid") return o; string[] names = null; foreach (string t in Css.Split(v, ' '))
            {
                if (t.StartsWith("[")) { names = t.Trim('[', ']').Split(' '); continue; } if (t.StartsWith("repeat(")) { var p = Css.Split(t.Substring(7, t.Length - 8), ','); string body = string.Join(",", p.Skip(1)); var one = Read(body, room, gap); int n; if (!int.TryParse(p[0], out n)) { double w = one.Sum(x => x.A == 0 ? Math.Max(x.Lo, 0) : double.IsInfinity(x.Hi) ? 0 : x.Hi) + gap * (one.Count - 1); if (double.IsNaN(room) || w <= 0) n = 1; else n = Math.Max(1, (int)Math.Floor((room + gap + .001) / (w + gap))); if (p[0] == "auto-fit") { int used = Math.Max(1, kids.Count); if (n * one.Count > used) n = Math.Max(1, (used + one.Count - 1) / one.Count); } } for (int i = 0; i < n; i++) o.AddRange(i == 0 ? one : Read(body, room, gap)); continue; } o.Add(One(t, room)); if (names != null) { o[o.Count - 1].Names = names; names = null; }
            }
            return o;
        }
        Track One(string t, double room)
        {
            var k = new Track(); if (t.StartsWith("minmax(")) { var p = Css.Split(t.Substring(7, t.Length - 8), ','); Track a = One(p[0], room), z = One(p[1], room); k.A = a.A; k.Lo = a.Lo; k.Z = z.Z; k.Fr = z.Fr; k.Hi = z.Fr > 0 ? double.PositiveInfinity : z.A == 0 ? z.Lo : double.PositiveInfinity; return k; } if (t.StartsWith("fit-content(")) { k.A = 3; k.Z = 3; k.Hi = Css.Length(t.Substring(12, t.Length - 13), b.S).Px(room); return k; }
            if (t.EndsWith("fr")) { double f; Css.IsNum(t.Substring(0, t.Length - 2), out f); k.Fr = f; k.A = 3; k.Z = 0; return k; } if (t == "auto") { k.A = k.Z = 3; return k; } if (t == "min-content") { k.A = k.Z = 1; return k; } if (t == "max-content") { k.A = k.Z = 2; return k; } Len l = Css.Length(t, b.S); if (l.Share && double.IsNaN(room)) { k.A = k.Z = 3; return k; } k.Lo = k.Hi = l.Px(room); return k;
        }
        void Place()
        {
            Style s = b.S; bool col = s.Flow.StartsWith("column"), dense = s.Flow.Contains("dense"); var area = new Dictionary<string, int[]>(); if (s.Areas != "none") { int r = 0; foreach (string q in Css.Split(s.Areas, ' ')) { var c = q.Trim('"', '\'').Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); for (int i = 0; i < c.Length; i++) { int[] a; if (!area.TryGetValue(c[i], out a)) area[c[i]] = a = new[] { r, i, r + 1, i + 1 }; a[2] = r + 1; a[3] = Math.Max(a[3], i + 1); } r++; while (cols.Count < c.Length) cols.Add(One("auto", iw)); } while (rows.Count < r) rows.Add(One(s.AutoRows, ih)); }
            int nc = Math.Max(1, cols.Count); var taken = new HashSet<long>(); Func<int, int, int, int, bool> free = (r, c, rs, cs) => { for (int y = r; y < r + rs; y++) for (int x = c; x < c + cs; x++) if (taken.Contains((long)y << 32 | (uint)x)) return false; return true; }; Action<int, int, int, int> take = (r, c, rs, cs) => { for (int y = r; y < r + rs; y++) for (int x = c; x < c + cs; x++) taken.Add((long)y << 32 | (uint)x); };
            foreach (Box k in kids) { var p = new[] { -1, -1, 1, 1 }; if (k.Mode != 'i') { int[] a; if (area.TryGetValue(k.S.Spot[0], out a)) { p[0] = a[0]; p[1] = a[1]; p[2] = a[2] - a[0]; p[3] = a[3] - a[1]; } else { Axis(k.S.Spot[1], k.S.Spot[3], nc, cols, out p[1], out p[3]); Axis(k.S.Spot[0], k.S.Spot[2], Math.Max(1, rows.Count), rows, out p[0], out p[2]); } } at.Add(p); }
            int most = nc; foreach (var p in at) if (p[1] >= 0) most = Math.Max(most, p[1] + p[3]); else most = Math.Max(most, p[3]); if (!col) { while (cols.Count < most) cols.Add(One(s.AutoCols, iw)); nc = cols.Count; } foreach (var p in at) if (p[0] >= 0 && p[1] >= 0) take(p[0], p[1], p[2], p[3]);
            int cr = 0, cc = 0, nr = Math.Max(1, rows.Count); if (col) { foreach (var p in at) if (p[0] >= 0 && p[1] < 0) { int c = 0; while (!free(p[0], c, p[2], p[3])) c++; p[1] = c; take(p[0], c, p[2], p[3]); } foreach (var p in at) if (p[0] < 0) { int r = dense ? 0 : cr, c = p[1] >= 0 ? p[1] : dense ? 0 : cc; while (true) { if (r + p[2] > nr && r > 0) { r = 0; c++; if (p[1] >= 0) { nr++; c = p[1]; } continue; } if (free(r, c, p[2], p[3])) break; r++; } p[0] = r; p[1] = c; take(r, c, p[2], p[3]); cr = r; cc = c; } }
            else { foreach (var p in at) if (p[0] >= 0 && p[1] < 0) { int c = 0; while (!free(p[0], c, p[2], p[3])) c++; p[1] = c; take(p[0], c, p[2], p[3]); } foreach (var p in at) if (p[0] < 0) { int r = dense ? 0 : cr, c = p[1] >= 0 ? p[1] : dense ? 0 : cc; if (p[1] >= 0 && !dense && p[1] < cc) r++; while (true) { if (p[1] < 0 && c + p[3] > nc && c > 0) { c = 0; r++; continue; } if (free(r, c, p[2], p[3])) break; if (p[1] >= 0) r++; else c++; } p[0] = r; p[1] = c; take(r, c, p[2], p[3]); cr = r; cc = c; } }
            foreach (var p in at) { while (cols.Count < p[1] + p[3]) cols.Add(One(s.AutoCols, iw)); while (rows.Count < p[0] + p[2]) rows.Add(Auto(rows.Count)); }
        }
        Track Auto(int i) { var l = Css.Split(b.S.AutoRows, ' '); return One(l[i % l.Count], ih); }
        static int Line(string v, int n, List<Track> t) { int i; if (int.TryParse(v, out i)) return i > 0 ? i - 1 : n + 1 + i; for (int k = 0; k < t.Count; k++) if (t[k].Names != null && (t[k].Names.Contains(v) || t[k].Names.Contains(v + "-start"))) return k; return -1; }
        static void Axis(string a, string z, int n, List<Track> t, out int from, out int span) { from = -1; span = 1; int sp; if (a.StartsWith("span") && int.TryParse(a.Substring(4).Trim(), out sp)) span = sp; else if (a != "auto") from = Line(a, n, t); if (z.StartsWith("span") && int.TryParse(z.Substring(4).Trim(), out sp)) span = sp; else if (z != "auto" && z != a) { int e = Line(z, n, t); if (e >= 0) { if (from < 0) { if (a.StartsWith("span")) from = Math.Max(0, e - span); else from = Math.Max(0, e - 1); } else if (e > from) span = e - from; else if (e < from) { int q = from; from = e; span = q - e; } } } if (from >= 0 && z == "auto" && !a.StartsWith("span")) span = 1; }

        void Fit(List<Track> t, double room, double gap, Func<int, bool, double> need, Func<int, int[]> span, string how)
        {
            foreach (Track k in t) { k.Size = k.A == 0 ? k.Lo : 0; k.Max = k.Size; } for (int i = 0; i < kids.Count; i++) { var p = span(i); if (p[1] != 1) continue; Track k = t[p[0]]; if (k.A != 0) k.Size = Math.Max(k.Size, need(i, k.A == 2)); if (k.Z != 0) k.Max = Math.Max(k.Max, need(i, k.Z != 1)); else if (k.Fr > 0) k.Max = Math.Max(k.Max, need(i, true)); }
            foreach (int i in Enumerable.Range(0, kids.Count).Where(i => span(i)[1] > 1).OrderBy(i => span(i)[1])) { var p = span(i); var on = t.Skip(p[0]).Take(p[1]).ToList(); if (on.Any(k => k.Fr > 0) && !double.IsNaN(room)) { double miss0 = need(i, false) - on.Sum(k => k.Size) - gap * (p[1] - 1); var fr = on.Where(k => k.Fr > 0 && k.A != 0).ToList(); if (miss0 > 0 && fr.Count > 0) { double f = fr.Sum(k => k.Fr); foreach (Track k in fr) k.Size += miss0 * k.Fr / f; } continue; } var grow = on.Where(k => k.A != 0).ToList(); double miss = need(i, false) - on.Sum(k => k.Size) - gap * (p[1] - 1); if (miss > 0 && grow.Count > 0) foreach (Track k in grow) k.Size += miss / grow.Count; var big = on.Where(k => k.Z != 0).ToList(); double m2 = need(i, true) - on.Sum(k => Math.Max(k.Max, k.Size)) - gap * (p[1] - 1); if (m2 > 0 && big.Count > 0) foreach (Track k in big) k.Max = Math.Max(k.Max, k.Size) + m2 / big.Count; }
            foreach (Track k in t) { k.Max = k.Z == 0 && k.Fr == 0 ? Math.Max(k.Hi, k.Size) : Math.Max(k.Max, k.Size); if (k.Z == 3 && !double.IsInfinity(k.Hi)) k.Max = Math.Min(k.Max, Math.Max(k.Size, k.Hi)); } double gaps = gap * Math.Max(0, t.Count - 1);
            if (double.IsNaN(room)) { double fr = 0; foreach (Track k in t) if (k.Fr > 0) fr = Math.Max(fr, k.Max / Math.Max(k.Fr, 1)); foreach (Track k in t) k.Size = k.Fr > 0 ? Math.Max(k.Size, fr * k.Fr) : k.Max; return; }
            double free = room - gaps - t.Sum(k => k.Size); var up = t.Where(k => k.Fr == 0 && k.Max > k.Size).ToList(); while (free > .001 && up.Count > 0) { double each = free / up.Count; foreach (Track k in up) { double g = Math.Min(each, k.Max - k.Size); k.Size += g; free -= g; } up = up.Where(k => k.Max > k.Size + .001).ToList(); }
            var frs = t.Where(k => k.Fr > 0).ToList(); if (frs.Count > 0) { double left = room - gaps - t.Where(k => k.Fr == 0).Sum(k => k.Size); var open = frs.ToList(); while (open.Count > 0) { double f = open.Sum(k => k.Fr), one = Math.Max(0, left) / Math.Max(f, 1); var stuck = open.Where(k => k.Size > one * k.Fr + .001).ToList(); if (stuck.Count == 0) { foreach (Track k in open) k.Size = one * k.Fr; break; } foreach (Track k in stuck) { left -= k.Size; open.Remove(k); } } return; }
            if ((how == "normal" || how == "stretch") && free > .001) { var a = t.Where(k => k.Z == 3 && double.IsInfinity(k.Hi)).ToList(); foreach (Track k in a) k.Size += free / a.Count; }
        }
        double Need(int i, bool most) { Box k = kids[i]; double lo, hi; Give(k, out lo, out hi); if (!most && k.Mode != 'i' && k.S.Clips && k.S.Width.K != 0) { return (k.S.MinW.K == 0 ? Border(k, k.S.MinW, 0) : k.SideW) + k.ML + k.MR; } if (!most && k.Mode != 'i' && k.S.MinW.K == 0 && k.S.Width.K != 0) { double m = Border(k, k.S.MinW, 0) + k.ML + k.MR; return m; } return most ? hi : lo; }
        public double Ends(bool most) { Fit(cols, double.NaN, cg, (i, m) => most ? Need(i, m) : Need(i, false), i => new[] { at[i][1], at[i][3] }, "start"); return cols.Sum(k => k.Size) + cg * Math.Max(0, cols.Count - 1); }
        static string How(string self, string all) { string a = self == "auto" ? all : self; return a == "normal" ? "stretch" : a; }
        public double Lay()
        {
            Style s = b.S; Fit(cols, iw, cg, Need, i => new[] { at[i][1], at[i][3] }, s.Justify); double co, cs, ro, rs; double cu = cols.Sum(k => k.Size) + cg * Math.Max(0, cols.Count - 1); Spread(s.Justify, iw - cu, cols.Count, out co, out cs); var cx = new double[cols.Count + 1]; cx[0] = co; for (int i = 0; i < cols.Count; i++) cx[i + 1] = cx[i] + cols[i].Size + cg + cs;
            Func<int, double> wide = i => cx[at[i][1] + at[i][3]] - cx[at[i][1]] - cg - cs; var w = new double[kids.Count]; for (int i = 0; i < kids.Count; i++) { Box k = kids[i]; Sides(k, wide(i)); w[i] = k.Mode == 'i' ? (How("auto", s.JItems) == "stretch" ? wide(i) : Math.Min(Most(k), wide(i))) : Wide(k, wide(i), How(k.S.JSelf, s.JItems) == "stretch" && !k.AL && !k.AR, double.NaN); }
            double[] ch = new double[kids.Count]; for (int i = 0; i < kids.Count; i++) ch[i] = double.NaN; if (!double.IsNaN(ih) || rows.All(r => r.A == 0)) for (int i = 0; i < kids.Count; i++) if (rows.Skip(at[i][0]).Take(at[i][2]).All(r => r.A == 0 && r.Fr == 0)) ch[i] = rows.Skip(at[i][0]).Take(at[i][2]).Sum(r => r.Lo) + rg * (at[i][2] - 1);
            Func<int, bool, double> tall = (i, most) => { Box k = kids[i]; double h = Tall(k, wide(i), w[i], double.NaN, double.NaN) + k.MT + k.MB; if (!most && k.Mode != 'i' && k.S.Clips && !double.IsNaN(ih) && k.S.Height.K != 0) return (k.S.MinH.K == 0 ? BorderH(k, k.S.MinH, 0) : k.SideH) + k.MT + k.MB; return h; }; Fit(rows, ih, rg, tall, i => new[] { at[i][0], at[i][2] }, s.Content); double ru = rows.Sum(k => k.Size) + rg * Math.Max(0, rows.Count - 1); ro = rs = 0; if (!double.IsNaN(ih)) Spread(s.Content, ih - ru, rows.Count, out ro, out rs); var ry = new double[rows.Count + 1]; ry[0] = ro; for (int i = 0; i < rows.Count; i++) ry[i + 1] = ry[i] + rows[i].Size + rg + rs;
            double x0 = b.BL + b.PL, y0 = b.BT + b.PT; var up = new Dictionary<int, double>(); for (int i = 0; i < kids.Count; i++) { Box k = kids[i]; if (How(k.Mode == 'i' ? "auto" : k.S.Self, s.Items) != "baseline") continue; Size(k, wide(i), w[i], double.NaN, double.NaN); double q; up.TryGetValue(at[i][0], out q); up[at[i][0]] = Math.Max(q, k.MT + Base(k)); }
            for (int i = 0; i < kids.Count; i++)
            {
                Box k = kids[i]; var p = at[i]; double aw = wide(i), ah = ry[p[0] + p[2]] - ry[p[0]] - rg - rs; bool words = k.Mode == 'i'; string v = How(words ? "auto" : k.S.Self, s.Items), x = How(words ? "auto" : k.S.JSelf, s.JItems); bool fill = v == "stretch" && !words && k.S.Height.K == 1 && !k.AT && !k.AB && !(k.Mode == 'r' && k.N.Tag != "input" && k.N.Tag != "select" && k.N.Tag != "textarea") && !(k.S.Aspect > 0); double h = fill ? LimitH(k, Math.Max(k.SideH, ah - k.MT - k.MB), ah) : !words && Definite(k.S.Height, ah) ? LimitH(k, BorderH(k, k.S.Height, ah), ah) : double.NaN; Size(k, aw, w[i], h, ah);
                double fx = aw - k.W - k.ML - k.MR, fy = ah - k.H - k.MT - k.MB, ox = k.AL && k.AR ? fx / 2 : k.AL ? fx : k.AR ? 0 : x == "center" ? fx / 2 : x == "end" ? fx : 0, oy = k.AT && k.AB ? fy / 2 : k.AT ? fy : k.AB ? 0 : v == "center" ? fy / 2 : v == "end" ? fy : v == "baseline" ? up[p[0]] - k.MT - Base(k) : 0; k.X = x0 + cx[p[1]] + k.ML + ox; k.Y = y0 + ry[p[0]] + k.MT + oy; if (!words && k.S.Position == "relative") Nudge(k, iw, ih);
            }
            return ru;
        }
    }

    /* ── lines of words ── */
    static string Cased(string s, Style t) { return t.Case == "uppercase" ? s.ToUpperInvariant() : t.Case == "lowercase" ? s.ToLowerInvariant() : t.Case == "capitalize" ? CultureInfo.InvariantCulture.TextInfo.ToTitleCase(s) : s; }
    static bool Wrapping(string w) { return w != "nowrap" && w != "pre"; }
    static bool East(char c) { return c >= 0x2E80 && c <= 0x9FFF || c >= 0xAC00 && c <= 0xD7AF || c >= 0xFF00 && c <= 0xFF60; }
    class Tok { public Bit B; public string T; public double W; public bool Gap, Break, New; }
    static List<Tok> Tokens(Box b)
    {
        var o = new List<Tok>(); bool gap = true; foreach (Bit x in b.Bits)
        {
            if (x.K != 't') { o.Add(new Tok { B = x, New = x.K == 'n' }); if (x.K == 'n') gap = true; else if (x.K == 'a') gap = false; continue; } string w = x.S.White, s = Cased(x.T, x.S); bool keep = w == "pre" || w == "pre-wrap" || w == "break-spaces", lines = keep || w == "pre-line"; int i = 0;
            while (i < s.Length)
            {
                char c = s[i]; if (c == '\n' && lines) { o.Add(new Tok { B = x, New = true }); gap = true; i++; continue; } if (c == ' ' || c == '\n' || c == '\t' || c == '\r') { int j = i; while (j < s.Length && (s[j] == ' ' || s[j] == '\t' || s[j] == '\r' || s[j] == '\n' && !lines)) j++; if (keep) { string g = s.Substring(i, j - i).Replace("\t", "        ").Replace("\r", ""); if (g != "") o.Add(new Tok { B = x, T = g, Gap = true, Break = w != "pre", W = Type.Wide(g, x.S) }); } else if (!gap) { o.Add(new Tok { B = x, T = " ", Gap = true, Break = Wrapping(w), W = Type.Wide(" ", x.S) }); gap = true; } i = j; continue; }
                int e = i + 1; bool all = x.S.Break == "break-all"; if (all) { if (char.IsHighSurrogate(s[i]) && e < s.Length) e++; } else while (e < s.Length && s[e] != ' ' && s[e] != '\n' && s[e] != '\t' && s[e] != '\r') { char p = s[e - 1]; if (p == '\u200b' || (p == '-' || p == '\u2013' || p == '\u2014') && e - 1 > i && char.IsLetter(s[e]) || p == '\u2014' || East(p) || East(s[e]) || p == '?' && char.IsLetter(s[e]) || p == '\u00ad') break; e++; } string t = s.Substring(i, e - i); o.Add(new Tok { B = x, T = t, Break = e < s.Length && s[e] != ' ' && Wrapping(w), W = Type.Wide(t, x.S) }); gap = false; i = e;
            }
        }
        return o;
    }
    static void Words(Box b, double room, bool ends, out double lo, out double hi)
    {
        lo = hi = 0; var toks = Tokens(b); bool nowrap = !Wrapping(b.S.White);
        if (ends)
        {
            double run = 0, word = 0, space = 0; foreach (Tok t in toks) { if (t.New) { hi = Math.Max(hi, run - space); run = word = space = 0; continue; } double w = t.W; if (t.B.K == '(' || t.B.K == ')') { w = End(t.B, t.B.K == '(', 0); } else if (t.B.K == 'a') { double a, z; Give(t.B.B, out a, out z); run += z; space = 0; bool br = Wrapping(b.S.White); if (br) { lo = Math.Max(lo, Math.Max(word, a)); word = 0; } else { word += a; lo = Math.Max(lo, word); } continue; } else if (t.B.K == 'p') continue; run += w; if (t.Gap) { space = w; if (t.Break) { lo = Math.Max(lo, word); word = 0; } else word += w; continue; } if (t.B.K == 't') space = 0; if (t.B.S.Wrap == "anywhere" && t.B.K == 't') { foreach (char c in t.T) lo = Math.Max(lo, Type.Wide(c.ToString(), t.B.S)); word = 0; } else word += w; lo = Math.Max(lo, word); if (t.Break) word = 0; } hi = Math.Max(hi, run - space); lo = Math.Max(lo, 0); return;
        }
        /* where the room ends */
        var rows = new List<List<Frag>>(); var cur = new List<Frag>(); double x = 0; int can = -1; double canX = 0; Style par = b.Up == null ? b.S : b.Up.S; double indent = 0; Action<int> cut = n => { var rest = n < 0 ? new List<Frag>() : cur.Skip(n).ToList(); if (n >= 0) cur.RemoveRange(n, cur.Count - n); rows.Add(cur); cur = rest; while (cur.Count > 0 && cur[0].Of.K == 't' && cur[0].T.Trim(' ') == "" && !cur[0].Of.S.White.StartsWith("pre")) cur.RemoveAt(0); x = 0; foreach (Frag f in cur) { f.X = x; x += f.W; } can = -1; };
        x = indent; foreach (Tok t in toks)
        {
            if (t.New) { cur.Add(new Frag { Of = t.B, T = "", X = x }); rows.Add(cur); cur = new List<Frag>(); x = 0; can = -1; continue; } if (t.B.K == 'p') { t.B.B.SX = x; t.B.B.SY = rows.Count == 0 ? 0 : double.NaN; cur.Add(new Frag { Of = t.B, X = x }); continue; } if (t.B.K == '(' || t.B.K == ')') { double w = End(t.B, t.B.K == '(', room); cur.Add(new Frag { Of = t.B, X = x, W = w }); x += w; continue; }
            if (t.B.K == 'a') { Box k = t.B.B; Sides(k, room); double w = Wide(k, room, false, double.NaN); Size(k, room, w, double.NaN, double.NaN); double m = k.W + k.ML + k.MR; if (x + m > room + .01 && cur.Any(f => f.Of.K == 't' || f.Of.K == 'a') && Wrapping(b.S.White)) cut(Tail(cur)); cur.Add(new Frag { Of = t.B, X = x, W = m }); x += m; can = cur.Count; canX = x; continue; }
            bool wr = Wrapping(t.B.S.White); if (t.Gap) { cur.Add(new Frag { Of = t.B, T = t.T, X = x, W = t.W }); x += t.W; if (t.Break) { can = cur.Count; canX = x; } continue; }
            if (x + t.W > room + .05 && !wr && Wrapping(b.S.White)) { if (can > 0) cut(can); int n = Tail(cur); if (x + t.W > room + .05 && n > 0 && cur.Take(n).Any(f => f.Of.K == 't' && f.Of.S.Wrap != "normal" && Wrapping(f.Of.S.White))) cut(n); }      /* words that may not wrap take the word they touch down with them */
            if (x + t.W > room + .05 && wr) { if (can > 0) { cut(can); } if (x + t.W > room + .05 && (t.B.S.Wrap == "anywhere" || t.B.S.Wrap == "break-word" || t.B.S.Break == "break-word" || t.B.S.Break == "break-all")) { string s = t.T; while (s.Length > 0) { int n = s.Length; double w = Type.Wide(s, t.B.S); while (n > 1 && x + w > room + .05) { n--; w = Type.Wide(s.Substring(0, n), t.B.S); } if (n == 1 && x + w > room && x > 0) { cut(-1); continue; } cur.Add(new Frag { Of = t.B, T = s.Substring(0, n), X = x, W = w }); x += w; s = s.Substring(n); if (s.Length > 0) cut(-1); } can = t.Break ? cur.Count : -1; continue; } }
            cur.Add(new Frag { Of = t.B, T = t.T, X = x, W = t.W }); x += t.W; if (t.Break && wr) { can = cur.Count; canX = x; }
        }
        if (cur.Any(f => f.Of.K != 'p') || rows.Count == 0 && cur.Count > 0) rows.Add(cur); Rows(b, rows, room, par);
    }
    static int Tail(List<Frag> l) { int n = l.Count; while (n > 0 && l[n - 1].Of.K == '(') n--; return n; }
    static double End(Bit t, bool open, double of) { Style s = t.S; int i = open ? 3 : 1; return (s.Margin[i].K == 0 ? s.Margin[i].Px(of) : 0) + s.Bw(i) + s.Pad[i].Px(of); }
    static void Rows(Box b, List<List<Frag>> rows, double room, Style par)
    {
        b.Lines = new List<Line>(); double y = 0; var open = new List<Bit>(); int clamp = par.Clamp; bool dots = par.Ellipsis == "ellipsis" && par.OverX != "visible"; foreach (Bit t in b.Bits) if (t.K == '(') t.B.Parts = new List<double[]>(); Func<Style, double[]> font = s => { var f = Type.Of(s); return new[] { Math.Round(f.Up * s.Size), Math.Round(f.Down * s.Size), f.Gap * s.Size }; };
        foreach (var r in rows)
        {
            if (!r.Any(f => f.Of.K == 'a' || f.Of.K == 'n' || f.Of.K == 't' && f.T != "" || f.Of.K == 't' && f.T == "" || (f.Of.K == '(' || f.Of.K == ')') && f.W != 0)) { foreach (Frag f in r) { if (f.Of.K == '(') { f.Of.B.X = f.X; f.Of.B.Y = y; } if (f.Of.K == 'p') f.Of.B.SY = y; } continue; }
            for (int i = r.Count - 1; i >= 0; i--) { if (r[i].Of.K == ')' || r[i].Of.K == '(') continue; if (r[i].Of.K == 't' && r[i].T != null && r[i].T != "" && r[i].T.Trim(' ') == "" && !r[i].Of.S.White.StartsWith("pre")) { double w = r[i].W; for (int k = i + 1; k < r.Count; k++) r[k].X -= w; r.RemoveAt(i); continue; } break; }
            if (clamp > 0 && b.Lines.Count == clamp) { Dots(b.Lines[clamp - 1], room, b.S, true); break; }
            var l = new Line { Y = y }; var st = font(b.S); double lh = b.S.LineH(st[0] + st[1] + st[2]), half = (lh - st[0] - st[1]) / 2, up = st[0] + half, down = st[1] + half, tops = 0; double width = 0;
            foreach (Frag f in r)
            {
                l.F.Add(f); width = Math.Max(width, f.X + f.W); Style s = f.Of.S; if (f.Of.K == 'p') continue; if (f.Of.K == 'a') { Box k = f.Of.B; double h = k.H + k.MT + k.MB, bl = k.Mode == 'r' && k.N.Tag != "input" && k.N.Tag != "select" ? h : k.MT + (k.S.Clips && k.Mode == 'b' ? k.H + k.MB : LastBase(k)); double shift; if (Shift(s.VAlign, b.S, st, h, bl, out shift)) { tops = Math.Max(tops, h); f.Y = double.NaN; continue; } f.Y = shift - bl; up = Math.Max(up, -f.Y); down = Math.Max(down, f.Y + h); continue; }
                var q = font(s); double z = s.LineH(q[0] + q[1] + q[2]), g = (z - q[0] - q[1]) / 2, sh = 0; for (Bit e = f.Of; ;) { double d; Style own = s; if (own != par && own.VAlign != "baseline" && Raise(own, par, st, q, z, out d)) sh = d; break; } f.Y = sh; if (f.Of.K == 't' || f.Of.K == 'n' || f.W != 0) { up = Math.Max(up, q[0] + g - sh); down = Math.Max(down, q[1] + g + sh); }
            }
            l.H = Math.Max(up + down, tops); l.Base = up; if (tops > up + down) { } l.W = width; double free = room - width, off = 0; string al = b.S.Align; bool lastRow = r == rows[rows.Count - 1]; if (free > 0) off = al == "center" || al == "-webkit-center" ? free / 2 : al == "end" ? free : 0; if (off > 0) { foreach (Frag f in l.F) f.X += off; l.W += off; }
            foreach (Frag f in l.F) { if (f.Of.K == 'a') { Box k = f.Of.B; k.X = f.X + k.ML; k.Y = y + (double.IsNaN(f.Y) ? (f.Of.S.VAlign == "bottom" ? l.H - k.H - k.MB : k.MT) : l.Base + f.Y + k.MT); if (k.S.Position == "relative") Nudge(k, room, double.NaN); } else if (f.Of.K == 'p') { f.Of.B.SX = f.X; f.Of.B.SY = y; } }
            b.Lines.Add(l); y += l.H;
        }
        if (dots) foreach (Line l in b.Lines) if (l.W > room + .5) Dots(l, room, b.S, false);
        /* what each inline element covers */
        foreach (Line l in b.Lines) { var on = new List<Bit>(open); var from = new Dictionary<Bit, double>(); foreach (Bit t in on) from[t] = l.F.Count > 0 ? l.F[0].X : 0; Action<Bit, double> shut = (t, x) => { var q = font(t.S); Style s = t.S; double by = l.Y + l.Base + YOf(l, t), top = by - q[0] - s.Pad[0].Px(room) - s.Bw(0); t.B.Parts.Add(new[] { from[t], top, x, by + q[1] + s.Pad[2].Px(room) + s.Bw(2) }); }; foreach (Frag f in l.F) { if (f.Of.K == '(') { open.Add(f.Of); Style s = f.Of.S; from[f.Of] = f.X + (s.Margin[3].K == 0 ? s.Margin[3].Px(room) : 0); } else if (f.Of.K == ')') { int i = open.FindLastIndex(t => t.N == f.Of.N); if (i >= 0) { Style s = f.Of.S; shut(open[i], f.X + f.W - (s.Margin[1].K == 0 ? s.Margin[1].Px(room) : 0)); open.RemoveAt(i); } } } foreach (Bit t in open) shut(t, l.F.Count > 0 ? l.F.Max(f => f.X + f.W) : 0); }
        foreach (Bit t in b.Bits) if (t.K == '(') { var p = t.B.Parts; t.B.Up = b; if (p.Count == 0) { t.B.W = t.B.H = 0; continue; } t.B.X = p.Min(q => q[0]); t.B.Y = p.Min(q => q[1]); t.B.W = p.Max(q => q[2]) - t.B.X; t.B.H = p.Max(q => q[3]) - t.B.Y; } b.H = y;
    }
    static double YOf(Line l, Bit t) { bool on = false; foreach (Frag f in l.F) { if (f.Of == t) on = true; if (on && f.Of.K == 't') return f.Y; } return 0; }
    static double LastBase(Box k) { double r = double.NaN; Action<Box, double> go = null; go = (b, y) => { if (b.Mode == 'i') { if (b.Lines != null && b.Lines.Count > 0) { var l = b.Lines[b.Mode == 'i' ? b.Lines.Count - 1 : 0]; r = y + l.Y + l.Base; } } else if (b.Mode == 'r') { double z = Base0(b); if (!double.IsNaN(z)) r = y + z; } else foreach (Box q in b.Kids) go(q, y + q.Y); }; if (k.Mode == 'f' || k.Mode == 'g') { double f = Base0(k); return double.IsNaN(f) ? k.H + k.MB : f; } go(k, 0); return double.IsNaN(r) ? k.H + k.MB : r; }
    /* how far down from the baseline an inline box's own baseline goes; true when it hangs from the line's top or bottom */
    static bool Shift(string v, Style par, double[] st, double h, double bl, out double y)
    {
        y = 0; if (v == "top" || v == "bottom") return true; if (v == "middle") { y = bl - h / 2 - par.Size * .26; return false; } if (v == "text-top") { y = bl - st[0]; return false; } if (v == "text-bottom") { y = st[1] - h + bl; return false; } if (v == "sub") y = par.Size * .2; else if (v == "super") y = -par.Size * .34; else if (v != "baseline") { Len l = Css.Length(v, par); y = -l.Px(par.Size * 1.2); } return false;
    }
    static bool Raise(Style s, Style par, double[] st, double[] own, double lh, out double y) { y = 0; if (s.VAlign == "sub") { y = par.Size * .2; return true; } if (s.VAlign == "super") { y = -par.Size * .34; return true; } if (s.VAlign == "middle") { y = (own[0] - own[1]) / 2 - par.Size * .26; return true; } if (s.VAlign == "top" || s.VAlign == "bottom" || s.VAlign.StartsWith("text-") || s.VAlign == "baseline") return false; y = -Css.Length(s.VAlign, s).Px(lh); return true; }
    static void Dots(Line l, double room, Style s, bool always)
    {
        double x = l.F.Count > 0 ? l.F[0].X : 0; if (x < 0) x = 0; for (int i = 0; i < l.F.Count; i++) { Frag f = l.F[i]; Style t = f.Of.S; double d = Type.Wide("\u2026", t); bool last = i == l.F.Count - 1; if (f.X + f.W <= room - (last && !always ? 0 : d) + .01 && !(last && always)) continue; if (f.Of.K == 't') { string z = f.T; while (z.Length > 0 && f.X + Type.Wide(z, t) + d > room) z = z.Substring(0, z.Length - 1); f.T = z.TrimEnd() + "\u2026"; f.W = Type.Wide(f.T, t); } else if (f.Of.K == '(' || f.Of.K == ')') continue; for (int k = l.F.Count - 1; k > i; k--) if (l.F[k].Of.K == 't') l.F.RemoveAt(k); else if (l.F[k].Of.K != 'a') l.F[k].X = f.X + f.W; break; } l.W = Math.Min(l.W, room);
    }
}
/* a picture's own size, read off the front of its file */
static class Pic
{
    static readonly Dictionary<string, double[]> kept = new Dictionary<string, double[]>();
    public static byte[] Bytes(string src) { if (src == null || !src.StartsWith("data:")) return null; int c = src.IndexOf(','); try { return src.IndexOf(";base64", 0, c, StringComparison.Ordinal) > 0 ? Convert.FromBase64String(src.Substring(c + 1)) : Encoding.UTF8.GetBytes(Uri.UnescapeDataString(src.Substring(c + 1))); } catch (Exception) { return null; } }
    public static double[] Size(string src)
    {
        double[] r; if (string.IsNullOrEmpty(src)) return new double[] { 0, 0 }; if (src.StartsWith("data:image/svg")) { string x = Uri.UnescapeDataString(src.Substring(0, Math.Min(src.Length, 1500)).TrimEnd('%')); if (src.IndexOf(";base64,", StringComparison.Ordinal) > 0) { var u = Bytes(src); x = u == null ? "" : Encoding.UTF8.GetString(u, 0, Math.Min(u.Length, 1500)); } var tag = System.Text.RegularExpressions.Regex.Match(x, "<svg[^>]*"); Func<string, double> say = k => { var m = System.Text.RegularExpressions.Regex.Match(tag.Value, "\\s" + k + "=[\"']([\\d.]+)"); double q = 0; if (m.Success) Css.IsNum(m.Groups[1].Value, out q); return q; }; double sw = say("width"), sh = say("height"); if (tag.Success && (sw == 0 || sh == 0)) { var v = System.Text.RegularExpressions.Regex.Match(tag.Value, "viewBox=[\"'][\\d.-]+[ ,]+[\\d.-]+[ ,]+([\\d.]+)[ ,]+([\\d.]+)"); if (v.Success) { Css.IsNum(v.Groups[1].Value, out sw); Css.IsNum(v.Groups[2].Value, out sh); } } return new[] { sw, sh }; } if (kept.TryGetValue(src, out r)) return r; r = new double[] { 0, 0 }; var b = Bytes(src); if (b != null && b.Length > 24) { if (b[0] == 0x89) r = new double[] { b[18] << 8 | b[19], b[22] << 8 | b[23] }; else if (b[0] == 0xFF) for (int i = 2; i + 9 < b.Length;) { if (b[i] != 0xFF) { i++; continue; } if (b[i + 1] >= 0xC0 && b[i + 1] <= 0xC3) { r = new double[] { b[i + 7] << 8 | b[i + 8], b[i + 5] << 8 | b[i + 6] }; break; } i += 2 + (b[i + 2] << 8 | b[i + 3]); } } if (kept.Count > 500) kept.Clear(); return kept[src] = r;
    }
}
}
