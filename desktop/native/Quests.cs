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
   piece never breaks; a long section is handed over in pieces. Pieces marked
   Lead have the first column to themselves, and the rest stand beside it. */
class Columns : Panel
{
    public int Sections = 1;
    const double LEAST = 448, MOST = 576, GAP = 32;
    double wide; readonly List<int> where = new List<int>(); readonly List<UIElement> rest = new List<UIElement>(); bool led;
    public static readonly DependencyProperty LeadProperty = DependencyProperty.RegisterAttached("Lead", typeof(bool), typeof(Columns), new FrameworkPropertyMetadata(false, FrameworkPropertyMetadataOptions.AffectsParentMeasure));
    static bool Leads(UIElement e) { return (bool)e.GetValue(LeadProperty); }
    /* how many stand side by side in that much room, and how wide each is */
    static int Many(int sections, double w) { return Math.Max(1, Math.Min(sections, (int)Math.Floor((w + GAP) / (LEAST + GAP)))); }
    public static double Each(int sections, double w) { int n = Many(sections, w); return Math.Floor((w - (n - 1) * GAP) / n); }
    /* a piece held to the one before it, and the space under it when another follows */
    public static readonly DependencyProperty HeldProperty = DependencyProperty.RegisterAttached("Held", typeof(bool), typeof(Columns), new FrameworkPropertyMetadata(false, FrameworkPropertyMetadataOptions.AffectsParentMeasure));
    public static readonly DependencyProperty UnderProperty = DependencyProperty.RegisterAttached("Under", typeof(double), typeof(Columns), new FrameworkPropertyMetadata(0.0, FrameworkPropertyMetadataOptions.AffectsParentMeasure));
    static bool Held(UIElement e) { return (bool)e.GetValue(HeldProperty); }
    static double High(UIElement e) { return e.DesiredSize.Height + (double)e.GetValue(UnderProperty); }
    public static double Across(int n, double room, bool lead = false) { double most = lead ? 768 : MOST; return Math.Min(room, Math.Max(768, n * most + (n - 1) * GAP)); }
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
        int n = Many(Sections, w);
        wide = Each(Sections, w);
        led = false; if (n > 1) foreach (UIElement c in InternalChildren) led |= Leads(c);
        double all = 0; rest.Clear();
        foreach (UIElement c in InternalChildren) { c.Measure(new Size(wide, double.PositiveInfinity)); if (led && Leads(c)) continue; all += High(c); rest.Add(c); }
        int room = led ? n - 1 : n;
        double low = 0, high = all;
        while (high - low > 1) { double mid = (low + high) / 2; if (Fill(mid) <= room) high = mid; else low = mid; }
        Fill(high);
        double tall = 0; Place((c, x, y) => tall = Math.Max(tall, y + High(c)));
        return new Size(w, tall);
    }
    /* each piece, its column and how far down it */
    void Place(Action<UIElement, int, double> put)
    {
        double first = 0, y = 0; int col = 0, i = 0;
        foreach (UIElement c in InternalChildren)
        {
            if (led && Leads(c)) { put(c, 0, first); first += High(c); continue; }
            if (where[i] != col) { col = where[i]; y = 0; }
            put(c, col + (led ? 1 : 0), y); y += High(c); i++;
        }
    }
    /* how many columns it takes when none is taller than h; one piece taller than that counts as too many */
    int Fill(double h)
    {
        where.Clear(); double y = 0; int col = 0, n = rest.Count; bool over = false;
        for (int i = 0; i < n; )
        {
            int j = i + 1; double t = High(rest[i]);
            for (; j < n && Held(rest[j]); j++) t += High(rest[j]);
            if (y > 0 && y + t > h + .5) { col++; y = 0; }
            over |= t > h + .5;
            for (; i < j; i++) where.Add(col);
            y += t;
        }
        return over ? int.MaxValue : col + 1;
    }
    protected override Size ArrangeOverride(Size s)
    {
        Place((c, x, y) => c.Arrange(new Rect(x * (wide + GAP), y, wide, c.DesiredSize.Height)));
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
function _qrow(x,info,g,depth,kids){var tm=Journal.timeText(x),R=Quests.rowOf(x,info,g,depth>0);return {d:x.date,k:x.key,text:R.say,at:tm.s,link:Cards.linkIn(x)||'',done:!!x.done&&!x.movedAway,moved:!!x.movedAway,pri:x.pri||0,proj:x.proj||'',
  due:Quests.dueOf(x)||'',time:x.at||null,rep:x.rep||null,tags:x.tags||[],depth:Math.min(depth||0,3),kids:kids||0,open:!!_qo[x.key],rev:!!x.aimrev,shelf:!!_sh[x.key],canShelf:!x.done&&!x.rep&&!Journal.fed(x),facts:R.facts,date:R.date,late:R.late,under:R.under}}
function _quest(v){
  _sh=Quests.shelf();
  if(!v){v=Rec.setting('quest','view')||'today';if(v=='cal'||v=='goals'||v=='board')v='today'}
  if(v.indexOf('p:')==0&&!Rec.get('project',null,v.slice(2)))v='today';
  if(v.indexOf('t:')==0&&Quests.tagsInUse().indexOf(v.slice(2))<0)v='today';
  var info=Quests.view(v),t=Day.today(),F=Journal.todayFilter(),n=0,more=[];
  var groups=info.groups.filter(function(g){return g.items.length||g.day&&!g.fold}).map(function(g){
    var it=g.items.slice(),rows;n+=it.length;
    if(g.shut)rows=[];
    else if(g.mixed){var nx=Quests.nextBlock(it);rows=it.sort(Quests.sortDay).map(function(x){if(!x.blk)return _qrow(x,info,g);var b=x.blk;return {blk:b.actId||'',name:b.name,link:b.link||'',is:Quests.blockOf(b,g.day,nx)}})}
    else if(g.tree)rows=Quests.tree(it,_qo).map(function(o){return _qrow(o.x,info,g,o.depth,o.kids)});
    else rows=it.sort(Quests.sortOf(g)).map(function(x){return _qrow(x,info,g)});
    return {title:g.title,over:!!g.over,id:g.id||'',fold:!!g.fold,shut:!!g.shut,swap:!!g.swap,hint:g.hint||'',found:!!g.found,lands:Quests.lands(g),lead:!!g.lead,none:g.items.length?'':info.hidden&&g.none?'Every task today is hidden by the filter.':g.none||'',n:g.step?0:g.items.filter(function(x){return !x.movedAway}).length,rows:rows}});
  if(v=='today'){var b=Rec.get('brief',t,'');if(b&&b.text)more.push({ic:'info',t:'Today\u2019s brief',to:'today'});
    if(Day.dow(t)<2){more.push({ic:'schedule',t:'Plan the week',to:'week'});if(Tasks.five(Quests.quests(),_sh).length)more.push({ic:'shelf',t:'From the Someday shelf',to:'someday'})}
    var am=Rec.setting('quest','showAim')===0?null:info.groups.some(function(g){return g.step})?null:Quests.aimForToday();if(am){var hl=Goals.health(am,Quests.quests());more.push({ic:'goal',t:am.text,n:hl&&hl.v?Goals.NAME[hl.v]:Quests.hzOf(am.h).name,mk:hl&&hl.v?{on:'--success',adj:'--warn',off:'--danger'}[hl.v]:'',to:'goals'})}}
  if(v=='upcoming')more.push({ic:'schedule',t:'Plan the week',to:'week'})
  return JSON.stringify({id:v,title:info.title,sub:info.sub||'',mark:info.hash?'#':info.at?'@':'',side:Quests.side(v),groups:groups,off:info.off||0,more:more,add:v!='speak'&&v!='someday'&&v!='find',find:v=='find',
    note:v=='speak'?'Claude writes these in Todoist and SPEAK asks them. They are not in your lists or counts.':v=='someday'?'Tasks with no date, untouched for 90 days.':'',
    none:n||v=='today'?'':v=='find'?info.none:'No tasks',filter:v!='today'?'':Journal.filterOn(F)?(info.hidden?info.hidden+' hidden':'Filter on'):'Filter',filtered:v=='today'&&Journal.filterOn(F),at:{due:info.due||'',proj:info.proj||''}})}
/* the add line as it stands: what was read, and the chips under it */
function _qline(text,ignore,set,at,caret){
  var o=Quests.compose(text,JSON.parse(ignore),JSON.parse(set),JSON.parse(at)),p=o.p,S=JSON.parse(set),w=function(ks){return p.spans.filter(function(s){return ks.indexOf(s.kind)>-1}).map(function(s){return s.word})};
  var c=[],d=w(['date','time','rep']),pr=w(['pri']),pj=w(['proj']),am=w(['aim']);
  c.push({k:'date',ic:'calendar',t:(o.due||o.at?Quests.whenLabel(o.due,o.at):'Date')+(o.rep?' \u00b7 '+Quests.repLabel(o.rep):''),on:!!o.due,words:d,x:!!(d.length||S.date),due:o.due||'',time:o.at||null,rep:o.rep||null});
  c.push({k:'pri',t:o.pri?'P'+o.pri:'Priority',on:!!o.pri,pri:o.pri||0,words:pr,x:!!(pr.length||S.pri)});
  c.push({k:'proj',mark:o.proj?'#':'',t:o.proj?o.projName||Quests.projName(o.proj):'Inbox',on:!!o.proj,proj:o.proj||'',words:pj,x:!!(pj.length||S.proj!==undefined)});
  (o.tags||[]).forEach(function(t){c.push({k:'tag',mark:'@',t:t,on:true,words:w(['tag']).filter(function(x){return Quests.slug(x.slice(1))==t}),x:true})});
  if(o.aim||Quests.openAims().length)c.push({k:'aim',ic:o.aim?'':'goal',mark:o.aim?'^':'',t:o.aim?Quests.aimName(o.aim):'Main quest',on:!!o.aim,aim:o.aim||'',words:am,x:!!(am.length||S.aim)});
  return JSON.stringify({chips:c,spans:p.spans.map(function(s){return {a:s.start,b:s.end,kind:s.kind}}),sug:Quests.suggest(text,caret,JSON.parse(ignore))||0})}
function _qlook(q){Quests.look(q);return ''}
function _qtags(){return JSON.stringify({tags:Quests.tagsInUse()})}
function _qkeys(){return JSON.stringify({keys:Quests.KEYS.map(function(k){return {k:k[0],t:k[1]}})})}
/* the sections of its project, and the one it is in */
function _qsecs(d,k){var x=_x(d,k);if(!x)return '{}';var L=Quests.quests().filter(function(q){return !q.done&&(q.proj||'')==(x.proj||'')}),n=L.map(Tasks.section).filter(Boolean);return JSON.stringify({on:Tasks.section(x)||'',all:n.filter(function(a,i){return n.indexOf(a)==i}).sort(Tasks.sectionRank(L))})}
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
/* all of one task, as its card has it: `st` what was changed there and not saved */
function _qfull(d,k,st){var F=Quests.full(d,k);if(!F)return '{}';F.st=Object.assign(Quests.setOf(_x(d,k)),JSON.parse(st));F.facts=Quests.factsOf(F,F.st);return JSON.stringify(F)}
function _qact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],id=a[2],T=Day.today(),say=null,x;_undo=null;
  if(k=='swap'){var w=Tasks.stepSwap();if(!w)return '';_undo=w.undo;return JSON.stringify({say:w.say})}
  if(k=='kids'){_qo[d]=!_qo[d];return ''}
  if(k=='fold'){Quests.flip(d);return ''}
  if(k=='blk'){if(Rec.has('tick',T,d))Rec.del('tick',T,d);else Rec.set('tick',T,d,{src:'quest'});return ''}
  if(k=='add'){var o=Quests.compose(d,a[2],a[3],a[4]);if(!o.text)return '';Quests.add(o);return ''}
  if(k=='fil'){var f=Journal.todayFilter(),g={on:1,proj:[],pri:[],tags:[]};['proj','pri','tags'].forEach(function(z){if(Array.isArray(f[z]))g[z]=f[z].slice()});if(!d)g.on=0;else{var at=g[d].indexOf(id);if(at>-1)g[d].splice(at,1);else g[d].push(id)}Rec.setting('quest','todayFilter',g);return ''}
  if(k=='each'){_undo=_qkeep(d);d.forEach(function(r){var y=_x(r[0],r[1]);if(y)Quests.save(y,{due:r[2]})});return JSON.stringify({say:['Set ',d.length+(d.length==1?' date':' dates'),'']})}
  if(k=='over'){_undo=_qkeep(id);id.forEach(function(r){var y=_x(r[0],r[1]);if(y)Quests.save(y,{due:d})});return JSON.stringify({say:['',id.length+(id.length==1?' task':' tasks'),d?' moved to '+Quests.dayWord(d):' moved to No date']})}
  x=_x(d,id);if(!x)return '';
  if(k=='set'){_undo=_qkeep([[d,id]]);say=Quests.did(x,a[3]);Quests.save(x,a[3])}
  else if(k=='words'){var st=Object.assign(Quests.setOf(x),a[4]||{}),p=Quests.reworded(a[3],st,x);if(!p)return '';if(st.projName&&!p.projName)p.projName=st.projName;_undo=_qkeep([[d,id]]);say=Quests.did(x,p);Quests.save(x,p)}
  else if(k=='sub'){Quests.addSub(d,id,a[3])}
  else{var dr=k=='drop'?Quests.drop(a[3],{d:d,k:id},a[4],a[5]):k=='dropon'?Quests.dropOn({d:d,k:id},a[3]):Quests.act(d,id,k,k=='cancel'?1:a[3]);if(!dr)return '';_undo=dr.undo;say=dr.say}
  return say?JSON.stringify({say:say}):''}
