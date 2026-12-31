/* ══════════════ QUESTS, native ══════════════
   QUESTS inside the Main Menu's window, drawn by Windows: the lists down the
   side, the add line, and Today, Inbox, Upcoming, Someday, For SPEAK, a
   project or a label. The Calendar, Main quests and the Board are still the
   web page, opened from the same list.

   What it says and writes is shared/quests.js, which quest/index.html asks
   too. This file only draws, and hands over what was pressed. It is the rest
   of `Board` (Board.cs), for its buttons, menus, undo and rules.           */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;

/* sections side by side, as the page's columns are: as many as there are
   sections and as fit, filled to about the same height, in reading order. A
   piece never breaks; a long section is handed over in pieces. */
class Columns : Panel
{
    public int Sections = 1;
    const double LEAST = 448, MOST = 576, GAP = 32;
    double wide; readonly List<int> where = new List<int>();
    /* a piece held to the one before it, and the space under it when another follows */
    public static readonly DependencyProperty HeldProperty = DependencyProperty.RegisterAttached("Held", typeof(bool), typeof(Columns), new FrameworkPropertyMetadata(false, FrameworkPropertyMetadataOptions.AffectsParentMeasure));
    public static readonly DependencyProperty UnderProperty = DependencyProperty.RegisterAttached("Under", typeof(double), typeof(Columns), new FrameworkPropertyMetadata(0.0, FrameworkPropertyMetadataOptions.AffectsParentMeasure));
    static bool Held(UIElement e) { return (bool)e.GetValue(HeldProperty); }
    static double High(UIElement e) { return e.DesiredSize.Height + (double)e.GetValue(UnderProperty); }
    public static double Across(int n, double room) { return Math.Min(room, Math.Max(768, n * MOST + (n - 1) * GAP)); }
    /* these, in this order: what is already here is moved, never made again */
    public void Hold(List<UIElement> l)
    {
        var want = new HashSet<UIElement>(l);
        for (int i = InternalChildren.Count - 1; i >= 0; i--) if (!want.Contains(InternalChildren[i])) InternalChildren.RemoveAt(i);
        for (int i = 0; i < l.Count; i++)
        {
            if (i < InternalChildren.Count && InternalChildren[i] == l[i]) continue;
            InternalChildren.Remove(l[i]); InternalChildren.Insert(i, l[i]);
        }
        InvalidateMeasure();
    }
    protected override Size MeasureOverride(Size s)
    {
        double w = double.IsInfinity(s.Width) ? 768 : s.Width;
        int n = Math.Max(1, Math.Min(Sections, (int)Math.Floor((w + GAP) / (LEAST + GAP))));
        wide = Math.Floor((w - (n - 1) * GAP) / n);
        double all = 0;
        foreach (UIElement c in InternalChildren) { c.Measure(new Size(wide, double.PositiveInfinity)); all += High(c); }
        double low = 0, high = all;
        while (high - low > 1) { double mid = (low + high) / 2; if (Fill(mid) <= n) high = mid; else low = mid; }
        Fill(high);
        double tall = 0, y = 0; int col = 0, i = 0;
        foreach (UIElement c in InternalChildren) { if (where[i] != col) { col = where[i]; y = 0; } y += High(c); tall = Math.Max(tall, y); i++; }
        return new Size(w, tall);
    }
    /* how many columns it takes when none is taller than h; one piece taller than that counts as too many */
    int Fill(double h)
    {
        where.Clear(); double y = 0; int col = 0, n = InternalChildren.Count; bool over = false;
        for (int i = 0; i < n; )
        {
            int j = i + 1; double t = High(InternalChildren[i]);
            for (; j < n && Held(InternalChildren[j]); j++) t += High(InternalChildren[j]);
            if (y > 0 && y + t > h + .5) { col++; y = 0; }
            over |= t > h + .5;
            for (; i < j; i++) where.Add(col);
            y += t;
        }
        return over ? int.MaxValue : col + 1;
    }
    protected override Size ArrangeOverride(Size s)
    {
        double y = 0; int col = 0, i = 0;
        foreach (UIElement c in InternalChildren)
        {
            if (where[i] != col) { col = where[i]; y = 0; }
            c.Arrange(new Rect(col * (wide + GAP), y, wide, c.DesiredSize.Height));
            y += High(c); i++;
        }
        return s;
    }
}

/* the small line under a task: its facts from the left, its lists (Tag "r")
   held to the right of whichever line they land on */
class Facts : Panel
{
    const double GAP = 16;
    Size Lay(double w, bool put)
    {
        double y = 0, wide = 0; int i = 0, n = InternalChildren.Count;
        while (i < n)
        {
            double x = 0, h = 0, right = 0; int j = i;
            for (; j < n; j++) { Size d = InternalChildren[j].DesiredSize; double a = (j > i ? GAP : 0) + d.Width; if (j > i && x + a > w) break; x += a; h = Math.Max(h, d.Height); }
            for (int k = i; k < j; k++) if (Right(k)) right += InternalChildren[k].DesiredSize.Width + (k > i ? GAP : 0);
            if (put)
            {
                double l = 0, r = Math.Max(0, w - right) + (Right(i) ? 0 : GAP);
                for (int k = i; k < j; k++)
                {
                    Size d = InternalChildren[k].DesiredSize; double at = Right(k) ? r : l;
                    InternalChildren[k].Arrange(new Rect(at, y, Math.Min(d.Width, w), h));
                    if (Right(k)) r += d.Width + GAP; else l += d.Width + GAP;
                }
            }
            wide = Math.Max(wide, x); y += h + (j < n ? 4 : 0); i = j;
        }
        return new Size(wide, y);
    }
    bool Right(int i) { return Equals(((FrameworkElement)InternalChildren[i]).Tag, "r"); }
    protected override Size MeasureOverride(Size s) { foreach (UIElement c in InternalChildren) c.Measure(new Size(s.Width, double.PositiveInfinity)); return Lay(s.Width, false); }
    protected override Size ArrangeOverride(Size s) { Lay(s.Width, true); return s; }
}

