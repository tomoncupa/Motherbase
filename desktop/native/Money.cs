/* ══════════════ STATUS' MONEY, native ══════════════
   The Money tab of STATUS inside the Main Menu's window: what a day cost, its
   spends, and the last month. What it says and writes is shared/status.js,
   MONEY, which the page asks too. A receipt's photo is kept with its spend
   here; reading the amount off one is still the page's.

   The rest of `Board` and `Brain`, as Status.cs is.                         */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

partial class Brain
{
    const string MONEYS = @"
function _money(d){
  var T=Day.today();if(!d||d>T)d=T;var m=StatusBook.moneyDay(d);
  return JSON.stringify({money:1,day:d,today:T,total:_peso(m.total),due:StatusBook.outstanding(d).length,food:m.food?_peso(m.food)+' eaten'+(m.paid?' \u00b7 '+_peso(m.paid)+' of it paid today':''):'',
    rows:m.rows.map(function(s){var p=s.shot?Rec.get('shot',d,s.shot):null;return {k:s.key,note:s.note||'',acct:s.acct||'',when:Journal.clockLabel(Journal.hhmm(s.t)),amt:_peso(StatusBook.num(s.amt,0)||0),meal:!!s.viaMeal,img:p&&p.img||''}}),
    recent:[['Last 7 days',m.week],['Last 30 days',m.month],['Daily average',m.avg]].concat(m.accts).map(function(x){return {n:x[0],v:_peso(x[1])}})})}
function _mone(d,k){var s=k?Rec.get('spend',d,k):null,A=_faccts(),p=s&&s.shot?Rec.get('shot',d,s.shot):null;
  return JSON.stringify({ok:!k||!!s?1:0,amt:s?String(s.amt):'',note:s&&s.note||'',at:Journal.clockLabel(Journal.hhmm(s?s.t:Date.now())),acct:s?s.acct||'':StatusBook.S.get('lastAcct',A[0]||'Cash'),accts:A,shot:s&&s.shot||'',img:p&&p.img||''})}
function _mact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],key=a[2],r;_undo=null;
  var s=key?Rec.get('spend',d,key):null,nm=s?s.note||_peso(s.amt):'',say=function(l,o){return JSON.stringify(Object.assign({say:l},o||{}))},bad=function(t){return JSON.stringify({bad:t})};
  if(k!='save'&&!s)return bad('That spend is gone');
  if(k=='save'){
    var o=a[3],t=String(o.at||'').trim()?_ftime(o.at,d):'';if(t==null)return bad('That is not a time');o.at=t;var put=null;
    if(o.img){var id=StatusBook.uid();Rec.set('shot',d,id,{img:o.img,kind:'receipt',ref:null,t:Date.now()});o.shot=id;put=function(){Rec.del('shot',d,id)}}
    r=StatusBook.saveSpend(d,key,o);if(r.error){if(put)put();return bad(r.error)}
    _undo=function(){r.undo();if(put)put()};return JSON.stringify({ok:1})}
  if(k=='del'){_undo=StatusBook.dropSpend(d,key);return say(['Removed ',nm,''])}
  if(k=='again'){_undo=StatusBook.againSpend(d,key);return say(['Added ',nm,' to today'])}
  if(k=='unpaid'){_undo=StatusBook.unpaidMeal(d,key);return say(['',nm,' is no longer paid for today'])}
  return ''}
";
    bool monied; readonly HashSet<string> shots = new HashSet<string>();
    void Moneys(string day)
    {
        Foods(); Stat(day); if (!monied) { monied = true; rules.Run(MONEYS); }
        string d = day == "" ? DateTime.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : day; if (!shots.Add(d)) return;
        var q = new List<string[]>(); Ask(null, q, "shot", "date = ?", d); if (q.Count > 0) rules.Feed(rows, q);
    }
    public string MoneyView(string day) { Moneys(day); return rules.Call("_money", day).ToString(); }
    public string MoneyOne(string day, string key) { Moneys(day); return rules.Call("_mone", day, key).ToString(); }
    public string MoneyDo(string day, string json) { Moneys(day); return Run("_mact", json); }
}

