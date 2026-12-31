/* ══════════════ the page, with no browser: its tree ══════════════
   An app of the suite is one file: words, a stylesheet and its rules. The
   rules already run here (Rules, on Jint). Dom.cs is the tree they build,
   Css.cs reads the stylesheet, Lay.cs works out where everything goes,
   Paint.cs draws it with Windows and Page.cs runs the whole thing. It knows
   what the suite's own pages use and nothing more: not a browser, and it can
   open nothing but a file of ours.

   Everything here lives on one thread, the page's own. The window is only
   ever handed a finished picture (Frame). */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using Jint;
using Jint.Native;
using Jint.Native.Object;
using Jint.Runtime.Descriptors;
using Jint.Runtime.Interop;

namespace Paper
{
/* one element, or one run of words (Tag null) */
class Node : ObjectInstance
{
    public readonly Dom D; public readonly string Tag; public string Text; public int Kind = 1; public bool Svg;
    public Node Up; public readonly List<Node> Kids = new List<Node>();
    public Dictionary<string, string> At; public List<Ear> Ears; public string[] Classes = none; static readonly string[] none = new string[0];
    public List<KeyValuePair<string, string>> Inline; internal string inlineOf;
    public Style S, Before, After, Hint; public Box B; public double ScrollX, ScrollY, MaxX, MaxY; public int ScrollV; /* goes up when the page itself moves it */ public bool Scrolls;
    public string Val, Set0; public bool Checked, Dirty; public int SelA, SelB; public Sheet Canvas; public Inner In;
    internal ObjectInstance style, data, classes;
    public Node(Dom d, string tag, ObjectInstance proto) : base(d.E) { D = d; Tag = tag; Prototype = proto; }
    /* a change off the page (a card still being built) moves nothing on it, so
       the next question about a place needs no fresh layout */
    void Stir() { Stir(Svg && Tag != "svg"); }
    /* and a line drawn inside a picture moves nothing outside it: ARC asks where
       a node is, draws its line, and asks about the next, hundreds of times */
    public void Stir(bool line) { if (D.Dirty || line && D.Lined || !On) return; if (line) D.Lined = true; else D.Dirty = true; }
    public string Get(string k) { string v; return At != null && At.TryGetValue(k, out v) ? v : null; }
    public bool Has(string k) { return At != null && At.ContainsKey(k); }
    public void Put(string k, string v)
    {
        if (At == null) At = new Dictionary<string, string>(StringComparer.Ordinal);
        string was; if (At.TryGetValue(k, out was) && was == v) return;
        At[k] = v; Stir();
        if (k == "class") Classes = v.Split(new[] { ' ', '\n', '\t', '\r' }, StringSplitOptions.RemoveEmptyEntries); else if (k == "style") { Inline = Css.Decls(v); inlineOf = v; }
        else if (k == "value" && Tag == "input" && !Dirty) Val = v; else if (k == "checked") Checked = true; else if (k == "open") D.Toggled(this);
        if (k == "id") D.Ids.Clear();
        D.Changed(this, k);
    }
    public void Drop(string k) { if (At == null || !At.Remove(k)) return; Stir(); if (k == "class") Classes = none; if (k == "style") { Inline = null; inlineOf = null; } if (k == "id") D.Ids.Clear(); D.Changed(this, k); }
    /* the inline style, one property changed */
    public void Ink(string k, string v)
    {
        if (Inline == null) Inline = new List<KeyValuePair<string, string>>(); int i = Inline.FindIndex(x => x.Key == k);
        if (string.IsNullOrEmpty(v)) { if (i < 0) return; Inline.RemoveAt(i); } else { v = v.Trim(); if (i >= 0) { if (Inline[i].Value == v) return; Inline[i] = new KeyValuePair<string, string>(k, v); } else Inline.Add(new KeyValuePair<string, string>(k, v)); }
        if (At == null) At = new Dictionary<string, string>(StringComparer.Ordinal); inlineOf = null; At["style"] = string.Join(";", Inline.Select(x => x.Key + ":" + x.Value)); Stir();
    }
    public string Inked(string k) { if (Inline == null) return ""; for (int i = Inline.Count - 1; i >= 0; i--) if (Inline[i].Key == k) return Inline[i].Value; return ""; }
    public bool On { get { for (Node n = this; n != null; n = n.Up) if (n == D.Doc) return true; return false; } }
    public bool Holds(Node n) { for (; n != null; n = n.Up) if (n == this) return true; return false; }
    public void Take() { if (Up == null) return; if (D.Focus != null && Holds(D.Focus)) D.Focus = null; Stir(Up.Svg); Up.Kids.Remove(this); D.Ids.Clear(); var p = Up; Up = null; D.Changed(p, null); }
    public void Give(Node n, int at)
    {
        if (n.Kind == 11) { foreach (Node k in n.Kids.ToArray()) { k.Up = null; Give(k, at++); } n.Kids.Clear(); return; }
        if (n.Up != null) { if (n.Up == this && Kids.IndexOf(n) < at) at--; n.Take(); }
        if (n.Holds(this)) throw new InvalidOperationException("a parent inside its own child"); Kids.Insert(Math.Min(at, Kids.Count), n); n.Up = this; Stir(Svg); D.Ids.Clear(); D.Changed(this, null);
        if (D.Placed != null) D.Placed(n);
    }
    public void Empty() { if (D.Focus != null && D.Focus != this && Holds(D.Focus)) D.Focus = null; foreach (Node k in Kids) k.Up = null; if (Kids.Count > 0) { Stir(Svg); D.Ids.Clear(); } Kids.Clear(); D.Changed(this, null); }
    public string Words { get { if (Tag == null) return Kind == 8 ? "" : Text; if (Kids.Count == 1) return Kids[0].Words; var b = new StringBuilder(); Say(b); return b.ToString(); } }
    void Say(StringBuilder b) { if (Tag == null) { if (Kind == 3) b.Append(Text); } else foreach (Node k in Kids) k.Say(b); }
    public IEnumerable<Node> All() { for (int i = 0; i < Kids.Count; i++) { Node k = Kids[i]; if (k.Tag == null) continue; yield return k; foreach (Node x in k.All()) yield return x; } }
    public Node Next(int way) { if (Up == null) return null; for (int i = Up.Kids.IndexOf(this) + way; i >= 0 && i < Up.Kids.Count; i += way) if (Up.Kids[i].Tag != null) return Up.Kids[i]; return null; }
    public override string ToString() { return Tag == null ? "\"" + Text + "\"" : "<" + Tag + (Has("id") ? "#" + Get("id") : "") + string.Concat(Classes.Select(c => "." + c)) + ">"; }
}
class Ear { public string Name; public JsValue F; public bool Catch, Once, Quiet; public string Src; }

/* element.style, .dataset and .classList: a view onto the node */
class Part : ObjectInstance
{
    readonly Func<string, string> get; readonly Action<string, string> set;
    public readonly Node N;
    public Part(Node n, ObjectInstance proto, Func<string, string> g, Action<string, string> s) : base(n.D.E) { N = n; Prototype = proto; get = g; set = s; if (g != null) SetPropertyAccessSemantics(PropertyAccessSemantics.Exotic); }
    public override JsValue Get(JsValue p, JsValue to) { if (get != null && p.IsString()) { string k = p.AsString(), v = get(k); if (v != null) return v; } return base.Get(p, to); }
    public override bool Set(JsValue p, JsValue v, JsValue to) { if (set != null && p.IsString()) { set(p.AsString(), v.IsNull() || v.IsUndefined() ? null : v.ToString()); return true; } return base.Set(p, v, to); }
    public override bool HasProperty(JsValue p) { return get != null && p.IsString() && get(p.AsString()) != null || base.HasProperty(p); }
    public override bool Delete(JsValue p) { if (set != null && p.IsString()) { set(p.AsString(), null); return true; } return base.Delete(p); }
    public override PropertyDescriptor GetOwnProperty(JsValue p) { if (get != null && p.IsString()) { string v = get(p.AsString()); if (v != null) return new PropertyDescriptor(v, PropertyFlag.ConfigurableEnumerableWritable); } return base.GetOwnProperty(p); }
    public override List<JsValue> GetOwnPropertyKeys(Jint.Runtime.Types t) { if (N.At == null || this != N.data) return base.GetOwnPropertyKeys(t); return N.At.Keys.Where(k => k.StartsWith("data-")).Select(k => (JsValue)Dom.Camel(k.Substring(5))).ToList(); }
}

/* a page written into a frame (srcdoc). Drawn and asked about, never run: no script of its own. */
class Inner { public Dom D; public Css.Book Book; public string Src; public double W, H; }

class Dom
{
    public readonly Engine E; public readonly Node Doc; public Node Root, Head, Body, Focus, Hot, Down; public bool Lined, Dirty = true, Drawn = true, Keys; public Style Top; public Css.Book TopBook; public string TopSize;
    void Still(Node n) { if (Dirty || n.Svg) Settle(); }
    public readonly Dictionary<string, Node> Ids = new Dictionary<string, Node>(StringComparer.Ordinal);
    public ObjectInstance Element, NodeProto, StyleProto, ListProto, EventProto; public ObjectInstance Window; public List<Ear> WinEars = new List<Ear>();
    public Action Settle = () => { }; public Action<Node> Placed, Moved; public Action<Node, string> Watch; public Func<Node, bool, bool> Look; public Action<string> Miss = s => { };
    public Func<Node, string, string> Asked = (n, k) => ""; public Func<string, bool> Media = s => false;
    public void Changed(Node n, string k) { if (Watch != null) Watch(n, k); }
    public void Toggled(Node n) { }

