/* ══════════════ LOG, native ══════════════
   LOG inside the Main Menu's window, drawn by Windows: Day, Week, Month and
   Year. The Calendar, the Timeline and the settings are still the web page,
   opened from the same bar.

   What it says and writes is shared/log.js, which log/index.html asks too.
   This file only draws, and hands over what was pressed. It is the rest of
   `Board` (Board.cs), as Quests.cs is.                                      */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;

partial class Brain
{
    const string LOGS = @"
/* the journal by day is worked out once, until a row changes or another view asks for other kinds */
var _lx='',_lt=null,_ltk='',_lfirst='',_ltr=[];
function _lready(v){
  var t=Day.today(),s=LogBook.S.get('start',''),f=s&&LogBook.DATE_OK.test(s)&&s<=t?s:_lfirst&&_lfirst<t?_lfirst:t,k=t+f+LogBook.labelKey();
  if(k!=_ltk){LogBook.at({today:t,first:f});_lt=LogBook.timeline(f,t);_ltk=k;_lx=''}
  var x=v+LogBook.shown(v).join()+LogBook.sortMode(v)+LogBook.tasksSet();
  if(x!=_lx){LogBook.freshCols();_lix=LogBook.index(LogBook.shown(v),LogBook.sortMode(v),LogBook.tasksSet());var G=LogBook.graph();_ltr.forEach(function(d){G.trained.add(d)});_lx=x}
  return t}
var _lix=null;
function _lneed(){return LogBook.visibleX().some(function(k){var d=LogBook.xDef(k),f=d&&d.f;return f&&f.measure=='check'&&(f.id=='trained'||/^train/i.test(f.id))})?'1':''}
function _llab(l){var m=/^(.*\D)?(\d+)$/.exec(l);return m?[m[1]?m[1].trim():'',m[2]]:[l,'']}
function _lline(x){var p=x.p,m=Journal.timeText(Object.assign({},p,{kind:x.kind})),past=x.kind=='todo'&&(x.day<Day.today()||!!x.movedAway),pr=+p.pri;
  return {d:x.date,k:x.key,day:x.day,kind:x.kind,text:p.text||'',at:m.s,wrote:m.wrote,mark:past?'>':x.kind=='todo'?'':x.kind=='event'?'\u2013':x.kind=='idea'?'!':'\u00b7',
    done:!!p.done&&!x.movedAway,did:!!p.done,cancelled:!!p.cancelled,away:!!x.movedAway,pri:pr>=1&&pr<=3?pr:0,cal:p.cal?1:0,link:Cards.linkIn(p)||'',mood:p.mood!=null?String(p.mood):'',feel:p.feel||'',days:p.carried||''}}
function _lcols(v){return LogBook.visibleX().map(function(k){var d=LogBook.xDef(k),w=((LogBook.S.get('colwv',null)||{})[v]||LogBook.S.get('colw',null)||{})[k];
  return {k:k,name:LogBook.colName(k),kind:k=='d'?'d':d.kind=='sum'?'sum':d.kind=='text'?'text':'n',w:w||(k=='d'?0:k=='why'?192:d.kind=='text'||d.kind=='sum'?320:96)}})}
function _lday(d,v,lines){
  var p=_lt.dayList[Day.diff(d,_lt.first)],T=Day.today(),list=lines?_lix.byDay.get(d)||[]:[],any=(_lix.byDay.get(d)||[]).length>0,gm=LogBook.groupMode(v),o={d:d,lab:_llab(p.label),name:p.label,today:d==T,alt:!!p.alt,m0:d.slice(8)=='01',cells:{}};
  LogBook.visibleX().forEach(function(k){if(k=='d')return;var f=LogBook.xDef(k);if(!f)return;
    if(f.kind=='text'||f.kind=='sum'){var t=LogBook.cellOf(d,k),got=k=='done'?(_lix.doneBy.get(d)||[]).map(function(x){return {d:x.date,k:x.key,t:x.p.text}}):[];if(t)any=true;o.cells[k]={t:t,got:got}}
    else{var n=LogBook.xValue(f,d);o.cells[k]={v:n,u:n&&n!='\u2713'?f.unit||'':''}}});
  if(LogBook.noteOf(d))any=true;o.nil=!any;
  if(lines){var a=list.filter(function(x){return x.kind=='todo'}),b=list.filter(function(x){return x.kind!='todo'});
    if(gm!='none'&&a.length&&b.length){o.group=gm;o.sets=[{name:'Todos',l:a.map(_lline)},{name:'Notes',l:b.map(_lline)}]}else o.sets=[{name:'',l:list.map(_lline)}]}
  return o}
function _lnavs(v,focus,a,z){
  var i=LogBook.LV(v),label=v=='y'?LogBook.MONTHS[+focus.slice(5,7)-1]+' '+focus.slice(0,4):v=='w1'?(function(){var s=LogBook.weekDays(focus).sort();return LogBook.span(s[0],s[s.length-1])})():a?LogBook.span(a,z):LogBook.oneSay(focus);
  return {label:label,prev:v=='y'?'':LogBook.stepDay(v,focus,-1),next:v=='y'?'':LogBook.stepDay(v,focus,1)}}
function _lnav(v,focus,a,z){return JSON.stringify(_lnavs(v,focus,a,z))}
function _lopen(){return LogBook.LEVELS[LogBook.openLevel()].id}
function _lunit(v,d){return LogBook.unitStart(v,d)}
function _log(v,focus){
  var t=_lready(v),F=_lt.first;if(!focus||focus>t)focus=t;if(focus<F)focus=F;
  var L=LogBook.LEVELS[LogBook.LV(v)],TX={normal:[16,18,12,16],large:[18,20,14,18],larger:[20,24,16,20]},x=TX[LogBook.S.get('text','large')]||TX.large;
  var o={id:v,day:focus,today:t,first:F,desc:LogBook.desc(),px:{b:x[0],s:x[2],l:x[3]},strip:LogBook.viewsOn().map(function(i){return {id:i,name:LogBook.LEVELS[LogBook.LV(i)].name}}),
    nav:_lnavs(v,focus),cols:_lcols(v),far:!!L.far,tasks:LogBook.tasks(v),taskl:LogBook.TASKS,hid:LogBook.hidSays(v,focus),filtered:!L.far&&LogBook.NOTE_KINDS.some(function(k){return k.id!='todo'&&LogBook.shown(v).indexOf(k.id)<0}),none:_lix.count?LogBook.shown(v).length?'':'No bullet types selected':'No journal lines',wide:_lt.dayList.slice(-62).map(function(p){return _llab(p.label)})};
  if(v=='d1')o.page=_lday(focus,v,true);
  if(v=='w1'){o.rows=LogBook.weekDays(focus).map(function(d){var p=_lt.dayList[Day.diff(d,F)],n=Day.line?LogBook.noteOf(d):LogBook.dayHolds(d);return {d:d,name:p.label,text:n,on:d==focus,today:d==t}});o.page=_lday(focus,v,true)}
  if(v=='m'){var hid=LogBook.hiddenSide('m'),cw=(LogBook.S.get('colwv',null)||{}).m||LogBook.S.get('colw',null)||{};o.sides=['m','w'].filter(function(k){return hid.indexOf(k)<0}).map(function(k){return {k:k,name:LogBook.COL_NAMES[k],w:cw[k]||0}})}
  if(v=='y'){var P=function(p,said,name){return {p0:p.p0,from:p.from,to:p.to,said:said||'',name:name||p.label}};
    o.years=LogBook.year(_lt).map(function(y){return {y:P(y.p,y.said),months:y.months.map(function(m){return {m:P(m.p,m.said,LogBook.MONTHS[m.mi]),alt:!(m.mi%2),q:m.quarter?P(m.quarter.p,m.quarter.said):null,weeks:m.weeks.map(function(w){var r=P(w.p,w.said);r.now=w.p.to==t;return r})}})}})}
  return JSON.stringify(o)}
/* one month of the Month view: its block, its week blocks and its days */
function _lmonth(v,ym){
  _lready(v);var i=-1,m=_lt.months.filter(function(p,n){var hit=p.from.slice(0,7)==ym;if(hit)i=n;return hit})[0];if(!m)return '{}';
  var P=function(k,p){return {kind:k,p0:p.p0,from:p.from,to:p.to,name:p.label,said:LogBook.recapOf(k,p.p0,p.to),i:p.i0,n:p.n}},b=P('month',m);b.alt=i%2==1;
  return JSON.stringify({ym:ym,m:b,w:_lt.weeks.filter(function(w){return w.from.slice(0,7)==ym}).map(function(w){var r=P('week',w);r.alt=w.gi%2==1;r.first=w.i0==0;return r}),
    days:_lt.dayList.slice(m.i0,m.i0+m.n).map(function(p){return _lday(p.from,v,false)}),i:m.i0})}
/* the box that writes about a day, week, month or year */
function _lsum(kind,from,to,p0,name){
  var mo=LogBook.MONTHS[+from.slice(5,7)-1]+' '+from.slice(0,4),lk=kind=='week'?(Rec.get('recap',LogBook.recapRow(kind,p0,to),kind)||{}).look:null;
  return JSON.stringify({title:(kind=='day'?LogBook.oneSay(from).slice(0,3)+' '+ +from.slice(8)+' '+mo:kind=='year'?from.slice(0,4):kind=='quarter'?'Q'+(Math.floor((+from.slice(5,7)-1)/3)+1)+' '+from.slice(0,4):kind=='month'?mo:name+' '+mo).toUpperCase(),
    text:kind=='day'?LogBook.noteOf(from):LogBook.recapOf(kind,p0,to),why:lk&&lk.why||'',fix:lk&&lk.fix||''})}
function _lfil(v){
  var L=LogBook.LEVELS[LogBook.LV(v)],out=[],one=function(head,k,l,cur){out.push({head:head,items:l.map(function(x){return {k:k,v:x.id,t:x.name,on:cur==x.id}})})};
  if(!L.far){var s=LogBook.shown(v);out.push({head:'Show',items:LogBook.NOTE_KINDS.filter(function(k){return k.id!='todo'}).map(function(k){return {k:'show',v:k.id,t:k.plural,on:s.indexOf(k.id)>-1}})});
    one('Sort','sort',LogBook.SORTS,LogBook.sortMode(v));one('Group','group',LogBook.GROUPS,LogBook.groupMode(v))}
  if(v!='d1'){var d={head:'Days',items:[{k:'desc',v:'',t:v=='y'?'Newest at the top':'Newest day at the top',on:LogBook.desc()}]};
    if(L.wk)LogBook.WEEK_FROM.forEach(function(w){d.items.push({k:'weekFrom',v:w.id,t:w.name,on:LogBook.weekFrom()==w.id})});out.push(d)}
  return JSON.stringify({secs:out})}
function _lheads(v){var hid=LogBook.hiddenSide(v),a=v=='m'?['m','w'].map(function(k){return {k:k,side:1,t:LogBook.COL_NAMES[k],on:hid.indexOf(k)<0}}):[];
  return JSON.stringify({l:a.concat(LogBook.xOrder().filter(function(k){return k!='d'}).map(function(k){return {k:k,t:LogBook.colName(k),on:LogBook.isXOn(k)}}))})}
function _ltext(d,k){var p=Rec.get('note',d,k);return p?LogBook.lineText({kind:p.kind=='para'?'entry':p.kind,p:p}):''}
/* a save that can be taken back: the row as it was */
function _lwas(type,d,k){var w=Rec.get(type,d,k);return function(){if(w)Rec.set(type,d,k,w);else if(Rec.get(type,d,k))Rec.del(type,d,k);if(type=='note')LogBook.publishNotes(d)}}
function _lact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],id=a[2],T=Day.today(),r,p;_undo=null;_lready(a[a.length-1]);
  var x=function(){p=Rec.get('note',d,id);return p&&{key:id,date:d,day:a[3]||d,kind:p.kind=='para'?'entry':p.kind,p:p}},say=function(s){return JSON.stringify({say:s})},bad=function(s){return JSON.stringify({bad:s})};
  if(k=='tick'){r=Journal.tick(d,id,{day:T,src:'log'});if(!r)return '';_undo=r.undo;return r.round?say(['Next round ',r.next||'','']):!r.done&&LogBook.tasks(a[a.length-1])=='done'?say(['Unticked, so it is hidden','','']):''}
  if(k=='cell'){_undo=id=='sum'||id=='why'?_lwas('day',d,''):_lwas('cell',d,id);LogBook.saveCell(d,id,a[3]);return ''}
  if(k=='got'){var y={key:id,date:d};if(!a[3]){r=LogBook.removeLine(y);if(!r)return '';_undo=r.undo;return say(['Removed ',r.text,''])}_undo=_lwas('note',d,id);LogBook.saveDone(y,a[3]);return ''}
  if(k=='recap'){var o=id;if(o.kind=='day'){_undo=_lwas('day',o.from,'');LogBook.saveSummary(o.from,a[3])}else{_undo=_lwas('recap',LogBook.recapRow(o.kind,o.p0,o.to),o.kind);LogBook.saveRecap(o.kind,o.p0,o.to,a[3])}return ''}
  if(k=='line'){var l=id?x():null;if(id&&!l)return bad('That line is gone');if(id)_undo=_lwas('note',d,id);r=LogBook.saveLine(l,d,a[4]);if(r.error){_undo=null;return bad(r.error)}
    if(!id){var dk=r.key;_undo=function(){Rec.del('note',d,dk);LogBook.publishNotes(d)}}var tp=LogBook.readPri(String(a[4].raw)).pri;var o1={ok:1,pri:tp==null?+a[4].pri||0:tp};if(a[4].kind=='todo'&&(!l||l.kind!='todo')&&LogBook.tasks(a[a.length-1])!='all')o1.say=['Saved. Open tasks are hidden','',''];return JSON.stringify(o1)}
  if(k=='del'){r=LogBook.removeLine({key:id,date:d});if(!r)return '';_undo=r.undo;return say(['Removed ',r.text,''])}
  if(k=='patch'){_undo=_lwas('note',d,id);LogBook.patchLine({key:id,date:d},a[4]);return ''}
  if(k=='tom'){_undo=Journal.moveToTomorrow(d,id,'log',a[3]);return say(['Moved to tomorrow','',''])}
  if(k=='to'){_undo=Journal.moveTo(d,id,'log',a[3],a[4]);return say(['Moved to ',LogBook.oneSay(a[4]),''])}
  if(k=='cancel'){_undo=Journal.cancel(d,id,!!a[4],'log');return say([a[4]?'Cancelled':'Put back','',''])}
  var v=a[a.length-1];
  if(k=='show'){var s=LogBook.shown(v),all=LogBook.NOTE_KINDS.map(function(q){return q.id});LogBook.setPerView(v,'show',LogBook.orNone(all.filter(function(q){return q==d?s.indexOf(q)<0:s.indexOf(q)>-1})));return ''}
  if(k=='tasks'){LogBook.setTasks(d);return ''}
  if(k=='sort'||k=='group'){LogBook.setPerView(v,k,d);return ''}
  if(k=='desc'){LogBook.S.set('desc',!LogBook.desc());return ''}
  if(k=='weekFrom'){LogBook.S.set('weekFrom',d);return ''}
  if(k=='side'){LogBook.toggleSide(v,d);return ''}
  if(k=='col'){var m=Object.assign({},LogBook.S.get('xvis',null)||{});m[d]=!LogBook.isXOn(d);LogBook.S.set('xvis',m);return ''}
  return ''}
