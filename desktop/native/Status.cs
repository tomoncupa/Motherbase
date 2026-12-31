/* ══════════════ STATUS, native ══════════════
   STATUS inside the Main Menu's window, drawn by Windows: Today, with the
   sheets that log a measure, write a line and show the day's grade. Food,
   Money and Report are files of their own. The settings are still the web
   page, opened from the same bar.

   What it says and writes is shared/status.js, which status/index.html asks
   too. This file only draws, and hands over what was pressed. It is the rest
   of `Board` (Board.cs), as Log.cs is.                                      */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;

partial class Brain
{
    const string STATS = @"
var _sf=null;
/* the engine has no words for a number's commas */
var _com=function(v){var p=String(v).split('.');return p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',')+(p[1]?'.'+p[1]:'')};
function _swas(type,d,k){var w=Rec.get(type,d,k);return function(){if(w)Rec.set(type,d,k,w);else if(Rec.get(type,d,k))Rec.del(type,d,k);if(type=='note')StatusBook.publishNotes(d)}}
function _sfar(){return StatusBook.S.get('calMode','fixed')=='tdee'?'1':''}
function _sline(x,d,J){var m=Journal.timeText(x),past=x.kind=='todo'&&(d!=Day.today()||!!x.movedAway);
  return {d:x.date||d,k:x.key,kind:x.kind,text:x.text||'',at:m.s,wrote:m.wrote,mark:past?'>':x.kind=='todo'?'':x.kind=='event'?'\u2013':x.kind=='idea'?'!':'\u00b7',
    done:!!x.done&&!x.movedAway,did:!!x.done,cancelled:!!x.cancelled,away:!!x.movedAway,link:Cards.linkIn(x)||'',mood:x.mood!=null?String(x.mood):'',feel:x.feel||'',
    days:x.carried||(x.from?Day.diff(d,x.from):''),old:J.old(x)}}
function _stat(d){
  var T=Day.today();if(!d||d>T)d=T;
  var s=StatusBook.tiles(d),r=StatusBook.scoreFor(d),J=StatusBook.journal(d),h=s.hero;
  return JSON.stringify({day:d,today:T,hero:{id:h.id,label:h.label,now:h.now==null?'\u2013':_com(h.now),target:h.target?_com(h.target):'',word:h.word,over:h.over,go:h.go},
    tiles:s.tiles,part:s.part,rank:r.rank?r.rank.k:'',first:StatusBook.isleFirst(),un:StatusBook.dayUntracked(d),tasks:J.tasks,sum:Day.line?J.summary:null,
    lines:J.all.map(function(x){return _sline(x,d,J)}),fold:J.fold,foldSaid:J.foldSaid,sort:StatusBook.sortSaid()[0],due:StatusBook.outstanding(d).length})}
function _ssheet(d,id){var f=StatusBook.field(id),o=f?StatusBook.sheet(f,d):{};o.dec=f&&f.dec?1:0;return JSON.stringify(o)}
function _squick(d){return JSON.stringify(StatusBook.quickAdd(d))}
function _swork(d){return JSON.stringify(StatusBook.dayWork(d))}
function _ssum(d){return StatusBook.journal(d).summary}
function _sfind(d,k,own){return StatusBook.notes(d).filter(function(x){return x.key==k&&(x.date||d)==(own||d)})[0]}
function _sact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],r,x;_undo=null;
  var say=function(l,o){return JSON.stringify(Object.assign({say:l},o||{}))},bad=function(s){return JSON.stringify({bad:s})};
  if(k=='log'){var was=_swas('ev',d,a[2]);r=StatusBook.log(d,a[2],a[3]);if(r.error)return bad(r.error);_undo=was;return JSON.stringify(r.done?{ok:1,say:['Day complete','','']}:{ok:1})}
  if(k=='check'){_undo=_swas('ev',d,a[2]);if(StatusBook.logged(d,a[2]))Rec.del('ev',d,a[2]);else{r=StatusBook.log(d,a[2],1);if(r.done)return say(['Day complete','',''])}return ''}
  if(k=='drop'){_undo=_swas('ev',d,a[2]);StatusBook.evDrop(d,a[2],a[3]);return ''}
  if(k=='sum'){_undo=_swas('day',d,'');StatusBook.saveSummary(d,a[2]);return ''}
  if(k=='sort'){var S0=StatusBook.S.get('noteSort','manual');r=StatusBook.sortNext();_undo=function(){StatusBook.S.set('noteSort',S0)};return say([r,'',''],{quiet:1})}
  if(k=='order'){var o0=StatusBook.tileOrder().slice();StatusBook.setTileOrder(a[2]);_undo=function(){StatusBook.setTileOrder(o0)};return ''}
  if(k=='first'){var f0=StatusBook.isleFirst();StatusBook.S.set('isleFirst',a[2]);_undo=function(){StatusBook.S.set('isleFirst',f0)};return ''}
  if(k=='un'){_undo=_swas('day',d,'');StatusBook.setDayUntracked(d,!StatusBook.dayUntracked(d));return ''}
  /* the rest are about one line: a[2] the day it is written on, a[3] its key */
  x=_sfind(d,a[3],a[2]);if(!x)return bad('That line is gone');
  if(k=='tick'){r=Journal.tick(a[2],a[3],{day:d,stamp:Journal.hhmm(Date.now()),row:x,src:'status'});if(!r)return '';_undo=r.undo;return r.round?say(['Next round ',r.next||'','']):''}
  if(k=='tom'){_undo=Journal.moveToTomorrow(a[2],a[3],'status',d);return say(['Moved to tomorrow','',''])}
  if(k=='to'){_undo=Journal.moveTo(a[2],a[3],'status',d,a[4]);return say(['Moved to ',Day.label(a[4]),''])}
  if(k=='cancel'){_undo=Journal.cancel(a[2],a[3],!!a[4],'status');return say([a[4]?'Cancelled':'Put back','',''])}
  if(k=='del'){_undo=StatusBook.dropLine(x,d);return say(['Removed ',x.text||'',''])}
  if(k=='stop'){_undo=_swas('note',a[2],a[3]);StatusBook.stopLine(x,d);return ''}
  if(k=='move'){var l=StatusBook.notes(d).map(function(y){return _swas('note',y.date||d,y.key)});if(StatusBook.moveLine(d,x,a[4]))_undo=function(){l.forEach(function(f){f()})};return ''}
  return ''}
/* ── the box a line is written in. What it holds is kept here, and every
   press comes back with the whole box as it now reads. ── */
function _sopen(d,k,own,kind){
  var x=k?_sfind(d,k,own):{kind:kind,text:''};if(!x)return '{}';
  var f=StatusBook.lineForm(x);_sf={x:x,d:d,kind:x.kind,at:f.at,by:f.by,start:f.start,end:f.end,wrote:f.wrote,ended:false,cleared:false,mood:x.mood!=null&&x.mood!==''?+x.mood:null,feel:x.feel||'',text:x.text||'',memo:Journal.moodMemo()};
  return _sface()}