";
    public string Quest(string v) { return rules.Call("_quest", v).ToString(); }
    public string Call(string fn, params object[] a) { return rules.Call(fn, a).ToString(); }
}

partial class Board
{
    Grid quest; StackPanel qSide, qChips; TextBox qFind; Border qFindBox; string qFrom = "today", qShown = ""; ScrollViewer qScroll, qSideBox; Grid qTop; ContentControl qTitle; Grid qHost; TextBox qText; TextBlock qGhost, qMarks; FrameworkElement qAdd;
    string qView = "", qSaid = "", qIgnore = "[]", qAt = "{}"; bool qOn; int qAsk, qLine;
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
        if (app == "edit") { Page("goTo(" + to + ")"); return; }   /* a line, a context or a recap, changed on its sheet */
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
        QCardOff();
        /* one task, whole: a press on it in HOME (Tom, 2026-12-31) */
        string task = view.StartsWith("task:", StringComparison.Ordinal) ? view.Substring(5) : ""; if (task != "") view = "";
        if (view != "" || qView == "") { if (view != qView) { qScroll.ScrollToTop(); qSaid = ""; qCur = ""; if (view == "find" && qView != "") qFrom = qView; } qView = view; }
        QuestAgain();
        int cut = task.IndexOf('|'); if (cut > 0) QCard(task.Substring(0, cut), task.Substring(cut + 1));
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
        qText.LostKeyboardFocus += (o, e) => SugOff();
        qText.TextChanged += (o, e) => { qGhost.Visibility = qText.Text == "" ? Visibility.Visible : Visibility.Collapsed; if (qText.Text == "" && qSet.Count == 0) qIgnore = "[]"; QuestLine(); };
        qText.AddHandler(ScrollViewer.ScrollChangedEvent, new ScrollChangedEventHandler((o, e) => qMarks.RenderTransform = new TranslateTransform(-qText.HorizontalOffset, 0)));
        qText.PreviewKeyDown += (o, e) =>
        {
            if (SugKey(e)) return;
            if (e.Key == Key.Enter) { e.Handled = true; QuestAdd(); }
            if (e.Key == Key.Escape) { e.Handled = true; QuestClear(); Focus(); }
        };
        add.Children.Add(box);
        var under = new DockPanel { Margin = new Thickness(0, 12, 0, 0) };
        var go = Press(Paint.Label("ADD", 12, .08, Look.Brush("--accent"), true), "Add it", QuestAdd); go.Height = 44; go.Padding = new Thickness(16, 0, 16, 0); go.Background = Look.Brush("--surface-2"); go.BorderBrush = Look.Brush("--accent"); go.BorderThickness = new Thickness(1); go.VerticalAlignment = VerticalAlignment.Top;
        DockPanel.SetDock(go, Dock.Right); under.Children.Add(go);
        qChips = new StackPanel { Orientation = Orientation.Horizontal }; under.Children.Add(qChips);
        add.Children.Add(under); qTop.Children.Add(add); body.Children.Add(qTop);
        /* Search stands where the add line does */
        qFindBox = QField("Search", 18, 55, out qFind); SetColumn(qFindBox, 1); qFindBox.Visibility = Visibility.Collapsed; qFindBox.VerticalAlignment = VerticalAlignment.Top; qTop.Children.Add(qFindBox);
        qFind.TextChanged += (o, e) => { string s = qFind.Text; brain.Do(() => brain.Call("_qlook", s)); QuestAgain(); };
        qFind.PreviewKeyDown += (o, e) =>
        {
            if (e.Key == Key.Escape) { e.Handled = true; if (qFind.Text != "") qFind.Text = ""; else Quest(qFrom); }
            if (e.Key == Key.Enter || e.Key == Key.Down) { e.Handled = true; Focus(); qCur = ""; QStep(1); }
        };
        qHost = new Grid { HorizontalAlignment = HorizontalAlignment.Left }; body.Children.Add(qHost);
        SizeChanged += (o, e) => { if (qOn) QuestWide(); };
        SetColumnSpan(qAir, 2); SetZIndex(qAir, 9); quest.Children.Add(qAir);
        SetRow(quest, 1); Children.Insert(Children.IndexOf(scroll), quest);
    }

    /* ── the add line ── */
    void QuestLine()
    {
        string t = qText.Text, ig = qIgnore, st = Bag.Write(qSet), at = qAt; int n = ++qLine, caret = qText.CaretIndex;
        brain.Do(() => { if (n != qLine) return; string s = brain.Call("_qline", t, ig, st, at, caret); Dispatcher.BeginInvoke(new Action(() => { if (n == qLine) QuestChips(Bag.Read(s), t); })); });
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
        qChips.Children.Clear(); SugShow(b.O("sug"));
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
        r.Tag = id; r.ToolTip = null; r.Height = 44; r.Padding = new Thickness(12, 0, 12, 0); r.HorizontalContentAlignment = HorizontalAlignment.Stretch;
        if (on) r.Background = Paint.Solid("navon", Paint.Mix(Look.Colour("--surface-1"), Look.Colour("--accent"), .14));
        qSide.Children.Add(r);
    }
    void QuestShow(string s)
    {
        if (dragEnds != null) { qHeld = true; return; }      /* never under a task he is holding */
        if (s == qSaid) return;
        qSaid = s;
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
        qFindBox.Visibility = b.B("find") ? Visibility.Visible : Visibility.Collapsed;
        if (b.B("find") && qShown != "find") { qFind.Focus(); qFind.SelectAll(); }
        qShown = qView;
        string where = b.Json("at"); if (where != qAt || qChips.Children.Count == 0) { qAt = where; QuestLine(); }

        /* the lists */
        double off = qScroll.VerticalOffset;
        var was = qRows; qRows = new Dictionary<string, FrameworkElement>(); var l = new List<UIElement>(); int sections = 0; var spots = new List<QSpot>();
        Action<FrameworkElement, bool, double> put = (e, held, under) => { e.SetValue(Columns.HeldProperty, held); e.SetValue(Columns.UnderProperty, under); l.Add(e); };
        int first = 0;
        if (b.S("note") != "") { put(Quiet(b.S("note")), first++ > 0, 16); }
        qLed = false; foreach (Bag g in b.L("groups")) qLed |= g.B("lead");
        foreach (Bag m in b.L("more")) put(QKept(m, was, 0), first++ > 0, 0);
        if (first > 0) { sections++; l[l.Count - 1].SetValue(Columns.UnderProperty, 16.0); }
        int beside = first; foreach (Bag g in b.L("groups")) if (!g.B("lead")) beside += 1 + g.L("rows").Count;
        /* what there is to do keeps its column, as wide with Overdue open as shut; a long list beside it takes more only where there is room for that */
        int fit = Math.Min(3, (int)((ActualWidth - 256 - 48 - 10 + 32) / 672));
        qMany = qLed ? Math.Min(Math.Max(1, fit), 1 + Math.Max(1, (beside + 13) / 14)) : Math.Max(1, sections + b.L("groups").Count + (b.N("off") > 0 ? 1 : 0));
        qBig = QBig();
        foreach (Bag g in b.L("groups"))
        {
            var rows = g.L("rows"); int from = l.Count;
            Action<Bag> spot = x => spots.Add(new QSpot { E = (FrameworkElement)l[l.Count - 1], G = g.S("id"), X = x, Lands = g.B("lands") });
            put(QHead(g), false, rows.Count > 0 || g.B("shut") ? 0 : 24);
            if (g.B("shut")) l[l.Count - 1].SetValue(Columns.UnderProperty, 8.0);
            spot(null);
            for (int i = 0; i < rows.Count; i++) { put(QKept(rows[i], was, rows[i].Has("is") ? 1 : 2), i == 0 || rows.Count <= 8, i == rows.Count - 1 ? 24 : 0); spot(rows[i]); }
            if (g.S("none") != "") { var e = Quiet(g.S("none")); e.Margin = new Thickness(0, 12, 0, 12); put(e, true, 24); spot(null); }
            if (g.B("lead")) for (int i = from; i < l.Count; i++) l[i].SetValue(Columns.LeadProperty, true);
        }
        if (b.N("off") > 0) { put(Slip("shelf", "On the Someday shelf", b.S("off"), "", "[\"quest\",\"someday\"]"), false, 0); }
        if (b.S("none") != "") { var e = Quiet(b.S("none")); e.Margin = new Thickness(0, 32, 0, 0); put(e, false, 0); }
        if (qHost.Children.Count == 0) qHost.Children.Add(new Columns());
        var cols = (Columns)qHost.Children[0]; cols.Sections = qMany; cols.Hold(l); QuestWide();
        qSpots = spots; QMark();
        qScroll.UpdateLayout(); qScroll.ScrollToVerticalOffset(off);
        var had = Keyboard.FocusedElement as Visual;
        if (mine && !IsKeyboardFocusWithin || had == null || PresentationSource.FromVisual(had) == null) Focus();      /* what was pressed is gone, and Ctrl+Z still has to land */
    }
    /* a row that says what it said is the one already drawn, so a tick redraws one row and not forty */
    Dictionary<string, FrameworkElement> qRows = new Dictionary<string, FrameworkElement>(); string qSideSaid = "";
    FrameworkElement QKept(Bag x, Dictionary<string, FrameworkElement> was, int kind)
    {
        string k = kind + (kind > 0 && qBig ? "w" : "") + x.All(); FrameworkElement r;
        if (was.TryGetValue(k, out r)) was.Remove(k);
        else r = kind == 0 ? Slip(x.S("ic"), x.S("t"), x.S("n"), x.S("mk"), "[\"quest\",\"" + x.S("to") + "\"]") : kind == 1 ? QBlock(x) : QRow(x);
        qRows[k] = r;
        return r;
    }
    void QuestWide()
    {
        if (qHost.Children.Count == 0) return;
        qHost.Width = QAcross();
        if (QBig() != qBig && qSaid != "") { string s = qSaid; qSaid = ""; QuestShow(s); }
    }
    /* wide enough for what a task belongs to on its own line, at the right */
    int qMany = 1; bool qLed, qBig;
    double QAcross() { return Columns.Across(qMany, Math.Max(300, ActualWidth - 256 - 48 - 10), qLed); }
    bool QBig() { return Columns.Each(qMany, QAcross()) >= 600; }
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
        if (g.B("fold"))
        {
            string id = g.S("id"); bool shut = g.B("shut");
            var c = Press(Look.Icon(shut ? "expand" : "collapse", 16, Look.Brush("--text-muted")), (shut ? "Show " : "Hide ") + g.S("title"), () => QAct("fold", id)); c.Width = c.Height = 44; c.ToolTip = null; DockPanel.SetDock(c, Dock.Right); p.Children.Add(c);
            p.Background = Brushes.Transparent; p.Cursor = Cursors.Hand; p.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; QAct("fold", id); };
        }
        if (g.B("over") && !g.B("shut"))
        {
            var due = new List<object>(); foreach (Bag r in g.L("rows")) if (!r.B("moved")) due.Add(new[] { r.S("d"), r.S("k") });
            Button move = Press(Paint.Say("Reschedule", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Move all of these", null); move.Height = 44; move.Padding = new Thickness(8, 0, 8, 0); move.ToolTip = null;
            move.Click += (o, e) => DateMenu(move, null, v => QAct("over", v["due"], due)); DockPanel.SetDock(move, Dock.Right);
            var late = new List<Bag>(); foreach (Bag r in g.L("rows")) if (!r.B("moved")) late.Add(r);
            var one = Press(Paint.Say("One by one", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Give each its own day", () => OneByOne(late)); one.Height = 44; one.Padding = new Thickness(8, 0, 8, 0); one.Margin = new Thickness(12, 0, 0, 0); one.ToolTip = null; DockPanel.SetDock(one, Dock.Right);
            p.Children.Add(move); p.Children.Add(one);
        }
        if (g.B("swap"))
        {
            var s = Press(Paint.Say("Swap", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Swap for another main quest step", () => QAct("swap")); s.Height = 44; s.Padding = new Thickness(8, 0, 8, 0); s.ToolTip = null; DockPanel.SetDock(s, Dock.Right); p.Children.Add(s);
        }
        if (g.B("over"))
        {
            var dot = new Ellipse { Width = 8, Height = 8, Fill = Look.Brush("--danger"), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 8, 0) }; p.Children.Add(dot);
        }
        p.Children.Add(Paint.Trim(Paint.Say(g.S("title"), g.B("lead") ? 18 : 16, Look.Brush("--text-1"), Look.Display, FontWeights.Bold)));
        if (g.N("n") > 0) { var n = Paint.Say(g.S("n"), 12, Look.Brush("--text-muted"), Paint.Mono); n.Margin = new Thickness(12, 0, 0, 0); p.Children.Add(n); }
        if ((g.B("shut") || g.B("found")) && g.S("hint") != "") { var n = Paint.Say(g.S("hint"), 12, Look.Brush("--text-muted")); n.Margin = new Thickness(12, 0, 0, 0); p.Children.Add(n); }
        return new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) };
    }
    /* a block's small line: its time, and Now or Next */
    FrameworkElement QMeta(List<Bag> l)
    {
        var p = new Facts();
        foreach (Bag m in l)
        {
            string c = m.S("cls"); bool strong = c.StartsWith("late", StringComparison.Ordinal) || c.StartsWith("soon", StringComparison.Ordinal);
            var s = new StackPanel { Orientation = Orientation.Horizontal };
            if (c.Contains("mk-dot")) s.Children.Add(new Ellipse { Width = 8, Height = 8, Fill = Look.Brush("--success"), Margin = new Thickness(0, 0, 6, 0), VerticalAlignment = VerticalAlignment.Center });
            if (m.S("ic") != "") { var i = Look.Icon(m.S("ic"), 14, Look.Brush(c == "late" ? "--danger" : strong ? "--success" : "--text-muted")); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 4, 0); s.Children.Add(i); }
            s.Children.Add(Paint.Trim(Paint.Say(m.S("t"), 12, Look.Brush(strong ? "--text-1" : "--text-muted"), null, FontWeights.Medium)));
            p.Children.Add(s);
        }
        return p;
    }
    /* what a task belongs to (Quests.rowOf). A repeat is its icon alone; the words are in the task. */
    Facts QFacts(Bag x, UIElement first)
    {
        var p = new Facts(); if (first != null) p.Children.Add(first);
        foreach (Bag f in x.L("facts"))
        {
            Bag m = f; string k = m.S("k");
            if (k == "rep") { var i = Look.Icon("repeat", 14, Look.Brush("--text-muted")); i.VerticalAlignment = VerticalAlignment.Center; p.Children.Add(new Border { Child = i, Background = Brushes.Transparent, ToolTip = m.S("t"), Height = 19 }); continue; }
            var s = new StackPanel { Orientation = Orientation.Horizontal };
            if (m.S("ic") != "") { var i = Look.Icon(m.S("ic"), 14, Look.Brush("--text-muted")); i.VerticalAlignment = VerticalAlignment.Center; i.Margin = new Thickness(0, 0, 4, 0); s.Children.Add(i); }
            if (m.S("mark") != "") { var i = Mark(m.S("mark"), (int)m.N("slot"), 12); i.Margin = new Thickness(0, 0, 4, 0); s.Children.Add(i); }
            var t = Paint.Trim(Paint.Say(m.S("t"), 12, Look.Brush(k == "link" ? "--text-2" : "--text-muted"), null, FontWeights.Medium)); t.MaxWidth = 220; s.Children.Add(t);
            if (k != "link") { p.Children.Add(s); continue; }
            t.TextDecorations = TextDecorations.Underline;
            var b = Press(s, "Open " + m.S("link"), () => Link(m.S("link"))); b.Padding = new Thickness(0, 12, 0, 12); b.Margin = new Thickness(0, -12, 0, -12); p.Children.Add(b);
        }
        return p;
    }
    Border QLine(Grid g) { var b = new Border { Child = g, Background = Brushes.Transparent, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1), Padding = new Thickness(4, 12, 4, 12) }; b.MouseEnter += (o, e) => b.Background = Look.Brush("--surface-1"); b.MouseLeave += (o, e) => b.Background = b.Tag as Brush ?? Brushes.Transparent; return b; }
    /* tick box, words, what it belongs to, and the buttons */
    Grid QGrid()
    {
        var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(28) }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(3, GridUnitType.Star) });
        g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); return g;
    }
    /* on the right where there is room, under the words where there is not */
    void QAside(Grid g, StackPanel body, Panel facts)
    {
        if (facts.Children.Count == 0) return;
        if (!qBig) { facts.Margin = new Thickness(0, 4, 0, 0); body.Children.Add(facts); return; }
        facts.MaxWidth = 300; facts.Margin = new Thickness(16, 5, 0, 0); facts.VerticalAlignment = VerticalAlignment.Top; SetColumn(facts, 2); g.Children.Add(facts);
    }
    /* One line a task since 2026-12-31 (Tom: "a garbled overwhelming mess"):
       the words, what they are under them, and at the right what it belongs
       to, its priority if it has one, its day and More. */
    FrameworkElement QRow(Bag x)
    {
        string d = x.S("d"), id = x.S("k"); bool done = x.B("done"), moved = x.B("moved");
        var g = QGrid();
        g.Children.Add(QBox(done, moved, x.S("text"), () => QAct("tick", d, id)));
        var body = new StackPanel();
        var w = Paint.Say("", 16, Look.Brush(done || moved ? "--text-muted" : "--text-1"), null, FontWeights.Medium); w.Inlines.Clear(); w.Inlines.Add(new Run(x.S("text"))); Paint.Wrap(w, 25.6);
        if (x.S("at") != "") w.Inlines.Add(new Run("  " + x.S("at")) { FontFamily = Paint.Mono, FontSize = 12, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--accent") });
        if (done) foreach (Inline n in w.Inlines) n.TextDecorations = TextDecorations.Strikethrough;
        body.Children.Add(w);
        if (x.S("under") != "") body.Children.Add(Paint.Wrap(Paint.Say(x.S("under"), 12, Look.Brush("--text-muted")), 19.2));
        Button kids = null;
        if (x.N("kids") > 0)
        {
            var kp = new StackPanel { Orientation = Orientation.Horizontal }; var ki = Look.Icon(x.B("open") ? "collapse" : "expand", 12, Look.Brush("--text-1")); ki.VerticalAlignment = VerticalAlignment.Center; ki.Margin = new Thickness(0, 0, 4, 0); kp.Children.Add(ki);
            kp.Children.Add(new TextBlock { Text = x.S("kids") + (x.N("kids") == 1 ? " subtask" : " subtasks"), FontSize = 12, Foreground = Look.Brush("--text-1"), TextDecorations = TextDecorations.Underline });
            kids = Press(kp, "Subtasks", () => QAct("kids", id)); kids.ToolTip = null; kids.Padding = new Thickness(0, 12, 0, 12); kids.Margin = new Thickness(0, -12, 0, -12);
        }
        SetColumn(body, 1); g.Children.Add(body); QAside(g, body, QFacts(x, kids));
        var acts = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(12, -9, 0, -9) };
        Func<object, string, Button> act = (what, says) => { var b = Press(what, says, null); b.MinWidth = b.Height = 44; acts.Children.Add(b); return b; };
        Brush quiet = Look.Brush("--text-muted");
        if (x.N("pri") > 0) { var bp = act(Look.Icon("pin", 18, Look.Brush(PRI[(int)Math.Min(3, x.N("pri"))])), "Priority " + x.S("pri")); bp.Click += (o, e) => { e.Handled = true; PriMenu(bp, n => QAct("set", d, id, new Dictionary<string, object> { { "pri", n } })); }; }
        FrameworkElement day = Look.Icon("calendar", 18, quiet);
        if (x.S("date") != "")
        {
            var dp = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(8, 0, 8, 0) };
            if (x.B("late")) dp.Children.Add(new Ellipse { Width = 8, Height = 8, Fill = Look.Brush("--danger"), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 8, 0) });
            dp.Children.Add(Paint.Say(x.S("date"), 12, Look.Brush(x.B("late") ? "--text-1" : "--text-muted"), null, FontWeights.Medium)); day = dp;
        }
        var bd = act(day, "Due date" + (x.S("date") != "" ? ", " + x.S("date") : "")); bd.Click += (o, e) => { e.Handled = true; DateMenu(bd, x.S("due"), v => QAct("set", d, id, v)); };
        var bo = act(Look.Icon("more", 18, quiet), "More"); bo.Click += (o, e) => { e.Handled = true; QMenu(x, bo); };
        SetColumn(acts, 3); g.Children.Add(acts);
        var r = QLine(g); r.Cursor = Cursors.Hand;
        if (x.N("depth") > 0) { r.Margin = new Thickness(24 * x.N("depth"), 0, 0, 0); r.BorderThickness = new Thickness(2, 0, 0, 1); r.Padding = new Thickness(12, 12, 4, 12); }
        if (!done && !moved && !x.B("rev")) QLift(r, x);
        r.MouseLeftButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; if (x.B("rev")) Go("[\"quest\",\"goals\"]"); else QCard(d, id); };
        r.MouseRightButtonUp += (o, e) => { e.Handled = true; QMenu(x, null); };
        return r;
    }
    /* a task's box, 13px drawn and 44px to press */
    Button QBox(bool done, bool moved, string name, Action go)
    {
        object face = moved ? (object)Paint.Say(">", 14, Look.Brush("--text-muted"), Paint.Mono, FontWeights.Bold)
            : new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1), BorderBrush = Look.Brush(done ? "--text-muted" : "--accent"), Background = done ? Look.Brush("--text-muted") : null };
        var k = Press(face, (done ? "Mark not done: " : "Complete: ") + name, go);
        k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-14, -9, -14, -9); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top; return k;
    }
    FrameworkElement QBlock(Bag x)
    {
        Bag s = x.O("is"); bool on = s.B("on"); string id = x.S("blk");
        var g = QGrid();
        var k = Press(new Ellipse { Width = 16, Height = 16, StrokeThickness = 2, Stroke = Look.Brush(on ? "--text-muted" : "--border-strong"), Fill = on ? Look.Brush("--text-muted") : Brushes.Transparent }, (on ? "Mark not done: " : "Complete: ") + x.S("name"), () => QAct("blk", id));
        k.ToolTip = null; k.Width = k.Height = 44; k.Margin = new Thickness(-14, -9, -14, -9); k.HorizontalAlignment = HorizontalAlignment.Left; k.VerticalAlignment = VerticalAlignment.Top; k.IsEnabled = id != ""; if (id == "") k.Opacity = .4;
        g.Children.Add(k);
        var body = new StackPanel(); var w = Words(x.S("name"), x.S("link"), 16, Look.Brush(on || s.B("past") ? "--text-muted" : "--text-1")); w.FontWeight = FontWeights.Medium; Paint.Wrap(w, 25.6);
        if (on) foreach (Inline n in w.Inlines) n.TextDecorations = TextDecorations.Strikethrough;
        body.Children.Add(w); SetColumn(body, 1); g.Children.Add(body); QAside(g, body, (Panel)QMeta(s.L("meta")));
        var go = Press(Look.Icon("forward", 18, Look.Brush("--text-muted")), "Open in BLOCK", () => Block("")); go.Width = go.Height = 44; go.Margin = new Thickness(12, -9, 0, -9); go.VerticalAlignment = VerticalAlignment.Top; SetColumn(go, 3); g.Children.Add(go);
        var r = QLine(g); if (s.B("now")) { Brush b = Paint.Tint("--success", .08); r.Background = b; r.MouseLeave += (o, e) => r.Background = b; }
        return r;
    }
    /* ── one task, whole ──
       Tom, 2026-12-31: "I should be able to open the task from the widget and
       get a full context view of the quest", as Todoist does. Its words, its
       parts and its notes; beside them everything it is set to (Quests.full and
       Quests.factsOf). Nothing is written until SAVE, a tick or DELETE. */
    Grid qCard;
    void QCardOff() { if (qCard == null) return; quest.Children.Remove(qCard); qCard = null; Focus(); }
    void QCard(string d, string id, bool adding = false)
    {
        QCardOff();
        var veil = qCard = new Grid { Background = new SolidColorBrush(Color.FromArgb(150, 0, 0, 0)), Focusable = true, FocusVisualStyle = null }; SetColumnSpan(veil, 2);
        quest.Children.Add(veil); veil.Focus();
        var st = new Dictionary<string, object>(); TextBox words = null; Bag F = null; ScrollViewer box = null;
        Action again = null; string part = ""; bool noting = false, toNote = false;
        Func<bool> changed = () => words != null && (words.Text.Trim() != F.S("say").Trim() || st.Count > 0);
        Action save = () => { if (words.Text.Trim() == "") { words.Focus(); return; } bool w = changed(); string s = words.Text; QCardOff(); if (w) QAct("words", d, id, s, st); };
        veil.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; QCardOff(); } };
        veil.MouseLeftButtonDown += (o, e) => { if (e.OriginalSource == veil) QCardOff(); };
        Action<Bag> draw = b =>
        {
            if (!b.Has("k")) { QCardOff(); return; }
            string typed = words == null ? b.S("say") : words.Text; double at = box == null ? 0 : box.VerticalOffset; F = b;
            var left = new StackPanel(); var right = new StackPanel { Width = 320 };
            Action<Bag> other = o => QCard(o.S("d"), o.S("k"));
            if (b.Has("up")) { Bag u = b.O("up"); var ut = Paint.Trim(Paint.Say("In: " + u.S("t"), 14, Look.Brush("--text-2"))); ut.TextDecorations = TextDecorations.Underline; var ub = Press(ut, "Open " + u.S("t"), () => other(u)); ub.ToolTip = null; ub.Height = 44; ub.HorizontalAlignment = HorizontalAlignment.Left; left.Children.Add(ub); }
            Func<bool, string, Action, FrameworkElement, Grid> line = (done, name, tick, what) => { var g = QGrid(); g.Margin = new Thickness(0, 9, 0, 9); g.Children.Add(QBox(done, false, name, tick)); SetColumn(what, 1); g.Children.Add(what); return g; };
            words = new TextBox { Style = (Style)Resources["bareText"], Text = typed, FontSize = 20, FontWeight = FontWeights.Bold, FontFamily = Look.Body, TextWrapping = TextWrapping.Wrap }; AutomationProperties.SetName(words, "Task");
            words.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } };
            left.Children.Add(line(b.B("done"), b.S("say"), () => { QCardOff(); QAct("tick", d, id); }, words));
            Action<string> head = s => { var h = Paint.Say(s, 12, Look.Brush("--text-muted"), null, FontWeights.Bold); h.Margin = new Thickness(0, 16, 0, 4); h.HorizontalAlignment = HorizontalAlignment.Left; left.Children.Add(h); };
            var kids = b.L("kids");
            if (kids.Count > 0)
            {
                int n = 0; foreach (Bag k in kids) if (!k.B("done")) n++;
                head((n > 0 ? n + " of " + kids.Count : "All " + kids.Count) + (n > 0 ? " subtasks left" : " subtasks done"));
                foreach (Bag kid in kids)
                {
                    Bag k = kid; var t = Paint.Wrap(Paint.Say(k.S("t"), 14, Look.Brush(k.B("done") ? "--text-muted" : "--text-1")), 22.4); if (k.B("done")) t.TextDecorations = TextDecorations.Strikethrough;
                    var nm = Press(t, "Open " + k.S("t"), () => other(k)); nm.ToolTip = null; nm.HorizontalContentAlignment = HorizontalAlignment.Left; nm.MinHeight = 44; nm.Margin = new Thickness(0, -9, 0, -9);
                    left.Children.Add(new Border { Child = line(k.B("done"), k.S("t"), () => { QAct("tick", k.S("d"), k.S("k")); again(); }, nm), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
                }
            }
            TextBox sub; var subBox = QField("Add a subtask", 14, 44, out sub); subBox.Margin = new Thickness(0, 12, 0, 0); left.Children.Add(subBox); if (part != "") { sub.Text = part; sub.CaretIndex = part.Length; }
            sub.TextChanged += (o, e) => part = sub.Text;
            sub.PreviewKeyDown += (o, e) => { if (e.Key != Key.Enter) return; e.Handled = true; if (part.Trim() == "") return; string s = part; part = ""; adding = true; QAct("sub", d, id, s); again(); };
            TextBox note = null;
            if (noting)
            {
                head("Notes");
                var nb = QField("Notes", 14, 0, out note); note.AcceptsReturn = true; note.TextWrapping = TextWrapping.Wrap; note.MinHeight = 120; note.VerticalContentAlignment = VerticalAlignment.Top; note.Padding = new Thickness(0, 10, 0, 10); left.Children.Add(nb);
                note.Text = b.O("st").S("desc"); note.TextChanged += (o, e) => { string s = note.Text.Replace("\r\n", "\n"); if (s == b.S("desc")) st.Remove("desc"); else st["desc"] = s; };
            }
            else
            {
                var ed = Press(Paint.Say(b.L("notes").Count > 0 ? "Edit notes" : "Add notes", 14, Look.Brush("--accent"), null, FontWeights.Bold), "Notes", () => { noting = toNote = true; again(); }); ed.ToolTip = null; ed.Height = 44; ed.HorizontalAlignment = HorizontalAlignment.Left; left.Children.Add(ed);
            }
            if (b.L("notes").Count > 0 && !noting)
            {
                foreach (Bag l in b.L("notes"))
                {
                    var t = Paint.Wrap(Paint.Say("", 14, Look.Brush("--text-1")), 22.4); t.Inlines.Clear(); if (l.B("h")) { t.FontWeight = FontWeights.Bold; t.FontSize = 16; }
                    foreach (Bag run in l.L("r"))
                    {
                        Bag v = run; if (v.S("l") == "") { t.Inlines.Add(new Run(v.S("t")) { FontWeight = v.B("b") || l.B("h") ? FontWeights.Bold : FontWeights.Normal }); continue; }
                        var a = new Hyperlink(new Run(v.S("t"))) { Foreground = Look.Brush("--text-1"), ToolTip = v.S("l") }; a.Click += (o, e) => { e.Handled = true; Link(v.S("l")); }; t.Inlines.Add(a);
                    }
                    if (!l.B("p")) { t.Margin = new Thickness(0, l.B("h") ? 12 : 0, 0, 8); left.Children.Add(t); continue; }
                    var pt = new DockPanel { Margin = new Thickness(0, 0, 0, 8) }; var dot = Paint.Say("\u00B7", 14, Look.Brush("--text-1"), null, FontWeights.Bold); dot.Width = 16; dot.VerticalAlignment = VerticalAlignment.Top; dot.Margin = new Thickness(0, 2, 0, 0); pt.Children.Add(dot); pt.Children.Add(t); left.Children.Add(pt);
                }
            }
            foreach (Bag fact in b.L("facts"))
            {
                Bag m = fact; var p = new Grid(); p.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(120) }); p.ColumnDefinitions.Add(new ColumnDefinition());
                p.Children.Add(Paint.Say(m.S("label"), 12, Look.Brush("--text-muted")));
                var v = new DockPanel { VerticalAlignment = VerticalAlignment.Center }; if (m.N("slot") > 0) { var k = Mark("#", (int)m.N("slot"), 14); k.Margin = new Thickness(0, 0, 6, 0); v.Children.Add(k); }
                v.Children.Add(Paint.Wrap(Paint.Say(m.S("t") != "" ? m.S("t") : m.S("none"), 14, Look.Brush(m.S("t") != "" ? "--text-1" : "--text-muted")), 21)); SetColumn(v, 1); p.Children.Add(v);
                FrameworkElement f = p; string what = m.S("id"), web = m.S("web");
                if (what != "" || web != "")
                {
                    var k = Press(p, m.S("label"), null); k.ToolTip = null; k.HorizontalContentAlignment = HorizontalAlignment.Stretch; k.MinHeight = 44; k.Padding = new Thickness(0, 4, 0, 4); f = k;
                    Bag now = b.O("st");
                    Action<string, object> set = (n, x) => { st[n] = x; again(); };
                    k.Click += (o, e) =>
                    {
                        e.Handled = true;
                        if (web != "") Link(web);
                        else if (what == "date") DateMenu(k, now.S("due"), x => { foreach (var y in x) st[y.Key] = y.Value; again(); });
                        else if (what == "pri") PriMenu(k, x => set("pri", x));
                        else if (what == "proj") ProjMenu(k, (key, nm) => { st["projName"] = nm; set("proj", key); });
                        else if (what == "tags") LabelMenu(k, now.W("tags"), l => set("tags", l));
                        else AimMenu(k, key => set("aim", key));
                    };
                }
                else p.MinHeight = 44;
                right.Children.Add(new Border { Child = f, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
            }
            /* side by side where there is room, one under the other where there is not */
            double wide = Math.Min(960, Math.Max(400, quest.ActualWidth - 64)); bool two = wide >= 760;
            FrameworkElement inside;
            if (two) { var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto }); g.Children.Add(left); right.Margin = new Thickness(32, 0, 0, 0); SetColumn(right, 1); g.Children.Add(right); inside = g; }
            else { var s = new StackPanel(); right.Width = double.NaN; right.Margin = new Thickness(0, 16, 0, 0); s.Children.Add(left); s.Children.Add(right); inside = s; }
            box = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false, Content = inside, MaxHeight = Math.Max(200, quest.ActualHeight - 220) };
            var foot = new DockPanel { LastChildFill = false, Margin = new Thickness(0, 16, 0, 0) };
            Func<string, string, Action, Button> key_ = (t, ink, go) => { var k = Boxed(t, t, go); k.ToolTip = null; k.MinWidth = 104; k.Content = Paint.Label(t, 12, .08, Look.Brush(ink), true); if (ink != "--text-2") k.BorderBrush = Look.Brush(ink); foot.Children.Add(k); return k; };
            key_("DELETE", "--danger", () => { QCardOff(); QAct("del", d, id); }); key_("CANCEL", "--text-2", QCardOff).Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(key_("SAVE", "--accent", save), Dock.Right);
            var top = new DockPanel { Margin = new Thickness(0, 0, 0, 4) }; var x_ = Press(Look.Icon("close", 16, Look.Brush("--text-2")), "Close", QCardOff); x_.Width = x_.Height = 44; x_.Margin = new Thickness(0, -10, -10, -10); DockPanel.SetDock(x_, Dock.Right); top.Children.Add(x_);
            var tt = Paint.Label("TASK", 12, .08, Look.Brush("--text-2"), true); tt.HorizontalAlignment = HorizontalAlignment.Left; tt.VerticalAlignment = VerticalAlignment.Center; top.Children.Add(tt);
            var card = new StackPanel { Margin = new Thickness(16) }; card.Children.Add(top); card.Children.Add(box); card.Children.Add(foot);
            veil.Children.Clear();
            veil.Children.Add(new Border { Width = wide, Child = card, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
            veil.UpdateLayout(); box.ScrollToVerticalOffset(at); if (toNote && note != null) { note.Focus(); note.CaretIndex = note.Text.Length; } else if (adding) sub.Focus(); else veil.Focus(); adding = toNote = false;
        };
        again = () => { string j = Bag.Write(st); brain.Do(() => { string s = brain.Call("_qfull", d, id, j); Dispatcher.BeginInvoke(new Action(() => { if (qCard == veil) draw(Bag.Read(s)); })); }); };
        again();
    }

    /* ── a box to type in ── it looks like one at rest */
    Border QField(string says, double px, double high, out TextBox box)
    {
        var t = box = new TextBox { Style = (Style)Resources["bareText"], FontSize = px, VerticalContentAlignment = VerticalAlignment.Center, Background = Brushes.Transparent, FontFamily = Look.Body };
        AutomationProperties.SetName(t, says);
        var ghost = Paint.Say(says, px, Look.Brush("--text-muted")); ghost.IsHitTestVisible = false; if (high == 0) { ghost.VerticalAlignment = VerticalAlignment.Top; ghost.Margin = new Thickness(0, 10, 0, 0); }
        var g = new Grid { Margin = new Thickness(12, 0, 12, 0) }; g.Children.Add(ghost); g.Children.Add(t);
        var b = new Border { CornerRadius = new CornerRadius(6), Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), Child = g, Cursor = Cursors.IBeam }; if (high > 0) b.Height = high;
        b.MouseLeftButtonDown += (o, e) => t.Focus();
        t.IsKeyboardFocusedChanged += (o, e) => b.BorderBrush = Look.Brush(t.IsKeyboardFocused ? "--focus" : "--border-strong");
        t.TextChanged += (o, e) => ghost.Visibility = t.Text == "" ? Visibility.Visible : Visibility.Collapsed;
        return b;
    }

    /* ── picking a task up ──
       Quests.drop says where it may land and what that writes; a line shows
       where it would go, and a list down the side lights up under it. */
    class QSpot { public FrameworkElement E; public string G; public Bag X; public bool Lands; }
    List<QSpot> qSpots = new List<QSpot>(); readonly Canvas qAir = new Canvas { IsHitTestVisible = false }; bool qHeld; Button qLit; Brush qLitWas;
    readonly Border qGap = new Border { Height = 3, CornerRadius = new CornerRadius(1.5) };
    void QLift(Border t, Bag x)
    {
        Point from = new Point(), in_ = new Point(), now = new Point(); bool down = false, going = false; Action drop = null; Border ghost = null; MouseEventHandler track = null;
        var edge = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(30) };
        edge.Tick += (o, e) =>
        {
            double y = now.Y, by = now.X < 256 ? 0 : y < 48 ? -16 : y > quest.ActualHeight - 48 ? 16 : 0; if (by == 0) return;
            double was = qScroll.VerticalOffset; qScroll.ScrollToVerticalOffset(was + by); qScroll.UpdateLayout(); if (qScroll.VerticalOffset != was) drop = QOver(now, x);
        };
        Action<bool> end = keep =>
        {
            if (!down) return; quest.PreviewMouseMove -= track; bool moved = going; down = going = false; edge.Stop();
            if (!moved) return;
            qAir.Children.Clear(); QUnlit(); t.Opacity = 1; dragEnds = null; t.ReleaseMouseCapture(); var d = drop; drop = null;
            bool held = qHeld; qHeld = false; if (keep && d != null) d(); else if (held) QuestAgain();
        };
        t.PreviewMouseLeftButtonDown += (o, e) => { from = e.GetPosition(quest); in_ = e.GetPosition(t); down = true; going = false; quest.PreviewMouseMove -= track; quest.PreviewMouseMove += track; };
        track = (o, e) =>
        {
            if (!down) return; if (e.LeftButton != MouseButtonState.Pressed) { end(false); return; }
            now = e.GetPosition(quest);
            if (!going)
            {
                if (Math.Abs(now.X - from.X) + Math.Abs(now.Y - from.Y) < 6) return;
                going = true; Focus();
                ghost = new Border { Child = Picture(t), Opacity = .9, Background = Look.Brush("--surface-2"), CornerRadius = new CornerRadius(6) }; qAir.Children.Add(ghost); t.Opacity = .35; dragEnds = end; t.CaptureMouse(); if (!going) return; edge.Start();
            }
            e.Handled = true; Canvas.SetLeft(ghost, now.X - in_.X); Canvas.SetTop(ghost, now.Y - in_.Y); drop = QOver(now, x);
        };
        t.PreviewMouseLeftButtonUp += (o, e) => { bool mine = going; end(true); if (mine) e.Handled = true; };
        t.LostMouseCapture += (o, e) => { if (going && e.OriginalSource == t) end(false); };
    }
    void QUnlit() { if (qGap.Parent != null) qAir.Children.Remove(qGap); if (qLit != null) { qLit.Background = qLitWas; qLit = null; } }
    /* what letting go there would do; null where it cannot land */
    Action QOver(Point p, Bag x)
    {
        QUnlit(); string d = x.S("d"), id = x.S("k"); double w = qSideBox.ActualWidth;
        if (p.X < w)
        {
            foreach (object o in qSide.Children)
            {
                var n = o as Button; string to = n == null ? "" : n.Tag as string ?? ""; if (to != "today" && to != "inbox" && !to.StartsWith("p:", StringComparison.Ordinal) && !to.StartsWith("t:", StringComparison.Ordinal)) continue;
                double y = quest.TranslatePoint(p, n).Y; if (y < 0 || y > n.ActualHeight) continue;
                qLit = n; qLitWas = n.Background; n.Background = Paint.Tint("--accent", .3); return () => QAct("dropon", d, id, to);
            }
            return null;
        }
        for (int i = 0; i < qSpots.Count; i++)
        {
            QSpot s = qSpots[i]; if (!s.Lands || !s.E.IsVisible) continue;
            Point q = quest.TranslatePoint(p, s.E); if (q.X < 0 || q.X > s.E.ActualWidth || q.Y < 0 || q.Y > s.E.ActualHeight) continue;
            bool self = s.X != null && s.X.S("k") == id; if (self) return null;
            bool low = s.X == null || q.Y > s.E.ActualHeight / 2; int at = low ? i + 1 : i;
            while (at < qSpots.Count && qSpots[at].G == s.G && !Takes(qSpots[at].X, id)) at++;
            string before = at < qSpots.Count && qSpots[at].G == s.G ? qSpots[at].X.S("k") : "", g = s.G;
            Point c = s.E.TranslatePoint(new Point(0, low ? s.E.ActualHeight : 0), quest);
            qGap.Background = Look.Brush("--accent"); qGap.Width = s.E.ActualWidth; Canvas.SetLeft(qGap, c.X); Canvas.SetTop(qGap, c.Y - 2); qAir.Children.Add(qGap);
            return () => QAct("drop", d, id, qView, g, before);
        }
        return null;
    }
    static bool Takes(Bag x, string id) { return x != null && !x.Has("is") && x.S("k") != id && x.N("depth") == 0 && !x.B("done") && !x.B("moved"); }

    /* ── the keys ── Todoist's (Quests.KEYS). They act on the row J and K have
       picked, so with none picked 1 to 4 are still the dock's. */
    string qCur = ""; DateTime qG;
    static string KeyOf(Bag x) { return x == null || x.Has("is") ? "" : x.S("d") + "|" + x.S("k"); }
    void QMark()
    {
        foreach (QSpot s in qSpots) { var b = s.E as Border; if (b == null || KeyOf(s.X) == "") continue; Brush on = KeyOf(s.X) == qCur ? Paint.Tint("--accent", .14) : null; if (b.Tag == null && on == null) continue; b.Tag = on; b.Background = on ?? Brushes.Transparent; }
    }
    void QStep(int by)
    {
        var l = qSpots.FindAll(s => KeyOf(s.X) != ""); if (l.Count == 0) return;
        int i = l.FindIndex(s => KeyOf(s.X) == qCur); QSpot n = l[i < 0 ? 0 : Math.Max(0, Math.Min(l.Count - 1, i + by))];
        qCur = KeyOf(n.X); QMark(); n.E.BringIntoView();
    }
    bool QuestKey(KeyEventArgs e)
    {
        Key k = e.Key;
        if (k == Key.OemQuestion || k == Key.Divide) { if (Keyboard.Modifiers == ModifierKeys.Shift) QKeys(); else if (Keyboard.Modifiers == ModifierKeys.None) Quest("find"); else return false; return true; }
        if (Keyboard.Modifiers != ModifierKeys.None) return false;
        if ((DateTime.Now - qG).TotalSeconds < 1.5) { qG = DateTime.MinValue; string to = k == Key.T ? "today" : k == Key.U ? "upcoming" : k == Key.I ? "inbox" : ""; if (to != "") { Quest(to); return true; } }
        if (k == Key.G) { qG = DateTime.Now; return true; }
        if (k == Key.F) { Quest("find"); return true; }
        if (k == Key.Q) { if (qAdd.Visibility != Visibility.Visible) Quest("today"); qAdd.Visibility = Visibility.Visible; qText.Focus(); return true; }
        if (k == Key.J || k == Key.Down) { QStep(1); return true; } if (k == Key.K || k == Key.Up) { QStep(-1); return true; }
        var row = qSpots.Find(s => qCur != "" && KeyOf(s.X) == qCur); if (row == null) return false;
        if (k == Key.Escape) { qCur = ""; QMark(); return true; }
        if (Keyboard.FocusedElement is Button && (k == Key.Enter || k == Key.Space)) return false;
        Bag x = row.X; string d = x.S("d"), id = x.S("k");
        Action next = () => { var l = qSpots.FindAll(s => KeyOf(s.X) != ""); int i = l.IndexOf(row); qCur = i + 1 < l.Count ? KeyOf(l[i + 1].X) : i > 0 ? KeyOf(l[i - 1].X) : ""; };
        int n = k >= Key.D1 && k <= Key.D4 ? k - Key.D0 : k >= Key.NumPad1 && k <= Key.NumPad4 ? k - Key.NumPad0 : 0;
        if (n > 0) QAct("set", d, id, new Dictionary<string, object> { { "pri", n % 4 } });
        else if (k == Key.Enter) QCard(d, id);
        else if (k == Key.E) { next(); QAct("tick", d, id); }
        else if (k == Key.Delete) { next(); QAct("del", d, id); }
        else if (k == Key.T) DateMenu(row.E, x.S("due"), v => QAct("set", d, id, v));
        else if (k == Key.V) ProjMenu(row.E, (key, nm) => QAct("set", d, id, new Dictionary<string, object> { { "proj", key } }));
        else if (k == Key.L) LabelMenu(row.E, x.W("tags"), v => QAct("set", d, id, new Dictionary<string, object> { { "tags", v } }));
        else if (k == Key.S) QCard(d, id, true);
        else return false;
        return true;
    }
    void QKeys()
    {
        var card = new StackPanel { Width = 360, Margin = new Thickness(24) };
        var veil = new Grid { Background = new SolidColorBrush(Color.FromArgb(150, 0, 0, 0)), Focusable = true, FocusVisualStyle = null }; SetColumnSpan(veil, 2);
        Action end = () => { quest.Children.Remove(veil); Focus(); };
        veil.PreviewKeyDown += (o, e) => { e.Handled = true; end(); }; veil.MouseLeftButtonDown += (o, e) => end();
        veil.Children.Add(new Border { Child = card, Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
        quest.Children.Add(veil); veil.Focus();
        brain.Do(() => { string s = brain.Call("_qkeys"); Dispatcher.BeginInvoke(new Action(() =>
        {
            foreach (Bag k in Bag.Read(s).L("keys")) { var p = new DockPanel { Margin = new Thickness(0, 5, 0, 5) }; var a = Paint.Say(k.S("k"), 14, Look.Brush("--accent"), Paint.Mono, FontWeights.Bold); a.Width = 168; DockPanel.SetDock(a, Dock.Left); p.Children.Add(a); p.Children.Add(Paint.Say(k.S("t"), 14, Look.Brush("--text-1"))); card.Children.Add(p); }
        })); });
    }

    /* ── #, @ and ^ while a task is typed (Quests.suggest) ── */
    Popup qSug; StackPanel qSugList; Bag qSugNow; int qSugAt;
    void SugOff() { if (qSug != null) qSug.IsOpen = false; }
    void SugShow(Bag b)
    {
        if (!qText.IsKeyboardFocused || !b.Has("from")) { SugOff(); return; }
        if (qSug == null)
        {
            qSugList = new StackPanel { Width = 280, Margin = new Thickness(4) };
            qSug = new Popup { PlacementTarget = qText, Placement = PlacementMode.Relative, StaysOpen = true, AllowsTransparency = true, Child = new Border { Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), Child = qSugList, Resources = Resources, UseLayoutRounding = true } };
            TextElement.SetFontFamily(qSug.Child, Look.Body); TextOptions.SetTextFormattingMode(qSug.Child, TextFormattingMode.Display);
        }
        qSugNow = b; qSugAt = 0; SugDraw();
        Rect r = qText.GetRectFromCharacterIndex(Math.Min(qText.Text.Length, Math.Max(0, (int)b.N("from") - 1)));
        qSug.HorizontalOffset = r.IsEmpty ? 0 : Math.Max(0, r.X); qSug.VerticalOffset = qText.ActualHeight + 4; qSug.IsOpen = true;
    }
    void SugDraw()
    {
        qSugList.Children.Clear(); var l = qSugNow.L("items");
        for (int i = 0; i < l.Count; i++)
        {
            Bag v = l[i]; int at = i; var p = new DockPanel();
            var m = Mark(v.S("mark"), (int)v.N("slot")); m.Margin = new Thickness(0, 0, 8, 0); p.Children.Add(m);
            if (v.S("note") != "") { var n = Paint.Say(v.S("note"), 12, Look.Brush("--text-muted")); DockPanel.SetDock(n, Dock.Right); p.Children.Add(n); }
            p.Children.Add(Paint.Trim(Paint.Say(v.S("t"), 14, Look.Brush("--text-1"))));
            var k = Press(p, v.S("t"), () => SugPick(at)); k.Focusable = false; k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(12, 0, 12, 0); k.HorizontalContentAlignment = HorizontalAlignment.Stretch; if (i == qSugAt) k.Background = Paint.Tint("--accent", .14); qSugList.Children.Add(k);
        }
        if (qSugNow.S("none") != "") { var n = Paint.Say(qSugNow.S("none"), 12, Look.Brush("--text-muted")); n.Margin = new Thickness(12, 8, 12, 8); qSugList.Children.Add(n); }
    }
    void SugPick(int i)
    {
        Bag v = qSugNow.L("items")[i]; string t = qText.Text; int a = (int)qSugNow.N("from"), z = Math.Min(t.Length, (int)qSugNow.N("to")); SugOff(); if (a > t.Length) return;
        string put = v.S("put") + " "; qText.Text = t.Substring(0, a) + put + t.Substring(z).TrimStart(); qText.Focus(); qText.CaretIndex = a + put.Length;
    }
    bool SugKey(KeyEventArgs e)
    {
        if (qSug == null || !qSug.IsOpen) return false; int n = qSugNow.L("items").Count;
        if (e.Key == Key.Escape) { SugOff(); e.Handled = true; return true; }
        if (n == 0) return false;
        if (e.Key == Key.Down || e.Key == Key.Up) { qSugAt = (qSugAt + (e.Key == Key.Down ? 1 : n - 1)) % n; SugDraw(); e.Handled = true; return true; }
        if (e.Key == Key.Enter || e.Key == Key.Tab) { SugPick(qSugAt); e.Handled = true; return true; }
        return false;
    }

    /* its labels: the ones in use to press on and off, or a new one typed.
       What was picked is written once, when it closes. */
    void LabelMenu(UIElement at, List<string> cur, Action<List<string>> pick)
    {
        var have = new List<string>(cur); string was = string.Join(",", cur);
        brain.Do(() => { string s = brain.Call("_qtags"); Dispatcher.BeginInvoke(new Action(() =>
        {
            var used = Bag.Read(s).W("tags"); var all = new StackPanel { Width = 280, Margin = new Thickness(8) }; TextBox t; var tb = QField("New label", 14, 44, out t); all.Children.Add(tb);
            var list = new StackPanel { Margin = new Thickness(0, 8, 0, 0) }; all.Children.Add(new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, MaxHeight = 440, Focusable = false, Content = list });
            var pop = Pop(at, all); Action draw = null;
            Func<string> typed = () => System.Text.RegularExpressions.Regex.Replace(t.Text.Trim().TrimStart('@').ToLowerInvariant(), @"\s+", "-");
            draw = () =>
            {
                list.Children.Clear(); var l = new List<string>(have); foreach (string u in used) if (!l.Contains(u)) l.Add(u);
                foreach (string u in l)
                {
                    string v = u; if (typed() != "" && v.IndexOf(typed(), StringComparison.Ordinal) < 0) continue;
                    var p = new DockPanel(); var tick = new Grid { Width = 24 }; if (have.Contains(v)) tick.Children.Add(Look.Icon("done", 16, Look.Brush("--accent"))); p.Children.Add(tick); p.Children.Add(Paint.Trim(Paint.Say("@" + v, 14, Look.Brush("--text-1"))));
                    var k = Press(p, v, () => { if (!have.Remove(v)) have.Add(v); draw(); t.Focus(); }); k.ToolTip = null; k.Height = 44; k.Padding = new Thickness(8, 0, 8, 0); k.HorizontalContentAlignment = HorizontalAlignment.Stretch; list.Children.Add(k);
                }
            };
            t.TextChanged += (o, e) => draw();
            t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; pop.IsOpen = false; } if (e.Key != Key.Enter) return; e.Handled = true; string v = typed(); if (v == "") { pop.IsOpen = false; return; } if (!have.Contains(v)) have.Add(v); t.Text = ""; draw(); };
            pop.Opened += (o, e) => t.Focus();
            pop.Closed += (o, e) => { if (string.Join(",", have) != was) pick(have); };
            draw(); pop.IsOpen = true;
        })); });
    }
    void SecMenu(UIElement at, string d, string id)
    {
        brain.Do(() => { string s = brain.Call("_qsecs", d, id); Dispatcher.BeginInvoke(new Action(() =>
        {
            Bag b = Bag.Read(s); var l = new List<object>(); var names = new List<string> { "" }; names.AddRange(b.W("all"));
            foreach (string n in names) { string v = n; l.Add(Faced(v == "" ? "No section" : v, v == b.S("on") ? (FrameworkElement)Look.Icon("done", 16, Look.Brush("--accent")) : new Grid { Width = 16 }, () => QAct("sec", d, id, v))); }
            Drop(at, l.ToArray());
        })); });
    }

    /* ── menus ── */
    void QMenu(Bag x, UIElement at)
    {
        string d = x.S("d"), id = x.S("k"); bool done = x.B("done");
        var l = new List<object> { Item("Open", () => QCard(d, id)), Item(done ? "Mark not done" : "Complete", () => QAct("tick", d, id)) };
        l.Add(Item("Due date", () => DateMenu(at, x.S("due"), v => QAct("set", d, id, v))));
        l.Add(Item("Priority", () => PriMenu(at, n => QAct("set", d, id, new Dictionary<string, object> { { "pri", n } }))));
        l.Add(Item("Move to a project", () => ProjMenu(at, (key, nm) => QAct("set", d, id, new Dictionary<string, object> { { "proj", key } }))));
        l.Add(Item("Section", () => SecMenu(at, d, id)));
        l.Add(Item("Labels", () => LabelMenu(at, x.W("tags"), v => QAct("set", d, id, new Dictionary<string, object> { { "tags", v } }))));
        if (!done) l.Add(Item("Add a subtask", () => QCard(d, id, true)));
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