    /* while the page is still being read, its end is where the reading has got to */
    public Node Next; int End(Node n) { int i = Next != null && Next.Up == n ? n.Kids.IndexOf(Next) : -1; return i < 0 ? n.Kids.Count : i; }
    public Dom(Engine e)
    {
        E = e; NodeProto = Plain(); Element = Plain(); Element.Prototype = NodeProto; StyleProto = Plain(); ListProto = Plain(); EventProto = Plain();
        Members(); Doc = new Node(this, "#document", Element) { Kind = 9 };
    }
    public ObjectInstance Plain() { return E.Intrinsics.Object.Construct(new JsValue[0]); } /* never Evaluate: it sees to every waiting promise there and then */
    public Node Make(string tag, bool svg = false) { return new Node(this, svg ? tag : tag.ToLowerInvariant(), Element) { Svg = svg }; }
    public Node Say(string s) { return new Node(this, null, NodeProto) { Kind = 3, Text = s }; }
    public static string Camel(string s) { if (s.IndexOf('-') < 0) return s; var b = new StringBuilder(); bool up = false; foreach (char c in s) if (c == '-') up = true; else { b.Append(up ? char.ToUpperInvariant(c) : c); up = false; } return b.ToString(); }
    static readonly Dictionary<string, string> kebabs = new Dictionary<string, string>(StringComparer.Ordinal);
    public static string Kebab(string s) { string r; if (kebabs.TryGetValue(s, out r)) return r; var b = new StringBuilder(); foreach (char c in s) if (c >= 'A' && c <= 'Z') b.Append('-').Append(char.ToLowerInvariant(c)); else b.Append(c); r = b.ToString(); if (r.StartsWith("webkit-")) r = "-" + r; if (r == "css-float") r = "float"; return kebabs[s] = r; }
    public Node Id(string id) { Node n; if (Ids.TryGetValue(id, out n)) return n; n = Doc.All().FirstOrDefault(x => x.At != null && x.Get("id") == id); if (n != null) Ids[id] = n; return n; }

    /* ── what a page may ask of a node ── */
    public static JsValue Arg(JsValue[] a, int i) { return i < a.Length ? a[i] : JsValue.Undefined; }
    public static string Str(JsValue v) { return v.IsNull() || v.IsUndefined() ? "" : v.ToString(); }
    public static double Num(JsValue v) { if (v.IsNumber()) return v.AsNumber(); double d; return double.TryParse(v.ToString(), NumberStyles.Float, CultureInfo.InvariantCulture, out d) ? d : 0; }
    public static bool Yes(JsValue v) { return v.IsBoolean() ? v.AsBoolean() : !(v.IsUndefined() || v.IsNull() || v.IsNumber() && (v.AsNumber() == 0 || double.IsNaN(v.AsNumber())) || v.IsString() && v.AsString() == ""); }
    public void Fn(ObjectInstance on, string name, Func<JsValue, JsValue[], JsValue> f) { on.FastSetProperty(name, new PropertyDescriptor(new ClrFunction(E, name, (t, a) => f(t, a), 0, PropertyFlag.Configurable), PropertyFlag.NonEnumerable)); }
    public void Prop(ObjectInstance on, string name, Func<JsValue, JsValue> g, Action<JsValue, JsValue> s)
    {
        on.FastSetProperty(name, new GetSetPropertyDescriptor(new ClrFunction(E, name, (t, a) => g(t), 0, PropertyFlag.Configurable), s == null ? JsValue.Undefined : new ClrFunction(E, name, (t, a) => { s(t, Arg(a, 0)); return JsValue.Undefined; }, 1, PropertyFlag.Configurable), false, true));
    }
    void Meth(string name, Func<Node, JsValue[], JsValue> f) { Fn(NodeProto, name, (t, a) => { var n = t as Node; if (n == null) throw new Jint.Runtime.JavaScriptException(E.Intrinsics.TypeError, name + " on something that is not a node"); return f(n, a) ?? JsValue.Undefined; }); }
    void Get(string name, Func<Node, JsValue> g, Action<Node, JsValue> s = null) { Prop(NodeProto, name, t => { var n = t as Node; return n == null ? JsValue.Undefined : g(n) ?? JsValue.Null; }, s == null ? (Action<JsValue, JsValue>)null : (t, v) => { var n = t as Node; if (n != null) s(n, v); }); }
    void Attr(string prop, string at) { Get(prop, n => n.Get(at) ?? "", (n, v) => n.Put(at, Str(v))); }
    void Flag(string prop, string at) { Get(prop, n => n.Has(at), (n, v) => { if (Yes(v)) n.Put(at, ""); else n.Drop(at); }); }
    public JsArray List(IEnumerable<Node> l) { var a = new JsArray(E, l.Select(x => (JsValue)x).ToArray()); return a; }
    Node ToNode(JsValue v) { return v as Node ?? Say(v.ToString()); }
    void Many(Node n, JsValue[] a, int at) { foreach (JsValue v in a) { Node k = ToNode(v); int more = k.Kind == 11 ? k.Kids.Count : 1; n.Give(k, at); at = Math.Min(n.Kids.Count, at + more); } }

