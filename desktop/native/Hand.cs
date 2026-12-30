/* ══════════════ the page, with no browser: the mouse and the keys ══════════════
   What a hand does, told to the page the way a page expects it: hover, press,
   drag, wheel, typing. The page's own thread only; nothing here draws. */

using System;
using System.Collections.Generic;
using System.Linq;
using Jint;
using Jint.Native;
using Jint.Native.Object;

namespace Paper
{
class Hand
{
    readonly Site s; readonly Dom d; public double X = -1, Y = -1; public bool Shift, Ctrl, Alt; int held; Node down, lastUp; DateTime at; double dx, dy; int count; Node drag, over; ObjectInstance load; bool dragging; public Action<Node> List = n => { }; /* a select pressed */ public Node Slide;
    public Hand(Site site) { s = site; d = site.D; }
    ObjectInstance Mouse(string name, int button, Node to, bool pointer)
    {
        var e = d.Event(name, "clientX", X, "clientY", Y, "x", X, "y", Y, "pageX", X + d.Root.ScrollX, "pageY", Y + d.Root.ScrollY, "screenX", X, "screenY", Y, "button", button, "buttons", held, "detail", count, "shiftKey", Shift, "ctrlKey", Ctrl, "metaKey", false, "altKey", Alt, "movementX", 0, "movementY", 0);
        if (to != null && to.B != null) { var p = Dom.Spot(to, true); e.Set("offsetX", X - p[0] - to.B.BL); e.Set("offsetY", Y - p[1] - to.B.BT); } if (pointer) { e.Set("pointerId", 1); e.Set("pointerType", "mouse"); e.Set("isPrimary", true); e.Set("pressure", held > 0 ? .5 : 0); e.Set("width", 1); e.Set("height", 1); e.Set("getCoalescedEvents", d.E.Evaluate("(function(){return [this]})")); } return e;
    }
    bool Tell(string name, int button, Node to, bool pointer) { return d.Fire(to, Mouse(name, button, to, pointer)); }
    static bool Off(Node n) { for (; n != null; n = n.Up) if (n.Tag != null && n.Has("disabled") && (n.Tag == "button" || n.Tag == "input" || n.Tag == "select" || n.Tag == "textarea")) return true; return false; }
    static List<Node> Line(Node n) { var l = new List<Node>(); for (; n != null && n.Tag != null && n != n.D.Doc; n = n.Up) l.Add(n); return l; }
    static Node Both(Node a, Node b) { for (Node n = a; n != null; n = n.Up) if (n.Holds(b)) return n; return null; }
    /* what is under it now. The page may have moved, not the mouse. */
    public void Look(bool moved)
    {
        Node now = X < 0 ? null : s.Hit(X, Y), was = d.Hot; if (was != null && !was.On) was = d.Hot = null; Node to = d.Held ?? now; if (now != was)
        {
            d.Hot = now; d.Dirty = true; if (d.Held == null) { var a = Line(was); var b = Line(now); if (was != null) { Tell("pointerout", 0, was, true); Tell("mouseout", 0, was, false); foreach (Node n in a) if (!b.Contains(n)) { Tell("pointerleave", 0, n, true); Tell("mouseleave", 0, n, false); } } if (now != null) { Tell("pointerover", 0, now, true); Tell("mouseover", 0, now, false); for (int i = b.Count - 1; i >= 0; i--) if (!a.Contains(b[i])) { Tell("pointerenter", 0, b[i], true); Tell("mouseenter", 0, b[i], false); } } }
        }
        if (moved && to != null) { Tell("pointermove", -1, to, true); Tell("mousemove", 0, to, false); }
    }
    public void Move(double x, double y)
    {
        X = x; Y = y; if (Slide != null) { Slid(); return; } if (drag != null && !dragging && Math.Abs(x - dx) + Math.Abs(y - dy) > 5) { load = (ObjectInstance)d.E.Evaluate("(function(){var m={};return {setData:function(t,v){m[t]=String(v)},getData:function(t){return m[t]||''},clearData:function(){m={}},setDragImage:function(){},get types(){return Object.keys(m)},files:[],items:[],effectAllowed:'all',dropEffect:'none'}})()"); if (Drag("dragstart", drag)) { dragging = true; Tell("pointercancel", 0, drag, true); d.Down = null; if (Lifted != null && drag.B != null) { var g = Dom.Spot(drag, true); Lifted(new[] { g[0], g[1], drag.B.W, drag.B.H, dx, dy }); } } else drag = null; }
        if (dragging) { Node n = s.Hit(X, Y); if (n != over) { if (n != null) Drag("dragenter", n); if (over != null && over.On) Drag("dragleave", over); over = n; } if (n != null) can = !Drag("dragover", n); return; } Look(true);
    }
    public Action<double[]> Lifted; /* something is being carried: where it was picked up from, null when it is put down */
    bool can; bool Drag(string name, Node to) { var e = Mouse(name, 0, to, false); e.Set("dataTransfer", load); return d.Fire(to, e); }
    public void Out() { X = Y = -1; if (held == 0) Look(false); }
    public void Down(int button)
    {
        held |= button == 0 ? 1 : button == 2 ? 2 : 4; Look(false); Node n = d.Hot; if (n == null) return; d.Keys = false; if (button == 0) { count = lastUp == n && (DateTime.UtcNow - at).TotalMilliseconds < 500 && Math.Abs(X - dx) + Math.Abs(Y - dy) < 6 ? count + 1 : 1; at = DateTime.UtcNow; dx = X; dy = Y; } down = n; if (button == 0) { d.Down = n; d.Dirty = true; }
        Tell("pointerdown", button, n, true); if (Off(n)) return; bool go = Tell("mousedown", button, n, false); if (button == 0 && n.On && n.Tag == "input" && n.Get("type") == "range") { Slide = n; Slid(); } if (!go) return;
        Node f = n; while (f != null && f != d.Doc && !d.CanFocus(f)) f = f.Up; if (f == d.Doc) f = null; if (f != null && f.Tag == null) f = null; for (Node l = n; l != null && f == null; l = l.Up) if (l.Tag == "label") return; d.SetFocus(f); if (button == 0) for (Node g = n; g != null && g != d.Doc; g = g.Up) if (g.Get("draggable") == "true") { drag = g; break; } if (button == 0 && n.Tag == "select") List(n);
    }
    public void Up(int button)
    {
        held &= ~(button == 0 ? 1 : button == 2 ? 2 : 4); if (Slide != null) { Node z = Slide; Slide = null; d.Fire(z, d.Event("change")); }
        if (dragging) { dragging = false; if (Lifted != null) Lifted(null); Node g = drag; drag = null; if (over != null && over.On && can) Drag("drop", over); if (g.On) Drag("dragend", g); over = null; d.Down = null; d.Dirty = true; s.Settle(); Look(false); return; } drag = null;
        Node n = X < 0 ? null : s.Hit(X, Y), to = d.Held ?? n ?? d.Root; Tell("pointerup", button, to, true); Tell("mouseup", button, to, false); if (d.Held != null) { Node h = d.Held; d.Held = null; if (h.On) Tell("lostpointercapture", button, h, true); } Node was = down; down = null; if (button == 0) { d.Down = null; d.Dirty = true; }
        if (n == null || was == null) return; Node both = n == was ? n : Both(n, was); if (button == 0) { if (both != null && both != d.Doc && both.On && !Off(both)) { lastUp = n; d.Click(both, Mouse("click", 0, both, true)); if (count % 2 == 0 && both.On) Tell("dblclick", 0, both, false); } } else if (button == 1 && both != null) Tell("auxclick", 1, both, true); s.Settle(); Look(false);
    }
    /* right click: true when the page made its own menu */
    public bool Menu() { Node n = d.Hot; return n != null && !Tell("contextmenu", 2, n, false); }
    /* gone from the window with the button down */
    public void Cancel() { if (held == 0 && d.Held == null) return; held = 0; Slide = null; if (dragging && Lifted != null) Lifted(null); if (dragging && drag != null && drag.On) Drag("dragend", drag); dragging = false; drag = null; Node to = d.Held ?? down; d.Held = null; down = d.Down = null; d.Dirty = true; if (to != null && to.On) Tell("pointercancel", 0, to, true); }
    /* the wheel: true when the page used it itself */
    public bool Wheel(double x, double y) { Look(false); Node n = d.Hot; if (n == null) return false; var e = Mouse("wheel", 0, n, false); e.Set("deltaX", x); e.Set("deltaY", y); e.Set("deltaMode", 0); return !d.Fire(n, e); }
    void Slid()
    {
        Node n = Slide; if (n.B == null) return; double lo = Of(n, "min", 0), hi = Of(n, "max", 100), st = n.Get("step") == "any" ? 0 : Of(n, "step", 1), w = n.B.W - n.B.SideW - 16, k = w <= 0 ? 0 : Math.Max(0, Math.Min(1, (X - Dom.Spot(n, true)[0] - n.B.BL - n.B.PL - 8) / w)), v = lo + k * (hi - lo); if (st > 0) v = lo + Math.Round((v - lo) / st) * st; v = Math.Max(lo, Math.Min(hi, v)); string t = Math.Round(v, 8).ToString(System.Globalization.CultureInfo.InvariantCulture); if (t == Dom.Value(n)) return; n.Val = t; n.Dirty = true; d.Dirty = true; d.Fire(n, d.Event("input"));
    }
    public static double Of(Node n, string k, double or) { double v; return Css.IsNum(n.Get(k) ?? "", out v) ? v : or; }
    /* a key. False when the page kept it for itself. */
    public bool Key(string name, string key, string code, int which, bool again)
    {
        Node to = d.Focus != null && d.Focus.On ? d.Focus : d.Body; if (name == "keydown") d.Keys = true; var e = d.Event(name, "key", key, "code", code, "keyCode", which, "which", which, "repeat", again, "shiftKey", Shift, "ctrlKey", Ctrl, "altKey", Alt, "metaKey", false, "isComposing", false, "location", 0); bool go = d.Fire(to, e);
        if (name == "keydown" && key.Length == 1 && !Ctrl && go) d.Fire(to, d.Event("keypress", "key", key, "code", code, "keyCode", (int)key[0], "which", (int)key[0])); if (!go || name != "keydown" && !(name == "keyup" && key == " ")) return go;
        if (key == "Tab" && !Ctrl) { Next(Shift ? -1 : 1); return false; } string t = to.Tag, ty = to.Get("type"); bool box = t == "input" && (ty == "checkbox" || ty == "radio"), press = t == "button" || t == "summary" || t == "a" || box;
        if (press && !Ctrl && (key == "Enter" && name == "keydown" && !box || key == " " && name == "keyup")) { count = 0; d.Click(to, null); return false; } if (press && key == " ") return false; if (t == "select" && name == "keydown" && (key == " " || key == "Enter" || key == "ArrowDown" || key == "ArrowUp")) { List(to); return false; }
        if (t == "input" && ty == "range" && key.StartsWith("Arrow")) { double st = Of(to, "step", 1) * (key == "ArrowLeft" || key == "ArrowDown" ? -1 : 1), v = Math.Max(Of(to, "min", 0), Math.Min(Of(to, "max", 100), Dom.Num(Dom.Value(to)) + st)); to.Val = Math.Round(v, 8).ToString(System.Globalization.CultureInfo.InvariantCulture); to.Dirty = d.Dirty = true; d.Fire(to, d.Event("input")); d.Fire(to, d.Event("change")); return false; }
        if (key == "Enter" && t == "input") { if (to.Set0 != null && to.Set0 != Dom.Value(to)) { to.Set0 = Dom.Value(to); d.Fire(to, d.Event("change")); } for (Node f = to.Up; f != null; f = f.Up) if (f.Tag == "form") { d.Fire(f, d.Event("submit")); break; } } return true;
    }
    void Next(int way)
    {
        s.Settle(); var l = d.Doc.All().Where(n => d.CanFocus(n) && n.B != null && n.S != null && !n.S.Hidden && n.Get("tabindex") != "-1" && !Off(n) && Seen(n)).ToList(); if (l.Count == 0) return; int i = d.Focus == null ? (way > 0 ? -1 : l.Count) : l.IndexOf(d.Focus); Node to = l[((i + way) % l.Count + l.Count) % l.Count]; d.SetFocus(to); if (to.Tag == "input" || to.Tag == "textarea") { to.SelA = 0; to.SelB = (Dom.Value(to) ?? "").Length; d.SelN++; } d.IntoView(to, "nearest");
    }
    static bool Seen(Node n) { for (; n != null && n.Tag != null && n.Tag != "#"; n = n.Up) { if (n.S != null && n.S.Display == "none") return false; } return true; }
    /* words typed into the box that has the caret */
    public void Typed(Node n, string text, int a, int b, string data, string how)
    {
        if (!n.On) return; string was = Dom.Value(n); n.SelA = a; n.SelB = b; if (text == was) return; if (n.Tag != "input" && n.Tag != "textarea") { n.Kids.Clear(); d.Lines(n, text); d.Dirty = true; } else { n.Val = text; n.Dirty = true; d.Dirty = true; } d.Fire(n, d.Event("input", "data", data == null ? (object)JsValue.Null : data, "inputType", how, "isComposing", false));
    }
    /* letters that came before the window had the box: put in at the page's own caret, null takes the last one out */
    public void Put(string t)
    {
        Node n = d.Focus; if (n == null || !n.On || n.Has("readonly") || n.Has("disabled")) return; string ty = n.Get("type") ?? "text"; if (n.Tag == "input" ? "checkbox radio range color file button submit date time datetime-local month week reset image hidden".Split(' ').Contains(ty) : n.Tag != "textarea" && !n.Has("contenteditable")) return;
        string was = Dom.Value(n) ?? ""; int a = Math.Max(0, Math.Min(Math.Min(n.SelA, n.SelB), was.Length)), b = Math.Max(a, Math.Min(Math.Max(n.SelA, n.SelB), was.Length)); if (t == null) { if (a == b) { if (a == 0) return; a--; } } else { int room; if (int.TryParse(n.Get("maxlength"), out room) && room >= 0 && was.Length - (b - a) + t.Length > room) return; }
        Typed(n, was.Substring(0, a) + t + was.Substring(b), a + (t == null ? 0 : t.Length), a + (t == null ? 0 : t.Length), t, t == null ? "deleteContentBackward" : "insertText"); d.SelN++;
    }
    public void Chosen(Node n, int i) { var o = n.All().Where(x => x.Tag == "option").ToList(); if (i < 0 || i >= o.Count) return; string v = o[i].Get("value") ?? o[i].Words.Trim(); if (v == Dom.Value(n)) return; n.Val = v; n.Dirty = true; d.Dirty = true; d.Fire(n, d.Event("input")); d.Fire(n, d.Event("change")); }
    /* moved by the wheel or a finger, on the window's side already */
    public void Scrolled(Node n, double x, double y) { if (!n.On || n.ScrollX == x && n.ScrollY == y) return; n.ScrollX = x; n.ScrollY = y; d.Fire(n == d.Root ? d.Doc : n, d.Event("scroll")); }
}
}
