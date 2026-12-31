/* ══════════════ STATUS' REPORT, native ══════════════
   The Report tab of STATUS inside the Main Menu's window: the letter over a
   stretch, a good day, the TDEE, the weight and where it is heading, the last
   28 days, and how one day ran. What it says and writes is shared/status.js,
   REPORT, which the page asks too. The charts are laid out by shared/chart.js
   on Board.cs' paper, for the room each has; Plot (Cards.cs) draws the marks.
   SHARE PICTURE opens the page's own panel (SharePic) and comes back here.

   The rest of `Board` and `Brain`, as Status.cs is.                         */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;

partial class Brain
{
    const string REPORTS = @"
/* a line of the good day, as Today writes it */
function _rline(x,d){var l=_sline(x,d,{old:function(){return false}});return {text:l.text,at:l.at,mark:l.mark,done:l.done}}
function _report(d,tab,n,w){
  var T=Day.today();if(!d||d>T)d=T;var o={trends:1,day:d,today:T,tab:tab,w:w};
  if(tab=='day'){
    var p=StatusBook.dayShape(d);o.label=p.label;o.some=p.steps.length>0;if(!o.some)return JSON.stringify(o);
    o.plot=_plot('rday',w,170,function(k){return StatusBook.dayDraw(k,p)},function(q){return [p.said(q)]});o.note=p.note;
    if(p.wears){o.wears=_plot('rwears',w,96,function(k){return StatusBook.wearsDraw(k,p.wears)},function(q){return [p.wears.said(q)]});o.wearsNote=p.wears.note}
    if(p.plan)o.plan={name:p.plan.name,rows:p.plan.rows.map(function(x){return {at:x[0],name:x[1]}})};
    return JSON.stringify(o)}
  var sp=function(l){return l.map(function(x){return {n:x[0],say:x[1]}})},kg=function(l){return l.map(function(x){return {c:x[0],say:x[1]}})};
  var e=StatusBook.TD.estimate(),g=StatusBook.goodReport(n),W=StatusBook.weightReport(e),P=StatusBook.weightPlan(e);
  o.rank=StatusBook.rankReport();o.rank.spans=sp(o.rank.spans);
  if(g){g.lines=g.lines.map(function(x){return _rline(x,g.d)});o.good=g}
  o.tdee=StatusBook.tdeeReport(e);W.spans=sp(W.spans);W.keys=kg(W.keys);o.weight=W;
  if(P){var at=P.line.length-1,s=P.said(P.line[at]);W.now=s;W.unit=P.unit;W.plot=_plot('rweight',w,190,function(k){return StatusBook.weightDraw(k,P)},function(q,i){var t=P.said(P.line[i]);return [t.v+' \u00b7 '+Day.short(q[0]),t.v,t.sub,t.when]})}
  o.steps=StatusBook.stepsReport(e);o.month=StatusBook.monthReport();
  return JSON.stringify(o)}
/* a range picked. A way of looking, so it is not something to undo */
function _ract(j){var a=JSON.parse(j);if(a[0]=='rank')StatusBook.S.set('rankDays',a[1]);if(a[0]=='back'){StatusBook.S.set('lookback',a[1]);StatusBook.TD._dirty=true}return ''}
";
    /* The estimate reads every weigh-in, meal and training day there is, and
       the count of days logged reads every kind of row. Of TRAIN's sets only
       one a day is needed that far back: that he trained. */
    bool reported;
    void Reports(string day)
    {
        Stat(day); if (reported) return;
        reported = wide = true; rules.Run(REPORTS); var q = new List<string[]>();
        foreach (string x in new[] { "ev", "meal", "day", "dose", "note", "spend", "session", "tick" }) Ask(null, q, x, "");
        q.Add(new[] { "id in (select min(id) from rows where type = 'set' and deleted = 0 group by date)" });
        Ask(null, q, "set", "date >= ?", Ago(100));
        rules.Feed(rows, q);
    }
    public string ReportView(string day, string tab, int good, double wide) { Reports(day); return rules.Call("_report", day, tab, good, wide).ToString(); }
    public void ReportDo(string json) { Reports(""); rules.Do("_ract", json); }
}