    void Members()
    {
        Get("nodeType", n => n.Kind); Get("tagName", n => n.Tag == null ? null : n.Svg ? n.Tag : n.Tag.ToUpperInvariant()); Get("nodeName", n => n.Tag == null ? "#text" : n.Svg ? n.Tag : n.Tag.ToUpperInvariant()); Get("localName", n => n.Tag);
        Get("parentNode", n => n.Up); Get("parentElement", n => n.Up == Doc ? null : n.Up); Get("isConnected", n => n.On); Get("ownerDocument", n => Doc);
        Get("childNodes", n => List(n.Kids)); Get("children", n => List(n.Kids.Where(k => k.Tag != null))); Get("childElementCount", n => n.Kids.Count(k => k.Tag != null));
        Get("firstChild", n => n.Kids.FirstOrDefault()); Get("lastChild", n => n.Kids.LastOrDefault()); Get("firstElementChild", n => n.Kids.FirstOrDefault(k => k.Tag != null)); Get("lastElementChild", n => n.Kids.LastOrDefault(k => k.Tag != null));
        Get("nextElementSibling", n => n.Next(1)); Get("previousElementSibling", n => n.Next(-1));
        Get("nextSibling", n => { int i = n.Up == null ? -1 : n.Up.Kids.IndexOf(n); return i >= 0 && i + 1 < n.Up.Kids.Count ? n.Up.Kids[i + 1] : null; }); Get("previousSibling", n => { int i = n.Up == null ? -1 : n.Up.Kids.IndexOf(n); return i > 0 ? n.Up.Kids[i - 1] : null; });
        Get("textContent", n => n.Words, (n, v) => { string s = Str(v); if (n.Tag == null) { if (n.Text != s) { n.Text = s; Dirty = true; Changed(n, null); } return; } if (n.Kids.Count == 1 && n.Kids[0].Kind == 3 && n.Kids[0].Text == s) return; n.Empty(); if (s != "") n.Give(Say(s), 0); });
        Get("nodeValue", n => n.Tag == null ? n.Text : null, (n, v) => { n.Text = Str(v); Dirty = true; }); Get("data", n => n.Tag == null ? (JsValue)n.Text : JsValue.Undefined, (n, v) => { n.Text = Str(v); Dirty = true; });
        Get("innerText", n => Html.Seen(n), (n, v) => { n.Empty(); Lines(n, Str(v)); });
        Get("innerHTML", n => Html.Write(n, false), (n, v) => { n.Empty(); foreach (Node k in Html.Read(this, Str(v), n.Svg || n.Tag == "svg")) n.Give(k, n.Kids.Count); }); Get("outerHTML", n => Html.Write(n, true), (n, v) => { var p = n.Up; int i = p.Kids.IndexOf(n); n.Take(); foreach (Node k in Html.Read(this, Str(v), p.Svg)) p.Give(k, i++); });
        Meth("insertAdjacentHTML", (n, a) => { string w = Str(Arg(a, 0)); Node p = w.StartsWith("a") && w == "afterend" || w == "beforebegin" ? n.Up : n; int i = w == "beforebegin" ? p.Kids.IndexOf(n) : w == "afterbegin" ? 0 : w == "afterend" ? p.Kids.IndexOf(n) + 1 : p.Kids.Count; foreach (Node k in Html.Read(this, Str(Arg(a, 1)), p.Svg)) p.Give(k, i++); return null; });
        Meth("insertAdjacentElement", (n, a) => { string w = Str(Arg(a, 0)); Node p = w == "afterend" || w == "beforebegin" ? n.Up : n; p.Give((Node)a[1], w == "beforebegin" ? p.Kids.IndexOf(n) : w == "afterbegin" ? 0 : w == "afterend" ? p.Kids.IndexOf(n) + 1 : p.Kids.Count); return a[1]; });
        Meth("appendChild", (n, a) => { n.Give((Node)a[0], End(n)); return a[0]; }); Meth("removeChild", (n, a) => { ((Node)a[0]).Take(); return a[0]; });
        Meth("insertBefore", (n, a) => { var b = Arg(a, 1) as Node; n.Give((Node)a[0], b == null ? n.Kids.Count : n.Kids.IndexOf(b)); return a[0]; }); Meth("replaceChild", (n, a) => { var b = (Node)a[1]; int i = n.Kids.IndexOf(b); b.Take(); n.Give((Node)a[0], i); return b; });
        Meth("append", (n, a) => { Many(n, a, End(n)); return null; }); Meth("prepend", (n, a) => { Many(n, a, 0); return null; }); Meth("before", (n, a) => { if (n.Up != null) Many(n.Up, a, n.Up.Kids.IndexOf(n)); return null; }); Meth("after", (n, a) => { if (n.Up != null) Many(n.Up, a, n.Up.Kids.IndexOf(n) + 1); return null; });
        Meth("replaceWith", (n, a) => { var p = n.Up; if (p == null) return null; int i = p.Kids.IndexOf(n); n.Take(); Many(p, a, i); return null; }); Meth("replaceChildren", (n, a) => { n.Empty(); Many(n, a, 0); return null; }); Meth("remove", (n, a) => { n.Take(); return null; });
        Meth("cloneNode", (n, a) => Copy(n, Yes(Arg(a, 0)))); Meth("contains", (n, a) => { var x = Arg(a, 0) as Node; return x != null && n.Holds(x); }); Meth("hasChildNodes", (n, a) => n.Kids.Count > 0); Meth("normalize", (n, a) => null);
        Meth("querySelector", (n, a) => Css.Find(n, Str(Arg(a, 0))).FirstOrDefault() ?? (JsValue)JsValue.Null); Meth("querySelectorAll", (n, a) => List(Css.Find(n, Str(Arg(a, 0)))));
        Meth("getElementsByClassName", (n, a) => List(n.All().Where(x => x.Classes.Contains(Str(a[0]))))); Meth("getElementsByTagName", (n, a) => { string t = Str(a[0]).ToLowerInvariant(); return List(n.All().Where(x => t == "*" || x.Tag == t)); });
        Meth("matches", (n, a) => n.Tag != null && Css.Fits(n, Str(Arg(a, 0)))); Meth("closest", (n, a) => { string s = Str(Arg(a, 0)); for (Node x = n; x != null && x != Doc; x = x.Up) if (x.Tag != null && Css.Fits(x, s)) return x; return JsValue.Null; });
        Meth("getAttribute", (n, a) => (JsValue)n.Get(Str(a[0])) ?? JsValue.Null); Meth("setAttribute", (n, a) => { n.Put(Str(a[0]), Str(Arg(a, 1))); return null; }); Meth("setAttributeNS", (n, a) => { n.Put(Str(a[1]), Str(Arg(a, 2))); return null; }); Meth("removeAttribute", (n, a) => { n.Drop(Str(a[0])); return null; }); Meth("hasAttribute", (n, a) => n.Has(Str(a[0])));
        Meth("toggleAttribute", (n, a) => { string k = Str(a[0]); bool on = a.Length > 1 ? Yes(a[1]) : !n.Has(k); if (on) n.Put(k, ""); else n.Drop(k); return on; });
        Get("attributes", n => { var l = new JsArray(E, 0, 0); if (n.At != null) { int i = 0; foreach (var k in n.At.ToArray()) { var o = Plain(); o.Set("name", k.Key); o.Set("value", k.Value); l.Set(i++, o); } } return l; });
        Attr("className", "class"); Attr("id", "id"); Attr("title", "title"); Attr("htmlFor", "for"); Attr("type", "type"); Attr("href", "href"); Attr("src", "src"); Attr("srcdoc", "srcdoc"); Attr("placeholder", "placeholder"); Attr("name", "name"); Attr("lang", "lang"); Attr("dir", "dir"); Attr("target", "target"); Attr("rel", "rel"); Attr("alt", "alt"); Attr("min", "min"); Attr("max", "max"); Attr("step", "step"); Attr("inputMode", "inputmode"); Attr("enterKeyHint", "enterkeyhint"); Attr("autocomplete", "autocomplete"); Attr("accept", "accept"); Attr("download", "download"); Attr("autocapitalize", "autocapitalize"); Attr("contentEditable", "contenteditable"); Attr("colSpan", "colspan"); Attr("rowSpan", "rowspan"); Attr("role", "role");
        Flag("disabled", "disabled"); Flag("hidden", "hidden"); Flag("readOnly", "readonly"); Flag("multiple", "multiple"); Flag("open", "open"); Flag("autofocus", "autofocus"); Flag("inert", "inert"); Flag("required", "required"); Flag("defaultChecked", "checked"); Flag("noValidate", "novalidate"); Flag("allowFullscreen", "allowfullscreen");
        Get("draggable", n => n.Get("draggable") == "true", (n, v) => n.Put("draggable", Yes(v) ? "true" : "false")); Get("spellcheck", n => true, (n, v) => { }); Get("tabIndex", n => { int i; return int.TryParse(n.Get("tabindex"), out i) ? i : (n.Tag == "button" || n.Tag == "input" || n.Tag == "a" || n.Tag == "select" || n.Tag == "textarea" ? 0 : -1); }, (n, v) => n.Put("tabindex", Str(v))); Get("maxLength", n => { int i; return int.TryParse(n.Get("maxlength"), out i) ? i : -1; }, (n, v) => n.Put("maxlength", Str(v))); Get("rows", n => { int i; return int.TryParse(n.Get("rows"), out i) ? i : 2; }, (n, v) => n.Put("rows", Str(v))); Get("isContentEditable", n => { for (Node x = n; x != null; x = x.Up) if (x.Has("contenteditable")) return x.Get("contenteditable") != "false"; return false; });
        Get("style", n => n.style ?? (n.style = new Part(n, StyleProto, k => InkOf(n, k), (k, v) => { if (k == "cssText") n.Put("style", v ?? ""); else n.Ink(Kebab(k), v); })), (n, v) => n.Put("style", Str(v)));
        Get("dataset", n => n.data ?? (n.data = new Part(n, Plain(), k => n.Get("data-" + Kebab(k)), (k, v) => { if (v == null) n.Drop("data-" + Kebab(k)); else n.Put("data-" + Kebab(k), v); })));
        Get("classList", n => n.classes ?? (n.classes = new Part(n, ListProto, null, null)), (n, v) => n.Put("class", Str(v)));
        Fn(StyleProto, "setProperty", (t, a) => { string v = Str(Arg(a, 1)); ((Part)t).N.Ink(Str(a[0]), v == "" ? null : v + (Str(Arg(a, 2)) == "important" ? " !important" : "")); return JsValue.Undefined; }); Fn(StyleProto, "removeProperty", (t, a) => { ((Part)t).N.Ink(Str(a[0]), null); return JsValue.Undefined; }); Fn(StyleProto, "getPropertyValue", (t, a) => ((Part)t).N.Inked(Str(a[0])));
        Action<string, Func<Node, List<string>, JsValue[], JsValue>> cls = (name, f) => Fn(ListProto, name, (t, a) => { Node n = ((Part)t).N; var l = n.Classes.ToList(); JsValue r = f(n, l, a); if (r == null || r.IsBoolean()) { string s = string.Join(" ", l); if (s != string.Join(" ", n.Classes)) n.Put("class", s); } return r ?? JsValue.Undefined; });
        cls("add", (n, l, a) => { foreach (var v in a) { string s = Str(v); if (s != "" && !l.Contains(s)) l.Add(s); } return null; }); cls("remove", (n, l, a) => { foreach (var v in a) l.Remove(Str(v)); return null; }); cls("contains", (n, l, a) => l.Contains(Str(a[0]))); cls("toggle", (n, l, a) => { string s = Str(a[0]); bool on = a.Length > 1 && !a[1].IsUndefined() ? Yes(a[1]) : !l.Contains(s); l.Remove(s); if (on) l.Add(s); return on; }); cls("replace", (n, l, a) => { int i = l.IndexOf(Str(a[0])); if (i >= 0) l[i] = Str(a[1]); return i >= 0; }); cls("item", (n, l, a) => { int i = (int)Num(a[0]); return i < l.Count ? (JsValue)l[i] : JsValue.Null; });
        Prop(ListProto, "length", t => ((Part)t).N.Classes.Length, null); Prop(ListProto, "value", t => string.Join(" ", ((Part)t).N.Classes), null); Fn(ListProto, "forEach", (t, a) => { foreach (string s in ((Part)t).N.Classes) E.Invoke(a[0], s); return JsValue.Undefined; });
        /* fields */
        Get("value", n => n.Tag == "li" ? n.Get("value") ?? "0" : Value(n) ?? JsValue.Undefined, (n, v) => SetValue(n, Str(v))); Get("defaultValue", n => n.Get("value") ?? "", (n, v) => n.Put("value", Str(v))); Get("checked", n => n.Checked, (n, v) => { if (Yes(v) && n.Get("type") == "radio" && n.Has("name")) foreach (Node x in Doc.All().Where(x => x.Tag == "input" && x.Get("name") == n.Get("name"))) x.Checked = false; if (n.Checked != Yes(v)) { n.Checked = Yes(v); Dirty = true; } });
        Get("valueAsNumber", n => { double d; return double.TryParse(n.Val, NumberStyles.Float, CultureInfo.InvariantCulture, out d) ? d : double.NaN; }, (n, v) => SetValue(n, Str(v))); Get("indeterminate", n => false, (n, v) => { });
        Get("options", n => List(n.All().Where(x => x.Tag == "option"))); Get("selectedIndex", n => { var o = n.All().Where(x => x.Tag == "option").ToList(); string v = Value(n); return o.FindIndex(x => OptionValue(x) == v); }, (n, v) => { var o = n.All().Where(x => x.Tag == "option").ToList(); int i = (int)Num(v); if (i >= 0 && i < o.Count) SetValue(n, OptionValue(o[i])); }); Get("selected", n => { Node s = n; while (s != null && s.Tag != "select") s = s.Up; return s != null && Value(s) == OptionValue(n); }, (n, v) => { Node s = n; while (s != null && s.Tag != "select") s = s.Up; if (Yes(v)) { if (s != null) SetValue(s, OptionValue(n)); else n.Put("selected", ""); } }); Get("text", n => n.Words, (n, v) => { n.Empty(); n.Give(Say(Str(v)), 0); }); Get("label", n => n.Get("label") ?? n.Words); Get("files", n => JsValue.Null); Get("form", n => { for (Node x = n.Up; x != null; x = x.Up) if (x.Tag == "form") return x; return JsValue.Null; });
        Get("selectionStart", n => n.SelA, (n, v) => { n.SelA = (int)Num(v); SelN++; }); Get("selectionEnd", n => n.SelB, (n, v) => { n.SelB = (int)Num(v); SelN++; }); Meth("setSelectionRange", (n, a) => { n.SelA = (int)Num(Arg(a, 0)); n.SelB = (int)Num(Arg(a, 1)); SelN++; return null; }); Meth("select", (n, a) => { n.SelA = 0; n.SelB = (Value(n) ?? "").Length; SelN++; if (Focus != n) SetFocus(n); return null; });
        Meth("focus", (n, a) => { SetFocus(n); return null; }); Meth("blur", (n, a) => { if (Focus == n) SetFocus(null); return null; }); Meth("click", (n, a) => { if (!n.Has("disabled")) Click(n, null); return null; }); Meth("showPicker", (n, a) => null);
        /* where it is */
        Func<Func<Node, double>, Func<Node, JsValue>> at = f => n => { Still(n); return n.B == null && n != Root && n != Body ? 0 : f(n); };
        Get("offsetWidth", at(n => Math.Round(n.B.W))); Get("offsetHeight", at(n => Math.Round(n.B.H))); Get("clientWidth", at(n => n == Root ? Css.Wide : Math.Round(n.B.InnerW))); Get("clientHeight", at(n => n == Root ? Css.Tall : Math.Round(n.B.InnerH)));
        Get("scrollWidth", at(n => Math.Round(n == Root || n == Body ? Math.Max(Css.Wide, n.B.W) : n.B.InnerW + n.MaxX))); Get("scrollHeight", at(n => Math.Round(n == Root || n == Body ? Math.Max(Css.Tall, Root.MaxY + Css.Tall) : n.B.InnerH + n.MaxY)));
        Get("offsetTop", at(n => { var o = OffsetUp(n); return Math.Round(Spot(n, false)[1] - (o == null ? 0 : Spot(o, false)[1] + o.B.BT)); })); Get("offsetLeft", at(n => { var o = OffsetUp(n); return Math.Round(Spot(n, false)[0] - (o == null ? 0 : Spot(o, false)[0] + o.B.BL)); })); Get("offsetParent", n => { Settle(); return n.B == null || n.S != null && n.S.Position == "fixed" ? null : OffsetUp(n); }); Get("clientLeft", at(n => n.B.BL)); Get("clientTop", at(n => n.B.BT));
        Get("scrollTop", n => { if (n == Body) n = Root; return n.ScrollY; }, (n, v) => Scroll(n, n.ScrollX, Num(v))); Get("scrollLeft", n => n.ScrollX, (n, v) => Scroll(n, Num(v), n.ScrollY));
        Meth("scrollTo", (n, a) => { var o = Arg(a, 0) as ObjectInstance; if (o != null) Scroll(n, o.Get("left").IsUndefined() ? n.ScrollX : Num(o.Get("left")), o.Get("top").IsUndefined() ? n.ScrollY : Num(o.Get("top"))); else Scroll(n, Num(Arg(a, 0)), Num(Arg(a, 1))); return null; }); Meth("scrollBy", (n, a) => { var o = Arg(a, 0) as ObjectInstance; if (o != null) Scroll(n, n.ScrollX + Num(o.Get("left")), n.ScrollY + Num(o.Get("top"))); else Scroll(n, n.ScrollX + Num(Arg(a, 0)), n.ScrollY + Num(Arg(a, 1))); return null; });
        Meth("scrollIntoView", (n, a) => { var o = Arg(a, 0) as ObjectInstance; IntoView(n, o == null ? "start" : Str(o.Get("block")) == "" ? "start" : Str(o.Get("block"))); return null; });
        Meth("getBoundingClientRect", (n, a) => { Still(n); if (n.B == null) return Rect(0, 0, 0, 0); var p = Spot(n, true); return Rect(p[0], p[1], p[2], p[3]); }); Meth("getClientRects", (n, a) => { Settle(); if (n.B == null) return new JsArray(E, 0, 0); var p = Spot(n, true); return new JsArray(E, new JsValue[] { Rect(p[0], p[1], p[2], p[3]) }); });
        /* being told */
        Meth("addEventListener", (n, a) => { Hear(n.Ears ?? (n.Ears = new List<Ear>()), a); return null; }); Meth("removeEventListener", (n, a) => { if (n.Ears != null) n.Ears.RemoveAll(e => e.Name == Str(a[0]) && e.F == Arg(a, 1)); return null; }); Meth("dispatchEvent", (n, a) => Fire(n, (ObjectInstance)a[0]));
        foreach (string x in "setPointerCapture releasePointerCapture requestFullscreen getAnimations".Split(' ')) { string w = x; Meth(w, (n, a) => { if (w == "setPointerCapture") Held = n; if (w == "releasePointerCapture") Held = null; return w == "getAnimations" ? new JsArray(E, 0, 0) : null; }); } Meth("hasPointerCapture", (n, a) => Held == n);
        Meth("animate", (n, a) => E.GetValue("_anim").Call()); Get("contentWindow", n => null); Get("contentDocument", n => { Settle(); return n.In == null ? null : (JsValue)n.In.D.Doc; }); Get("sheet", n => null); Get("content", n => n.Tag == "template" ? (JsValue)n : n.Get("content") ?? "", (n, v) => n.Put("content", Str(v)));
        Get("viewBox", n => null); Get("namespaceURI", n => n.Svg ? "http://www.w3.org/2000/svg" : "http://www.w3.org/1999/xhtml");
        Meth("getContext", (n, a) => Str(a[0]) == "2d" ? (n.Canvas ?? (n.Canvas = new Sheet(n))) : JsValue.Null); Get("width", n => { double d; return double.TryParse(n.Get("width"), out d) ? d : n.Tag == "canvas" ? 300 : 0; }, (n, v) => { n.Put("width", Str(v)); if (n.Canvas != null) n.Canvas.Clear(); }); Get("height", n => { double d; return double.TryParse(n.Get("height"), out d) ? d : n.Tag == "canvas" ? 150 : 0; }, (n, v) => { n.Put("height", Str(v)); if (n.Canvas != null) n.Canvas.Clear(); });
        Meth("toDataURL", (n, a) => Shoot(n, a.Length > 0 ? Str(a[0]) : "")); Meth("toBlob", (n, a) => { string k = a.Length > 1 ? Str(a[1]) : ""; E.Invoke("setTimeout", E.Evaluate("(function(f,u,t){f(new Blob([_unpack(u)],{type:t}))})"), 0, a[0], Shoot(n, k), k.Contains("jpeg") ? "image/jpeg" : "image/png"); return null; }); Get("complete", n => true); Get("naturalWidth", n => Pic.Size(n.Get("src"))[0]); Get("naturalHeight", n => Pic.Size(n.Get("src"))[1]);
        /* a handler set as a property, onclick and the rest */
        foreach (string x in "click change input keydown keyup keypress blur focus contextmenu dblclick mousedown mouseup mousemove mouseenter mouseleave mouseover mouseout pointerdown pointermove pointerup pointercancel pointerenter pointerleave touchstart touchmove touchend touchcancel dragstart drag dragend dragover dragenter dragleave drop scroll wheel load error toggle submit animationend transitionend focusin focusout paste select".Split(' '))
        {
            string w = x; Get("on" + w, n => { var e = n.Ears == null ? null : n.Ears.FirstOrDefault(z => z.Name == w && z.Quiet); return e == null ? JsValue.Null : e.F; }, (n, v) => { if (n.Ears == null) n.Ears = new List<Ear>(); int i = n.Ears.FindIndex(z => z.Name == w && z.Quiet); var e = v.IsCallable() ? new Ear { Name = w, F = v, Quiet = true } : null; if (i >= 0) { if (e == null) n.Ears.RemoveAt(i); else n.Ears[i] = e; } else if (e != null) n.Ears.Add(e); });
        }
        /* events */
        Fn(EventProto, "preventDefault", (t, a) => { ((ObjectInstance)t).Set("defaultPrevented", true); return JsValue.Undefined; }); Fn(EventProto, "stopPropagation", (t, a) => { ((ObjectInstance)t).Set("_stop", 1); return JsValue.Undefined; }); Fn(EventProto, "stopImmediatePropagation", (t, a) => { ((ObjectInstance)t).Set("_stop", 2); return JsValue.Undefined; });
        Fn(EventProto, "composedPath", (t, a) => { var l = new List<JsValue>(); for (Node n = ((ObjectInstance)t).Get("target") as Node; n != null; n = n.Up) l.Add(n); return new JsArray(E, l.ToArray()); });
    }
    string InkOf(Node n, string k) { if (k == "cssText") return n.Get("style") ?? ""; if (k == "setProperty" || k == "removeProperty" || k == "getPropertyValue" || k == "length") return null; return n.Inked(Kebab(k)); }
    public int SelN; public Node Held; public Func<Sheet, string, byte[]> Shot; public Func<string, double, double, Inner> Leaf; string Shoot(Node n, string k) { if (n.Canvas == null) n.Canvas = new Sheet(n); return Shot == null ? "data:," : "data:image/" + (k.Contains("jpeg") ? "jpeg" : "png") + ";base64," + Convert.ToBase64String(Shot(n.Canvas, k)); } public Func<Sheet, int, int, int, int, byte[]> Pixels; /* what a canvas holds, as RGBA */
    static string OptionValue(Node o) { return o.Get("value") ?? o.Words.Trim(); }
    public void Lines(Node n, string t) { bool more = false; foreach (string l in t.Split('\n')) { if (more) n.Give(Make("br"), n.Kids.Count); more = true; if (l != "") n.Give(Say(l), n.Kids.Count); } }
    public static bool Written(Node n) { string v = n.Get("contenteditable"); return v != null && v != "false" && n.Tag != "input" && n.Tag != "textarea"; }
    public static string Value(Node n)
    {
        if (n.Tag == "select") { if (n.Val != null) return n.Val; var o = n.All().Where(x => x.Tag == "option").ToList(); var s = o.FirstOrDefault(x => x.Has("selected")) ?? o.FirstOrDefault(); return s == null ? "" : OptionValue(s); }
        if (n.Has("contenteditable") && Written(n)) return Html.Seen(n);
        if (n.Tag == "textarea") return n.Dirty ? n.Val : n.Words; if (n.Tag == "option") return OptionValue(n);
        if (n.Tag == "input") return n.Val ?? n.Get("value") ?? (n.Get("type") == "checkbox" || n.Get("type") == "radio" ? "on" : ""); return n.Tag == "button" || n.Tag == "progress" || n.Tag == "meter" ? n.Get("value") ?? "" : null;
    }
    public int ValN;
    void SetValue(Node n, string v) { if (n.Tag == "option" || n.Tag == "button" || n.Tag == "li" || n.Tag == "progress") { n.Put("value", v); return; } if (n.Tag == null || n.Tag != "input" && n.Tag != "textarea" && n.Tag != "select") { n.Set("_value", v); return; } if (n.Get("type") == "number") { double d; if (!double.TryParse(v, NumberStyles.Float, CultureInfo.InvariantCulture, out d)) v = ""; } if (Value(n) == v && n.Dirty) return; n.Val = v; n.Dirty = true; Dirty = true; n.SelA = n.SelB = v.Length; ValN++; }
    Node Copy(Node n, bool deep)
    {
        if (n.Tag == null) return Say(n.Text); var c = new Node(this, n.Tag, Element) { Svg = n.Svg, Kind = n.Kind }; if (n.At != null) foreach (var k in n.At) c.Put(k.Key, k.Value); c.Val = n.Val; c.Checked = n.Checked; c.Dirty = n.Dirty; if (deep) foreach (Node k in n.Kids) c.Give(Copy(k, true), c.Kids.Count); return c;
    }
    ObjectInstance Rect(double x, double y, double w, double h) { var o = Plain(); o.Set("x", x); o.Set("y", y); o.Set("left", x); o.Set("top", y); o.Set("width", w); o.Set("height", h); o.Set("right", x + w); o.Set("bottom", y + h); return o; }
    Node OffsetUp(Node n) { for (Node x = n.Up; x != null && x != Doc; x = x.Up) if (x == Body || x.S != null && x.S.Position != "static" && x.B != null) return x; return null; }
    /* top left on the page; `seen` less what is scrolled, which is where it is on screen */
    public static double[] Spot(Node n, bool seen)
    {
        double x = 0, y = 0; Box b = n.B; if (b == null) return new double[] { 0, 0, 0, 0 }; double w = b.W, h = b.H;
        for (; b != null; b = b.Up)
        {
            x += b.X; y += b.Y; if (seen) { var m = Paint.Bent(b, b.X, b.Y); if (m != null) { var r = System.Windows.Rect.Transform(new System.Windows.Rect(x, y, w, h), m.Value); x = r.X; y = r.Y; w = r.Width; h = r.Height; } } if (b.S.MoveX != null || b.S.MoveY != null) { x += b.S.MoveX == null ? 0 : b.S.MoveX.Px(b.W); y += b.S.MoveY == null ? 0 : b.S.MoveY.Px(b.H); }
            if (b.S.Position == "sticky" && b.N != null) { var o = Lay.Stick(b); x += o[0]; y += o[1]; }
            if (b.S.Position == "fixed") return new[] { x, y, w, h };
            Box u = b.Up; if (seen && u != null && u.N != null && u.N.Scrolls) { x -= u.N.ScrollX; y -= u.N.ScrollY; }
        }
        if (seen) { y -= n.D.Root.ScrollY; x -= n.D.Root.ScrollX; } return new[] { x, y, w, h };
    }
    public void Scroll(Node n, double x, double y)
    {
        if (n == Body || n == Doc) n = Root; Settle(); x = Math.Max(0, Math.Min(x, n.MaxX)); y = Math.Max(0, Math.Min(y, n.MaxY)); if (x == n.ScrollX && y == n.ScrollY) return;
        n.ScrollX = x; n.ScrollY = y; if (Moved != null) Moved(n);
    }
    public void IntoView(Node n, string block)
    {
        Settle(); if (n.B == null) return;
        for (Node u = n.Up; u != null && u != Doc; u = u.Up)
        {
            if (!u.Scrolls && u != Root) continue; var a = Spot(n, true); double top = u == Root ? 0 : Spot(u, true)[1] + u.B.BT, tall = u == Root ? Css.Tall : u.B.InnerH, y = a[1] - top, m = n.S == null || n.S.ScrollTop == null ? 0 : n.S.ScrollTop.Px(0);
            if (block == "center") y -= (tall - n.B.H) / 2; else if (block == "nearest") y = y < 0 ? y : y + n.B.H > tall ? y + n.B.H - tall : 0; else if (block == "end") y += n.B.H - tall; else y -= m; Scroll(u, u.ScrollX, u.ScrollY + y);
        }
    }

