/* ══════════════ STATUS' FOOD, native ══════════════
   The Food tab of STATUS inside the Main Menu's window: the day's totals, the
   table he types meals into, Log food, how much, one meal in full, and a food
   itself. What it says and writes is shared/status.js, FOOD, which the page
   asks too. Reading a nutrition label off a photo is still the page's.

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
using System.Windows.Media.Imaging;
using System.Windows.Threading;

partial class Brain
{
    const string FOODS = @"
function _fd(id){return id?StatusBook.foods()[id]||null:null}
function _fmeal(d,k){return StatusBook.meals(d).filter(function(x){return x.key==k})[0]||null}
function _peso(n){return '\u20b1'+_com(Math.round(n))}
function _fhint(p,c,f){var k=StatusBook.macroKcal(StatusBook.num(p),StatusBook.num(c),StatusBook.num(f));return JSON.stringify({k:k==null?'':String(k)})}
function _food(d){
  var T=Day.today();if(!d||d>T)d=T;var s=StatusBook.foodSum(d);
  return JSON.stringify({food:1,day:d,today:T,left:_com(s.left),of:_com(s.of),over:s.over,macros:s.macros,note:s.note,price:s.price>0?_peso(s.price):'',due:StatusBook.outstanding(d).length,un:StatusBook.dayUnlogged(d),
    rows:StatusBook.meals(d).map(function(x){var f=StatusBook.mealFigs(x);
      return {k:x.key,name:x.name||'',locked:StatusBook.lockedMeal(x),gs:x.gs||'',fid:_fd(x.fid)?x.fid:'',food:_fd(x.fid)?_fd(x.fid).name:'',own:!x.fid&&x.src!='kitchen',v:[f.p,f.c,f.f,StatusBook.lockedMeal(x)&&x.kcal!=null?StatusBook.foodFig('kcal',x.kcal):f.kcal],
        hint:x.kx&&x.kcal!=null?StatusBook.foodFig('kcal',x.kcal):x.gs=='wait'?'\u2026':'',marks:StatusBook.mealMarks(x),when:Journal.clockLabel(StatusBook.mealAt(x))}})})}
function _ffind(t,n,m){var r=StatusBook.findFoods(t,n,m);return JSON.stringify({any:Object.keys(StatusBook.foods()).length>0,
  foods:r.foods.map(function(f){return {id:f.id,name:f.name,brand:f.brand||'',per:StatusBook.r1(StatusBook.num(f.base.amt,0))+' '+(f.base.unit||''),say:StatusBook.figSay(f.base.kcal,f.base.p).join(' \u00b7 ')}}),
  past:r.past.map(function(o){var g=StatusBook.mealFigs(o);return {name:o.name,n:o.n,say:StatusBook.figSay(o.kcal,o.p).join(' \u00b7 '),v:[g.p,g.c,g.f,g.kcal]}})})}
function _fnamed(name){var o=StatusBook.foodNamed(name);if(!o)return '{}';var g=StatusBook.mealFigs(o);return JSON.stringify({v:[g.p,g.c,g.f,g.kcal]})}
function _famt(id,d){var f=_fd(id);if(!f)return '{}';var a=StatusBook.amountStart(f);return JSON.stringify({id:id,name:f.name,mode:a.mode,si:a.si,mult:a.mult,key:a.key,gp:Food.gramsPer(f)||0,gw:Food.gramWord(f),
  serves:Food.serves(f),price:StatusBook.num(f.base.price,0)>0,accts:_faccts(),errs:StatusBook.ERRS,hits:StatusBook.HITS.map(function(h){return [h[0],h[1].replace(/ g$/,'')]})})}
function _faccts(){return StatusBook.accts().map(function(a){return a.name})}
function _fsay(id,m,key,d){var f=_fd(id);if(!f)return '{}';var o=StatusBook.amountSay(f,m);o.cost=o.price?_peso(o.price):'';return JSON.stringify(o)}
function _fhit(id,key,d){var f=_fd(id);return f?JSON.stringify(StatusBook.amountHit(f,key,d)):'{}'}
function _fonce(name){var o=Food.oneOffs().filter(function(o){return o.key==String(name||'').trim().toLowerCase()})[0];return JSON.stringify(o?{name:o.name,n:o.n,k:o.kcal!=null?String(Math.round(o.kcal)):'',p:o.p!=null?String(StatusBook.r1(o.p)):''}:{})}
var _f3=function(v){return String(Math.round(v*1000)/1000)};
var _FIRST=[['kcal','Calories'],['p','Protein'],['c','Carbs'],['f','Fat'],['na','Sodium'],['k','Potassium'],['ca','Calcium'],['caff','Caffeine']];
function _fboxes(o,kx){var N=StatusBook.num,mk=function(k,l,u){var v=N(o[k]);return {k:k,label:l,unit:u||'',v:v==null||(k=='kcal'&&kx)?'':k=='kcal'?String(Math.round(v)):_f3(v),raw:v}};
  return {first:_FIRST.map(function(x){return mk(x[0],x[1],StatusBook.NUT_UNIT[x[0]])}),rest:Nutrients.LIST.map(function(n){return mk(n.k,n.label,n.unit)}),price:mk('price','Cost','')}}
function _fone(d,k){var x=_fmeal(d,k);if(!x)return '{}';var L=StatusBook.lockedMeal(x),a=StatusBook.num(x.amt,0)||0,g=StatusBook.mealGrams(x),u=String(x.unit||'').trim();
  return JSON.stringify(Object.assign(_fboxes(x,x.kx),{key:k,name:x.name||'',locked:L,fid:_fd(x.fid)?x.fid:'',food:_fd(x.fid)?_fd(x.fid).name:'',day:d,at:Journal.clockLabel(StatusBook.mealAt(x)),amt:L&&a>0?a:0,amtSaid:String(StatusBook.r1(a)),unit:u,
    grams:L&&a>0&&g&&!/^(g|ml)$/i.test(u)?g.v:0,gu:g?g.u:'',err:StatusBook.num(x.err,0)||0,errs:StatusBook.ERRS,acct:x.acct||'',accts:_faccts()}))}
var _FF=null;
function _fedit(id,name){
  var f=id?JSON.parse(JSON.stringify(_fd(id)||{})):{id:StatusBook.uid(),name:name||'',brand:'',base:{amt:100,unit:'g'},serves:[],uses:0};if(!f.base)return '{}';_FF={f:f,was:id?_fd(id):null};
  var groups=['Protein','Carbs','Fats','Vegetables','Fruit','Drinks','Snacks','Other'],all=StatusBook.foods();Object.keys(all).forEach(function(k){var c=all[k].cat;if(c&&groups.indexOf(c)<0)groups.push(c)});
  var w=Food.weighed(f),d=f.def||null,N=StatusBook.num;
  return JSON.stringify(Object.assign(_fboxes(f.base,f.base.kx),{isNew:!id,name:f.name||'',brand:f.brand||'',cat:f.cat||'',groups:groups,per:!id||w?'w':'u',wunit:Food.gramWord(f),unit:w?'':f.base.unit||'',amt:f.base.amt!=null?_f3(f.base.amt):'',wt:f.base.wt!=null?_f3(f.base.wt):'',
    serves:(f.serves||[]).map(function(s){return {label:s.label,mult:s.mult}}),star:d&&N(d.g)>0?'g':d&&d.sv!=null?'s'+d.sv:'',g:d&&N(d.g)>0?String(d.g):''}))}
function _famount(v,u){var n=StatusBook.hooks.amount(v,u);return JSON.stringify({v:n==null?'':_f3(n)})}
function _fact(j){
  var a=JSON.parse(j),k=a[0],d=a[1],r,x;_undo=null;
  var say=function(l,o){return JSON.stringify(Object.assign({say:l},o||{}))},bad=function(s){return JSON.stringify({bad:s})};
  if(k=='typed'){
    var v={p:null,c:null,f:null,kcal:null};['p','c','f','kcal'].forEach(function(n,i){v[n]=StatusBook.num(a[4][i])});
    /* a name he has logged before brings its own numbers, never a guess */
    if(!a[2]&&v.p==null&&v.c==null&&v.f==null&&v.kcal==null){var o=StatusBook.foodNamed(a[3]);if(o)['p','c','f','kcal'].forEach(function(n){if(StatusBook.num(o[n])!=null)v[n]=+StatusBook.foodFig(n,StatusBook.num(o[n]))})}
    var was=a[2]?_swas('meal',d,a[2]):null,sp=a[2]?_swas('spend',d,'meal-'+a[2]):null;r=StatusBook.saveTyped(d,a[2]||null,a[3],v);
    if(r.as=='gone'){_undo=r.undo;return say(['Removed ',r.name||'',''],{as:'gone'})}
    if(r.key){_undo=was?function(){was();sp()}:function(){StatusBook.dropMeal(d,r.key)}}
    return JSON.stringify({as:r.as})}
  if(k=='name'){_undo=_swas('meal',d,a[2]);if(!StatusBook.nameMeal(d,a[2],a[3]))_undo=null;return ''}
  if(k=='del'){x=_fmeal(d,a[2]);_undo=StatusBook.dropMeal(d,a[2]);return say(['Removed ',x&&x.name||'',''])}
  if(k=='un'){_undo=_swas('day',d,'');StatusBook.setDayUnlogged(d,Math.max(0,StatusBook.dayUnlogged(d)+a[2]));return ''}
  if(k=='keep'){x=_fmeal(d,a[2]);if(!x)return bad('That meal is gone');r=StatusBook.mealToFood(x);if(r.have)return say([r.have,' is already in your foods',''],{quiet:1});_undo=function(){StatusBook.dropFood(r.id)};return say(['Saved ',x.name,' to your foods'])}
  if(k=='dropfood'){x=_fd(a[2]);_undo=StatusBook.dropFood(a[2]);return say(['Removed ',x&&x.name||'',''])}
  if(k=='amount'){var f=_fd(a[2]);if(!f)return bad('That food is gone');var fw=_swas('food',null,a[2]);r=StatusBook.logAmount(d,f,a[3]);if(r.error)return bad(r.error);_undo=function(){StatusBook.dropMeal(d,r.key);fw()};return JSON.stringify({ok:1})}
  if(k=='once'){r=StatusBook.onceMeal(d,a[2],StatusBook.num(a[3]),StatusBook.num(a[4]),a[5]||0);if(r.error)return bad(r.error);_undo=r.id?function(){StatusBook.dropFood(r.id)}:function(){StatusBook.dropMeal(d,r.key)};
    return say(r.id?['Saved ',a[2],' to your foods']:['Logged ',a[2],''],{ok:1})}
  if(k=='meal'){x=_fmeal(d,a[2]);if(!x)return bad('That meal is gone');var m=a[3],t=String(m.at||'').trim()?_ftime(m.at,d):'';if(t==null)return bad('That is not a time');m.at=t;if(m.amt==null)delete m.amt;
    var w0=_swas('meal',d,a[2]),s0=_swas('spend',d,'meal-'+a[2]);r=StatusBook.saveMeal(d,x,m);if(r.error)return bad(r.error);
    _undo=function(){if(r.moved)StatusBook.dropMeal(r.moved,a[2]);w0();s0()};return r.moved?say(['Moved ',r.name,' to '+Day.label(r.moved)],{ok:1}):JSON.stringify({ok:1})}
  if(k=='food'){var F=_FF,q=a[2];F.f.serves=q.serves;if(q.star=='g'&&StatusBook.num(q.g)>0)F.f.def={g:StatusBook.num(q.g)};else if(q.star&&q.star!='g')F.f.def={sv:q.star.slice(1)};else delete F.f.def;
    var b0=F.was?_swas('food',null,F.f.id):null;q.shot=F.f.shot||null;r=StatusBook.saveFood(F.f,q);if(r.error)return bad(r.error);
    _undo=b0||function(){StatusBook.dropFood(F.f.id)};var c=F.was?StatusBook.recost(r.row,F.was):null;_FF.cost=c;return JSON.stringify({ok:1,id:F.f.id,name:r.row.name,n:c?c.n:0})}
  if(k=='recost'){var C=_FF&&_FF.cost;if(!C)return '';var olds=Rec.all('meal').filter(function(y){return y.payload&&y.payload.fid==_FF.f.id}).map(function(y){return _swas('meal',y.date,y.key)});var n=C.run();_undo=function(){olds.forEach(function(f){f()})};return say([String(n),' logged '+(n==1?'serving':'servings')+' recalculated',''])}
  if(k=='photo'){var id=StatusBook.uid(),key=StatusBook.uid();Rec.set('shot',d,id,{img:a[2],kind:'meal',ref:d+'|'+key,t:Date.now()});Rec.set('meal',d,key,{fid:null,food:'',name:'',amt:1,unit:'serving',serve:'one off',t:Date.now(),gs:'wait',shot:id});_undo=function(){StatusBook.dropMeal(d,key);Rec.del('shot',d,id)};return ''}
  return ''}