partial class Brain
{
    const string QUESTS = @"
var _qo={},_sh={};
function _x(d,k){var p=Rec.get('note',d,k);return p?Object.assign({},p,{key:k,date:d}):null}
function _qrow(x,info,depth,kids){var tm=Journal.timeText(x);return {d:x.date,k:x.key,text:x.text||'',at:tm.s,link:Cards.linkIn(x)||'',done:!!x.done&&!x.movedAway,moved:!!x.movedAway,pri:x.pri||0,proj:x.proj||'',
  due:Quests.dueOf(x)||'',time:x.at||null,rep:x.rep||null,depth:Math.min(depth||0,3),kids:kids||0,open:!!_qo[x.key],rev:!!x.aimrev,shelf:!!_sh[x.key],canShelf:!x.done&&!x.rep&&!Journal.fed(x),meta:Quests.metaOf(x,info,depth>0)}}
function _quest(v){
  _sh=Quests.shelf();
  if(!v){v=Rec.setting('quest','view')||'today';if(v=='cal'||v=='goals'||v=='board')v='today'}
  if(v.indexOf('p:')==0&&!Rec.get('project',null,v.slice(2)))v='today';
  if(v.indexOf('t:')==0&&Quests.tagsInUse().indexOf(v.slice(2))<0)v='today';
  var info=Quests.view(v),t=Day.today(),F=Journal.todayFilter(),n=0,more=[];
  var groups=info.groups.filter(function(g){return g.items.length||g.day}).map(function(g){
    var it=g.items.slice(),rows;n+=it.length;
    if(g.mixed){var nx=Quests.nextBlock(it);rows=it.sort(Quests.sortDay).map(function(x){if(!x.blk)return _qrow(x,info);var b=x.blk;return {blk:b.actId||'',name:b.name,link:b.link||'',is:Quests.blockOf(b,g.day,nx)}})}
    else if(g.tree)rows=Quests.tree(it,_qo).map(function(o){return _qrow(o.x,info,o.depth,o.kids)});
    else rows=it.sort(Quests.sortQ).map(function(x){return _qrow(x,info)});
    return {title:g.title,over:!!g.over,n:g.items.filter(function(x){return !x.movedAway}).length,rows:rows}});
  if(v=='today'){var b=Rec.get('brief',t,'');if(b&&b.text)more.push({ic:'info',t:'Today\u2019s brief',to:'today'});
    if(Day.dow(t)<2){more.push({ic:'schedule',t:'Plan the week',to:'week'});if(Tasks.five(Quests.quests(),_sh).length)more.push({ic:'shelf',t:'From the Someday shelf',to:'someday'})}
    var am=Rec.setting('quest','showAim')===0?null:Quests.aimForToday();if(am){var hl=Goals.health(am,Quests.quests());more.push({ic:'goal',t:am.text,n:hl&&hl.v?Goals.NAME[hl.v]:Quests.hzOf(am.h).name,mk:hl&&hl.v?{on:'--success',adj:'--warn',off:'--danger'}[hl.v]:'',to:'goals'})}}
  if(v=='upcoming')more.push({ic:'schedule',t:'Plan the week',to:'week'})
  return JSON.stringify({id:v,title:info.title,sub:info.sub||'',mark:info.hash?'#':info.at?'@':'',side:Quests.side(v),groups:groups,off:info.off||0,more:more,add:v!='speak'&&v!='someday',
    note:v=='speak'?'Claude writes these in Todoist and SPEAK asks them. They are not in your lists or counts.':v=='someday'?'Tasks with no date, untouched for 90 days.':'',
    none:n?'':v=='today'?(info.hidden?'Every task today is hidden by the filter.':'Nothing due today'):'No tasks',filter:v!='today'?'':Journal.filterOn(F)?(info.hidden?info.hidden+' hidden':'Filter on'):'Filter',filtered:v=='today'&&Journal.filterOn(F),at:{due:info.due||'',proj:info.proj||''}})}
/* the add line as it stands: what was read, and the chips under it */
function _qline(text,ignore,set,at){
  var o=Quests.compose(text,JSON.parse(ignore),JSON.parse(set),JSON.parse(at)),p=o.p,S=JSON.parse(set),w=function(ks){return p.spans.filter(function(s){return ks.indexOf(s.kind)>-1}).map(function(s){return s.word})};
  var c=[],d=w(['date','time','rep']),pr=w(['pri']),pj=w(['proj']),am=w(['aim']);
  c.push({k:'date',ic:'calendar',t:(o.due||o.at?Quests.whenLabel(o.due,o.at):'Date')+(o.rep?' \u00b7 '+Quests.repLabel(o.rep):''),on:!!o.due,words:d,x:!!(d.length||S.date),due:o.due||'',time:o.at||null,rep:o.rep||null});
  c.push({k:'pri',t:o.pri?'P'+o.pri:'Priority',on:!!o.pri,pri:o.pri||0,words:pr,x:!!(pr.length||S.pri)});
  c.push({k:'proj',mark:o.proj?'#':'',t:o.proj?o.projName||Quests.projName(o.proj):'Inbox',on:!!o.proj,proj:o.proj||'',words:pj,x:!!(pj.length||S.proj!==undefined)});
  (o.tags||[]).forEach(function(t){c.push({k:'tag',mark:'@',t:t,on:true,words:w(['tag']).filter(function(x){return Quests.slug(x.slice(1))==t}),x:true})});
  if(o.aim||Quests.openAims().length)c.push({k:'aim',ic:o.aim?'':'goal',mark:o.aim?'^':'',t:o.aim?Quests.aimName(o.aim):'Main quest',on:!!o.aim,aim:o.aim||'',words:am,x:!!(am.length||S.aim)});
  return JSON.stringify({chips:c,spans:p.spans.map(function(s){return {a:s.start,b:s.end,kind:s.kind}})})}
/* the line without the words of those kinds, once a menu has said it instead */
function _qdrop(text,ignore,kinds){var ks=kinds.split(',');Quests.parse(text,JSON.parse(ignore)).spans.filter(function(s){return ks.indexOf(s.kind)>-1}).sort(function(a,b){return b.start-a.start}).forEach(function(s){text=text.slice(0,s.start)+text.slice(s.end)});return text.replace(/\s{2,}/g,' ')}
function _qlists(){return JSON.stringify({proj:Quests.projects().map(function(p){return {k:p.key,t:p.name,slot:p.slot||1}}),aim:Quests.openAims().map(function(a){return {k:a.key,t:a.tag}})})}
function _qdates(){var t=Day.today(),s=Quests.nextDow(t,6,true),m=Day.shift(Quests.weekStart(t),7),w=function(d){return Quests.DAYNAME[Day.dow(d)].slice(0,3)},b={};
  Quests.quests().forEach(function(x){var d=!x.done&&Quests.dueOf(x);if(d)b[d]=1});
  return JSON.stringify({today:t,busy:Object.keys(b),quick:[{ic:'today',t:'Today',d:t,r:w(t)},{ic:'forward',t:'Tomorrow',d:Day.shift(t,1),r:w(Day.shift(t,1))},{ic:'star',t:'This weekend',d:s,r:w(s)},{ic:'next',t:'Next week',d:m,r:w(m)},{ic:'close',t:'No date',d:'',r:''}]})}
/* what Today can be narrowed to, and what it is */
function _qfil(){var f=Journal.todayFilter(),I=Quests.view('today'),pool=I.pool||[],L=function(k){return Array.isArray(f[k])?f[k]:[]},n=function(t){return pool.filter(t).length},out=[],uniq=function(a){return a.filter(function(x,i){return a.indexOf(x)==i})};
  var put=function(head,k,l){if(l.length)out.push({head:head,items:l.map(function(x){return {k:k,v:x[0],t:x[1],n:x[2],on:L(k).indexOf(x[0])>-1}})})};
  put('Project','proj',uniq(pool.map(function(x){return x.proj||''}).concat(L('proj'))).sort(function(a,b){return (a?0:1)-(b?0:1)||Quests.projName(a).localeCompare(Quests.projName(b))}).map(function(k){return [k,k?'#'+Quests.projName(k):'No project',n(function(x){return (x.proj||'')===k})]}));
  put('Priority','pri',[1,2,3,4].map(function(v){return [v,v==4?'No priority':'Priority '+v,n(function(x){return (+x.pri||4)===v})]}));
  put('Label','tags',uniq([].concat.apply([],pool.map(function(x){return x.tags||[]})).concat(L('tags'))).sort().map(function(t){return [t,'@'+t,n(function(x){return (x.tags||[]).indexOf(t)>-1})]}));
  return JSON.stringify({on:Journal.filterOn(f),secs:out})}
/* what the day itself writes: the brief's items and the reviews due. Once for
   the same brief and the same main quests. */
var _qdid='';
function _qday(){var b=Rec.get('brief',Day.today(),''),k=Day.today()+JSON.stringify(b&&b.todo||0)+Quests.openAims().map(function(a){return a.key+a.h}).join();if(k==_qdid)return '';_qdid=k;Quests.briefTodos();Quests.reviewTodos();return ''}
/* words typed in the date box; `due` a day already picked */
function _qwhen(text){var p=Quests.parse(text);return JSON.stringify(p.due||p.at||p.rep?{due:p.due||'',at:p.at||null,rep:p.rep||null,t:Quests.whenLabel(p.due,p.at)+(p.rep?' \u00b7 '+Quests.repLabel(p.rep):'')}:{})}
function _qkeep(l){var w=l.map(function(r){return [r[0],r[1],Rec.get('note',r[0],r[1])]});return function(){w.forEach(function(r){Rec.set('note',r[0],r[1],r[2]);Journal.publishNotes(r[0],'quest')})}}
function _qact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],id=a[2],T=Day.today(),say=null,x;_undo=null;
  if(k=='kids'){_qo[d]=!_qo[d];return ''}
  if(k=='blk'){if(Rec.has('tick',T,d))Rec.del('tick',T,d);else Rec.set('tick',T,d,{src:'quest'});return ''}
  if(k=='add'){var o=Quests.compose(d,a[2],a[3],a[4]);if(!o.text)return '';Quests.add(o);return ''}
  if(k=='fil'){var f=Journal.todayFilter(),g={on:1,proj:[],pri:[],tags:[]};['proj','pri','tags'].forEach(function(z){if(Array.isArray(f[z]))g[z]=f[z].slice()});if(!d)g.on=0;else{var at=g[d].indexOf(id);if(at>-1)g[d].splice(at,1);else g[d].push(id)}Rec.setting('quest','todayFilter',g);return ''}
  if(k=='each'){_undo=_qkeep(d);d.forEach(function(r){var y=_x(r[0],r[1]);if(y)Quests.save(y,{due:r[2]})});return JSON.stringify({say:['Set ',d.length+(d.length==1?' date':' dates'),'']})}
  if(k=='over'){_undo=_qkeep(id);id.forEach(function(r){var y=_x(r[0],r[1]);if(y)Quests.save(y,{due:d})});return JSON.stringify({say:['',id.length+(id.length==1?' task':' tasks'),d?' moved to '+Quests.dayWord(d):' moved to No date']})}
  x=_x(d,id);if(!x)return '';
  if(k=='tick'){var r=Journal.tick(d,id,{day:T,stamp:Quests.nowHHMM(),row:x,src:'quest'});if(!r)return '';_undo=r.undo;say=r.round?['Next: ',Quests.whenLabel(r.next,r.at),'']:r.done?['Completed ',r.text,'']:null}
  else if(k=='set'){_undo=_qkeep([[d,id]]);Quests.save(x,a[3])}
  else if(k=='words'){var st={due:Quests.dueOf(x)||'',at:x.at||null,rep:x.rep||null,pri:x.pri||0,proj:x.proj||'',projName:'',aim:x.aim||''},p=Quests.reworded(a[3],st);if(!p||a[3]==x.text)return '';_undo=_qkeep([[d,id]]);Quests.save(x,p)}
  else if(k=='del'){_undo=_qkeep([[d,id]]);Rec.del('note',d,id);Journal.publishNotes(d,'quest');say=['Deleted ',x.text,'']}
  else if(k=='shelf'){_undo=_qkeep([[d,id]]);Rec.patch('note',d,id,a[3]?{some:1,due:'',at:null}:{some:0,seen:T});Journal.publishNotes(d,'quest');say=[a[3]?'On the Someday shelf: ':'Back on your list: ',x.text,'']}
  else if(k=='tom'){_undo=Journal.moveToTomorrow(d,id,'quest');say=['Moved to tomorrow: ',x.text,'']}
  else if(k=='cancel'){_undo=Journal.cancel(d,id,true,'quest');say=['Cancelled ',x.text,'']}
  return say?JSON.stringify({say:say}):''}