";
    /* LOG reads further back than the board does. All his lines, summaries and
       contexts once it is opened, since a line can stand on a day long after
       the one it was written on; the rest a month at a time, before that month
       is drawn or written to. */
    bool deep; readonly HashSet<string> reached = new HashSet<string>();
    static readonly string[] BY_DAY = { "day", "cell", "ev", "meal", "spend", "session" };
    void Deep()
    {
        if (deep) return;
        deep = true;
        rules.Run(LOGS);
        var q = new List<string[]>();
        Ask(null, q, "note", ""); Ask(null, q, "recap", ""); Ask(null, q, "period", "");
        foreach (string x in new[] { "cell", "spend", "session" }) Ask(null, q, x, "date >= ?", from);
        rules.Feed(rows, q); LogStale();
    }
    /* what changed in the days before the ones the board keeps */
    bool DeepAgain(HashSet<string> t, string late)
    {
        if (!deep) return false;
        var q = new List<string[]>();
        Ask(t, q, "recap", "updated_at >= ?", late);
        foreach (string x in BY_DAY) { Ask(t, q, x, "date < ? and updated_at >= ?", from, late); }
        foreach (string x in new[] { "cell", "spend", "session" }) Ask(t, q, x, "date >= ?", from);
        return q.Count > 0 && rules.Feed(rows, q);
    }
    void LogStale()
    {
        if (!deep) return;
        string first = rows.One("select min(date) from rows where type in ('note', 'day', 'ev', 'meal', 'spend', 'cell') and deleted = 0 and date glob '[12][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'");
        rules.Run("_lx='';_lfirst=" + Rules.Quote(first));
        if (rules.Ask("_lneed()").ToString() == "") return;
        rules.Run("_ltr=" + Rules.Quote(rows.One("select group_concat(distinct date) from rows where type = 'set' and deleted = 0")) + ".split(',').filter(Boolean)");
    }
    public void LogMoved() { rules.Run("_lx=''"); }
    void Reach(string day)
    {
        if (day.Length < 7 || string.CompareOrdinal(day.Substring(0, 7), from) >= 0) return;
        string ym = day.Substring(0, 7);
        if (!reached.Add(ym)) return;
        var q = new List<string[]>();
        foreach (string x in BY_DAY) Ask(null, q, x, "date >= ? and date < ?", ym + "-01", ym + "-32");
        if (rules.Feed(rows, q)) rules.Run("_lx=''");
    }
    void Near(string v, string day)
    {
        Deep();
        if (day == "") return;
        Reach(day);
        if (v == "w1") { string a = rules.Call("_lunit", v, day).ToString(); Reach(a); }
    }
    public string LogView(string v, string day) { Deep(); if (v == "") v = rules.Call("_lopen").ToString(); Near(v, day); return rules.Call("_log", v, day).ToString(); }
    public string LogMonth(string v, string ym) { Deep(); Reach(ym + "-01"); return rules.Call("_lmonth", v, ym).ToString(); }
    public string LogCall(string fn, params object[] a) { Deep(); return rules.Call(fn, a).ToString(); }
    public string LogDo(string day, string json) { Deep(); Reach(day); string r = Run("_lact", json); rules.Run("_lx=''"); return r; }
}