/* a typed time, read as the line box reads one */
function _ftime(s,d){var keep=_sf;_sf={d:d};var t=_stime(s);_sf=keep;return t}
";
    bool fed;
    void Foods()
    {
        Stat(""); if (fed) return; fed = true;
        var q = new List<string[]>(); rules.Run(FOODS); if (!wide) Ask(null, q, "meal", ""); if (q.Count > 0) rules.Feed(rows, q);
    }
    /* UI.amount reads a figure in whatever unit it was typed in. ui.js needs a
       page, so only that part of it is run, as icons.js is read. */
    static string Units()
    {
        string s = File.ReadAllText(System.IO.Path.Combine(Native.Shared, "ui.js"), Encoding.UTF8); int a = s.IndexOf("\n  UNITS: {"), b = s.IndexOf("\n  isNumberBox(");
        return a < 0 || b < a ? "" : "StatusBook.hooks.amount=(function(){var UI={" + s.Substring(a, b - a) + "};return function(t,u){return UI.amount(t,u)}})();";
    }
    public string FoodView(string day) { Foods(); Stat(day); return rules.Call("_food", day).ToString(); }
    public string FoodCall(string fn, params object[] a) { Foods(); return rules.Call(fn, a).ToString(); }
    public string FoodDo(string day, string json) { Foods(); Stat(day); return Run("_fact", json); }
}

partial class Board
{
    /* a row he types into. `key` is the meal's, or "" while it is not one yet. */
    class FRow { public string id, key = "", name = ""; public string[] v = { "", "", "", "" }; public bool half, busy; public Border at; public TextBox[] box; public TextBlock hint; public bool Empty { get { return name.Trim() == "" && v.All(x => x.Trim() == ""); } } }
    class FCell { public FRow row; public int col; }
    static readonly string[] FCOLS = { "Protein", "Carbs", "Fat", "Cals" };
    readonly List<FRow> fNew = new List<FRow>(); string fDay = "", fGo = ""; int fSeq; bool fDrawing, fHeld; Popup fPop; Bag fNow;

