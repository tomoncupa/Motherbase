/* ══════════════ the Main Menu's board, native ══════════════
   The home screen's 1920 and 3440 boards and its dock, drawn by Windows instead of a
   web page (Tom, 2026-12-28: "running like an actual EXE program"). Compiled
   into Main Menu.exe, which shows a web page only for an app, or for what
   this file has no drawing of yet (MenuApp.cs).

   What a card says and what a press writes is shared/cards.js, which
   index.html asks too. This file only draws. Rows and writes go through
   Store.exe (NATIVE.md).

     Brain   the rules and the rows, on a thread of their own, so the window
             never waits for them
     Board   the header, the dock and the cards
     Paint   the pieces a card is made of

   Nothing ticks but the clock, once a minute, and only while it is on
   screen. Windows says when a row changed.                                */

using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;
using Path = System.IO.Path;

/* Main Menu.exe measures in plain pixels, and this must not change that */
[assembly: DisableDpiAwareness]

/* ══ what the rules answer, read by name ══ */
class Bag
{
    readonly Dictionary<string, object> d;
    public Bag(object o) { d = o as Dictionary<string, object> ?? new Dictionary<string, object>(); }
    static readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 200 };
    public static Bag Read(string s) { lock (json) return new Bag(json.DeserializeObject(s)); }
    public static string Write(object o) { lock (json) return json.Serialize(o); }
    public object Raw(string k) { object v; return d.TryGetValue(k, out v) ? v : null; }
    public bool Has(string k) { return Raw(k) != null; }
    public string S(string k) { object v = Raw(k); return v == null ? "" : Convert.ToString(v, CultureInfo.InvariantCulture); }
    public double N(string k) { object v = Raw(k); try { return v == null || v is string && (string)v == "" ? 0 : Convert.ToDouble(v, CultureInfo.InvariantCulture); } catch (FormatException) { return 0; } }
    public bool B(string k) { object v = Raw(k); return v is bool ? (bool)v : v != null && !(v is string && (string)v == "") && N(k) != 0; }
    public Bag O(string k) { return new Bag(Raw(k)); }
    public string Json(string k) { return Write(Raw(k)); }
    public string All() { return Write(d); }
    public List<Bag> L(string k) { var o = new List<Bag>(); var a = Raw(k) as IEnumerable; if (a != null && !(a is string)) foreach (object x in a) o.Add(new Bag(x)); return o; }
    public List<string> W(string k) { var o = new List<string>(); var a = Raw(k) as IEnumerable; if (a != null && !(a is string)) foreach (object x in a) o.Add(Convert.ToString(x, CultureInfo.InvariantCulture)); return o; }
}

/* ══ the rules, on a thread of their own ══ */
partial class Brain
{
    static readonly string[] FILES = { "day.js", "records.js", "journal.js", "fit.js", "flow.js", "today.js", "dose.js", "chapter.js", "e1rm.js", "goals.js", "tasks.js", "quests.js", "measure.js", "muscles.js", "muscle-key.js", "element.js", "grade.js", "cal.js", "cards.js", "body.js", "chart.js", "log.js" };

    /* The home screen's list of apps and the order he put them in are read
       out of index.html itself, so an app added there is in this dock too.
       The rest turns what cards.js answers into plain words to draw. */
    const string GLUE = @"
/* app, where its name goes, its app's colour slot. The name and the drawing are Cards.FACE */
var CARD={today:['',['block'],''],next:['quest',['quest','today'],5],logcal:['cal',['cal'],6],
  logweek:['log',['log'],4],workdone:['',null,''],eat:['status',['status','food'],2],
  toweigh:['mix',['over','mix'],2],thisweek:['quest',['quest','goals'],5],flow:['block',['block','flow'],1],
  lockedin:['',null,''],bodyheat:['train',['train'],3],weight:['status',['status','trends'],2]};
var _tr=null,_undo=null,_undos=[];
/* which board: '' until the window has said, then std (1920) or uw (3440) */
var _b='std',_px=[67,42],_charts={};
function _on(b,u,r){var was=_b;_b=b;_px=[u,r];return was!=b?1:0}
function _own(b){var s=Rec.setting('lifeos','board.'+b);return s&&typeof s=='object'&&Array.isArray(s.cards)?Cards.retire(s.cards):null}
function _cards(){var l=_own(_b);if(l||_b!='uw')return l;var s=_own('std');return s&&Cards.startUw(s,_own('wide'),function(){return true})}
/* the cards that have no Keep it short, so are drawn at full size */
var FULL={flow:1,lockedin:1,bodyheat:1,weight:1};
function _why(){var l=_cards();if(!l)return 'no board of his own yet';if(!Day.line)return 'the day line is off';
  var n=l.filter(function(c){return !(c&&CARD[c.t]&&(c.q||FULL[c.t])&&c.x&&!(c.t=='next'&&c.n===1)&&!(c.t=='weight'&&c.v=='avg'))})[0];return n===undefined?'':'no native drawing of '+(n?n.t+(CARD[n.t]?' as it is set':''):'a card')}
function _from(){var t=Day.today(),f=Day.shift(t,-45);(_cards()||[]).forEach(function(c){var g=function(d){if(d<f)f=d};if(c&&c.t=='workdone')Cards.workCols(c).forEach(function(p){g(p.from)});
  /* the stretch before is what a change is against */
  if(c&&c.t=='lockedin')g(Day.shift(t,-2*(c.days||7)-1));if(c&&c.t=='bodyheat')g(Day.shift(t,-(c.days||7)))});return f}
/* how far back his log says how fast a muscle comes back (body.js, bodyLearn) */
function _sets(){return (_cards()||[]).some(function(c){return c&&c.t=='bodyheat'})?Day.shift(Day.today(),-185):''}
/* Room inside a card, as Board.cs, Card1 has it. The chart is drawn for that
   size by shared/chart.js itself, on a page that only remembers the marks. */
function _room(c){var z=c.zoom||1,s=c.q?16:12,t=c.q?40:38;return [Math.round((c.w*_px[0]+(c.w-1)*12-2)/z-2*s),Math.round((c.h*_px[1]-12-2-t)/z-s)]}
function _paper(f){var node=function(n){return {n:n,a:{},k:[],setAttribute:function(k,v){this.a[k]=v},appendChild:function(x){this.k.push(x);return x},addEventListener:function(){},classList:{add:function(){}},style:{},
    getContext:function(){return {measureText:function(s){return {width:s.length*6.6}}}}}};
  document={head:{insertBefore:function(){}},getElementById:function(){return null},documentElement:{style:{getPropertyValue:function(){return ''}}},createElement:node,createElementNS:function(_,n){return node(n)}};try{return f()}finally{document=undefined}}
function _weight(c){var n=Cards.zoomDays(c,c.days||90),M=Cards.weight(c,n),o={sub:M.sub,none:M.none,note:M.note};if(M.none)return o;
  var r=_room(c),h=r[1]-(M.note?26:0);if(r[0]<60||h<40)return o;
  return Object.assign(o,_plot(c.y+'.'+c.x,r[0],h,function(k){return Cards.weightDraw(k,M)},function(p,n,C){var d=(String(C.step).split('.')[1]||'').length,m=p[0].split('-');
    return [String(Number(p[1].toFixed(Math.min(2,d+1))))+' \u00b7 '+Number(m[2])+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m[1]-1]+(C.x1>300?' '+m[0].slice(2):''),Cards.weightSub(M,p)]}))}
/* a chart w by h: `draw` puts its marks on shared/chart.js and hands back the
   points to stop at, `say(point, n, chart)` what each says, the tag's words first */
function _plot(key,w,h,draw,say,opt){var line,C=_paper(function(){var k=Chart.make(Object.assign({w:w,h:h},opt||{}));line=draw(k);return k});_charts[key]={C:C,line:line,say:say};
  return {w:w,h:h,k:key,top:C.P.t,end:C.H-C.P.b,left:C.P.l,right:C.W-C.P.r,marks:C.el.k.map(function(x){return {n:x.n,c:x.a['class']||'',a:x.a,s:x.textContent||'',tip:x.k[0]&&x.k[0].textContent||''}}),
    pts:line.map(function(p){return [Math.round(C.X(p[0])*10)/10,Math.round(C.Y(p[1])*10)/10]})}}
/* what a point says: in the tag beside it, and in the card's top line */
function _point(k,n){var x=_charts[k],p=x&&x.line[n];return p?JSON.stringify(x.say(p,n,x.C)):''}
/* what a goal counts from every day there is, so it is asked for by name */
function _goals(){return JSON.stringify(Goals.aims().map(function(a){return a.src||null}).filter(Boolean).map(function(s){return [s.kind||'',s.ex||s.field||s.act||'']}))}
function _line(r){var p=r.payload,m=Journal.timeText(p);return {kind:p.kind,text:p.text||'',at:m.s,wrote:m.wrote,done:!!p.done&&!p.movedAway,cancelled:!!p.cancelled,link:Cards.linkIn(p)||''}}
/* grams typed in a dose's box and not ticked yet, by day and dose */
var _typed={};
function _type(id,g){_typed[Day.today()+id]=g}
var DRAW={
  today:function(c){var M=Cards.today(c),f=function(r){return {name:r.name,link:r.link||'',kind:r.kind,at:r.at,late:r.late||0,act:r.act,say:r.say,go:r.go||null,gist:r.gist||''}};return {top:M.top?f(M.top):null,none:M.none,rows:M.rows.map(f),times:M.times,foot:M.foot}},
  next:function(c){var M=Cards.next(c);return {none:M.none,sub:M.sub,rows:M.rows.map(function(x){return {act:x.act,go:x.go,late:x.late,when:x.when,gist:x.gist,line:Object.assign(_line(x.r),{text:x.say,link:''})}})}},
  flow:function(){var f=Flow.openFlow(),h=f&&Flow.here(f);return f?{fid:f,face:Flow.face(f),sub:h.box?'at '+h.box.name:h.free?'off the flow':'not started'}:{none:1,sub:'none set up'}},
  lockedin:function(c){var M=Cards.consistency(c),n=c.days||7;M.sub={7:'1 week',14:'2 weeks',30:'1 month',90:'3 months',182:'6 months',365:'1 year'}[n]||n+' days';return M},
  bodyheat:function(c){var M=Body.bodyCard(c);M.sub='working sets \u00b7 last '+(c.days||7)+' days';if(M.fig)M.body=Body.bodyFig(M.heat,M.rec,c.pose);return M},weight:_weight,
  thisweek:function(){var M=Cards.thisweek(),s=M.step;if(s)M.step={act:s.act,go:s.go,swap:s.swap,done:s.done,line:Object.assign(_line(s.r),{text:s.say,link:''})};return M},eat:function(c){return Cards.eat(c,true)},
  toweigh:function(c){return Cards.doses(c,function(x){return _typed[Day.today()+x.id]})},workdone:function(c){return Cards.workdone(c)},logweek:function(c){return Cards.logweek(c)},
  logcal:function(c,off){if(!_tr&&Cards.calIs(c)('trn'))_tr=Muscles.trained(Rec);var M=Cards.month(off,c,_tr);
    M.weeks.forEach(function(w){w.days.forEach(function(d){d.lines=d.lines.map(Cards.calLine);d.rib.forEach(function(x){x.color=CalBook.colour(x.color)})});w.bars=w.bars.map(function(b){return {name:b.p.name,key:b.p.key,slot:b.p.slot,from:b.p.from,say:b.p.name+', '+Day.short(b.p.from)+' to '+Day.short(b.p.to),a:b.a,n:b.n,l:b.l,cl:b.more[0],cr:b.more[1]}})});return M}};
/* one card, or all of them: each as text, so a card that says what it said is not drawn again */
function _one(i,off){var c=_cards()[i],m=CARD[c.t];return JSON.stringify({i:i,t:c.t,zoom:c.zoom||1,q:c.q||0,nm:Cards.nameOf(c),app:m[0],ic:Cards.FACE[c.t][1],to:m[1],tint:m[2],slot:0,off:off,d:DRAW[c.t](c,off)})}
function _board(off){var y=_why(),l=_cards()||[],r=Rec.setting('lifeos','boardReach2');
  return JSON.stringify({why:y,reach:r&&r[_b]||0,b:_b,spots:y?[]:l.map(function(c){return {t:c.t,x:c.x,y:c.y,w:c.w,h:c.h}}),cards:y?[]:l.map(function(c,i){return _one(i,off)}),
    dock:typeof APPS=='undefined'?[]:dockOrder().map(function(id){return APPS.filter(function(a){return a.id==id})[0]}).filter(Boolean).map(function(a){return {id:a.id,nm:a.nm,ds:a.ds}})})}
/* a right click on one thing: what it can do, and one of them done */
function _menu(j){return JSON.stringify(Cards.menuOf(JSON.parse(j)))}
function _mdo(j,id,a){_undo=null;var r=Cards.menuDo(JSON.parse(j),id,a?JSON.parse(a):undefined);if(!r)return '';_undo=r.undo||null;return JSON.stringify({say:r.say||[]})}
function _act(a){_undo=null;var r=Cards.act(JSON.parse(a));if(!r)return '';_undo=r.undo||null;return JSON.stringify({say:r.say})}
/* every undo is kept, newest last, so Ctrl+Z goes back as far as the pages' does */
function _kept(){if(_undo)_undos.push(_undo);if(_undos.length>50)_undos.shift();_undo=null}
function _back(){var u=_undos.pop();if(u)u()}
function _save(l){Rec.setting('lifeos','board.'+_b,{cards:l,at:Date.now()})}
/* what CAL can show, and one of them turned over, for this card alone */
function _layers(i){var c=_cards()[i],on=Cards.calIs(c);return JSON.stringify({l:Cards.calLayers().map(function(l){return {id:l.id,s:l.name,on:on(l.id)?1:0}})})}
function _layer(i,id){var l=_cards(),c=l[i];if(!c||c.t!='logcal')return;c.show=CalBook.flip(c.show,id,c.off);_save(l)}
function _put(i,x,y,w,h,cols){var l=_cards(),c=l[i];if(!c)return;c.x=x;c.y=y;c.w=w;if(h!=c.h){c.h=h;c.hs=1}Cards.settle(l,cols,i);_save(l)}
function _off(i){var l=_cards(),was=JSON.parse(JSON.stringify(l)),g=l.splice(i,1)[0];_save(l);_undo=function(){_save(was)};return JSON.stringify({say:['',Cards.nameOf(g),' removed']})}
";
    readonly List<Action> jobs = new List<Action>();
    readonly Rows rows = new Rows();
    readonly HashSet<string> heard = new HashSet<string>();
    bool all, waiting, open;
    Rules rules;
    string from = "", month = "", asked = "", far = "";
    string on = "std"; double unitIs = 67, rowIs = 42;
    /* which board, and how big a unit is: asked for from the window's thread, taken up by the next question */
    public void Room(string board, double unit, double row) { on = board; unitIs = unit; rowIs = row; }
    public Action Changed;          /* called on this thread */

    public Brain()
    {
        var t = new Thread(Run) { IsBackground = true, Name = "rules" };
        t.SetApartmentState(ApartmentState.STA);
        t.Start();
    }
    public void Do(Action a) { lock (jobs) { jobs.Add(a); Monitor.Pulse(jobs); } }
    void Run()
    {
        while (true)
        {
            Action a;
            lock (jobs) { while (jobs.Count == 0) Monitor.Wait(jobs); a = jobs[0]; jobs.RemoveAt(0); }
            try { a(); } catch (Exception x) { Native.Log(x.ToString()); }
        }
    }
    /* false when Store.exe has made no copy yet */
    public bool Start()
    {
        if (open) return true;
        if (!rows.Open()) return false;
        rules = new Rules("lifeos", FILES);
        rules.Run(GLUE);
        rules.Run(QUESTS);
        try { rules.Run(Roster()); } catch (Exception x) { Native.Log("the dock's list: " + x.Message); }
        rows.Changed(t =>
        {
            lock (heard) { if (t == null) all = true; else heard.UnionWith(t); if (waiting) return; waiting = true; }
            Do(() =>
            {
                HashSet<string> what;
                lock (heard) { what = all ? null : new HashSet<string>(heard); heard.Clear(); all = false; waiting = false; }
                if (Feed(what) && Changed != null) Changed();
            });
        });
        open = true;
        Feed(null);
        return true;
    }
    static string Roster()
    {
        string s = File.ReadAllText(Path.Combine(Native.Shared, "..", "index.html"), Encoding.UTF8).Replace("\r\n", "\n");
        return Cut(s, "const APPS = [", "\n];").Replace("const APPS", "var APPS") + "\n];\n" + Cut(s, "function dockOrder() {", "\n}") + "\n}";
    }
    static string Cut(string s, string a, string b)
    {
        int i = s.IndexOf(a, StringComparison.Ordinal), j = i < 0 ? -1 : s.IndexOf(b, i, StringComparison.Ordinal);
        if (j < 0) throw new FormatException("not in index.html: " + a);
        return s.Substring(i, j - i);
    }
    static string Ago(int n) { return DateTime.Now.AddDays(-n).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture); }
    bool Ask(HashSet<string> t, List<string[]> q, string type, string where, params string[] v)
    {
        if (t != null && !t.Contains(type)) return false;
        var x = new string[v.Length + 1];
        x[0] = "type = '" + type + "'" + (where == "" ? "" : " and " + where);
        Array.Copy(v, 0, x, 1, v.Length);
        q.Add(x);
        return true;
    }
    /* Only what the cards read: the days WORK DONE counts, whatever is open,
       and for the few things asked by name, every day there is. */
    bool Feed(HashSet<string> t)
    {
        bool some = false;
        var q = new List<string[]>();
        Ask(t, q, "setting", "length(row) < 200000");
        foreach (string x in new[] { "field", "activity", "food", "aim", "project", "exercise", "excat", "ftag", "period", "chapter", "pnum", "flow", "fbox", "farrow", "phase", "lane" }) Ask(t, q, x, "");
        some |= q.Count > 0 && rules.Feed(rows, q);
        if (t == null || t.Contains("setting") || from == "")
        {
            string first = rows.One("select min(date) from rows where type in ('ev', 'meal', 'note', 'set') and deleted = 0 and date > '2000'");
            rules.Run("Cards.first=" + (first == "" ? "null" : Rules.Quote(first)));
            string f = rules.Ask("_from()").ToString(), s = rules.Ask("_sets()").ToString();
            /* further back than before only: what is held already stays */
            if (from == "" || string.CompareOrdinal(f, from) < 0) { from = f; t = null; }
            if (s != "" && (far == "" || string.CompareOrdinal(s, far) < 0)) { far = s; t = null; }
        }
        /* a line ticked just now is no longer open, so what is new is asked for by when it was written */
        string late = DateTime.UtcNow.AddDays(-3).ToString("yyyy-MM-ddTHH:mm:ss", CultureInfo.InvariantCulture);
        q.Clear();
        foreach (string x in new[] { "note", "ev", "meal", "day", "set" }) Ask(t, q, x, "date >= ?", from);
        if (far != "" && string.CompareOrdinal(far, from) < 0) Ask(t, q, "set", "date >= ? and date < ?", far, from);
        if (far != "") { Ask(t, q, "session", "date >= ? and date < ?", far, Ago(45)); Ask(t, q, "ev", "key = 'weight' and date < ?", from); }
        foreach (string x in new[] { "tick", "session", "dose", "kplan", "plan", "shift", "wrun", "recap", "brief" }) Ask(t, q, x, "date >= ?", Ago(45));
        Ask(t, q, "plan", "date = ''");          /* a type of day picked with BLOCK closed (shared/fit.js) */
        Ask(t, q, "note", "date < ? and deleted = 0 and row like '%\"kind\":\"todo\"%' and row not like '%\"done\":1,%' and row not like '%\"done\":1}%'", from);
        Ask(t, q, "note", "date < ? and updated_at >= ?", from, late);
        Ask(t, q, "note", "date < ? and key like 'aimrev-%'", from);          /* a review asked once, deleted ones too, so it is not asked again */
        Ask(t, q, "fwalk", "date >= ?", Ago(62));          /* what he did after the same words before (flow.js, frees) */
        if (t == null) q.Add(new[] { "type = 'take' and deleted = 0 limit 1" });
        some |= rules.Feed(rows, q);
        q.Clear();
        string goals = rules.Ask("_goals()").ToString();
        bool newGoals = goals != asked; asked = goals;
        foreach (object o in (IEnumerable)new JavaScriptSerializer().DeserializeObject(goals))
        {
            var g = (object[])o;
            string kind = Convert.ToString(g[0]), what = Convert.ToString(g[1]);
            HashSet<string> w = newGoals ? null : t;
            if (kind == "lift") Ask(w, q, "set", "row like ?", "%\"ex\":\"" + what + "\"%");
            else if (kind == "money") { Ask(w, q, "move", ""); Ask(w, q, "paid", ""); }
            else if (what != "") { Ask(w, q, "ev", "key = ?", what); Ask(w, q, "tick", "(key = ? or key like ?)", what, what + ".%"); }
        }
        if (q.Count > 0) some |= rules.Feed(rows, q);
        some |= DeepAgain(t, late); some |= StatAgain(t, late); some |= BlockAgain(t); some |= CoachAgain(t);
        if (some) { rules.Run("_tr=null"); LogStale(); }
        return some;
    }
    /* the board as text; the month asked for is fed first when it is an old one */
    public string Board(int off)
    {
        if (rules.Call("_on", on, unitIs, rowIs).ToString() == "1") Feed(new HashSet<string> { "setting" });        /* another board's cards may read further back */
        Older(off); 
        return rules.Call("_board", off).ToString();
    }
    public string Point(string k, int n) { return rules.Call("_point", k, n).ToString(); }
    public string Say(string fn, params object[] a) { return rules.Call(fn, a).ToString(); }
    public string One(int i, int off) { Older(off); return rules.Call("_one", i, off).ToString(); }
    void Older(int off)
    {
        var d = DateTime.Now.AddMonths(off);
        string a = new DateTime(d.Year, d.Month, 1).AddDays(-7).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        if (string.CompareOrdinal(a, from) < 0 && a != month)
        {
            month = a;
            var q = new List<string[]>();
            foreach (string x in new[] { "note", "day", "set" }) Ask(null, q, x, "date >= ? and date < ?", a, from);
            if (rules.Feed(rows, q)) rules.Run("_tr=null");
        }
    }
    public string Run(string fn, params object[] a) { string r = rules.Do(fn, a); if (fn != "_back") rules.Run("_kept()"); return r; }
}

