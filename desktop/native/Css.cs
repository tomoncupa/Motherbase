/* ══════════════ the page, with no browser: its stylesheet ══════════════
   Reads the rules a page of the suite carries and says how each element
   looks. What it knows is what the suite uses (Dom.cs has the why). */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Paper
{
/* a length: pixels, a share of something, or a sum of both */
class Len
{
    public double A, P; public Func<double, double> F; public byte K; /* 0 a length, 1 auto, 2 none, 3 min-content, 4 max-content, 5 fit-content */
    public static readonly Len Zero = new Len(), Auto = new Len { K = 1 }, None = new Len { K = 2 }, Bare = new Len(); /* Bare: the 0% that flex:1 means, which is the words' own height in a column with none set */
    public double Px(double of) { return F != null ? F(of) : P == 0 ? A : A + (double.IsNaN(of) || double.IsInfinity(of) ? 0 : P * of); }
    public bool Is { get { return K == 0; } }
    public bool Share { get { return P != 0 || F != null; } }
}
class Shade { public bool In; public double X, Y, Blur, Spread; public uint C; }
/* how one element looks, worked out. Never changed once made, so many elements share one. */
class Style
{
    public Dictionary<string, string> Vars; public Dictionary<string, double> Wides; /* how wide words are in it (Type.Wide): kept here, so it goes when the style goes */
    /* handed down */
    public uint Color = 0xFF000000; public string Family = "Segoe UI"; public double Size = 16; public int Weight = 400; public bool Italic, Tab, Hidden; public double LineK = double.NaN, LinePx = double.NaN, Spacing; public string Align = "start", White = "normal", Case = "none", Cursor = "auto", ListStyle = "disc", Pointer = "auto", Select = "auto", Wrap = "normal", Break = "normal";
    public string Fill = "#000", Stroke = "none", Cap = "butt", Join = "miter", Dash = "none"; public double StrokeW = 1, FillA = 1, StrokeA = 1; public string Anchor = "start"; public uint Accent, Caret; public Shade[] TextShade; public string Collapse = "separate"; public uint Line2; public string Line = "none";
    /* its own */
    public string Display = "inline", Position = "static", Float = "none", Over = "visible", OverX = "visible", OverY = "visible", Sizing = "content-box", FlexDir = "row", FlexWrap = "nowrap", Justify = "normal", Items = "normal", Self = "auto", Content = "normal", JItems = "normal", JSelf = "auto", VAlign = "baseline", Ellipsis = "clip", Fit = "fill", FitAt = "50% 50%", Flow = "row", Baseline = "auto";
    public Len Width = Len.Auto, Height = Len.Auto, MinW = Len.Auto, MinH = Len.Auto, MaxW = Len.None, MaxH = Len.None, Basis = Len.Auto, ScrollTop;
    public Len[] Margin = { Len.Zero, Len.Zero, Len.Zero, Len.Zero }, Pad = { Len.Zero, Len.Zero, Len.Zero, Len.Zero }, Inset = { Len.Auto, Len.Auto, Len.Auto, Len.Auto }, Radius = { Len.Zero, Len.Zero, Len.Zero, Len.Zero };
    public double[] BorderW = { 3, 3, 3, 3 }; public string[] BorderS = { "none", "none", "none", "none" }; public uint?[] BorderC = new uint?[4];
    public double Grow, Shrink = 1, Opacity = 1, OutW = 3, OutOff, Aspect; public string OutS = "none"; public uint? OutC; public int Order; public int? Z; public Len RowGap = Len.Zero, ColGap = Len.Zero, MoveX, MoveY; public double Scale = 1, ScaleY = 1, Turn; public string Origin = "50% 50%";
    public uint Back; public string BackImg = "none", BackSize = "auto", BackAt = "0% 0%", BackRep = "repeat", Clip, BackClip = "border-box"; public Shade[] Shades; public string Count, From0, Says = "normal", Blend = "normal", Filter = "none";
    public string Cols = "none", Rows = "none", AutoRows = "auto", AutoCols = "auto", Areas = "none"; public string[] Spot = { "auto", "auto", "auto", "auto" }; /* row start, column start, row end, column end */ public int Clamp; public double ColW; public int ColN; public bool Whole, Glued, CutB, CutA;
    public double LineH(double normal) { return !double.IsNaN(LinePx) ? LinePx : double.IsNaN(LineK) ? normal : LineK * Size; }
    public double Bw(int i) { return BorderS[i] == "none" || BorderS[i] == "hidden" ? 0 : BorderW[i]; }
    public uint Bc(int i) { return BorderC[i] ?? Color; }
    public bool Clips { get { return OverX != "visible" || OverY != "visible"; } }
    static readonly Style fresh = new Style();
    public Style Child()
    {
        var s = (Style)fresh.MemberwiseClone(); s.Wides = null; s.Under = new Dictionary<string, Style>(StringComparer.Ordinal); s.Margin = (Len[])fresh.Margin.Clone(); s.Pad = (Len[])fresh.Pad.Clone(); s.Inset = (Len[])fresh.Inset.Clone(); s.Radius = (Len[])fresh.Radius.Clone(); s.BorderW = (double[])fresh.BorderW.Clone(); s.BorderS = (string[])fresh.BorderS.Clone(); s.BorderC = new uint?[4]; s.Spot = (string[])fresh.Spot.Clone();
        s.Vars = Vars; s.Color = Color; s.Family = Family; s.Size = Size; s.Weight = Weight; s.Italic = Italic; s.Tab = Tab; s.Hidden = Hidden; s.LineK = LineK; s.LinePx = LinePx; s.Spacing = Spacing; s.Align = Align; s.White = White; s.Case = Case; s.Cursor = Cursor; s.ListStyle = ListStyle; s.Pointer = Pointer; s.Select = Select; s.Wrap = Wrap; s.Break = Break;
        s.Fill = Fill; s.Stroke = Stroke; s.Cap = Cap; s.Join = Join; s.Dash = Dash; s.StrokeW = StrokeW; s.FillA = FillA; s.StrokeA = StrokeA; s.Anchor = Anchor; s.Accent = Accent; s.Caret = Caret; s.TextShade = TextShade; s.Collapse = Collapse; s.Line = Line; s.Line2 = Line2; return s;
    }
    public Dictionary<string, Style> Under = new Dictionary<string, Style>(StringComparer.Ordinal);
}

static class Css
{
    public static double Wide = 1280, Tall = 800, Rem = 16; public static bool Touch;

    /* ── selectors ── */
    public class Piece { public string Tag, Id; public string[] Cls; public List<string[]> Ats; public List<KeyValuePair<string, object>> Odd; public char Way = ' '; }
    public class Sel { public Piece[] P; public int Weight; public string Part; }
    static readonly Dictionary<string, Sel[]> sels = new Dictionary<string, Sel[]>(StringComparer.Ordinal);
    public static List<string> Split(string s, char on)
    {
        var l = new List<string>(); int deep = 0, from = 0; char q = '\0'; for (int i = 0; i < s.Length; i++) { char c = s[i]; if (q != '\0') { if (c == q) q = '\0'; } else if (c == '"' || c == '\'') q = c; else if (c == '(' || c == '[') deep++; else if (c == ')' || c == ']') deep--; else if (deep == 0 && (c == on || on == ' ' && (c == '\n' || c == '\t'))) { if (i > from || on != ' ') l.Add(s.Substring(from, i - from).Trim()); from = i + 1; } }
        if (from < s.Length) l.Add(s.Substring(from).Trim()); return l;
    }
    public static Sel[] Read(string s) { Sel[] r; if (sels.TryGetValue(s, out r)) return r; var l = new List<Sel>(); foreach (string x in Split(s, ',')) { var one = One(x); if (one != null) l.Add(one); } return sels[s] = l.ToArray(); }
    static bool Letter(char c) { return char.IsLetterOrDigit(c) || c == '-' || c == '_' || c > 127; }
    static Sel One(string s)
    {
        var ps = new List<Piece>(); var r = new Sel(); int i = 0; char way = ' '; Piece p = null; int a = 0, b = 0, c = 0;
        while (i < s.Length)
        {
            char h = s[i]; if (char.IsWhiteSpace(h) || h == '>' || h == '+' || h == '~') { while (i < s.Length && (char.IsWhiteSpace(s[i]) || s[i] == '>' || s[i] == '+' || s[i] == '~')) { if (!char.IsWhiteSpace(s[i])) way = s[i]; i++; } p = null; continue; }
            if (p == null) { p = new Piece { Way = way }; ps.Add(p); way = ' '; } if (h == '*') { i++; continue; } int j = i + 1;
            if (h == '.' || h == '#') { while (j < s.Length && (Letter(s[j]) || s[j] == '\\')) j++; string w = s.Substring(i + 1, j - i - 1).Replace("\\", ""); if (h == '#') { p.Id = w; a++; } else { p.Cls = (p.Cls ?? new string[0]).Concat(new[] { w }).ToArray(); b++; } i = j; }
            else if (h == '[') { int e = s.IndexOf(']', i); string w = s.Substring(i + 1, e - i - 1); int q = w.IndexOf('='); string n, v = null, o = ""; if (q < 0) n = w.Trim(); else { int z = "~^$*|".IndexOf(w[q - 1]) >= 0 ? q - 1 : q; n = w.Substring(0, z).Trim(); o = w.Substring(z, q - z + 1); v = w.Substring(q + 1).Trim().TrimEnd('i').Trim().Trim('"', '\''); if (w.Trim().EndsWith("i") && !w.Trim().EndsWith("\"i") && !w.Contains("\"")) v = w.Substring(q + 1).Trim(); } (p.Ats ?? (p.Ats = new List<string[]>())).Add(new[] { n, o, v }); b++; i = e + 1; }
            else if (h == ':')
            {
                bool two = j < s.Length && s[j] == ':'; if (two) j++; int k = j; while (k < s.Length && Letter(s[k])) k++; string n = s.Substring(j, k - j), arg = null; if (k < s.Length && s[k] == '(') { int d = 0, e = k; for (; e < s.Length; e++) { if (s[e] == '(') d++; if (s[e] == ')' && --d == 0) break; } arg = s.Substring(k + 1, e - k - 1); k = e + 1; } i = k;
                if (two || n == "before" || n == "after") { r.Part = n; c++; continue; } object o = arg; if (n == "not" || n == "is" || n == "where" || n == "has" || n == "matches") { o = Read(arg.Trim()); if (n != "where") foreach (Sel x in ((Sel[])o).Take(1)) { a += x.Weight / 10000; b += x.Weight / 100 % 100; c += x.Weight % 100; } } else b++;
                (p.Odd ?? (p.Odd = new List<KeyValuePair<string, object>>())).Add(new KeyValuePair<string, object>(n, o));
            }
            else if (Letter(h)) { while (j < s.Length && Letter(s[j])) j++; p.Tag = s.Substring(i, j - i); c++; i = j; } else return null;
        }
        if (p == null && way == ' ' && ps.Count == 0) return null; r.P = ps.ToArray(); r.Weight = a * 10000 + b * 100 + c; return r;
    }
    public static bool Fits(Node n, string s) { foreach (Sel x in Read(s)) if (x.Part == null && Match(n, x, x.P.Length - 1, null)) return true; return false; }
    public static List<Node> Find(Node top, string s) { var l = new List<Node>(); var r = Read(s); foreach (Node n in top.All()) foreach (Sel x in r) if (Match(n, x, x.P.Length - 1, top)) { l.Add(n); break; } return l; }
    public static bool Match(Node n, Sel s, int i, Node scope)
    {
        if (!Piece1(n, s.P[i], scope)) return false; if (i == 0) return true;
        switch (s.P[i].Way)
        {
            case '>': return n.Up != null && n.Up.Tag != null && n.Up.Kind == 1 && Match(n.Up, s, i - 1, scope);
            case '+': { Node x = n.Next(-1); return x != null && Match(x, s, i - 1, scope); }
            case '~': { for (Node x = n.Next(-1); x != null; x = x.Next(-1)) if (Match(x, s, i - 1, scope)) return true; return false; }
            default: for (Node x = n.Up; x != null && x.Kind == 1; x = x.Up) if (Match(x, s, i - 1, scope)) return true; return false;
        }
    }
    static bool Piece1(Node n, Piece p, Node scope)
    {
        if (p.Tag != null && p.Tag != n.Tag) return false; if (p.Id != null && n.Get("id") != p.Id) return false; if (p.Cls != null) foreach (string c in p.Cls) if (Array.IndexOf(n.Classes, c) < 0) return false;
        if (p.Ats != null) foreach (var a in p.Ats) { string v = n.Get(a[0]); if (v == null) return false; if (a[2] == null) continue; switch (a[1]) { case "=": if (v != a[2]) return false; break; case "^=": if (!v.StartsWith(a[2], StringComparison.Ordinal)) return false; break; case "$=": if (!v.EndsWith(a[2], StringComparison.Ordinal)) return false; break; case "*=": if (v.IndexOf(a[2], StringComparison.Ordinal) < 0) return false; break; case "~=": if (!v.Split(' ').Contains(a[2])) return false; break; case "|=": if (v != a[2] && !v.StartsWith(a[2] + "-", StringComparison.Ordinal)) return false; break; } }
        if (p.Odd != null) foreach (var o in p.Odd) if (!Odd(n, o.Key, o.Value, scope)) return false; return true;
    }
    static bool Odd(Node n, string k, object a, Node scope)
    {
        switch (k)
        {
            case "hover": return n.D.Hot != null && n.Holds(n.D.Hot); case "active": return n.D.Down != null && n.Holds(n.D.Down); case "focus": return n.D.Focus == n; case "focus-visible": return n.D.Focus == n && (n.Tag == "input" || n.Tag == "textarea" || n.D.Keys); case "focus-within": return n.D.Focus != null && n.Holds(n.D.Focus);
            case "root": return n == n.D.Root; case "scope": return n == scope; case "checked": return n.Checked || n.Tag == "option" && n.Has("selected"); case "disabled": return n.Has("disabled"); case "enabled": return !n.Has("disabled"); case "empty": return n.Kids.Count == 0; case "placeholder-shown": return (Dom.Value(n) ?? "") == "" && n.Has("placeholder"); case "open": return n.Has("open"); case "link": case "any-link": return n.Tag == "a" && n.Has("href"); case "read-only": return n.Has("readonly");
            case "not": foreach (Sel x in (Sel[])a) if (Match(n, x, x.P.Length - 1, scope)) return false; return true; case "is": case "where": case "matches": foreach (Sel x in (Sel[])a) if (Match(n, x, x.P.Length - 1, scope)) return true; return false;
            case "has": foreach (Sel x in (Sel[])a) { char w = x.P[0].Way; if (w == '>') { foreach (Node y in n.Kids) if (y.Tag != null && Match(y, x, x.P.Length - 1, n)) return true; } else if (w == '+') { Node y = n.Next(1); if (y != null && Piece1(y, x.P[0], n)) return true; } else foreach (Node y in n.All()) if (Match(y, x, x.P.Length - 1, n)) return true; } return false;
            case "first-child": return n.Next(-1) == null; case "last-child": return n.Next(1) == null; case "only-child": return n.Next(1) == null && n.Next(-1) == null;
            case "first-of-type": for (Node x = n.Next(-1); x != null; x = x.Next(-1)) if (x.Tag == n.Tag) return false; return true; case "last-of-type": for (Node x = n.Next(1); x != null; x = x.Next(1)) if (x.Tag == n.Tag) return false; return true;
            case "nth-child": case "nth-of-type": case "nth-last-child": { int i = 1; for (Node x = n.Next(k == "nth-last-child" ? 1 : -1); x != null; x = x.Next(k == "nth-last-child" ? 1 : -1)) if (k != "nth-of-type" || x.Tag == n.Tag) i++; return Nth((string)a, i); }
            default: return false;
        }
    }
    static bool Nth(string s, int i) { s = s.Replace(" ", ""); if (s == "odd") return i % 2 == 1; if (s == "even") return i % 2 == 0; int k = s.IndexOf('n'), a = 0, b; if (k < 0) return int.TryParse(s, out b) && i == b; string f = s.Substring(0, k); a = f == "" || f == "+" ? 1 : f == "-" ? -1 : int.Parse(f); b = k + 1 < s.Length ? int.Parse(s.Substring(k + 1)) : 0; return a == 0 ? i == b : (i - b) % a == 0 && (i - b) / a >= 0; }

    /* ── a sheet ── */
    public class Rule { public Sel S; public List<KeyValuePair<string, string>> D; public int N; public string Media; public bool On = true; }
    public class Book { public int Own; public bool Parts = true; public readonly List<Rule> All = new List<Rule>(); public readonly Dictionary<string, List<Rule>> By = new Dictionary<string, List<Rule>>(StringComparer.Ordinal); }
    public static List<KeyValuePair<string, string>> Decls(string s)
    {
        var l = new List<KeyValuePair<string, string>>(); foreach (string d in Split(s, ';')) { int c = d.IndexOf(':'); if (c < 1) continue; string k = d.Substring(0, c).Trim(), v = d.Substring(c + 1).Trim(); if (!k.StartsWith("--")) k = k.ToLowerInvariant(); if (v != "" || k.StartsWith("--")) l.Add(new KeyValuePair<string, string>(k, v)); } return l;
    }
    static string Bare(string s) { var b = new StringBuilder(); int i = 0; while (i < s.Length) { int c = s.IndexOf("/*", i, StringComparison.Ordinal); if (c < 0) { b.Append(s, i, s.Length - i); break; } b.Append(s, i, c - i); int e = s.IndexOf("*/", c + 2, StringComparison.Ordinal); if (e < 0) break; i = e + 2; } return b.ToString(); }
    public static void Add(Book b, string text, string media)
    {
        string s = Bare(text); int i = 0; while (i < s.Length)
        {
            int o = i, d = 0; char q = '\0'; for (; o < s.Length; o++) { char c = s[o]; if (q != '\0') { if (c == q) q = '\0'; } else if (c == '"' || c == '\'') q = c; else if (c == '{' || c == ';') break; } if (o >= s.Length) return; string head = s.Substring(i, o - i).Trim(); if (s[o] == ';') { i = o + 1; continue; }
            int e = o; q = '\0'; for (; e < s.Length; e++) { char c = s[e]; if (q != '\0') { if (c == q) q = '\0'; } else if (c == '"' || c == '\'') q = c; else if (c == '{') d++; else if (c == '}' && --d == 0) break; } string body = s.Substring(o + 1, Math.Max(0, Math.Min(e, s.Length) - o - 1)); i = e + 1;
            if (head.StartsWith("@")) { if (head.StartsWith("@media")) Add(b, body, media == null ? head.Substring(6).Trim() : media + " and " + head.Substring(6).Trim()); else if (head.StartsWith("@supports") || head.StartsWith("@layer")) Add(b, body, media); continue; }
            var ds = Decls(body); if (ds.Count == 0) continue; foreach (Sel x in Read(head)) { if (x.P.Length == 0) x.P = new[] { new Piece() }; var r = new Rule { S = x, D = ds, N = b.All.Count, Media = media }; b.All.Add(r); Piece p = x.P[x.P.Length - 1]; string k = p.Id != null ? "#" + p.Id : p.Cls != null ? "." + p.Cls[0] : p.Tag ?? "*"; List<Rule> l; if (!b.By.TryGetValue(k, out l)) b.By[k] = l = new List<Rule>(); l.Add(r); }
        }
    }
    public static bool Print; /* while a page is being set out for paper */
    public static bool Media(string m)
    {
        if (m == null) return true; foreach (string one in Split(m.ToLowerInvariant(), ','))
        {
            bool not = false, ok = true; string x = one.Trim(); if (x.StartsWith("not ")) { not = true; x = x.Substring(4); } foreach (string q in x.Split(new[] { " and " }, StringSplitOptions.None)) { string t = q.Trim(); if (t == "all" || (t == "screen" || t == "only screen") && !Print) continue; if (t == "screen" || t == "only screen") { ok = false; break; } if (t == "print") { if (Print) continue; ok = false; break; } if (t.StartsWith("not ")) { ok = !Feature(t.Substring(4)); if (!ok) break; continue; } if (!Feature(t)) { ok = false; break; } } if (ok != not) return true;
        }
        return false;
    }
    static bool Feature(string t)
    {
        t = t.Trim('(', ')', ' ').Replace(" ", ""); int c = t.IndexOf(':'); string k = c < 0 ? t : t.Substring(0, c), v = c < 0 ? "" : t.Substring(c + 1); double n = v == "" ? 0 : Length(v, null).Px(0);
        switch (k) { case "min-width": return Wide >= n; case "max-width": return Wide <= n; case "min-height": return Tall >= n; case "max-height": return Tall <= n; case "hover": case "any-hover": return v == "" || (v == "hover") != Touch; case "pointer": case "any-pointer": return v == (Touch ? "coarse" : "fine"); case "prefers-reduced-motion": return v != "no-preference"; /* nothing glides here, and a page that asks leaves its moving backdrop off */ case "prefers-color-scheme": return v == "dark"; case "orientation": return v == (Wide >= Tall ? "landscape" : "portrait"); case "display-mode": return v == "browser"; default: return false; }
    }

    /* what every element starts from, as every browser has it */
    public const string BASE = "html,body,div,p,h1,h2,h3,h4,h5,h6,section,header,footer,main,nav,article,aside,form,ul,ol,details,summary,fieldset,legend,figure,figcaption,blockquote,pre,hr,address,dl,dt,dd,hgroup,dialog,search{display:block}head,script,style,title,meta,link,template,noscript,datalist{display:none}body{margin:8px}[hidden]{display:none}" +
        "b,strong,th,h1,h2,h3,h4,h5,h6{font-weight:700}i,em,cite,dfn{font-style:italic}small{font-size:.8333em}u,ins{text-decoration:underline}s,del,strike{text-decoration:line-through}h1{font-size:2em;margin:.67em 0}h2{font-size:1.5em;margin:.83em 0}h3{font-size:1.17em;margin:1em 0}h4{margin:1.33em 0}p,dl,ul,ol,pre,blockquote,figure{margin:1em 0}ul,ol{padding-left:40px}li{display:list-item}ol{list-style:decimal}code,kbd,pre,samp{font-family:Consolas,monospace;font-size:.8125em}pre{white-space:pre}hr{border:1px inset gray;margin:.5em auto}mark{background:yellow;color:black}sub{vertical-align:sub;font-size:.8333em}sup{vertical-align:super;font-size:.8333em}center{display:block;text-align:center}" +
        "a[href]{color:#0000EE;text-decoration:underline;cursor:pointer}button,input,select,textarea{font:400 13.3333px 'Segoe UI';letter-spacing:0;text-transform:none;text-align:start;color:#fff;box-sizing:border-box;display:inline-block;line-height:normal;background:#3B3B3B;border:2px outset #858585}button{text-align:center;padding:1px 6px}input{padding:1px 2px;text-align:start}textarea{padding:2px;white-space:pre-wrap;border:1px solid #858585}input[type=checkbox],input[type=radio]{width:13px;height:13px;margin:3px 3px 3px 4px;border:0;padding:0;background:none}input[type=range]{border:0;background:none;padding:0;margin:2px;width:129px;height:16px}input[type=color]{width:50px;height:27px}input[type=hidden]{display:none}option,optgroup{display:none}" +
        "table{display:table;border-spacing:2px;border-collapse:separate}tr{display:table-row}td,th{display:table-cell;padding:1px;vertical-align:middle}th{text-align:center}thead{display:table-header-group}tbody{display:table-row-group}tfoot{display:table-footer-group}svg{overflow:hidden;display:inline}img,video,canvas,iframe{display:inline}iframe{border:2px inset gray}summary{cursor:pointer}details:not([open])>:not(summary){display:none!important}label{cursor:default}dialog:not([open]){display:none}progress{display:inline-block;width:160px;height:16px}textarea,input{cursor:text}button,select,input[type=checkbox],input[type=radio],input[type=range]{cursor:default}";

    /* ── every element's look ── */
    static readonly HashSet<string> first = new HashSet<string> { "font", "font-size", "color" };
    public static void Dress(Dom d, Book b) { foreach (Rule r in b.All) r.On = r.Media == null || Media(r.Media); var top = new Style { Vars = new Dictionary<string, string>(StringComparer.Ordinal) }; if (d.Top != null && d.TopBook == b && d.TopSize == Wide + (Print ? "p" : "x") + Tall + "#" + b.All.Count) top = d.Top; d.Top = top; d.TopBook = b; d.TopSize = Wide + (Print ? "p" : "x") + Tall + "#" + b.All.Count; if (d.Root != null) { Dress(d.Root, top, b); } }
    static readonly List<Rule> hits = new List<Rule>(); static readonly StringBuilder key = new StringBuilder();
    static void Gather(List<Rule> l, Node n, string part) { foreach (Rule r in l) if (r.On && r.S.Part == part && Match(n, r.S, r.S.P.Length - 1, null)) hits.Add(r); }
    static Style Look(Node n, Style up, Book b, string part)
    {
        hits.Clear(); List<Rule> l; if (b.By.TryGetValue("*", out l)) Gather(l, n, part); if (b.By.TryGetValue(n.Tag, out l)) Gather(l, n, part); foreach (string c in n.Classes) if (b.By.TryGetValue("." + c, out l)) Gather(l, n, part); string id = n.Get("id"); if (id != null && b.By.TryGetValue("#" + id, out l)) Gather(l, n, part);
        if (part != null && hits.Count == 0) return null; hits.Sort((x, y) => x.S.Weight != y.S.Weight && (x.N < b.Own) == (y.N < b.Own) ? x.S.Weight.CompareTo(y.S.Weight) : x.N.CompareTo(y.N));
        key.Clear(); foreach (Rule r in hits) key.Append(r.N).Append(' '); if (part == null) { if (n.Inline != null) key.Append(n.Get("style")); if (n.Svg) foreach (string a in svgAt) { string v = n.Get(a); if (v != null) key.Append('|').Append(a).Append(v); } } string k = key.ToString();
        Style s; if (up.Under.TryGetValue(k, out s)) return s; if (up.Under.Count > 3000) up.Under.Clear();
        var all = new List<KeyValuePair<string, string>>(); if (n.Svg && part == null) foreach (string a in svgAt) { string v = n.Get(a); if (v != null) all.Add(new KeyValuePair<string, string>(a, v)); }
        foreach (Rule r in hits) all.AddRange(r.D); if (part == null && n.Inline != null) all.AddRange(n.Inline);
        if (all.Any(x => x.Value.EndsWith("!important"))) { var last = all.Where(x => x.Value.EndsWith("!important")).Select(x => new KeyValuePair<string, string>(x.Key, x.Value.Substring(0, x.Value.Length - 10).TrimEnd().TrimEnd('!').TrimEnd())).ToList(); all.RemoveAll(x => x.Value.EndsWith("!important")); all.AddRange(last); }
        /* the smaller letters of code are for the plain `monospace` face alone */
        if (n.Tag == "code" || n.Tag == "kbd" || n.Tag == "pre" || n.Tag == "samp") { int z = all.FindIndex(x => x.Key == "font-size" && x.Value == ".8125em"); if (z >= 0 && all.FindLast(x => x.Key == "font-family" || x.Key == "font").Value != "Consolas,monospace") all.RemoveAt(z); }
        /* `font` sets the line height too, so one said before it is gone */
        int font = all.FindLastIndex(x => x.Key == "font"); for (int i = font - 1; i >= 0; i--) if (all[i].Key == "line-height") all.RemoveAt(i);
        s = up.Child(); Dictionary<string, string> own = null; foreach (var x in all) if (x.Key.StartsWith("--")) { if (own == null) own = new Dictionary<string, string>(StringComparer.Ordinal); own[x.Key] = x.Value; }
        if (own != null) { var v = new Dictionary<string, string>(up.Vars, StringComparer.Ordinal); foreach (var x in own) v[x.Key] = x.Value; foreach (var x in own) v[x.Key] = Fill(x.Value, v, up.Vars, x.Key, 0) ?? ""; s.Vars = v; }
        foreach (var x in all) if (first.Contains(x.Key)) Apply(s, up, x.Key, x.Value); foreach (var x in all) if (!first.Contains(x.Key) && !x.Key.StartsWith("--")) Apply(s, up, x.Key, x.Value);
        if (s.OverX != "visible" && s.OverY == "visible") s.OverY = "auto"; if (s.OverY != "visible" && s.OverX == "visible") s.OverX = "auto"; return up.Under[k] = s;
    }
    static readonly string[] svgAt = { "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "opacity", "fill-opacity", "stroke-opacity", "font-size", "font-weight", "font-family", "text-anchor", "letter-spacing", "color", "dominant-baseline", "transform", "display" };
    static void Dress(Node n, Style up, Book b)
    {
        n.S = Look(n, up, b, null); if (n == n.D.Root) Rem = n.S.Size; n.Before = b.Parts ? Look(n, n.S, b, "before") : null; n.After = b.Parts ? Look(n, n.S, b, "after") : null; if (n.S.Display == "none") return; if (n.Tag == "input" || n.Tag == "textarea") n.Hint = Look(n, n.S, b, "placeholder"); foreach (Node k in n.Kids) if (k.Tag != null) Dress(k, n.S, b);
    }
    /* var(--x, or this) put in. Null when there is no such name and nothing instead. */
    static string Fill(string s, Dictionary<string, string> v, Dictionary<string, string> up, string self, int deep)
    {
        int i = s.IndexOf("var(", StringComparison.Ordinal); if (i < 0) return s; if (deep > 20) return null; var b = new StringBuilder(); int at = 0;
        while (i >= 0) { b.Append(s, at, i - at); int d = 0, e = i + 3; for (; e < s.Length; e++) { if (s[e] == '(') d++; if (s[e] == ')' && --d == 0) break; } if (e >= s.Length) return null; string x = s.Substring(i + 4, e - i - 4); int c = x.IndexOf(','); string n = (c < 0 ? x : x.Substring(0, c)).Trim(), got; bool has = n == self ? up.TryGetValue(n, out got) : v.TryGetValue(n, out got); if (has) got = Fill(got, v, up, self ?? n, deep + 1); if (!has || got == null || got == "" && c >= 0) got = c < 0 ? null : Fill(x.Substring(c + 1).Trim(), v, up, self, deep + 1); if (got == null) return null; b.Append(got); at = e + 1; i = s.IndexOf("var(", at, StringComparison.Ordinal); } return b.Append(s, at, s.Length - at).ToString();
    }

    /* ── values ── */
    static double N(string s) { double d; double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out d); return d; }
    public static bool IsNum(string s, out double d) { return double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out d); }
    public static Len Length(string s, Style t)
    {
        s = s.Trim(); switch (s) { case "0": return Len.Zero; case "auto": case "normal": return Len.Auto; case "none": return Len.None; case "min-content": return new Len { K = 3 }; case "max-content": return new Len { K = 4 }; case "fit-content": case "stretch": return new Len { K = 5 }; case "thin": return new Len { A = 1 }; case "medium": return new Len { A = 3 }; case "thick": return new Len { A = 5 }; }
        int o = s.IndexOf('('); if (o >= 0) { int at = 0; return Sum(s, ref at, t) ?? Len.Zero; } return Unit(s, t) ?? Len.Zero;
    }
    static Len Unit(string s, Style t)
    {
        int i = 0; if (i < s.Length && (s[i] == '-' || s[i] == '+')) i++; while (i < s.Length && (char.IsDigit(s[i]) || s[i] == '.' || (s[i] == 'e' && i + 1 < s.Length && (char.IsDigit(s[i + 1]) || s[i + 1] == '-')))) i++; if (i == 0) return null; double n = N(s.Substring(0, i)); string u = s.Substring(i); double em = t == null ? 16 : t.Size;
        switch (u) { case "": case "px": return new Len { A = n }; case "%": return new Len { P = n / 100 }; case "em": return new Len { A = n * em }; case "rem": return new Len { A = n * Rem }; case "vw": case "dvw": case "svw": case "vi": return new Len { A = n * Wide / 100 }; case "vh": case "dvh": case "svh": case "lvh": return new Len { A = n * Tall / 100 }; case "vmin": return new Len { A = n * Math.Min(Wide, Tall) / 100 }; case "vmax": return new Len { A = n * Math.Max(Wide, Tall) / 100 }; case "ch": return new Len { A = n * Type.Zero(t) }; case "ex": return new Len { A = n * em * .5 }; case "lh": return new Len { A = n * (t == null ? 20 : t.LineH(em * 1.2)) }; case "pt": return new Len { A = n * 4 / 3 }; case "deg": case "s": case "ms": case "fr": return new Len { A = n }; case "turn": return new Len { A = n * 360 }; case "rad": return new Len { A = n * 180 / Math.PI }; default: return null; }
    }
    static void Gap(string s, ref int i) { while (i < s.Length && char.IsWhiteSpace(s[i])) i++; }
    static Len Both(Len a, Len b, Func<double, double, double> f) { if (!a.Share && !b.Share) return new Len { A = f(a.A, b.A) }; return new Len { F = x => f(a.Px(x), b.Px(x)) }; }
    static Len Sum(string s, ref int i, Style t)
    {
        Len a = Times(s, ref i, t); if (a == null) return null; while (true) { int k = i; Gap(s, ref k); if (k < s.Length && (s[k] == '+' || s[k] == '-') && k > i) { char op = s[k]; i = k + 1; Len b = Times(s, ref i, t); if (b == null) return a; if (a.F == null && b.F == null) { int g = op == '+' ? 1 : -1; a = new Len { A = a.A + g * b.A, P = a.P + g * b.P }; } else { Len a0 = a, b0 = b; bool plus = op == '+'; a = new Len { F = x => plus ? a0.Px(x) + b0.Px(x) : a0.Px(x) - b0.Px(x) }; } } else return a; }
    }
    static Len Times(string s, ref int i, Style t)
    {
        Len a = Atom(s, ref i, t); if (a == null) return null; while (true) { int k = i; Gap(s, ref k); if (k < s.Length && (s[k] == '*' || s[k] == '/')) { char op = s[k]; i = k + 1; Len b = Atom(s, ref i, t); if (b == null) return a; if (op == '*' && a.F == null && a.P == 0 && (b.Share || b.F != null)) { Len z = a; a = b; b = z; } double m = op == '*' ? b.A : 1 / b.A; if (a.F == null) a = new Len { A = a.A * m, P = a.P * m }; else { Len a0 = a; a = new Len { F = x => a0.Px(x) * m }; } } else return a; }
    }
    static Len Atom(string s, ref int i, Style t)
    {
        Gap(s, ref i); if (i >= s.Length) return null; if (s[i] == '(') { i++; Len r = Sum(s, ref i, t); Gap(s, ref i); if (i < s.Length) i++; return r; }
        int j = i; while (j < s.Length && (Letter(s[j]) || s[j] == '.' || s[j] == '%' || (s[j] == '+' && j == i))) j++; string w = s.Substring(i, j - i); if (j < s.Length && s[j] == '(')
        {
            if (w == "env") { int e = s.IndexOf(')', j); i = e + 1; int c = s.IndexOf(',', j, e - j); return c < 0 ? new Len() : Length(s.Substring(c + 1, e - c - 1), t); } i = j + 1; string how = ""; if (w == "round") { int e = j + 1; while (e < s.Length && (char.IsLetter(s[e]) || s[e] == '-')) e++; how = s.Substring(j + 1, e - j - 1); } var l = new List<Len>(); while (true) { Len x = Sum(s, ref i, t); l.Add(x ?? Len.Zero); Gap(s, ref i); if (i < s.Length && s[i] == ',') { i++; continue; } i++; break; }
            switch (w) { case "min": return l.Aggregate((a, b) => Both(a, b, Math.Min)); case "max": return l.Aggregate((a, b) => Both(a, b, Math.Max)); case "clamp": return Both(l[0], Both(l[1], l[2], Math.Min), Math.Max); case "round": { /* round(down, a, b): the first word says which way */ Func<double, double> way = Math.Round; int from = l.Count > 2 || l.Count == 2 && how != "" ? 1 : 0; if (how == "down") way = Math.Floor; else if (how == "up") way = Math.Ceiling; else if (how == "to-zero") way = Math.Truncate; return l.Count > from + 1 ? Both(l[from], l[from + 1], (a, b) => b == 0 ? a : way(a / b) * b) : l[from]; } case "abs": return Both(l[0], Len.Zero, (a, b) => Math.Abs(a)); default: return l[0]; }
        }
        i = j; return Unit(w, t);
    }
    static readonly Dictionary<string, uint> names = new Dictionary<string, uint> { { "transparent", 0 }, { "graytext", 0xFF757575 }, { "black", 0xFF000000 }, { "white", 0xFFFFFFFF }, { "red", 0xFFFF0000 }, { "gray", 0xFF808080 }, { "grey", 0xFF808080 }, { "yellow", 0xFFFFFF00 }, { "green", 0xFF008000 }, { "blue", 0xFF0000FF }, { "orange", 0xFFFFA500 }, { "silver", 0xFFC0C0C0 }, { "gold", 0xFFFFD700 }, { "crimson", 0xFFDC143C }, { "canvas", 0xFF121212 }, { "canvastext", 0xFFFFFFFF } };
    static readonly Dictionary<string, uint?> inks = new Dictionary<string, uint?>(StringComparer.Ordinal);
    public static uint Argb(double a, double r, double g, double b) { Func<double, uint> z = v => (uint)Math.Max(0, Math.Min(255, Math.Round(v))); return z(a * 255) << 24 | z(r) << 16 | z(g) << 8 | z(b); }
    /* null: the words' own colour, or not one it knows */
    public static uint? Color(string s, uint now)
    {
        s = s.Trim(); if (s.Length == 0) return null; string l = s.ToLowerInvariant(); if (l == "currentcolor") return now; if (Print && l.StartsWith("canvas")) return l == "canvas" ? 0xFFFFFFFF : 0xFF000000; bool own = l.IndexOf("currentcolor", StringComparison.Ordinal) >= 0; uint? c; if (!own && inks.TryGetValue(l, out c)) return c; c = Color1(l, now); if (!own) { if (inks.Count > 5000) inks.Clear(); inks[l] = c; } return c;
    }
    static uint? Color1(string s, uint now)
    {
        uint u; if (names.TryGetValue(s, out u)) return u; if (s[0] == '#') { string h = s.Substring(1); if (h.Length == 3 || h.Length == 4) h = string.Concat(h.Select(c => new string(c, 2))); if (!uint.TryParse(h, NumberStyles.HexNumber, null, out u)) return null; return h.Length == 6 ? u | 0xFF000000 : h.Length == 8 ? (u >> 8) | (u << 24) : (uint?)null; }
        int o = s.IndexOf('('); if (o < 0 || !s.EndsWith(")")) return null; string f = s.Substring(0, o), a = s.Substring(o + 1, s.Length - o - 2);
        if (f == "rgb" || f == "rgba") { var p = a.Split(new[] { ',', ' ', '/' }, StringSplitOptions.RemoveEmptyEntries); if (p.Length < 3) return null; Func<string, double, double> v = (x, of) => x.EndsWith("%") ? N(x.TrimEnd('%')) / 100 * of : N(x); return Argb(p.Length > 3 ? v(p[3], 1) : 1, v(p[0], 255), v(p[1], 255), v(p[2], 255)); }
        if (f == "hsl" || f == "hsla") { var p = a.Split(new[] { ',', ' ', '/' }, StringSplitOptions.RemoveEmptyEntries); if (p.Length < 3) return null; double h = ((N(p[0].Replace("deg", "")) % 360) + 360) % 360, S = N(p[1].TrimEnd('%')) / 100, L = N(p[2].TrimEnd('%')) / 100, al = p.Length > 3 ? (p[3].EndsWith("%") ? N(p[3].TrimEnd('%')) / 100 : N(p[3])) : 1; Func<double, double> g = n => { double q = (n + h / 30) % 12; return 255 * (L - S * Math.Min(L, 1 - L) * Math.Max(-1, Math.Min(Math.Min(q - 3, 9 - q), 1))); }; return Argb(al, g(0), g(8), g(4)); }
        if (f == "color") { var p = a.Split(new[] { ' ', '/' }, StringSplitOptions.RemoveEmptyEntries); return Argb(p.Length > 4 ? N(p[4]) : 1, N(p[1]) * 255, N(p[2]) * 255, N(p[3]) * 255); }
        if (f == "color-mix") { var p = Split(a, ','); if (p.Count < 3) return null; double w1, w2; uint? c1 = Part(p[1], now, out w1), c2 = Part(p[2], now, out w2); if (c1 == null || c2 == null) return null; if (double.IsNaN(w1) && double.IsNaN(w2)) w1 = w2 = .5; else if (double.IsNaN(w1)) w1 = 1 - w2; else if (double.IsNaN(w2)) w2 = 1 - w1; double t = w1 + w2, m = t < 1 ? t : 1; if (t == 0) return 0; w1 /= t; w2 /= t; double a1 = (c1.Value >> 24) / 255.0, a2 = (c2.Value >> 24) / 255.0, A = a1 * w1 + a2 * w2; if (A == 0) return 0; Func<int, double> ch = k => (((c1.Value >> k) & 255) * a1 * w1 + ((c2.Value >> k) & 255) * a2 * w2) / A; return Argb(A * m, ch(16), ch(8), ch(0)); }
        return null;
    }
    static uint? Part(string s, uint now, out double w) { w = double.NaN; var p = Split(s, ' '); string c = null; foreach (string x in p) if (x.EndsWith("%") && x.IndexOf('(') < 0) w = N(x.TrimEnd('%')) / 100; else if (x.StartsWith("calc(") && x.EndsWith(")") && x.IndexOf('%') > 0) w = Length(x, null).P; else c = x; return c == null ? null : Color(c, now); }
    static Shade[] Shadows(string s, Style t)
    {
        if (s == "none") return null; var l = new List<Shade>(); foreach (string one in Split(s, ',')) { var h = new Shade { C = t.Color }; int n = 0; foreach (string x in Split(one, ' ')) { if (x == "inset") { h.In = true; continue; } if (x.Length > 0 && (char.IsDigit(x[0]) || x[0] == '-' || x[0] == '.' || x.StartsWith("calc(") || x.StartsWith("max(") || x.StartsWith("min("))) { double v = Length(x, t).A; if (n == 0) h.X = v; else if (n == 1) h.Y = v; else if (n == 2) h.Blur = v; else h.Spread = v; n++; } else h.C = Color(x, t.Color) ?? h.C; } if (n > 1 && h.C >> 24 != 0) l.Add(h); } return l.Count == 0 ? null : l.ToArray();
    }
    static void Four<T>(string v, T[] to, Func<string, T> f) { var p = Split(v, ' '); if (p.Count == 0) return; T a = f(p[0]), b = p.Count > 1 ? f(p[1]) : a, c = p.Count > 2 ? f(p[2]) : a, d = p.Count > 3 ? f(p[3]) : b; to[0] = a; to[1] = b; to[2] = c; to[3] = d; }
    static readonly HashSet<string> lines = new HashSet<string>("none hidden solid dashed dotted double groove ridge inset outset".Split(' '));
    static readonly string[] sides = { "top", "right", "bottom", "left" };
    static void Edge(Style s, string v, params int[] on) { double w = 3; string st = "none"; uint? c = null; bool hasC = false; foreach (string x in Split(v, ' ')) if (lines.Contains(x)) st = x; else if (x.Length > 0 && (char.IsDigit(x[0]) || x[0] == '.' || x == "thin" || x == "medium" || x == "thick" || x.StartsWith("calc") || x.StartsWith("max("))) w = Length(x, s).A; else { c = Color(x, s.Color); hasC = true; } foreach (int i in on) { s.BorderW[i] = w; s.BorderS[i] = st; s.BorderC[i] = hasC ? c : null; } }
    static string Fam(string v, Style s) { return v; }
    static int Bold(string v, Style up) { int n; return v == "normal" ? 400 : v == "bold" ? 700 : v == "bolder" ? Math.Max(700, up.Weight) : v == "lighter" ? 400 : int.TryParse(v, out n) ? n : 400; }
    static double Big(string v, Style up) { switch (v) { case "smaller": return up.Size / 1.2; case "larger": return up.Size * 1.2; case "small": return 13; case "medium": return 16; case "large": return 18; case "x-large": return 24; } Len l = Length(v, up); return l.Px(up.Size); }
    static void High(Style s, string v) { double d; if (v == "normal") { s.LineK = s.LinePx = double.NaN; } else if (IsNum(v, out d)) { s.LineK = d; s.LinePx = double.NaN; } else { Len l = Length(v, s); s.LinePx = l.Px(s.Size); s.LineK = double.NaN; } }

    public static void Put(Style s, string k, string v) { Apply(s, s, k, v); }
    static void Apply(Style s, Style up, string k, string raw)
    {
        string v = raw.IndexOf("var(", StringComparison.Ordinal) >= 0 ? Fill(raw, s.Vars, s.Vars, null, 0) : raw; if (v == null) return; v = v.Trim(); if (v == "") return; double d;
        if (v == "inherit" || v == "unset" || v == "initial" || v == "revert") { Again(s, up, k, v); return; }
        switch (k)
        {
            case "color": s.Color = Color(v, up.Color) ?? s.Color; break; case "opacity": s.Opacity = v.EndsWith("%") ? N(v.TrimEnd('%')) / 100 : Length(v, s).A; break;
            case "font": { var p = Split(v, ' '); int i = 0; s.Italic = false; s.Weight = 400; s.LineK = s.LinePx = double.NaN; for (; i < p.Count; i++) { if (p[i] == "italic") s.Italic = true; else if (p[i] == "normal" || p[i].StartsWith("small-")) { } else if (p[i] == "bold" || p[i].Length == 3 && IsNum(p[i], out d)) s.Weight = Bold(p[i], up); else break; } if (i < p.Count) { string z = p[i]; int sl = -1, dp = 0; for (int q = 0; q < z.Length; q++) { if (z[q] == '(') dp++; if (z[q] == ')') dp--; if (z[q] == '/' && dp == 0) { sl = q; break; } } s.Size = Big(sl < 0 ? z : z.Substring(0, sl), up); if (sl > 0) High(s, z.Substring(sl + 1)); i++; if (i < p.Count && p[i] == "/") { High(s, p[i + 1]); i += 2; } s.Family = string.Join(" ", p.Skip(i)); } break; }
            case "font-size": s.Size = Big(v, up); break; case "font-family": s.Family = v; break; case "font-weight": s.Weight = Bold(v, up); break; case "font-style": s.Italic = v == "italic" || v == "oblique"; break; case "line-height": High(s, v); break; case "letter-spacing": s.Spacing = v == "normal" ? 0 : Length(v, s).Px(s.Size); break; case "font-variant-numeric": s.Tab = v.Contains("tabular"); break; case "font-feature-settings": if (v.Contains("tnum")) s.Tab = true; break;
            case "text-align": s.Align = v == "left" ? "start" : v == "right" ? "end" : v; break; case "white-space": s.White = v; break; case "text-wrap": if (v == "nowrap") s.White = "nowrap"; break; case "text-transform": s.Case = v; break; case "cursor": s.Cursor = v; break; case "visibility": s.Hidden = v != "visible"; break; case "pointer-events": s.Pointer = v; break; case "user-select": case "-webkit-user-select": s.Select = v; break; case "list-style": case "list-style-type": s.ListStyle = Split(v, ' ').FirstOrDefault(x => x != "inside" && x != "outside") ?? "disc"; break; case "overflow-wrap": case "word-wrap": s.Wrap = v; break; case "word-break": s.Break = v; break; case "text-shadow": s.TextShade = Shadows(v, s); break; case "accent-color": s.Accent = Color(v, s.Color) ?? 0; break; case "caret-color": s.Caret = Color(v, s.Color) ?? 0; break; case "border-collapse": s.Collapse = v; break;
            case "text-decoration": case "text-decoration-line": { s.Line = "none"; foreach (string x in Split(v, ' ')) { if (x == "underline" || x == "line-through" || x == "overline") s.Line = x; else if (x != "none" && x != "solid" && x != "dotted" && x != "dashed" && x != "wavy") s.Line2 = Color(x, s.Color) ?? s.Line2; } break; } case "text-decoration-color": s.Line2 = Color(v, s.Color) ?? 0; break; case "vertical-align": s.VAlign = v; break; case "text-overflow": s.Ellipsis = v; break;
            case "fill": s.Fill = v; break; case "stroke": s.Stroke = v; break; case "stroke-width": s.StrokeW = Length(v, s).A; break; case "stroke-linecap": s.Cap = v; break; case "stroke-linejoin": s.Join = v; break; case "stroke-dasharray": s.Dash = v; break; case "text-anchor": s.Anchor = v; break; case "dominant-baseline": s.Baseline = v; break; case "fill-opacity": s.FillA = N(v); break; case "stroke-opacity": s.StrokeA = N(v); break;
            case "display": s.Display = v; break; case "position": s.Position = v == "-webkit-sticky" ? "sticky" : v; break; case "float": s.Float = v; break; case "box-sizing": s.Sizing = v; break; case "z-index": { int z; s.Z = int.TryParse(v, out z) ? z : (int?)null; if (s.Z == null && v != "auto") s.Z = (int)Length(v, s).A; break; }
            case "overflow": { var p = Split(v, ' '); s.OverX = Ov(p[0]); s.OverY = Ov(p[p.Count - 1]); break; } case "overflow-x": s.OverX = Ov(v); break; case "overflow-y": s.OverY = Ov(v); break;
            case "width": case "inline-size": s.Width = Length(v, s); break; case "height": s.Height = Length(v, s); break; case "min-width": s.MinW = Length(v, s); break; case "min-height": s.MinH = Length(v, s); break; case "max-width": s.MaxW = Length(v, s); break; case "max-height": s.MaxH = Length(v, s); break; case "aspect-ratio": { var p = v.Replace("auto", "").Split('/'); s.Aspect = p.Length > 1 ? N(p[0]) / N(p[1]) : N(p[0]); break; }
            case "margin": Four(v, s.Margin, x => Length(x, s)); break; case "padding": Four(v, s.Pad, x => Length(x, s)); break; case "inset": Four(v, s.Inset, x => Length(x, s)); break; case "border-radius": Four(v.Split('/')[0].Trim(), s.Radius, x => Length(x, s)); break;
            case "margin-inline": Two(v, s.Margin, 3, 1, s); break; case "margin-block": Two(v, s.Margin, 0, 2, s); break; case "padding-inline": Two(v, s.Pad, 3, 1, s); break; case "padding-block": Two(v, s.Pad, 0, 2, s); break; case "inset-inline": Two(v, s.Inset, 3, 1, s); break; case "inset-block": Two(v, s.Inset, 0, 2, s); break; case "margin-inline-start": s.Margin[3] = Length(v, s); break; case "margin-inline-end": s.Margin[1] = Length(v, s); break; case "padding-inline-start": s.Pad[3] = Length(v, s); break; case "padding-inline-end": s.Pad[1] = Length(v, s); break;
            case "top": s.Inset[0] = Length(v, s); break; case "right": s.Inset[1] = Length(v, s); break; case "bottom": s.Inset[2] = Length(v, s); break; case "left": s.Inset[3] = Length(v, s); break;
            case "border": Edge(s, v, 0, 1, 2, 3); break; case "border-top": Edge(s, v, 0); break; case "border-right": Edge(s, v, 1); break; case "border-bottom": Edge(s, v, 2); break; case "border-left": case "border-inline-start": Edge(s, v, 3); break; case "border-inline": Edge(s, v, 1, 3); break; case "border-block": Edge(s, v, 0, 2); break;
            case "border-width": Four(v, s.BorderW, x => Length(x, s).A); break; case "border-style": Four(v, s.BorderS, x => x); break; case "border-color": Four(v, s.BorderC, x => Color(x, s.Color)); break;
            case "border-top-left-radius": s.Radius[0] = Length(v, s); break; case "border-top-right-radius": s.Radius[1] = Length(v, s); break; case "border-bottom-right-radius": s.Radius[2] = Length(v, s); break; case "border-bottom-left-radius": s.Radius[3] = Length(v, s); break;
            case "outline": { s.OutS = "none"; s.OutW = 3; s.OutC = null; foreach (string x in Split(v, ' ')) if (lines.Contains(x)) s.OutS = x; else if (x == "auto") s.OutS = "solid"; else if (char.IsDigit(x[0]) || x.StartsWith("calc") || x.StartsWith("max(")) s.OutW = Length(x, s).A; else s.OutC = Color(x, s.Color); break; } case "outline-offset": s.OutOff = Length(v, s).A; break; case "outline-color": s.OutC = Color(v, s.Color); break; case "outline-width": s.OutW = Length(v, s).A; break; case "outline-style": s.OutS = v; break;
            case "background": Ground(s, v); break; case "background-color": s.Back = Color(v, s.Color) ?? s.Back; break; case "background-image": s.BackImg = v; break; case "background-size": s.BackSize = v; break; case "background-position": s.BackAt = v; break; case "background-repeat": s.BackRep = v; break; case "background-clip": case "-webkit-background-clip": s.BackClip = v; break; case "box-shadow": s.Shades = Shadows(v, s); break; case "clip-path": s.Clip = v == "none" ? null : v; break; case "mix-blend-mode": s.Blend = v; break; case "filter": s.Filter = v; break;
            case "flex": { var p = Split(v, ' '); if (v == "none") { s.Grow = 0; s.Shrink = 0; s.Basis = Len.Auto; break; } if (v == "auto") { s.Grow = 1; s.Shrink = 1; s.Basis = Len.Auto; break; } s.Grow = 1; s.Shrink = 1; s.Basis = Len.Zero; int n = 0; bool b = false; foreach (string x in p) if (IsNum(x, out d) && n < 2 && !(n > 0 && d == 0 && p.Count == 3 && n == 2)) { if (n == 0) s.Grow = d; else s.Shrink = d; n++; } else { s.Basis = Length(x, s); b = true; } if (!b) s.Basis = Len.Bare; break; }
            case "flex-grow": s.Grow = N(v); break; case "flex-shrink": s.Shrink = N(v); break; case "flex-basis": s.Basis = Length(v, s); break; case "flex-direction": s.FlexDir = v; break; case "flex-wrap": s.FlexWrap = v; break; case "flex-flow": foreach (string x in Split(v, ' ')) if (x.Contains("wrap")) s.FlexWrap = x; else s.FlexDir = x; break; case "order": s.Order = (int)N(v); break;
            case "justify-content": s.Justify = Al(v); break; case "align-items": s.Items = Al(v); break; case "align-self": s.Self = Al(v); break; case "align-content": s.Content = Al(v); break; case "justify-items": s.JItems = Al(v); break; case "justify-self": s.JSelf = Al(v); break; case "place-items": { var p = Split(v, ' '); s.Items = Al(p[0]); s.JItems = Al(p[p.Count - 1]); break; } case "place-content": { var p = Split(v, ' '); s.Content = Al(p[0]); s.Justify = Al(p[p.Count - 1]); break; } case "place-self": { var p = Split(v, ' '); s.Self = Al(p[0]); s.JSelf = Al(p[p.Count - 1]); break; }
            case "break-before": case "page-break-before": s.CutB = v == "page" || v == "always" || v == "left" || v == "right"; break; case "column-width": s.ColW = v == "auto" ? 0 : Zero(Length(v, s)).Px(0); break; case "column-count": s.ColN = IsNum(v, out d) ? (int)d : 0; break; case "columns": foreach (string x in Split(v, ' ')) if (IsNum(x, out d)) s.ColN = (int)d; else if (x != "auto") s.ColW = Zero(Length(x, s)).Px(0); break; case "break-inside": case "page-break-inside": s.Whole = v.StartsWith("avoid"); break; case "break-after": case "page-break-after": s.Glued = v.StartsWith("avoid"); s.CutA = v == "page" || v == "always"; break;
            case "gap": case "grid-gap": { var p = Split(v, ' '); s.RowGap = Zero(Length(p[0], s)); s.ColGap = Zero(Length(p[p.Count - 1], s)); break; } case "row-gap": s.RowGap = Zero(Length(v, s)); break; case "column-gap": s.ColGap = Zero(Length(v, s)); break;
            case "grid-template-columns": s.Cols = v; break; case "grid-template-rows": s.Rows = v; break; case "grid-auto-rows": s.AutoRows = v; break; case "grid-auto-columns": s.AutoCols = v; break; case "grid-auto-flow": s.Flow = v; break; case "grid-template-areas": s.Areas = v; break; case "grid-template": { int i = v.IndexOf('/'); if (i > 0) { s.Rows = v.Substring(0, i).Trim(); s.Cols = v.Substring(i + 1).Trim(); } break; }
            case "grid-row": Lines(v, s.Spot, 0); break; case "grid-column": Lines(v, s.Spot, 1); break; case "grid-row-start": s.Spot[0] = v; break; case "grid-column-start": s.Spot[1] = v; break; case "grid-row-end": s.Spot[2] = v; break; case "grid-column-end": s.Spot[3] = v; break; case "grid-area": { var p = v.Split('/'); for (int i = 0; i < 4; i++) s.Spot[i] = i < p.Length ? p[i].Trim() : i > 1 && p.Length > i - 2 && !Dig(p[i - 2]) ? p[i - 2].Trim() : p.Length == 1 && !Dig(p[0]) ? p[0].Trim() : "auto"; break; }
            case "transform": Move(s, v); break; case "translate": { var p = Split(v, ' '); if (v == "none") break; s.MoveX = Length(p[0], s); s.MoveY = p.Count > 1 ? Length(p[1], s) : Len.Zero; break; } case "scale": s.Scale = s.ScaleY = v == "none" ? 1 : N(v); break; case "rotate": s.Turn = v == "none" ? 0 : Length(v, s).A; break; case "transform-origin": s.Origin = v; break;
            case "content": s.Says = v; break; case "counter-increment": s.Count = v == "none" ? null : Split(v, ' ')[0]; break; case "counter-reset": s.From0 = v == "none" ? null : Split(v, ' ')[0]; break; case "object-fit": s.Fit = v; break; case "object-position": s.FitAt = v; break; case "-webkit-line-clamp": case "line-clamp": s.Clamp = v == "none" ? 0 : (int)N(v); break; case "scroll-margin-top": case "scroll-margin": s.ScrollTop = Length(Split(v, ' ')[0], s); break; 
            case "-webkit-text-fill-color": break;
            default:
                for (int i = 0; i < 4; i++) { if (k == "margin-" + sides[i]) { s.Margin[i] = Length(v, s); return; } if (k == "padding-" + sides[i]) { s.Pad[i] = Length(v, s); return; } if (k == "border-" + sides[i] + "-width") { s.BorderW[i] = Length(v, s).A; return; } if (k == "border-" + sides[i] + "-color") { s.BorderC[i] = Color(v, s.Color); return; } if (k == "border-" + sides[i] + "-style") { s.BorderS[i] = v; return; } } break;
        }
    }
    static bool Dig(string s) { s = s.Trim(); return s == "auto" || s.StartsWith("span") || s.Length > 0 && (char.IsDigit(s[0]) || s[0] == '-'); }
    static Len Zero(Len l) { return l.K == 0 ? l : Len.Zero; }
    static string Ov(string v) { return v == "clip" ? "hidden" : v == "overlay" || v == "scroll" ? "auto" : v; }
    static string Al(string v) { if (v.StartsWith("safe ")) v = v.Substring(5); return v == "flex-start" || v == "left" || v == "self-start" ? "start" : v == "flex-end" || v == "right" || v == "self-end" ? "end" : v == "first baseline" ? "baseline" : v; }
    static void Two(string v, Len[] to, int a, int b, Style s) { var p = Split(v, ' '); to[a] = Length(p[0], s); to[b] = Length(p[p.Count - 1], s); }
    static void Lines(string v, string[] to, int i) { var p = v.Split('/'); to[i] = p[0].Trim(); to[i + 2] = p.Length > 1 ? p[1].Trim() : Dig(p[0]) ? "auto" : p[0].Trim(); }
    static void Ground(Style s, string v)
    {
        s.Back = 0; s.BackImg = "none"; s.BackSize = "auto"; s.BackAt = "0% 0%"; s.BackRep = "repeat"; if (v == "none") return; var img = new List<string>(); var sz = new List<string>(); var pos = new List<string>(); var rep = new List<string>();
        foreach (string layer in Split(v, ',')) { string im = "none", at = "", size = "auto", r = "repeat"; bool sl = false; foreach (string x0 in Split(layer.Replace(" / ", " \u0001 ").Replace("/", layer.IndexOf('(') < 0 ? " \u0001 " : "/"), ' ')) { string x = x0; if (x == "\u0001") { sl = true; size = ""; continue; } if (x.StartsWith("url(") || x.Contains("gradient(")) im = x; else if (x.StartsWith("repeat") || x == "no-repeat" || x == "space") r = x; else if (x == "fixed" || x == "local" || x == "scroll" || x.EndsWith("-box") || x == "none") { } else if (x == "center" || x == "top" || x == "bottom" || x == "left" || x == "right" || x == "cover" || x == "contain" || x == "auto" || char.IsDigit(x[0]) || x[0] == '-' || x[0] == '.' || x.StartsWith("calc(")) { if (sl) size = (size + " " + x).Trim(); else at = (at + " " + x).Trim(); } else s.Back = Color(x, s.Color) ?? s.Back; } img.Add(im); sz.Add(size); pos.Add(at == "" ? "0% 0%" : at); rep.Add(r); }
        if (img.Any(x => x != "none")) { s.BackImg = string.Join(",", img); s.BackSize = string.Join(",", sz); s.BackAt = string.Join(",", pos); s.BackRep = string.Join(",", rep); }
    }
    static void Move(Style s, string v)
    {
        s.MoveX = s.MoveY = null; s.Scale = s.ScaleY = 1; s.Turn = 0; if (v == "none") return; foreach (string f in Split(v, ' ')) { int o = f.IndexOf('('); if (o < 0) continue; string n = f.Substring(0, o); var p = Split(f.Substring(o + 1, f.Length - o - 2), n.StartsWith("t") && f.IndexOf(',') < 0 ? ' ' : ','); switch (n) { case "translate": case "translate3d": s.MoveX = Length(p[0], s); s.MoveY = p.Count > 1 ? Length(p[1], s) : Len.Zero; break; case "translateX": s.MoveX = Length(p[0], s); break; case "translateY": s.MoveY = Length(p[0], s); break; case "scale": s.Scale = N(p[0]); s.ScaleY = p.Count > 1 ? N(p[1]) : s.Scale; break; case "scaleX": s.Scale = N(p[0]); break; case "scaleY": s.ScaleY = N(p[0]); break; case "rotate": s.Turn = Length(p[0], s).A; break; } }
    }
    /* inherit and the like: the parent's, or as if nothing was said */
    static void Again(Style s, Style up, string k, string v)
    {
        bool give = v == "inherit" || v == "unset" && (k.StartsWith("font") || k == "color" || k == "line-height" || k == "letter-spacing" || k == "text-align" || k == "white-space" || k == "cursor"); Style f = give ? up : plain;
        switch (k)
        {
            case "font": s.Family = f.Family; s.Size = f.Size; s.Weight = f.Weight; s.Italic = f.Italic; s.LineK = f.LineK; s.LinePx = f.LinePx; s.Tab = f.Tab; break; case "color": s.Color = f.Color; break; case "font-size": s.Size = f.Size; break; case "font-family": s.Family = f.Family; break; case "font-weight": s.Weight = f.Weight; break; case "font-style": s.Italic = f.Italic; break; case "line-height": s.LineK = f.LineK; s.LinePx = f.LinePx; break; case "letter-spacing": s.Spacing = f.Spacing; break; case "text-align": s.Align = f.Align; break; case "white-space": s.White = f.White; break; case "text-transform": s.Case = f.Case; break; case "cursor": s.Cursor = f.Cursor; break; case "text-decoration": s.Line = f.Line; break;
            case "background": case "background-color": s.Back = f.Back; if (k == "background") { s.BackImg = f.BackImg; } break; case "border-radius": for (int i = 0; i < 4; i++) s.Radius[i] = f.Radius[i]; break; case "display": s.Display = f.Display; break; case "width": s.Width = f.Width; break; case "height": s.Height = f.Height; break; case "max-width": s.MaxW = f.MaxW; break; case "max-height": s.MaxH = f.MaxH; break; case "min-width": s.MinW = f.MinW; break; case "min-height": s.MinH = f.MinH; break; case "position": s.Position = f.Position; break; case "gap": s.RowGap = f.RowGap; s.ColGap = f.ColGap; break; case "border": for (int i = 0; i < 4; i++) { s.BorderW[i] = f.BorderW[i]; s.BorderS[i] = f.BorderS[i]; s.BorderC[i] = f.BorderC[i]; } break; case "grid-template-columns": s.Cols = f.Cols; break; case "margin": for (int i = 0; i < 4; i++) s.Margin[i] = f.Margin[i]; break; case "padding": for (int i = 0; i < 4; i++) s.Pad[i] = f.Pad[i]; break; case "fill": s.Fill = f.Fill; break; case "stroke": s.Stroke = f.Stroke; break; case "overflow": s.OverX = f.OverX; s.OverY = f.OverY; break; case "white-space-collapse": break; case "box-shadow": s.Shades = f.Shades; break;
        }
    }
    static readonly Style plain = new Style();
}
}