    void FAct(Action<Bag> then, params object[] a)
    {
        string d = sDay;
        brain.Do(() =>
        {
            string r = brain.FoodDo(d, Bag.Write(a));
            Dispatcher.BeginInvoke(new Action(() =>
            {
                stale = true; Bag b = Bag.Read(r == "" ? "{}" : r);
                if (b.Has("say")) Undo(b.W("say"), !b.B("quiet")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
                if (then != null) then(b);
                if (sOn) StatAgain();
            }));
        });
    }
    void FAsk(Action<Bag> then, string fn, params object[] a) { brain.Do(() => { string s = brain.FoodCall(fn, a); Dispatcher.BeginInvoke(new Action(() => then(Bag.Read(s == "" ? "{}" : s)))); }); }

    /* ── the screen: the day's totals at the left, the table at the right ── */
    FrameworkElement FoodSum()
    {
        var all = new StackPanel(); var t = Paint.Say("", 38, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold);
        t.Inlines.Add(new Run(fNow.S("left"))); t.Inlines.Add(new Run("/") { Foreground = Look.Brush("--text-muted"), FontWeight = FontWeights.Normal }); t.Inlines.Add(new Run(fNow.S("of")));
        if (fNow.B("over")) foreach (Inline n in t.Inlines) n.TextDecorations = new TextDecorationCollection { new TextDecoration(TextDecorationLocation.Underline, new Pen(Look.Brush("--warn"), 3), 4, TextDecorationUnit.Pixel, TextDecorationUnit.Pixel) };
        t.Inlines.Add(new Run(" left") { FontSize = 14, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--text-muted") });
        all.Children.Add(new Viewbox { Child = t, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(0, 0, 0, 16) });
        var g = new UniformGrid { Rows = 1, Margin = new Thickness(0, 0, -12, 0) }; int i = 0;
        foreach (Bag m in fNow.L("macros"))
        {
            i++; var s = new StackPanel { Margin = new Thickness(0, 0, 12, 0) }; s.Children.Add(Paint.Say(m.S("label"), 14, Look.Brush("--text-1"), null, FontWeights.SemiBold)); s.Children.Add(Paint.Trim(Paint.Say(m.S("say"), 12, Look.Brush("--text-2"), Paint.Mono)));
            double p = Math.Max(0, Math.Min(1, m.N("pct") / 100)); var b = new Grid { Height = 6, Margin = new Thickness(0, 6, 0, 0) }; b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(p, GridUnitType.Star) }); b.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1 - p, GridUnitType.Star) });
            var track = new Border { Background = Look.Brush("--surface-3"), CornerRadius = new CornerRadius(3) }; SetColumnSpan(track, 2); b.Children.Add(track); b.Children.Add(new Border { Background = Look.Brush(m.B("over") ? "--warn" : "--data-" + (i + 1)), CornerRadius = new CornerRadius(3) });
            if (!m.B("on")) b.Opacity = .5; s.Children.Add(b); g.Children.Add(s);
        }
        all.Children.Add(g); var note = Paint.Wrap(Paint.Say(fNow.S("note"), 12, Look.Brush("--text-2")), 18); note.Margin = new Thickness(0, 16, 0, 0); all.Children.Add(note);
        return WithAdd(SCard(all), fNow.N("due") > 0);
    }
    static ColumnDefinition Wide(double w) { return new ColumnDefinition { Width = new GridLength(w) }; }
    static Grid FGrid() { var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition()); for (int i = 0; i < 4; i++) g.ColumnDefinitions.Add(Wide(76)); g.ColumnDefinitions.Add(Wide(44)); return g; }
    static TextBlock Figure(string s, string colour) { var t = Paint.Say(s, 14, Look.Brush(colour), Paint.Mono); t.HorizontalAlignment = HorizontalAlignment.Right; t.Margin = new Thickness(0, 0, 12, 0); return t; }
    FrameworkElement FoodLog()
    {
        var all = new StackPanel(); var h = FGrid(); h.Height = 44;
        var nm = Paint.Say("Item", 14, Look.Brush("--text-2"), Look.Display, FontWeights.Bold); if (fNow.S("price") != "") nm.Inlines.Add(new Run("  " + fNow.S("price")) { FontSize = 12, FontWeight = FontWeights.Normal, FontFamily = Look.Body }); nm.Margin = new Thickness(12, 0, 0, 0); h.Children.Add(nm);
        for (int i = 0; i < 4; i++) { var t = Paint.Say(FCOLS[i], 12, Look.Brush("--text-2")); t.HorizontalAlignment = HorizontalAlignment.Right; t.Margin = new Thickness(0, 0, 12, 0); SetColumn(t, i + 1); h.Children.Add(t); }
        var cam = Press(Look.Icon("photo", 18, Look.Brush("--text-2")), "Log food from a photo", FoodPhoto); cam.Width = cam.Height = 44; SetColumn(cam, 5); h.Children.Add(cam); all.Children.Add(h);
        var rows = fNow.L("rows"); foreach (Bag x in rows) all.Children.Add(x.B("locked") ? LockedRow(x) : TypedRow(new FRow { id = x.S("k"), key = x.S("k"), name = x.S("name"), v = x.W("v").ToArray() }, x));
        int filled = fNew.Count(r => !r.Empty); while (fNew.Count - filled < Math.Max(5 - rows.Count - filled, 1)) fNew.Add(new FRow { id = "new" + ++fSeq });
        while (fNew.Count - filled > Math.Max(5 - rows.Count - filled, 1)) { int at = fNew.FindLastIndex(r => r.Empty && r.id != fGo); if (at < 0) break; fNew.RemoveAt(at); }
        foreach (FRow r in fNew.OrderBy(r => r.Empty ? 1 : 0).ToList()) all.Children.Add(TypedRow(r, null));
        var foot = new DockPanel { Margin = new Thickness(0, 16, 0, 0) }; int un = (int)fNow.N("un");
        var more = Press(Look.Icon("add", 14, Look.Brush("--text-1")), "One more meal not logged", () => FAct(null, "un", sDay, 1)); var less = Press(Look.Icon("minus", 14, Look.Brush("--text-1")), "One fewer meal not logged", () => FAct(null, "un", sDay, -1)); less.IsEnabled = un > 0; less.Opacity = un > 0 ? 1 : .35;
        foreach (Button b in new[] { more, less }) { b.Width = b.Height = 44; b.ToolTip = null; b.Background = Look.Brush("--surface-2"); DockPanel.SetDock(b, Dock.Right); }
        var count = Paint.Say(un.ToString(), 16, Look.Brush(un > 0 ? "--accent" : "--text-1"), Paint.Mono); count.Width = 36; count.TextAlignment = TextAlignment.Center; DockPanel.SetDock(count, Dock.Right); var says = Paint.Say("Not logged", 14, Look.Brush(un > 0 ? "--accent" : "--text-2")); says.Margin = new Thickness(16, 0, 12, 0); DockPanel.SetDock(says, Dock.Right);
        foot.Children.Add(more); foot.Children.Add(count); foot.Children.Add(less); foot.Children.Add(says); var go = Goes("LOG FOOD", PickBox); go.ToolTip = null; foot.Children.Add(go); all.Children.Add(foot);
        return SCard(all);
    }
    /* the grey line under a meal: how much, and when at its end */
    void Under(Grid g, Bag x)
    {
        g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); var marks = x.L("marks"); if (marks.Count == 0 && x.S("when") == "") return;
        var p = new DockPanel { LastChildFill = true, Margin = new Thickness(12, -6, 12, 8) }; var w = Paint.Say(x.S("when"), 12, Look.Brush("--text-muted")); w.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(w, Dock.Right); p.Children.Add(w);
        var t = Paint.Trim(Paint.Say("", 12, Look.Brush("--text-muted"))); foreach (Bag m in marks) { if (t.Inlines.Count > 0) t.Inlines.Add(new Run(" · ")); var r = new Run(m.S("t")); if (m.B("guess")) r.Foreground = Look.Brush("--accent"); t.Inlines.Add(r); } p.Children.Add(t);
        SetRow(p, 1); SetColumnSpan(p, 6); g.Children.Add(p);
    }
    Button Dots(string name, Action menu) { var b = Press(Look.Icon("more", 16, Look.Brush("--text-muted")), "More for " + name, menu); b.ToolTip = null; b.Width = b.Height = 44; SetColumn(b, 5); return b; }
    FrameworkElement Holds(Grid g) { return new Border { Child = g, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 0, 0), Background = Brushes.Transparent }; }
    FrameworkElement LockedRow(Bag x)
    {
        string d = sDay, k = x.S("k"); var g = FGrid(); var row = new FRow { id = k, key = k, name = x.S("name"), box = new TextBox[1] };
        var nm = Cell(row, 0, x.S("name"), "Name"); row.box[0] = nm; nm.LostKeyboardFocus += (o, e) => { if (!fDrawing && nm.Text.Trim() != x.S("name")) { if (nm.Text.Trim() == "") nm.Text = x.S("name"); else FAct(null, "name", d, k, nm.Text); } }; g.Children.Add(nm);
        var v = x.W("v"); for (int i = 0; i < 4; i++) { var t = Figure(v[i] == "" ? "-" : v[i], "--text-2"); t.IsHitTestVisible = false; SetColumn(t, i + 1); g.Children.Add(t); }
        Action menu = () => MealMenu(x); g.Children.Add(Dots(x.S("name"), menu)); Under(g, x); var b = (Border)Holds(g); b.Cursor = Cursors.Hand;
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; menu(); }; b.MouseLeftButtonUp += (o, e) => { if (!e.Handled) { e.Handled = true; MealBox(k); } };
        b.MouseEnter += (o, e) => b.Background = Look.Brush("--surface-2"); b.MouseLeave += (o, e) => b.Background = Brushes.Transparent; return b;
    }
    void MealMenu(Bag x)
    {
        string d = sDay, k = x.S("k"), fid = x.S("fid"); var l = new List<object> { Item("Edit in full", () => MealBox(k)) };
        if (fid != "") l.Add(Item("Edit " + x.S("food"), () => FoodBox(fid, ""))); if (x.B("own") && x.S("name") != "") l.Add(Item("Save to foods", () => FAct(null, "keep", d, k)));
        l.Add(new Separator()); var del = Item("Delete", () => FAct(null, "del", d, k)); del.Foreground = Look.Brush("--danger"); l.Add(del); Drop(null, l.ToArray());
    }
    TextBox Cell(FRow r, int col, string text, string says)
    {
        var t = OneLine(text, says); t.FontSize = col == 0 ? 16 : 14; t.MinHeight = 20; t.Padding = new Thickness(12, 0, 12, 0); t.Height = 44; t.VerticalContentAlignment = VerticalAlignment.Center; t.Tag = new FCell { row = r, col = col }; if (col > 0) { t.FontFamily = Paint.Mono; t.TextAlignment = TextAlignment.Right; t.GotKeyboardFocus += (o, e) => { if (!fDrawing) t.SelectAll(); }; }
        t.PreviewKeyDown += (o, e) => { if (col == 0 && Steer(e.Key)) e.Handled = true; else if (e.Key == Key.Enter) { e.Handled = true; Next(r, col); } }; SetColumn(t, col); return t;
    }
    static FCell Caret() { var t = Keyboard.FocusedElement as TextBox; return t == null ? null : t.Tag as FCell; }
    /* Enter goes along the row, then to the next row's name */
    void Next(FRow r, int col)
    {
        if (r.box.Length > col + 1) { r.box[col + 1].Focus(); return; }
        bool past = false; foreach (TextBox t in Boxes(sBody)) { var c = t.Tag as FCell; if (c == null) continue; if (c.row == r) past = true; else if (past && c.col == 0) { t.Focus(); return; } }
        Focus();
    }
    static IEnumerable<TextBox> Boxes(DependencyObject o) { for (int i = 0; i < VisualTreeHelper.GetChildrenCount(o); i++) { var c = VisualTreeHelper.GetChild(o, i); var t = c as TextBox; if (t != null) yield return t; else foreach (TextBox x in Boxes(c)) yield return x; } }
    FrameworkElement TypedRow(FRow r, Bag x)
    {
        string d = sDay, name0 = r.name; string[] v0 = (string[])r.v.Clone(); var g = FGrid(); r.box = new TextBox[5];
        var nm = Cell(r, 0, r.name, "Name"); r.box[0] = nm; g.Children.Add(nm);
        var ghost = Paint.Say("+ add food", 16, Look.Brush("--text-muted")); ghost.Margin = new Thickness(14, 0, 0, 0); ghost.IsHitTestVisible = false; if (x == null) { ghost.Visibility = r.name == "" ? Visibility.Visible : Visibility.Collapsed; g.Children.Add(ghost); }
        var hint = Figure(x == null ? "" : x.S("hint"), "--text-muted"); hint.IsHitTestVisible = false; hint.Visibility = r.v[3] == "" ? Visibility.Visible : Visibility.Collapsed; SetColumn(hint, 4); r.hint = hint; if (x != null && x.S("gs") == "wait") hint.Text = "\u2026";
        for (int i = 0; i < 4; i++) { int n = i; var t = Cell(r, i + 1, r.v[i], FCOLS[i]); r.box[i + 1] = t; g.Children.Add(t); t.TextChanged += (o, e) => { r.v[n] = t.Text; hint.Visibility = r.box[4].Text == "" ? Visibility.Visible : Visibility.Collapsed; if (n < 3) FAsk(h => hint.Text = h.S("k"), "_fhint", r.box[1].Text, r.box[2].Text, r.box[3].Text); Grow(r); }; }
        g.Children.Add(hint);
        nm.TextChanged += (o, e) => { r.name = nm.Text; ghost.Visibility = nm.Text == "" ? Visibility.Visible : Visibility.Collapsed; if (x == null && nm.IsKeyboardFocused) Suggest(r); Grow(r); };
        if (x == null)
        {
            nm.GotKeyboardFocus += (o, e) => { if (!fDrawing) Suggest(r); };
            nm.LostKeyboardFocus += (o, e) => { Hush(); string s = nm.Text; if (!fDrawing && !r.busy && s.Trim() != "" && r.v.All(q => q == "")) FAsk(o_ => { var v = o_.W("v"); if (v.Count == 4 && !r.busy && r.name == s && r.v.All(q => q == "")) Fill(r, v); }, "_fnamed", s); };
        }
        else { g.Children.Add(Dots(r.name, () => MealMenu(x))); Under(g, x); }
        var b = (Border)Holds(g); r.at = b; if (r.half) { b.BorderBrush = Look.Brush("--warn"); b.ToolTip = "Add a name to log it"; }
        if (x != null) b.MouseRightButtonUp += (o, e) => { e.Handled = true; MealMenu(x); };
        b.LostKeyboardFocus += (o, e) => { if (!fDrawing) Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(() => { var c = Caret(); if (c != null && c.row == r || r.busy || fDrawing || !sOn || sTab != "food" || sDay != d) return; if (x != null ? r.name == name0 && r.v.SequenceEqual(v0) : r.Empty && !r.half) { if (fHeld && Caret() == null) StatAgain(); return; } Commit(r, d); })); };
        return b;
    }
    void Fill(FRow r, List<string> v) { for (int i = 0; i < 4; i++) r.box[i + 1].Text = v[i]; }
    /* typed into the last empty row: another waits under it */
    void Grow(FRow r) { if (r.key != "" || fDrawing || r.Empty || fNew.Any(q => q.Empty)) return; var n = new FRow { id = "new" + ++fSeq }; fNew.Add(n); var p = r.at.Parent as Panel; if (p != null) p.Children.Insert(p.Children.Count - 1, TypedRow(n, null)); }
    void Commit(FRow r, string d)
    {
        r.busy = true; bool was = r.key != "";
        FAct(b => { r.busy = false; string s = b.S("as"); r.half = s == "half"; if (!was && s != "half") fNew.Remove(r); sSaid = ""; }, "typed", d, r.key, r.name, r.v);
    }
    /* ── what he might mean, under the name ── */
    void Hush() { if (fPop != null) fPop.IsOpen = false; fPop = null; fAsk++; fPicks.Clear(); fSel = -1; }
    readonly List<KeyValuePair<Button, Action>> fPicks = new List<KeyValuePair<Button, Action>>(); int fSel = -1;
    /* down and up light one of them, Enter takes the lit one, Escape puts them away */
    bool Steer(Key k)
    {
        if (fPop == null || fPicks.Count == 0) return false; if (k == Key.Escape) { Hush(); return true; } if (k == Key.Enter) { if (fSel < 0) return false; fPicks[fSel].Value(); return true; }
        if (k != Key.Down && k != Key.Up) return false; fSel = k == Key.Down ? Math.Min(fSel + 1, fPicks.Count - 1) : Math.Max(fSel - 1, -1);
        for (int i = 0; i < fPicks.Count; i++) if (i == fSel) fPicks[i].Key.Background = Look.Brush("--border-strong"); else fPicks[i].Key.ClearValue(Control.BackgroundProperty); return true;
    }
    int fAsk;
    void Suggest(FRow r)
    {
        int n = ++fAsk;
        FAsk(s =>
        {
            if (n != fAsk || !r.box[0].IsKeyboardFocused) return; if (fPop != null) fPop.IsOpen = false; fPop = null; fPicks.Clear(); fSel = -1;
            var all = new StackPanel { Width = 380, Margin = new Thickness(4) };
            Action<string, string, string, Action, Action> put = (name, tag, say, go, menu) =>
            {
                var p = new DockPanel(); var q = Paint.Say(say, 12, Look.Brush("--text-2")); q.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(q, Dock.Right); p.Children.Add(q); var t = Paint.Trim(Paint.Say(name, 14, Look.Brush("--text-1"))); if (tag != "") t.Inlines.Add(new Run("  " + tag) { FontSize = 12, Foreground = Look.Brush("--text-muted") }); p.Children.Add(t);
                var b = Press(p, name, go); b.ToolTip = null; b.Focusable = false; b.Height = 44; b.Padding = new Thickness(8, 0, 8, 0); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; if (menu != null) b.MouseRightButtonUp += (o, e) => { e.Handled = true; menu(); }; all.Children.Add(b); fPicks.Add(new KeyValuePair<Button, Action>(b, go));
            };
            foreach (Bag x in s.L("foods")) { string id = x.S("id"), nm = x.S("name"); put(nm, x.S("brand"), x.S("say"), () => { Hush(); Clear(r); AmountBox(id); }, () => FoodMenu(id, nm, null)); }
            foreach (Bag x in s.L("past")) { Bag o = x; put(o.S("name"), o.S("n") + "× before", o.S("say"), () => { r.box[0].Text = o.S("name"); Hush(); Fill(r, o.W("v")); r.box[1].Focus(); }, null); }
            if (all.Children.Count == 0) return;
            fPop = new Popup { PlacementTarget = r.at, Placement = PlacementMode.Bottom, StaysOpen = true, AllowsTransparency = true, Focusable = false, Child = new Border { Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6), Child = all, Resources = Resources, UseLayoutRounding = true } };
            TextElement.SetFontFamily(fPop.Child, Look.Body); fPop.IsOpen = true;
        }, "_ffind", r.box[0].Text, 5, 3);
    }
    void Clear(FRow r) { r.busy = true; foreach (TextBox t in r.box) t.Text = ""; r.busy = false; r.half = false; }
    void FoodMenu(string id, string name, Action after)
    {
        var del = Item("Delete", () => FAct(b => { if (after != null) after(); }, "dropfood", sDay, id)); del.Foreground = Look.Brush("--danger"); Hush(); Drop(null, Item("Edit " + name, () => FoodBox(id, "")), new Separator(), del);
    }
    /* where the caret is, kept over a redraw */
    void FoodDraw(Action draw)
    {
        FCell c = sBody.IsKeyboardFocusWithin ? Caret() : null; TextBox was = c == null ? null : c.row.box[c.col]; string id = c == null ? "" : c.row.id, text = was == null ? "" : was.Text; int a = was == null ? 0 : was.SelectionStart, n = was == null ? 0 : was.SelectionLength; string[] typed = c == null || c.row.box.Length < 5 ? null : c.row.box.Select(t => t.Text).ToArray();
        fDrawing = true; fHeld = false; fGo = id; try { draw(); sBody.UpdateLayout(); } finally { fGo = ""; }
        if (id != "") foreach (TextBox t in Boxes(sBody).ToList()) { var q = t.Tag as FCell; if (q == null || q.row.id != id) continue; if (typed != null && q.row.box.Length == 5 && q.row.box[q.col].Text != typed[q.col]) q.row.box[q.col].Text = typed[q.col]; if (q.col == c.col) { t.Text = text; t.Focus(); t.Select(Math.Min(a, text.Length), Math.Min(n, Math.Max(0, text.Length - a))); } }
        fDrawing = false; if (id != "" && Caret() == null) Focus();
    }

    /* ── a photo of food: shrunk until live sync can carry it, then guessed ── */
    string PickPhoto(string says) { var f = new Microsoft.Win32.OpenFileDialog { Filter = "Pictures|*.jpg;*.jpeg;*.png;*.bmp;*.webp;*.heic", Title = says }; return f.ShowDialog(Window.GetWindow(this)) == true ? f.FileName : null; }
    void FoodPhoto()
    {
        string file = PickPhoto("Photo of food"), d = sDay; if (file == null) return;
        brain.Do(() => { string s = null; try { s = Shrunk(file); } catch (Exception x) { Native.Log("photo: " + x.Message); } Dispatcher.BeginInvoke(new Action(() => { if (s == null) Undo(new List<string> { "That photo could not be read" }, false); else FAct(null, "photo", d, s); })); });
    }
    static string Shrunk(string file)
    {
        var im = new BitmapImage(); im.BeginInit(); im.CacheOption = BitmapCacheOption.OnLoad; im.UriSource = new Uri(file); im.EndInit(); im.Freeze();
        foreach (int[] p in new[] { new[] { 960, 60 }, new[] { 800, 55 }, new[] { 640, 50 }, new[] { 512, 45 }, new[] { 400, 40 } })
        {
            double k = Math.Min(1, p[0] / (double)Math.Max(im.PixelWidth, im.PixelHeight)); var e = new JpegBitmapEncoder { QualityLevel = p[1] }; e.Frames.Add(BitmapFrame.Create(new FormatConvertedBitmap(new TransformedBitmap(im, new ScaleTransform(k, k)), PixelFormats.Bgr24, null, 0)));
            using (var m = new MemoryStream()) { e.Save(m); string s = "data:image/jpeg;base64," + Convert.ToBase64String(m.ToArray()); if (s.Length <= 56000) return s; }
        }
        return null;
    }

    /* ── the boxes ── */
    static FrameworkElement Named(string s, FrameworkElement box) { var p = new StackPanel { Margin = new Thickness(0, 0, 8, 12) }; var l = Paint.Say(s, 12, Look.Brush("--text-2")); l.HorizontalAlignment = HorizontalAlignment.Left; l.Margin = new Thickness(0, 0, 0, 4); p.Children.Add(l); p.Children.Add(box); return p; }
    static Border Quieted(TextBox t) { var b = Framed(t); b.BorderBrush = Look.Brush("--border"); t.GotKeyboardFocus += (o, e) => b.BorderBrush = Look.Brush("--focus"); t.LostKeyboardFocus += (o, e) => b.BorderBrush = Look.Brush("--border"); return b; }
    static TextBlock Note(string s) { var t = Paint.Wrap(Paint.Say(s, 14, Look.Brush("--text-2")), 20); t.Margin = new Thickness(0, 0, 0, 12); return t; }
    /* what may run past the window scrolls; the presses under it stay */
    ScrollViewer Tall(StackPanel in_) { in_.Margin = new Thickness(0, 0, 4, 0); return new ScrollViewer { Content = in_, MaxHeight = Math.Max(240, ActualHeight - 280), VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false }; }
    WrapPanel Choose(IEnumerable<string[]> l, string cur, Action<string> pick)
    {
        var w = new WrapPanel(); Action<string> draw = null; draw = on => { w.Children.Clear(); foreach (string[] x in l) { string v = x[0]; w.Children.Add(Pick(x[1], "", v == on, false, () => { pick(v); draw(v); })); } }; draw(cur); return w;
    }
    static IEnumerable<string[]> Sures(Bag f) { foreach (object o in (System.Collections.IEnumerable)f.Raw("errs")) { var a = ((System.Collections.IEnumerable)o).Cast<object>().ToArray(); yield return new[] { Convert.ToString(a[0], CultureInfo.InvariantCulture), Convert.ToString(a[1]) }; } }
    static IEnumerable<string[]> Paids(Bag f) { yield return new[] { "", "Not now" }; foreach (string s in f.W("accts")) yield return new[] { s, s }; }
    UniformGrid Seg(IEnumerable<string[]> l, string cur, Action<string> pick)
    {
        var g = new UniformGrid { Rows = 1, Background = Look.Brush("--surface-1"), Margin = new Thickness(0, 0, 0, 12) };
        foreach (string[] x in l) { string v = x[0]; bool on = v == cur; var k = Press(Paint.Say(x[1], 14, Look.Brush(on ? "--accent" : "--text-2"), null, FontWeights.Medium), x[1], () => pick(v)); k.ToolTip = null; k.Height = 44; if (on) k.Background = Look.Brush("--surface-3"); g.Children.Add(k); } return g;
    }
    TextBox Small(string text, string says) { var t = OneLine(text, says); t.FontFamily = Paint.Mono; t.GotKeyboardFocus += (o, e) => t.SelectAll(); t.PreviewMouseLeftButtonDown += (o, e) => { if (!t.IsKeyboardFocusWithin) { e.Handled = true; t.Focus(); } }; return t; }

    /* Log food: type a name, then a food he has, once only, or a new food */
    void PickBox()
    {
        Action close; var card = Sheet(Titled("Food"), out close, null); var q = OneLine("", "Food"); card.Children.Add(Framed(q)); var list = new StackPanel { Margin = new Thickness(0, 8, 0, 0) }; card.Children.Add(new ScrollViewer { Content = list, Height = Math.Max(220, Math.Min(440, ActualHeight - 360)), VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false });
        var foot = new StackPanel(); card.Children.Add(foot); int n = 0; string first = ""; Action paint = null;
        paint = () =>
        {
            int me = ++n; string raw = q.Text.Trim();
            FAsk(s =>
            {
                if (me != n) return; list.Children.Clear(); foot.Children.Clear(); first = "";
                foreach (Bag x in s.L("foods"))
                {
                    string id = x.S("id"), nm = x.S("name"); if (first == "") first = id; var p = new DockPanel { Height = 54 }; var ed = Press(Look.Icon("edit", 16, Look.Brush("--text-2")), "Edit " + nm, () => { close(); FoodBox(id, ""); }); ed.Width = ed.Height = 44; DockPanel.SetDock(ed, Dock.Right); p.Children.Add(ed);
                    var w = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; var t = Paint.Trim(Paint.Say(nm, 16, Look.Brush("--text-1"))); if (x.S("brand") != "") t.Inlines.Add(new Run("  " + x.S("brand")) { FontSize = 12, Foreground = Look.Brush("--accent") }); w.Children.Add(t); w.Children.Add(Paint.Trim(Paint.Say(x.S("per") + (x.S("say") == "" ? "" : " · " + x.S("say")), 12, Look.Brush("--text-2"))));
                    var b = Press(w, nm, () => { close(); AmountBox(id); }); b.ToolTip = null; b.Padding = new Thickness(8, 0, 8, 0); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.MouseRightButtonUp += (o, e) => { e.Handled = true; FoodMenu(id, nm, paint); }; p.Children.Add(b); list.Children.Add(p);
                }
                foreach (Bag x in s.L("past")) { string nm = x.S("name"); var w = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; var t = Paint.Trim(Paint.Say(nm, 16, Look.Brush("--text-1"))); t.Inlines.Add(new Run("  " + x.S("n") + "× before") { FontSize = 12, Foreground = Look.Brush("--text-muted") }); w.Children.Add(t); w.Children.Add(Paint.Say((x.S("say") == "" ? "" : x.S("say") + " · ") + "not saved", 12, Look.Brush("--text-2"))); var b = Press(w, nm, () => { close(); OnceBox(nm); }); b.ToolTip = null; b.Height = 54; b.Padding = new Thickness(8, 0, 8, 0); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; list.Children.Add(b); }
                if (list.Children.Count == 0) { var e = Quiet(!s.B("any") ? "No foods saved yet" : "No match"); e.Margin = new Thickness(8, 16, 8, 0); list.Children.Add(e); }
                string word = raw == "" ? "" : raw.Length > 14 ? raw.Substring(0, 13) + "\u2026" : raw;
                foot.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Boxed(word == "" ? "LOG ONCE" : ("LOG " + word + " ONCE").ToUpperInvariant(), "Numbers only, nothing saved to your foods", () => { close(); OnceBox(raw); }), Goes("NEW FOOD", () => { close(); FoodBox("", raw); })));
                var row = (DockPanel)foot.Children[0]; foreach (UIElement u in row.Children) if (u is Button && DockPanel.GetDock(u) == Dock.Left) { DockPanel.SetDock(u, Dock.Right); ((Button)u).Margin = new Thickness(8, 0, 0, 0); }
            }, "_ffind", raw, 40, 12);
        };
        q.TextChanged += (o, e) => paint(); q.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && q.Text.Trim() != "") { e.Handled = true; if (first != "") { close(); AmountBox(first); } else { string s = q.Text.Trim(); close(); OnceBox(s); } } };
        paint(); q.Focus();
    }
    void OnceBox(string name)
    {
        string d = sDay;
        FAsk(p =>
        {
            Action close; bool was = p.S("name") != ""; int n = (int)p.N("n"); var card = Sheet(Titled(was ? p.S("name") : "Log once"), out close, null); if (was) card.Children.Add(Note("Logged " + n + (n == 1 ? " time" : " times") + " before. The numbers are from last time."));
            var nm = OneLine(was ? p.S("name") : name, "Name"); var k = Small(p.S("k"), "Calories"); var pr = Small(p.S("p"), "Protein"); var a = Named("Name", Quieted(nm)); a.Margin = new Thickness(0, 0, 0, 12); card.Children.Add(a);
            var g = new UniformGrid { Columns = 2, Margin = new Thickness(0, 0, -8, 0) }; g.Children.Add(Named("Calories", Quieted(k))); g.Children.Add(Named("Protein, g", Quieted(pr))); card.Children.Add(g);
            Action<int> go = keep => FAct(r => { if (r.B("ok")) close(); }, "once", d, nm.Text, k.Text, pr.Text, keep); foreach (TextBox t in new[] { nm, k, pr }) t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; go(0); } };
            card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), was && n >= 2 ? Boxed("KEEP AS A FOOD", "One press next time", () => go(n)) : null, Goes("LOG", () => go(0)))); (name != "" ? k : nm).Focus();
        }, "_fonce", name);
    }
    /* how much of it: servings, grams, or enough to hit a figure */
    void AmountBox(string id)
    {
        string d = sDay;
        FAsk(f =>
        {
            if (!f.Has("id")) return; Action close; var card = Sheet(Titled(f.S("name")), out close, null); string mode = f.S("mode"), key = f.S("key"), acct = ""; int si = (int)f.N("si"), n = 0; double mult = f.N("mult"), gp = f.N("gp"), err = 0; var serves = f.L("serves");
            var top = new StackPanel(); var said = new DockPanel { LastChildFill = false, Margin = new Thickness(0, 4, 0, 16), MinHeight = 44 }; var sure = new StackPanel(); Action draw = null; TextBox t = null;
            Action say = () => { int me = ++n; FAsk(s => { if (me != n) return; said.Children.Clear(); var r = new StackPanel(); r.Children.Add(Ended(Paint.Say(s.S("kcal"), 16, Look.Brush("--text-1"), Paint.Mono, FontWeights.SemiBold))); r.Children.Add(Ended(Paint.Say(s.S("macros"), 12, Look.Brush("--text-2"), Paint.Mono))); DockPanel.SetDock(r, Dock.Right); said.Children.Add(r); var l = new StackPanel(); l.Children.Add(Paint.Say(s.S("head"), 16, Look.Brush("--text-1"))); l.Children.Add(Paint.Say(s.S("sub") + (s.S("cost") == "" ? "" : " · costs " + s.S("cost")), 12, Look.Brush("--text-2"))); said.Children.Add(l); }, "_fsay", id, mult, key, d); };
            Action save = () => FAct(r => { if (r.B("ok")) close(); }, "amount", d, id, new Dictionary<string, object> { { "mode", mode }, { "si", si }, { "mult", mult }, { "key", key }, { "err", err }, { "acct", acct } });
            Action<string, double, Func<double, double>> box = (v, step, to) =>
            {
                t = OneLine(v, "How much"); var me = t; t.FontSize = 24; t.FontFamily = Paint.Mono; t.TextAlignment = TextAlignment.Center; t.MinHeight = 32; Num(t); Action<double> bump = by => { me.Text = Said(Math.Max(0, (Read(me.Text) ?? 0) + by)); me.CaretIndex = me.Text.Length; };
                t.TextChanged += (o, e) => { mult = Math.Max(0, to(Read(me.Text) ?? 0)); say(); }; t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } if (e.Key == Key.Up || e.Key == Key.Down) { e.Handled = true; bump(e.Key == Key.Up ? step : -step); } };
                var line = new DockPanel { Margin = new Thickness(0, 0, 0, 8) }; var less = Pick("\u2212", "", false, false, () => bump(-step)); var more = Pick("+", "", false, false, () => bump(step)); AutomationProperties.SetName(less, "Less"); AutomationProperties.SetName(more, "More"); less.Height = more.Height = 54; less.Margin = new Thickness(0, 0, 8, 0); more.Margin = new Thickness(8, 0, 0, 0); DockPanel.SetDock(less, Dock.Left); DockPanel.SetDock(more, Dock.Right); line.Children.Add(less); line.Children.Add(more); line.Children.Add(Framed(t)); top.Children.Add(line);
            };
            draw = () =>
            {
                top.Children.Clear(); var m = new List<string[]> { new[] { "serve", "Servings" } }; if (gp > 0) m.Add(new[] { "grams", f.S("gw") == "ml" ? "ml" : "Grams" }); m.Add(new[] { "hit", "To hit" }); top.Children.Add(Seg(m, mode, v => { mode = v; draw(); })); sure.Visibility = mode == "hit" ? Visibility.Collapsed : Visibility.Visible;
                if (mode == "serve")
                {
                    double per = serves[si].N("mult"); top.Children.Add(Choose(serves.Select((s, i) => new[] { i.ToString(), s.S("label") }), si.ToString(), v => { double many = Read(t.Text) ?? 1; si = int.Parse(v); mult = serves[si].N("mult") * (many > 0 ? many : 1); Dispatcher.BeginInvoke(draw); }));
                    box(Said(Math.Round(mult / per, 1)), .5, v => v * per);
                }
                else if (mode == "grams")
                {
                    box(Said(Math.Round(mult * gp)), 10, v => v / gp); var w = new WrapPanel(); foreach (int v in new[] { 50, 100, 150, 200, 250, 500 }) { string s = v.ToString(); w.Children.Add(Pick(s, "", false, false, () => t.Text = s)); } top.Children.Add(w);
                }
                else
                {
                    top.Children.Add(Seg(((System.Collections.IEnumerable)f.Raw("hits")).Cast<object>().Select(o => ((System.Collections.IEnumerable)o).Cast<object>().Select(Convert.ToString).ToArray()), key, v => { key = v; draw(); })); string k = key;
                    FAsk(h => { if (mode != "hit" || key != k) return; double per = h.N("per"); if (per <= 0) { top.Children.Add(Note(h.S("none"))); mult = 0; say(); return; } mult = h.N("start") / per; box(h.S("start"), h.N("step"), v => v / per); top.Children.Add(Note(h.S("note"))); say(); }, "_fhit", id, key, d);
                }
                say();
            };
            card.Children.Add(top); card.Children.Add(said); sure.Children.Add(Named("How sure", Choose(Sures(f), "0", v => err = double.Parse(v, CultureInfo.InvariantCulture)))); card.Children.Add(sure); if (f.B("price")) card.Children.Add(Named("Paid from, if you paid just now", Choose(Paids(f), "", v => acct = v)));
            draw(); card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("LOG", save)));
        }, "_famt", id, d);
    }
    static TextBlock Ended(TextBlock t) { t.HorizontalAlignment = HorizontalAlignment.Right; return t; }
    /* figures in columns: each box as typed, with its unit beside its name */
    UniformGrid Figures(IEnumerable<Bag> l, Dictionary<string, TextBox> into, int cols)
    {
        var g = new UniformGrid { Columns = cols, Margin = new Thickness(0, 0, -8, 0) };
        foreach (Bag x in l) { string u = x.S("unit"); var t = Small(x.S("v"), x.S("label")); into[x.S("k")] = t; t.LostKeyboardFocus += (o, e) => Tidy(t, () => u); var n = (FrameworkElement)Named(x.S("label") + (u == "" ? "" : ", " + u), Quieted(t)); g.Children.Add(n); } return g;
    }
    /* 1000mg typed in a gram box reads 1 once it is left */
    void Tidy(TextBox t, Func<string> unit) { string s = t.Text; if (s.Trim() == "" || Read(s) != null && !s.Contains(",")) return; FAsk(r => { if (r.S("v") != "" && t.Text == s) t.Text = r.S("v"); }, "_famount", s, unit()); }
    void KcalHint(Dictionary<string, TextBox> b)
    {
        var frame = b["kcal"].Parent as Border; var g = new Grid(); frame.Child = null; g.Children.Add(b["kcal"]); var h = Paint.Say("", 16, Look.Brush("--text-muted"), Paint.Mono); h.IsHitTestVisible = false; h.Margin = new Thickness(2, 0, 0, 0); g.Children.Add(h); frame.Child = g;
        Action set = () => { h.Visibility = b["kcal"].Text == "" ? Visibility.Visible : Visibility.Collapsed; FAsk(r => h.Text = r.S("k"), "_fhint", b["p"].Text, b["c"].Text, b["f"].Text); }; foreach (string k in new[] { "p", "c", "f", "kcal" }) b[k].TextChanged += (o, e) => set(); set();
    }
    /* one meal in full */
    void MealBox(string k)
    {
        string d = sDay;
        FAsk(f =>
        {
            if (!f.Has("key")) return; Action close; var card = Sheet(Titled(f.S("name") == "" ? "Meal" : f.S("name")), out close, null); card.Width = 560; var in_ = new StackPanel(); var b = new Dictionary<string, TextBox>(); string day = d, acct = f.S("acct"), err = f.S("err"); bool locked = f.B("locked");
            if (locked && f.S("fid") != "") { string fid = f.S("fid"); var e = Boxed("", "Edit " + f.S("food"), () => { close(); FoodBox(fid, ""); }); e.Content = Paint.Say("This meal only. Edit " + f.S("food") + " itself", 14, Look.Brush("--text-2")); e.ToolTip = null; e.Margin = new Thickness(0, 0, 8, 12); in_.Children.Add(e); }
            var nm = OneLine(f.S("name"), "Name"); in_.Children.Add(Named("Name", Quieted(nm)));
            var g0 = new UniformGrid { Columns = 2, Margin = new Thickness(0, 0, -8, 0) }; Button db = null; Func<string, string> dn = s => D(s).ToString("ddd d MMM", CultureInfo.InvariantCulture); db = Boxed("", "Day", () => DateMenu(db, day, v => { string to = Convert.ToString(v["due"]); if (to != "") { day = to; db.Content = Paint.Say(dn(day), 16, Look.Brush("--text-1")); } })); db.Content = Paint.Say(dn(day), 16, Look.Brush("--text-1")); db.ToolTip = null; db.Height = 46; db.HorizontalContentAlignment = HorizontalAlignment.Left;
            g0.Children.Add(Named("Day", db)); var at = OneLine(f.S("at"), "Time eaten"); g0.Children.Add(Named("Time eaten", Quieted(at))); in_.Children.Add(g0);
            TextBox amt = null, gr = null; double amt0 = f.N("amt"), g0g = f.N("grams"); var mine = new HashSet<string>(); bool follow = false;
            Action<double> moved = by => { follow = true; foreach (Bag x in f.L("first").Concat(f.L("rest")).Concat(new[] { f.O("price") })) { string n = x.S("k"); if (mine.Contains(n) || x.S("v") == "") continue; double v = x.N("raw") * by; b[n].Text = n == "kcal" ? Math.Round(v).ToString("0", CultureInfo.InvariantCulture) : Math.Round(v, 3).ToString("0.###", CultureInfo.InvariantCulture); } follow = false; };
            if (amt0 > 0)
            {
                var ga = new UniformGrid { Columns = 2, Margin = new Thickness(0, 0, -8, 0) }; amt = Small(f.S("amtSaid"), "Amount"); ga.Children.Add(Named("Amount" + (f.S("unit") == "" ? "" : ", " + f.S("unit")), Quieted(amt))); bool pair = false;
                if (g0g > 0) { gr = Small(Math.Round(g0g).ToString(CultureInfo.InvariantCulture), "Grams"); ga.Children.Add(Named(f.S("gu") == "ml" ? "ml" : "Grams", Quieted(gr))); gr.TextChanged += (o, e) => { double? v = Read(gr.Text); if (pair || v == null || v < 0) return; pair = true; amt.Text = Said(Math.Round(amt0 * v.Value / g0g, 1)); pair = false; moved(v.Value / g0g); }; }
                amt.TextChanged += (o, e) => { double? v = Read(amt.Text); if (pair || v == null || v < 0) return; if (gr != null) { pair = true; gr.Text = Math.Round(g0g * v.Value / amt0).ToString(CultureInfo.InvariantCulture); pair = false; } moved(v.Value / amt0); }; in_.Children.Add(ga);
            }
            in_.Children.Add(Figures(f.L("first"), b, 4)); KcalHint(b); bool any = f.L("rest").Any(x => x.S("v") != ""); var rest = Figures(f.L("rest"), b, 4); rest.Visibility = any ? Visibility.Visible : Visibility.Collapsed; Button fold = null; fold = Fold("The rest of the label", any, () => rest.Visibility = rest.Visibility == Visibility.Visible ? Visibility.Collapsed : Visibility.Visible); fold.Margin = new Thickness(0, 0, 8, 8); in_.Children.Add(fold); in_.Children.Add(rest);
            in_.Children.Add(Figures(new[] { f.O("price") }, b, 4)); in_.Children.Add(Named("How sure", Choose(Sures(f), err == "" ? "0" : err, v => err = v))); in_.Children.Add(Named("Paid from", Choose(Paids(f), acct, v => acct = v)));
            foreach (var x in b) { string n = x.Key; x.Value.TextChanged += (o, e) => { if (!follow && x.Value.IsKeyboardFocused) mine.Add(n); }; }
            Action save = () => FAct(r => { if (r.B("ok")) close(); }, "meal", d, k, new Dictionary<string, object> { { "name", nm.Text }, { "day", day }, { "at", at.Text }, { "amt", amt == null ? null : amt.Text }, { "err", double.Parse(err == "" ? "0" : err, CultureInfo.InvariantCulture) }, { "acct", acct }, { "vals", b.ToDictionary(x => x.Key, x => (object)x.Value.Text) } });
            in_.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && e.OriginalSource is TextBox) { e.Handled = true; save(); } };
            card.Children.Add(Tall(in_)); var del = Press(Paint.Label("DELETE", 12, .08, Look.Brush("--danger"), true), "Delete", () => { close(); FAct(null, "del", d, k); }); del.Height = 44; del.Padding = new Thickness(16, 0, 16, 0); card.Children.Add(Presses(del, Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); var go = amt ?? nm; go.Loaded += (o, e) => { go.Focus(); go.SelectAll(); };
        }, "_fone", d, k);
    }
    /* the food itself: the label as printed, then his own servings of it */
    void FoodBox(string id, string name)
    {
        FAsk(f =>
        {
            if (!f.Has("per")) return; bool fresh = f.B("isNew"); Action close; var card = Sheet(fresh ? "NEW FOOD" : "EDIT FOOD", out close, null); card.Width = 560; var in_ = new StackPanel(); var b = new Dictionary<string, TextBox>(); string per = f.S("per"), wunit = f.S("wunit"), star = f.S("star"), cat = f.S("cat");
            var nm = OneLine(f.S("name"), "Name"); in_.Children.Add(Named("Name", Quieted(nm))); var brand = OneLine(f.S("brand"), "Brand or place"); in_.Children.Add(Named("Brand or place", Quieted(brand)));
            in_.Children.Add(Named("Group", Choose(new[] { new[] { "", "None" } }.Concat(f.W("groups").Select(s => new[] { s, s })), cat, v => cat = v)));
            var amt = Small(f.S("amt"), "Amount"); var unit = OneLine(f.S("unit"), "Unit"); var wt = Small(f.S("wt"), "One weighs, g"); var how = new StackPanel(); in_.Children.Add(how); var serves = f.L("serves").Select(s => new KeyValuePair<string, double>(s.S("label"), s.N("mult"))).ToList(); var own = new StackPanel { Margin = new Thickness(0, 0, 8, 0) }; var gram = Small(f.S("g"), "Set weight");
            Func<string> unitOf = () => per == "w" ? wunit : unit.Text.Trim() == "" ? "serving" : unit.Text.Trim(); Action draw = null, mine = null; Func<TextBox, FrameworkElement> free = t => { var p = t.Parent as Border; if (p != null) p.Child = null; return Quieted(t); };
            draw = () =>
            {
                how.Children.Clear(); how.Children.Add(Seg(new[] { new[] { "w", "By weight" }, new[] { "u", "Per unit" } }, per, v => { if (v == per) return; per = v; if (v == "w" && (Read(amt.Text) ?? 1) == 1) amt.Text = "100"; if (v == "u" && Read(amt.Text) == 100) amt.Text = "1"; draw(); mine(); }));
                var g = new UniformGrid { Columns = per == "w" ? 2 : 3, Margin = new Thickness(0, 0, -8, 0) }; g.Children.Add(Named("Amount", free(amt))); if (per == "w") g.Children.Add(Named("In", Choose(new[] { new[] { "g", "Grams" }, new[] { "ml", "ml" } }, wunit, v => { wunit = v; mine(); }))); else { g.Children.Add(Named("Unit", free(unit))); g.Children.Add(Named("One weighs, g", free(wt))); } how.Children.Add(g);
            };
            in_.Children.Add(Figures(f.L("first").Concat(new[] { f.O("price") }), b, 3)); KcalHint(b); bool any = f.L("rest").Any(x => x.S("v") != ""); var rest = Figures(f.L("rest"), b, 4); rest.Visibility = any ? Visibility.Visible : Visibility.Collapsed; var fold = Fold("The rest of the label", any, () => rest.Visibility = rest.Visibility == Visibility.Visible ? Visibility.Collapsed : Visibility.Visible); fold.Margin = new Thickness(0, 0, 8, 8); in_.Children.Add(fold); in_.Children.Add(rest);
            mine = () =>
            {
                own.Children.Clear(); own.Children.Add(Paint.Say("Your servings", 14, Look.Brush("--text-1"), null, FontWeights.SemiBold)); double one = Read(amt.Text) ?? 1; if (one <= 0) one = 1;
                for (int i = 0; i < serves.Count; i++) { int at = i; var p = new DockPanel { Height = 44, LastChildFill = false }; var x = Press(Look.Icon("close", 14, Look.Brush("--text-2")), "Remove " + serves[i].Key, () => { if (star == "s" + serves[at].Key) star = ""; serves.RemoveAt(at); mine(); }); x.Width = x.Height = 44; DockPanel.SetDock(x, Dock.Right); p.Children.Add(x); p.Children.Add(Paint.Say(serves[i].Key, 16, Look.Brush("--text-1"))); var s = Paint.Say(Said(Math.Round(serves[i].Value * one, 1)) + " " + unitOf(), 12, Look.Brush("--text-2")); s.Margin = new Thickness(12, 0, 0, 0); p.Children.Add(s); own.Children.Add(p); }
                var g = new DockPanel { Margin = new Thickness(0, 8, 0, 16) }; var sn = OneLine("", "Serving name"); var sa = Small("", "Serving amount"); Action put = () => { double? a = Read(sa.Text), z = Read(amt.Text); if (sn.Text.Trim() == "" || a == null || a <= 0 || z == null || z <= 0) { Undo(new List<string> { "Needs a name and an amount" }, false); return; } serves.Add(new KeyValuePair<string, double>(sn.Text.Trim(), a.Value / z.Value)); mine(); }; foreach (TextBox t in new[] { sn, sa }) t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; put(); } };
                var add = Boxed("ADD", "Add serving", put); add.ToolTip = null; add.VerticalAlignment = VerticalAlignment.Bottom; add.Margin = new Thickness(0, 0, 0, 12); DockPanel.SetDock(add, Dock.Right); g.Children.Add(add); var two = new UniformGrid { Columns = 2 }; two.Children.Add(Named("Serving", Quieted(sn))); two.Children.Add(Named("How much, " + unitOf(), Quieted(sa))); g.Children.Add(two); own.Children.Add(g);
                var l = new List<string[]> { new[] { "", "Last logged" }, new[] { "s", "Label serving" } }; l.AddRange(serves.Select(s => new[] { "s" + s.Key, s.Key })); bool grams = per == "w" || (Read(wt.Text) ?? 0) > 0; if (grams) l.Add(new[] { "g", "A set weight" }); own.Children.Add(Named("Opens on", Choose(l, star, v => { star = v; Dispatcher.BeginInvoke(mine); }))); if (grams && star == "g") own.Children.Add(Named("Set weight, " + (unitOf() == "ml" ? "ml" : "g"), free(gram)));
            };
            draw(); mine(); in_.Children.Add(own);
            Action save = () => FAct(r =>
            {
                if (!r.B("ok")) return; close(); if (fresh) { AmountBox(r.S("id")); return; } int n = (int)r.N("n"); if (n == 0) return; Action shut; var ask = Sheet("UPDATE " + n + (n == 1 ? " LOGGED SERVING?" : " LOGGED SERVINGS?"), out shut, null); ask.Children.Add(Note("Each keeps the amount you ate, recalculated from the corrected " + r.S("name") + ".")); ask.Children.Add(Presses(Boxed("LEAVE THEM", "Leave them", shut), Goes("UPDATE", () => { shut(); FAct(null, "recost", sDay); })));
            }, "food", sDay, new Dictionary<string, object> { { "name", nm.Text }, { "brand", brand.Text }, { "cat", cat }, { "per", per }, { "unit", unitOf() }, { "wt", wt.Text }, { "vals", b.ToDictionary(x => x.Key, x => (object)x.Value.Text).Concat(new[] { new KeyValuePair<string, object>("amt", amt.Text) }).ToDictionary(x => x.Key, x => x.Value) }, { "serves", serves.Select(s => new Dictionary<string, object> { { "label", s.Key }, { "mult", s.Value } }).ToArray() }, { "star", star }, { "g", gram.Text } });
            card.Children.Add(Tall(in_)); Button del = null; if (!fresh) { del = Press(Paint.Label("DELETE", 12, .08, Look.Brush("--danger"), true), "Delete this food", () => { close(); FAct(null, "dropfood", sDay, id); }); del.Height = 44; del.Padding = new Thickness(16, 0, 16, 0); }
            card.Children.Add(Presses(del, Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); nm.Loaded += (o, e) => { nm.Focus(); nm.CaretIndex = nm.Text.Length; };
        }, "_fedit", id, name);
    }
}