var _sclock=function(t){return t?Journal.clockLabel(t):''};
function _stodo(){return _sf.kind=='todo'&&Journal.asks('times','todo')}
function _stime(s){s=String(s||'').trim();if(!s)return '';var m=/^(\d{1,2})(?::?([0-5]\d))?$/.exec(s);if(m&&+m[1]<24)return ('0'+m[1]).slice(-2)+':'+(m[2]||'00');m=/^(\d{1,2}):?([0-5]\d)?\s*([ap])m?$/i.exec(s);if(m&&+m[1]>0&&+m[1]<13)return ('0'+(+m[1]%12+(/p/i.test(m[3])?12:0))).slice(-2)+':'+(m[2]||'00');var r=Journal.readLine('x '+s,_sf.d);return r&&r.at||null}
function _sfirst(){return _sf.at||(_sf.cleared?'':_sf.start)}
function _sface(){
  var F=_sf,x=F.x,todo=_stodo(),span=F.kind!='todo'&&Journal.asks('times',F.kind),mood=Journal.asks('mood',F.kind),st=F.at||F.wrote||Journal.hhmm(Date.now()),n=span&&F.end?Journal.spanMins(st,F.end):0;
  var g=F.mood!=null?null:F.memo.forWord(F.feel);if(g==null&&F.mood==null)g=F.memo.forText(F.text);
  var mf=StatusBook.fields().mood||{lo:1,max:5},vals=[];if(mood)for(var v=Journal.scaleLo(mf);v<=Journal.scaleHi(mf);v++)vals.push({v:v,say:Journal.scaleWord(mf,v),on:F.mood===v,guess:g===v});
  return JSON.stringify({ok:1,kind:F.kind,text:x.text||'',times:todo?'todo':span?'span':'',a:_sclock(todo?F.at:_sfirst()),b:_sclock(todo?F.by:F.end),len:n?Journal.durLabel(n):'',vals:vals,guess:g==null?'':String(g),
    asks:mood&&StatusBook.feelAsked(),feel:F.feel,words:mood&&StatusBook.feelAsked()?(F.mood!=null?F.memo.wordsFor(F.mood):Journal.topFeels()).map(function(w){return {w:w,on:F.feel.toLowerCase()==w}}):[],
    track:!x.key&&span&&Journal.timesOn()&&StatusBook.S.get('bulletTrack',1)!==0,stop:x.key&&x.run&&!x.dur?Journal.durLabel(StatusBook.ranFor(x)):'',manual:0})}
function _sset(k,v){
  var F=_sf,t;if(k=='kind')F.kind=v;if(k=='text')F.text=v;if(k=='feel')F.feel=String(v).trim();if(k=='word')F.feel=F.feel.toLowerCase()==v?'':v;if(k=='mood')F.mood=F.mood===+v?null:+v;
  if(k=='a'||k=='b'){t=_stime(v);if(t!=null){if(_stodo())F[k=='a'?'at':'by']=t;else if(k=='a'){F.at=t;F.cleared=!t}else{F.end=t;F.ended=true;if(t&&!F.at){F.at=F.wrote||Journal.hhmm(Date.now());F.cleared=false}}}}
  return _sface()}
function _ssave(j){
  var a=JSON.parse(j),F=_sf,x=F.x,was=JSON.parse(_sface()),own=x.date||F.d,ev;_undo=null;
  if(was.times&&a.a!=was.a)_sset('a',a.a);if(was.times&&a.b!=was.b)_sset('b',a.b);if(was.asks)F.feel=a.feel;
  var back=x.key?_swas('note',own,x.key):null,r=StatusBook.saveLine(x,F.d,{kind:F.kind,text:a.text,at:F.kind=='todo'||F.at?F.at:'',by:F.by,end:F.end,endTouched:F.ended,startCleared:F.cleared,mood:F.mood,feel:F.feel,track:!!a.track});
  if(r.error)return JSON.stringify({bad:r.error});
  if(back)_undo=function(){back();Journal.moodToDay(own,x.key,x.mood!=null&&x.mood!==''?+x.mood:null,x.at,x.t)};else{var d=F.d;_undo=function(){var y=_sfind(d,r.key);if(y)StatusBook.dropLine(y,d)}}
  return JSON.stringify({ok:1,kind:F.kind})}
";
    /* The board keeps the last weeks. STATUS adds two months of readings, for
       the amounts it offers, half a year of rated lines, for the mood it
       guesses, and a month at a time of whatever older day is looked at. When
       calories follow the measured TDEE, every reading, meal and day there is. */
    bool stat, wide; readonly HashSet<string> looked = new HashSet<string>();
    static readonly string[] OF_DAY = { "ev", "meal", "day", "note", "spend", "tick", "session", "set", "dose" };
    void Stat(string day)
    {
        var q = new List<string[]>();
        if (!stat)
        {
            stat = true;
            foreach (string f in new[] { "strip.js", "grade.js", "food.js", "nutrients.js", "status.js" }) rules.Run(File.ReadAllText(System.IO.Path.Combine(Native.Shared, f), Encoding.UTF8));
            rules.Run(STATS); rules.Run(Units());
            Ask(null, q, "ev", "date >= ?", Ago(62)); Ask(null, q, "spend", "date >= ?", Month()); Ask(null, q, "acct", "");
            Ask(null, q, "note", "date >= ? and row like '%\"mood\":%'", Ago(181));
        }
        if (!wide && rules.Ask("_sfar()").ToString() != "") { wide = true; foreach (string x in new[] { "ev", "meal", "day" }) Ask(null, q, x, ""); }
        if (day.Length == 10 && string.CompareOrdinal(day, from) < 0 && looked.Add(day.Substring(0, 7)))
        {
            var m = new DateTime(int.Parse(day.Substring(0, 4)), int.Parse(day.Substring(5, 2)), 1);
            foreach (string x in OF_DAY) Ask(null, q, x, "date >= ? and date <= ?", m.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), m.AddMonths(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
        }
        if (q.Count > 0) rules.Feed(rows, q);
    }
    /* spending is said for the last 30 days, however little of the rest is held */
    string Month() { string m = Ago(31); return from != "" && string.CompareOrdinal(from, m) < 0 ? from : m; }
    bool StatAgain(HashSet<string> t, string late)
    {
        if (!stat) return false;
        var q = new List<string[]>();
        foreach (string x in OF_DAY) if (x != "note") Ask(t, q, x, "date < ? and updated_at >= ?", from, late);
        Ask(t, q, "spend", "date >= ?", Month()); Ask(t, q, "acct", "");
        return q.Count > 0 && rules.Feed(rows, q);
    }
    public string TabView(string tab, string day) { return tab == "food" ? FoodView(day) : tab == "money" ? MoneyView(day) : StatView(day); }
    public string StatView(string day) { Stat(day); return rules.Call("_stat", day).ToString(); }
    public string StatCall(string fn, params object[] a) { Stat(""); return rules.Call(fn, a).ToString(); }
    public string StatDo(string fn, string day, string json) { Stat(day); return Run(fn, json); }
}

partial class Board
{
    Grid stat; bool sOn, sHeld, sFold; int sAsk; string sTab = "", sDay = "", sToday = "", sSaid = ""; TextBlock sName; Button sFore; ScrollViewer sScroll; Grid sBody; Bag sNow;