partial class Board
{
    Grid log, lBody; bool lOn, lHeld; int lAsk, lNavs; string lView = "", lDay = "", lToday = "", lFirst = "", lSaid = "", lPrev = "", lNext = "", lBar = "", lLook = "", lDrawn = "";
    TextBlock lName; Button lBack, lFore, lFilter; StackPanel lStrip, lTasks; TextBlock lHid; string lTask = ""; ScrollViewer lScroll; Bag lNow; double lLeft, lRight, lb = 18, ls = 14, ll = 18;
    Dictionary<string, FrameworkElement> lRows = new Dictionary<string, FrameworkElement>();
    readonly DispatcherTimer lPress = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(60) };

    static DateTime D(string s) { return DateTime.ParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture); }
    static string D(DateTime d) { return d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture); }
    static int Apart(string a, string b) { return (int)Math.Round((D(b) - D(a)).TotalDays); }

    void Log(string view)
    {
        if (!ready) return;
        if (log == null) LogFrame();
        if (!lOn) { Leave(); lOn = true; scroll.Visibility = Visibility.Collapsed; log.Visibility = Visibility.Visible; Docks(dockApps); }
        if (view.Length == 10) { lMark = view; LogTo(lView, view); } else LogTo(view == "" ? lView : view, lDay);
    }
    string lMark = ""; Border lMarked;       /* a day pressed somewhere else is outlined until he touches LOG */
    void LogTo(string view, string day) { lView = view; lDay = day; lPlace = true; LogAgain(); }
    bool lPlace;            /* put the day in focus where it belongs, rather than keep the place */
    void LogAgain()
    {
        string v = lView, d = lDay == lToday ? "" : lDay; int n = ++lAsk;
        brain.Do(() => { if (n != lAsk) return; string s = brain.LogView(v, d); Dispatcher.BeginInvoke(new Action(() => { if (n == lAsk && lOn) LogShow(s); })); });
    }
    void LAct(string day, params object[] a) { LAct(null, day, a); }
    void LAct(Action<Bag> then, string day, params object[] a)
    {
        var l = new List<object>(a); l.Add(lView);
        string j = Bag.Write(l);
        brain.Do(() =>
        {
            string r = brain.LogDo(day, j);
            Dispatcher.BeginInvoke(new Action(() =>
            {
                stale = true; Bag b = Bag.Read(r == "" ? "{}" : r);
                if (b.Has("say")) Undo(b.W("say")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
                if (then != null) then(b);
                if (lOn) LogAgain();
            }));
        });
    }
    void LBack() { brain.Do(() => { brain.Run("_back"); brain.LogMoved(); Dispatcher.BeginInvoke(new Action(() => { stale = true; if (lOn) LogAgain(); })); }); }

    /* ── the bar ── */
    void LogFrame()
    {
        log = new Grid { Visibility = Visibility.Collapsed };
        log.RowDefinitions.Add(new RowDefinition { Height = new GridLength(65) }); log.RowDefinitions.Add(new RowDefinition());
        var bar = new DockPanel { LastChildFill = false, Margin = new Thickness(16, 0, 16, 0) };
        Func<FrameworkElement, string, Action, double, Button> put = (what, says, go, w) =>
        {
            var b = Press(what, says, go); b.Height = 44; if (w > 0) b.Width = w; else b.Padding = new Thickness(16, 0, 16, 0); b.ToolTip = w > 0 ? says : null;
            b.Background = Look.Brush("--surface-1"); b.BorderBrush = Look.Brush("--border"); b.BorderThickness = new Thickness(1); b.Margin = new Thickness(0, 0, 8, 0);
            DockPanel.SetDock(b, Dock.Left); bar.Children.Add(b); return b;
        };
        Func<string, FrameworkElement> cap = s => Paint.Label(s, 12, .08, Look.Brush("--text-2"), true);
        lBack = put(Look.Icon("back", 16, Look.Brush("--text-1")), "Before", () => LogStep(-1), 52); lBack.Margin = new Thickness(0);
        lName = Paint.Say("", 18, Look.Brush("--text-1"), Look.Display, FontWeights.Bold); lName.Margin = new Thickness(8, 0, 8, 0); lName.HorizontalAlignment = HorizontalAlignment.Center; var mid = new Grid { MinWidth = 200 }; mid.Children.Add(lName); DockPanel.SetDock(mid, Dock.Left); bar.Children.Add(mid);
        lFore = put(Look.Icon("next", 16, Look.Brush("--text-1")), "After", () => LogStep(1), 52);
        put(cap("TODAY"), "Today", () => LogTo(lView, lToday), 0);
        lStrip = new StackPanel { Orientation = Orientation.Horizontal, Height = 44 };
        var strip = new Border { Child = lStrip, Height = 50, Background = Look.Brush("--surface-2"), CornerRadius = new CornerRadius(6), Padding = new Thickness(2, 3, 2, 3), Margin = new Thickness(0, 0, 8, 0) };
        DockPanel.SetDock(strip, Dock.Left); bar.Children.Add(strip);
        put(cap("CALENDAR"), "Calendar", () => Go("[\"cal\",\"" + lDay + "\"]"), 0);
        put(cap("TIMELINE"), "Timeline", () => Rest("log", "tl"), 0);
        /* which tasks show, one press, in every view: LogBook.tasks (Tom, 2026-12-31) */
        lTasks = new StackPanel { Orientation = Orientation.Horizontal, Height = 44 };
        var tasks = new Border { Child = lTasks, Height = 50, Background = Look.Brush("--surface-2"), CornerRadius = new CornerRadius(6), Padding = new Thickness(2, 3, 2, 3), Margin = new Thickness(0, 0, 8, 0) };
        DockPanel.SetDock(tasks, Dock.Left); bar.Children.Add(tasks);
        lFilter = put(Look.Icon("filter", 16, Look.Brush("--text-1")), "Filters", null, 52); lFilter.Click += (o, e) => LogFilter(lFilter);
        var add = put(Paint.Label("ADD", 12, .08, Look.Brush("--accent"), true), "Add a line", () => LineBox(null, lView == "d1" ? lDay : lToday), 0); add.BorderBrush = Look.Brush("--accent"); add.Background = Look.Brush("--surface-2");
        lHid = Paint.Say("", 14, Look.Brush("--text-muted")); lHid.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(lHid, Dock.Left); bar.Children.Add(lHid);
        var set = put(Look.Icon("settings", 16, Look.Brush("--text-1")), "Settings", () => Rest("log", "settings"), 52); DockPanel.SetDock(set, Dock.Right); set.Margin = new Thickness(0);
        log.Children.Add(new Border { Child = bar, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
        lBody = new Grid { Background = Look.Brush("--bg") }; SetRow(lBody, 1); log.Children.Add(lBody);
        SizeChanged += (o, e) => { if (lOn && lNow != null) { lSaid = ""; lDrawn = ""; LogAgain(); } };
        lPress.Tick += (o, e) => { if (Mouse.LeftButton == MouseButtonState.Pressed) return; lPress.Stop(); if (lOn) LogAgain(); };
        /* the two side buttons of a mouse go through the views, as on the page */
        log.PreviewMouseDown += (o, e) =>
        {
            lMark = ""; if (lMarked != null) { lMarked.BorderThickness = new Thickness(0); lMarked = null; }
            int go = e.ChangedButton == MouseButton.XButton1 ? 1 : e.ChangedButton == MouseButton.XButton2 ? -1 : 0; if (go == 0 || lNow == null) return;
            var l = lNow.L("strip"); int i = l.FindIndex(x => x.S("id") == lView) + go; e.Handled = true; if (i >= 0 && i < l.Count) LogTo(l[i].S("id"), lDay);
        };
        SetRow(log, 1); Children.Insert(Children.IndexOf(scroll), log);
    }
    /* Done, None, All side by side; in a narrow window one button that goes to the next */
    void TasksShow(Bag b)
    {
        string now = b.S("tasks"); bool slim = ActualWidth < 1480; if (now + slim == lTask) return; lTask = now + slim;
        if (lTasks.IsKeyboardFocusWithin) Focus();
        lTasks.Children.Clear(); var l = b.L("taskl"); int at = l.FindIndex(x => x.S("id") == now);
        Action<string, string, string, bool> put = (name, says, to, on) =>
        {
            var k = Press(Paint.Label(name, 12, .08, Look.Brush(on ? "--text-1" : "--text-muted"), true), "Tasks: " + says, () => LAct("", "tasks", to)); k.ToolTip = says; k.Height = 44; k.Padding = new Thickness(12, 0, 12, 0);
            if (on && !slim) k.Background = Look.Brush("--bg"); lTasks.Children.Add(k);
        };
        if (slim) { put("TASKS: " + l[at].S("name").ToUpperInvariant(), l[at].S("says"), l[(at + 1) % l.Count].S("id"), true); return; }
        var cap = Paint.Label("TASKS", 12, .08, Look.Brush("--text-2"), true); cap.Margin = new Thickness(12, 0, 4, 0); lTasks.Children.Add(cap);
        foreach (Bag x in l) put(x.S("name").ToUpperInvariant(), x.S("says"), x.S("id"), x.S("id") == now);
    }
    void LogStep(int dir) { if (lView == "y") { YearStep(dir); return; } string to = dir < 0 ? lPrev : lNext; if (to != "" && to != lDay) LogTo(lView, to); }
    void LogNav(Bag n)
    {
        lName.Text = n.S("label");
        if (lView == "y") return;
        lPrev = n.S("prev"); lNext = n.S("next"); LogEnds(lPrev != lDay, lNext != lDay);
    }
    void LogEnds(bool back, bool on) { lBack.IsEnabled = back; lBack.Opacity = back ? 1 : .35; lFore.IsEnabled = on; lFore.Opacity = on ? 1 : .35; }

    /* ── the screen ── */
    void LogShow(string s)
    {
        var at = Keyboard.FocusedElement as TextBox;
        if (at != null && lBody.IsAncestorOf(at)) { lHeld = true; return; }           /* never while he is writing in it */
        if (Mouse.LeftButton == MouseButtonState.Pressed && lBody.IsMouseOver) { lPress.Start(); return; }      /* nor between a press and its release */
        lHeld = false;
        bool put = lPlace; lPlace = false;
        if (s == lSaid && !put && lView != "m") return;
        lSaid = s;
        Bag b = lNow = Bag.Read(s); bool mine = IsKeyboardFocusWithin;
        lView = b.S("id"); lDay = b.S("day"); lToday = b.S("today"); lFirst = b.S("first"); lb = b.O("px").N("b"); ls = b.O("px").N("s"); ll = b.O("px").N("l");
        string bar = b.Json("strip") + lView;
        if (bar != lBar)
        {
            if (lStrip.IsKeyboardFocusWithin) Focus();      /* the button pressed is about to go, and the keys with it */
            lBar = bar; lStrip.Children.Clear();
            foreach (Bag v in b.L("strip"))
            {
                string id = v.S("id"); bool on = id == lView;
                var k = Press(Paint.Label(v.S("name"), 12, .08, Look.Brush(on ? "--text-1" : "--text-muted"), true), v.S("name"), () => LogTo(id, lDay)); k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(12, 0, 12, 0);
                if (on) k.Background = Look.Brush("--bg"); lStrip.Children.Add(k);
            }
        }
        lHid.Text = b.S("hid"); TasksShow(b);
        lFilter.BorderBrush = Look.Brush(b.B("filtered") ? "--accent" : "--border");
        if (lView != "m") LogNav(b.O("nav"));
        /* a day's name, its number held to the right of its slot, so every row lines up */
        lLeft = lRight = 0;
        foreach (object o in (System.Collections.IEnumerable)b.Raw("wide")) { var p = (object[])o; lLeft = Math.Max(lLeft, Seen((string)p[0])); lRight = Math.Max(lRight, Seen((string)p[1])); }
        double off = !put && lScroll != null ? lScroll.VerticalOffset : 0; bool atEnd = off > 0 && off >= lScroll.ScrollableHeight - 1; string shape = lView + b.Json("cols") + b.Json("sides") + b.Json("px") + (int)ActualWidth + "x" + (int)ActualHeight;
        if (lView == "m") MonthShow(b, put, shape);
        else
        {
            lDrawn = ""; lMonths = null;
            var was = lRows; lRows = new Dictionary<string, FrameworkElement>();
            lBody.Children.Clear(); lBody.ColumnDefinitions.Clear(); lBody.RowDefinitions.Clear();
            if (lView == "d1") DayShow(b, was); else if (lView == "w1") WeekShow(b, was); else YearShow(b);
            if (b.S("none") != "" && lView != "y") { var e = Quiet(b.S("none")); e.HorizontalAlignment = HorizontalAlignment.Center; e.VerticalAlignment = VerticalAlignment.Center; e.IsHitTestVisible = false; SetRowSpan(e, 2); SetColumnSpan(e, 2); lBody.Children.Add(e); }
            lBody.UpdateLayout();
            if (lView == "y" && put) YearPlace(lDay); else if (off > 0) lScroll.ScrollToVerticalOffset(atEnd ? lScroll.ScrollableHeight : off);      /* a line come in while he is at the end keeps the end */
        }
        if (mine && !IsKeyboardFocusWithin) Focus();
    }
    readonly Dictionary<string, double> seen = new Dictionary<string, double>();
    double Seen(string s) { double w; string k = lb + s; if (s == "") return 0; if (!seen.TryGetValue(k, out w)) seen[k] = w = Math.Ceiling(Paint.Wide(Paint.Say(s, lb, Brushes.Black, Look.Display, FontWeights.Bold))); return w; }
    FrameworkElement LabelOf(Bag x, double px, FontFamily f, FontWeight w, Brush left, Brush right, double wide)
    {
        var l = x.W("lab"); var g = new Grid { Width = wide, HorizontalAlignment = HorizontalAlignment.Left };
        if (l[0] != "") { var a = Paint.Say(l[0], px, l[1] == "" ? right : left, f, w); g.Children.Add(a); }
        var n = Paint.Say(l[1], px, right, f, w); n.HorizontalAlignment = l[0] == "" ? HorizontalAlignment.Left : HorizontalAlignment.Right; g.Children.Add(n);
        return g;
    }
    static FrameworkElement Pressable(FrameworkElement e, string says, Action go)
    {
        var b = new Border { Child = e, Background = Brushes.Transparent, Cursor = Cursors.Hand }; AutomationProperties.SetName(b, says);
        b.MouseLeftButtonUp += (o, a) => { a.Handled = true; go(); }; return b;
    }

    /* a box that reads as his words until it is pressed. Leaving saves, Escape
       puts back what was there; Enter saves too where one line is the point. */
    TextBox LBox(string text, double px, FontWeight w, string says, bool enter, Action<string> save)
    {
        var t = new TextBox { Style = (Style)Resources["words"], Text = text, FontSize = px, FontWeight = w, FontFamily = Look.Body, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, Background = Brushes.Transparent, VerticalAlignment = VerticalAlignment.Top };
        t.SetValue(TextBlock.LineHeightProperty, px * 1.25); AutomationProperties.SetName(t, says);
        bool gone = false;
        t.PreviewKeyDown += (o, e) =>
        {
            if (e.Key == Key.Escape) { e.Handled = true; t.Text = text; Focus(); }
            else if (e.Key == Key.Enter && (enter && Keyboard.Modifiers == ModifierKeys.None || Keyboard.Modifiers == ModifierKeys.Control)) { e.Handled = true; Focus(); }
        };
        t.LostKeyboardFocus += (o, e) =>
        {
            if (gone || !lOn && t.Text == text) return;
            if (t.Text != text) { gone = true; save(t.Text); } else if (lHeld) { lHeld = false; LogAgain(); }
        };
        t.GotKeyboardFocus += (o, e) => gone = false;
        return t;
    }
    TextBox CellBox(string day, string k, string name, string text, double px, bool enter) { return LBox(text, px, k == "sum" && lView == "m" ? FontWeights.Bold : FontWeights.Medium, name, enter, v => LAct(day, "cell", day, k, v)); }
    TextBox GotBox(Bag g) { var t = LBox(g.S("t"), lb, FontWeights.Medium, "Ticked todo", true, v => LAct(g.S("d"), "got", g.S("d"), g.S("k"), System.Text.RegularExpressions.Regex.Replace(v, "\\s+", " ").Trim())); t.Foreground = Look.Brush("--text-2"); return t; }

    /* ── one line ── */
    static string PriOf(Bag x, string none) { int n = (int)x.N("pri"); return n > 0 ? PRI[n] : none; }
    /* the words of a line, then its time, its mood and how long it has waited.
       `dot` marks the days with a dot, as STATUS's page does */
    TextBlock LineWords(Bag x, double px, FontWeight w, bool dot)
    {
        bool done = x.B("done");
        var t = Paint.Wrap(Paint.Say("", px, Look.Brush(done ? "--text-muted" : "--text-1"), null, w), px * 1.6);
        int from = t.Inlines.Count;
        if (x.S("link") != "") { var ws = Words(x.S("text"), x.S("link"), px, t.Foreground); var h = ws.Inlines.FirstInline; ws.Inlines.Clear(); t.Inlines.Add(h); } else t.Inlines.Add(new Run(x.S("text")));
        Action<string, Brush, FontFamily, double> small = (s, b, f, o) => { if (s == "") return; Brush u = b; if (o < 1) { u = b.Clone(); u.Opacity = o; } t.Inlines.Add(new Run("  " + s) { FontFamily = f, FontSize = 12, FontWeight = FontWeights.Normal, Foreground = u }); };
        small(x.S("at"), Look.Brush("--accent"), Paint.Mono, x.B("wrote") ? .6 : 1);
        small(x.S("mood") == "" ? "" : "mood " + x.S("mood"), Look.Brush("--text-muted"), Paint.Mono, 1); small(x.S("feel"), Look.Brush("--text-muted"), Look.Body, 1); small(x.S("days") == "" ? "" : x.S("days") + "d", Look.Brush("--text-muted"), Look.Body, 1);
        if (dot && x.S("days") != "") { var last = t.Inlines.LastInline; t.Inlines.Remove(last); t.Inlines.Add(new Run("  \u2022 ") { FontSize = 18, FontWeight = FontWeights.Bold, Foreground = Look.Brush("--warn") }); t.Inlines.Add(new Run(x.S("days") + "d") { FontSize = 12, FontFamily = Paint.Mono, Foreground = Look.Brush("--text-2") }); }
        if (done || x.B("cancelled")) { int i = 0; foreach (Inline n in t.Inlines) if (i++ >= from) n.TextDecorations = TextDecorations.Strikethrough; }
        return t;
    }
    FrameworkElement LLine(Bag x)
    {
        string d = x.S("d"), id = x.S("k"); bool done = x.B("done");
        var g = new Grid { Background = Brushes.Transparent, Cursor = Cursors.Hand };
        g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(28) }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); g.ColumnDefinitions.Add(new ColumnDefinition());
        Brush ink = Look.Brush(done ? "--text-muted" : PriOf(x, "--accent"));
        FrameworkElement mark = x.S("mark") == "" ? new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1), BorderBrush = ink, Background = done ? Look.Brush("--text-muted") : null }
            : (FrameworkElement)Paint.Say(x.S("mark"), 16, ink, Paint.Mono, FontWeights.Bold);
        mark.HorizontalAlignment = HorizontalAlignment.Center; mark.VerticalAlignment = VerticalAlignment.Center;
        if (x.S("kind") == "todo")
        {
            var k = Press(mark, (x.B("did") ? "Untick: " : "Tick: ") + x.S("text"), () => LAct(d, "tick", d, id)); k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-14, -8, 0, -8); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top;
            Panel.SetZIndex(k, 1); g.Children.Add(k);
        }
        else { var m = new Grid { Width = 16, Height = lb * 1.6, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top }; m.Children.Add(mark); g.Children.Add(m); }
        var t = LineWords(x, lb, FontWeights.Medium, false);
        if (x.N("pri") > 0)
        {
            var chip = new Border { BorderBrush = Look.Brush(PriOf(x, "")), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(3), Height = 17, Padding = new Thickness(4, 0, 4, 0), Margin = new Thickness(0, Math.Round((lb * 1.6 - 17) / 2), 8, 0), VerticalAlignment = VerticalAlignment.Top, Child = Paint.Say("P" + x.S("pri"), 12, Look.Brush("--text-2"), null, FontWeights.Medium) };
            SetColumn(chip, 1); g.Children.Add(chip);
        }
        if (x.B("cancelled")) g.Opacity = .45;
        SetColumn(t, 2); g.Children.Add(t);
        g.MouseLeftButtonUp += (o, e) => { e.Handled = true; LineBox(x, x.S("day")); };
        g.MouseRightButtonUp += (o, e) => { e.Handled = true; LMenu(x); };
        g.Margin = new Thickness(0, 0, 0, 4);
        return g;
    }
    FrameworkElement LKept(string kind, Bag x, Dictionary<string, FrameworkElement> was, Func<FrameworkElement> make)
    {
        string k = kind + lb + x.All(); FrameworkElement e;
        if (was.TryGetValue(k, out e)) { was.Remove(k); var p = e.Parent as Panel; if (p != null) p.Children.Remove(e); } else e = make();
        lRows[k] = e; return e;
    }
    FrameworkElement LLines(Bag page, Dictionary<string, FrameworkElement> was)
    {
        string day = page.S("d"), how = page.S("group"); var sets = page.L("sets");
        Panel all = how == "cols" ? (Panel)new System.Windows.Controls.Primitives.UniformGrid { Columns = 2 } : new StackPanel { MaxWidth = 924, HorizontalAlignment = HorizontalAlignment.Stretch };
        int i = 0;
        foreach (Bag s in sets)
        {
            var p = new StackPanel(); if (how == "cols" && i > 0) p.Margin = new Thickness(32, 0, 0, 0);
            if (s.S("name") != "") p.Children.Add(Paint.Label(s.S("name"), 14, .04, Look.Brush("--text-muted")));
            foreach (Bag x in s.L("l")) { Bag v = x; p.Children.Add(LKept("l", v, was, () => LLine(v))); }
            all.Children.Add(how == "stack" && i > 0 ? new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 0, 0), Margin = new Thickness(0, 8, 0, 0), Padding = new Thickness(0, 12, 0, 0) } : (UIElement)p);
            i++;
        }
        var g = new Grid { Margin = new Thickness(32, 8, 16, 8) };
        if (how != "cols") { g.ColumnDefinitions.Add(new ColumnDefinition { MaxWidth = 924 }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(0) }); all.MaxWidth = double.PositiveInfinity; }
        g.Children.Add(all); return g;
    }
    /* blank space on a day adds to it; a right press is the day's menu */
    void DayFace(FrameworkElement e, string day, string name)
    {
        e.Cursor = Cursors.Hand;
        e.MouseLeftButtonUp += (o, a) => { if (a.Handled) return; a.Handled = true; LineBox(null, day); };
        e.MouseRightButtonUp += (o, a) => { if (a.Handled) return; a.Handled = true; Drop(null, Item("Open", () => LogTo("d1", day)), Item("Write about it", () => SumBox("day", day, day, day, name)), Item("Add a bullet", () => LineBox(null, day))); };
    }

    /* ── Day ── */
    void DayShow(Bag b, Dictionary<string, FrameworkElement> was)
    {
        Bag p = b.O("page"); string day = p.S("d");
        lBody.RowDefinitions.Add(new RowDefinition { Height = new GridLength(35) }); lBody.RowDefinitions.Add(new RowDefinition());
        var cols = b.L("cols"); cols.RemoveAll(c => c.S("kind") == "sum" && b.L("cols").Exists(x => x.S("k") == "d"));
        lBody.Children.Add(Heads(cols, null, true));
        var g = new Grid { Background = Brushes.Transparent }; Across(g, cols, true); int i = 0;
        foreach (Bag c in cols)
        {
            string k = c.S("k"); FrameworkElement e; Bag x = p.O("cells").O(k);
            if (k == "d")
            {
                var s = new StackPanel(); s.Children.Add(Band(p, true)); s.Children.Add(LLines(p, was)); e = s;
            }
            else if (c.S("kind") == "text")
            {
                var s = new Grid { MinHeight = 190 }; s.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); s.RowDefinitions.Add(new RowDefinition());
                var got = new StackPanel { Margin = new Thickness(12, 8, 12, 0) }; foreach (Bag q in x.L("got")) got.Children.Add(GotBox(q));
                if (x.L("got").Count > 0) s.Children.Add(got);
                var t = CellBox(day, k, c.S("name") + ", " + p.S("name"), x.S("t"), lb, false); t.VerticalAlignment = VerticalAlignment.Stretch; t.Padding = new Thickness(12, 8, 12, 8); SetRow(t, 1); s.Children.Add(t);
                e = new Border { Child = s, Margin = new Thickness(12, 8, 12, 8), VerticalAlignment = VerticalAlignment.Top, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(3) };
            }
            else { e = Figure(x, lb); e.VerticalAlignment = VerticalAlignment.Top; e.Margin = new Thickness(12, 8, 12, 0); }
            SetColumn(e, i++); g.Children.Add(e);
        }
        lScroll = Scrolls(g); if (p.B("today")) g.Children.Add(Bar(g)); DayFace(g, day, p.S("name")); SetRow(lScroll, 1); lBody.Children.Add(lScroll);
    }
    static Border Bar(Grid g) { var a = new Border { Width = 4, Background = Look.Brush("--accent"), HorizontalAlignment = HorizontalAlignment.Left, IsHitTestVisible = false }; if (g.ColumnDefinitions.Count > 0) SetColumnSpan(a, g.ColumnDefinitions.Count); return a; }
    static ScrollViewer Scrolls(FrameworkElement e) { var s = new ScrollViewer { Content = e, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false }; s.SizeChanged += (o, a) => e.MinHeight = a.NewSize.Height; return s; }
    /* the date, and in Day his summary growing beside it */
    FrameworkElement Band(Bag p, bool sum)
    {
        string day = p.S("d"); bool now = p.B("today");
        var h = new Grid(); h.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); h.ColumnDefinitions.Add(new ColumnDefinition());
        Brush ink = Look.Brush(now ? "--accent" : "--text-2");
        var l = Pressable(LabelOf(p, lb, Look.Display, FontWeights.Bold, ink, ink, lLeft + 11 + lRight), "Open " + p.S("name"), () => LogTo("d1", day)); l.VerticalAlignment = VerticalAlignment.Top; l.Height = 24; l.Margin = new Thickness(0, 0, 16, 0); h.Children.Add(l);
        if (sum && p.O("cells").Has("sum")) { var t = CellBox(day, "sum", "Summary, " + p.S("name"), p.O("cells").O("sum").S("t"), lb, true); t.MaxLength = 240; t.MaxWidth = 864; t.HorizontalAlignment = HorizontalAlignment.Stretch; var w = new Grid(); w.ColumnDefinitions.Add(new ColumnDefinition { MaxWidth = 864 }); w.Children.Add(t); SetColumn(w, 1); h.Children.Add(w); }
        return new Border { Child = h, MinHeight = 40, Padding = new Thickness(16, 8, 16, 8), Background = Look.Brush(now ? "--surface-3" : "--surface-1") };
    }
    static FrameworkElement Figure(Bag x, double px)
    {
        var t = Paint.Say(x.S("v"), px, Look.Brush("--text-1"), Look.Display, FontWeights.Bold); t.HorizontalAlignment = HorizontalAlignment.Right;
        if (x.S("u") != "") t.Inlines.Add(new Run(" " + x.S("u")) { FontFamily = Look.Body, FontWeight = FontWeights.Medium, FontSize = 14, Foreground = Look.Brush("--text-muted") });
        return t;
    }
    /* the columns, the same widths in the heading and in every row */
    static void Across(Grid g, List<Bag> cols, bool one)
    {
        bool set = !one && cols.Exists(c => c.S("k") == "d" && c.N("w") > 0);
        for (int i = 0; i < cols.Count; i++)
        {
            bool d = cols[i].S("k") == "d"; double w = cols[i].N("w");
            g.ColumnDefinitions.Add(d && (one || w == 0) ? new ColumnDefinition { MinWidth = 256 } : set && i == cols.Count - 1 ? new ColumnDefinition { MinWidth = w } : new ColumnDefinition { Width = new GridLength(w) });
        }
    }
    FrameworkElement Heads(List<Bag> cols, List<Bag> sides, bool one)
    {
        var all = new DockPanel { LastChildFill = true, Background = Look.Brush("--surface-1") };
        Func<string, FrameworkElement> say = s => { var t = Paint.Trim(Paint.Say(s, 14, Look.Brush("--text-muted"), null, FontWeights.Medium)); t.Margin = new Thickness(12, 0, 8, 0); return t; };
        if (sides != null) for (int i = 0; i < sides.Count; i++) { var h = new Border { Width = sides[i].N("w"), Child = say(sides[i].S("name")), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, i == sides.Count - 1 ? 1 : 0, 0) }; DockPanel.SetDock(h, Dock.Left); all.Children.Add(h); }
        var g = new Grid(); Across(g, cols, one); for (int i = 0; i < cols.Count; i++) { var h = say(cols[i].S("name")); SetColumn(h, i); g.Children.Add(h); }
        all.Children.Add(g);
        var b = new Border { Child = all, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1), Background = Look.Brush("--surface-1") };
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; ColMenu(); };
        return b;
    }
    void ColMenu()
    {
        string v = lView;
        brain.Do(() => { string s = brain.LogCall("_lheads", v); Dispatcher.BeginInvoke(new Action(() =>
        {
            var l = new List<object>();
            foreach (Bag c in Bag.Read(s).L("l")) { Bag k = c; l.Add(Faced(k.S("t"), k.B("on") ? (FrameworkElement)Look.Icon("done", 16, Look.Brush("--accent")) : new Border { Width = 16 }, () => LAct("", k.B("side") ? "side" : "col", k.S("k")))); }
            Drop(null, l.ToArray());
        })); });
    }

    /* ── Week ── */
    void WeekShow(Bag b, Dictionary<string, FrameworkElement> was)
    {
        lBody.ColumnDefinitions.Add(new ColumnDefinition { MaxWidth = 640 }); lBody.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        double w = Math.Min(640, ActualWidth / 2); lBody.ColumnDefinitions[0].Width = new GridLength(w);
        var rows = b.L("rows"); var side = new Grid(); int i = 0;
        double least = Math.Max(44, (ActualHeight - HEAD - 1 - 65) / 7);
        foreach (Bag r in rows)
        {
            Bag x = r; side.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); bool on = x.B("on");
            var s = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(on ? 20 : 24, 12, 24, 12) };
            s.Children.Add(Paint.Trim(Paint.Say(x.S("name"), lb, Look.Brush(on || x.B("today") ? "--accent" : "--text-2"), Look.Display, FontWeights.Bold)));
            if (x.S("text") != "") { var t = Paint.Wrap(Paint.Say(x.S("text"), lb, Look.Brush("--text-1"), null, FontWeights.Medium), lb * 1.25); t.Margin = new Thickness(0, 4, 0, 0); s.Children.Add(t); }
            var k = new Border { Child = s, MinHeight = least, Cursor = Cursors.Hand, Background = on ? Look.Brush("--surface-3") : Brushes.Transparent, BorderBrush = Look.Brush(on ? "--accent" : "--border"), BorderThickness = on ? new Thickness(4, 0, 0, 0) : new Thickness(0, i > 0 ? 1 : 0, 0, 0) }; AutomationProperties.SetName(k, x.S("name"));
            if (!on) { k.MouseEnter += (o, e) => k.Background = Look.Brush("--surface-2"); k.MouseLeave += (o, e) => k.Background = Brushes.Transparent; }
            k.MouseLeftButtonUp += (o, e) => { e.Handled = true; LogTo("w1", x.S("d")); };
            k.MouseRightButtonUp += (o, e) => { e.Handled = true; string d = x.S("d"); Drop(null, Item("Open", () => LogTo("d1", d)), Item("Write about it", () => SumBox("day", d, d, d, x.S("name"))), Item("Add a bullet", () => LineBox(null, d))); };
            SetRow(k, i++); side.Children.Add(k);
        }
        var left = new Border { Background = Look.Brush("--surface-1"), Child = new ScrollViewer { Content = side, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false } };
        lBody.Children.Add(left);

        Bag p = b.O("page"); string day = p.S("d"); var all = new StackPanel(); all.Children.Add(Band(p, false));
        var g = new Grid { Margin = new Thickness(16, 0, 16, 8) }; g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto, MaxWidth = 192 }); g.ColumnDefinitions.Add(new ColumnDefinition()); int n = 0;
        foreach (Bag c in b.L("cols"))
        {
            string k = c.S("k"); Bag x = p.O("cells").O(k); if (k == "d" || c.S("kind") == "n" && x.S("v") == "") continue;
            g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto, MinHeight = 38 });
            var l = Paint.Wrap(Paint.Say(c.S("name"), ls, Look.Brush("--text-muted"), null, FontWeights.Medium), ls * 1.3); l.VerticalAlignment = VerticalAlignment.Top; l.Margin = new Thickness(0, 11, 16, 8); SetRow(l, n); g.Children.Add(l);
            FrameworkElement e;
            if (c.S("kind") == "n") { e = Figure(x, lb); e.HorizontalAlignment = HorizontalAlignment.Left; e.Margin = new Thickness(0, 8, 0, 8); }
            else
            {
                var s = new StackPanel { Margin = new Thickness(0, 8, 0, 8) }; foreach (Bag q in x.L("got")) s.Children.Add(GotBox(q));
                var t = CellBox(day, k, c.S("name") + ", " + p.S("name"), x.S("t"), lb, k == "sum"); if (k == "sum") { t.MaxLength = 240; } if (x.L("got").Count > 0) t.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(t); e = s;
            }
            SetColumn(e, 1); SetRow(e, n++); g.Children.Add(e);
        }
        all.Children.Add(g); all.Children.Add(new Border { Height = 1, Background = Look.Brush("--border") }); all.Children.Add(LLines(p, was));
        var face = new Grid { Background = Brushes.Transparent }; face.Children.Add(all); if (p.B("today")) face.Children.Add(Bar(face));
        lScroll = Scrolls(face); DayFace(face, day, p.S("name")); SetColumn(lScroll, 1); lBody.Children.Add(lScroll);
    }

    /* ── Month: every day there is, a line each, drawn a month at a time around what is on screen ── */
    class Stretch { public string Said = ""; public readonly List<UIElement> On = new List<UIElement>(); public readonly List<Sticky> Names = new List<Sticky>(); }
    class Sticky { public double Top, High; public FrameworkElement What; }
    Dictionary<string, Stretch> lMonths; Canvas lDays; double lRow; int lCount; bool lDesc; List<Bag> lCols, lSides; double lSide; string lTop = "";
    void MonthShow(Bag b, bool put, string shape)
    {
        int was = lCount; double off = lScroll != null ? lScroll.VerticalOffset : 0, row = lRow;
        lCount = Apart(lFirst, lToday) + 1; shape += lFirst + b.S("desc") + lToday;
        bool same = shape == lDrawn && lMonths != null;
        if (!same)
        {
            lDrawn = shape; lDesc = b.B("desc"); lMonths = new Dictionary<string, Stretch>(); lRows.Clear();
            lCols = b.L("cols"); lSides = b.L("sides"); lSide = 0;
            var sides = new List<Bag>(); foreach (Bag s in lSides) { double w = s.N("w") > 0 ? s.N("w") : Math.Min(256, Math.Max(128, Math.Round(ActualWidth * .14))); sides.Add(new Bag(new Dictionary<string, object> { { "k", s.S("k") }, { "name", s.S("name") }, { "w", w } })); lSide += w; } lSides = sides;
            double high = Math.Max(200, ActualHeight - HEAD - 1 - 65 - 35);
            lRow = Math.Max(24, Math.Floor(high / 31));
            lBody.Children.Clear(); lBody.ColumnDefinitions.Clear(); lBody.RowDefinitions.Clear();
            lBody.RowDefinitions.Add(new RowDefinition { Height = new GridLength(35) }); lBody.RowDefinitions.Add(new RowDefinition());
            lBody.Children.Add(Heads(lCols, lSides, false));
            lDays = new Canvas { Height = lCount * lRow, Background = Look.Brush("--bg"), HorizontalAlignment = HorizontalAlignment.Stretch };
            lScroll = new ScrollViewer { Content = lDays, VerticalScrollBarVisibility = ScrollBarVisibility.Hidden, Focusable = false };
            lScroll.ScrollChanged += (o, e) => { if (lView == "m") Scrolled(e.VerticalChange != 0); };
            SetRow(lScroll, 1); lBody.Children.Add(lScroll); lBody.UpdateLayout();
        }
        else foreach (var m in lMonths) { if (lMark != "" && lMark.StartsWith(m.Key)) m.Value.Said = ""; MonthAsk(m.Key, m.Value); }
        lTop = "";
        if (put || !same && was == 0) { lHold = lDay; lScroll.ScrollToVerticalOffset(Place(Apart(lFirst, lDay)) * lRow); }
        /* the rows are another height now: the end stays the end, anywhere else keeps its day */
        else if (!same) lScroll.ScrollToVerticalOffset(off > 0 && lDay == (lDesc ? lFirst : lToday) ? lScroll.ScrollableHeight : off / row * lRow);
        lScroll.UpdateLayout(); Scrolled(false); lHold = "";
    }
    string lHold = "";
    int Place(int i) { return lDesc ? lCount - 1 - i : i; }
    string DayAt(int place) { return D(D(lFirst).AddDays(Place(Math.Max(0, Math.Min(lCount - 1, place))))); }
    void Scrolled(bool moved)
    {
        if (lMonths == null || lCount == 0) return;
        double y = lScroll.VerticalOffset, h = lScroll.ViewportHeight; if (h <= 0) return;
        /* the months on screen, and a screen either side */
        int a = (int)Math.Floor((y - h / 2) / lRow), z = (int)Math.Ceiling((y + h * 1.5) / lRow);
        string m1 = DayAt(a).Substring(0, 7), m2 = DayAt(z).Substring(0, 7); if (string.CompareOrdinal(m1, m2) > 0) { string t = m1; m1 = m2; m2 = t; }
        foreach (string k in new List<string>(lMonths.Keys)) if (string.CompareOrdinal(k, m1) < 0 || string.CompareOrdinal(k, m2) > 0) { foreach (UIElement e in lMonths[k].On) lDays.Children.Remove(e); lMonths.Remove(k); }
        for (DateTime d = D(m1 + "-01"); string.CompareOrdinal(D(d).Substring(0, 7), m2) <= 0; d = d.AddMonths(1)) { string k = D(d).Substring(0, 7); if (!lMonths.ContainsKey(k)) MonthAsk(k, lMonths[k] = new Stretch()); }
        /* a name stays in sight while its days are */
        foreach (Stretch s in lMonths.Values) foreach (Sticky n in s.Names) Stick(n, y);
        double top = y / lRow, end = (y + h - 1) / lRow; int i = (int)top, j = (int)end; if (top - i > .5 && i + 1 < lCount) i++; if (end - j < .5 && j > 0) j--; j = Math.Max(i, Math.Min(j, lCount - 1));
        string da = DayAt(i), dz = DayAt(j), key = da + dz;
        /* where he is, for the other views and the arrows: the day put there, until he scrolls away from it */
        double max = lScroll.ScrollableHeight;
        if (moved && lHold == "") lDay = max > 0 && y >= max - 1 ? DayAt(lCount - 1) : da; 
        if (moved && lHold != "") { lDay = lHold; lHold = ""; }
        if (key + lDay == lTop) return;
        lTop = key + lDay; string v = lView, f = lDay; int q = ++lNavs;
        if (string.CompareOrdinal(da, dz) > 0) { string t = da; da = dz; dz = t; }
        brain.Do(() => { if (q != lNavs) return; string s = brain.LogCall("_lnav", v, f, da, dz); Dispatcher.BeginInvoke(new Action(() => { if (q == lNavs && lView == "m" && lOn) LogNav(Bag.Read(s)); })); });
    }
    static void Stick(Sticky n, double y) { double d = Math.Max(0, Math.Min(y - n.Top, n.High - n.What.DesiredSize.Height)); var t = (TranslateTransform)n.What.RenderTransform; if (t.Y != d) t.Y = d; }
    void MonthAsk(string ym, Stretch s)
    {
        brain.Do(() => { string r = brain.LogMonth("m", ym); Dispatcher.BeginInvoke(new Action(() => { Stretch now; if (lMonths == null || !lMonths.TryGetValue(ym, out now) || now != s || s.Said == r) return; s.Said = r; MonthDraw(s, Bag.Read(r)); })); });
    }
    void MonthDraw(Stretch s, Bag b)
    {
        foreach (UIElement e in s.On) lDays.Children.Remove(e); s.On.Clear(); s.Names.Clear();
        if (!b.Has("m")) return;
        double x = 0;
        foreach (Bag side in lSides)
        {
            bool mo = side.S("k") == "m"; double w = side.N("w");
            foreach (Bag k in mo ? new List<Bag> { b.O("m") } : b.L("w")) { var e = Block(k, mo, w, s); Canvas.SetLeft(e, x); s.On.Add(e); lDays.Children.Add(e); }
            x += w;
        }
        var days = b.L("days"); int at = (int)b.N("i");
        for (int i = 0; i < days.Count; i++)
        {
            int p = Place(at + i); Bag above = i + (lDesc ? 1 : -1) >= 0 && i + (lDesc ? 1 : -1) < days.Count ? days[i + (lDesc ? 1 : -1)] : null;
            var r = MonthRow(days[i], p == 0, above == null || above.B("alt") != days[i].B("alt")); r.Height = lRow; Canvas.SetTop(r, p * lRow); Canvas.SetLeft(r, lSide);
            r.SetBinding(WidthProperty, new System.Windows.Data.Binding("ActualWidth") { Source = lDays, Converter = Less.One, ConverterParameter = lSide });
            s.On.Add(r); lDays.Children.Add(r);
        }
        foreach (Sticky n in s.Names) { n.What.Measure(new Size(400, double.PositiveInfinity)); Stick(n, lScroll.VerticalOffset); }
    }
    class Less : System.Windows.Data.IValueConverter
    {
        public static readonly Less One = new Less();
        public object Convert(object v, Type t, object p, CultureInfo c) { return Math.Max(0, (double)v - (double)p); }
        public object ConvertBack(object v, Type t, object p, CultureInfo c) { throw new NotSupportedException(); }
    }
    FrameworkElement Block(Bag k, bool mo, double w, Stretch st)
    {
        int n = (int)k.N("n"), a = (int)k.N("i"); double top = Math.Min(Place(a), Place(a + n - 1)) * lRow, high = n * lRow;
        var s = new StackPanel { Width = Math.Max(20, w - 24), Margin = new Thickness(12, 8, 12, 0), HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, RenderTransform = new TranslateTransform() };
        string kind = k.S("kind"), p0 = k.S("p0"), from = k.S("from"), to = k.S("to"), name = k.S("name"); double lh = mo ? ll * 1.25 : 17.5;
        var t = Paint.Trim(mo ? Paint.Say(name, ll, Look.Brush("--text-1"), Look.Display, FontWeights.Bold) : Paint.Say(name, 14, Look.Brush("--text-muted"), null, FontWeights.Medium)); if (!mo) t.Opacity = .6; Paint.Wrap(t, lh); t.TextWrapping = TextWrapping.NoWrap;
        Action open = () => LogTo(mo ? "m" : "w1", lDesc ? to : from);
        var l = Pressable(t, "Open " + name, open); l.HorizontalAlignment = HorizontalAlignment.Left;
        if (high >= lh + 8) s.Children.Add(l);
        int lines = (int)Math.Floor((high - 16 - lh) / (ls * 1.25));
        if (k.S("said") != "" && lines > 0) { var u = Paint.Trim(Paint.Wrap(Paint.Say(k.S("said"), ls, Look.Brush("--text-1"), null, mo ? FontWeights.Medium : FontWeights.Bold), ls * 1.25)); u.MaxHeight = lines * ls * 1.25; u.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(u); }
        var b = new Border { Child = !mo || lSides.Count == 1 ? (UIElement)Edged(s) : s, Width = w, Height = high, ClipToBounds = true, Cursor = Cursors.Hand, Background = Look.Brush(mo ? k.B("alt") ? "--surface-2" : "--surface-1" : k.B("alt") ? "--surface-2" : "--bg"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(0, top > 0 ? 1 : 0, 0, 0) };
        Canvas.SetTop(b, top); st.Names.Add(new Sticky { Top = top, High = high, What = s }); b.ToolTip = null;
        b.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; SumBox(kind, from, to, p0, name); };
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; Drop(null, Item("Open", open), Item("Write about it", () => SumBox(kind, from, to, p0, name))); };
        return b;
    }
    static Grid Edged(UIElement e) { var g = new Grid(); g.Children.Add(e); g.Children.Add(new Border { Width = 1, HorizontalAlignment = HorizontalAlignment.Right, Background = Look.Brush("--border") }); return g; }
    FrameworkElement MonthRow(Bag p, bool first, bool turn)
    {
        string day = p.S("d"); bool now = p.B("today"), nil = p.B("nil"); var g = new Grid(); Across(g, lCols, false); int i = 0;
        foreach (Bag c in lCols)
        {
            string k = c.S("k"); Bag x = p.O("cells").O(k); FrameworkElement e;
            if (k == "d")
            {
                var w = now ? FontWeights.Bold : FontWeights.Medium; Brush l = Look.Brush(now ? "--accent" : "--text-muted"), r = Look.Brush(now ? "--accent" : nil ? "--text-muted" : "--text-2");
                double wide = Math.Ceiling((lLeft + lRight) * ls / lb) + 8;
                /* he may have dragged the column narrower than the date: smaller, never cut */
                var fit = new Viewbox { Child = LabelOf(p, ls, Look.Body, w, l, r, wide), StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left };
                e = Pressable(fit, "Open " + p.S("name"), () => LogTo("d1", day)); e.HorizontalAlignment = HorizontalAlignment.Left; ((Border)e).Padding = new Thickness(12, 0, 4, 0);
            }
            else if (c.S("kind") == "n") { e = Figure(x, ls); e.VerticalAlignment = VerticalAlignment.Center; e.Margin = new Thickness(0, 0, 12, 0); }
            else e = InPlace(day, k, c.S("name") + ", " + p.S("name"), x);
            SetColumn(e, i++); g.Children.Add(e);
        }
        if (now) { var a = Bar(g); a.Margin = new Thickness(0, -1, 0, 0); g.Children.Add(a); }
        if (day == lMark) { lMarked = new Border { BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(2), IsHitTestVisible = false }; SetColumnSpan(lMarked, lCols.Count); g.Children.Add(lMarked); }
        var b = new Border { Child = g, ClipToBounds = true, Background = Look.Brush(now ? "--surface-3" : p.B("alt") ? "--surface-2" : "--bg"), BorderBrush = Look.Brush(turn || p.B("m0") && !lDesc ? "--border-strong" : "--border"), BorderThickness = new Thickness(0, first ? 0 : 1, 0, 0) };
        DayFace(b, day, p.S("name")); return b;
    }
    /* words in a row of the month: a line of text, a box once pressed */
    FrameworkElement InPlace(string day, string k, string name, Bag x)
    {
        var g = new Grid { Background = Brushes.Transparent, Cursor = Cursors.IBeam, ClipToBounds = true }; bool sum = k == "sum"; string text = x.S("t"); var got = x.L("got");
        Action<TextBox> edit = t => { t.TextWrapping = sum ? TextWrapping.NoWrap : TextWrapping.Wrap; t.VerticalAlignment = VerticalAlignment.Center; t.Margin = new Thickness(12, 0, 12, 0); t.FontSize = ls; t.MaxHeight = lRow - 2; if (sum) t.MaxLength = 240;
            var had = g.Children[0]; g.Children.Clear(); g.Children.Add(t); t.LostKeyboardFocus += (o, e) => { if (t.Text == t.Tag as string) { g.Children.Clear(); g.Children.Add(had); } }; t.Tag = t.Text; t.Focus(); t.CaretIndex = t.Text.Length; };
        if (text == "" && got.Count > 0)
        {
            var s = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(12, 0, 12, 0) };
            foreach (Bag q in got) { Bag v = q; var w = Paint.Say(v.S("t"), ls, Look.Brush("--text-muted"), null, FontWeights.Medium); w.Margin = new Thickness(0, 0, 12, 0); w.MouseLeftButtonUp += (o, e) => { e.Handled = true; edit(GotBox(v)); }; s.Children.Add(w); }
            g.Children.Add(s);
        }
        else { var t = Paint.Say(text.Split('\n')[0], ls, Look.Brush(sum ? "--text-1" : "--text-2"), null, sum ? FontWeights.Bold : FontWeights.Medium); t.Margin = new Thickness(12, 0, 0, 0); g.Children.Add(t); }
        AutomationProperties.SetName(g, name);
        g.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; if (!(g.Children[0] is TextBox)) edit(CellBox(day, k, name, text, ls, sum)); };
        return g;
    }

    /* ── Year ── */
    readonly List<KeyValuePair<string, FrameworkElement>> lYear = new List<KeyValuePair<string, FrameworkElement>>(); bool lWas;
    void YearShow(Bag b)
    {
        lYear.Clear(); var all = new StackPanel(); FrameworkElement head = null;
        foreach (Bag y in b.L("years"))
        {
            head = YBlock("year", y.O("y"), 24, new Thickness(16, 24, 16, 8), true); all.Children.Add(head);
            foreach (Bag m in y.L("months"))
            {
                var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(384) }); g.ColumnDefinitions.Add(new ColumnDefinition());
                var side = new StackPanel(); side.Children.Add(YBlock("month", m.O("m"), ll, new Thickness(16, 12, 16, 12), true)); if (m.Has("q")) side.Children.Add(YBlock("quarter", m.O("q"), ls, new Thickness(16, 0, 16, 12), true)); g.Children.Add(side);
                var weeks = new StackPanel(); SetColumn(weeks, 1); g.Children.Add(weeks); int i = 0;
                foreach (Bag w in m.L("weeks")) { var e = YBlock("week", w, ls, new Thickness(16, 8, 16, 8), false); e.BorderBrush = Look.Brush("--border"); e.BorderThickness = new Thickness(0, i++ > 0 ? 1 : 0, 0, 0); weeks.Children.Add(e); }
                var s = new Border { Child = g, Background = Look.Brush(m.B("alt") ? "--surface-1" : "--bg"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(0, 1, 0, 0) };
                all.Children.Add(s); lYear.Add(new KeyValuePair<string, FrameworkElement>(m.O("m").S("from").Substring(0, 7), s)); if (head != null) { s.Tag = head; head = null; }
            }
        }
        lScroll = new ScrollViewer { Content = all, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false };
        lScroll.ScrollChanged += (o, e) => { if (lView != "y") return; if (e.VerticalChange != 0 && !lWas) YearRead(); lWas = false; YearSay(); };
        lBody.Children.Add(lScroll);
    }
    Border YBlock(string kind, Bag k, double px, Thickness pad, bool big)
    {
        string from = k.S("from"), to = k.S("to"), p0 = k.S("p0"), name = k.S("name"), said = k.S("said"); bool now = k.B("now"), desc = lNow.B("desc");
        Action open = () => LogTo(kind == "week" ? "w1" : kind == "month" ? "m" : "y", desc ? to : from);
        var t = big && kind != "quarter" ? Paint.Say(name, px, Look.Brush("--text-1"), Look.Display, FontWeights.Bold) : Paint.Say(name, ls, Look.Brush(now ? "--accent" : said != "" ? "--text-2" : "--text-muted"), null, FontWeights.Medium);
        var l = Pressable(Paint.Wrap(t, (big && kind != "quarter" ? px : 14) * 1.25), "Open " + name, open); l.HorizontalAlignment = HorizontalAlignment.Left; l.VerticalAlignment = VerticalAlignment.Top; t.TextWrapping = TextWrapping.NoWrap;
        FrameworkElement body;
        if (big) { var s = new StackPanel(); s.Children.Add(l); if (said != "") { var u = Paint.Wrap(Paint.Say(said, ls, Look.Brush("--text-2"), null, FontWeights.Medium), ls * 1.25); u.Margin = new Thickness(0, 8, 0, 0); u.HorizontalAlignment = HorizontalAlignment.Left; u.MaxWidth = 972; s.Children.Add(u); } body = s; }
        else
        {
            var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(153) }); g.ColumnDefinitions.Add(new ColumnDefinition { MaxWidth = 972 }); if (said != "") l.Margin = new Thickness(0, 3, 0, 0); g.Children.Add(l);
            if (said != "") { var u = Paint.Wrap(Paint.Say(said, lb, Look.Brush("--text-1"), null, FontWeights.Bold), lb * 1.25); SetColumn(u, 1); g.Children.Add(u); } body = g;
        }
        var b = new Border { Child = body, Padding = pad, Background = Brushes.Transparent, Cursor = Cursors.Hand };
        b.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; SumBox(kind, from, to, p0, name); };
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; Drop(null, Item("Open", open), Item("Write about it", () => SumBox(kind, from, to, p0, name))); };
        return b;
    }
    double YTop(int i) { return lYear[i].Value.TranslatePoint(new Point(0, 0), (UIElement)lScroll.Content).Y; }
    int YearAt() { double y = lScroll.VerticalOffset; for (int i = 0; i < lYear.Count; i++) if (YTop(i) + lYear[i].Value.ActualHeight - y > 24) return i; return lYear.Count - 1; }
    void YearRead()
    {
        if (lYear.Count == 0) return;
        if (lScroll.VerticalOffset >= lScroll.ScrollableHeight - 1) { lDay = lNow.B("desc") ? lFirst : lToday; return; }
        string d = lYear[YearAt()].Key + "-01"; lDay = string.CompareOrdinal(d, lFirst) < 0 ? lFirst : d;
    }
    void YearSay()
    {
        if (lYear.Count == 0) return;
        lName.Text = D(lYear[YearAt()].Key + "-01").ToString("MMMM yyyy", CultureInfo.InvariantCulture);
        LogEnds(lScroll.VerticalOffset > 1, lScroll.VerticalOffset < lScroll.ScrollableHeight - 1);
    }
    void YearPlace(string day)
    {
        int i = lYear.FindIndex(m => m.Key == day.Substring(0, 7)); if (i < 0) return;
        double was = lScroll.VerticalOffset; var head = lYear[i].Value.Tag as FrameworkElement;
        lScroll.ScrollToVerticalOffset(head != null ? head.TranslatePoint(new Point(0, 0), (UIElement)lScroll.Content).Y : YTop(i)); lWas = true; lScroll.UpdateLayout(); lWas = false; YearSay();
    }
    /* an arrow turns a page: the whole months on screen, one at least */
    void YearStep(int dir)
    {
        if (lYear.Count == 0) return;
        double y = lScroll.VerticalOffset, h = lScroll.ViewportHeight; int n = 0; for (int k = 0; k < lYear.Count; k++) if (YTop(k) >= y - 1 && YTop(k) + lYear[k].Value.ActualHeight <= y + h + 1) n++;
        int j = Math.Max(0, Math.Min(lYear.Count - 1, YearAt() + dir * Math.Max(1, n))); string m = lYear[j].Key;
        lDay = m == lToday.Substring(0, 7) ? lToday : string.CompareOrdinal(m + "-01", lFirst) < 0 ? lFirst : m + "-01"; YearPlace(lDay);
    }

    /* ── menus and boxes ── */
    void LMenu(Bag x)
    {
        string d = x.S("d"), id = x.S("k"), day = x.S("day"); bool todo = x.S("kind") == "todo", off = x.B("cancelled");
        var l = new List<object> { Item("Edit", () => LineBox(x, day)) };
        if (todo) l.Add(Item(x.B("did") ? "Untick" : "Tick", () => LAct(d, "tick", d, id)));
        if (todo && !x.B("did") && !off && !x.B("away")) { l.Add(Item("Move to tomorrow", () => LAct(d, "tom", d, id, day))); l.Add(Item("Move to a day", () => DateMenu(null, null, v => { string to = Convert.ToString(v["due"]); if (to != "") LAct(d, "to", d, id, day, to); }))); }
        if (todo) l.Add(Item(off ? "Put it back" : "Cancel it", () => LAct(d, "cancel", d, id, day, off ? 0 : 1)));
        l.Add(Item("Priority", () => PriMenu(null, n => LAct(d, "patch", d, id, day, new Dictionary<string, object> { { "pri", n } }))));
        l.Add(Item(x.B("cal") ? "Take off the calendar" : "Put on the calendar", () => LAct(d, "patch", d, id, day, new Dictionary<string, object> { { "cal", x.B("cal") ? 0 : 1 } })));
        l.Add(new Separator()); var del = Item("Delete", () => LAct(d, "del", d, id)); del.Foreground = Look.Brush("--danger"); l.Add(del);
        Drop(null, l.ToArray());
    }
    void LogFilter(UIElement at)
    {
        var all = new StackPanel { Width = 280, Margin = new Thickness(8) }; string v = lView;
        var pop = Pop(at, new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, MaxHeight = 720, Focusable = false, Content = all }); Action show = null;
        show = () => brain.Do(() => { string s = brain.LogCall("_lfil", v); Dispatcher.BeginInvoke(new Action(() =>
        {
            all.Children.Clear();
            foreach (Bag g in Bag.Read(s).L("secs"))
            {
                var h = Paint.Label(g.S("head").ToUpperInvariant(), 12, .08, Look.Brush("--text-muted"), true); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(8, 8, 0, 4); all.Children.Add(h);
                foreach (Bag i in g.L("items"))
                {
                    Bag x = i; var p = new DockPanel(); var tick = new Grid { Width = 24 }; if (x.B("on")) tick.Children.Add(Look.Icon("done", 16, Look.Brush("--accent"))); p.Children.Add(tick); p.Children.Add(Paint.Trim(Paint.Say(x.S("t"), 14, Look.Brush("--text-1"))));
                    var k = Press(p, x.S("t"), () => { LAct("", x.S("k"), x.S("v")); show(); }); k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(8, 0, 8, 0); k.HorizontalContentAlignment = HorizontalAlignment.Stretch; all.Children.Add(k);
                }
            }
            pop.Child.Focus();
        })); });
        show(); pop.IsOpen = true;
    }
    /* a box over the screen: its title, what is in it, and the presses under it */
    StackPanel Sheet(string title, out Action close, Action then)
    {
        Grid host = Host; var card = new StackPanel { Width = 472, Margin = new Thickness(24) }; Grid veil = new Grid { Background = new SolidColorBrush(Color.FromArgb(150, 0, 0, 0)), Focusable = true }; SetRowSpan(veil, 2); bool shut = false;
        Action end = () => { if (shut) return; shut = true; host.Children.Remove(veil); Focus(); if (then != null) then(); }; close = end;
        veil.Children.Add(new Border { Child = card, Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
        veil.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; end(); } }; veil.MouseLeftButtonDown += (o, e) => { if (e.OriginalSource == veil) end(); };
        var h = Paint.Label(title, 14, .08, Look.Brush("--text-1"), true); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(0, 0, 0, 16); card.Children.Add(h);
        host.Children.Add(veil); veil.Focus(); return card;
    }
    TextBox Field(string text, int rows, string says)
    {
        var t = new TextBox { Style = (Style)Resources["bareText"], Text = text, FontSize = 16, FontFamily = Look.Body, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, MinHeight = 24 * rows, MaxHeight = 400, VerticalScrollBarVisibility = ScrollBarVisibility.Auto }; AutomationProperties.SetName(t, says); return t;
    }
    static Border Framed(TextBox t) { var b = new Border { Child = t, Padding = new Thickness(12, 10, 12, 10), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--focus"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }; b.MouseLeftButtonDown += (o, e) => t.Focus(); return b; }
    DockPanel Presses(params Button[] l) { var p = new DockPanel { LastChildFill = false, Margin = new Thickness(0, 16, 0, 0) }; for (int i = l.Length - 1; i >= 0; i--) if (l[i] != null) { l[i].ToolTip = null; bool bad = i == 0 && l.Length > 2; DockPanel.SetDock(l[i], bad ? Dock.Left : Dock.Right); l[i].Margin = new Thickness(bad ? 0 : 8, 0, 0, 0); p.Children.Add(l[i]); } return p; }
    Button Goes(string s, Action go) { var b = Press(Paint.Label(s, 12, .08, Look.Brush("--accent"), true), s, go); b.Height = 44; b.Padding = new Thickness(16, 0, 16, 0); b.Background = Look.Brush("--surface-2"); b.BorderBrush = Look.Brush("--accent"); b.BorderThickness = new Thickness(1); return b; }
    void SumBox(string kind, string from, string to, string p0, string name)
    {
        string v = lView;
        brain.Do(() => { brain.LogView(v, from); string s = brain.LogCall("_lsum", kind, from, to, p0, name); Dispatcher.BeginInvoke(new Action(() =>
        {
            Bag b = Bag.Read(s); Action close; var card = Sheet(b.S("title"), out close, null); var t = Field(b.S("text"), kind == "day" ? 2 : 5, b.S("title"));
            Action save = () => { string w = t.Text.Trim(); close(); if (w != b.S("text")) LAct(from, "recap", from, new Dictionary<string, object> { { "kind", kind }, { "from", from }, { "to", to }, { "p0", p0 } }, w); };
            t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.Modifiers == ModifierKeys.None) { e.Handled = true; save(); } };
            card.Children.Add(Framed(t));
            if (b.S("why") + b.S("fix") != "")
            {
                var h = Paint.Say("Look-back", 14, Look.Brush("--text-muted")); h.Margin = new Thickness(0, 16, 0, 0); card.Children.Add(h);
                foreach (string w in new[] { b.S("why"), b.S("fix") == "" ? "" : "Plan: " + b.S("fix") }) if (w != "") { var u = Paint.Wrap(Paint.Say(w, 16, Look.Brush("--text-2")), 20); u.Margin = new Thickness(0, 4, 0, 0); card.Children.Add(u); }
            }
            card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); t.Focus(); t.CaretIndex = t.Text.Length;
        })); });
    }
    /* `x` the line being changed, or null for a new one on `day`. A new one
       starts as an Entry; Enter on it adds and stays for the next. */
    void LineBox(Bag x, string day)
    {
        if (x == null) { LineOpen(null, day, ""); return; }
        string d = x.S("d"), id = x.S("k"); brain.Do(() => { string s = brain.LogCall("_ltext", d, id); Dispatcher.BeginInvoke(new Action(() => LineOpen(x, day, s))); });
    }
    void LineOpen(Bag x, string day, string text)
    {
        string on = x == null ? day : x.S("d"), kind = x == null ? "entry" : x.S("kind"); int pri = x == null ? 0 : (int)x.N("pri"); bool cal = x != null && x.B("cal");
        Action close; var card = Sheet((x == null ? "ADD · " : "EDIT · ") + D(on).ToString("ddd d MMMM", CultureInfo.InvariantCulture).ToUpperInvariant(), out close, null);
        TextBox t = Field(text, 2, "Line"); Action kinds = null, pris = null;
        var k = new System.Windows.Controls.Primitives.UniformGrid { Rows = 1, Background = Look.Brush("--surface-1") }; var opt = new DockPanel { LastChildFill = false, Margin = new Thickness(0, 12, 0, 12) }; var pr = new StackPanel { Orientation = Orientation.Horizontal };
        Func<string, bool, Action, Button> part = (s, sel, go) => { var b = Press(Paint.Say(s, 14, Look.Brush(sel ? "--accent" : "--text-2"), null, FontWeights.Medium), s, () => { go(); t.Focus(); }); b.ToolTip = null; b.Height = 44; b.Padding = new Thickness(12, 0, 12, 0); if (sel) b.Background = Look.Brush("--surface-3"); return b; };
        kinds = () => { k.Children.Clear(); foreach (string s in new[] { "todo", "entry", "event", "idea" }) { string v = s; k.Children.Add(part(char.ToUpperInvariant(v[0]) + v.Substring(1), kind == v, () => { kind = v; kinds(); })); } };
        pris = () => { pr.Children.Clear(); foreach (int n in new[] { 0, 1, 2, 3 }) { int v = n; pr.Children.Add(part(v == 0 ? "No priority" : "P" + v, pri == v, () => { pri = v; pris(); })); } };
        kinds(); pris(); opt.Children.Add(pr);
        var tick = new Grid { Width = 24 }; var c = new StackPanel { Orientation = Orientation.Horizontal }; c.Children.Add(tick); c.Children.Add(Paint.Say("On the calendar", 14, Look.Brush("--text-2"))); Action cals = () => { tick.Children.Clear(); tick.Children.Add(cal ? (UIElement)Look.Icon("done", 16, Look.Brush("--accent")) : new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1), BorderBrush = Look.Brush("--border-strong") }); }; cals();
        var cb = Press(c, "On the calendar", () => { cal = !cal; cals(); t.Focus(); }); cb.ToolTip = null; cb.Height = 44; cb.Padding = new Thickness(8, 0, 8, 0); DockPanel.SetDock(cb, Dock.Right); opt.Children.Add(cb);
        card.Children.Add(k); card.Children.Add(opt); card.Children.Add(Framed(t));
        bool busy = false;
        Action<bool> commit = again =>
        {
            if (busy) return; string raw = t.Text.Trim();
            if (raw == "") { close(); if (x != null) LAct(on, "del", on, x.S("k")); return; }
            busy = true;
            LAct(r => { busy = false; if (r.Has("bad")) return; if (again) { pri = (int)r.N("pri"); pris(); t.Text = ""; t.Focus(); } else close(); }, on, "line", on, x == null ? "" : x.S("k"), day, new Dictionary<string, object> { { "raw", raw }, { "kind", kind }, { "pri", pri }, { "cal", cal ? 1 : 0 } });
        };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.Modifiers == ModifierKeys.None) { e.Handled = true; commit(x == null); } };
        var del = x == null ? null : Press(Paint.Label("DELETE", 12, .08, Look.Brush("--danger"), true), "Delete", () => { close(); LAct(on, "del", on, x.S("k")); }); if (del != null) { del.Height = 44; del.Padding = new Thickness(16, 0, 16, 0); }
        card.Children.Add(Presses(del, Boxed("CANCEL", "Cancel", close), Goes(x == null ? "ADD" : "SAVE", () => commit(false)))); t.Focus(); t.CaretIndex = t.Text.Length;
    }
    /* Up and Down go through Week's days, as the list reads; the arrows left and right are the bar's */
    bool LogKey(KeyEventArgs e)
    {
        if (log.Children.Count > 2) return false;
        if (lView == "w1" && (e.Key == Key.Up || e.Key == Key.Down)) { string d = D(D(lDay).AddDays(e.Key == Key.Up == lNow.B("desc") ? 1 : -1)); if (string.CompareOrdinal(d, lFirst) >= 0 && string.CompareOrdinal(d, lToday) <= 0) LogTo("w1", d); return true; }
        if (e.Key == Key.Left || e.Key == Key.Right) { LogStep(e.Key == Key.Left ? -1 : 1); return true; }
        if (lScroll != null && (e.Key == Key.PageDown || e.Key == Key.PageUp || e.Key == Key.Up || e.Key == Key.Down)) { double h = e.Key == Key.PageDown || e.Key == Key.PageUp ? lScroll.ViewportHeight * .9 : 44; lScroll.ScrollToVerticalOffset(lScroll.VerticalOffset + (e.Key == Key.PageUp || e.Key == Key.Up ? -h : h)); return true; }
        return false;
    }
}