/* ══ the pieces a card is made of ══ */
static class Paint
{
    public static readonly FontFamily Mono = new FontFamily("Consolas");
    static readonly Dictionary<string, Brush> made = new Dictionary<string, Brush>();
    static Paint() { Look.Cleared += made.Clear; }
    static Brush Keep(string k, Func<Brush> make) { Brush b; if (!made.TryGetValue(k, out b)) { b = make(); if (b.CanFreeze) b.Freeze(); made[k] = b; } return b; }
    public static Color Mix(Color a, Color b, double t) { return Color.FromRgb((byte)Math.Round(a.R + (b.R - a.R) * t), (byte)Math.Round(a.G + (b.G - a.G) * t), (byte)Math.Round(a.B + (b.B - a.B) * t)); }
    public static Brush Solid(string k, Color c) { return Keep(k, () => new SolidColorBrush(c)); }
    static double Lum(Color c)
    {
        Func<byte, double> f = v => { double x = v / 255.0; return x <= .04045 ? x / 12.92 : Math.Pow((x + .055) / 1.055, 2.4); };
        return .2126 * f(c.R) + .7152 * f(c.G) + .0722 * f(c.B);
    }
    static double Con(Color a, Color b) { double x = Lum(a), y = Lum(b); return (Math.Max(x, y) + .05) / (Math.Min(x, y) + .05); }
    /* the calendar's solid colours and what is written on them (index.html, lcInks) */
    public static void Ink(string token, out Brush fill, out Brush ink)
    {
        Color bg = Look.Colour("--bg"), tx = Look.Colour("--text-1"), f = Mix(Look.Colour(token), bg, .12);
        Color i = Con(f, bg) >= Con(f, tx) ? bg : tx;
        Color away = Con(i, Colors.White) > Con(i, Colors.Black) ? Colors.White : Colors.Black;
        for (int n = 0; n < 20 && Con(f, i) < 4.6; n++) f = Mix(f, away, .08);
        fill = Solid("fill" + token, f); ink = Solid("ink" + token, i);
    }
    public static Brush Tint(string token, double a) { return Keep("tint" + token + a, () => { Color c = Look.Colour(token); return new SolidColorBrush(Color.FromArgb((byte)(a * 255), c.R, c.G, c.B)); }); }
    public static Brush Card { get { return Keep("card", () => { Color c = Look.Colour("--surface-2"); return new LinearGradientBrush(Color.FromArgb(191, c.R, c.G, c.B), Color.FromArgb(140, c.R, c.G, c.B), 90); }); } }

    /* Main Menu's card number i, in the theme's own run of card colours when it
       has one (shared/skins.js, sceneText), or the plain card */
    public static Brush CardAt(int i)
    {
        string[] c = Look.Fact("@cards").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        if (c.Length == 0) return Card;
        int n = c.Length - 2; double mix = double.Parse(c[1], CultureInfo.InvariantCulture) / 100;
        int at = i % (n > 0 ? n : 6);
        Color k = n > 0 ? (Color)ColorConverter.ConvertFromString(c[at + 2]) : Mix(Look.Colour("--surface-1"), Look.Colour("--data-" + (at + 1)), mix);
        return Keep("card" + at, () => c[0] == "1" ? (Brush)new LinearGradientBrush(Mix(Colors.White, k, .62), k, 80) : new SolidColorBrush(k));
    }
    /* a card inside an app, when the theme colours those too (cards.every) */
    public static bool Every { get { return Look.Fact("@cards").StartsWith("1"); } }
    public static Brush AppCard(int i, Brush plain) { return Every ? CardAt(i) : plain; }
    /* what the theme draws behind everything: soft spots of colour or a run of
       it. Nothing when it has neither. */
    public static List<Brush> Page()
    {
        var o = new List<Brush>();
        string[] p = Look.Fact("@page").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        Func<int, double> n = i => double.Parse(p[i], CultureInfo.InvariantCulture) / 100;
        if (p.Length > 3 && p[0] == "g")
        {
            double z = n(1) * 100 * Math.PI / 180, dx = Math.Sin(z), dy = -Math.Cos(z), k = (Math.Abs(dx) + Math.Abs(dy)) / 2;
            var b = new LinearGradientBrush { StartPoint = new Point(.5 - dx * k, .5 - dy * k), EndPoint = new Point(.5 + dx * k, .5 + dy * k) };
            for (int i = 2; i + 1 < p.Length; i += 2) b.GradientStops.Add(new GradientStop((Color)ColorConverter.ConvertFromString(p[i]), n(i + 1)));
            o.Add(b);
        }
        if (p.Length > 4 && p[0] == "m") for (int i = p.Length - 4; i > 0; i -= 4)
        {
            Color c = (Color)ColorConverter.ConvertFromString(p[i]); var at = new Point(n(i + 1), n(i + 2));
            var b = new RadialGradientBrush { Center = at, GradientOrigin = at, RadiusX = n(i + 3), RadiusY = n(i + 3) + .04 };
            b.GradientStops.Add(new GradientStop(c, 0)); b.GradientStops.Add(new GradientStop(Color.FromArgb(0, c.R, c.G, c.B), 1));
            o.Add(b);
        }
        foreach (Brush b in o) b.Freeze();
        return o;
    }

    public static TextBlock Say(string s, double px, Brush b, FontFamily f = null, FontWeight? w = null)
    {
        return new TextBlock { Text = s, FontSize = px, Foreground = b, FontFamily = f ?? Look.Body, FontWeight = w ?? FontWeights.Normal, VerticalAlignment = VerticalAlignment.Center };
    }
    public static TextBlock Wrap(TextBlock t, double line) { t.TextWrapping = TextWrapping.Wrap; t.LineHeight = line; t.LineStackingStrategy = LineStackingStrategy.BlockLineHeight; return t; }
    public static TextBlock Trim(TextBlock t) { t.TextTrimming = TextTrimming.CharacterEllipsis; return t; }
    /* letters set apart, as the theme's labels are */
    public static FrameworkElement Label(string s, double px, double em, Brush b, bool bold = false, FontWeight? weight = null)
    {
        var w = (StackPanel)Look.Spaced(s, px, em, b);
        w.VerticalAlignment = VerticalAlignment.Center;
        /* each letter is a block of its own, so none may be rounded to a whole pixel */
        w.UseLayoutRounding = false; TextOptions.SetTextFormattingMode(w, TextFormattingMode.Ideal);
        if (!bold) foreach (TextBlock t in w.Children) t.FontWeight = weight ?? FontWeights.Normal;
        return w;
    }
    public static double High(FrameworkElement e, double wide) { e.Measure(new Size(wide, double.PositiveInfinity)); return e.DesiredSize.Height; }
    public static double Wide(FrameworkElement e) { e.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity)); return e.DesiredSize.Width; }

    /* an app's own picture, which has fills and colours of its own */
    public static FrameworkElement Art(string svg, double size)
    {
        var g = new DrawingGroup();
        Func<string, string, string> at = (tag, k) => { Match m = Regex.Match(tag, "[\\s;\"]" + k + "=\"([^\"]*)\""); return m.Success ? m.Groups[1].Value : ""; };
        string head = Regex.Match(svg, "<svg[^>]*>").Value;
        Func<string, Brush> ink = c =>
        {
            if (c == "" || c == "none") return null;
            Match v = Regex.Match(c, @"^var\((--[\w-]+)");
            if (v.Success) return Look.Brush(v.Groups[1].Value);
            if (c == "currentColor") return Look.Brush("--text-2");
            return new SolidColorBrush((Color)ColorConverter.ConvertFromString(c));
        };
        Func<string, double> num = s => s == "" ? 0 : double.Parse(s, NumberStyles.Float, CultureInfo.InvariantCulture);
        g.Children.Add(new GeometryDrawing(Brushes.Transparent, null, new RectangleGeometry(new Rect(0, 0, 24, 24))));
        foreach (Match m in Regex.Matches(svg, "<(path|rect|circle)([^>]*)/>"))
        {
            string tag = m.Groups[2].Value;
            Geometry shape;
            if (m.Groups[1].Value == "path") shape = Geometry.Parse(Look.Plain(at(tag, "d")));
            else if (m.Groups[1].Value == "rect") { double r = num(at(tag, "rx")); shape = new RectangleGeometry(new Rect(num(at(tag, "x")), num(at(tag, "y")), num(at(tag, "width")), num(at(tag, "height"))), r, r); }
            else shape = new EllipseGeometry(new Point(num(at(tag, "cx")), num(at(tag, "cy"))), num(at(tag, "r")), num(at(tag, "r")));
            Match by = Regex.Match(tag, @"transform=""translate\(([\d.]+) ([\d.]+)\)""");
            if (by.Success) { var held = new GeometryGroup { Transform = new TranslateTransform(num(by.Groups[1].Value), num(by.Groups[2].Value)) }; held.Children.Add(shape); shape = held; }
            string fill = at(tag, "fill"), line = at(tag, "stroke"), width = at(tag, "stroke-width"), css = Regex.Match(tag, "style=\"fill:([^\"]*)\"").Groups[1].Value;
            Brush f = ink(css != "" ? css : fill), s = ink(line != "" ? line : at(head, "stroke"));
            string o = at(tag, "fill-opacity");
            if (f != null && o != "") { f = f.Clone(); f.Opacity = num(o); }
            Pen p = s == null ? null : new Pen(s, num(width != "" ? width : at(head, "stroke-width"))) { StartLineCap = PenLineCap.Round, EndLineCap = PenLineCap.Round, LineJoin = PenLineJoin.Round };
            g.Children.Add(new GeometryDrawing(f, p, shape));
        }
        g.ClipGeometry = new RectangleGeometry(new Rect(0, 0, 24, 24));
        var img = new DrawingImage(g); img.Freeze();
        return new Image { Source = img, Width = size, Height = size, VerticalAlignment = VerticalAlignment.Center };
    }
}

/* ══ the window's inside ══ */
partial class Board : Grid
{
    const double UNIT = 67, GAP = 12, ROW = 42, EDGE = 14, HEAD = 60, PAD = 16;

    /* What the program does for it: open an app's page at a spot (the list
       index.html calls `to`, as text), run something on the home page, and
       show that page because this file cannot draw the board he has. */
    public Action<string> Open;
    public Action<string> Page;
    public Action<string> Cannot;
    public Action<string> Size;
    public Action Near;          /* the pointer rests on the dock: an app is likely next */

    readonly Brain brain;
    readonly Canvas grid = new Canvas { Background = Brushes.Transparent, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top };
    readonly ScrollViewer scroll;
    readonly StackPanel dock = new StackPanel { Orientation = Orientation.Horizontal };
    readonly ScrollViewer dockBox;
    readonly ContentControl day = new ContentControl { Focusable = false }; readonly TextBlock time;
    readonly Border toast;
    readonly StackPanel toastSays;
    readonly DispatcherTimer minute = new DispatcherTimer(DispatcherPriority.Background), toastGone = new DispatcherTimer();
    readonly Dictionary<int, Card> cards = new Dictionary<int, Card>();
    readonly Dictionary<string, double> typed = new Dictionary<string, double>();   /* grams changed and not ticked yet */
    readonly List<string> keys = new List<string>();       /* the apps in the dock's order, for 1 to 9 */
    List<Bag> spots = new List<Bag>();
    int off, reach, asking;
    double unit = UNIT, row = ROW;
    int cols = 24;
    bool stale = true, ready;
    string dockSaid = "", dayWas = "";
    List<Bag> dockApps = new List<Bag>();
    Button sizeSays; StackPanel logo;
    readonly Dictionary<string, string> lastOf = new Dictionary<string, string>();
    string worn = "";                 /* the board on screen: std is 1920, uw 3440 */
    double toldUnit = UNIT;
    public string Why = "";

    class Card { public string Said = ""; public string Size = ""; public Border Box; public bool Held; public Bag Data; }

    /** the square between two scrollbars, which Windows draws white */
    static ScrollViewer Cornered(ScrollViewer v) { v.Loaded += (o, e) => { v.ApplyTemplate(); var c = v.Template == null ? null : v.Template.FindName("Corner", v) as Shape; if (c != null) c.Fill = Brushes.Transparent; }; return v; }