partial class Board
{
    void MAct(Action<Bag> then, params object[] a)
    {
        string d = sDay;
        brain.Do(() =>
        {
            string r = brain.MoneyDo(d, Bag.Write(a));
            Dispatcher.BeginInvoke(new Action(() =>
            {
                stale = true; Bag b = Bag.Read(r == "" ? "{}" : r);
                if (b.Has("say")) Undo(b.W("say"), !b.B("quiet")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
                if (then != null) then(b); if (sOn) StatAgain();
            }));
        });
    }

    /* ── the screen: the day and the month at the left, the spends at the right ── */
    FrameworkElement MoneySum()
    {
        var all = new StackPanel(); all.Children.Add(new Viewbox { Child = Paint.Say(sNow.S("total"), 38, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold), StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left });
        var sub = Paint.Wrap(Paint.Say("spent" + (sNow.S("food") == "" ? "" : " \u00b7 " + sNow.S("food")), 14, Look.Brush("--text-2")), 20); sub.Margin = new Thickness(0, 4, 56, 0); all.Children.Add(sub);
        var two = new StackPanel(); var top = WithAdd(SCard(all), sNow.N("due") > 0); two.Children.Add(top);
        var l = new StackPanel(); l.Children.Add(Paint.Say("Recent", 14, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold));
        foreach (Bag x in sNow.L("recent"))
        {
            var p = new DockPanel { Height = 44 }; var v = Paint.Say(x.S("v"), 14, Look.Brush("--text-2"), Paint.Mono); v.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(v, Dock.Right); p.Children.Add(v);
            var n = Paint.Trim(Paint.Say(x.S("n"), 16, Look.Brush("--text-1"))); n.VerticalAlignment = VerticalAlignment.Center; p.Children.Add(n); l.Children.Add(new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, l.Children.Count == 1 ? 0 : 1, 0, 0) });
        }
        var c = SCard(l); c.Margin = new Thickness(0, 40, 0, 0); two.Children.Add(c); two.VerticalAlignment = VerticalAlignment.Top; return two;
    }
    FrameworkElement MoneyLog()
    {
        var all = new StackPanel(); var rows = sNow.L("rows");
        if (rows.Count == 0) { var e = Paint.Say("Nothing spent", 16, Look.Brush("--text-muted")); e.Margin = new Thickness(12, 8, 0, 16); e.HorizontalAlignment = HorizontalAlignment.Left; all.Children.Add(e); }
        foreach (Bag x in rows) all.Children.Add(SpendRow(x, all.Children.Count > 0));
        var go = Goes("ADD SPEND", () => SpendBox("")); go.ToolTip = null; go.Margin = new Thickness(0, rows.Count > 0 ? 16 : 0, 0, 0); all.Children.Add(go); return SCard(all);
    }
    FrameworkElement SpendRow(Bag x, bool line)
    {
        string k = x.S("k"), nm = x.S("note") == "" ? "No details" : x.S("note"); var p = new DockPanel();
        Action menu = () =>
        {
            var l = new List<object> { Item("Edit", () => SpendBox(k)) }; if (x.B("meal")) l.Add(Item("Not paid for today", () => MAct(null, "unpaid", sDay, k))); l.Add(Item("Same again today", () => MAct(null, "again", sDay, k)));
            l.Add(new Separator()); var del = Item("Delete", () => MAct(null, "del", sDay, k)); del.Foreground = Look.Brush("--danger"); l.Add(del); Drop(null, l.ToArray());
        };
        var dots = Press(Look.Icon("more", 16, Look.Brush("--text-muted")), "More for " + nm, menu); dots.ToolTip = null; dots.Width = dots.Height = 44; DockPanel.SetDock(dots, Dock.Right); p.Children.Add(dots);
        var v = Paint.Say(x.S("amt"), 16, Look.Brush("--text-1"), Paint.Mono); v.VerticalAlignment = VerticalAlignment.Center; v.Margin = new Thickness(12, 0, 12, 0); DockPanel.SetDock(v, Dock.Right); p.Children.Add(v);
        ImageSource im = Shot(x.S("img"), 80); if (im != null) { var pic = new Border { Width = 40, Height = 40, CornerRadius = new CornerRadius(4), Background = new ImageBrush(im) { Stretch = System.Windows.Media.Stretch.UniformToFill }, Margin = new Thickness(0, 0, 12, 0) }; DockPanel.SetDock(pic, Dock.Left); p.Children.Add(pic); }
        var s = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; s.Children.Add(Paint.Trim(Paint.Say(nm, 16, Look.Brush(x.S("note") == "" ? "--text-2" : "--text-1")))); s.Children.Add(Paint.Trim(Paint.Say(x.S("acct") + (x.S("acct") == "" ? "" : " \u00b7 ") + x.S("when"), 12, Look.Brush("--text-muted")))); p.Children.Add(s);
        var b = new Border { Child = p, Padding = new Thickness(12, 8, 0, 8), Background = Brushes.Transparent, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, line ? 1 : 0, 0, 0), Cursor = Cursors.Hand };
        AutomationProperties.SetName(b, nm); b.MouseLeftButtonUp += (o, e) => { if (!e.Handled) { e.Handled = true; SpendBox(k); } }; b.MouseRightButtonUp += (o, e) => { e.Handled = true; menu(); };
        b.MouseEnter += (o, e) => b.Background = Look.Brush("--surface-2"); b.MouseLeave += (o, e) => b.Background = Brushes.Transparent; return b;
    }
    /* a kept photo, drawn no bigger than it is shown */
    static ImageSource Shot(string data, int px)
    {
        int at = data.IndexOf(","); if (at < 0) return null;
        try { var im = new BitmapImage(); using (var m = new MemoryStream(Convert.FromBase64String(data.Substring(at + 1)))) { im.BeginInit(); im.CacheOption = BitmapCacheOption.OnLoad; im.DecodePixelHeight = px; im.StreamSource = m; im.EndInit(); } im.Freeze(); return im; }
        catch (Exception x) { Native.Log("photo: " + x.Message); return null; }
    }
    /* one spend: how much, from where, on what, when */
    void SpendBox(string k)
    {
        string d = sDay;
        brain.Do(() =>
        {
            string got = brain.MoneyOne(d, k);
            Dispatcher.BeginInvoke(new Action(() =>
            {
                Bag f = Bag.Read(got); if (!f.B("ok")) return; Action close; var card = Sheet(Titled(k == "" ? "Spend" : "Edit spend"), out close, null); string acct = f.S("acct"), shot = f.S("shot"), img = "";
                var amt = OneLine(f.S("amt"), "Amount"); amt.FontSize = 24; amt.FontFamily = Paint.Mono; amt.MinHeight = 32; Num(amt); var a = (FrameworkElement)Named("Amount", Framed(amt)); a.Margin = new Thickness(0, 0, 0, 12); card.Children.Add(a);
                card.Children.Add(Named("Account", Choose(f.W("accts").Select(n => new[] { n, n }), acct, v => acct = v)));
                var note = OneLine(f.S("note"), "Details"); a = Named("Details", Quieted(note)); a.Margin = new Thickness(0, 0, 0, 12); card.Children.Add(a);
                var at = OneLine(f.S("at"), "Time"); var pics = new DockPanel { LastChildFill = false }; Action draw = null; draw = () =>
                {
                    pics.Children.Clear(); ImageSource im = Shot(img != "" ? img : shot != "" ? f.S("img") : "", 120); if (im != null) { var pic = new Border { Width = 46, Height = 46, CornerRadius = new CornerRadius(4), Background = new ImageBrush(im) { Stretch = System.Windows.Media.Stretch.UniformToFill }, Margin = new Thickness(0, 0, 8, 0) }; pics.Children.Add(pic); }
                    var add = Boxed(im == null ? "ADD PHOTO" : "CHANGE", "Photo of the receipt", () => { string file = PickPhoto("Photo of the receipt"); if (file == null) return; brain.Do(() => { string s = null; try { s = Shrunk(file); } catch (Exception x) { Native.Log("photo: " + x.Message); } Dispatcher.BeginInvoke(new Action(() => { if (s == null) Undo(new List<string> { "That photo could not be read" }, false); else { img = s; draw(); } })); }); }); add.ToolTip = null; add.Height = 46; pics.Children.Add(add);
                    if (im != null) { var off = Boxed("REMOVE", "Remove the photo", () => { img = shot = ""; draw(); }); off.ToolTip = null; off.Height = 46; off.Margin = new Thickness(8, 0, 0, 0); pics.Children.Add(off); }
                };
                draw(); var g = new Grid { Margin = new Thickness(0, 0, -8, 0) }; g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(160) }); g.ColumnDefinitions.Add(new ColumnDefinition()); g.Children.Add(Named("Time", Quieted(at))); var r = Named("Receipt", pics); SetColumn(r, 1); g.Children.Add(r); card.Children.Add(g);
                Action save = () => MAct(b => { if (b.B("ok")) close(); }, "save", d, k, new Dictionary<string, object> { { "amt", Read(amt.Text) == null ? "" : Said(Read(amt.Text).Value) }, { "acct", acct }, { "note", note.Text }, { "at", at.Text }, { "shot", shot }, { "img", img } });
                foreach (TextBox t in new[] { amt, note, at }) t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } };
                card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); amt.Focus(); amt.SelectAll();
            }));
        });
    }
}