    void Status(string tab = "")
    {
        if (!ready) return;
        if (stat == null) StatFrame();
        if (tab != sTab) { sTab = tab; StatTabs(); sScroll.ScrollToTop(); }
        if (!sOn) { Leave(); sOn = true; scroll.Visibility = Visibility.Collapsed; stat.Visibility = Visibility.Visible; Docks(dockApps); }
        StatAgain();
    }
    /* the screen that is up steps aside */
    void Leave()
    {
        qOn = lOn = sOn = bOn = cOn = false; PaperOff();
        foreach (Grid g in new[] { quest, log, stat, block, coach }) if (g != null) g.Visibility = Visibility.Collapsed;
    }
    Grid Host { get { return qOn ? quest : sOn ? stat : bOn ? block : cOn ? coach : log; } }
    void StatTo(string day) { if (sToday != "" && string.CompareOrdinal(day, sToday) > 0) return; sDay = day; sFold = false; sScroll.ScrollToTop(); StatAgain(); }
    void StatAgain()
    {
        string d = sDay == sToday ? "" : sDay, tab = sTab, rep = rTab; int n = ++sAsk, good = rGood, room = tab == "trends" ? RRoom() : 0; rAsked = room;
        brain.Do(() => { if (n != sAsk) return; string s = tab == "trends" ? brain.ReportView(d, rep, good, room) : brain.TabView(tab, d); Dispatcher.BeginInvoke(new Action(() => { if (n == sAsk && sOn) StatShow(s); })); });
    }
    void SAct(Action<Bag> then, params object[] a) { SDo(then, "_sact", Bag.Write(a)); }
    void SAct(params object[] a) { SAct(null, a); }
    void SDo(Action<Bag> then, string fn, string json)
    {
        string d = sDay;
        brain.Do(() =>
        {
            string r = brain.StatDo(fn, d, json);
            Dispatcher.BeginInvoke(new Action(() =>
            {
                stale = true; Bag b = Bag.Read(r == "" ? "{}" : r);
                if (b.Has("say")) Undo(b.W("say"), !b.B("quiet")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
                if (then != null) then(b);
                if (sOn) StatAgain();
            }));
        });
    }
    void SBack() { brain.Do(() => { brain.Run("_back"); Dispatcher.BeginInvoke(new Action(() => { stale = true; if (sOn) StatAgain(); })); }); }
    void SAsk(Action<Bag> then, string fn, params object[] a) { brain.Do(() => { string s = brain.StatCall(fn, a); Dispatcher.BeginInvoke(new Action(() => then(Bag.Read(s == "" ? "{}" : s)))); }); }

    /* ── the bar ── */
    void StatFrame()
    {
        stat = new Grid { Visibility = Visibility.Collapsed };
        stat.RowDefinitions.Add(new RowDefinition { Height = new GridLength(65) }); stat.RowDefinitions.Add(new RowDefinition());
        var bar = new DockPanel { LastChildFill = false, Margin = new Thickness(16, 0, 16, 0) };
        Func<FrameworkElement, string, Action, double, Dock, Button> put = (what, says, go, w, side) =>
        {
            var b = Press(what, says, go); b.Height = 44; if (w > 0) b.Width = w; else b.Padding = new Thickness(16, 0, 16, 0); b.ToolTip = w > 0 ? says : null;
            b.Background = Look.Brush("--surface-1"); b.BorderBrush = Look.Brush("--border"); b.BorderThickness = new Thickness(1); b.Margin = side == Dock.Left ? new Thickness(0, 0, 8, 0) : new Thickness(8, 0, 0, 0);
            DockPanel.SetDock(b, side); bar.Children.Add(b); if (side == Dock.Left) sDays.Add(b); return b;
        };
        put(Look.Icon("back", 16, Look.Brush("--text-1")), "Day before", () => StatStep(-1), 52, Dock.Left).Margin = new Thickness(0);
        sName = Paint.Say("", 18, Look.Brush("--text-1"), Look.Display, FontWeights.Bold); sName.Margin = new Thickness(8, 0, 8, 0); sName.HorizontalAlignment = HorizontalAlignment.Center;
        var mid = new Grid { MinWidth = 224 }; mid.Children.Add(sName); sDays.Add(mid); DockPanel.SetDock(mid, Dock.Left); bar.Children.Add(mid);
        sFore = put(Look.Icon("next", 16, Look.Brush("--text-1")), "Day after", () => StatStep(1), 52, Dock.Left);
        put(Paint.Label("TODAY", 12, .08, Look.Brush("--text-2"), true), "Today", () => StatTo(sToday), 0, Dock.Left);
        put(Look.Icon("settings", 16, Look.Brush("--text-2")), "Settings", () => Rest("status", "settings"), 44, Dock.Right);
        var strip = new Border { Height = 44, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) };
        var st = new StackPanel { Orientation = Orientation.Horizontal }; strip.Child = st; DockPanel.SetDock(strip, Dock.Right); bar.Children.Add(strip);
        sTabs = st; StatTabs();
        stat.Children.Add(new Border { Child = bar, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
        sBody = new Grid { HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(24, 24, 24, 96) };
        sScroll = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = sBody, Focusable = false };
        SetRow(sScroll, 1); stat.Children.Add(sScroll);
        SizeChanged += (o, e) => { if (sOn && sNow != null) StatDraw(); };
        SetRow(stat, 1); Children.Insert(Children.IndexOf(scroll), stat);
    }
    StackPanel sTabs; readonly List<FrameworkElement> sDays = new List<FrameworkElement>();
    void StatTabs()
    {
        if (sTabs == null) return; sTabs.Children.Clear();
        foreach (string[] v in new[] { new[] { "Today", "" }, new[] { "Food", "food" }, new[] { "Money", "money" }, new[] { "Report", "trends" } })
        {
            string to = v[1]; bool on = to == sTab;
            var b = Press(Paint.Say(v[0], 14, Look.Brush(on ? "--accent" : "--text-2"), null, FontWeights.Medium), v[0], () => { if (!on) StatGo(to, ""); });
            b.ToolTip = null; b.Height = 42; b.Padding = new Thickness(16, 0, 16, 0); if (on) b.Background = Look.Brush("--surface-3"); sTabs.Children.Add(b);
        }
    }
    /* Report's stretch is always up to today, so there is no day to step or pick there */
    bool Whole { get { return sTab == "trends" && rTab != "day"; } }
    void StatStep(int n) { if (sNow != null && !Whole) StatTo(D(D(sDay).AddDays(n))); }
    bool StatKey(KeyEventArgs e)
    {
        if (stat.Children.Count > 2 || Keyboard.FocusedElement is TextBox) return false;
        if (e.Key == Key.Left || e.Key == Key.Right) { StatStep(e.Key == Key.Left ? -1 : 1); return true; }
        return false;
    }

    /* ── the screen ── */
    void StatShow(string s)
    {
        if (s == sSaid) return;
        if (sTab == "food") { Bag f = Bag.Read(s); if (!f.B("food")) return; sSaid = s; sNow = fNow = f; sToday = f.S("today"); sDay = f.S("day"); if (fDay != sDay) { fNew.Clear(); fDay = sDay; } StatDraw(); return; }
        if (s.StartsWith("{\"food\"") || s.StartsWith("{\"money\"") != (sTab == "money") || s.StartsWith("{\"trends\"") != (sTab == "trends")) return;
        if (sTab == "trends" && !s.Contains("\"tab\":\"" + rTab + "\"")) return;
        if (tileUp) { sHeld = true; return; }           /* not while a tile is being carried */
        sSaid = s; sNow = Bag.Read(s); sToday = sNow.S("today"); sDay = sNow.S("day"); StatDraw();
    }
    double sWas;
    void StatDraw()
    {
        double wide = ActualWidth >= 2600 ? 1480 : 1180, left = ActualWidth >= 2600 ? 460 : 366, w = Math.Min(wide, ActualWidth - 58);
        if (w < 200) return;
        bool narrow = w < 820; sWas = sScroll.VerticalOffset;
        DateTime d = D(sDay); int ago = Apart(sDay, sToday);
        sName.Text = ago == 0 ? "Today" : ago == 1 ? "Yesterday" : d.ToString(d.Year == D(sToday).Year ? "ddd d MMMM" : "ddd d MMM yyyy", CultureInfo.InvariantCulture);
        sFore.IsEnabled = ago > 0; sFore.Opacity = ago > 0 ? 1 : .35;
        foreach (FrameworkElement e in sDays) e.Visibility = Whole ? Visibility.Hidden : Visibility.Visible;
        if (sTab == "food") { FoodDraw(() => Sides(FoodSum(), FoodLog(), narrow, false, w, left)); if (sWas > 0) sScroll.ScrollToVerticalOffset(sWas); return; }
        if (sBody.IsKeyboardFocusWithin) Focus();
        if (sTab == "money") { Sides(MoneySum(), MoneyLog(), narrow, false, w, left); sBody.UpdateLayout(); if (sWas > 0) sScroll.ScrollToVerticalOffset(sWas); return; }
        if (sTab == "trends") { ReportDraw(); sBody.UpdateLayout(); if (sWas > 0) sScroll.ScrollToVerticalOffset(sWas); return; }
        bool j = sNow.S("first") == "journal"; Sides(Isle(narrow ? w : left), Notes(), narrow, j, w, left);
        sBody.UpdateLayout(); if (sWas > 0) sScroll.ScrollToVerticalOffset(sWas);
    }
    /* the day's card and the long one, side by side or one over the other; `j` puts the long one first */
    void Sides(FrameworkElement isle, FrameworkElement notes, bool narrow, bool j, double w, double left)
    {
        sBody.Children.Clear(); sBody.ColumnDefinitions.Clear(); sBody.RowDefinitions.Clear(); sBody.Width = w;
        FrameworkElement a = j ? notes : isle, b = j ? isle : notes;
        if (narrow) { sBody.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); sBody.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); SetRow(b, 1); b.Margin = new Thickness(0, j ? 16 : 40, 0, 0); }
        else
        {
            var one = new GridLength(left); var rest = new GridLength(1, GridUnitType.Star);
            sBody.ColumnDefinitions.Add(new ColumnDefinition { Width = j ? rest : one }); sBody.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(16) }); sBody.ColumnDefinitions.Add(new ColumnDefinition { Width = j ? one : rest }); SetColumn(b, 2);
        }
        a.VerticalAlignment = b.VerticalAlignment = VerticalAlignment.Top; sBody.Children.Add(notes); sBody.Children.Add(isle);
    }
    static Border SCard(UIElement e) { return new Border { Child = e, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), Padding = new Thickness(16) }; }
    static Brush Rank(string k) { return Look.HasToken("--rank-" + k) ? Look.Brush("--rank-" + k) : Look.Brush("--accent"); }

    /* the day's card: the big number, the letter, the tiles, and the + on its corner */
    FrameworkElement Isle(double w)
    {
        var all = new StackPanel(); Bag h = sNow.O("hero");
        var top = new Grid { Margin = new Thickness(0, 0, 0, 16) }; top.ColumnDefinitions.Add(new ColumnDefinition()); top.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var t = Paint.Say("", 38, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold);
        t.Inlines.Add(new Run(h.S("now"))); if (h.S("target") != "") { t.Inlines.Add(new Run("/") { Foreground = Look.Brush("--text-muted"), FontWeight = FontWeights.Normal }); t.Inlines.Add(new Run(h.S("target"))); }
        if (h.B("over")) foreach (Inline n in t.Inlines) n.TextDecorations = new TextDecorationCollection { new TextDecoration(TextDecorationLocation.Underline, new Pen(Look.Brush("--warn"), 3), 4, TextDecorationUnit.Pixel, TextDecorationUnit.Pixel) };
        t.Inlines.Add(new Run(" " + h.S("word")) { FontSize = 14, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--text-muted") });
        string id = h.S("id"), go = h.S("go");
        var hb = Press(new Viewbox { Child = t, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left }, h.S("label") + ", log a reading", () => StatGo(go, id)); hb.ToolTip = null; hb.MinHeight = 46; hb.HorizontalContentAlignment = HorizontalAlignment.Left; hb.Margin = new Thickness(0, 0, 12, 0); top.Children.Add(hb);
        string k = sNow.S("rank"); var rk = new Border { Width = 46, Height = 46, BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(6), BorderBrush = k == "" ? Look.Brush("--text-muted") : Rank(k), Child = Centred(Paint.Say(k == "" ? "\u2013" : k, 24, Look.Brush("--text-1"), Look.Display, FontWeights.Bold)) };
        var rb = Press(rk, k == "" ? "Nothing graded yet" : "Grade " + k, WorkBox); SetColumn(rb, 1); top.Children.Add(rb); all.Children.Add(top);
        var g = new UniformGrid { Columns = Math.Max(2, (int)((w - 34 + 8) / 108)), Margin = new Thickness(-4) }; var keys = new List<string>();
        foreach (Bag x in sNow.L("tiles")) { keys.Add(x.S("key")); g.Children.Add(TileOf(x)); }
        for (int i = 0; i < g.Children.Count; i++) Carry((FrameworkElement)g.Children[i], g, keys, i);
        all.Children.Add(g);
        if (sNow.S("part") != "") { var p = Paint.Wrap(Paint.Say("", 14, Look.Brush("--text-2")), 20); p.Inlines.Add(new Run(sNow.S("part")) { FontWeight = FontWeights.SemiBold }); p.Inlines.Add(new Run(". The weigh-in still counts; what you ate is left out of TDEE.")); p.Margin = new Thickness(0, 16, 0, 0); all.Children.Add(p); }
        var card = SCard(all); card.MouseRightButtonUp += (o, e) => { if (!e.Handled) { e.Handled = true; IsleMenu(); } };
        return WithAdd(card, sNow.N("due") > 0);
    }
    /* the + on the card's corner, with a dot while something is still to log */
    FrameworkElement WithAdd(FrameworkElement card, bool due)
    {
        var box = new Grid(); box.Children.Add(card);
        var fab = new Grid { Width = 56, Height = 56 }; fab.Children.Add(new Ellipse { Fill = Look.Brush("--accent") });
        fab.Children.Add(new System.Windows.Shapes.Path { Data = Geometry.Parse("M10,3 V17 M3,10 H17"), Stroke = Look.Brush("--accent-fg"), StrokeThickness = 2, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, Width = 20, Height = 20, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
        if (due) fab.Children.Add(new Ellipse { Width = 16, Height = 16, Fill = Look.Brush("--warn"), Stroke = Look.Brush("--surface-1"), StrokeThickness = 2, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top });
        var fb = new Button { Style = (Style)Resources["round"], Content = fab, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, -30) }; AutomationProperties.SetName(fb, "Add"); fb.Click += (o, e) => { e.Handled = true; QuickBox(); }; box.Children.Add(fb);
        return box;
    }
    void StatGo(string go, string id) { if (go == "" || go == "food" || go == "money" || go == "trends") { Status(go); return; } if (go != "field") { Rest("status", go); return; } FieldBox(id); }
    FrameworkElement TileOf(Bag x)
    {
        bool main = x.B("pillar"), todo = x.B("todo"); string val = x.S("val"), unit = x.S("unit"); int n = val.Length + unit.Length;
        var g = new Grid { MinHeight = 80 }; g.RowDefinitions.Add(new RowDefinition()); g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        var v = Paint.Say("", main ? n > 10 ? 16 : n > 7 ? 18 : 24 : 18, Look.Brush(todo ? "--text-muted" : main ? "--text-1" : "--text-2"), Paint.Mono, main ? FontWeights.SemiBold : FontWeights.Medium);
        v.Inlines.Add(new Run(val == "" ? "\u2013" : val)); if (unit != "") v.Inlines.Add(new Run(" " + unit) { FontSize = 12, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--text-muted") });
        FrameworkElement shown = v; if (val == "\u2713") shown = Look.Icon("done", 22, Look.Brush("--text-1"));
        var fit = new Viewbox { Child = shown, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top }; if (todo) fit.Opacity = .7; g.Children.Add(fit);
        var lb = new StackPanel { Margin = new Thickness(0, 4, 0, 0) }; lb.Children.Add(Paint.Trim(Paint.Say(x.S("label"), 12, Look.Brush("--text-muted")))); if (x.S("sub") != "") lb.Children.Add(Paint.Trim(Paint.Say(x.S("sub"), 12, Look.Brush("--text-muted")))); SetRow(lb, 1); g.Children.Add(lb);
        if (x.Has("pct"))
        {
            double p = Math.Max(0, Math.Min(1, x.N("pct"))); var b = new Grid { Height = 2, Margin = new Thickness(0, 8, 0, 0), Background = Look.Brush("--surface-3") };
            b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(p, GridUnitType.Star) }); b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1 - p, GridUnitType.Star) }); b.Children.Add(new Rectangle { Fill = Look.Brush(x.B("over") ? "--warn" : "--accent") }); SetRow(b, 2); g.Children.Add(b);
        }
        var f = Press(g, x.S("label") + ", " + (todo ? "not logged" : val + " " + unit), null); f.ToolTip = null; f.Margin = new Thickness(4); f.Padding = new Thickness(12, 12, 12, 8); f.HorizontalContentAlignment = HorizontalAlignment.Stretch;
        f.Background = main ? Look.Brush("--surface-2") : Paint.Tint("--surface-2", .62);
        string go = x.S("go"), id = x.S("key"); f.Click += (o, e) => { e.Handled = true; StatGo(go, id); };
        return f;
    }
    /* a tile pressed and pulled goes where it is let go */
    bool tileUp;
    void Carry(FrameworkElement t, UniformGrid g, List<string> keys, int i)
    {
        Point from = new Point(); bool down = false, going = false; int to = i; var move = new TranslateTransform();
        Action<bool> end = drop =>
        {
            if (!down) return;
            bool moved = going; down = going = false; tileUp = false; dragEnds = null; if (moved) t.ReleaseMouseCapture();
            t.RenderTransform = null; t.Opacity = 1; Panel.SetZIndex(t, 0); foreach (FrameworkElement c in g.Children) c.RenderTransform = null;
            if (moved && drop && to != i) { var l = new List<string>(keys); string k = l[i]; l.RemoveAt(i); l.Insert(to, k); SAct("order", sDay, l); }
            else if (sHeld) StatAgain();
            sHeld = false;
        };
        t.PreviewMouseLeftButtonDown += (o, e) => { from = e.GetPosition(g); down = true; going = false; to = i; };
        t.PreviewMouseMove += (o, e) =>
        {
            if (!down) return;
            if (e.LeftButton != MouseButtonState.Pressed) { end(false); return; }
            Point p = e.GetPosition(g);
            if (!going)
            {
                if (Math.Abs(p.X - from.X) + Math.Abs(p.Y - from.Y) < 6) return;
                going = tileUp = true; dragEnds = end; t.RenderTransform = move; t.Opacity = .85; Panel.SetZIndex(t, 5); t.CaptureMouse(); if (!going) return;
            }
            e.Handled = true; move.X = p.X - from.X; move.Y = p.Y - from.Y;
            double cw = g.ActualWidth / g.Columns, ch = g.ActualHeight / Math.Ceiling(keys.Count / (double)g.Columns);
            to = Math.Max(0, Math.Min(keys.Count - 1, Math.Max(0, Math.Min(g.Columns - 1, (int)(p.X / cw))) + g.Columns * Math.Max(0, (int)(p.Y / ch))));
            /* the ones between step over to show where it will land */
            for (int n = 0; n < g.Children.Count; n++) if (n != i)
            {
                int at = n > i && n <= to ? n - 1 : n < i && n >= to ? n + 1 : n;
                g.Children[n].RenderTransform = at == n ? null : new TranslateTransform((at % g.Columns - n % g.Columns) * cw, (at / g.Columns - n / g.Columns) * ch);
            }
        };
        t.PreviewMouseLeftButtonUp += (o, e) => { bool mine = going; end(true); if (mine) e.Handled = true; };
        t.LostMouseCapture += (o, e) => { if (going && e.OriginalSource == t) end(false); };
    }
    void IsleMenu()
    {
        bool un = sNow.B("un"), j = sNow.S("first") == "journal"; string d = sDay;
        Func<bool, FrameworkElement> tick = on => on ? (FrameworkElement)Look.Icon("done", 16, Look.Brush("--accent")) : new Border { Width = 16 };
        Drop(null, Faced("Not fully tracked", tick(un), () => SAct("un", d)), new Separator(), Faced("The day first", tick(!j), () => SAct("first", d, "day")), Faced("The journal first", tick(j), () => SAct("first", d, "journal")));
    }

    /* ── the journal ── */
    FrameworkElement Notes()
    {
        var all = new StackPanel(); var head = new DockPanel { LastChildFill = false, Margin = new Thickness(0, 0, 0, 12) };
        var h = Press(Paint.Label("Journal", 18, .04, Look.Brush("--text-2"), true), "Change the order", () => SAct("sort", sDay)); h.Height = 44; h.Margin = new Thickness(0, -5, 0, -5); DockPanel.SetDock(h, Dock.Left); head.Children.Add(h);
        var bs = new StackPanel { Orientation = Orientation.Horizontal }; DockPanel.SetDock(bs, Dock.Right); head.Children.Add(bs);
        foreach (string s in new[] { "todo", "entry", "event", "idea" })
        {
            string kind = s; if (kind == "todo" && !sNow.B("tasks")) continue;
            var b = Press(MarkOf(kind == "todo" ? "" : Sign(kind), Look.Brush("--text-2"), false, 16), "Add " + (kind == "todo" ? "a todo" : kind == "entry" ? "an entry" : kind == "event" ? "an event" : "an idea"), () => WriteBox(null, kind));
            b.Width = 44; b.Height = 34; b.Margin = new Thickness(4, 0, 0, 0); b.Background = Look.Brush("--surface-2"); bs.Children.Add(b);
        }
        all.Children.Add(head);
        if (sNow.Has("sum"))
        {
            string sum = sNow.S("sum"); var g = LineGrid(); g.Children.Add(MarkOf("\u00B7", Look.Brush("--accent"), false, 16));
            var t = Paint.Wrap(Paint.Say(sum == "" ? "Day summary" : sum, 16, Look.Brush(sum == "" ? "--text-muted" : "--text-1")), 24); SetColumn(t, 1); g.Children.Add(t); all.Children.Add(SRow(g, "Day summary", DaySumBox, null));
        }
        var lines = sNow.L("lines"); var old = new List<Bag>();
        for (int i = 0; i < lines.Count; i++) { if (lines[i].B("old")) old.Add(lines[i]); else all.Children.Add(SLine(lines[i], i, lines.Count)); }
        if (sNow.N("fold") > 0)
        {
            all.Children.Add(Fold((sFold ? "Hide " : "Show ") + sNow.S("foldSaid"), sFold, () => { sFold = !sFold; StatDraw(); }));
            if (sFold) foreach (Bag x in old) all.Children.Add(SLine(x, lines.IndexOf(x), lines.Count));
        }
        var card = SCard(all); card.MouseRightButtonUp += (o, e) => { if (!e.Handled) { e.Handled = true; IsleMenu(); } }; return card;
    }
    static Grid LineGrid() { var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(24) }); g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); return g; }
    static FrameworkElement MarkOf(string s, Brush b, bool done, double px)
    {
        FrameworkElement m = s == "" ? new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1.5), BorderBrush = b, Background = done ? b : null } : (FrameworkElement)Paint.Say(s, px, b, Paint.Mono, FontWeights.Bold);
        m.HorizontalAlignment = HorizontalAlignment.Center; m.VerticalAlignment = VerticalAlignment.Center; var g = new Grid { Width = 16, Height = 24, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top }; g.Children.Add(m); return g;
    }
    Border SRow(Grid g, string says, Action open, Action menu)
    {
        var b = new Border { Child = g, MinHeight = 44, Padding = new Thickness(8, 10, 8, 10), Margin = new Thickness(0, 0, 0, 4), CornerRadius = new CornerRadius(6), Background = Look.Brush("--surface-2"), Cursor = Cursors.Hand }; AutomationProperties.SetName(b, says);
        b.MouseEnter += (o, e) => b.Background = Look.Brush("--surface-3"); b.MouseLeave += (o, e) => b.Background = Look.Brush("--surface-2");
        b.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; open(); };
        if (menu != null) b.MouseRightButtonUp += (o, e) => { e.Handled = true; menu(); };
        return b;
    }
    FrameworkElement SLine(Bag x, int i, int n)
    {
        bool done = x.B("done"); string own = x.S("d"), id = x.S("k"), day = sDay; var g = LineGrid(); var ink = Look.Brush(done ? "--text-muted" : "--accent"); var mark = MarkOf(x.S("mark"), ink, done, 16);
        if (x.S("kind") == "todo") { mark.HorizontalAlignment = HorizontalAlignment.Center; mark.VerticalAlignment = VerticalAlignment.Center; var k = Press(mark, (x.B("did") ? "Untick: " : "Tick: ") + x.S("text"), () => SAct("tick", day, own, id)); k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-14, -10, 0, -10); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top; Panel.SetZIndex(k, 1); g.Children.Add(k); }
        else g.Children.Add(mark);
        var t = LineWords(x, 16, FontWeights.Normal, true); SetColumn(t, 1); g.Children.Add(t);
        Action menu = () => SMenu(x, i, n); var dots = Press(Look.Icon("more", 16, Look.Brush("--text-muted")), "More for this line", menu); dots.ToolTip = null; dots.Width = dots.Height = 44; dots.Margin = new Thickness(0, -10, -8, -10); dots.VerticalAlignment = VerticalAlignment.Top; SetColumn(dots, 2); g.Children.Add(dots);
        if (x.B("cancelled")) g.Opacity = .45;
        return SRow(g, x.S("text"), () => WriteBox(x, ""), menu);
    }
    void SMenu(Bag x, int i, int n)
    {
        string own = x.S("d"), id = x.S("k"), d = sDay; bool todo = x.S("kind") == "todo", off = x.B("cancelled");
        var l = new List<object> { Item("Edit", () => WriteBox(x, "")) };
        if (todo && !x.B("did") && !off && !x.B("away")) { l.Add(Item("Move to tomorrow", () => SAct("tom", d, own, id))); l.Add(Item("Move to a day", () => DateMenu(null, null, v => { string to = Convert.ToString(v["due"]); if (to != "") SAct("to", d, own, id, to); }))); }
        if (todo) l.Add(Item(off ? "Put it back" : "Cancel it", () => SAct("cancel", d, own, id, off ? 0 : 1)));
        if (sNow.S("sort") == "manual") { if (i > 0) l.Add(Item("Move up", () => SAct("move", d, own, id, -1))); if (i < n - 1) l.Add(Item("Move down", () => SAct("move", d, own, id, 1))); }
        l.Add(new Separator()); var del = Item("Delete", () => SAct("del", d, own, id)); del.Foreground = Look.Brush("--danger"); l.Add(del);
        Drop(null, l.ToArray());
    }

    /* ── the boxes ── */
    string Titled(string s) { return (s + (sDay == sToday ? "" : " · " + D(sDay).ToString("ddd d MMM", CultureInfo.InvariantCulture))).ToUpperInvariant(); }
    Button Pick(string big, string small, bool on, bool hint, Action go)
    {
        var s = new StackPanel(); s.Children.Add(Centred(Paint.Say(big, small == "" ? 14 : 18, Look.Brush(on ? "--accent" : "--text-1"), null, FontWeights.Medium))); if (small != "") s.Children.Add(Centred(Paint.Say(small, 12, Look.Brush(on ? "--accent" : "--text-2"))));
        var b = Press(s, big + (small == "" ? "" : ", " + small), go); b.ToolTip = null; b.MinHeight = 44; b.MinWidth = 52; b.Padding = new Thickness(12, 4, 12, 4); b.Margin = new Thickness(0, 0, 8, 8); b.Background = Look.Brush(on ? "--surface-3" : "--surface-1"); b.BorderThickness = new Thickness(1); b.BorderBrush = Look.Brush(on || hint ? "--accent" : "--border"); return b;
    }
    TextBox OneLine(string text, string says) { var t = Field(text, 1, says); t.AcceptsReturn = false; t.TextWrapping = TextWrapping.NoWrap; t.VerticalScrollBarVisibility = ScrollBarVisibility.Disabled; return t; }
    static void Num(TextBox t) { t.Loaded += (o, e) => { t.Focus(); t.SelectAll(); }; }
    static double? Read(string s) { double v; return double.TryParse(s.Trim().Replace(",", ""), NumberStyles.Float, CultureInfo.InvariantCulture, out v) ? v : (double?)null; }
    static string Said(double v) { return Math.Round(v, 2).ToString("0.##", CultureInfo.InvariantCulture); }
    void FieldBox(string id)
    {
        string d = sDay;
        SAsk(f =>
        {
            if (!sOn || d != sDay) return;
            if (f.S("kind") == "check") { SAct("check", d, id); return; }
            Action close; var card = Sheet(Titled(f.S("title").Split('\u00B7')[0].Trim()), out close, null);
            Action<double?> save = v => SAct(r => { if (!r.Has("bad")) close(); }, "log", d, id, v);
            if (f.S("kind") == "scale")
            {
                var g = new UniformGrid { Columns = Math.Min(5, Math.Max(1, f.L("vals").Count)), Margin = new Thickness(0, 0, -8, 0) };
                foreach (Bag v in f.L("vals")) { double n = v.N("v"); var b = Pick(v.S("v"), v.S("say"), false, false, () => save(n)); b.MinHeight = 60; b.Padding = new Thickness(4); g.Children.Add(b); }
                card.Children.Add(g);
            }
            else
            {
                if (f.S("note") != "") { var n = Paint.Wrap(Paint.Say(f.S("note"), 14, Look.Brush("--text-2")), 20); n.Margin = new Thickness(0, 0, 0, 12); card.Children.Add(n); }
                var picks = new WrapPanel(); foreach (string p in f.W("picks")) { double? v = Read(p); picks.Children.Add(Pick(p, "", false, false, () => save(v))); } if (picks.Children.Count > 0) card.Children.Add(picks);
                var t = OneLine(f.Has("v") ? f.S("v") : "", f.S("title")); t.FontSize = 24; t.FontFamily = Paint.Mono; t.TextAlignment = TextAlignment.Center; t.MinHeight = 32; Num(t);
                double step = f.N("step"); Action<double> bump = by => { double at = (Read(t.Text) ?? 0) + by; t.Text = f.B("dec") ? Said(at) : Said(Math.Round(at)); t.CaretIndex = t.Text.Length; };
                t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(Read(t.Text)); } if (e.Key == Key.Up || e.Key == Key.Down) { e.Handled = true; bump(e.Key == Key.Up ? step : -step); } };
                var line = new DockPanel(); var less = Pick("\u2212", "", false, false, () => bump(-step)); var more = Pick("+", "", false, false, () => bump(step)); AutomationProperties.SetName(less, "Less"); AutomationProperties.SetName(more, "More"); less.Height = more.Height = 54; less.Margin = new Thickness(0, 0, 8, 0); more.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(less, Dock.Left); DockPanel.SetDock(more, Dock.Right); line.Children.Add(less); line.Children.Add(more);
                var mid = new Grid(); mid.Children.Add(Framed(t)); if (f.S("unit") != "") { var u = Paint.Say(f.S("unit"), 14, Look.Brush("--text-muted")); u.HorizontalAlignment = HorizontalAlignment.Right; u.Margin = new Thickness(0, 0, 12, 0); u.IsHitTestVisible = false; mid.Children.Add(u); } line.Children.Add(mid); card.Children.Add(line);
                var bumps = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) }; foreach (string p in f.W("bumps")) { double v = Read(p) ?? 0; bumps.Children.Add(Pick("+" + Said(v), "", false, false, () => bump(v))); } if (bumps.Children.Count > 0) card.Children.Add(bumps);
                if (f.Has("last")) { double v = f.O("last").N("v"); var b = Boxed("", f.O("last").S("say"), () => save(v)); b.Content = Paint.Say(f.O("last").S("say"), 14, Look.Brush("--text-2")); b.ToolTip = null; b.Margin = new Thickness(0, 8, 0, 0); card.Children.Add(b); }
                card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", () => save(Read(t.Text)))));
            }
            if (f.S("total") != "") { var n = Paint.Say(f.S("total"), 14, Look.Brush("--text-2")); n.Margin = new Thickness(0, 16, 0, 0); card.Children.Add(n); }
            var list = f.L("list"); var rows = new StackPanel { Margin = new Thickness(0, 8, 0, 0) };
            foreach (Bag e in list)
            {
                Bag x = e; var p = new DockPanel { LastChildFill = false, Height = 44 }; var v = Paint.Say(x.S("v") + (x.S("from") == "" ? "" : "  " + x.S("from")), 14, Look.Brush("--text-1")); DockPanel.SetDock(v, Dock.Left); p.Children.Add(v);
                if (x.Has("et")) { var b = Press(Look.Icon("close", 14, Look.Brush("--text-2")), "Remove", () => SAct(r => { close(); FieldBox(id); }, "drop", d, id, x.Raw("et"))); b.Width = b.Height = 44; DockPanel.SetDock(b, Dock.Right); p.Children.Add(b); }
                var at = Paint.Say(x.S("at"), 12, Look.Brush("--text-muted"), Paint.Mono); DockPanel.SetDock(at, Dock.Right); p.Children.Add(at); rows.Children.Add(new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 0, 0) });
            }
            if (list.Count > 0) card.Children.Add(list.Count > 6 ? (UIElement)new ScrollViewer { Content = rows, MaxHeight = 280, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false } : rows);
        }, "_ssheet", d, id);
    }
    void QuickBox()
    {
        string d = sDay;
        SAsk(q =>
        {
            if (!sOn || d != sDay) return;
            Action close; var card = Sheet("LOG", out close, null);
            if (q.S("warn") != "") { var w = Paint.Wrap(Paint.Say(q.S("warn"), 14, Look.Brush("--text-1")), 20); card.Children.Add(new Border { Child = w, Padding = new Thickness(12), Margin = new Thickness(0, 0, 0, 12), BorderBrush = Look.Brush("--warn"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }); }
            foreach (Bag f in q.L("due"))
            {
                string id = f.S("id"); var p = new DockPanel { LastChildFill = false }; var n = Paint.Say(f.S("label"), 16, Look.Brush("--text-1")); var a = Paint.Say(f.S("aim"), 12, Look.Brush("--text-muted"), Paint.Mono); DockPanel.SetDock(n, Dock.Left); DockPanel.SetDock(a, Dock.Right); p.Children.Add(n); p.Children.Add(a);
                var b = Press(p, f.S("label"), () => { close(); FieldBox(id); }); b.ToolTip = null; b.Height = 44; b.Padding = new Thickness(12, 0, 12, 0); b.Margin = new Thickness(0, 0, 0, 8); b.Background = Look.Brush("--surface-3"); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; card.Children.Add(b);
            }
            var g = new UniformGrid { Columns = 2, Margin = new Thickness(0, 8, -8, 0) }; Action<string, Action> big = (s, go) => { var b = Pick(s, "", false, false, () => { close(); go(); }); b.Height = 54; g.Children.Add(b); };
            foreach (Bag f in q.L("always")) { string id = f.S("id"); big(f.S("label"), () => FieldBox(id)); }
            big("Food", () => StatGo("food", "")); big("Spending", () => StatGo("money", "")); card.Children.Add(g);
        }, "_squick", d);
    }
    /* the working behind the day's letter */
    void WorkBox() { WorkBox(sDay, sName.Text); }
    void WorkBox(string d, string name)
    {
        string was = sDay;
        SAsk(q =>
        {
            if (!sOn || was != sDay) return;
            Action close; var card = Sheet(name.ToUpperInvariant(), out close, null); string k = q.S("k");
            var head = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 0, 16) };
            head.Children.Add(new Border { Width = 64, Height = 64, BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(6), BorderBrush = k == "" ? Look.Brush("--text-muted") : Rank(k), Child = Centred(Paint.Say(k == "" ? "\u2013" : k, 32, Look.Brush("--text-1"), Look.Display, FontWeights.Bold)) });
            var side = new StackPanel { Margin = new Thickness(16, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center }; side.Children.Add(Paint.Say(q.Has("pct") ? q.S("pct") + "%" : "nothing graded", 18, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold)); side.Children.Add(Paint.Say(q.S("say"), 14, Look.Brush("--text-2"))); head.Children.Add(side); card.Children.Add(head);
            foreach (Bag p in q.L("rows"))
            {
                bool yes = p.B("yes"); var g = new Grid { MinHeight = 44 }; g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(48) });
                g.Children.Add(Paint.Say(p.S("label"), 16, Look.Brush("--text-1"))); var v = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; var vv = Paint.Say(p.S("val"), 14, Look.Brush("--text-2"), Paint.Mono); vv.HorizontalAlignment = HorizontalAlignment.Right; v.Children.Add(vv); if (p.S("note") != "") { var nn = Paint.Say(p.S("note"), 12, Look.Brush("--text-muted")); nn.HorizontalAlignment = HorizontalAlignment.Right; v.Children.Add(nn); } SetColumn(v, 1); g.Children.Add(v);
                FrameworkElement e; if (yes) e = Look.Icon("done", 16, Look.Brush("--success")); else { var s = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; s.Children.Add(Centred(Paint.Say(p.S("k"), 16, Look.Brush("--text-1"), null, FontWeights.Bold))); s.Children.Add(new Rectangle { Width = 14, Height = 3, Fill = Rank(p.S("k")), Margin = new Thickness(0, 1, 0, 0) }); e = s; }
                e.HorizontalAlignment = HorizontalAlignment.Right; SetColumn(e, 2); g.Children.Add(e); card.Children.Add(new Border { Child = g, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 0, 0) });
            }
            Action<TextBlock> note = t => { Paint.Wrap(t, 20); t.Margin = new Thickness(0, 12, 0, 0); card.Children.Add(t); };
            if (q.W("pending").Count > 0) { var t = Paint.Say("", 14, Look.Brush("--text-2")); t.Inlines.Add(new Run("No reading yet: ")); t.Inlines.Add(new Run(string.Join(", ", q.W("pending").ToArray())) { FontWeight = FontWeights.SemiBold }); t.Inlines.Add(new Run(". Each counts as an F until it has one, so the letter climbs as they come in.")); note(t); }
            if (q.B("rest")) note(Paint.Say("Rest day, so it tops out at A.", 14, Look.Brush("--text-2")));
            if (q.L("rows").Count == 0) note(Paint.Say("Log a measurement and this fills in.", 14, Look.Brush("--text-2")));
            var share = SharePic(d, sTab, close); share.Margin = new Thickness(0); card.Children.Add(Presses(share, Boxed("CLOSE", "Close", close)));
        }, "_swork", d);
    }
    void DaySumBox()
    {
        string d = sDay, was = sNow.S("sum"); Action close; var card = Sheet(Titled("Day summary"), out close, null); var t = Field(was, 2, "Day summary");
        Action save = () => { string w = t.Text.Trim(); close(); if (w != was) SAct("sum", d, w); };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.Modifiers == ModifierKeys.None) { e.Handled = true; save(); } };
        card.Children.Add(Framed(t)); card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); t.Focus(); t.CaretIndex = t.Text.Length;
    }
    /* `x` the line being changed, or null for a new one of `kind`. Enter on a
       new one adds it and stays for the next. */
    void WriteBox(Bag x, string kind)
    {
        string d = sDay;
        SAsk(f => { if (sOn && d == sDay && f.Has("ok")) WriteOpen(x, f); }, "_sopen", d, x == null ? "" : x.S("k"), x == null ? "" : x.S("d"), kind);
    }
    void WriteOpen(Bag x, Bag f)
    {
        string d = sDay; Action close; var card = Sheet(Titled(x == null ? "Add" : "Edit"), out close, null);
        TextBox t = Field(f.S("text"), 2, "Line"), a = null, b = null, feel = null; TextBlock endSays = null; Action<Bag> draw = null, face = null; bool busy = false;
        var seg = new UniformGrid { Rows = 1, Background = Look.Brush("--surface-1"), Margin = new Thickness(0, 0, 0, 12) }; var under = new StackPanel();
        Action<string, object> set = (k, v) => SAsk(n => draw(n), "_sset", k, v);
        Func<string, string, string, TextBlock, TextBox, FrameworkElement> field = (says, k, val, lab, box) =>
        {
            var s = new StackPanel { Margin = new Thickness(0, 0, 8, 0) }; s.Children.Add(lab); s.Children.Add(Framed(box)); ((Border)s.Children[1]).BorderBrush = Look.Brush("--border");
            box.LostKeyboardFocus += (o, e) => { if (box.Text != f.S(k) && !busy) SAsk(n => face(n), "_sset", k, box.Text); }; return s;
        };
        /* only the words change: the press that left the box still lands */
        face = n => { f = n; if (a != null && !a.IsKeyboardFocused) a.Text = n.S("a"); if (b != null && !b.IsKeyboardFocused) b.Text = n.S("b"); if (endSays != null) endSays.Text = "End" + (n.S("len") == "" ? "" : " · " + n.S("len")); };
        Func<string, TextBlock> lab_ = s => { var l = Paint.Say(s, 12, Look.Brush("--text-2")); l.Margin = new Thickness(0, 0, 0, 4); return l; };
        Action<bool> commit = null;
        draw = n =>
        {
            f = n; seg.Children.Clear(); under.Children.Clear(); a = b = feel = null; endSays = null; bool todo = n.S("times") == "todo";
            foreach (string s in new[] { "todo", "entry", "event", "idea" }) { string v = s; bool on = n.S("kind") == v; var k = Press(Paint.Say(char.ToUpperInvariant(v[0]) + v.Substring(1), 14, Look.Brush(on ? "--accent" : "--text-2"), null, FontWeights.Medium), v, () => { set("kind", v); t.Focus(); }); k.ToolTip = null; k.Height = 44; if (on) k.Background = Look.Brush("--surface-3"); seg.Children.Add(k); }
            if (n.S("times") != "")
            {
                var g = new UniformGrid { Columns = 2, Margin = new Thickness(0, 12, -8, 0) }; a = OneLine(n.S("a"), "Start"); b = OneLine(n.S("b"), todo ? "Done" : "End"); endSays = todo ? null : lab_("End" + (n.S("len") == "" ? "" : " · " + n.S("len")));
                g.Children.Add(field("Start", "a", n.S("a"), lab_("Start"), a)); g.Children.Add(field("End", "b", n.S("b"), endSays ?? lab_("Done"), b)); under.Children.Add(g);
                foreach (TextBox q in new[] { a, b }) q.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; commit(false); } };
            }
            if (n.L("vals").Count > 0)
            {
                var l = lab_("Mood" + (n.S("guess") == "" ? "" : " · usually " + n.S("guess"))); l.Margin = new Thickness(0, 12, 0, 4); under.Children.Add(l);
                var g = new UniformGrid { Columns = Math.Min(5, n.L("vals").Count), Margin = new Thickness(0, 0, -8, 0) }; foreach (Bag v in n.L("vals")) { string m = v.S("v"); var k = Pick(m, v.S("say"), v.B("on"), v.B("guess"), () => set("mood", m)); k.Padding = new Thickness(4); g.Children.Add(k); } under.Children.Add(g);
                if (n.B("asks"))
                {
                    feel = OneLine(n.S("feel"), "How it felt"); var ghost = Paint.Say("Feeling", 16, Look.Brush("--text-muted")); ghost.Margin = new Thickness(13, 0, 0, 0); ghost.IsHitTestVisible = false; ghost.Visibility = n.S("feel") == "" ? Visibility.Visible : Visibility.Collapsed; var fg = new Grid { Margin = new Thickness(0, 4, 0, 8) }; var fr = Framed(feel); fr.BorderBrush = Look.Brush("--border"); fg.Children.Add(fr); fg.Children.Add(ghost); under.Children.Add(fg);
                    TextBox me = feel; me.TextChanged += (o, e) => ghost.Visibility = me.Text == "" ? Visibility.Visible : Visibility.Collapsed; me.LostKeyboardFocus += (o, e) => { if (me.Text != f.S("feel") && !busy) SAsk(r => f = r, "_sset", "feel", me.Text); }; me.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; commit(false); } };
                    var w = new WrapPanel(); foreach (Bag v in n.L("words")) { string s = v.S("w"); w.Children.Add(Pick(s, "", v.B("on"), false, () => set("word", s))); } under.Children.Add(w);
                }
            }
            var bar = new List<Button> { null, Boxed("CANCEL", "Cancel", close) };
            if (x != null) { bar[0] = Press(Paint.Label("DELETE", 12, .08, Look.Brush("--danger"), true), "Delete", () => { close(); SAct("del", d, x.S("d"), x.S("k")); }); bar[0].Height = 44; bar[0].Padding = new Thickness(16, 0, 16, 0); }
            if (n.B("track")) bar.Add(Boxed("TRACK", "Start the clock now", () => commit(true)));
            if (n.S("stop") != "") bar.Add(Boxed("STOP, " + n.S("stop").ToUpperInvariant(), "Stop the clock", () => { close(); SAct("stop", d, x.S("d"), x.S("k")); }));
            bar.Add(Goes(x == null ? "ADD" : "SAVE", () => commit(false))); under.Children.Add(Presses(bar.ToArray()));
        };
        bool again = false;
        commit = track =>
        {
            if (busy) return; if (t.Text.Trim() == "" && x == null) { close(); return; }
            busy = true; bool stay = again; again = false; string kind = f.S("kind");
            SDo(r => { busy = false; if (r.Has("bad")) return; close(); if (stay && sOn && d == sDay) WriteBox(null, kind); }, "_ssave", Bag.Write(new Dictionary<string, object> { { "text", t.Text }, { "a", a == null ? "" : a.Text }, { "b", b == null ? "" : b.Text }, { "feel", feel == null ? "" : feel.Text.Trim() }, { "track", track ? 1 : 0 } }));
        };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.Modifiers == ModifierKeys.None) { e.Handled = true; again = x == null; commit(false); } };
        /* the mood he usually gives these words, once he stops typing */
        var wait = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) }; wait.Tick += (o, e) => { wait.Stop(); if (!busy && f.L("vals").Count > 0 && t.IsKeyboardFocused && Mouse.LeftButton == MouseButtonState.Released) SAsk(n => { if (n.S("guess") != f.S("guess") && t.IsKeyboardFocused) draw(n); }, "_sset", "text", t.Text); };
        t.TextChanged += (o, e) => { wait.Stop(); if (t.IsLoaded) wait.Start(); }; t.Unloaded += (o, e) => wait.Stop();
        card.Children.Add(seg); card.Children.Add(Framed(t)); card.Children.Add(under); draw(f); t.Focus(); t.CaretIndex = t.Text.Length; Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(() => { if (t.CaretIndex == t.Text.Length) { t.Select(0, 0); t.Select(t.Text.Length, 0); } }));
    }
}