    readonly string[] wears;          /* the icons it draws */
    public Board(Brain b = null)
    {
        brain = b ?? new Brain();
        string[] apps = Apps();
        var roles = new List<string> { "info", "done", "more", "close", "refresh", "back", "next", "train", "expand", "collapse", "open", "calendar", "pin", "rows", "today", "schedule", "goal", "board", "shelf", "speak", "forward", "star", "timer", "repeat", "link", "filter", "settings", "rest", "energy", "add", "minus", "edit", "photo", "delete", "drag", "log", "chart", "eat", "water", "map", "body", "weight", "search" };
        foreach (string a in apps) roles.Add("svg:app." + a);
        wears = roles.ToArray(); Look.Load(wears);
        Resources = Styles();
        UseLayoutRounding = true; SnapsToDevicePixels = true;
        TextOptions.SetTextFormattingMode(this, TextFormattingMode.Display);
        TextElement.SetFontFamily(this, Look.Body); TextElement.SetForeground(this, Look.Brush("--text-1"));
        Focusable = true; FocusVisualStyle = null;
        RowDefinitions.Add(new RowDefinition { Height = new GridLength(HEAD + 1) });
        RowDefinitions.Add(new RowDefinition());
        Back();

        /* the header */
        var bar = new DockPanel { LastChildFill = true, Margin = new Thickness(EDGE + 2, 0, EDGE + 2, 0) };
        logo = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        logo.Children.Add(Look.Spaced("MAIN", 17, .08, Look.Brush("--text-1")));
        logo.Children.Add(Look.Spaced("MENU", 17, .08, Look.Brush("--accent")));
        var mark = new System.Windows.Shapes.Path { Data = Geometry.Parse("M6.5 0L13 6.5 6.5 13 0 6.5ZM6.5 1.4L1.4 6.5 6.5 11.6 11.6 6.5ZM6.5 3.4L9.6 6.5 6.5 9.6 3.4 6.5Z"), Fill = Look.Brush("--accent"), Width = 13, Height = 13, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 9, 0) };
        Put(bar, mark, Dock.Left); Put(bar, logo, Dock.Left);
        var data = Boxed("DATA", "Backups, syncing and settings", () => Page("$('#btnData').click()"));
        var add = Boxed("+ WIDGET", "Add a widget", () => Page("$('#btnWidget').click()"));
        var size = Press(null, "Which board", null); sizeSays = size;
        size.Padding = new Thickness(12, 0, 12, 0); size.Height = 44; size.Margin = new Thickness(0, 0, 12, 0);
        size.Click += (o, e) => Drop(size, Item("Small board", () => Size("tab")), Item("1920 board", () => Size("std")), Item("3440 board", () => Size("uw")), Item("Wide board", () => Size("wide")));
        Put(bar, data, Dock.Right); Put(bar, add, Dock.Right); Put(bar, size, Dock.Right);
        add.Margin = new Thickness(0, 0, 12, 0);
        time = Paint.Say("", 12, Look.Brush("--text-2"), Look.Display, FontWeights.Medium);
        day.HorizontalAlignment = time.HorizontalAlignment = HorizontalAlignment.Right;
        var clock = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(12, 0, 12, 0) };
        clock.Children.Add(day); clock.Children.Add(time);
        Put(bar, clock, Dock.Right);
        var near = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
        near.Tick += (o, e) => { near.Stop(); if (Near != null) Near(); };
        dockBox = new ScrollViewer { HorizontalScrollBarVisibility = ScrollBarVisibility.Hidden, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled, Content = dock, Focusable = false };
        dockBox.PreviewMouseWheel += (o, e) => { dockBox.ScrollToHorizontalOffset(dockBox.HorizontalOffset - e.Delta); e.Handled = true; };
        dockBox.ScrollChanged += (o, e) => Fade();
        var pill = new Border { Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(9), Height = 38, Margin = new Thickness(28, 0, 0, 0), Padding = new Thickness(3), Child = dockBox, HorizontalAlignment = HorizontalAlignment.Left };
        pill.MouseEnter += (o, e) => near.Start(); pill.MouseLeave += (o, e) => near.Stop();
        bar.Children.Add(pill);
        var top = new Border { Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1), Child = bar };
        Children.Add(top); bar.SizeChanged += (o, e) => Fade();

        scroll = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled, Content = grid, Focusable = false };
        scroll.SizeChanged += (o, e) => grid.MinHeight = e.NewSize.Height;      /* a card dragged past the last one is not cut off */
        SetRow(scroll, 1); Children.Add(scroll);

        /* the page's CLAUDE tab, in the same place (shared/claude.js) */
        var ask = Press(new TextBlock { Text = "CLAUDE", FontFamily = Look.Display, FontWeight = FontWeights.Bold, FontSize = 12, Foreground = Look.Brush("--accent-fg"), LayoutTransform = new RotateTransform(90) }, "Ask Claude about your data, or tell it something to log",
            () => Page("(function f(n){var b=document.getElementById('mb-claude-tab');b?b.click():n&&setTimeout(function(){f(n-1)},100)})(50)"));
        ask.Background = Look.Brush("--accent"); ask.Width = 32; ask.Height = 96; ask.HorizontalAlignment = HorizontalAlignment.Right; ask.VerticalAlignment = VerticalAlignment.Bottom; ask.Margin = new Thickness(0, 0, 0, 120);
        SetRow(ask, 1); Children.Add(ask);

        toastSays = new StackPanel { Orientation = Orientation.Horizontal };
        toast = new Border { Visibility = Visibility.Collapsed, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, 24), Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(9), Padding = new Thickness(16, 0, 4, 0), MinHeight = 48, Child = toastSays };
        SetRow(toast, 1); Children.Add(toast);
        toastGone.Interval = TimeSpan.FromSeconds(6);
        toastGone.Tick += (o, e) => { toastGone.Stop(); toast.Visibility = Visibility.Collapsed; };

        minute.Tick += (o, e) => Clock();
        IsVisibleChanged += (o, e) => Wake();
        SizeChanged += (o, e) => Sized();
        PreviewKeyDown += Keys;
        /* a redraw can take away the button that had the keys: they come back here, or Ctrl+Z and the arrows go dead */
        IsKeyboardFocusWithinChanged += (o, e) =>
        {
            if (!(bool)e.NewValue) Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(() =>
            {
                Window w = Window.GetWindow(this); IInputElement f = Keyboard.FocusedElement;
                if (IsVisible && !IsKeyboardFocusWithin && w != null && w.IsActive && (f == null || f == w)) Focus();
            }));
        };
        brain.Changed = () => Dispatcher.BeginInvoke(new Action(() => { Restyle(); Refresh(); }));
        Clock();
        /* what it said last is on screen while the rules load */
        Last();
        brain.Do(() =>
        {
            bool ok = brain.Start();
            string s = ok ? brain.Board(0) : null;
            Dispatcher.BeginInvoke(new Action(() => { ready = true; if (s == null) Fail("Store.exe has made no copy of the rows yet"); else { stale = false; Show(s, true); if (early != null) { string to = early; early = null; Go(to); } } }));
        });
    }
    static string[] Apps()
    {
        var o = new List<string>();
        try
        {
            string s = File.ReadAllText(Path.Combine(Native.Shared, "icons.js"), Encoding.UTF8);
            foreach (Match m in Regex.Matches(s, @"['""]app\.([a-z]+)['""]")) if (!o.Contains(m.Groups[1].Value)) o.Add(m.Groups[1].Value);
        }
        catch (IOException) { }
        return o.ToArray();
    }
    static void Put(DockPanel p, FrameworkElement e, Dock d) { DockPanel.SetDock(e, d); p.Children.Add(e); }

    /* the page's two soft lights, one top right and one bottom left */
    void Back()
    {
        Color bg = Look.Colour("--bg"), acc = Look.Colour("--accent");
        Func<double, double, double, double, double, double, UIElement> glow = (x, y, w, h, stop, much) =>
        {
            var b = new RadialGradientBrush { MappingMode = BrushMappingMode.RelativeToBoundingBox, Center = new Point(x, y), GradientOrigin = new Point(x, y) };
            Color c = Paint.Mix(bg, acc, much);
            b.GradientStops.Add(new GradientStop(c, 0)); b.GradientStops.Add(new GradientStop(Color.FromArgb(0, c.R, c.G, c.B), stop));
            var r = new Rectangle { Fill = b, IsHitTestVisible = false };
            r.SizeChanged += (o, e) => { if (e.NewSize.Width > 0) { b.RadiusX = w / e.NewSize.Width; b.RadiusY = h / e.NewSize.Height; } };
            SetRowSpan(r, 2);
            return r;
        };
        Background = Look.Brush("--bg");
        List<Brush> page = Paint.Page();
        foreach (Brush b in page) { var r = new Rectangle { Fill = b, IsHitTestVisible = false }; SetRowSpan(r, 2); Children.Add(r); }
        if (page.Count > 0) return;
        Children.Add(glow(0, 1, 900, 500, .55, .09));
        Children.Add(glow(.8, -.1, 1200, 600, .6, .12));
    }

    /* The window's width says which board it wears (index.html, autoBoard);
       MenuApp.cs has already sent the sizes this does not draw to the page. */
    void Sized()
    {
        string was = worn;
        Wears(hold != "" ? hold : ActualWidth >= 2880 ? "uw" : "std");
        string last;
        if (ready && was != worn && lastOf.TryGetValue(worn, out last)) Show(last, false);      /* as it was, until the rules answer */
        if (ready && was == worn) Lay();
        if (ready && (was != worn || Math.Abs(unit - toldUnit) > .01)) Tell();
    }
    /* a board size pressed on a screen too small for it: that board, drawn to
       fit, until the window is another width (MenuApp.cs, Held) */
    string hold = "";
    public void Hold(string b) { if (b == hold) return; hold = b; Sized(); }
    void Wears(string b)
    {
        if (b == worn) return;
        worn = b;
        sizeSays.Content = Paint.Label(b == "uw" ? "3440" : "1920", 12, .08, Look.Brush("--text-2"), true);
        logo.Orientation = b == "uw" ? Orientation.Horizontal : Orientation.Vertical;
        ((FrameworkElement)logo.Children[1]).Margin = new Thickness(b == "uw" ? 6 : 0, 0, 0, 0);
        brain.Room(worn, unit, row);
    }
    void Tell() { toldUnit = unit; brain.Room(worn, unit, row); Refresh(); }

    /* ── when it draws ── */
    void Wake()
    {
        if (!IsVisible) { minute.Stop(); return; }
        Clock();
        if (stale && ready) Refresh();
        Focus();
    }
    void Clock()
    {
        DateTime n = DateTime.Now;
        string on = n.ToString("ddd, MMM d", CultureInfo.InvariantCulture).ToUpperInvariant();
        if (on != day.Tag as string) { day.Tag = on; day.Content = Paint.Label(on, 14, .14, Look.Brush("--text-1"), true); }
        time.Text = n.ToString("h:mmtt", CultureInfo.InvariantCulture).ToLowerInvariant();
        minute.Interval = TimeSpan.FromSeconds(60.05 - n.Second - n.Millisecond / 1000.0);
        if (IsVisible) minute.Start();
        if (!ready || !IsVisible) return;
        /* midnight turns every card, and CAL's icon, which has the date on it (Look.Load keeps one answer a day) */
        string d = n.ToString("yyyyMMdd");
        if (dayWas != "" && d != dayWas) { Look.Load(wears); if (dockApps.Count > 0) Docks(dockApps); }
        if (d != dayWas) { dayWas = d; Refresh(); }
        else for (int i = 0; i < spots.Count; i++) if (spots[i].S("t") == "today" || spots[i].S("t") == "next" || spots[i].S("t") == "bodyheat" && n.Minute % 10 == 0) One(i);    /* how long is left */
    }
    public void Refresh()
    {
        if (!ready) return;
        if (!IsVisible) { stale = true; return; }
        if (qOn) { stale = true; QuestAgain(); return; }
        if (lOn) { stale = true; LogAgain(); return; }
        if (sOn) { stale = true; StatAgain(); return; }
        if (bOn) { stale = true; BlockAgain(); return; }
        if (pOn != null) { stale = true; return; }      /* it hears of its own rows */
        if (cOn) { stale = true; CoAgain(); CoAfter(); return; }
        stale = false;
        int o = off, a = ++asking;
        brain.Do(() =>
        {
            if (a != asking) return;      /* another is right behind it */
            string s = brain.Board(o);
            Dispatcher.BeginInvoke(new Action(() => { if (o == off) Show(s, true); }));
        });
    }
    /* Another theme was picked. Every colour here was put on as it was drawn,
       so the window gets a new board with the same rules behind it (Front.cs),
       once he is on the home board: never under an app he is using. */
    public Action<Brain> Worn;
    void Restyle() { if (ready && IsVisible && Here == "home" && dragEnds == null && Worn != null && !(Keyboard.FocusedElement is TextBox) && Look.Turned) Worn(brain); }
    /* its pages and timers go with it */
    public void Gone() { minute.Stop(); foreach (PaperApp p in papers.Values) p.Close(); papers.Clear(); }
    void One(int i)
    {
        int o = off;
        brain.Do(() => { string s = brain.One(i, o); Dispatcher.BeginInvoke(new Action(() => { if (i < spots.Count) Draw(i, s); })); });
    }
    static string Kept { get { return Path.Combine(Native.Dir, "menu-board.json"); } }
    void Last()
    {
        try
        {
            var f = new FileInfo(Kept);
            if (f.Exists && f.LastWriteTime.Date == DateTime.Today) Show(File.ReadAllText(Kept, Encoding.UTF8), false);
        }
        catch (Exception x) { Native.Log("the last board: " + x.Message); }
    }
    /* could it draw the board as it is now? Asked while it is not on screen */
    public void Try(Action<bool> then)
    {
        int o = off;
        brain.Do(() =>
        {
            string s = brain.Board(o);
            Dispatcher.BeginInvoke(new Action(() => { bool ok = Bag.Read(s).S("why") == ""; if (ok) { stale = false; Show(s, true); } then(ok); }));
        });
    }
    /* a page is on its way: the pointer says so, and the board stays put */
    public void Wait(bool on) { Cursor = on ? Cursors.AppStarting : null; ForceCursor = on; }
    /* the window is closing: what was typed is written before it goes */
    public void Flush() { using (var done = new ManualResetEvent(false)) { brain.Do(() => done.Set()); done.WaitOne(2000); } }
    void Fail(string why) { Why = why; if (Cannot != null) Cannot(why); }

    void Show(string s, bool fresh)
    {
        Bag b = Bag.Read(s);
        Why = b.S("why");
        if (worn == "") Wears(b.S("b") == "uw" ? "uw" : "std");
        if (b.S("b") != worn) { if (fresh) Refresh(); return; }          /* the window went to the other board meanwhile */
        if (Why != "") { if (fresh) Fail(Why); return; }
        reach = (int)b.N("reach");
        spots = b.L("spots");
        string d = b.Json("dock");
        if (d != dockSaid) { dockSaid = d; Docks(dockApps = b.L("dock")); }
        var said = b.W("cards");
        foreach (int i in new List<int>(cards.Keys)) if (i >= said.Count) { grid.Children.Remove(cards[i].Box); cards.Remove(i); }
        Measures();
        for (int i = 0; i < said.Count; i++) Draw(i, said[i]);
        grid.Height = Tall();
        if (off == 0) lastOf[worn] = s;
        if (fresh && Math.Abs(unit - toldUnit) > .01) { Tell(); return; }
        if (fresh && off == 0) try { File.WriteAllText(Kept, s, new UTF8Encoding(false)); } catch (IOException) { }
        if (dayWas == "") dayWas = DateTime.Now.ToString("yyyyMMdd") + (DateTime.Now.Hour >= 18 ? "pm" : "");
    }
    double Tall() { double m = 0; foreach (Bag s in spots) m = Math.Max(m, (s.N("y") - 1 + s.N("h")) * row); return EDGE + m + GAP; }

    /* a unit is 67 and a gap of 12, and smaller only in a window too narrow
       for the board (index.html, fitGrid) */
    void Measures()
    {
        double w = Math.Max(300, (ActualWidth > 0 ? ActualWidth : 1920) - 2 * EDGE);
        int need = Math.Max((int)Math.Floor((w + GAP) / (UNIT + GAP)), reach);
        foreach (Bag s in spots) need = Math.Max(need, (int)(s.N("x") + s.N("w") - 1));
        double k = Math.Max(.1, Math.Min(1, (w - (need - 1) * GAP) / (need * UNIT)));
        unit = UNIT * k; row = Math.Max(GAP + 4, ROW * k); cols = need;
    }
    Rect Spot(int i) { Bag s = spots[i]; return new Rect(EDGE + (s.N("x") - 1) * (unit + GAP), EDGE + (s.N("y") - 1) * row, s.N("w") * unit + (s.N("w") - 1) * GAP, s.N("h") * row - GAP); }
    void Lay()
    {
        Measures();
        for (int i = 0; i < spots.Count; i++) if (cards.ContainsKey(i)) Draw(i, cards[i].Said);
        grid.Height = Tall();
    }

    /* ── one card ── drawn again only when it says something else, or is
       another size, and never while he is typing in it */
    void Draw(int i, string said)
    {
        if (dragEnds != null) { stale = true; return; }
        Card c;
        if (!cards.TryGetValue(i, out c)) { cards[i] = c = new Card { Box = new Border { Background = Paint.CardAt(i), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(Look.Fact("@cards") != "" ? 0 : 1), CornerRadius = Look.CardEdge } }; grid.Children.Add(c.Box); }
        Rect r = Spot(i);
        Canvas.SetLeft(c.Box, r.X); Canvas.SetTop(c.Box, r.Y); c.Box.Width = r.Width; c.Box.Height = r.Height;
        string size = r.Width.ToString("F1") + "x" + r.Height.ToString("F1");
        if (said == c.Said && size == c.Size) return;
        var at = Keyboard.FocusedElement as TextBox;
        if (at != null && c.Box.IsAncestorOf(at) && said != c.Said) { c.Held = true; c.Said = said; return; }
        c.Held = false; c.Said = said; c.Size = size; c.Data = Bag.Read(said);
        c.Box.Child = Card1(i, c.Data, r.Width - 2, r.Height - 2);
    }
    void Freed(int i) { Card c; if (cards.TryGetValue(i, out c) && c.Held) { string s = c.Said; c.Said = ""; Draw(i, s); } }

    FrameworkElement Card1(int i, Bag b, double w, double h)
    {
        var g = new Grid { ClipToBounds = true, Background = Brushes.Transparent };
        g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(40) }); g.RowDefinitions.Add(new RowDefinition());
        TextBlock sub = null;
        var head = new Grid { Background = Brushes.Transparent, Cursor = Cursors.SizeAll };
        var name = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(PAD, 8, 0, 0), HorizontalAlignment = HorizontalAlignment.Left };
        /* its own drawing, in its app's colour (cards.js, FACE) */
        var ic = Look.Icon(b.S("ic"), 16, Look.Brush(b.S("tint") == "" ? "--accent" : "--data-" + b.S("tint")));
        if (ic != null) { ic.Margin = new Thickness(0, 0, 8, 0); ic.VerticalAlignment = VerticalAlignment.Center; name.Children.Add(ic); }
        /* a card not kept short says its name brighter, with its app's colour down the side and a line at the right */
        bool full = !b.B("q");
        double side = full ? 12 : PAD, top = full ? 38 : 40;
        g.RowDefinitions[0].Height = new GridLength(top);
        if (full) { name.Margin = new Thickness(side, 12, 0, 0); name.VerticalAlignment = VerticalAlignment.Top; }
        var words = Paint.Label(b.S("nm"), full ? 14 : 12, .2, Look.Brush(full ? "--text-1" : "--text-2"), true);
        name.Children.Add(words);
        head.Children.Add(name);
        if (full)
        {
            head.Children.Add(new Border { Width = 3, HorizontalAlignment = HorizontalAlignment.Left, Background = Look.Brush(b.S("tint") == "" ? "--accent" : "--data-" + b.S("tint")) });
            sub = Paint.Trim(Paint.Say(b.O("d").S("sub"), 12, Look.Brush("--text-muted"), null, FontWeights.SemiBold));
            sub.HorizontalAlignment = HorizontalAlignment.Right; sub.Margin = new Thickness(130, 4, 48, 0); head.Children.Add(sub);
        }
        if (b.S("t") == "logcal")
        {
            /* the month and its arrows stand in the title row; the row they had goes to the days (Tom, 2026-12-31) */
            Action<int> turn = k => { off += k; for (int n = 0; n < spots.Count; n++) if (spots[n].S("t") == "logcal") One(n); };
            Func<string, string, int, Button> arrow = (ic1, says, k) => { var a = Press(Look.Icon(ic1, 14, Look.Brush("--text-2")), says, () => turn(k)); a.Width = 32; a.Height = 32; a.BorderBrush = Look.Brush("--border-strong"); a.BorderThickness = new Thickness(1); return a; };
            string say = b.O("d").S("title"); if (w < 330) { var bits = say.Split(' '); if (bits[0].Length > 3) say = bits[0].Substring(0, 3) + say.Substring(bits[0].Length); }
            var month = Paint.Label(say, 12, .12, Look.Brush("--text-1")); month.VerticalAlignment = VerticalAlignment.Center; month.Margin = new Thickness(6, 0, 6, 0);
            var turnRow = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(w < 420 ? 60 : 0, full ? 3 : 8, 0, 0) };
            turnRow.Children.Add(arrow("back", "The month before", -1)); turnRow.Children.Add(month); turnRow.Children.Add(arrow("next", "The month after", 1));
            if (off != 0) { var now = Boxed("TODAY", "Back to this month", () => turn(-off)); now.MinHeight = 0; now.Height = 32; now.Margin = new Thickness(4, 0, 0, 0); turnRow.Children.Add(now); }
            head.Children.Add(turnRow);
        }
        var dots = Press(Look.Icon("more", 16, Look.Brush("--text-muted")), "Card menu", null);
        dots.Width = 32; dots.Height = 32; dots.HorizontalAlignment = HorizontalAlignment.Right; dots.Margin = new Thickness(0, 8, 11, 0);
        dots.Click += (o, e) => CardMenu(i, b, dots);
        head.Children.Add(dots);
        Bag to = b;
        Drag(g, i, name, b.Has("to") ? (Action)(() => Go(to.Json("to"))) : null);
        g.Children.Add(head);
        g.MouseRightButtonUp += (o, e) => { CardMenu(i, b, null); e.Handled = true; };

        double z = b.N("zoom") <= 0 ? 1 : b.N("zoom");
        double iw = w / z - 2 * side, ih = (h - top) / z;       /* the edges grow with what is in it, as the page's zoom has them */
        FrameworkElement body;
        Bag d = b.O("d");
        switch (b.S("t"))
        {
            case "today": body = Today(d, iw, ih); break;
            case "next": body = Next(d, iw, ih - PAD); break;
            case "thisweek": body = Week(d, iw, ih - PAD); break;
            case "eat": body = Eat(d, iw, ih - PAD); break;
            case "toweigh": body = Doses(d, iw, ih - PAD); break;
            case "workdone": body = Work(d, iw, ih - PAD); break;
            case "flow": body = Travel(d, iw, ih - side); break;
            case "lockedin": body = Tiles(d, iw, ih - side); break;
            case "bodyheat": body = Muscles(i, d, iw, ih - side); break;
            case "weight": body = Curve(d, iw, ih - side, sub); break;
            case "logweek": body = Days(i, d, iw, ih - PAD); break;
            default: body = Month(d, iw, ih - PAD); break;
        }
        body.Width = iw; body.Margin = new Thickness(side * z, 0, 0, 0); body.HorizontalAlignment = HorizontalAlignment.Left; body.VerticalAlignment = VerticalAlignment.Top;
        if (z != 1) body.LayoutTransform = new ScaleTransform(z, z);
        SetRow(body, 1); g.Children.Add(body);
        /* the corner that resizes it */
        var corner = new Border { Width = 18, Height = 18, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, Background = Brushes.Transparent, Cursor = Cursors.SizeNWSE, ToolTip = "Drag to resize", Tag = "hold" };
        SetRow(corner, 1); Resize(corner, i); g.Children.Add(corner);
        return g;
    }
    void CardMenu(int i, Bag b, UIElement at)
    {
        if (b.S("t") == "logcal") { brain.Do(() => { string s = brain.Say("_layers", i); Dispatcher.BeginInvoke(new Action(() => CardMenu(i, b, at, Bag.Read(s).L("l")))); }); return; }
        CardMenu(i, b, at, null);
    }
    /* `picks` are CAL's: what the card shows, first on its menu, which stays open while he picks */
    void CardMenu(int i, Bag b, UIElement at, List<Bag> picks)
    {
        var l = new List<object>();
        if (picks != null)
        {
            foreach (Bag x in picks)
            {
                string id = x.S("id"); bool on = x.B("on");
                Func<bool, UIElement> mark = y => y ? Look.Icon("done", 14, Look.Brush("--accent")) : null;
                var g = new DockPanel { MinWidth = 180 }; var tick = new Border { Width = 22, Child = mark(on) }; DockPanel.SetDock(tick, Dock.Left); g.Children.Add(tick); g.Children.Add(Paint.Say(x.S("s"), 14, Look.Brush("--text-1")));
                var m = new MenuItem { Header = g, Height = 32, StaysOpenOnClick = true }; System.Windows.Automation.AutomationProperties.SetName(m, x.S("s"));
                m.Click += (o, e) => { on = !on; tick.Child = mark(on); Do("_layer", i, id); };
                l.Add(m);
            }
            l.Add(new Separator());
        }
        if (b.Has("to")) l.Add(Item("Open " + (b.S("app") == "mix" ? "ELEMENT" : b.S("t") == "today" ? "BLOCK" : Name(b.S("app"))), () => Go(b.Json("to"))));
        l.Add(Item("Card settings", () => Page("(function(){var n=document.querySelector('#grid > .w[data-i=\"" + i + "\"]');if(n){var r=n.getBoundingClientRect();widgetMenu(" + i + ",r.right-40,r.top+40)}})()")));
        l.Add(new Separator());
        l.Add(Item("Remove this card", () => Do("_off", i)));
        Drop(at, l.ToArray());
    }
    string Name(string id) { string n; return names.TryGetValue(id, out n) ? n : id.ToUpperInvariant(); }
    readonly Dictionary<string, string> names = new Dictionary<string, string>();

    /* ── a press ── the rules write it on their own thread; what they have to
       say comes back with an undo */
    void Act(string act) { Do("_act", act); }
    void Do(string fn, params object[] a)
    {
        int o = off;
        brain.Do(() =>
        {
            string r = brain.Run(fn, a);
            string s = brain.Board(o);
            Dispatcher.BeginInvoke(new Action(() => { if (r != "") Undo(Bag.Read(r).W("say")); if (o == off) Show(s, true); }));
        });
    }
    public void Say(string s) { Undo(new List<string> { s }, false); }
    void Undo(List<string> say, bool back = true)
    {
        toastSays.Children.Clear();
        var t = Paint.Say("", 14, Look.Brush("--text-1"));
        t.MaxWidth = 700; Paint.Trim(t);
        for (int i = 0; i < say.Count; i++) t.Inlines.Add(new Run(say[i]) { FontWeight = i == 1 ? FontWeights.SemiBold : FontWeights.Normal });
        toastSays.Children.Add(t);
        var u = Press(Paint.Label("UNDO", 12, .08, Look.Brush("--accent"), true), "Undo", TakeBack);
        u.Height = 44; u.Padding = new Thickness(16, 0, 16, 0);
        if (back) toastSays.Children.Add(u);
        toast.Visibility = Visibility.Visible;
        toastGone.Stop(); toastGone.Start();
    }
    void TakeBack() { toast.Visibility = Visibility.Collapsed; if (qOn) QBack(); else if (lOn) LBack(); else if (sOn) SBack(); else if (bOn) BlockBack(); else if (cOn) CoBack(); else Do("_back"); }
    void Keys(object o, KeyEventArgs e)
    {
        if (e.Key == Key.Escape && dragEnds != null) { e.Handled = true; dragEnds(false); return; }
        if (Keyboard.FocusedElement is TextBox || pOn != null && pOn.View.IsKeyboardFocusWithin) return;
        if ((qOn || lOn || sOn || bOn || cOn) && Host.Children.OfType<Grid>().Any(g => g.Focusable)) return;     /* a box is open over it */
        if (e.Key == Key.Z && Keyboard.Modifiers == ModifierKeys.Control) { e.Handled = true; TakeBack(); return; }
        if (qOn && qSaid != "" && QuestKey(e)) { e.Handled = true; return; }
        if (bOn && bNow != null && BlockKey(e)) { e.Handled = true; return; }
        if (Keyboard.Modifiers != ModifierKeys.None) return;
        if (lOn && lNow != null && LogKey(e)) { e.Handled = true; return; }
        if (sOn && sNow != null && StatKey(e)) { e.Handled = true; return; }
        int n = e.Key >= Key.D1 && e.Key <= Key.D9 ? e.Key - Key.D0 : e.Key >= Key.NumPad1 && e.Key <= Key.NumPad9 ? e.Key - Key.NumPad0 : 0;
        if (n < 1 || n > keys.Count) return;
        e.Handled = true;
        if (keys[n - 1] != "home" || Here != "home") Go("[\"" + keys[n - 1] + "\"]");
    }

    /* ── the dock ── */
    void Docks(List<Bag> apps)
    {
        if (dock.IsKeyboardFocusWithin) Focus();            /* the button pressed is about to go, and the keys with it */
        dock.Children.Clear(); keys.Clear(); names.Clear(); docked = apps;
        foreach (Bag a in apps)
        {
            string id = a.S("id"), nm = a.S("nm");
            names[id] = nm;
            var s = new StackPanel { Orientation = Orientation.Horizontal };
            if (Look.Has("svg:app." + id)) s.Children.Add(Paint.Art(Look.Svg("svg:app." + id), 20));
            bool on = id == Here;
            var w = Paint.Label(nm, 12, .06, Look.Brush(on ? "--text-1" : "--text-2")); w.Margin = new Thickness(6, 0, 0, 0);
            if (!bareDock || !Look.Has("svg:app." + id)) s.Children.Add(w);
            keys.Add(id);
            var b = Press(s, nm, on ? (Action)(() => (qOn ? qScroll : lOn ? lScroll : sOn ? sScroll : cOn ? cScroll : bOn ? (bView == "week" ? bWeek : bView == "sum" ? bSum : bView == "plan" ? bCalAt : bView == "flow" ? bFAt : bWide) : scroll).ScrollToTop()) : () => Go("[\"" + id + "\"]"));
            b.ToolTip = nm + ": " + a.S("ds") + (keys.Count < 10 ? " (key " + keys.Count + ")" : "");
            b.Height = 30; b.Padding = new Thickness(9, 0, 9, 0); b.Margin = new Thickness(0, 0, 2, 0);
            if (on) { b.Background = Paint.Tint("--accent", .15); b.BorderBrush = Paint.Tint("--accent", .3); b.BorderThickness = new Thickness(1); b.Padding = new Thickness(8, 0, 8, 0); }
            dock.Children.Add(b);
        }
        Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(Fade));
    }
    List<Bag> docked; bool bareDock; double dockNeed;
    /* a side with more past it fades out */
    void Fade()
    {
        double w = dockBox.ViewportWidth, left = dockBox.HorizontalOffset, right = dockBox.ExtentWidth - w - left;
        /* the names go before an app does (index.html, fitNav): `dockNeed` is what the names took */
        if (docked != null && w >= 80)
        {
            if (!bareDock && dockBox.ExtentWidth > w + 1) { dockNeed = dockBox.ExtentWidth; bareDock = true; Docks(docked); return; }
            if (bareDock && LayoutInformation.GetLayoutSlot((FrameworkElement)dockBox.Parent).Width - 36 >= dockNeed) { bareDock = false; Docks(docked); return; }
        }
        if (w < 80 || (left < 1 && right < 1)) { dockBox.OpacityMask = null; return; }
        var b = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 0) };
        b.GradientStops.Add(new GradientStop(left < 1 ? Colors.Black : Colors.Transparent, 0)); b.GradientStops.Add(new GradientStop(Colors.Black, 32 / w));
        b.GradientStops.Add(new GradientStop(Colors.Black, 1 - 32 / w)); b.GradientStops.Add(new GradientStop(right < 1 ? Colors.Black : Colors.Transparent, 1));
        dockBox.OpacityMask = b;
    }

    /* ── buttons and menus ── */
    Button Press(object what, string says, Action go)
    {
        var b = new Button { Style = (Style)Resources["bare"], Content = what, ToolTip = says };
        AutomationProperties.SetName(b, says);
        if (go != null) b.Click += (o, e) => { e.Handled = true; go(); };
        return b;
    }
    Button Boxed(string nm, string says, Action go)
    {
        var b = Press(Paint.Label(nm, 12, .08, Look.Brush("--text-2"), true), says, go);
        b.Height = 44; b.Padding = new Thickness(12, 0, 12, 0); b.BorderBrush = Look.Brush("--border"); b.BorderThickness = new Thickness(1); b.Background = Look.Brush("--surface-1");
        return b;
    }
    MenuItem Item(string says, Action go) { var m = new MenuItem { Header = says }; m.Click += (o, e) => go(); return m; }
    void Drop(UIElement at, params object[] items)
    {
        var m = new ContextMenu { Resources = Resources };
        foreach (object x in items) m.Items.Add(x);
        if (at != null) { m.PlacementTarget = at; m.Placement = PlacementMode.Bottom; }
        m.Closed += (o, e) => Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(() => { if (!IsKeyboardFocusWithin && !(Keyboard.FocusedElement is MenuItem || Keyboard.FocusedElement is TextBox)) Focus(); }));
        m.IsOpen = true;
    }
    /* the round tick, 26 across with 44 to press */
    Button Tick(string says, bool on, Action go)
    {
        var b = new Button { Style = (Style)Resources["tick"], Tag = on ? "1" : "", Width = 44, Height = 44, Margin = new Thickness(-9, -9, -9, -9), Content = Look.Icon("done", 14, on ? Look.Brush("--accent-fg") : Brushes.Transparent) };
        AutomationProperties.SetName(b, says);
        b.Click += (o, e) => { e.Handled = true; go(); };
        return b;
    }
    TextBlock Words(string s, string link, double px, Brush b)
    {
        var t = Paint.Say("", px, b);
        if (link == "") { t.Text = s; return t; }
        var l = new Hyperlink(new Run(s)) { Foreground = b, TextDecorations = new TextDecorationCollection { new TextDecoration(TextDecorationLocation.Underline, new Pen(Look.Brush("--accent"), 1), 2, TextDecorationUnit.Pixel, TextDecorationUnit.FontRecommended) } };
        l.Focusable = true;
        l.Click += (o, e) => { e.Handled = true; Link(link); };
        t.Inlines.Add(l);
        return t;
    }
    void Link(string s)
    {
        if (s.StartsWith("http://", StringComparison.OrdinalIgnoreCase) || s.StartsWith("https://", StringComparison.OrdinalIgnoreCase)) { try { System.Diagnostics.Process.Start(s); } catch (Exception x) { Native.Log(x.Message); } }
        else Page("UI.go(" + Rules.Quote(s) + ")");
    }
    /* a line that opens to show more */
    Button Fold(string s, bool open, Action go, FrameworkElement says = null, string tail = "")
    {
        var p = new DockPanel { LastChildFill = false };
        var w = says ?? Paint.Say(s, 14, Look.Brush("--text-2"));
        DockPanel.SetDock(w, Dock.Left); p.Children.Add(w);
        var ic = Look.Icon("expand", 14, Look.Brush("--text-2")); ic.VerticalAlignment = VerticalAlignment.Center; ic.Margin = new Thickness(8, 0, 0, 0);
        if (open) { ic.RenderTransformOrigin = new Point(.5, .5); ic.RenderTransform = new RotateTransform(180); }
        if (tail != "") { DockPanel.SetDock(ic, Dock.Right); p.Children.Add(ic); var t = Paint.Say(tail, 12, Look.Brush("--text-2")); DockPanel.SetDock(t, Dock.Right); p.Children.Add(t); }
        else p.Children.Add(ic);
        var b = Press(p, s, go); b.ToolTip = null;
        b.Height = 44; b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Tag = "grip";
        return b;
    }
    static Border Ruled(UIElement e, bool line, double high = 44) { return new Border { Child = e, MinHeight = high, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, line ? 1 : 0, 0, 0) }; }
    static TextBlock Quiet(string s) { return Paint.Wrap(Paint.Say(s, 14, Look.Brush("--text-muted")), 20); }

    /* What does not fit is left off whole, last first, and a line says how
       many (index.html, cutInOrder). `heads` are the rows that are only
       headings, which never stand last. */
    static StackPanel Fit(List<FrameworkElement> rows, HashSet<FrameworkElement> heads, double w, double h, string more, double own = 0, bool grow = false)
    {
        var s = new StackPanel();
        double at = 0; int n = 0;
        /* `own` is the space under a row's words, which may stand in the card's
           edge: counted twice, the third goal went with room for it (Tom, 2026-12-31) */
        while (n < rows.Count && at + Paint.High(rows[n], w) <= h + own + .5) { at += rows[n].DesiredSize.Height; n++; }
        if (n < rows.Count)
        {
            if (more != null) while (n > 0 && at + 28 > h) { n--; at -= rows[n].DesiredSize.Height; }
            while (n > 0 && heads != null && heads.Contains(rows[n - 1])) n--;
        }
        for (int i = 0; i < n; i++) s.Children.Add(rows[i]);
        int gone = 0;
        for (int i = n; i < rows.Count; i++) if (heads == null || !heads.Contains(rows[i])) gone++;
        if (gone > 0 && more != null) { var t = Quiet(gone + more); t.Margin = new Thickness(0, 4, 0, 4); s.Children.Add(t); at += 28; }
        /* a strip too low for another row goes to the rows, 24 each at most */
        double each = grow && n > 0 ? Math.Min(24, (h - at) / n) : 0;
        if (each >= 1) for (int i = 0; i < n; i++) rows[i].MinHeight = rows[i].DesiredSize.Height + each;
        return s;
    }

    /* ══ FLOW ══ where he is on top, one line down the left into every way out
       (shared/flow.js, Flow.face says it, Flow.card draws the page's) */
    static Color Over(string token, double share, Color under) { return Paint.Mix(under, Look.Colour(token), share / 100); }
    static Border Plate(string token, UIElement what, double high, string round = "--radius-sm")
    {
        Color s = Look.Colour("--surface-1"), bg = Look.Colour("--bg");
        Func<string, double> n = k => Look.HasToken(k) ? Look.Px(k) : 0;
        Color a = Over(token, n("--plate-tint"), s), z = Over(token, n("--plate-tint-2"), s);
        var r = new CornerRadius(Look.HasToken(round) ? Look.Px(round) : 4);
        var inside = new Border { Child = what, Background = new LinearGradientBrush(a, z, 90), CornerRadius = r, BorderThickness = new Thickness(1), MinHeight = high,
            BorderBrush = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(0, 3), MappingMode = BrushMappingMode.Absolute, GradientStops = {
                new GradientStop(Over(token, Math.Max(n("--plate-rim"), n("--plate-edge")), a), 0), new GradientStop(Over(token, Math.Max(n("--plate-rim"), n("--plate-edge")), a), .6), new GradientStop(Over(token, n("--plate-edge"), Look.Colour("--border")), .7) } } };
        return new Border { Child = inside, CornerRadius = r, Background = new SolidColorBrush(Over(token, n("--plate-under"), bg)), Padding = new Thickness(0, 0, 0, 2), Margin = new Thickness(0, 0, 0, -2) };
    }
    /* one line where it fits, from max down to min; under min it wraps */
    static TextBlock Named(string s, double max, double min, double w)
    {
        var t = Paint.Say(s, max, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold);
        t.HorizontalAlignment = HorizontalAlignment.Left;
        for (double px = max; px >= min; px--) { t.FontSize = px; if (Paint.Wide(t) <= w) return t; }
        return Paint.Wrap(t, min * 1.2);
    }
    FrameworkElement Travel(Bag d, double w, double h)
    {
        if (d.B("none"))
        {
            var s = new StackPanel(); s.Children.Add(Quiet("No flows."));
            var b = Boxed("MAKE ONE", "Make a flow in BLOCK", () => Go("[\"block\",\"flow\"]")); b.HorizontalAlignment = HorizontalAlignment.Left; b.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(b);
            return s;
        }
        Func<string, string> tone = k => k == "r" ? "--danger" : k == "t" ? "--warn" : k == "d" ? "--info" : "--success";
        Bag f = d.O("face"), at = f.O("top");
        const double IN = 32;
        FrameworkElement top;
        if (f.Has("top"))
        {
            var says = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(16, 12, 16, 12) };
            says.Children.Add(Named(at.S("name"), 20, 14, w - 36));
            bool first = true;
            foreach (string x in at.W("notes")) { var t = Paint.Wrap(Paint.Say(x, 12, Look.Brush("--text-2"), null, FontWeights.Medium), 16); t.Margin = new Thickness(0, first ? 8 : 4, 0, 0); first = false; says.Children.Add(t); }
            if (at.B("off"))
            {
                var g = new Grid { MinHeight = 128 };
                g.Children.Add(new Rectangle { Fill = Look.Brush("--surface-1"), Stroke = Look.Brush("--accent"), StrokeThickness = 2, StrokeDashArray = new DoubleCollection { 3, 2 }, RadiusX = 4, RadiusY = 4 });
                g.Children.Add(says); top = g;
            }
            else top = Plate(tone(at.S("kind")), says, 128);
        }
        else
        {
            var dot = new Grid { Width = 24, Height = 24, HorizontalAlignment = HorizontalAlignment.Left };
            dot.Children.Add(new Ellipse { Fill = Paint.Tint("--accent", .25), Margin = new Thickness(-4) }); dot.Children.Add(new Ellipse { Fill = Look.Brush("--accent") });
            top = dot;
        }
        var all = new Canvas { Height = h };
        double y = Paint.High(top, w);
        top.Width = f.Has("top") ? w : 24; all.Children.Add(top);
        double from = y; y += IN;
        if (f.S("say") != "") { var t = Paint.Wrap(Paint.Say(f.S("say"), 12, Look.Brush("--text-muted")), 16); t.Width = w - IN; Canvas.SetLeft(t, IN); Canvas.SetTop(t, y + 8); all.Children.Add(t); }
        Brush line = Look.Brush("--border-strong");
        foreach (Bag x in f.L("ways"))
        {
            var says = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(16, 8, 16, 8) };
            says.Children.Add(Named(x.S("name"), 18, 12, w - IN - 36));
            if (x.S("why") != "") { var t = Paint.Say(x.S("why"), 12, Look.Brush("--text-2")); t.Margin = new Thickness(0, 4, 0, 0); says.Children.Add(t); }
            string act = "[\"flow\"," + d.Json("fid") + "," + x.Json("b") + "," + x.Json("id") + "]";
            var face = Plate(tone(x.S("kind")), says, 64);
            double high = Paint.High(face, w - IN);
            if (y + high > h + .5) break;                       /* what does not fit is left off whole */
            var b = Press(face, x.S("name"), () => Act(act));
            b.ToolTip = null; b.Width = w - IN; b.Height = high; b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Tag = "grip";
            Canvas.SetLeft(b, IN); Canvas.SetTop(b, y); all.Children.Add(b);
            if (x.B("sug")) { var o = new Rectangle { Width = w - IN + 8, Height = high + 8, Stroke = Look.Brush("--accent"), StrokeThickness = 2, RadiusX = 6, RadiusY = 6, IsHitTestVisible = false }; Canvas.SetLeft(o, IN - 4); Canvas.SetTop(o, y - 4); all.Children.Add(o); }
            double m = Math.Round(y + high / 2);
            all.Children.Add(new System.Windows.Shapes.Path { Stroke = line, StrokeThickness = 2, IsHitTestVisible = false, Data = Geometry.Parse(string.Format(CultureInfo.InvariantCulture, "M16,{0} L16,{1} Q16,{2} 22,{2} L25,{2}", from, m - 6, m)) });
            all.Children.Add(new System.Windows.Shapes.Path { Fill = line, IsHitTestVisible = false, Data = Geometry.Parse(string.Format(CultureInfo.InvariantCulture, "M30,{0} L22,{1} L22,{2} Z", m, m - 5, m + 5)) });
            y += high + 12;
        }
        return all;
    }

    /* ══ TODAY ══ */
    FrameworkElement Today(Bag d, double w, double h)
    {
        var g = new Grid { Height = h };
        var foot = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, 4) };
        foreach (Bag f in d.L("foot")) { string a = f.Json("act"); var b = Fold(f.S("text"), f.B("open"), () => Act(a), f.B("late") ? Paint.Say(f.S("text"), 14, Look.Brush("--danger")) : null); b.Margin = new Thickness(0, 0, 16, 0); foot.Children.Add(b); }
        double room = h - (foot.Children.Count > 0 ? 48 : PAD);
        var list = new List<FrameworkElement>();
        foreach (Bag x in d.L("rows"))
        {
            var p = new DockPanel { LastChildFill = true, MinHeight = 43 };
            FrameworkElement k;
            if (x.Has("act")) { string a = x.Json("act"); k = Tick("Tick off " + x.S("name"), false, () => Act(a)); }
            else k = new Border { Width = 26, Child = Centred(Paint.Say(Sign(x.S("kind")), 16, Look.Brush("--accent"), Paint.Mono, FontWeights.Bold)) };
            DockPanel.SetDock(k, Dock.Left); p.Children.Add(k);
            if (d.B("times")) { var t = Paint.Say(x.S("at"), 12, Look.Brush(x.B("late") ? "--danger" : "--text-2"), Look.Display, FontWeights.Medium); t.Margin = new Thickness(10, 0, 0, 0); DockPanel.SetDock(t, Dock.Right); p.Children.Add(t); }
            var n = Paint.Wrap(Words(x.S("name"), x.S("link"), 14, Look.Brush(x.B("late") ? "--danger" : "--text-1")), 18); n.Margin = new Thickness(10, 8, 0, 8);
            p.Children.Add(Opens(n, x));
            list.Add(Ruled(p, true));
        }
        FrameworkElement head;
        double under = 0;
        foreach (var r in list) under += Paint.High(r, w);
        if (list.Count > 0) under += 20;
        if (d.Has("top"))
        {
            Bag t = d.O("top");
            var row = new DockPanel();
            if (t.Has("act")) { string a = t.Json("act"); var k = Tick("Tick off " + t.S("name"), false, () => Act(a)); DockPanel.SetDock(k, Dock.Left); row.Children.Add(k); }
            double tw = w - (t.Has("act") ? 38 : 0);
            var col = new StackPanel { Margin = new Thickness(t.Has("act") ? 12 : 0, 0, 0, 0) };
            col.Children.Add(Paint.Say(t.S("say"), 14, Look.Brush("--accent")));
            var big = Words(t.S("name"), t.S("link"), 54, Look.Brush("--text-1"));
            big.FontWeight = FontWeights.SemiBold; TextOptions.SetTextFormattingMode(big, TextFormattingMode.Ideal);
            /* the largest that keeps to two lines, breaks no word and leaves
               every row under it on the card (index.html, bigTop) */
            string[] words = t.S("name").Split(' ');
            double px = 54, low = Look.Px("--f-5"), gist = t.S("gist") != "" ? Paint.High(Paint.Wrap(Paint.Say(t.S("gist"), 14, Brushes.White), 21), tw) : 0;
            for (; px > low; px -= 2)
            {
                Paint.Wrap(big, px * 1.25); big.FontSize = px;
                double high = Paint.High(big, tw);
                if (high > px * 1.25 * 2.2 || 18 + high + gist + under > room) continue;
                bool broken = false;
                foreach (string s in words) { var one = Paint.Say(s, px, Brushes.White, null, FontWeights.SemiBold); TextOptions.SetTextFormattingMode(one, TextFormattingMode.Ideal); if (Paint.Wide(one) > tw) { broken = true; break; } }
                if (!broken) break;
            }
            if (px <= low) { big.FontSize = low; Paint.Wrap(big, low * 1.25); }
            col.Children.Add(Opens(big, t));
            if (t.S("gist") != "") { var gs = Paint.Wrap(Paint.Say(t.S("gist"), 14, Look.Brush("--text-2")), 21); col.Children.Add(gs); }
            row.Children.Add(col);
            head = row;
        }
        else head = Quiet(d.S("none"));
        var all = new StackPanel { VerticalAlignment = VerticalAlignment.Top };
        all.Children.Add(head);
        double used = Paint.High(head, w);
        if (list.Count > 0) { var f = Fit(list, null, w, room - used - 20, " more"); f.Margin = new Thickness(0, 20, 0, 0); all.Children.Add(f); }
        g.Children.Add(all); g.Children.Add(foot);
        return g;
    }
    static TextBlock Centred(TextBlock t) { t.HorizontalAlignment = HorizontalAlignment.Center; return t; }
    static string Sign(string kind) { return kind == "event" ? "\u2013" : kind == "idea" ? "!" : "\u00B7"; }

    /* ══ NEXT 3 TASKS ══ */
    FrameworkElement Next(Bag d, double w, double h)
    {
        if (d.S("none") != "") return Quiet(d.S("none"));
        /* All three stand, whatever the card's height: what the notes say goes
           first, then a long name keeps to one line. */
        for (int slim = 0; ; slim++)
        {
            var rows = new List<FrameworkElement>(); double high = 0;
            foreach (Bag x in d.L("rows")) { var r = Ruled(NextRow(x, slim), rows.Count > 0); high += Paint.High(r, w); rows.Add(r); }
            if (slim == 2 || high <= h) return Fit(rows, null, w, h, " more in QUESTS", 0, true);
        }
    }
    /* the day's one main quest step, on top of the goals (Cards.step) */
    FrameworkElement StepRow(Bag x)
    {
        var p = new DockPanel();
        if (x.Has("swap"))
        {
            string a = x.Json("swap");
            var s = Press(Paint.Say("Swap", 12, Look.Brush("--accent"), null, FontWeights.Bold), "Swap for another main quest step", () => Act(a)); s.ToolTip = null; s.Height = 44; s.Padding = new Thickness(8, 0, 0, 0); s.VerticalAlignment = VerticalAlignment.Center;
            DockPanel.SetDock(s, Dock.Right); p.Children.Add(s);
        }
        p.Children.Add(NextRow(x, 0, "Today\u2019s main quest"));
        return p;
    }
    FrameworkElement NextRow(Bag x, int slim, string over = "")
    {
        string a = x.Json("act"); Bag l = x.O("line"); Brush ink = x.B("late") ? Look.Brush("--danger") : null;
        var r = new DockPanel { MinHeight = 44 };
        var box = new Border { Width = 13, Height = 13, CornerRadius = new CornerRadius(3), BorderThickness = new Thickness(1.5), BorderBrush = Look.Brush("--data-5"), Background = l.B("done") ? Look.Brush("--data-5") : null };
        var k = Press(box, (l.B("done") ? "Untick " : "Tick ") + l.S("text"), () => Act(a)); k.Width = k.Height = 44; k.Margin = new Thickness(-8, 0, 0, 0); k.VerticalAlignment = VerticalAlignment.Center;
        DockPanel.SetDock(k, Dock.Left); r.Children.Add(k);
        string when = (l.S("at") + "  " + x.S("when")).Trim();
        var tx = Paint.Say(l.S("text"), 14, ink ?? Look.Brush("--text-1"));
        if (slim < 2) { tx.Text = ""; tx.Inlines.Clear(); tx.Inlines.Add(new Run(l.S("text"))); if (when != "") tx.Inlines.Add(new Run("  " + when) { FontFamily = Paint.Mono, FontSize = 12, Foreground = ink ?? Look.Brush("--accent") }); Paint.Wrap(tx, 22.4); }
        else
        {
            Paint.Trim(tx);
            if (when != "") { var t = Paint.Say(when, 12, ink ?? Look.Brush("--accent"), Paint.Mono); t.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(t, Dock.Right); r.Children.Add(t); }
        }
        var col = new StackPanel { Margin = new Thickness(6, 10, 0, 10), VerticalAlignment = VerticalAlignment.Center };
        if (over != "") col.Children.Add(Paint.Say(over, 12, Look.Brush("--text-2")));
        if (l.B("done")) { tx.TextDecorations = TextDecorations.Strikethrough; tx.Opacity = .7; }
        col.Children.Add(tx);
        if (slim == 0 && x.S("gist") != "") col.Children.Add(Paint.Wrap(Paint.Say(x.S("gist"), 12, Look.Brush("--text-2")), 19.2));
        r.Children.Add(Opens(col, x));
        return r;
    }
    /* a press on a task opens all of it (Tom, 2026-12-31) */
    FrameworkElement Opens(FrameworkElement e, Bag x)
    {
        if (!x.Has("go")) return e;
        string to = x.Json("go"); var b = new Border { Child = e, Background = Brushes.Transparent, Cursor = Cursors.Hand };
        b.MouseLeftButtonUp += (o, v) => { if (v.Handled) return; v.Handled = true; Go(to); };
        Menus(b, to, x.Json("act"), x.S("name"));
        return b;
    }
    /* a right click on something a card shows is about that thing, with the card's own menu as its last line
       (index.html, itemMenu; the list is Cards.menuOf). `to` is where a press goes, `act` what its tick writes. */
    void Menus(FrameworkElement e, string to, string act, string name)
    {
        string j = "{\"go\":" + (string.IsNullOrEmpty(to) ? "null" : to) + ",\"act\":" + (string.IsNullOrEmpty(act) ? "null" : act) + ",\"name\":" + Rules.Quote(name) + "}";
        e.MouseRightButtonUp += (o, v) =>
        {
            v.Handled = true;
            int i = -1; foreach (var k in cards) if (k.Value.Box.IsAncestorOf(e)) i = k.Key;
            brain.Do(() => { string s = brain.Call("_menu", j); Dispatcher.BeginInvoke(new Action(() => ItemMenu(e, i, j, Bag.Read(s)))); });
        };
    }
    void ItemMenu(FrameworkElement e, int i, string j, Bag m)
    {
        var l = new List<object>();
        foreach (Bag x in m.L("l"))
        {
            Bag v = x; string id = v.S("id");
            if (v.B("sep")) l.Add(new Separator());
            MenuItem it;
            if (v.Has("items"))
            {
                it = Item(v.S("label") + "  \u203A", () => { });
                foreach (Bag y in v.L("items"))
                {
                    Bag z = y; string arg = z.Json("arg");
                    Action go = () => Do("_mdo", j, id, arg);
                    if (z.B("pick")) go = () => DateMenu(null, z.O("arg").S("due"), d => Do("_mdo", j, id, Bag.Write(d)));
                    it.Items.Add(Faced(z.S("label"), z.B("on") ? (FrameworkElement)Look.Icon("done", 16, Look.Brush("--accent")) : new Grid { Width = 16 }, go));
                }
            }
            else if (v.Has("go")) { string to = v.Json("go"); it = Item(v.S("label"), () => Go(to)); }
            else { string arg = v.Has("arg") ? v.Json("arg") : ""; it = Item(v.S("label"), () => Do("_mdo", j, id, arg)); }
            if (v.B("bad")) it.Foreground = Look.Brush("--danger");
            l.Add(it);
        }
        if (l.Count > 0 && i >= 0) l.Add(new Separator());
        if (i >= 0) l.Add(Item("Card menu", () => CardMenu(i, cards[i].Data, null)));
        Drop(null, l.ToArray());
    }

    /* ══ THIS WEEK ══ */
    FrameworkElement Week(Bag d, double w, double h)
    {
        if (d.S("none") != "")
        {
            var s = new StackPanel(); s.Children.Add(Quiet(d.S("none")));
            var b = Boxed("SET A GOAL", "Set a goal in QUESTS", () => Go("[\"quest\",\"goals\"]")); b.HorizontalAlignment = HorizontalAlignment.Left; b.Margin = new Thickness(0, 12, 0, 0);
            s.Children.Add(b); return s;
        }
        var rows = new List<FrameworkElement>();
        if (d.Has("step")) rows.Add(StepRow(d.O("step")));
        foreach (Bag x in d.L("rows"))
        {
            var p = new DockPanel { Margin = new Thickness(0, 8, 0, 8) };
            var c = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(10, 0, 0, 0) };
            Match m = Regex.Match(x.S("tint"), @"--[\w-]+");
            string tint = m.Value == "--warn" ? "--warning" : m.Value == "--dim2" || m.Value == "" ? "--text-muted" : m.Value;
            c.Children.Add(new Ellipse { Width = 8, Height = 8, Fill = Look.Brush(Look.HasToken(m.Value) ? m.Value : tint), Margin = new Thickness(0, 0, 8, 0), VerticalAlignment = VerticalAlignment.Center });
            c.Children.Add(Paint.Say(x.S("call"), 12, Look.Brush("--text-2")));
            DockPanel.SetDock(c, Dock.Right); p.Children.Add(c);
            var col = new StackPanel();
            col.Children.Add(Paint.Wrap(Paint.Say(x.S("text"), 14, Look.Brush("--text-1")), 22.4));
            foreach (string l in x.W("small")) col.Children.Add(Paint.Wrap(Paint.Say(l, 12, Look.Brush("--text-2")), 19.2));
            p.Children.Add(col);
            string to = x.Json("go");
            var b = Press(p, x.S("text"), () => Go(to)); Menus(b, to, "", x.S("text")); b.ToolTip = null; b.HorizontalContentAlignment = HorizontalAlignment.Stretch;
            rows.Add(Ruled(b, rows.Count > 0));
        }
        return Fit(rows, null, w, h, " more", 14, true);
    }

    /* ══ EAT ══ */
    FrameworkElement Eat(Bag d, double w, double h)
    {
        var s = new StackPanel();
        var v = Paint.Say("", 30, Look.Brush("--text-1"), Look.Display, FontWeights.Bold);
        v.Inlines.Add(new Run(d.S("value"))); v.Inlines.Add(new Run(" " + d.S("unit")) { FontSize = 14, FontWeight = FontWeights.Medium, Foreground = Look.Brush("--text-muted") });
        s.Children.Add(v);
        if (d.S("sub") != "") { var t = Paint.Wrap(Paint.Say(d.S("sub"), 14, Look.Brush("--text-2")), 22.4); t.Margin = new Thickness(0, 4, 0, 0); s.Children.Add(t); }
        double used = Paint.High(s, w) + 8;
        var rows = new List<FrameworkElement>();
        var all = d.L("planned"); all.AddRange(d.L("fits"));
        foreach (Bag x in all)
        {
            var p = new DockPanel();
            foreach (string t in Back(x.W("tail"))) { var l = Paint.Label(t, 12, .06, Look.Brush("--text-2")); l.Margin = new Thickness(10, 0, 0, 0); DockPanel.SetDock(l, Dock.Right); p.Children.Add(l); }
            var n = Paint.Wrap(Paint.Say(x.S("text"), 14, Look.Brush("--text-1")), 18); n.Margin = new Thickness(0, 6, 0, 6);
            p.Children.Add(n);
            string go = x.Json("go"), act = x.Json("act");
            var b = Press(p, x.S("say") != "" ? "Log " + x.S("text") + ", " + x.S("say").Replace("Log ", "") : x.S("text"), x.Has("go") ? (Action)(() => Go(go)) : () => Act(act));
            b.ToolTip = x.S("say") == "" ? null : x.S("say"); b.HorizontalContentAlignment = HorizontalAlignment.Stretch;
            rows.Add(Ruled(b, rows.Count > 0));
        }
        if (d.S("none") != "") rows.Add(Quiet(d.S("none")));
        var f = Fit(rows, null, w, h - used, null); f.Margin = new Thickness(0, 8, 0, 0);
        s.Children.Add(f);
        return s;
    }
    static IEnumerable<string> Back(List<string> l) { for (int i = l.Count - 1; i >= 0; i--) yield return l[i]; }

    /* ══ ELEMENT DOSES ══ */
    FrameworkElement Doses(Bag d, double w, double h)
    {
        if (d.S("none") != "")
        {
            var s = new StackPanel(); s.Children.Add(Quiet(d.S("none")));
            if (d.S("none").StartsWith("No plan", StringComparison.Ordinal)) { var b = Boxed("OPEN ELEMENT", "Open ELEMENT", () => Go("[\"over\",\"mix\"]")); b.HorizontalAlignment = HorizontalAlignment.Left; b.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(b); }
            return s;
        }
        /* the closed drinks as little tables, or each on one line when that is
           what it takes to show every drink (index.html, .mixq.tight) */
        var rows = DoseRows(d, false);
        double high = 0; foreach (var r in rows) high += Paint.High(r, w);
        if (high <= h + .5) return Fit(rows, null, w, h, " more");
        return Fit(DoseRows(d, true), null, w, h + 8, " more");      /* half the edge below goes to the drinks too */
    }
    List<FrameworkElement> DoseRows(Bag d, bool tight)
    {
        var rows = new List<FrameworkElement>();
        bool boxes = false;
        foreach (Bag x in d.L("rows"))
        {
            string k = x.S("k");
            if (k == "drink")
            {
                var p = new StackPanel { Orientation = Orientation.Horizontal, Height = tight ? 20 : 32, Margin = new Thickness(0, tight ? 0 : 4, 0, 0) };
                p.Children.Add(Paint.Label(x.S("text"), 12, .06, Look.Brush("--text-1")));
                if (x.S("when") != "") { var t = Paint.Say(x.S("when"), 12, Look.Brush("--accent"), Look.Display, FontWeights.Medium); t.Margin = new Thickness(8, 0, 0, 0); p.Children.Add(t); }
                foreach (FrameworkElement e in p.Children) e.VerticalAlignment = VerticalAlignment.Center;
                rows.Add(p);
            }
            else if (k == "fold")
            {
                var says = new StackPanel { Orientation = Orientation.Horizontal };
                says.Children.Add(Paint.Label(x.S("text"), 12, .06, Look.Brush("--text-2")));
                if (x.S("when") != "") { var t = Paint.Say(x.S("when"), 12, Look.Brush("--text-2"), Look.Display, FontWeights.Medium); t.Margin = new Thickness(8, 0, 0, 0); says.Children.Add(t); }
                string a = x.Json("act");
                var holds = x.W("holds");
                if (holds.Count > 0)
                {
                    /* what is still to go in it; an amount is never split over two lines */
                    var both = new StackPanel(); both.Children.Add(says);
                    if (tight)
                    {
                        var t = Paint.Wrap(Paint.Say(string.Join(", ", holds.ConvertAll(v => v.Replace(' ', '\u00a0'))), 12, Look.Brush("--text-2")), 16); t.Margin = new Thickness(0, 2, 0, 0);
                        both.Children.Add(t);
                    }
                    var f = Fold(x.S("text") + ", " + string.Join(", ", holds), x.B("open"), () => Act(a), both);
                    f.Height = double.NaN; f.MinHeight = 44; f.Padding = new Thickness(0, tight ? 3 : 8, 0, tight ? 3 : 8);
                    var inside = (DockPanel)f.Content; var arrow = (FrameworkElement)inside.Children[1];
                    inside.Children.Clear(); DockPanel.SetDock(arrow, Dock.Right); inside.Children.Add(arrow); inside.Children.Add(both); inside.LastChildFill = true;
                    if (!tight)
                    {
                        /* a line a powder, its grams under the boxes' own; the arrow stays up by the name */
                        f.Content = null; inside.Children.Clear(); inside.Children.Add(arrow); arrow.VerticalAlignment = VerticalAlignment.Top;
                        both.Children.Clear(); inside.Children.Add(says);
                        var all = new StackPanel(); all.Children.Add(inside);
                        bool first = true;
                        foreach (Bag y in x.L("lines"))
                        {
                            var l = new DockPanel { Height = 20, Margin = new Thickness(0, first ? 4 : 0, 0, 0) }; first = false;
                            var u = Unit(); DockPanel.SetDock(u, Dock.Right); l.Children.Add(u);
                            var g = Paint.Say(y.S("g"), 14, Look.Brush("--text-1")); g.Margin = new Thickness(8, 0, GRAMS_IN, 0); DockPanel.SetDock(g, Dock.Right); l.Children.Add(g);
                            l.Children.Add(Paint.Say(y.S("text"), 14, Look.Brush("--text-2")));
                            all.Children.Add(l);
                        }
                        f.Content = all;
                    }
                    var line = Ruled(f, true); if (boxes) line.Margin = new Thickness(0, tight ? 4 : 8, 0, 0); boxes = false;
                    rows.Add(line);
                }
                else rows.Add(Ruled(Fold(x.S("text"), x.B("open"), () => Act(a), says, x.S("tail")), true));
            }
            else { var one = Dose(x); if (tight) one.Margin = new Thickness(0, 2, 0, 0); rows.Add(one); boxes = true; }
        }
        return rows;
    }
    const double GRAMS_IN = 7;      /* from a grams box's edge in to its last digit: its line, padding and caret room */
    static TextBlock Unit() { var u = Paint.Say("g", 12, Look.Brush("--text-muted")); u.Width = 8; u.Margin = new Thickness(5, 0, 0, 0); u.VerticalAlignment = VerticalAlignment.Center; return u; }
    FrameworkElement Dose(Bag x)
    {
        Bag y = x.O("x");
        bool on = x.B("on");
        string id = y.S("id"), key = DateTime.Now.ToString("yyyyMMdd") + id;
        double g = x.N("g"), per = x.N("per"), kept;
        if (!on && typed.TryGetValue(key, out kept)) g = kept;
        double held = g;
        Func<double, string> three = v => v.ToString("F3", CultureInfo.InvariantCulture);
        var p = new DockPanel { MinHeight = 44, Margin = new Thickness(0, 4, 0, 0) };
        var box = new TextBox { Style = (Style)Resources["grams"], Text = three(g), Width = 74, Height = 44, FontSize = 16, TextAlignment = TextAlignment.Right, VerticalContentAlignment = VerticalAlignment.Center };
        AutomationProperties.SetName(box, "Grams of " + x.S("name"));
        var mg = Paint.Say("", 12, Look.Brush("--text-muted")); 
        Func<double?> read = () => { double v; return double.TryParse(box.Text.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out v) && v >= 0 ? (double?)v : null; };
        string nut = y.S("nut"), min = nut == "na" ? " sodium" : nut == "k" ? " potassium" : nut == "zn" ? " zinc" : nut == "mg" ? " magnesium" : "";
        Action tell = () => { double? v = read(); mg.Text = per > 0 ? Math.Round((v ?? held) * per).ToString("N0", CultureInfo.InvariantCulture) + " mg" + min : ""; };
        Action<double, bool> write = (v, tick) => { typed.Remove(key); Act("[\"dose\"," + Rules.Quote(x.S("slot")) + "," + x.Json("x") + "," + v.ToString("R", CultureInfo.InvariantCulture) + "," + (tick ? "true" : "false") + "]"); };
        var ck = Tick((on ? "Untick " : "Taken: ") + x.S("name"), on, () => { if (!on && y.S("nut") == "") { Go("[\"over\",\"mix\"]"); return; } write(read() ?? held, !on); });
        DockPanel.SetDock(ck, Dock.Left); p.Children.Add(ck);
        var u = Unit(); DockPanel.SetDock(u, Dock.Right); p.Children.Add(u);
        DockPanel.SetDock(box, Dock.Right); p.Children.Add(box);
        var n = new StackPanel { Margin = new Thickness(10, 4, 0, 4), VerticalAlignment = VerticalAlignment.Center };
        n.Children.Add(Paint.Wrap(Paint.Say(x.S("name"), 14, Look.Brush(on ? "--text-2" : "--text-1")), 18)); n.Children.Add(mg);
        p.Children.Add(n);
        tell();
        box.TextChanged += (o, e) => tell();
        box.GotKeyboardFocus += (o, e) => Dispatcher.BeginInvoke(new Action(box.SelectAll));      /* an amount is retyped */
        box.KeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; Focus(); } };
        box.LostKeyboardFocus += (o, e) =>
        {
            double? v = read();
            if (v == null) box.Text = three(held);
            else if (three(v.Value) != three(held)) { box.Text = three(v.Value); held = v.Value; if (on) write(held, true); else { typed[key] = held; double now = held; brain.Do(() => brain.Run("_type", id, now)); } }
            FreedAll();
        };
        return p;
    }
    void FreedAll() { Dispatcher.BeginInvoke(new Action(() => { foreach (int i in new List<int>(cards.Keys)) Freed(i); })); }

    /* ══ WORK DONE ══ */
    FrameworkElement Work(Bag d, double w, double h)
    {
        var heads = d.L("heads");
        int n = heads.Count;
        double one = Math.Min(49.2, (w * .7) / Math.Max(1, n));
        Func<FrameworkElement[], FrameworkElement, double, bool, FrameworkElement> line = (cells, name, high, rule) =>
        {
            var p = new DockPanel { Height = high };
            for (int i = cells.Length - 1; i >= 0; i--) { var c = new Border { Width = one, Child = cells[i] }; cells[i].HorizontalAlignment = HorizontalAlignment.Right; DockPanel.SetDock(c, Dock.Right); p.Children.Add(c); }
            p.Children.Add(name);
            return new Border { Child = p, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, rule ? 1 : 0, 0, 0) };
        };
        var rows = new List<FrameworkElement>();
        var top = new List<FrameworkElement>();
        foreach (Bag x in heads) { var t = Paint.Label(x.S("text"), 12, .14, Look.Brush("--text-muted")); t.ToolTip = x.S("say"); top.Add(t); }
        rows.Add(line(top.ToArray(), new Border(), 20, false));
        foreach (Bag r in d.L("counts"))
        {
            var c = new List<FrameworkElement>();
            foreach (string v in r.W("cells")) c.Add(Paint.Say(v, 14, Look.Brush("--text-1")));
            rows.Add(line(c.ToArray(), Paint.Trim(Paint.Say(r.S("label"), 14, Look.Brush("--text-2"))), 34, rows.Count > 1));
        }
        foreach (Bag r in d.L("means"))
        {
            var c = new List<FrameworkElement>();
            foreach (Bag v in r.L("cells")) c.Add(v.Has("v") ? new TextBlock { Text = v.S("v"), FontSize = 14, Foreground = Look.Brush(v.B("few") ? "--text-muted" : "--text-1"), VerticalAlignment = VerticalAlignment.Center, ToolTip = v.S("say") } : Paint.Say("\u2014", 14, Look.Brush("--text-muted")));
            rows.Add(line(c.ToArray(), Paint.Trim(Paint.Say(r.S("label"), 14, Look.Brush("--text-2"))), 34, rows.Count > 1));
        }
        return Fit(rows, null, w, h, null);
    }

    /* ══ LOG WEEK and LOG 3 DAYS ══ */
    FrameworkElement Days(int card, Bag d, double w, double h)
    {
        const double LAB = 60, SP = 8;
        double tw = w - LAB - 12;
        var s = new StackPanel();
        Action<FrameworkElement> put = e => { if (s.Children.Count > 0) e.Margin = new Thickness(0, SP, 0, 0); s.Children.Add(e); };
        foreach (Bag x in d.L("weeks"))
        {
            var lab = Paint.Label(x.S("lab").ToUpperInvariant(), 12, .14, Look.Brush("--accent"));
            string day = x.S("d");
            var col = new StackPanel(); col.Children.Add(Lab(lab, day)); col.Children.Add(Sum(card, "week", day, x.S("text"), "No week summary yet", w));
            put(new Border { Child = col, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
        }
        var days = d.L("days");
        var by = new List<List<FrameworkElement>>(); var more = new List<TextBlock>();
        foreach (Bag x in days)
        {
            string day = x.S("d");
            Brush ink = Look.Brush(x.B("today") ? "--accent" : "--text-muted");
            var l = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            l.Children.Add(Paint.Label(x.S("lab").ToUpperInvariant(), 12, .14, ink));
            var m = Paint.Say("", 12, ink, Look.Display, FontWeights.Medium); m.Visibility = Visibility.Collapsed; l.Children.Add(m); more.Add(m);
            var r = new DockPanel();
            var lab = Lab(l, day); lab.Width = LAB; lab.VerticalAlignment = VerticalAlignment.Top; lab.Margin = new Thickness(0, 0, 12, 0);
            DockPanel.SetDock(lab, Dock.Left); r.Children.Add(lab);
            r.Children.Add(Sum(card, "day", day, x.S("text"), "Not written", tw));
            put(new Border { Child = r, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
            var mine = new List<FrameworkElement>();
            foreach (Bag y in x.L("lines"))
            {
                var p = new DockPanel();
                var t = Paint.Say(y.S("at"), 12, Look.Brush("--text-muted"), Look.Display, FontWeights.Medium); t.Width = LAB; t.Margin = new Thickness(0, 0, 12, 0); t.VerticalAlignment = VerticalAlignment.Top;
                DockPanel.SetDock(t, Dock.Left); p.Children.Add(t);
                p.Children.Add(Paint.Wrap(Paint.Say(y.S("text"), 12, Look.Brush("--text-1")), 17.4));
                var o = Opens(p, y); mine.Add(o); put(o);
            }
            by.Add(mine);
        }
        /* the day showing the most gives up its earliest line until it all fits */
        var gone = new int[by.Count];
        while (Paint.High(s, w) > h + 1)
        {
            int k = -1;
            for (int i = 0; i < by.Count; i++) if (by[i].Count > 0 && (k < 0 || by[i].Count >= by[k].Count)) k = i;
            if (k < 0) break;
            s.Children.Remove(by[k][0]); by[k].RemoveAt(0);
            more[k].Text = ++gone[k] + " more"; more[k].Visibility = Visibility.Visible;
        }
        while (s.Children.Count > 1 && Paint.High(s, w) > h + 1) s.Children.RemoveAt(s.Children.Count - 1);
        return s;
    }
    Button Lab(object what, string day) { var b = Press(what, "Open in LOG", () => Go("[\"log\",\"" + day + "\"]")); b.MinHeight = 44; b.HorizontalContentAlignment = HorizontalAlignment.Left; return b; }
    /* a summary: typed in place, saved half a second after the last key and when he leaves it */
    FrameworkElement Sum(int card, string kind, string day, string text, string none, double w)
    {
        var g = new Grid();
        var hint = Paint.Say(none, 14, Look.Brush("--text-muted")); hint.IsHitTestVisible = false; hint.VerticalAlignment = VerticalAlignment.Top; hint.Margin = new Thickness(0, 12, 0, 0); hint.Visibility = text == "" ? Visibility.Visible : Visibility.Collapsed;
        var t = new TextBox { Style = (Style)Resources["words"], Text = text, FontSize = 14, TextWrapping = TextWrapping.Wrap, AcceptsReturn = true, MinHeight = 44, Padding = new Thickness(0, 12, 0, 12), MaxWidth = w, HorizontalAlignment = HorizontalAlignment.Stretch };
        t.SetValue(TextBlock.LineHeightProperty, 20.3);
        AutomationProperties.SetName(t, none);
        string was = text;
        var wait = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(500) };
        Action save = () => { wait.Stop(); if (t.Text == was) return; was = t.Text; string v = was; brain.Do(() => brain.Run("_act", "[\"note\"," + Rules.Quote(kind) + "," + Rules.Quote(day) + "," + Rules.Quote(v) + "]")); };
        wait.Tick += (o, e) => save();
        t.TextChanged += (o, e) => { hint.Visibility = t.Text == "" ? Visibility.Visible : Visibility.Collapsed; wait.Stop(); wait.Start(); };
        t.LostKeyboardFocus += (o, e) => { save(); Refresh(); FreedAll(); };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.Modifiers == ModifierKeys.None) { e.Handled = true; Focus(); } };
        g.Children.Add(hint); g.Children.Add(t);
        return g;
    }

    /* ══ CAL ══ */
    static readonly Dictionary<string, string> KIND = new Dictionary<string, string> { { "event", "--data-1" }, { "todo", "--data-2" }, { "idea", "--data-5" }, { "entry", "--data-6" }, { "p1", "--danger" } };
    FrameworkElement Month(Bag d, double w, double h)
    {
        var c = new Canvas { Height = h, ClipToBounds = true };
        Action<FrameworkElement, double, double, double, double> at = (e, x, y, ew, eh) => { Canvas.SetLeft(e, x); Canvas.SetTop(e, y); e.Width = Math.Max(0, ew); if (!double.IsNaN(eh)) e.Height = eh; c.Children.Add(e); };
        double cw = w / 7, y0 = 0;
        var hd = d.W("heads");
        for (int i = 0; i < hd.Count; i++) { var t = Paint.Say(hd[i].ToUpperInvariant(), 12, Look.Brush("--text-2"), Look.Display, FontWeights.Medium); at(new Border { Child = t }, i * cw + (i > 0 ? 5 : 4), y0, cw - 5, 24); }
        var weeks = d.L("weeks");
        /* His words are whole: a line wraps, and a week with more to say is
           taller, out of what the others leave over (index.html, .lcwk). */
        double room = h - y0 - 24, sum = 0;
        var made = new List<WeekOf>();
        foreach (Bag wk in weeks)
        {
            var m = new WeekOf { Days = wk.L("days"), Bars = wk.L("bars") };
            foreach (Bag b in m.Bars)
            {
                int l = (int)b.N("l"); while (m.Lane.Count <= l) m.Lane.Add(18);
                Brush f, ink; Paint.Ink("--data-" + (int)b.N("slot"), out f, out ink);
                var t = Paint.Wrap(Paint.Say(b.S("name"), 12, ink), 15); t.Margin = new Thickness(4, 1, 4, 2);
                m.Says.Add(t); m.Lane[l] = Math.Max(m.Lane[l], Paint.High(t, b.N("n") * cw - 4));
            }
            for (int i = 0; i < m.Days.Count; i++)
            {
                double deep = 0; for (int l = 0; l < m.Days[i].N("deep") && l < m.Lane.Count; l++) deep += m.Lane[l] + 2;
                var things = Things(m.Days[i], cw - (i > 0 ? 5 : 4)); double need = 24 + deep + things.Sum(t => t.Value) + (m.Days[i].L("rib").Count > 0 ? 18 : 0) + 4;
                m.Deep.Add(deep); m.Held.Add(things); m.Need = Math.Max(m.Need, need);
            }
            sum += m.Need; made.Add(m);
        }
        /* short of room, the weeks take turns, a line each, up to what each has to say (logcal.cut) */
        if (sum > room && made.Count > 0)
        {
            var low = made.Select(m => 31 + (m.Lane.Count > 0 ? m.Lane.Sum(l => l + 2) : 0)).ToList(); var got = low.ToList(); double left = room - low.Sum();
            while (left >= 15)
            {
                int k = -1; for (int i = 0; i < made.Count; i++) if (got[i] < made[i].Need && (k < 0 || got[i] - low[i] < got[k] - low[k])) k = i;
                if (k < 0) break; got[k] += 15; left -= 15;
            }
            for (int i = 0; i < made.Count; i++) made[i].Need = got[i] + left / made.Count;
            sum = room;
        }
        double yw = y0 + 24;
        foreach (WeekOf m in made)
        {
            double wh = m.Need + (room - sum) / made.Count;
            at(new Rectangle { Fill = Look.Brush("--border") }, 0, yw, w, 1);
            for (int i = 0; i < m.Days.Count; i++) at(Day(m.Days[i], i > 0, cw, wh - 1, m.Deep[i], m.Held[i]), i * cw, yw + 1, cw, wh - 1);
            for (int k = 0; k < m.Bars.Count; k++)
            {
                Bag b = m.Bars[k]; int l0 = (int)b.N("l");
                double by = 26; for (int l = 0; l < l0; l++) by += m.Lane[l] + 2;
                if (by + m.Lane[l0] > wh) continue;
                Brush f, ink; Paint.Ink("--data-" + (int)b.N("slot"), out f, out ink);
                double l1 = b.B("cl") ? 0 : 2, r1 = b.B("cr") ? 0 : 2;
                string span = "[\"edit\",\"period\",null," + Rules.Quote(b.S("key")) + "]";
                m.Says[k].VerticalAlignment = VerticalAlignment.Top;
                var bar = new Border { Background = f, CornerRadius = new CornerRadius(l1, r1, r1, l1), Child = m.Says[k], ToolTip = b.S("say"), Cursor = Cursors.Hand };
                bar.MouseLeftButtonUp += (o, e) => { e.Handled = true; Go(span); }; Menus(bar, span, "", b.S("name"));
                at(bar, b.N("a") * cw, yw + 1 + by, b.N("n") * cw - (b.B("cr") ? 0 : 4), m.Lane[l0]);
            }
            yw += wh;
        }
        return c;
    }
    class WeekOf { public List<Bag> Days, Bars; public double Need; public List<double> Lane = new List<double>(), Deep = new List<double>(); public List<TextBlock> Says = new List<TextBlock>(); public List<List<KeyValuePair<FrameworkElement, double>>> Held = new List<List<KeyValuePair<FrameworkElement, double>>>(); }
    /* what a day holds, each with the height it takes: its summary, its lines, what he trained, goals and figures */
    List<KeyValuePair<FrameworkElement, double>> Things(Bag x, double iw)
    {
        string d = x.S("d"); var things = new List<FrameworkElement>();
        if (x.S("note") != "")
        {
            var t = Paint.Wrap(Paint.Say(x.S("note"), 12, Look.Brush(x.B("out") ? "--text-2" : "--text-1")), 15); t.Margin = new Thickness(4, 0, 0, 0); t.Cursor = Cursors.Hand;
            t.MouseLeftButtonUp += (o, e) => { e.Handled = true; Page("logDaySheet(\"" + d + "\",\"sum\")"); };
            things.Add(t);
        }
        foreach (Bag v in x.L("lines")) things.Add(Chip(v, d));
        Action<string, string, string, bool> said = (icon, text, say, done) =>
        {
            var p = new DockPanel { Margin = new Thickness(4, 0, 0, 0), ToolTip = say };
            FrameworkElement ic = icon.StartsWith("app.") && Look.Has("svg:" + icon) ? Paint.Art(Look.Svg("svg:" + icon), 12) : Look.Icon(icon, 12, Look.Brush("--text-2"));
            ic.VerticalAlignment = VerticalAlignment.Top; ic.Margin = new Thickness(0, 2, 4, 0); DockPanel.SetDock(ic, Dock.Left); p.Children.Add(ic);
            var t = Paint.Wrap(Paint.Say(text, 12, Look.Brush("--text-2")), 15); t.VerticalAlignment = VerticalAlignment.Top; if (done) t.TextDecorations = TextDecorations.Strikethrough; p.Children.Add(t);
            things.Add(p);
        };
        if (x.Has("trained")) said("train", x.O("trained").S("text"), x.O("trained").S("say"), false);
        foreach (Bag v in x.L("extras")) said(v.S("icon"), v.S("text"), v.S("say"), v.B("done"));
        return things.Select(t => new KeyValuePair<FrameworkElement, double>(t, Paint.High(t, iw) + 2)).ToList();
    }
    /* the words of one thing on a day: the last text in it */
    static TextBlock Said(FrameworkElement e)
    {
        var b = e as Border; if (b != null) return Said(b.Child as FrameworkElement);
        var p = e as Panel; if (p != null) return p.Children.OfType<TextBlock>().LastOrDefault();
        return e as TextBlock;
    }
    /* as many of its words as stand in that height */
    static void Short(FrameworkElement t, TextBlock say, double w, double high)
    {
        string all = say.Text; int lo = 0, hi = all.Length;
        Func<int, double> put = k =>
        {
            say.Text = all.Substring(0, k).TrimEnd(' ', '.', ',') + "\u2026";
            /* what holds it has to be asked again too, or it says its old height */
            for (var e = (FrameworkElement)say; e != null; e = e.Parent as FrameworkElement) e.InvalidateMeasure();
            return Paint.High(t, w - 2) + 2;
        };
        while (lo < hi) { int k = (lo + hi + 1) / 2; if (put(k) <= high + .5) lo = k; else hi = k - 1; }
        put(lo);
    }
    FrameworkElement Day(Bag x, bool line, double w, double h, double deep, List<KeyValuePair<FrameworkElement, double>> things)
    {
        string d = x.S("d");
        var g = new Grid { ClipToBounds = true };
        var face = new Border { BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(line ? 1 : 0, 0, 0, 0), Background = Brushes.Transparent, Cursor = Cursors.Hand };
        face.MouseEnter += (o, e) => face.Background = Look.Brush("--surface-2"); face.MouseLeave += (o, e) => face.Background = Brushes.Transparent;
        face.MouseLeftButtonUp += (o, e) => { e.Handled = true; Page("logDaySheet(\"" + d + "\")"); };
        g.Children.Add(face);
        double iw = w - (line ? 1 : 0) - 4;
        var s = new StackPanel { Width = iw, HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(line ? 1 : 0, 0, 0, 0) };
        bool now = x.B("now");
        var top = new Grid { Height = 24 };
        var num = Paint.Say(x.S("n"), 12, now ? Look.Brush("--accent-fg") : Look.Brush(x.B("out") ? "--text-2" : "--text-1"), null, now ? FontWeights.SemiBold : FontWeights.Normal); num.HorizontalAlignment = HorizontalAlignment.Center;
        var nb = Press(num, "Open in LOG", () => { if (x.B("ahead")) Page("logDaySheet(\"" + d + "\")"); else Go("[\"log\",\"" + d + "\"]"); });
        nb.Style = (Style)Resources["round"]; nb.Height = 22; nb.MinWidth = 22; nb.HorizontalAlignment = HorizontalAlignment.Left; nb.Margin = new Thickness(4, 0, 0, 0);
        if (now) nb.Background = Look.Brush("--accent");
        else { num.HorizontalAlignment = HorizontalAlignment.Left; Brush ink = num.Foreground; nb.MouseEnter += (o, e) => num.Foreground = Look.Brush("--accent"); nb.MouseLeave += (o, e) => num.Foreground = ink; }
        top.Children.Add(nb); s.Children.Add(top);
        var rib = x.L("rib"); double y = 24 + deep, end = h - (rib.Count > 0 ? 18 : 0);
        if (deep > 0) s.Children.Add(new Border { Height = deep });
        int gone = 0;
        foreach (var kv in things)
        {
            var t = kv.Key;
            /* the first with no room shows as many of its lines as fit, ending in "…"; the rest are counted */
            if (gone == 0 && y + kv.Value > end + .5)
            {
                TextBlock say = Said(t); double all = say == null ? 0 : say.DesiredSize.Height - say.Margin.Top - say.Margin.Bottom; int n = (int)Math.Floor((all - (y + kv.Value - end - .5)) / 15 + .05);
                if (n > 0) { Short(t, say, iw, kv.Value - all + n * 15); Thickness q = t.Margin; t.Margin = new Thickness(q.Left, 2, q.Right, 0); s.Children.Add(t); y = end; continue; }
            }
            if (gone > 0 || y + kv.Value > end + .5) { gone++; continue; }
            y += kv.Value;
            Thickness m = t.Margin; t.Margin = new Thickness(m.Left, 2, m.Right, 0); s.Children.Add(t);
        }
        if (gone > 0) { var m = Paint.Say("+" + gone, 12, Look.Brush("--text-2")); m.HorizontalAlignment = HorizontalAlignment.Right; m.ToolTip = gone + " more on this day"; top.Children.Add(m); }
        s.Background = null;
        g.Children.Add(s);
        if (rib.Count > 0 && h > 44)
        {
            /* BLOCK's day as one strip, the same hour at the same place in every square */
            double rw = iw - 8; var c = new Canvas { Width = rw, Height = 12, Background = Look.Brush("--surface-2"), ClipToBounds = true, Cursor = Cursors.Hand, VerticalAlignment = VerticalAlignment.Bottom, HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(line ? 5 : 4, 0, 0, 4),
                ToolTip = string.Join(", ", rib.Select(b => b.S("name")).Distinct()) };
            foreach (Bag b in rib) { var p = new Rectangle { Width = Math.Max(1, b.N("w") * rw - 1), Height = 12, Fill = new SolidColorBrush(Hue(b.S("color"))) }; Canvas.SetLeft(p, b.N("x") * rw); c.Children.Add(p); }
            System.Windows.Automation.AutomationProperties.SetName(c, "BLOCK, " + d);
            c.MouseLeftButtonUp += (o, e) => { e.Handled = true; Go("[\"block\",\"" + d + "\"]"); };
            g.Children.Add(c);
        }
        return g;
    }
    /* one line on a day: solid for an event or a P1, tinted for the rest, plain when it has a time */
    FrameworkElement Chip(Bag v, string d)
    {
        string token = KIND.ContainsKey(v.S("look")) ? KIND[v.S("look")] : "--data-2";
        bool flat = v.B("flat"), done = v.B("done"), solid = flat && v.B("solid") && !done;
        Brush fill = null, ink = Look.Brush(done ? "--text-2" : "--text-1"), mark = Look.Brush(token);
        if (solid) { Paint.Ink(token, out fill, out ink); mark = ink; } else if (flat && !done) fill = Paint.Tint(token, .2);
        var p = new DockPanel { Margin = new Thickness(4, 0, 4, 0) };
        if (v.Has("act"))
        {
            string a = v.Json("act");
            var k = Press(new Border { Width = 12, Height = 12, CornerRadius = Look.Edge, BorderThickness = new Thickness(2), BorderBrush = mark, Background = done ? mark : null }, done ? "Untick" : "Tick", () => Act(a));
            k.Width = 20; k.Height = 18; k.Margin = new Thickness(-4, 0, 0, 0); k.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(k, Dock.Left); p.Children.Add(k);
        }
        else if (v.S("at") != "") { var k = new Ellipse { Width = 8, Height = 8, Fill = mark, Margin = new Thickness(0, 5, 4, 0), VerticalAlignment = VerticalAlignment.Top }; DockPanel.SetDock(k, Dock.Left); p.Children.Add(k); }
        if (v.S("at") != "") { var t = Paint.Wrap(Paint.Say(v.S("at"), 12, solid ? ink : Look.Brush("--text-2")), 15); t.VerticalAlignment = VerticalAlignment.Top; t.Margin = new Thickness(0, 1, 4, 0); DockPanel.SetDock(t, Dock.Left); p.Children.Add(t); }
        if (v.S("pr") != "") { var t = Paint.Wrap(Paint.Say(v.S("pr"), 12, ink, null, FontWeights.SemiBold), 15); t.VerticalAlignment = VerticalAlignment.Top; t.Margin = new Thickness(0, 1, 4, 0); DockPanel.SetDock(t, Dock.Left); p.Children.Add(t); }
        var w = Paint.Wrap(Paint.Say(v.S("text"), 12, ink), 15); w.VerticalAlignment = VerticalAlignment.Top; w.Margin = new Thickness(0, 1, 0, 2);
        if (done || v.B("cancelled")) w.TextDecorations = TextDecorations.Strikethrough;
        p.Children.Add(w);
        var b = new Border { MinHeight = 18, CornerRadius = new CornerRadius(2), Background = fill ?? Brushes.Transparent, Child = p, ToolTip = (v.S("at") + " " + v.S("text")).Trim(), Cursor = Cursors.Hand };
        if (flat && !done && (v.S("look") == "entry" || v.S("look") == "idea")) { b.BorderBrush = mark; b.BorderThickness = new Thickness(3, 0, 0, 0); }
        string key = v.O("r").S("key");
        b.MouseLeftButtonUp += (o, e) => { e.Handled = true; Page("(function(){var d=\"" + d + "\",y=(WIDGETS.logcal.byDay(d,d,{show:{ev:1,todo:1,p1:1,entry:1,idea:1}})[d]||[]).filter(function(x){return x.r.key===" + Rules.Quote(key) + "})[0];y?logLineSheet(y):logDaySheet(d)})()"); }; Menus(b, v.Json("go"), "", "");
        return b;
    }

    /* ══ moving a card, and making it another size ══
       A card follows the pointer from its title, and an outline shows the
       cells it will take; whatever is there moves down (Cards.settle). It
       always ends once: a drop, or a drag taken back by Escape or by another
       window coming to the front. */
    Action<bool> dragEnds;      /* the drag under way, if any */
    /* what a press belongs to before the card: a control, a box to type in, a
       link, the corner. A line that opens is most of some cards, so a drag may
       start on one, and a press still opens it (index.html, NOT_GRIP). */
    static bool Grip(object from, DependencyObject card)
    {
        for (var d = from as DependencyObject; d != null && d != card; d = d is Visual ? VisualTreeHelper.GetParent(d) : LogicalTreeHelper.GetParent(d))
        {
            if (d is TextBox || d is Hyperlink || d is ScrollBar) return false;
            var e = d as FrameworkElement;
            if (e != null && ((d is ButtonBase && e.Tag as string != "grip") || e.Tag as string == "hold")) return false;
        }
        return true;
    }
    void Drag(FrameworkElement face, int i, FrameworkElement name, Action press)
    {
        Point from = new Point(); bool down = false, going = false, onName = false;
        Rect was = new Rect(); Rectangle hint = null; int x = 0, y = 0;
        Action<bool> end = drop =>
        {
            if (!down) return;
            down = false; bool moved = going; going = false; dragEnds = null;
            if (moved) face.ReleaseMouseCapture();
            if (stale) Dispatcher.BeginInvoke(new Action(Refresh));
            if (hint != null) { grid.Children.Remove(hint); hint = null; }
            Card c; if (!cards.TryGetValue(i, out c)) return;
            Panel.SetZIndex(c.Box, 0); c.Box.Opacity = 1;
            if (moved && drop && x > 0) { Bag s = spots[i]; if (x != (int)s.N("x") || y != (int)s.N("y")) { Do("_put", i, x, y, (int)s.N("w"), (int)s.N("h"), cols); return; } }
            if (moved) { Rect r = Spot(i); Canvas.SetLeft(c.Box, r.X); Canvas.SetTop(c.Box, r.Y); }
            else if (drop && onName && name.IsMouseOver && press != null) press();
        };
        name.Cursor = press == null ? Cursors.SizeAll : Cursors.Hand; name.ToolTip = press == null ? null : "Open it, or drag to move the card";
        name.SetValue(Panel.BackgroundProperty, Brushes.Transparent);
        /* the bubbling one: a press on a line that opens is already the line's by now */
        face.AddHandler(Mouse.MouseDownEvent, new MouseButtonEventHandler((o, e) =>
        {
            if (e.ChangedButton != MouseButton.Left) return;
            if (!Grip(e.OriginalSource, face)) return;
            from = e.GetPosition(grid); was = Spot(i); down = true; going = false; onName = name.IsMouseOver; x = 0;
            if (!e.Handled) Focus();
        }), true);
        face.PreviewMouseMove += (o, e) =>
        {
            if (!down) return;
            if (e.LeftButton != MouseButtonState.Pressed) { end(false); return; }
            Point p = e.GetPosition(grid);
            if (!going)
            {
                if (Math.Abs(p.X - from.X) + Math.Abs(p.Y - from.Y) < 5) return;
                hint = Hint(); Panel.SetZIndex(cards[i].Box, 9); cards[i].Box.Opacity = .85;
                going = true; dragEnds = end;
                /* the card takes the mouse, so the release is nobody else's
                   press. Last, because Windows sends a move from inside it */
                face.CaptureMouse();
                if (!going) return;
            }
            e.Handled = true;
            double l = was.X + p.X - from.X, t = was.Y + p.Y - from.Y;
            Canvas.SetLeft(cards[i].Box, l); Canvas.SetTop(cards[i].Box, t);
            Bag s = spots[i];
            x = Math.Max(1, Math.Min(cols - (int)s.N("w") + 1, (int)Math.Round((l - EDGE) / (unit + GAP)) + 1)); y = Math.Max(1, (int)Math.Round((t - EDGE) / row) + 1);
            Outline(hint, x, y, (int)s.N("w"), (int)s.N("h"));
        };
        face.PreviewMouseLeftButtonUp += (o, e) => { bool mine = going; end(true); if (mine) e.Handled = true; };
        face.LostMouseCapture += (o, e) => { if (going && e.OriginalSource == face) end(false); };
    }
    void Resize(FrameworkElement corner, int i)
    {
        Point from = new Point(); bool down = false; Rectangle hint = null; int w = 0, h = 0;
        Action<bool> end = drop =>
        {
            if (!down) return;
            down = false; corner.ReleaseMouseCapture();
            if (hint != null) { grid.Children.Remove(hint); hint = null; }
            Bag s = spots[i];
            if (drop && (w != (int)s.N("w") || h != (int)s.N("h"))) Do("_put", i, (int)s.N("x"), (int)s.N("y"), w, h, cols);
        };
        corner.MouseLeftButtonDown += (o, e) => { from = e.GetPosition(grid); down = true; Bag s = spots[i]; w = (int)s.N("w"); h = (int)s.N("h"); hint = Hint(); Outline(hint, (int)s.N("x"), (int)s.N("y"), w, h); corner.CaptureMouse(); e.Handled = true; };
        corner.MouseMove += (o, e) =>
        {
            if (!down) return;
            Point p = e.GetPosition(grid); Bag s = spots[i];
            w = Math.Max(1, Math.Min(cols - (int)s.N("x") + 1, (int)s.N("w") + (int)Math.Round((p.X - from.X) / (unit + GAP)))); h = Math.Max(1, (int)s.N("h") + (int)Math.Round((p.Y - from.Y) / row));
            Outline(hint, (int)s.N("x"), (int)s.N("y"), w, h);
        };
        corner.MouseLeftButtonUp += (o, e) => { end(true); e.Handled = true; };
        corner.LostMouseCapture += (o, e) => end(false);
    }
    Rectangle Hint() { var r = new Rectangle { Stroke = Look.Brush("--accent"), StrokeThickness = 2, StrokeDashArray = new DoubleCollection { 4, 3 }, RadiusX = 6, RadiusY = 6, IsHitTestVisible = false }; Panel.SetZIndex(r, 8); grid.Children.Add(r); return r; }
    void Outline(Rectangle r, int x, int y, int w, int h) { Canvas.SetLeft(r, EDGE + (x - 1) * (unit + GAP)); Canvas.SetTop(r, EDGE + (y - 1) * row); r.Width = w * unit + (w - 1) * GAP; r.Height = h * row - GAP; }
    /* a page is asked for, or the window is closing: nothing half typed is lost */
    public void Commit() { Focus(); }

    static ResourceDictionary Styles()
    {
        string x = @"<ResourceDictionary xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:x='http://schemas.microsoft.com/winfx/2006/xaml'>
  <Style x:Key='ring'><Setter Property='Control.Template'><Setter.Value><ControlTemplate><Rectangle Stroke='ACCENT' StrokeThickness='1' RadiusX='RAD' RadiusY='RAD'/></ControlTemplate></Setter.Value></Setter></Style>
  <Style x:Key='bare' TargetType='Button'>
    <Setter Property='Background' Value='Transparent'/><Setter Property='BorderThickness' Value='0'/><Setter Property='Padding' Value='0'/>
    <Setter Property='Cursor' Value='Hand'/><Setter Property='FocusVisualStyle' Value='{StaticResource ring}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Grid Background='Transparent'><Border Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='{TemplateBinding BorderThickness}' CornerRadius='RAD'/><Border x:Name='b' CornerRadius='RAD' Background='SURF3' Opacity='0'/>
        <ContentPresenter Margin='{TemplateBinding Padding}' HorizontalAlignment='{TemplateBinding HorizontalContentAlignment}' VerticalAlignment='Center'/></Grid>
      <ControlTemplate.Triggers><Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='Opacity' Value='.45'/></Trigger><Trigger Property='IsPressed' Value='True'><Setter TargetName='b' Property='Opacity' Value='.8'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='round' TargetType='Button' BasedOn='{StaticResource bare}'>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Border x:Name='b' Background='{TemplateBinding Background}' CornerRadius='11'><ContentPresenter VerticalAlignment='Center'/></Border>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='tick' TargetType='Button' BasedOn='{StaticResource bare}'>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Grid Background='Transparent'><Border x:Name='b' Width='26' Height='26' CornerRadius='13' BorderThickness='2' BorderBrush='STRONG'/><ContentPresenter HorizontalAlignment='Center' VerticalAlignment='Center'/></Grid>
      <ControlTemplate.Triggers>
        <Trigger Property='Tag' Value='1'><Setter TargetName='b' Property='Background' Value='ACCENT'/><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger>
        <Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger>
        <Trigger Property='IsPressed' Value='True'><Setter TargetName='b' Property='Background' Value='SURF3'/></Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='words' TargetType='TextBox'>
    <Setter Property='Foreground' Value='TEXT1'/><Setter Property='CaretBrush' Value='TEXT1'/><Setter Property='SelectionBrush' Value='ACCENT'/><Setter Property='FocusVisualStyle' Value='{x:Null}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='TextBox'>
      <Border x:Name='b' Background='Transparent' BorderBrush='Transparent' BorderThickness='0,0,0,2'><ScrollViewer x:Name='PART_ContentHost' Margin='-2,0,0,-2' Focusable='False'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsKeyboardFocused' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='bareText' TargetType='TextBox'>
    <Setter Property='Foreground' Value='TEXT1'/><Setter Property='CaretBrush' Value='TEXT1'/><Setter Property='SelectionBrush' Value='ACCENT'/><Setter Property='FocusVisualStyle' Value='{x:Null}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='TextBox'><ScrollViewer x:Name='PART_ContentHost' Margin='-2,0,0,0' Focusable='False'/></ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='grams' TargetType='TextBox'>
    <Setter Property='Foreground' Value='TEXT1'/><Setter Property='CaretBrush' Value='TEXT1'/><Setter Property='SelectionBrush' Value='ACCENT'/><Setter Property='FocusVisualStyle' Value='{x:Null}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='TextBox'>
      <Border x:Name='b' Background='SURF3' BorderBrush='STRONG' BorderThickness='1' CornerRadius='RAD' Padding='4,0'><ScrollViewer x:Name='PART_ContentHost' VerticalAlignment='Center' Focusable='False'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='MUTED'/></Trigger><Trigger Property='IsKeyboardFocused' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style TargetType='ToolTip'><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ToolTip'>
    <Border Background='SURF3' BorderBrush='STRONG' BorderThickness='1' CornerRadius='RAD' Padding='8,4'><TextBlock Text='{TemplateBinding Content}' Foreground='TEXT1' FontSize='12' MaxWidth='360' TextWrapping='Wrap'/></Border></ControlTemplate></Setter.Value></Setter></Style>
  <Style TargetType='ContextMenu'><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ContextMenu'>
    <Border Background='SURF3' BorderBrush='STRONG' BorderThickness='1' CornerRadius='RAD' Padding='4'><StackPanel IsItemsHost='True'/></Border></ControlTemplate></Setter.Value></Setter></Style>
  <Style TargetType='MenuItem'><Setter Property='Foreground' Value='TEXT1'/><Setter Property='Height' Value='44'/><Setter Property='FontSize' Value='14'/><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='MenuItem'>
    <Grid><Border x:Name='b' Background='Transparent' CornerRadius='4' Padding='12,0' MinWidth='180'><ContentPresenter ContentSource='Header' VerticalAlignment='Center'/></Border>
    <Popup x:Name='PART_Popup' Placement='Right' HorizontalOffset='2' VerticalOffset='-5' AllowsTransparency='True' Focusable='False' IsOpen='{Binding IsSubmenuOpen, RelativeSource={RelativeSource TemplatedParent}}'><Border Background='SURF3' BorderBrush='STRONG' BorderThickness='1' CornerRadius='RAD' Padding='4'><StackPanel IsItemsHost='True'/></Border></Popup></Grid>
    <ControlTemplate.Triggers><Trigger Property='IsHighlighted' Value='True'><Setter TargetName='b' Property='Background' Value='SURF2'/></Trigger></ControlTemplate.Triggers></ControlTemplate></Setter.Value></Setter></Style>
  <Style x:Key='{x:Static MenuItem.SeparatorStyleKey}' TargetType='Separator'><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Separator'><Rectangle Height='1' Fill='STRONG' Margin='8,4'/></ControlTemplate></Setter.Value></Setter></Style>
  <Style TargetType='ScrollBar'><Setter Property='Width' Value='10'/><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ScrollBar'>
    <Track x:Name='PART_Track' IsDirectionReversed='True'><Track.Thumb><Thumb><Thumb.Template><ControlTemplate TargetType='Thumb'><Border Background='STRONG' CornerRadius='3' Margin='2'/></ControlTemplate></Thumb.Template></Thumb></Track.Thumb></Track></ControlTemplate></Setter.Value></Setter>
    <Style.Triggers><Trigger Property='Orientation' Value='Horizontal'><Setter Property='Width' Value='Auto'/><Setter Property='Height' Value='10'/><Setter Property='Template'><Setter.Value><ControlTemplate TargetType='ScrollBar'>
    <Track x:Name='PART_Track'><Track.Thumb><Thumb><Thumb.Template><ControlTemplate TargetType='Thumb'><Border Background='STRONG' CornerRadius='3' Margin='2'/></ControlTemplate></Thumb.Template></Thumb></Track.Thumb></Track></ControlTemplate></Setter.Value></Setter></Trigger></Style.Triggers></Style>
</ResourceDictionary>";
        x = x.Replace("'RAD'", "'" + Look.Edge.TopLeft.ToString(CultureInfo.InvariantCulture) + "'");
        foreach (string[] k in new[] { new[] { "SURF2", "--surface-2" }, new[] { "SURF3", "--surface-3" }, new[] { "ACCENT", "--accent" }, new[] { "STRONG", "--border-strong" }, new[] { "LINE", "--border" }, new[] { "MUTED", "--text-muted" }, new[] { "TEXT1", "--text-1" } }) x = x.Replace("'" + k[0] + "'", "'" + Look.Token(k[1]) + "'");
        return (ResourceDictionary)XamlReader.Parse(x);
    }
}