";
    public string Quest(string v) { return rules.Call("_quest", v).ToString(); }
    public string Call(string fn, params object[] a) { return rules.Call(fn, a).ToString(); }
}

partial class Board
{
    Grid quest; StackPanel qSide, qChips; ScrollViewer qScroll, qSideBox; Grid qTop; ContentControl qTitle; Grid qHost; TextBox qText; TextBlock qGhost, qMarks; FrameworkElement qAdd;
    string qView = "", qSaid = "", qIgnore = "[]", qAt = "{}"; bool qOn, qHeld; int qAsk, qLine;
    readonly Dictionary<string, object> qSet = new Dictionary<string, object>();
    static readonly HashSet<string> PAGED = new HashSet<string> { "cal", "goals", "board", "week", "chapter" };

    /* Everything that opens an app comes through here: QUESTS is drawn in this
       window, the rest are pages for now. */
    string early;       /* pressed before the rules were in: opened once they are */
    void Go(string to)
    {
        if (!ready) { early = to; return; }
        object[] a = null;
        try { a = new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<object[]>(to); } catch (ArgumentException) { }
        string app = a != null && a.Length > 0 ? a[0] as string : "", view = a != null && a.Length > 1 ? a[1] as string : "";
        if (app == "over") { app = view; view = ""; }
        if (app == "home") Home();
        else if (app == "quest" && !PAGED.Contains(view ?? "")) Quest(view ?? "");
        else if (app == "log" && view == "mc") Go("[\"cal\"]");      /* its Calendar is CAL now */
        else if (app == "log" && view != "tl" && view != "settings") Log(view ?? "");
        else if (app == "status" && ((view ?? "") == "" || view == "now" || view == "food" || view == "money" || view == "trends")) Status((view ?? "") == "now" ? "" : view ?? "");
        else if (app == "block" && view != "settings") Block(view ?? "");
        else if (app == "coach" && (view ?? "") == "") Coach();
        else if (app == "coach" && view.StartsWith("train:") && Papered("train") && HasAll()) ClientTrain(view.Substring(6));
        else if (app == "coach" && (view == "sends" || view.StartsWith("check:"))) Open(to); /* photos: the web page has the shelf, and any not in yet from the nightly backup */
        else if (Papered(app)) PaperTo(app, view);
        else Open(to);
    }
    string Here { get { return qOn ? "quest" : lOn ? "log" : sOn ? "status" : bOn ? "block" : cOn ? "coach" : pOn != null ? pOn.Name : "home"; } }
    public void Home()
    {
        if (Here == "home") return;
        Leave(); scroll.Visibility = Visibility.Visible; Docks(dockApps); Refresh(); Focus();
    }
    void Quest(string view)
    {
        if (!ready) return;
        if (quest == null) QuestFrame();
        if (!qOn) { Leave(); qOn = true; scroll.Visibility = Visibility.Collapsed; quest.Visibility = Visibility.Visible; Docks(dockApps); }
        if (view != "" || qView == "") { if (view != qView) { qScroll.ScrollToTop(); qSaid = ""; } qView = view; }
        QuestAgain();
    }
    void QuestAgain()
    {
        string v = qView; int n = ++qAsk;
        brain.Do(() => { if (n != qAsk) return; string s = brain.Quest(v); Dispatcher.BeginInvoke(new Action(() => { if (n == qAsk && qOn) QuestShow(s); })); });
        QuestDay();
    }
    /* a minute after the window opens, so rows still arriving are in first */
    void QuestDay()
    {
        if ((DateTime.Now - born).TotalSeconds > 60) { brain.Do(() => brain.Run("_qday")); return; }
        if (dayWait != null) return;
        dayWait = new DispatcherTimer { Interval = TimeSpan.FromSeconds(61) };
        dayWait.Tick += (o, e) => { dayWait.Stop(); if (qOn) QuestAgain(); }; dayWait.Start();
    }
    readonly DateTime born = DateTime.Now; DispatcherTimer dayWait;
    void QAct(params object[] a)
    {
        string j = Bag.Write(a), v = qView; int n = ++qAsk;
        brain.Do(() =>
        {
            string r = brain.Run("_qact", j), s = brain.Quest(v);
            Dispatcher.BeginInvoke(new Action(() => { stale = true; if (r != "") Undo(Bag.Read(r).W("say")); if (n == qAsk && qOn) QuestShow(s); }));
        });
    }

    void QBack()
    {
        string v = qView; int n = ++qAsk;
        brain.Do(() => { brain.Run("_back"); string s = brain.Quest(v); Dispatcher.BeginInvoke(new Action(() => { stale = true; if (n == qAsk && qOn) QuestShow(s); })); });
    }