partial class Board
{
    string rTab = "stretch"; int rGood, rAsked;

    /* how many columns fit, and the room a card's inside has in one */
    int RCols() { double w = ActualWidth - 68; return rTab == "day" ? 1 : w >= 1500 ? 3 : w >= 900 ? 2 : 1; }
    double RWide() { double w = ActualWidth - 68; int n = RCols(); return rTab == "day" ? Math.Min(1180, w) : n == 1 ? Math.Min(720, w) : (Math.Min(n == 3 ? 1892 : 1260, w) - 16 * (n - 1)) / n; }
    int RRoom() { return (int)Math.Max(120, Math.Round(RWide() - 34)); }

    void ReportDraw()
    {
        if (Math.Abs(sNow.N("w") - RRoom()) > 2 && rAsked != RRoom()) StatAgain();          /* laid out for another width: asked again, drawn as it is until then */
        sBody.Children.Clear(); sBody.ColumnDefinitions.Clear(); sBody.RowDefinitions.Clear();
        int n = RCols(); double w = RWide(); sBody.Width = w * n + 16 * (n - 1);
        sBody.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); sBody.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        var seg = Seg(new[] { new[] { "day", "Day" }, new[] { "stretch", "Stretch" } }, rTab, t => { if (t == rTab) return; rTab = t; sScroll.ScrollToTop(); StatAgain(); });
        seg.Width = Math.Min(w, 360); seg.HorizontalAlignment = HorizontalAlignment.Center; seg.Margin = new Thickness(0, 0, 0, 16); Grid.SetColumnSpan(seg, Math.Max(1, 2 * n - 1)); sBody.Children.Add(seg);
        var cols = new List<StackPanel>();
        for (int i = 0; i < n; i++)
        {
            if (i > 0) sBody.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(16) });
            sBody.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(w) });
            var c = new StackPanel { VerticalAlignment = VerticalAlignment.Top }; SetColumn(c, 2 * i); SetRow(c, 1); sBody.Children.Add(c); cols.Add(c);
        }
        Action<int, FrameworkElement> put = (i, e) => { if (e == null) return; var to = cols[Math.Min(i, n - 1)]; if (to.Children.Count > 0) e.Margin = new Thickness(0, 16, 0, 0); to.Children.Add(e); };
        if (rTab == "day") { put(0, ShapeCard()); put(0, PlanCard()); return; }
        put(0, RankCard()); put(n == 3 ? 1 : 0, GoodCard()); put(1, TdeeCard()); put(1, WeightCard()); put(2, StepsCard()); put(2, MonthCard());
    }

    /* ── the pieces ── */
    static StackPanel RHead(string name, string sub)
    {
        var all = new StackPanel(); var top = new DockPanel { MinHeight = 24, Margin = new Thickness(0, 0, 0, 12) };
        if (sub != "") { var s = Paint.Say(sub, 12, Look.Brush("--text-2"), Paint.Mono); s.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(s, Dock.Right); top.Children.Add(s); }
        top.Children.Add(Paint.Trim(Paint.Say(name, 14, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold))); all.Children.Add(top); return all;
    }
    /* a sentence whose every second piece is the loud one */
    static TextBlock Loud(List<string> l, string ink = "--text-2")
    {
        var t = Paint.Wrap(Paint.Say("", 14, Look.Brush(ink)), 20); t.Margin = new Thickness(0, 8, 0, 0);
        for (int i = 0; i < l.Count; i++) t.Inlines.Add(i % 2 == 1 ? new Run(l[i]) { FontWeight = FontWeights.SemiBold, Foreground = Look.Brush("--text-1") } : new Run(l[i]));
        return t;
    }
    static void Louds(StackPanel to, Bag from, string k) { foreach (object o in (from.Raw(k) as object[]) ?? new object[0]) to.Children.Add(Loud(((object[])o).Select(x => Convert.ToString(x, CultureInfo.InvariantCulture)).ToList())); }
    static TextBlock Fig(string v, string unit, double px = 38)
    {
        var t = Paint.Say("", px, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold); t.Inlines.Add(new Run(v));
        if (unit != "") t.Inlines.Add(new Run((unit == "%" ? "" : " ") + unit) { FontSize = 14, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--text-muted") }); return t;
    }
    UniformGrid Spans(Bag from, string now, string act)
    {
        var b = Seg(from.L("spans").Select(x => new[] { x.S("n"), x.S("say") }), now, v => { int n = int.Parse(v); brain.Do(() => { brain.ReportDo(Bag.Write(new object[] { act, n })); Dispatcher.BeginInvoke(new Action(() => { stale = true; if (sOn) StatAgain(); })); }); });
        b.Margin = new Thickness(0, 0, 0, 16); return b;
    }
    static FrameworkElement Letter(string k, string pct, string say)
    {
        var p = new StackPanel { Orientation = Orientation.Horizontal };
        p.Children.Add(new Border { Width = 80, Height = 80, BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(6), BorderBrush = k == "" ? Look.Brush("--text-muted") : Rank(k), Child = Centred(Paint.Say(k == "" ? "\u2013" : k, 38, Look.Brush("--text-1"), Look.Display, FontWeights.Bold)) });
        var s = new StackPanel { Margin = new Thickness(16, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center }; s.Children.Add(Fig(pct == "" ? "\u2013" : pct, pct == "" ? "" : "%")); if (say != "") s.Children.Add(Paint.Say(say, 14, Look.Brush("--text-2"))); p.Children.Add(s); return p;
    }
    /* the page's SHARE PICTURE panel, over the page; closed, the window is back on `tab` (Site.cs, settings) */
    Button SharePic(string what, string tab, Action first = null) { var b = Boxed("SHARE PICTURE", "Share picture", () => { if (first != null) first(); Rest("status", "share:" + what + ":" + tab); }); b.ToolTip = null; b.HorizontalAlignment = HorizontalAlignment.Left; b.Margin = new Thickness(0, 12, 0, 0); return b; }
    /* a day's letter, pressed for its working */
    Button DayKey(Bag c, bool big)
    {
        string k = c.S("k"), d = c.S("d"), tip = c.S("tip"); bool yes = k == "\u2713"; var g = new Grid { Height = 40 };
        var tick = Look.Icon("done", 16, Look.Brush("--text-1")); tick.HorizontalAlignment = HorizontalAlignment.Center; tick.VerticalAlignment = VerticalAlignment.Center;
        g.Children.Add(yes ? (UIElement)tick : Centred(Paint.Say(k == "" ? "\u00b7" : k, big ? 16 : 14, Look.Brush(k == "" ? "--text-muted" : "--text-1"), Paint.Mono, FontWeights.SemiBold)));
        if (k != "") g.Children.Add(new Rectangle { Height = 3, VerticalAlignment = VerticalAlignment.Bottom, Fill = yes ? Look.Brush("--success") : Rank(k) });
        var b = Press(g, tip, () => WorkBox(d, tip.Split('\u2014')[0].Trim())); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Background = Look.Brush("--surface-2"); b.Margin = new Thickness(2); b.Padding = new Thickness(0);
        if (c.B("now")) { b.BorderBrush = Look.Brush("--accent"); b.BorderThickness = new Thickness(1); } return b;
    }
    static TextBlock Part(string s) { var t = Paint.Say(s, 14, Look.Brush("--text-1"), null, FontWeights.SemiBold); t.HorizontalAlignment = HorizontalAlignment.Left; t.Margin = new Thickness(0, 16, 0, 8); return t; }

    /* ── the stretch ── */
    FrameworkElement RankCard()
    {
        Bag a = sNow.O("rank"); var all = RHead("Rank", a.S("sub")); all.Children.Add(Spans(a, a.S("days"), "rank")); all.Children.Add(Letter(a.S("k"), a.S("pct"), a.S("say")));
        if (a.Has("grid"))
        {
            all.Children.Add(Part("Each pillar, each day")); Bag w = a.O("grid"); var days = w.L("days"); var g = new Grid { Margin = new Thickness(-2, 0, -2, 0) };
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.5, GridUnitType.Star) }); for (int i = 0; i <= days.Count; i++) g.ColumnDefinitions.Add(new ColumnDefinition());
            Action<UIElement, int, int> at = (e, r, c) => { while (g.RowDefinitions.Count <= r) g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); SetRow(e, r); SetColumn(e, c); g.Children.Add(e); };
            for (int i = 0; i <= days.Count; i++)
            {
                var h = new StackPanel { Margin = new Thickness(0, 0, 0, 4), VerticalAlignment = VerticalAlignment.Bottom }; var one = Paint.Say(i < days.Count ? days[i].S("wd") : "Week", 12, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold); one.HorizontalAlignment = HorizontalAlignment.Center; h.Children.Add(one);
                if (i < days.Count) { var two = Paint.Say(days[i].S("n"), 12, Look.Brush("--text-muted"), Paint.Mono); two.HorizontalAlignment = HorizontalAlignment.Center; h.Children.Add(two); } at(h, 0, i + 1);
            }
            int n = 1;
            foreach (Bag r in w.L("rows"))
            {
                bool top = r.B("top"); var l = Paint.Trim(Paint.Say(r.S("label"), 14, Look.Brush(top ? "--text-1" : "--text-2"), null, top ? FontWeights.SemiBold : FontWeights.Normal)); l.Margin = new Thickness(2, 0, 8, 0); l.ToolTip = r.S("label"); at(l, n, 0);
                var cells = r.L("cells"); for (int i = 0; i < cells.Count; i++) at(DayKey(cells[i], top), n, i + 1);
                string k = r.S("week"); at(new Border { Height = 40, Margin = new Thickness(2), CornerRadius = new CornerRadius(4), BorderThickness = new Thickness(1), BorderBrush = k == "" ? Look.Brush("--border") : Rank(k), Child = Centred(Paint.Say(k == "" ? "\u2013" : k, 14, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold)) }, n++, days.Count + 1);
            }
            all.Children.Add(g);
        }
        else if (a.Has("run")) { all.Children.Add(Part("Each day")); var g = new UniformGrid { Columns = Math.Max(7, (int)(RRoom() / (a.N("days") > 30 ? 44 : 56))), Margin = new Thickness(-2, 0, -2, 0) }; foreach (Bag c in a.L("run")) g.Children.Add(DayKey(c, false)); all.Children.Add(g); }
        all.Children.Add(new Border { Height = 4 }); Louds(all, a, "notes"); var t = Part("Today"); t.Margin = new Thickness(0, 16, 0, 0); all.Children.Add(t); all.Children.Add(Loud(a.W("today"))); all.Children.Add(SharePic(sNow.S("today"), "trends")); return SCard(all);
    }
    FrameworkElement GoodCard()
    {
        if (!sNow.Has("good")) return null;
        Bag g = sNow.O("good"); string d = g.S("d"), sub = g.S("sub"); var all = RHead("A good day", sub); all.Children.Add(Letter(g.S("k"), g.S("pct"), "")); all.Children.Add(new Border { Height = 8 });
        foreach (Bag x in g.L("lines"))
        {
            var t = Paint.Wrap(Paint.Say("", 14, Look.Brush("--text-1")), 20); t.Margin = new Thickness(0, 4, 0, 4); if (x.S("mark") != "") t.Inlines.Add(new Run(x.S("mark") + " ") { Foreground = Look.Brush("--text-muted") });
            t.Inlines.Add(new Run(x.S("text")) { Foreground = Look.Brush(x.B("done") ? "--text-2" : "--text-1") }); if (x.S("at") != "") t.Inlines.Add(new Run("  " + x.S("at")) { FontSize = 12, FontFamily = Paint.Mono, Foreground = Look.Brush("--text-muted") }); all.Children.Add(t);
        }
        if (g.L("lines").Count == 0) all.Children.Add(Quiet("Nothing written that day.")); if (g.N("more") > 0) all.Children.Add(Quiet("and " + g.S("more") + " more"));
        var bar = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 12, 0, 0) }; bar.Children.Add(Boxed("OPEN THE DAY", "Open the day", () => WorkBox(d, sub.Substring(0, Math.Max(0, sub.LastIndexOf(',')))))); if (g.B("others")) { var b = Boxed("ANOTHER", "Another good day", () => { rGood++; StatAgain(); }); b.Margin = new Thickness(8, 0, 0, 0); bar.Children.Add(b); }
        foreach (Button b in bar.Children) b.ToolTip = null; all.Children.Add(bar); return SCard(all);
    }
    FrameworkElement TdeeCard()
    {
        Bag t = sNow.O("tdee"); var all = RHead("TDEE", t.S("sub")); if (t.S("empty") != "") { all.Children.Add(Quiet(t.S("empty"))); return SCard(all); }
        if (t.S("hero") != "") { var f = Fig(t.S("hero"), "kcal/day"); f.HorizontalAlignment = HorizontalAlignment.Left; all.Children.Add(f); }
        else
        {
            var g = new UniformGrid { Rows = 1 };
            foreach (string k in new[] { "now", "measured" }) { var p = new StackPanel(); var v = Paint.Say(t.S(k), 24, Look.Brush(k == "now" ? "--text-1" : "--text-muted"), Paint.Mono, FontWeights.SemiBold); v.HorizontalAlignment = HorizontalAlignment.Left; p.Children.Add(v); var s = Paint.Say(t.S(k + "Said"), 12, Look.Brush("--text-2")); s.HorizontalAlignment = HorizontalAlignment.Left; p.Children.Add(s); g.Children.Add(p); }
            all.Children.Add(g);
        }
        Louds(all, t, "notes");
        if (t.Has("conf"))
        {
            double p = Math.Max(0, Math.Min(100, t.N("conf"))); all.Children.Add(Loud(new List<string> { "Confidence " + t.S("conf") + "%" })); var b = new Grid { Height = 4, Margin = new Thickness(0, 8, 0, 4), Background = Look.Brush("--surface-3") };
            b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(p, GridUnitType.Star) }); b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(100 - p, GridUnitType.Star) }); b.Children.Add(new Rectangle { Fill = Look.Brush("--accent") }); all.Children.Add(b);
        }
        Louds(all, t, "after"); return SCard(all);
    }
    FrameworkElement WeightCard()
    {
        Bag w = sNow.O("weight"); var all = RHead("Weight", w.S("sub")); all.Children.Add(Spans(w, w.S("back"), "back"));
        if (!w.Has("plot")) all.Children.Add(Quiet("Two weigh-ins and this draws itself."));
        else
        {
            /* the answer on top; it follows the pointer along the line */
            Bag s = w.O("now"); string unit = w.S("unit"); var v = new ContentControl { Focusable = false, HorizontalAlignment = HorizontalAlignment.Left }; TextBlock sub = Paint.Say("", 14, Look.Brush("--text-1")), when = Paint.Say("", 12, Look.Brush("--text-muted")); sub.HorizontalAlignment = when.HorizontalAlignment = HorizontalAlignment.Left; sub.Height = 20; when.Height = 18; when.Margin = new Thickness(0, 0, 0, 8);
            Action<string, string, string> put = (a, b, c) => { v.Content = Fig(a, unit); sub.Text = b; when.Text = c; }; Action rest = () => put(s.S("v"), s.S("sub"), s.S("when")); rest();
            all.Children.Add(v); all.Children.Add(sub); all.Children.Add(when); all.Children.Add(Plot(w.O("plot"), RRoom(), 190, "Weight", a => { if (a == null) rest(); else put((string)a[1], (string)a[2], (string)a[3]); }));
        }
        var keys = w.L("keys");
        if (keys.Count > 0)
        {
            var l = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) };
            foreach (Bag k in keys)
            {
                string c = k.S("c"); var p = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 16, 4) }; Shape m;
                if (c == "cone") m = new Rectangle { Width = 16, Height = 8, Fill = Look.Brush("--data-4"), Opacity = .3 }; else { m = new Line { X2 = 16, Y1 = 1, Y2 = 1, Width = 16, Height = 2 }; Ink(m, c == "avg" ? "mb-line" : c); }
                m.VerticalAlignment = VerticalAlignment.Center; m.Margin = new Thickness(0, 0, 8, 0); p.Children.Add(m); p.Children.Add(Paint.Say(k.S("say"), 12, Look.Brush("--text-2"))); l.Children.Add(p);
            }
            all.Children.Add(l);
        }
        Louds(all, w, "derived"); Louds(all, w, "notes"); if (w.Has("plot")) all.Children.Add(SharePic("weight", "trends")); return SCard(all);
    }
    FrameworkElement StepsCard()
    {
        if (!sNow.Has("steps")) return null;
        Bag s = sNow.O("steps"); var all = RHead("What steps do to you", ""); if (s.S("empty") != "") all.Children.Add(Quiet(s.S("empty"))); else { var f = Fig(s.S("hero"), s.S("unit")); f.HorizontalAlignment = HorizontalAlignment.Left; all.Children.Add(f); all.Children.Add(Loud(new List<string> { s.S("note") })); } return SCard(all);
    }
    FrameworkElement MonthCard()
    {
        Bag m = sNow.O("month"); var all = RHead("Last 28 days", m.S("sub")); var rows = m.L("rows"); if (rows.Count == 0) all.Children.Add(Quiet("Nothing is set to show here")); int pre = (int)m.N("pre");
        foreach (Bag f in rows)
        {
            var top = new DockPanel { Margin = new Thickness(0, all.Children.Count > 1 ? 12 : 0, 0, 4) }; var n = Paint.Say(f.S("said"), 12, Look.Brush("--text-muted"), Paint.Mono); DockPanel.SetDock(n, Dock.Right); top.Children.Add(n); top.Children.Add(Paint.Trim(Paint.Say(f.S("label"), 14, Look.Brush("--text-2"), null, FontWeights.Medium))); all.Children.Add(top);
            string c = f.S("color"); c = c.StartsWith("var(") ? c.Substring(4, c.Length - 5) : "--accent"; if (!Look.HasToken(c)) c = "--accent"; var g = new UniformGrid { Rows = 1, Height = 20, Margin = new Thickness(-1, 0, -1, 0) }; int i = 0;
            foreach (string v in f.W("cells")) { g.Children.Add(new Border { Margin = new Thickness(1, 0, 1, 0), CornerRadius = new CornerRadius(2), Background = Look.Brush(v == "0" ? "--surface-3" : c), Opacity = (v == "1" ? .35 : 1) * (i < pre ? .3 : 1) }); i++; } all.Children.Add(g);
        }
        return SCard(all);
    }

    /* ── one day ── */
    FrameworkElement ShapeCard()
    {
        var all = RHead(sNow.S("label"), "how the day ran"); if (!sNow.B("some")) { all.Children.Add(Quiet("Log something with a time on it and the day gets a shape.")); return SCard(all); }
        all.Children.Add(Plot(sNow.O("plot"), RRoom(), 170, "Calories through the day", null)); if (sNow.Has("wears")) { all.Children.Add(Loud(sNow.W("wearsNote"))); all.Children.Add(Plot(sNow.O("wears"), RRoom(), 96, "Still in body", null)); }
        if (sNow.W("note").Count > 0) all.Children.Add(Loud(sNow.W("note"))); return SCard(all);
    }
    FrameworkElement PlanCard()
    {
        if (!sNow.Has("plan")) return null;
        Bag p = sNow.O("plan"); var all = RHead("Planned", p.S("name"));
        foreach (Bag x in p.L("rows")) { var r = new DockPanel { Height = 28 }; var a = Paint.Say(x.S("at"), 14, Look.Brush("--text-1"), Paint.Mono); a.Width = 96; DockPanel.SetDock(a, Dock.Left); r.Children.Add(a); r.Children.Add(Paint.Trim(Paint.Say(x.S("name"), 14, Look.Brush("--text-2")))); all.Children.Add(r); } return SCard(all);
    }
}
