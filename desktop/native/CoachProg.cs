/* ══════════════ COACH's Programs, native ══════════════
   A client's first sets, and the programs kept to send or sell. What is said
   and saved is shared/coach.js; the rest is in Coach.cs. A box saves when it
   is left, so there is no Save button to forget.                           */

using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;

partial class Brain
{
    const string PROGS = @"
/* a program for a client whose account is known goes by the page, which is signed in */
var _cCloud={give:function(uid,name){var k=String(name).replace(/^prog@/,''),p=Rec.get('cprog',null,k)||{};_cR.go=['coach','send:'+k+'|'+(p.ed||0)];return {then:function(){}}}};
/* only the page knows it went, so only the page writes that it did */
function _cwith(f){var p=Rec.patch;window.Cloud=_cCloud;Rec.patch=function(t,d,k,v){return t=='cprog'&&v&&v.dl&&Object.keys(v).length==1?null:p.apply(Rec,arguments)};try{f()}finally{window.Cloud=undefined;Rec.patch=p}}
function _cprog(){
  var p=CB.people()[CB.sel],o={tab:CB.tab,key:'',to:p?p.name||'Client':''};
  if(CB.tab=='first'){var F=CB.firstSay();if(F)Object.assign(o,{first:F,key:F.key,ed:CB.editorSay(F.key)});return o}
  if(CB.editing&&Rec.get('cprog',null,CB.editing)){var v=Rec.get('cprog',null,CB.editing);o.key=CB.editing;o.name=v.name||'Program';if(CB.isForge(o.key,v))o.forge=CB.forgeSay(o.key);else o.ed=CB.editorSay(o.key);return o}
  o.list=CB.progList();return o}
function _cpact(k,x,y,z,w){
  if(k=='tab'){CB.tab=x;CB.editing=''}else if(k=='open')CB.openProg(x);else if(k=='pname')CB.renameProg(x,y);else if(k=='dname')CB.renameProgDay(x,y,z);
  else if(k=='ex')CB.setEx(x,y[0],y[1],z,w);else if(k=='addex')CB.addEx(x,y);else if(k=='addday')CB.addProgDay(x);
  else if(k=='dropday'||k=='dropex'){var was=CB.daysOf(x);if(k=='dropday')CB.dropProgDay(x,y);else CB.dropEx(x,y,z);if(!_undo)CB.ui.undo(k=='dropday'?'Day removed':'Exercise removed',function(){CB.saveProg(x,was,null)})}
  else if(k=='send')_cwith(function(){CB.sendProg(x,y,z||undefined)})
  else if(k=='use')CB.useFor(x);else if(k=='forge')CB.ui.forge(x)}
";
}