    void QuestFrame()
    {
        quest = new Grid { Visibility = Visibility.Collapsed };
        quest.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(256) }); quest.ColumnDefinitions.Add(new ColumnDefinition());
        qSide = new StackPanel { Margin = new Thickness(8, 12, 8, 12) };
        qSideBox = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = qSide, Focusable = false };
        quest.Children.Add(new Border { Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 1, 0), Child = qSideBox });
        var body = new StackPanel { Margin = new Thickness(24, 24, 24, 96) };
        qScroll = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Content = body, Focusable = false };
        SetColumn(qScroll, 1); quest.Children.Add(qScroll);

        /* the title, and the add line beside it */
        qTop = new Grid { Margin = new Thickness(0, 0, 0, 32) };
        qTop.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); qTop.ColumnDefinitions.Add(new ColumnDefinition { MaxWidth = 768 });
        qTitle = new ContentControl { Focusable = false, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, 12, 32, 0) };
        qTop.Children.Add(qTitle);
        var add = new StackPanel(); SetColumn(add, 1); qAdd = add;
        qText = new TextBox { Style = (Style)Resources["bareText"], FontSize = 18, VerticalContentAlignment = VerticalAlignment.Center, Background = Brushes.Transparent, FontFamily = Look.Body };
        AutomationProperties.SetName(qText, "Add a task");
        qGhost = Paint.Say("Task", 18, Look.Brush("--text-muted")); qGhost.IsHitTestVisible = false;
        qMarks = Paint.Say("", 18, Brushes.Transparent); qMarks.IsHitTestVisible = false;
        var line = new Grid { Margin = new Thickness(12, 0, 12, 0), ClipToBounds = true }; line.Children.Add(qMarks); line.Children.Add(qGhost); line.Children.Add(qText);
        var box = new Border { Height = 55, CornerRadius = new CornerRadius(6), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), Child = line, Cursor = Cursors.IBeam };
        box.MouseLeftButtonDown += (o, e) => { qText.Focus(); };
        qText.IsKeyboardFocusedChanged += (o, e) => box.BorderBrush = Look.Brush(qText.IsKeyboardFocused ? "--focus" : "--border");
        qText.TextChanged += (o, e) => { qGhost.Visibility = qText.Text == "" ? Visibility.Visible : Visibility.Collapsed; if (qText.Text == "" && qSet.Count == 0) qIgnore = "[]"; QuestLine(); };
        qText.AddHandler(ScrollViewer.ScrollChangedEvent, new ScrollChangedEventHandler((o, e) => qMarks.RenderTransform = new TranslateTransform(-qText.HorizontalOffset, 0)));
        qText.PreviewKeyDown += (o, e) =>
        {
            if (e.Key == Key.Enter) { e.Handled = true; QuestAdd(); }
            if (e.Key == Key.Escape) { e.Handled = true; QuestClear(); Focus(); }
        };
        add.Children.Add(box);
        var under = new DockPanel { Margin = new Thickness(0, 12, 0, 0) };
        var go = Press(Paint.Label("ADD", 12, .08, Look.Brush("--accent"), true), "Add it", QuestAdd); go.Height = 44; go.Padding = new Thickness(16, 0, 16, 0); go.Background = Look.Brush("--surface-2"); go.BorderBrush = Look.Brush("--accent"); go.BorderThickness = new Thickness(1); go.VerticalAlignment = VerticalAlignment.Top;
        DockPanel.SetDock(go, Dock.Right); under.Children.Add(go);
        qChips = new StackPanel { Orientation = Orientation.Horizontal }; under.Children.Add(qChips);
        add.Children.Add(under); qTop.Children.Add(add); body.Children.Add(qTop);
        qHost = new Grid { HorizontalAlignment = HorizontalAlignment.Left }; body.Children.Add(qHost);
        SizeChanged += (o, e) => { if (qOn) QuestWide(); };
        SetRow(quest, 1); Children.Insert(Children.IndexOf(scroll), quest);
    }

    /* ── the add line ── */
    void QuestLine()
    {
        string t = qText.Text, ig = qIgnore, st = Bag.Write(qSet), at = qAt; int n = ++qLine;
        brain.Do(() => { if (n != qLine) return; string s = brain.Call("_qline", t, ig, st, at); Dispatcher.BeginInvoke(new Action(() => { if (n == qLine) QuestChips(Bag.Read(s), t); })); });
    }
    void QuestChips(Bag b, string text)
    {
        /* what was read, lit behind the words */
        qMarks.Inlines.Clear(); int to = 0;
        foreach (Bag s in b.L("spans"))
        {
            int a = (int)s.N("a"), z = (int)s.N("b"); if (a < to || z > text.Length) continue;
            qMarks.Inlines.Add(new Run(text.Substring(to, a - to)));
            qMarks.Inlines.Add(new Run(text.Substring(a, z - a)) { Background = Paint.Tint(s.S("kind") == "tag" ? "--data-3" : s.S("kind") == "aim" ? "--data-5" : "--accent", .28) });
            to = z;
        }
        qMarks.Inlines.Add(new Run(text.Substring(Math.Min(to, text.Length))));
        qChips.Children.Clear();
        foreach (Bag c in b.L("chips"))
        {
            Bag v = c; string k = v.S("k"); bool on = v.B("on");
            var p = new StackPanel { Orientation = Orientation.Horizontal };
            Brush ink = Look.Brush(on ? "--accent" : "--text-2");
            if (v.S("ic") != "") { var i = Look.Icon(v.S("ic"), 16, ink); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 6, 0); p.Children.Add(i); }
            if (v.S("mark") != "") { var m = Paint.Say(v.S("mark"), 14, ink, Paint.Mono, FontWeights.Bold); m.Margin = new Thickness(0, 0, 6, 0); p.Children.Add(m); }
            p.Children.Add(Paint.Say(v.S("t"), 14, ink, null, FontWeights.Medium));
            if (v.B("x"))
            {
                var x = Press(Look.Icon("close", 12, Look.Brush("--text-muted")), "Remove " + v.S("t"), () => { if (v.W("words").Count > 0) QuestIgnore(v.W("words")); else { qSet.Remove(k); QuestLine(); } });
                x.Width = 24; x.Height = 30; x.Margin = new Thickness(4, 0, -8, 0); p.Children.Add(x);
            }
            var chip = Press(p, v.S("t"), null); chip.ToolTip = null; chip.Height = 44; chip.Padding = new Thickness(12, 0, 12, 0); chip.Margin = new Thickness(0, 0, 8, 0); chip.Background = Look.Brush("--surface-2"); chip.BorderThickness = new Thickness(1);
            chip.BorderBrush = v.N("pri") > 0 ? Look.Brush(PRI[(int)v.N("pri")]) : on ? Paint.Tint("--accent", .45) : Look.Brush("--border");
            chip.Click += (o, e) =>
            {
                if (k == "date") DateMenu(chip, v.S("due"), r => QuestPick("date", "date,time,rep", r));
                else if (k == "pri") PriMenu(chip, n => QuestPick("pri", "pri", n));
                else if (k == "proj") ProjMenu(chip, (key, nm) => QuestPick("proj", "proj", key == "" ? null : new Dictionary<string, object> { { "key", key }, { "name", nm } }));
                else if (k == "aim") AimMenu(chip, key => QuestPick("aim", "aim", key));
            };
            qChips.Children.Add(chip);
        }
    }
    static readonly string[] PRI = { "--text-muted", "--danger", "--warn", "--info" };
    void QuestIgnore(List<string> words) { var l = new List<object>(new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<object[]>(qIgnore)); foreach (string w in words) l.Add(w); qIgnore = Bag.Write(l); QuestLine(); }
    /* a menu has said it, so the words that said something else go */
    void QuestPick(string k, string kinds, object v)
    {
        qSet[k] = v; string t = qText.Text, ig = qIgnore;
        brain.Do(() => { string s = brain.Call("_qdrop", t, ig, kinds); Dispatcher.BeginInvoke(new Action(() => { if (qText.Text == t && s != t) { qText.Text = s; qText.CaretIndex = s.Length; } else QuestLine(); qText.Focus(); })); });
    }
    void QuestAdd()
    {
        if (qText.Text.Trim() == "") { qText.Focus(); return; }
        var js = new System.Web.Script.Serialization.JavaScriptSerializer();
        QAct("add", qText.Text, js.DeserializeObject(qIgnore), new Dictionary<string, object>(qSet), js.DeserializeObject(qAt));
        QuestClear(); qText.Focus();
    }
    void QuestClear() { qSet.Clear(); qIgnore = "[]"; if (qText.Text == "") QuestLine(); else qText.Text = ""; }

    /* ── the screen ── */
    /* # and @ with the colour of their list under them */
    static FrameworkElement Mark(string s, int slot, double px = 14)
    {
        var p = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        p.Children.Add(Paint.Say(s, px, Look.Brush("--text-muted"), Paint.Mono, FontWeights.Bold));
        p.Children.Add(new Border { Height = 3, Margin = new Thickness(0, -1, 0, 0), Background = Look.Brush(s == "@" ? "--data-3" : "--data-" + Math.Max(1, slot)) });
        return p;
    }
    void QSide(Bag n)
    {
        if (n.S("head") != "") { var h = Paint.Label(n.S("head").ToUpperInvariant(), 12, .08, Look.Brush("--text-muted"), true); h.Margin = new Thickness(12, 24, 0, 4); h.HorizontalAlignment = HorizontalAlignment.Left; qSide.Children.Add(h); return; }
        string id = n.S("id"); bool on = id == qView;
        var p = new DockPanel();
        FrameworkElement ic = n.S("mark") != "" ? Mark(n.S("mark"), (int)n.N("slot")) : (FrameworkElement)Look.Icon(n.S("ic"), 16, Look.Brush(on ? "--accent" : "--text-muted"));
        ic.HorizontalAlignment = HorizontalAlignment.Center; ic.VerticalAlignment = VerticalAlignment.Center;
        var slot = new Grid { Width = 24, Margin = new Thickness(0, 0, 12, 0) }; slot.Children.Add(ic); DockPanel.SetDock(slot, Dock.Left); p.Children.Add(slot);
        if (n.N("n") > 0) { var c = Paint.Say(n.S("n"), 12, Look.Brush("--text-muted"), Paint.Mono); DockPanel.SetDock(c, Dock.Right); p.Children.Add(c); }
        p.Children.Add(Paint.Trim(Paint.Say(n.S("name"), 14, Look.Brush(on ? "--text-1" : "--text-2"), null, FontWeights.Medium)));
        var r = Press(p, n.S("name"), () => { if (PAGED.Contains(id)) Go("[\"quest\",\"" + id + "\"]"); else Quest(id); });
        r.ToolTip = null; r.Height = 44; r.Padding = new Thickness(12, 0, 12, 0); r.HorizontalContentAlignment = HorizontalAlignment.Stretch;
        if (on) r.Background = Paint.Solid("navon", Paint.Mix(Look.Colour("--surface-1"), Look.Colour("--accent"), .14));
        qSide.Children.Add(r);
    }
    void QuestShow(string s)
    {
        if (s == qSaid) return;
        var at = Keyboard.FocusedElement as TextBox;
        if (at != null && qHost.IsAncestorOf(at)) { qHeld = true; return; }      /* never while a task is being reworded */
        qSaid = s; qHeld = false;
        Bag b = Bag.Read(s);
        qView = b.S("id");
        bool mine = IsKeyboardFocusWithin;
        /* the side */
        string side = b.Json("side") + qView; if (side != qSideSaid) { qSideSaid = side; qSide.Children.Clear(); foreach (Bag n in b.L("side")) QSide(n); }
        /* the title */
        var t = new StackPanel { Orientation = Orientation.Horizontal };
        if (b.S("mark") != "") { var m = Paint.Say(b.S("mark"), 24, Look.Brush("--text-muted"), Paint.Mono, FontWeights.Bold); m.Margin = new Thickness(0, 0, 8, 0); t.Children.Add(m); }
        t.Children.Add(Paint.Say(b.S("title"), 24, Look.Brush("--text-1"), Look.Display, FontWeights.Bold));
        if (b.S("sub") != "") { var u = Paint.Say(b.S("sub"), 14, Look.Brush("--text-muted")); u.Margin = new Thickness(12, 5, 0, 0); t.Children.Add(u); }
        if (b.S("filter") != "") { var u = Boxed(b.S("filter"), "Filter today's tasks", null); if (b.B("filtered")) { u.BorderBrush = Look.Brush("--accent"); u.Foreground = Look.Brush("--accent"); } u.Click += (o, e) => FilterPop(u); u.Margin = new Thickness(16, -6, 0, -6); t.Children.Add(u); }
        qTitle.Content = t;
        qAdd.Visibility = b.B("add") ? Visibility.Visible : Visibility.Collapsed;
        string where = b.Json("at"); if (where != qAt || qChips.Children.Count == 0) { qAt = where; QuestLine(); }

        /* the lists */
        double off = qScroll.VerticalOffset;
        var was = qRows; qRows = new Dictionary<string, FrameworkElement>(); var l = new List<UIElement>(); int sections = 0;
        Action<FrameworkElement, bool, double> put = (e, held, under) => { e.SetValue(Columns.HeldProperty, held); e.SetValue(Columns.UnderProperty, under); l.Add(e); };
        int first = 0;
        if (b.S("note") != "") { put(Quiet(b.S("note")), first++ > 0, 16); }
        foreach (Bag m in b.L("more")) put(QKept(m, was, 0), first++ > 0, 0);
        if (first > 0) { sections++; l[l.Count - 1].SetValue(Columns.UnderProperty, 16.0); }
        foreach (Bag g in b.L("groups"))
        {
            sections++;
            var rows = g.L("rows");
            put(QHead(g), false, rows.Count > 0 ? 0 : 24);
            for (int i = 0; i < rows.Count; i++) put(QKept(rows[i], was, rows[i].Has("is") ? 1 : 2), i == 0 || rows.Count <= 8, i == rows.Count - 1 ? 24 : 0);
        }
        if (b.N("off") > 0) { put(Slip("shelf", "On the Someday shelf", b.S("off"), "", "[\"quest\",\"someday\"]"), false, 0); sections++; }
        if (b.S("none") != "") { var e = Quiet(b.S("none")); e.Margin = new Thickness(0, 32, 0, 0); put(e, false, 0); }
        if (qHost.Children.Count == 0) qHost.Children.Add(new Columns());
        var cols = (Columns)qHost.Children[0]; cols.Sections = Math.Max(1, sections); cols.Hold(l); QuestWide();
        qScroll.UpdateLayout(); qScroll.ScrollToVerticalOffset(off);
        var had = Keyboard.FocusedElement as Visual;
        if (mine && !IsKeyboardFocusWithin || had == null || PresentationSource.FromVisual(had) == null) Focus();      /* what was pressed is gone, and Ctrl+Z still has to land */
    }
    /* a row that says what it said is the one already drawn, so a tick redraws one row and not forty */
    Dictionary<string, FrameworkElement> qRows = new Dictionary<string, FrameworkElement>(); string qSideSaid = "";
    FrameworkElement QKept(Bag x, Dictionary<string, FrameworkElement> was, int kind)
    {
        string k = kind + x.All(); FrameworkElement r;
        if (was.TryGetValue(k, out r)) was.Remove(k);
        else r = kind == 0 ? Slip(x.S("ic"), x.S("t"), x.S("n"), x.S("mk"), "[\"quest\",\"" + x.S("to") + "\"]") : kind == 1 ? QBlock(x) : QRow(x);
        qRows[k] = r;
        return r;
    }
    void QuestWide()
    {
        if (qHost.Children.Count == 0) return;
        double room = Math.Max(300, ActualWidth - 256 - 48 - 10);
        qHost.Width = Columns.Across(((Columns)qHost.Children[0]).Sections, room);
    }
    Button Slip(string ic, string s, string n, string dot, string to)
    {
        var p = new DockPanel();
        var i = Look.Icon(ic, 18, Look.Brush("--accent")); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 8, 0); DockPanel.SetDock(i, Dock.Left); p.Children.Add(i);
        var x = Look.Icon("next", 16, Look.Brush("--text-2")); x.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(x, Dock.Right); p.Children.Add(x);
        if (n != "") { var c = Paint.Say(n, 14, Look.Brush("--text-muted")); c.Margin = new Thickness(0, 0, 8, 0); DockPanel.SetDock(c, Dock.Right); p.Children.Add(c); }
        if (dot != "") { var c = new Ellipse { Width = 8, Height = 8, Fill = Look.Brush(dot), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(8, 0, 6, 0) }; DockPanel.SetDock(c, Dock.Right); p.Children.Add(c); }
        p.Children.Add(Paint.Trim(Paint.Say(s, 16, Look.Brush("--text-1"), null, FontWeights.Medium)));
        var b = Press(p, s, () => { if (to.Contains("\"today\"")) Open(to); else Go(to); }); b.ToolTip = null;
        b.Height = 46; b.Padding = new Thickness(12, 0, 12, 0); b.Margin = new Thickness(0, 0, 0, 8); b.Background = Look.Brush("--surface-1"); b.BorderBrush = Look.Brush("--border"); b.BorderThickness = new Thickness(1); b.HorizontalContentAlignment = HorizontalAlignment.Stretch;
        return b;
    }
    FrameworkElement QHead(Bag g)
    {
        var p = new DockPanel { LastChildFill = false, Height = 44 };
        if (g.B("over"))
        {
            var due = new List<object>(); foreach (Bag r in g.L("rows")) if (!r.B("moved")) due.Add(new[] { r.S("d"), r.S("k") });
            Button move = Press(Paint.Say("Reschedule", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Move all of these", null); move.Height = 44; move.Padding = new Thickness(8, 0, 8, 0); move.ToolTip = null;
            move.Click += (o, e) => DateMenu(move, null, v => QAct("over", v["due"], due)); DockPanel.SetDock(move, Dock.Right);
            var late = new List<Bag>(); foreach (Bag r in g.L("rows")) if (!r.B("moved")) late.Add(r);
            var one = Press(Paint.Say("One by one", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Give each its own day", () => OneByOne(late)); one.Height = 44; one.Padding = new Thickness(8, 0, 8, 0); one.Margin = new Thickness(12, 0, 0, 0); one.ToolTip = null; DockPanel.SetDock(one, Dock.Right);
            p.Children.Add(one); p.Children.Add(move);
            var dot = new Ellipse { Width = 8, Height = 8, Fill = Look.Brush("--danger"), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 8, 0) }; p.Children.Add(dot);
        }
        p.Children.Add(Paint.Trim(Paint.Say(g.S("title"), 16, Look.Brush("--text-1"), Look.Display, FontWeights.Bold)));
        if (g.N("n") > 0) { var n = Paint.Say(g.S("n"), 12, Look.Brush("--text-muted"), Paint.Mono); n.Margin = new Thickness(12, 0, 0, 0); p.Children.Add(n); }
        return new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) };
    }
    /* the small line: the words left, projects and labels right */
    FrameworkElement QMeta(List<Bag> l, UIElement first)
    {
        var p = new Facts { Margin = new Thickness(0, 4, 0, 0) };
        if (first != null) p.Children.Add(first);
        foreach (Bag m in l)
        {
            string c = m.S("cls"); bool strong = c.StartsWith("late", StringComparison.Ordinal) || c.StartsWith("soon", StringComparison.Ordinal);
            var s = new StackPanel { Orientation = Orientation.Horizontal, Tag = c == "pj" ? "r" : null };
            if (c.Contains("mk-dot")) s.Children.Add(new Ellipse { Width = 8, Height = 8, Fill = Look.Brush("--success"), Margin = new Thickness(0, 0, 6, 0), VerticalAlignment = VerticalAlignment.Center });
            if (m.S("ic") != "") { var i = Look.Icon(m.S("ic"), 14, Look.Brush(c == "late" ? "--danger" : strong ? "--success" : "--text-muted")); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 4, 0); s.Children.Add(i); }
            if (m.S("mark") != "") { var k = m.S("mark") == "^" ? Paint.Say("^", 12, Look.Brush("--text-muted"), Paint.Mono, FontWeights.Bold) : Mark(m.S("mark"), (int)m.N("slot"), 12); k.Margin = new Thickness(0, 0, 4, 0); s.Children.Add(k); }
            s.Children.Add(c == "src" ? Paint.Label(m.S("t").ToUpperInvariant(), 12, .08, Look.Brush("--text-muted")) : (FrameworkElement)Paint.Trim(Paint.Say(m.S("t"), 12, Look.Brush(strong ? "--text-1" : "--text-muted"), null, FontWeights.Medium)));
            p.Children.Add(s);
        }
        return p;
    }
    Border QLine(Grid g) { var b = new Border { Child = g, Background = Brushes.Transparent, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1), Padding = new Thickness(4, 12, 4, 12) }; b.MouseEnter += (o, e) => b.Background = Look.Brush("--surface-1"); b.MouseLeave += (o, e) => b.Background = Brushes.Transparent; return b; }
    FrameworkElement QRow(Bag x)
    {
        string d = x.S("d"), id = x.S("k"); bool done = x.B("done"), moved = x.B("moved");
        var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(28) }); g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        object face = moved ? (object)Paint.Say(">", 14, Look.Brush("--text-muted"), Paint.Mono, FontWeights.Bold)
            : new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1), BorderBrush = Look.Brush(done ? "--text-muted" : "--accent"), Background = done ? Look.Brush("--text-muted") : null };
        var k = Press(face, (done ? "Mark not done: " : "Complete: ") + x.S("text"), () => QAct("tick", d, id));
        k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-14, -15, -14, -15); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top;
        g.Children.Add(k);
        var body = new StackPanel();
        var w = Words(x.S("text"), x.S("link"), 16, Look.Brush(done || moved ? "--text-muted" : "--text-1")); w.FontWeight = FontWeights.Medium; Paint.Wrap(w, 25.6);
        if (x.S("at") != "") w.Inlines.Add(new Run("  " + x.S("at")) { FontFamily = Paint.Mono, FontSize = 12, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--accent") });
        if (done) foreach (Inline n in w.Inlines) n.TextDecorations = TextDecorations.Strikethrough;
        body.Children.Add(w);
        Button kids = null;
        if (x.N("kids") > 0)
        {
            var kp = new StackPanel { Orientation = Orientation.Horizontal }; var ki = Look.Icon(x.B("open") ? "collapse" : "expand", 12, Look.Brush("--text-1")); ki.VerticalAlignment = VerticalAlignment.Center; ki.Margin = new Thickness(0, 0, 4, 0); kp.Children.Add(ki);
            kp.Children.Add(new TextBlock { Text = x.S("kids") + (x.N("kids") == 1 ? " subtask" : " subtasks"), FontSize = 12, Foreground = Look.Brush("--text-1"), TextDecorations = TextDecorations.Underline });
            kids = Press(kp, "Subtasks", () => QAct("kids", id)); kids.ToolTip = null; kids.Padding = new Thickness(0, 8, 0, 8); kids.Margin = new Thickness(0, -8, 0, -8);
        }
        body.Children.Add(QMeta(x.L("meta"), kids));
        SetColumn(body, 1); g.Children.Add(body);
        var acts = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(12, -12, 0, -12) };
        Func<object, string, Button> act = (what, says) => { var b = Press(what, says, null); b.Width = b.Height = 44; b.Margin = new Thickness(0, 0, 4, 0); acts.Children.Add(b); return b; };
        Brush quiet = Look.Brush("--text-muted");
        var bd = act(Look.Icon("calendar", 18, quiet), "Due date"); bd.Click += (o, e) => DateMenu(bd, x.S("due"), v => QAct("set", d, id, v));
        var bp = act(Look.Icon("pin", 18, Look.Brush(PRI[(int)Math.Min(3, x.N("pri"))])), x.N("pri") > 0 ? "Priority " + x.S("pri") : "Priority"); bp.Click += (o, e) => PriMenu(bp, n => QAct("set", d, id, new Dictionary<string, object> { { "pri", n } }));
        var bm = act(Paint.Say("#", 16, quiet, Paint.Mono, FontWeights.Bold), "Move to"); bm.Click += (o, e) => ProjMenu(bm, (key, nm) => QAct("set", d, id, new Dictionary<string, object> { { "proj", key } }));
        var bo = act(Look.Icon("more", 18, quiet), "More"); bo.Click += (o, e) => QMenu(x, bo, body, w);
        SetColumn(acts, 2); g.Children.Add(acts);
        var r = QLine(g); r.Cursor = Cursors.Hand;
        if (x.N("depth") > 0) { r.Margin = new Thickness(24 * x.N("depth"), 0, 0, 0); r.BorderThickness = new Thickness(2, 0, 0, 1); r.Padding = new Thickness(12, 12, 4, 12); }
        r.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; if (x.B("rev")) Go("[\"quest\",\"goals\"]"); else QEdit(x, body, w); };
        r.MouseRightButtonUp += (o, e) => { e.Handled = true; QMenu(x, null, body, w); };
        return r;
    }
    FrameworkElement QBlock(Bag x)
    {
        Bag s = x.O("is"); bool on = s.B("on"); string id = x.S("blk");
        var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(44) }); g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var k = Press(new Ellipse { Width = 24, Height = 24, StrokeThickness = 2, Stroke = Look.Brush(on ? "--text-muted" : "--border-strong"), Fill = on ? Look.Brush("--text-muted") : Brushes.Transparent }, (on ? "Mark not done: " : "Complete: ") + x.S("name"), () => QAct("blk", id));
        k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-12, -12, 0, -12); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top; k.IsEnabled = id != ""; if (id == "") k.Opacity = .4;
        g.Children.Add(k);
        var body = new StackPanel(); var w = Words(x.S("name"), x.S("link"), 16, Look.Brush(on || s.B("past") ? "--text-muted" : "--text-1")); w.FontWeight = FontWeights.Medium; Paint.Wrap(w, 25.6);
        if (on) foreach (Inline n in w.Inlines) n.TextDecorations = TextDecorations.Strikethrough;
        body.Children.Add(w); body.Children.Add(QMeta(s.L("meta"), null)); SetColumn(body, 1); g.Children.Add(body);
        var go = Press(Look.Icon("forward", 18, Look.Brush("--text-muted")), "Open in BLOCK", () => Block("")); go.Width = go.Height = 44; go.Margin = new Thickness(0, -12, 4, -12); go.VerticalAlignment = VerticalAlignment.Top; SetColumn(go, 2); g.Children.Add(go);
        var r = QLine(g); if (s.B("now")) { Brush b = Paint.Tint("--success", .08); r.Background = b; r.MouseLeave += (o, e) => r.Background = b; }
        return r;
    }
    /* its words become a box: Enter or leaving saves, Escape puts them back */
    void QEdit(Bag x, StackPanel body, TextBlock words)
    {
        if (body.Children[0] is TextBox) return;
        var t = new TextBox { Style = (Style)Resources["words"], Text = x.S("text"), FontSize = 16, TextWrapping = TextWrapping.Wrap, FontFamily = Look.Body, MinHeight = 26 };
        AutomationProperties.SetName(t, "Edit the task");
        bool over = false;
        Action<bool> end = save =>
        {
            if (over) return; over = true;
            string s = t.Text.Trim(); body.Children.RemoveAt(0); body.Children.Insert(0, words); Focus();
            if (save && s != "" && s != x.S("text")) QAct("words", x.S("d"), x.S("k"), s); else if (qHeld) { qHeld = false; QuestAgain(); }
        };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; end(true); } if (e.Key == Key.Escape) { e.Handled = true; end(false); } };
        t.LostKeyboardFocus += (o, e) => end(true);
        t.MouseLeftButtonUp += (o, e) => e.Handled = true;
        body.Children.RemoveAt(0); body.Children.Insert(0, t); t.Focus(); t.CaretIndex = t.Text.Length;
    }

    /* ── menus ── */
    void QMenu(Bag x, UIElement at, StackPanel body, TextBlock words)
    {
        string d = x.S("d"), id = x.S("k"); bool done = x.B("done");
        var l = new List<object> { Item("Edit", () => QEdit(x, body, words)), Item(done ? "Mark not done" : "Complete", () => QAct("tick", d, id)) };
        if (!done && !x.B("moved")) l.Add(Item("Move to tomorrow", () => QAct("tom", d, id)));
        if (x.B("canShelf")) l.Add(x.B("shelf") ? Item("Back on the list", () => QAct("shelf", d, id, 0)) : Item("Put on the Someday shelf", () => QAct("shelf", d, id, 1)));
        l.Add(new Separator()); l.Add(Item("Cancel it", () => QAct("cancel", d, id)));
        var del = Item("Delete", () => QAct("del", d, id)); del.Foreground = Look.Brush("--danger"); l.Add(del);
        Drop(at, l.ToArray());
    }
    void PriMenu(UIElement at, Action<int> pick) { var l = new List<object>(); foreach (int n in new[] { 1, 2, 3, 0 }) { int v = n; l.Add(Faced(n > 0 ? "Priority " + n : "No priority", Look.Icon("pin", 16, Look.Brush(PRI[n])), () => pick(v))); } Drop(at, l.ToArray()); }
    MenuItem Faced(string s, FrameworkElement ic, Action go) { var p = new StackPanel { Orientation = Orientation.Horizontal }; ic.Margin = new Thickness(0, 0, 10, 0); ic.VerticalAlignment = VerticalAlignment.Center; p.Children.Add(ic); p.Children.Add(Paint.Say(s, 14, Look.Brush("--text-1"))); var m = Item("", go); m.Header = p; AutomationProperties.SetName(m, s); return m; }
    void Lists(Action<Bag> then) { brain.Do(() => { string s = brain.Call("_qlists"); Dispatcher.BeginInvoke(new Action(() => then(Bag.Read(s)))); }); }
    void ProjMenu(UIElement at, Action<string, string> pick) { Lists(b => { var l = new List<object> { Faced("Inbox", Look.Icon("rows", 16, Look.Brush("--text-2")), () => pick("", "")) }; foreach (Bag p in b.L("proj")) { Bag v = p; l.Add(Faced(v.S("t"), Mark("#", (int)v.N("slot")), () => pick(v.S("k"), v.S("t")))); } Drop(at, l.ToArray()); }); }
    void AimMenu(UIElement at, Action<string> pick) { Lists(b => { var l = new List<object> { Item("No main quest", () => pick("")) }; foreach (Bag p in b.L("aim")) { Bag v = p; l.Add(Item("^ " + v.S("t"), () => pick(v.S("k")))); } Drop(at, l.ToArray()); }); }

    /* A day in plain words, the five usual ones, or a month to press. `was`
       is the day it has; what is picked comes back as {due} alone, or with a
       time and a repeat when they were typed. */
    void DateMenu(UIElement at, string was, Action<Dictionary<string, object>> pick)
    {
        brain.Do(() => { string s = brain.Call("_qdates"); Dispatcher.BeginInvoke(new Action(() => DatePop(at, was, Bag.Read(s), pick))); });
    }
    Popup Pop(UIElement at, UIElement what)
    {
        /* placed by where the button is now: a redraw replaces the button and must not take this with it */
        Grid on = Host; Point p = at == null ? Mouse.GetPosition(on) : at.TranslatePoint(new Point(0, at.RenderSize.Height), on);
        var pop = new Popup { PlacementTarget = on, Placement = PlacementMode.Relative, HorizontalOffset = p.X, VerticalOffset = p.Y, StaysOpen = false, AllowsTransparency = true, Child = new Border { Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), Child = what, Resources = Resources, UseLayoutRounding = true } };
        TextElement.SetFontFamily(pop.Child, Look.Body); TextOptions.SetTextFormattingMode(pop.Child, TextFormattingMode.Display);
        var in_ = (Border)pop.Child; in_.Focusable = true; in_.FocusVisualStyle = null;
        in_.KeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; pop.IsOpen = false; } };
        pop.Opened += (o, e) => in_.Focus();
        pop.Closed += (o, e) => Focus();
        return pop;
    }
    /* Today narrowed to some projects, priorities or labels. It stays open while picking. */
    void FilterPop(UIElement at)
    {
        var all = new StackPanel { Width = 280, Margin = new Thickness(8) };
        var pop = Pop(at, new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, MaxHeight = 640, Focusable = false, Content = all });
        Action show = null;
        Action<object, object> pick = (k, v) => { QAct("fil", k, v); show(); };
        show = () => brain.Do(() =>
        {
            string s = brain.Call("_qfil");
            Dispatcher.BeginInvoke(new Action(() =>
            {
                Bag b = Bag.Read(s); all.Children.Clear();
                foreach (Bag g in b.L("secs"))
                {
                    var h = Paint.Label(g.S("head").ToUpperInvariant(), 12, .08, Look.Brush("--text-muted"), true); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(8, 8, 0, 4); all.Children.Add(h);
                    foreach (Bag i in g.L("items"))
                    {
                        Bag v = i; var p = new DockPanel(); var tick = new Grid { Width = 24 }; if (v.B("on")) tick.Children.Add(Look.Icon("done", 16, Look.Brush("--accent"))); p.Children.Add(tick);
                        var n = Paint.Say(v.S("n"), 12, Look.Brush("--text-muted"), Paint.Mono); DockPanel.SetDock(n, Dock.Right); p.Children.Add(n); p.Children.Add(Paint.Trim(Paint.Say(v.S("t"), 14, Look.Brush("--text-1"))));
                        var k = Press(p, v.S("t"), () => pick(v.S("k"), v.Raw("v"))); k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(8, 0, 8, 0); k.HorizontalContentAlignment = HorizontalAlignment.Stretch; all.Children.Add(k);
                    }
                }
                if (b.B("on")) { var k = Boxed("Show all", "Show all", () => pick("", "")); k.Margin = new Thickness(0, 8, 0, 0); all.Children.Add(k); }
                pop.Child.Focus();      /* the button pressed is gone, and Escape with it */
            }));
        });
        show(); pop.IsOpen = true;
    }
    /* the overdue ones, one at a time; what was set is written when it closes */
    void OneByOne(List<Bag> l)
    {
        var set = new List<object>(); int i = 0; Grid veil = null; Action draw = null;
        Action end = () => { if (veil == null) return; quest.Children.Remove(veil); veil = null; Focus(); if (set.Count > 0) QAct("each", set); };
        var card = new StackPanel { Width = 472, Margin = new Thickness(24) };
        veil = new Grid { Background = new SolidColorBrush(Color.FromArgb(150, 0, 0, 0)), Focusable = true }; SetColumnSpan(veil, 2);
        veil.Children.Add(new Border { Child = card, Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
        veil.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; end(); } };
        veil.MouseLeftButtonDown += (o, e) => { if (e.OriginalSource == veil) end(); };
        quest.Children.Add(veil); veil.Focus();
        brain.Do(() => { string s = brain.Call("_qdates"); Dispatcher.BeginInvoke(new Action(() =>
        {
            Bag days = Bag.Read(s);
            draw = () =>
            {
                card.Children.Clear();
                if (i >= l.Count) { end(); return; }
                Bag x = l[i];
                Action<string> go = d => { if (d != null) set.Add(new[] { x.S("d"), x.S("k"), d }); i++; draw(); };
                card.Children.Add(Paint.Say((i + 1) + " of " + l.Count, 12, Look.Brush("--text-muted")));
                var w = Paint.Wrap(Paint.Say(x.S("text"), 20, Look.Brush("--text-1"), null, FontWeights.Medium), 28); w.Margin = new Thickness(0, 8, 0, 16); card.Children.Add(w);
                var box = new WrapPanel(); Action<string, Action<Button>> chip = (t, f) => { Button k = null; k = Boxed(t, t, () => f(k)); k.ToolTip = null; k.Height = 44; k.Margin = new Thickness(0, 0, 8, 8); box.Children.Add(k); };
                foreach (Bag q in days.L("quick")) { string d = q.S("d"); chip(q.S("t"), k => go(d)); }
                chip("Pick a day", k => DateMenu(k, x.S("due"), v => go(Convert.ToString(v["due"])))); chip("Skip", k => go(null)); chip("Done", k => end());
                card.Children.Add(box);
            };
            draw();
        })); });
    }
    void DatePop(UIElement at, string was, Bag b, Action<Dictionary<string, object>> pick)
    {
        var all = new StackPanel { Width = 308, Margin = new Thickness(8) };
        var pop = Pop(at, all);
        Action<Dictionary<string, object>> give = v => { pop.IsOpen = false; pick(v); };
        Func<string, Dictionary<string, object>> only = d => d == "" ? new Dictionary<string, object> { { "due", "" }, { "at", null }, { "rep", null } } : new Dictionary<string, object> { { "due", d } };
        var t = new TextBox { Style = (Style)Resources["words"], FontSize = 16, Height = 40, VerticalContentAlignment = VerticalAlignment.Center, Margin = new Thickness(8, 0, 8, 0) }; AutomationProperties.SetName(t, "Date");
        var ghost = Paint.Say("Date", 16, Look.Brush("--text-muted")); ghost.Margin = new Thickness(8, 0, 0, 0); ghost.IsHitTestVisible = false;
        var tg = new Grid(); tg.Children.Add(ghost); tg.Children.Add(t); all.Children.Add(tg);
        var hint = Paint.Say("", 12, Look.Brush("--accent")); hint.Margin = new Thickness(8, 4, 8, 4); hint.Height = 16; all.Children.Add(hint);
        Bag read = null; int ask = 0;
        Action<bool> look = go => { string s = t.Text; int n = ++ask; brain.Do(() => { string r = brain.Call("_qwhen", s); Dispatcher.BeginInvoke(new Action(() => { if (n != ask) return; read = Bag.Read(r); hint.Text = read.S("t"); if (go && read.Has("due")) give(new Dictionary<string, object> { { "due", read.Raw("due") }, { "at", read.Raw("at") }, { "rep", read.Raw("rep") } }); })); }); };
        t.TextChanged += (o, e) => { ghost.Visibility = t.Text == "" ? Visibility.Visible : Visibility.Collapsed; look(false); };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; look(true); } if (e.Key == Key.Escape) { e.Handled = true; pop.IsOpen = false; } };
        foreach (Bag q in b.L("quick"))
        {
            string d = q.S("d"); var p = new DockPanel(); var i = Look.Icon(q.S("ic"), 16, Look.Brush("--text-2")); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 10, 0); DockPanel.SetDock(i, Dock.Left); p.Children.Add(i);
            var r = Paint.Say(q.S("r"), 12, Look.Brush("--text-muted")); DockPanel.SetDock(r, Dock.Right); p.Children.Add(r); p.Children.Add(Paint.Say(q.S("t"), 14, Look.Brush("--text-1")));
            var k = Press(p, q.S("t"), () => give(only(d))); k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(8, 0, 8, 0); k.HorizontalContentAlignment = HorizontalAlignment.Stretch; if (was != null && d == was) k.Background = Paint.Tint("--accent", .14); all.Children.Add(k);
        }
        var month = new ContentControl { Focusable = false, Margin = new Thickness(0, 8, 0, 0) }; all.Children.Add(month);
        var busy = new HashSet<string>(b.W("busy")); DateTime today = DateTime.ParseExact(b.S("today"), "yyyy-MM-dd", CultureInfo.InvariantCulture), on;
        if (string.IsNullOrEmpty(was) || !DateTime.TryParseExact(was, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out on)) on = today;
        Action<DateTime> show = null;
        show = m =>
        {
            var s = new StackPanel(); var bar = new DockPanel { LastChildFill = true };
            var back = Press(Look.Icon("back", 16, Look.Brush("--text-2")), "Month before", () => show(m.AddMonths(-1))); back.Width = back.Height = 44; DockPanel.SetDock(back, Dock.Left); bar.Children.Add(back);
            var next = Press(Look.Icon("next", 16, Look.Brush("--text-2")), "Month after", () => show(m.AddMonths(1))); next.Width = next.Height = 44; DockPanel.SetDock(next, Dock.Right); bar.Children.Add(next);
            var nm = Paint.Say(m.ToString("MMMM yyyy", CultureInfo.InvariantCulture), 14, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); nm.HorizontalAlignment = HorizontalAlignment.Center; bar.Children.Add(nm); s.Children.Add(bar);
            var days = new UniformGrid { Columns = 7 }; foreach (string h in new[] { "S", "M", "T", "W", "T", "F", "S" }) { var ht = Paint.Say(h, 12, Look.Brush("--text-muted")); ht.HorizontalAlignment = HorizontalAlignment.Center; days.Children.Add(ht); }
            for (int i = 0; i < (int)m.DayOfWeek; i++) days.Children.Add(new Border());
            for (DateTime d = m; d.Month == m.Month; d = d.AddDays(1))
            {
                string key = d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture); bool past = d < today, sel = key == was;
                var f = new Grid { Width = 44, Height = 40 }; var n = Paint.Say(d.Day.ToString(), 14, Look.Brush(sel ? "--accent-fg" : past ? "--text-muted" : d == today ? "--accent" : "--text-1")); n.HorizontalAlignment = HorizontalAlignment.Center;
                if (sel) f.Children.Add(new Ellipse { Width = 32, Height = 32, Fill = Look.Brush("--accent") }); f.Children.Add(n);
                if (busy.Contains(key) && !sel) f.Children.Add(new Ellipse { Width = 4, Height = 4, Fill = Look.Brush("--text-muted"), VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, 4) });
                var k = Press(f, d.ToString("d MMMM", CultureInfo.InvariantCulture), () => give(only(key))); k.ToolTip = null; days.Children.Add(k);
            }
            s.Children.Add(days); month.Content = s;
        };
        show(new DateTime(on.Year, on.Month, 1));
        pop.Opened += (o, e) => t.Focus();
        pop.IsOpen = true;
    }
}