    /* ── events ── */
    public void Hear(List<Ear> l, JsValue[] a)
    {
        string name = Str(a[0]); JsValue f = Arg(a, 1), o = Arg(a, 2); if (!f.IsCallable()) return; bool c = o.IsBoolean() ? o.AsBoolean() : o is ObjectInstance && Yes(((ObjectInstance)o).Get("capture")), once = o is ObjectInstance && Yes(((ObjectInstance)o).Get("once"));
        if (l.Any(e => e.Name == name && e.F == f && e.Catch == c)) return; l.Add(new Ear { Name = name, F = f, Catch = c, Once = once });
    }
    public ObjectInstance Event(string name, params object[] more)
    {
        var o = Plain(); o.Prototype = EventProto; o.Set("type", name); o.Set("defaultPrevented", false); o.Set("bubbles", true); o.Set("cancelable", true); o.Set("isTrusted", true); o.Set("timeStamp", (DateTime.UtcNow - Began).TotalMilliseconds); for (int i = 0; i + 1 < more.Length; i += 2) o.Set((string)more[i], more[i + 1] as JsValue ?? JsValue.FromObject(E, more[i + 1])); return o;
    }
    public static readonly DateTime Began = DateTime.UtcNow;
    static readonly HashSet<string> still = new HashSet<string>("focus blur mouseenter mouseleave pointerenter pointerleave load error scroll toggle".Split(' '));
    /* to the target and up through its parents, the way a page expects. False when it was stopped from doing its own thing. */
    /* onclick="..." written in the file itself, made into a function the first time it is wanted */
    void Written(Node n, string name, string src)
    {
        var e = n.Ears == null ? null : n.Ears.FirstOrDefault(z => z.Name == name && z.Quiet); if (e != null && (e.Src == null || e.Src == src)) return; if (n.Ears == null) n.Ears = new List<Ear>(); if (e != null) n.Ears.Remove(e);
        n.Ears.Insert(0, new Ear { Name = name, Quiet = true, Src = src, F = E.Evaluate("(function(event){" + src + "\n})") });
    }
    public bool Fire(Node to, ObjectInstance e)
    {
        string name = Str(e.Get("type")); e.Set("target", to == null ? (JsValue)Window : to); var path = new List<Node>(); for (Node n = to; n != null; n = n.Up) path.Add(n); bool up = !still.Contains(name) && Yes(e.Get("bubbles"));
        if (!Tell(WinEars, Window, e, name, true)) return !Yes(e.Get("defaultPrevented"));
        string on = "on" + name; foreach (Node n in path) if (n.At != null && n.At.ContainsKey(on)) Written(n, name, n.At[on]);
        for (int i = path.Count - 1; i >= 0; i--) if (!Tell(path[i].Ears, path[i], e, name, true)) return !Yes(e.Get("defaultPrevented"));
        for (int i = 0; i < path.Count; i++) { if (i > 0 && !up) break; if (!Tell(path[i].Ears, path[i], e, name, false)) return !Yes(e.Get("defaultPrevented")); }
        if (up || to == null || name == "load") Tell(WinEars, Window, e, name, false); return !Yes(e.Get("defaultPrevented"));
    }
    public Action<Exception> Fault = x => { throw x; };
    bool Tell(List<Ear> l, JsValue on, ObjectInstance e, string name, bool early)
    {
        if (l == null) return true; bool any = false; foreach (Ear x in l) if (x.Name == name && x.Catch == early) { any = true; break; } if (!any) return true; e.Set("currentTarget", on);
        foreach (Ear x in l.ToArray()) { if (x.Name != name || x.Catch != early) continue; if (x.Once) l.Remove(x); JsValue r = null; try { r = x.F.Call(on, new JsValue[] { e });      /* not Engine.Invoke: that runs waiting promises there and then, in the middle of whatever code fired this */ } catch (Exception z) { Fault(z); } if (x.Quiet && r != null && r.IsBoolean() && !r.AsBoolean()) e.Set("defaultPrevented", true); if (Num(e.Get("_stop")) == 2) return false; }
        return Num(e.Get("_stop")) == 0;
    }
    public bool CanFocus(Node n) { if (n == null || n.Tag == null || n.Has("disabled")) return false; return n.Tag == "input" || n.Tag == "textarea" || n.Tag == "select" || n.Tag == "button" || n.Tag == "a" && n.Has("href") || n.Tag == "summary" || n.Has("tabindex") || n.Has("contenteditable") && n.Get("contenteditable") != "false"; }
    public void SetFocus(Node n)
    {
        if (n == Focus || n != null && (!CanFocus(n) || !n.On)) return; Node was = Focus; Focus = n; Dirty = true;
        if (was != null) { if (was.On && was.Set0 != null && was.Set0 != Value(was)) { was.Set0 = null; Fire(was, Event("change")); } Fire(was, Event("blur", "relatedTarget", (object)n ?? JsValue.Null)); Fire(was, Event("focusout", "relatedTarget", (object)n ?? JsValue.Null)); }
        if (Focus != n) return; if (n != null) { n.Set0 = Value(n) ?? ""; Fire(n, Event("focus")); Fire(n, Event("focusin")); }
    }
    /* a press: what the page does with it, then what the thing does by itself */
    public void Click(Node n, ObjectInstance e)
    {
        Node act = n; while (act != null && act != Doc && act.Tag != "input" && act.Tag != "label" && act.Tag != "summary" && act.Tag != "a" && act.Tag != "button") act = act.Up; string t = act != null && act.Tag == "input" ? act.Get("type") : null; bool was = act != null && act.Checked, box = (t == "checkbox" || t == "radio") && !act.Has("disabled");
        for (Node x = n; x != null && x != Doc; x = x.Up) if (x.Has("disabled") && (x.Tag == "button" || x.Tag == "input" || x.Tag == "select")) return;
        if (box) { if (t == "radio" && act.Has("name")) foreach (Node x in Doc.All().Where(x => x.Tag == "input" && x.Get("name") == act.Get("name"))) x.Checked = false; act.Checked = t == "radio" || !was; Dirty = true; }
        if (!Fire(n, e ?? Event("click", "button", 0, "detail", 0, "clientX", 0, "clientY", 0))) { if (box) act.Checked = was; return; }
        if (box) { if (act.Checked != was) { Fire(act, Event("input")); Fire(act, Event("change")); } return; } if (act == null) return;
        if (act.Tag == "label") { Node f = act.Has("for") ? Id(act.Get("for")) : act.All().FirstOrDefault(x => x.Tag == "input" || x.Tag == "select" || x.Tag == "textarea" || x.Tag == "button"); if (f != null && !f.Holds(n)) { string ft = f.Get("type"); if (f.Tag == "input" && (ft == "checkbox" || ft == "radio" || ft == "file")) Click(f, null); else SetFocus(f); } }
        else if (act.Tag == "summary" && act.Up != null && act.Up.Tag == "details") { if (act.Up.Has("open")) act.Up.Drop("open"); else act.Up.Put("open", ""); Fire(act.Up, Event("toggle")); }
        else if (act.Tag == "a" && act.Has("href") && act.Has("download")) E.Invoke("_save", act.Get("href"), act.Get("download")); else if (act.Tag == "a" && act.Has("href") && Went != null) Went(act); else if (t == "file" && Pick != null) Pick(act);
        else if (act.Tag == "button" && (act.Get("type") ?? "submit") == "submit") for (Node x = act.Up; x != null; x = x.Up) if (x.Tag == "form") { Fire(x, Event("submit")); break; }
    }
    public Action<Node> Went, Pick;
}

/* ── the words of a page, read and written ── */
static class Html
{
    static readonly HashSet<string> single = new HashSet<string>("area base br col embed hr img input link meta source track wbr".Split(' ')), raw = new HashSet<string>("script style textarea title".Split(' '));
    static readonly HashSet<string> block = new HashSet<string>("div p ul ol table h1 h2 h3 h4 h5 h6 section header footer pre form details blockquote article nav main aside hr".Split(' '));
    static readonly Dictionary<string, string> names = new Dictionary<string, string> { { "amp", "&" }, { "lt", "<" }, { "gt", ">" }, { "quot", "\"" }, { "apos", "'" }, { "nbsp", "\u00a0" }, { "middot", "\u00b7" }, { "times", "\u00d7" }, { "hellip", "\u2026" }, { "mdash", "\u2014" }, { "ndash", "\u2013" }, { "rarr", "\u2192" }, { "larr", "\u2190" }, { "bull", "\u2022" }, { "copy", "\u00a9" }, { "deg", "\u00b0" }, { "rsquo", "\u2019" }, { "lsquo", "\u2018" }, { "ldquo", "\u201c" }, { "rdquo", "\u201d" }, { "thinsp", "\u2009" }, { "minus", "\u2212" }, { "check", "\u2713" }, { "euro", "\u20ac" }, { "lsaquo", "\u2039" }, { "rsaquo", "\u203a" }, { "uarr", "\u2191" }, { "darr", "\u2193" }, { "ensp", "\u2002" }, { "emsp", "\u2003" }, { "frac12", "\u00bd" }, { "shy", "\u00ad" }, { "zwnj", "\u200c" } };
    /* its words as they are seen: a line for each block and each break */
    public static string Seen(Node n) { var b = new StringBuilder(); Seen(n, b); return b.ToString().TrimEnd('\n'); }
    static void Seen(Node n, StringBuilder b) { foreach (Node k in n.Kids) { if (k.Kind == 8) continue; if (k.Tag == null) { b.Append(k.Text); continue; } if (k.Tag == "br") { b.Append('\n'); continue; } if (k.Tag == "script" || k.Tag == "style") continue; bool own = block.Contains(k.Tag); if (own && b.Length > 0 && b[b.Length - 1] != '\n') b.Append('\n'); Seen(k, b); if (own && b.Length > 0 && b[b.Length - 1] != '\n') b.Append('\n'); } }
    public static string Plain(string s)
    {
        if (s.IndexOf('&') < 0) return s; var b = new StringBuilder(); for (int i = 0; i < s.Length; i++)
        {
            int e; if (s[i] != '&' || (e = s.IndexOf(';', i)) < 0 || e - i > 10) { b.Append(s[i]); continue; } string n = s.Substring(i + 1, e - i - 1), v; int c;
            if (n.StartsWith("#x") || n.StartsWith("#X")) { if (int.TryParse(n.Substring(2), NumberStyles.HexNumber, null, out c)) { b.Append(char.ConvertFromUtf32(c)); i = e; continue; } } else if (n.StartsWith("#")) { if (int.TryParse(n.Substring(1), out c)) { b.Append(char.ConvertFromUtf32(c)); i = e; continue; } } else if (names.TryGetValue(n, out v)) { b.Append(v); i = e; continue; } b.Append('&');
        }
        return b.ToString();
    }
    public static List<Node> Read(Dom d, string s, bool svg)
    {
        var top = new Node(d, "#", d.Element); Fill(d, top, s, svg); var l = top.Kids.ToList(); foreach (Node n in l) n.Up = null; top.Kids.Clear(); return l;
    }
    public static void Fill(Dom d, Node top, string s, bool svg)
    {
        Node at = top; int i = 0; Action<Node> add = n => { at.Kids.Add(n); n.Up = at; };
        while (i < s.Length)
        {
            if (s[i] != '<' || i + 1 >= s.Length || !(char.IsLetter(s[i + 1]) || s[i + 1] == '/' || s[i + 1] == '!')) { int e = s.IndexOf('<', i + 1); if (e < 0) e = s.Length; add(d.Say(Plain(s.Substring(i, e - i)))); i = e; continue; }
            if (s[i + 1] == '!') { int e = string.CompareOrdinal(s, i, "<!--", 0, 4) == 0 ? s.IndexOf("-->", i + 4) + 3 : s.IndexOf('>', i) + 1; if (e < i + 2) return; i = e; continue; }
            if (s[i + 1] == '/') { int e = s.IndexOf('>', i); if (e < 0) return; string t = s.Substring(i + 2, e - i - 2).Trim(); i = e + 1; for (Node n = at; n != top; n = n.Up) if (string.Equals(n.Tag, t, StringComparison.OrdinalIgnoreCase)) { at = n.Up; break; } continue; }
            int j = i + 1; while (j < s.Length && (char.IsLetterOrDigit(s[j]) || s[j] == '-' || s[j] == ':')) j++; string tag = s.Substring(i + 1, j - i - 1); bool sv = svg || at.Svg || at.Tag == "svg" || tag == "svg"; if (at.Tag == "foreignObject") sv = false; if (!sv) tag = tag.ToLowerInvariant();
            var el = new Node(d, tag, d.Element) { Svg = sv }; bool shut = false;
            while (j < s.Length && s[j] != '>')
            {
                if (char.IsWhiteSpace(s[j])) { j++; continue; } if (s[j] == '/') { shut = j + 1 < s.Length && s[j + 1] == '>'; j++; continue; }
                int k = j; while (k < s.Length && s[k] != '=' && s[k] != '>' && s[k] != '/' && !char.IsWhiteSpace(s[k])) k++; if (k == j) { j++; continue; } string name = s.Substring(j, k - j), val = ""; if (!sv) name = name.ToLowerInvariant(); while (k < s.Length && char.IsWhiteSpace(s[k])) k++;
                if (k < s.Length && s[k] == '=') { k++; while (k < s.Length && char.IsWhiteSpace(s[k])) k++; if (k < s.Length && (s[k] == '"' || s[k] == '\'')) { int e = s.IndexOf(s[k], k + 1); if (e < 0) e = s.Length; val = s.Substring(k + 1, e - k - 1); k = e + 1; } else { int e = k; while (e < s.Length && s[e] != '>' && !char.IsWhiteSpace(s[e])) e++; val = s.Substring(k, e - k); k = e; } }
                if (!el.Has(name)) el.Put(name, Plain(val)); j = k;
            }
            i = j + 1; if (!sv) { if (block.Contains(tag)) for (Node n = at; n != top && n.Tag != null; n = n.Up) if (n.Tag == "p") { at = n.Up; break; } if (tag == "li" || tag == "option" || tag == "tr" || tag == "td" || tag == "th") for (Node n = at; n != top; n = n.Up) { if (n.Tag == "ul" || n.Tag == "ol" || n.Tag == "table" || n.Tag == "select" || (tag == "td" || tag == "th") && n.Tag == "tr") break; if (n.Tag == tag || (tag == "td" || tag == "th") && (n.Tag == "td" || n.Tag == "th")) { at = n.Up; break; } } }
            add(el); if (sv ? shut : single.Contains(tag)) continue;
            if (!sv && raw.Contains(tag)) { int e = s.IndexOf("</" + tag, i, StringComparison.OrdinalIgnoreCase); if (e < 0) e = s.Length; string x = s.Substring(i, e - i); if (tag == "textarea" || tag == "title") x = Plain(x); if (tag == "textarea" && x.StartsWith("\n")) x = x.Substring(1); if (x != "") { var w = d.Say(x); el.Kids.Add(w); w.Up = el; } i = s.IndexOf('>', Math.Min(e, s.Length - 1)); i = i < 0 ? s.Length : i + 1; continue; }
            at = el;
        }
    }
    static string Safe(string s, bool at) { s = s.Replace("&", "&amp;").Replace("\u00a0", "&nbsp;"); return at ? s.Replace("\"", "&quot;") : s.Replace("<", "&lt;").Replace(">", "&gt;"); }
    public static string Write(Node n, bool self)
    {
        var b = new StringBuilder(); if (self) Out(n, b); else foreach (Node k in n.Kids) Out(k, b); return b.ToString();
    }
    static void Out(Node n, StringBuilder b)
    {
        if (n.Tag == null) { if (n.Kind == 3) b.Append(n.Up != null && (n.Up.Tag == "script" || n.Up.Tag == "style") ? n.Text : Safe(n.Text, false)); return; } if (n.Kind == 11) { foreach (Node k in n.Kids) Out(k, b); return; }
        b.Append('<').Append(n.Tag); if (n.At != null) foreach (var a in n.At) b.Append(' ').Append(a.Key).Append("=\"").Append(Safe(a.Value, true)).Append('"'); b.Append('>'); if (single.Contains(n.Tag) && !n.Svg) return; foreach (Node k in n.Kids) Out(k, b); b.Append("</").Append(n.Tag).Append('>');
    }
}
}