partial class Board
{
    FrameworkElement CoIcon(string role, string s) { var p = new StackPanel { Orientation = Orientation.Horizontal }; p.Children.Add(Look.Icon(role, 16, Look.Brush("--text-1"))); var t = BSay(s, 14, "--text-1"); t.Margin = new Thickness(8, 0, 0, 0); p.Children.Add(t); return p; }
    void CoProg()
    {
        cProg.Children.Clear(); cProg.Width = Math.Min(960, CoWide); Bag p = cNow.O("prog"); string tab = p.S("tab"), key = p.S("key"), to = p.S("to");
        if (to != "") { var bk = BBox(CoIcon("back", "Back To " + to), "Back To " + to, () => CoAct("view", "client")); bk.Height = 44; bk.ToolTip = null; bk.HorizontalAlignment = HorizontalAlignment.Left; bk.Margin = new Thickness(0, 0, 0, 16); cProg.Children.Add(bk); }
        var s = new StackPanel(); s.Children.Add(Seg(new[] { new[] { "first", "FIRST SETS" }, new[] { "lib", "PROGRAMS" } }, tab, v => CoAct("tab", v)));
        if (tab == "first")
        {
            if (!p.Has("first")) s.Children.Add(CoSay("Pick a client to program their first sets."));
            else { Bag f = p.O("first"); s.Children.Add(BSay(f.S("title"), 14, "--text-1", true)); ((FrameworkElement)s.Children[1]).HorizontalAlignment = HorizontalAlignment.Left; foreach (string x in new[] { f.S("why"), f.S("where") }) { var t = CoSay(x); t.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(t); } string pid = cNow.S("sel"); CoEditor(s, key, p.O("ed"), false, CoPress("Send To " + to, true, () => CoAct("send", key, to, pid))); }
        }
        else if (key != "")
        {
            var all = BBox(CoIcon("back", "All Programs"), "All Programs", () => CoAct("open", "")); all.Height = 44; all.ToolTip = null; all.HorizontalAlignment = HorizontalAlignment.Left; all.Margin = new Thickness(0, 4, 0, 12); s.Children.Add(all); bool fg = p.Has("forge");
            var more = new List<Button> { CoPress("Save As File", !fg, () => CoAct("send", key)) }; if (to != "") more.Add(CoPress("Use For " + to, false, () => CoAct("use", key)));
            if (!fg) CoEditor(s, key, p.O("ed"), true, more.ToArray());
            else
            {
                var h = BSay(p.S("name").ToUpperInvariant(), 14, "--text-1", true); h.HorizontalAlignment = HorizontalAlignment.Left; s.Children.Add(h); var y = CoSay(p.O("forge").S("say")); y.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(y);
                foreach (Bag d in p.O("forge").L("days")) { var t = BSay(d.S("name"), 16, "--text-1", true); t.HorizontalAlignment = HorizontalAlignment.Left; t.Margin = new Thickness(0, 16, 0, 4); s.Children.Add(t); foreach (object o in (System.Collections.IEnumerable)d.Raw("ex")) { var x = ((object[])o).Select(Convert.ToString).ToArray(); var g = CoCols(-2, -3); g.MinHeight = 32; CoCell(g, 0, CoSay(x[0], "--text-1"), false); CoCell(g, 1, CoSay(x[1].Replace(" \u00b7 ", ", ")), true); s.Children.Add(g); s.Children.Add(CoLine(0, 0)); } }
                more.Insert(0, CoPress("Edit In FORGE", true, () => CoAct("forge", "?p=" + Uri.EscapeDataString(key.Substring(2))))); s.Children.Add(CoRow(more));
            }
        }
        else
        {
            var l = p.L("list"); if (l.Count == 0) s.Children.Add(CoSay("A program here is one you can send to anyone, or sell. It opens in their TRAIN as a routine. Build one in FORGE."));
            foreach (Bag x in l) { string k = x.S("key"); var g = new DockPanel(); var c = Paint.Say(x.S("say").Replace(" \u00b7 ", ", "), 12, Look.Brush("--text-2")); DockPanel.SetDock(c, Dock.Right); g.Children.Add(c); g.Children.Add(Paint.Trim(BSay(x.S("name"), 16, "--text-1"))); var b = Press(g, x.S("name"), () => CoAct("open", k)); b.ToolTip = null; b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Height = 48; b.Padding = new Thickness(8, 0, 8, 0); CoRight(b, "prog", k); s.Children.Add(b); s.Children.Add(CoLine(0, 0)); }
            var n = CoPress("Build A Program In FORGE", true, () => CoAct("forge", "?new=1")); n.Margin = new Thickness(0, 16, 0, 0); s.Children.Add(n);
        }
        cProg.Children.Add(CoPlate(s));
    }
    static WrapPanel CoRow(IEnumerable<Button> l) { var w = new WrapPanel { Margin = new Thickness(0, 16, 0, 0) }; foreach (Button b in l) { b.Margin = new Thickness(0, 0, 8, 8); w.Children.Add(b); } return w; }
    /* a box that saves when it is left, and offers the names it is given as they are typed */
    Border CoField(string v, string says, string hint, Action<string> save, List<string> names = null)
    {
        var t = OneLine(v, says); t.FontSize = 14; string was = v; var b = Quieted(t); b.Padding = new Thickness(12, 8, 12, 8); b.MinHeight = 44; if (hint != "") { var g = new Grid(); var h = Paint.Say(hint, 14, Look.Brush("--text-muted")); h.IsHitTestVisible = false; h.Visibility = v == "" ? Visibility.Visible : Visibility.Collapsed; b.Child = null; g.Children.Add(h); g.Children.Add(t); b.Child = g; t.TextChanged += (o, e) => h.Visibility = t.Text == "" ? Visibility.Visible : Visibility.Collapsed; }
        t.GotKeyboardFocus += (o, e) => t.SelectAll(); t.PreviewMouseLeftButtonDown += (o, e) => { if (!t.IsKeyboardFocusWithin) { e.Handled = true; t.Focus(); } };
        Popup pop = null; if (names != null)
        {
            pop = new Popup { PlacementTarget = b, Placement = PlacementMode.Bottom, StaysOpen = true, AllowsTransparency = true, Resources = Resources }; TextElement.SetFontFamily(pop, Look.Body); int at = -1; List<string> hit = new List<string>(); Action draw = null; draw = () =>
            {
                var l = new StackPanel(); for (int i = 0; i < hit.Count; i++) { string x = hit[i]; var r = new Border { Height = 36, Padding = new Thickness(12, 0, 12, 0), Cursor = Cursors.Hand, Background = i == at ? Paint.Tint("--accent", .15) : Brushes.Transparent, Child = Paint.Trim(Paint.Say(x, 14, Look.Brush("--text-1"))) }; r.MouseLeftButtonDown += (o, e) => { e.Handled = true; t.Text = x; t.CaretIndex = x.Length; pop.IsOpen = false; }; l.Children.Add(r); }
                pop.Child = new Border { Child = l, Width = b.ActualWidth, Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }; pop.IsOpen = hit.Count > 0;
            };
            t.TextChanged += (o, e) => { if (!t.IsKeyboardFocusWithin) return; string q = t.Text.Trim(); at = -1; hit = q == "" ? new List<string>() : names.Where(x => x.IndexOf(q, StringComparison.OrdinalIgnoreCase) >= 0 && x != q).OrderBy(x => x.StartsWith(q, StringComparison.OrdinalIgnoreCase) ? 0 : 1).Take(6).ToList(); draw(); };
            t.PreviewKeyDown += (o, e) => { if (!pop.IsOpen) return; if (e.Key == Key.Down || e.Key == Key.Up) { e.Handled = true; at = Math.Max(0, Math.Min(hit.Count - 1, at + (e.Key == Key.Down ? 1 : -1))); draw(); } else if (e.Key == Key.Enter && at >= 0) { e.Handled = true; t.Text = hit[at]; t.CaretIndex = t.Text.Length; pop.IsOpen = false; } else if (e.Key == Key.Escape) { e.Handled = true; pop.IsOpen = false; } };
        }
        t.PreviewKeyDown += (o, e) => { if (e.Handled) return; if (e.Key == Key.Enter) { e.Handled = true; t.MoveFocus(new TraversalRequest(FocusNavigationDirection.Next)); } else if (e.Key == Key.Escape) { e.Handled = true; t.Text = was; Focus(); } };
        t.LostKeyboardFocus += (o, e) => { if (pop != null) pop.IsOpen = false; if (t.Text != was) { was = t.Text; save(was); } Dispatcher.BeginInvoke(System.Windows.Threading.DispatcherPriority.Input, new Action(CoOver)); }; return b;
    }
    void CoEditor(StackPanel s, string key, Bag e, bool named, params Button[] more)
    {
        var names = e.W("names"); if (named) { var n = CoField(e.S("name"), "Program name", "Program name", v => CoAct("pname", key, v)); n.Margin = new Thickness(0, 0, 0, 4); s.Children.Add(n); } double[] cols = { -1, 128, 88, 44 }; int d = 0;
        foreach (Bag day in e.L("days"))
        {
            int di = d++; var bx = new StackPanel { Margin = new Thickness(0, 16, 0, 0), Background = Brushes.Transparent }; var h = new DockPanel(); var rm = Press(Look.Icon("delete", 16, Look.Brush("--text-2")), "Remove day", () => CoAct("dropday", key, di)); rm.Width = rm.Height = 44; DockPanel.SetDock(rm, Dock.Right); h.Children.Add(rm); h.Children.Add(CoField(day.S("name"), "Day name", "Day name", v => CoAct("dname", key, di, v))); CoRight(h, "pday", key, di); bx.Children.Add(h);
            var lab = CoCols(cols); lab.Margin = new Thickness(0, 8, 0, 4); CoCell(lab, 0, CoCap("EXERCISE"), false); CoCell(lab, 1, CoCap("FIRST SET " + e.S("unit")), false); CoCell(lab, 2, CoCap("REPS"), false); bx.Children.Add(lab); int i = 0;
            foreach (Bag x in day.L("ex"))
            {
                int xi = i++; var at = new[] { di, xi }; var g = CoCols(cols); g.Margin = new Thickness(0, 0, 0, 4); g.Background = Brushes.Transparent; Action<int, FrameworkElement> put = (c, f) => { SetColumn(f, c); if (c < 3) f.Margin = new Thickness(0, 0, 8, 0); g.Children.Add(f); };
                put(0, CoField(x.S("name"), "Exercise", x.S("hint"), v => CoAct("ex", key, at, "name", v), names)); put(1, CoField(x.S("kg"), "First set weight", "", v => CoAct("ex", key, at, "kg", v))); put(2, CoField(x.S("r"), "First set reps", "", v => CoAct("ex", key, at, "r", v))); var del = Press(Look.Icon("close", 16, Look.Brush("--text-2")), "Remove exercise", () => CoAct("dropex", key, di, xi)); del.Width = del.Height = 44; put(3, del); CoRight(g, "pex", key, at); bx.Children.Add(g);
            }
            var add = BBox(BSay("+ EXERCISE", 12, "--text-1"), "Add an exercise", () => CoAct("addex", key, di)); add.Height = 44; add.ToolTip = null; bx.Children.Add(add); s.Children.Add(bx);
        }
        var ad = BBox(BSay("+ DAY", 12, "--text-1"), "Add a day", () => CoAct("addday", key)); ad.Height = 44; ad.ToolTip = null; s.Children.Add(CoRow(new[] { ad }.Concat(more)));
    }
}
