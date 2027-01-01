/* ══════════════ COACH, native ══════════════
   COACH inside the Main Menu's window, drawn by Windows: the box the clients
   stand in, and beside it the picked client's cards on a board he arranges.
   Programs are CoachProg.cs, the Range print's painter is CoachRange.cs.

   What it says and writes is shared/coach.js, which coach/index.html asks
   too. This file only draws, and hands over what was pressed. It is the rest
   of `Board` (Board.cs), as Block.cs is.

   Still the page's: a client's own TRAIN, taking in sends and files, and
   sending a program to an account. Each opens the page on that thing.       */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;

partial class Brain
{
    const string COACHES = @"
var CB=CoachBook,_cR={},_cM=[],_cL={},_cLn=0,_cin=0,_cfull=0,_clive=0,_cgiven={},_cord=[],_cRg=null;
/* the first look is six weeks; what is worked out from every row says so until they are in */
(function(){var d=Object.getOwnPropertyDescriptor(Rec,'answered');Object.defineProperty(Rec,'answered',{configurable:true,get:function(){return _cin&&!_cfull?false:d&&d.get?(_cin?true:d.get.call(Rec)):true}})})();
function _cplain(h){return String(h==null?'':h).replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'""').replace(/&amp;/g,'&')}
/* words with some of them bold: every second piece is */
function _cbold(h){return String(h||'').split(/<\/?b>/).map(_cplain)}
Object.assign(CB.ui,{toast:function(h,o){h=String(h).replace(/ for COACH on the PC/,'');if(o&&o.bad)_cR.bad=_cplain(h);else _cR.say=_cbold(h)},undo:function(s,f){_cR.say=_cbold(s);_undo=f},
  train:function(p,o){_cR.go=['coach','train:'+JSON.stringify(Object.assign({pid:p},o||{}))]},forge:function(q){_cR.go=['forge',q]},
  edit:function(p,at){var q=p&&CB.people()[p];_cR.edit={pid:p||'',at:at==null?-1:at,name:q?q.name:'',animal:Creatures.pick(q?q.animal:'pikachu')}},step:function(p){_cR.step=Object.assign({pid:p},CB.stepSay(p))},
  copy:function(t,w){_cR.copy=t;_cR.say=[(w||'Copied')+' to the clipboard']},file:function(k,l,w){_cR.file={text:JSON.stringify(CB.fileOf(k),null,1),name:l||'',why:_cplain(w)}},
  /* a photo is too big for the rows here, so it waits for the page, which keeps photos */
  photosHere:function(){return false},draw:function(){_cR.draw=1},sends:function(n,why){var m=/^(\d+) photo/.exec(why||'');_csends={n:n,photos:m?+m[1]:0,why:(why||'').replace(/ for COACH on the PC/,'')};_cR.draw=1},
  syncPending:function(){return !_clive},cardItems:function(id){
    var l=[],i=_cord.indexOf(id);if(CB.view!='client'||i<0)return l;if(i>0)l.push({label:'Move Up',fn:function(){_cR.move=[id,-1]}});if(i<_cord.length-1)l.push({label:'Move Down',fn:function(){_cR.move=[id,1]}});
    if(CB.opt('board')&&CB.opt('board')[_cbd]||CB.opt('layout')){if(l.length)l.push('-');l.push({label:'Reset Layout',fn:_creset})}return l},
  later:function(f,ms){_cL[++_cLn]=f;(_cR.later||(_cR.later=[])).push([_cLn,ms]);return _cLn},unlater:function(t){delete _cL[t]}});
/* one press: what it changed is written before this returns, and can be taken back */
function _crun(f){_undo=null;_cR={};_cin=1;var P=globalThis.Promise;globalThis.Promise=_P;window.Cloud=_cCloud;try{f();for(var n=0;_pq.length&&n<100000;n++)_pq.shift()();if(_ckeeps&&_cfull&&_clive){_ckeeps=0;CB.keepSoon()}}finally{_cin=0;globalThis.Promise=P;window.Cloud=undefined}if(_undo)_cR.undo=1;return JSON.stringify(_cR)}
/* ── sends, with no page ── the trays of shared/cloud.js through Store.exe's post\ folder.
   coach.js chains promises; here they are kept in a line of their own, so that what each
   one writes is still inside the press that is being kept (Rules.Do). */
var _pq=[],_ckeeps=0;
function _P(f){var me=this;me.s=0;me.l=[];function end(s,v){if(me.s)return;if(s==1&&v&&typeof v.then=='function'){me.s=3;v.then(function(x){me.s=0;end(1,x)},function(e){me.s=0;end(2,e)});return}me.s=s;me.v=v;me.l.splice(0).forEach(me.go)}
  me.go=function(w){_pq.push(function(){var h=w[me.s-1];try{if(typeof h!='function'){(me.s==1?w[2]:w[3])(me.v);return}w[2](h(me.v))}catch(e){w[3](e)}})};
  try{f(function(v){end(1,v)},function(e){end(2,e)})}catch(e){end(2,e)}}
_P.prototype.then=function(a,b){var me=this;return new _P(function(ok,no){var w=[a,b,ok,no];if(me.s==1||me.s==2)me.go(w);else me.l.push(w)})};
_P.prototype['catch']=function(b){return this.then(null,b)};
_P.resolve=function(v){return v instanceof _P?v:new _P(function(ok){ok(v)})};_P.reject=function(e){return new _P(function(_,no){no(e)})};
_P.all=function(l){return new _P(function(ok,no){var n=l.length,o=[];if(!n)ok(o);l.forEach(function(x,i){_P.resolve(x).then(function(v){o[i]=v;if(!--n)ok(o)},no)})})};
Rec.whole=function(){return _P.resolve()};
var _cA={},_cAn=0;
function _cask(o){return new _P(function(ok,no){var n=++_cAn;_cA[n]=[ok,no];o.kind='motherbase-post';(_cR.ask||(_cR.ask=[])).push([n,o['do'],JSON.stringify(o)])})}
function _cgot(n,text){return _crun(function(){var w=_cA[n],a;delete _cA[n];if(!w)return;try{a=JSON.parse(text)}catch(e){a={}}if(a.ok)w[0](a.data);
  else w[1](new Error(a.why=='refused'?'the database refused it. Only the coach account can read the shelf':a.why=='bad'?a.msg:/signed in/.test(a.msg||'')?'not signed in':'no signal'))})}
var _cCloud={ready:function(){return !!_clive},unpost:function(){},
  list:function(){return _cask({'do':'names'}).then(function(l){return l.map(function(p){return p.id?{from:p.from,id:p.id,grp:p.id.split('@')[0]}:{from:p.from,id:'',grp:'',legacy:1}})})},
  fetch:function(f,id){return _cask({'do':'fetch',from:f,id:id||''}).then(function(v){if(!v)return null;var b=null;try{b=JSON.parse(v.data||'null')}catch(e){}return {from:f,id:id||'',grp:v.grp||(id?id.split('@')[0]:f),kind:v.kind||'',at:v.at||'',n:v.n||0,body:b,legacy:id?0:1}})},
  took:function(f,id){return _cask({'do':'took',from:f,id:id||''})},
  give:function(uid,id,kind,bag){return _cask({'do':'give',to:uid,id:id,what:kind,at:new Date().toISOString(),n:bag&&bag.rows?bag.rows.length:0,data:JSON.stringify(bag)}).then(function(r){return {sent:r.left?0:1,left:r.left,why:r.why,keys:[]}})}};
_cCloud.waiting=_cCloud.list;
var _csends={n:0,photos:0,why:''};
/* what came in from elsewhere: a session logged for a client bills once, nothing is lost, and
   a program FORGE put on a client goes to them (coach/index.html does the same) */
var _cbill={};
Rec.on(function(l){if(!_cfull)return;(l||[]).forEach(function(r){if(!r)return;if(/^(cperson|cex|cset)$/.test(r.type))_ckeeps=1;if(r.type=='cset'&&r.date){var k=String(r.key),i=k.indexOf('|k-');if(i>0)_cbill[k.slice(0,i)+'|'+r.date]=1}})});
function _cafter(look){return _crun(function(){if(!_cfull||!_clive)return;
  Object.keys(_cbill).forEach(function(q){delete _cbill[q];var j=q.lastIndexOf('|');CB.countSession(q.slice(0,j),q.slice(j+1))});CB.forgeOut();if(look)CB.lookShelf(false)})}
function _clate(n){var f=_cL[n];delete _cL[n];return _crun(function(){if(f)f()})}
function _cwhole(){return _crun(function(){CB.whole()})}
/* ── the board: which spots its cards have, and how wide a column is ── */
var _cbd='std',CELLW=146,CELLH=84,CGAP=16,CIDS=['name','range','week','checkin','sessions','strength'];
function _cspots(avail){
  var s=CB.opt('board'),v=s&&typeof s[_cbd]=='string'?s[_cbd]:'',k=_cbd=='wide'?2:1,o={};
  v.split('|').forEach(function(x){var m=/^(\w+):(\d+)\.(\d+)\.(\d+)$/.exec(x);if(m)o[m[1]]={x:+m[2],y:+m[3],w:+m[4]}});
  if(!Object.keys(o).length){
    var l=CB.opt('layout'),L={top:[],0:[],1:[],2:[]},D={name:'top:0',range:'top:1',week:'0:0',checkin:'0:1',sessions:'1:0',strength:'2:0'};
    CIDS.map(function(id){var w=l&&typeof l[id]=='string'&&/^(top|[012]):\d+$/.test(l[id])?l[id]:D[id];return {id:id,w:w.split(':')[0],i:+w.split(':')[1]}}).sort(function(a,b){return a.i-b.i}).forEach(function(x){L[x.w].push(x.id)});
    var tw=L.top.length?Math.floor(12/L.top.length):12;L.top.forEach(function(id,n){o[id]={x:1+n*tw*k,y:1,w:tw*k}});
    ['0','1','2'].forEach(function(c,ci){L[c].forEach(function(id,n){o[id]={x:1+ci*4*k,y:2+n,w:4*k}})})}
  CIDS.forEach(function(id){if(!o[id])o[id]={x:0,y:0,w:4*k}});var base=12*k,reach=base;CIDS.forEach(function(id){reach=Math.max(reach,o[id].x?o[id].x+o[id].w-1:o[id].w)});
  var sc=Math.max(.3,Math.min(1,(avail-(reach-1)*CGAP)/(reach*CELLW))),cw=CELLW*sc;return {at:o,cw:cw,row:CELLH*sc,base:base,cols:Math.max(reach,Math.floor((avail+CGAP)/(cw+CGAP)))}}
function _csave(v){var s=Object.assign({},CB.opt('board')||{});if(v)s[_cbd]=v;else delete s[_cbd];Rec.setting('coach','board',Object.keys(s).length?s:null)}
function _creset(){var b=CB.opt('board'),l=CB.opt('layout');_csave('');if(l)Rec.setting('coach','layout',null);CB.ui.undo('Layout reset',function(){Rec.setting('coach','board',b||null);if(l)Rec.setting('coach','layout',l)})}
/* ── what is on screen ── a Pokemon's picture goes over once */
function _cart(k){k=Creatures.pick(k);if(!_cgiven[k]){_cgiven[k]=1;(_cart.l||(_cart.l={}))[k]=Creatures.art(k)}return k}
function _carts(){return JSON.stringify({l:Creatures.keys().map(function(k){return {k:k,name:Creatures.name(k),art:Creatures.art(k)}})})}
function _cvol(kg){var v=+CB.show(kg)||0;return (v>=1e6?Math.round(v/1e5)/10+'M':v>=1e5?Math.round(v/1e3)+'k':CB.commas(Math.round(v)))+' '+CB.unit()}
/* What a client's whole history adds up to, kept until a row that could change
   it does: a week stepped or a client gone back to adds up nothing again. */
var _cK={},_cKn=[],_cver=0,_cstep=0,_cwas='',_cRn=0;
['set','patch','del'].forEach(function(n){var f=Rec[n];if(f)Rec[n]=function(t){if(/^c/.test(t))_cver++;return f.apply(Rec,arguments)}});
(function(){var f=Rec.setting;Rec.setting=function(a,k){if(arguments.length>2&&!/^(sel|box|view|tab|board|layout|rangePrint)$/.test(k))_cver++;return f.apply(Rec,arguments)}})();
function _ckept(what,at,f){var p=CB.sel,k=what+'|'+at+'|'+_cver+'|'+(_cfull?1:0)+'|'+Day.today(),K=_cK[p];if(!K){K=_cK[p]={};_cKn.push(p);if(_cKn.length>8)delete _cK[_cKn.shift()]}if(!K[what]||K[what][0]!==k)K[what]=[k,f()];return K[what][1]}
function _crange(w,h){var L;
  _cRg=_ckept('range',w+'.'+h,function(){var d=Range.fromRows(CB.rangeSets(CB.sel),CB.own('cphase',CB.sel).map(function(r){return r.payload}),Day.today()),k=JSON.stringify([w,h,d]),was=_cK[CB.sel].print;
    if(was&&was.k===k)return was;return _cK[CB.sel].print={k:k,n:++_cRn,L:_pdesk(function(){return Range.layout(d,null,w,h,2)}),o:{volume:_cvol}}});L=_cRg.L;var s=Range.headline(L,_cRg.o),p=CB.opt('rangePrint');if(!Range.PRINTS.some(function(x){return x.id==p}))p='fuji';
  return {n:_cRg.n,stats:s.stats,info:s.info,w:L.W,h:L.H,end:L.trees.length?Math.min(L.W,Math.max.apply(null,L.trees.map(function(t){return t.x}))+110):L.W,print:p,prints:Range.PRINTS}}
function _ctile(n,p,x,w){return _cRg&&_cRg.n===n?_pdesk(function(cv){Range.paint(cv,_cRg.L,p,x,w);return cv.getContext('2d').out.join('\n')}):''}
function _crsay(x,y){
  if(!_cRg)return '';var L=_cRg.L,b=null,bd=1e9,pk=null;L.trees.forEach(function(T){var d=Math.sqrt((T.x-x)*(T.x-x)+(T.y-T.h/2-y)*(T.y-T.h/2-y));if(d<bd){bd=d;b=T}});if(b&&bd<=22)return Range.describe(b,L,_cRg.o);
  L.peaks.forEach(function(P){if(x>=P.x0&&x<=P.x1&&(!pk||P.kind=='block'))pk=P});return pk?Range.describe({peak:pk},L,_cRg.o):Range.headline(L,_cRg.o).info}
var _cS=null;
function _cstrength(w){
  var S=_cS=CB.strengthSay(CB.sel);if(!S)return null;var o=Object.assign({},S);['series','all','tags'].forEach(function(k){delete o[k]});if(S.empty)return o;
  o.lifts=S.lifts.map(function(L,i){var vs=L.pts.map(function(p){return p[1]}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs);
    return {name:L.name,start:L.start,best:L.best,ch:L.ch,plot:_plot('cs'+i,160,40,function(c){c.xTime(L.pts[0][0],L.pts[L.pts.length-1][0]).ySet(lo,hi===lo?lo+1:hi,1);c.line(L.pts);c.end(L.pts[L.pts.length-1],null);return L.pts},function(p){return [p[2]]},{pad:{l:4,r:8,t:6,b:6},cls:'mb-spark'})}});
  o.plot=_plot('cpct',w,180,function(c){c.xTime(S.from,S.to);c.yFit(S.all);c.grid(function(v){return Math.round(v)+'%'});c.timeAxis();S.series.forEach(function(s,i){c.line(s,'mb-line k'+(i+1))});return S.tags},function(p){return [p[2]]});return o}
function _cview(avail,bd,tall){return _crunview(function(){
  _cbd=bd;_cart.l=null;CB.settle();var o={v:CB.view=='prog'?'prog':'client',sel:CB.sel,box:CB.boxSay(),bname:CB.box,boxes:CB.BOXES.map(function(b){return [b.id,b.tab||b.name]}),coming:CB.coming()?1:0},p=CB.people()[CB.sel];
  o.sends=_csends;o.box.slots.forEach(function(s){if(s.name)s.kind=_cart(s.animal)});if(p)o.who=p.name||'Client';
  if(o.v=='prog'){o.prog=_cprog();return o}
  if(!p){o.none=CB.sel&&CB.coming()?'':1;return o}
  var B=o.board=_cspots(avail),W=function(id){return Math.round(B.at[id].w*B.cw+(B.at[id].w-1)*CGAP-2-32)},ss=_ckept('sessions','',function(){return CB.sessionsOf(CB.sel)});
  o.name=CB.nameSay(CB.sel,ss);o.name.kind=_cart(p.animal);o.week=CB.weekSay(CB.sel,ss);o.check=CB.checkinSay(CB.sel);if(o.check&&o.check.shots)o.check.shots.forEach(function(f){f.img=CB.ciPhoto(o.check.day,f.id,CB.sel).img});
  if(ss.length)o.recent=CB.recentSay(CB.sel,ss);else if(!o.coming)o.noneYet=_cbold(CB.noneSay(p).replace(/ \u2014 /g,', '));
  if(!o.coming&&ss.length){if(_cwas!==CB.sel){_cwas=CB.sel;_cstep++}var S=_ckept('strength',W('strength')+'.'+_cstep,function(){var s=_cstrength(W('strength')),c={};Object.keys(_charts).forEach(function(k){if(/^cs\d|^cpct/.test(k))c[k]=_charts[k]});return {o:s,S:_cS,c:c}});
    _cS=S.S;Object.assign(_charts,S.c);o.strength=S.o;o.all=_ckept('all','',function(){var a=CB.allTimeSay(CB.sel);delete a.copy;return a});o.range=_crange(W('range'),tall)}
  return o})}
function _crunview(f){_cin=1;try{var o=f();o.arts=_cart.l||{};return JSON.stringify(o)}finally{_cin=0}}
/* ── menus ── */
function _clist(l){return l.filter(Boolean).map(function(x){if(x==='-')return {t:'-'};var o={s:_cplain(x.label),red:x.kind=='bad'?1:0};if(x.sub)o.sub=_clist(x.sub);else o.n=_cM.push(x.fn)-1;return o})}
function _cmenu(kind,a,b,ord){
  _cord=JSON.parse(ord||'[]');var l=[],p=CB.sel;_cM=[];_cin=1;
  try{
    if(kind=='slot')l=CB.clientItems(a);if(kind=='empty')l=CB.emptyItems(a);if(kind=='decoy')l=CB.decoyItems(a);
    if(kind=='name')l=CB.clientItems(p).concat(CB.andCard('name'));if(kind=='week')l=CB.weekItems();if(kind=='day')l=CB.dayItems(p,a);if(kind=='session')l=CB.sessionItems(p,a);
    if(kind=='strength')l=CB.strengthItems(p);if(kind=='lift')l=[{label:'Copy As Text',fn:function(){CB.ui.copy(_cS.lifts[a].copy,'Lift copied')}}];
    if(kind=='all')l=[{label:'Copy As Text',fn:function(){CB.ui.copy(CB.allTimeSay(p).copy,'Strength copied')}}];if(kind=='card')l=CB.ui.cardItems(a);
    if(kind=='prog')l=CB.progItems(a);if(kind=='pday')l=CB.progDayItems(a,b);if(kind=='pex')l=CB.exItems(a,b[0],b[1]);
    if(kind=='page'){l=[{label:'Add A Client',fn:function(){CB.ui.edit(null)}},{label:'Open A Client File',fn:function(){_cR.open=1}},{label:'Sends',fn:function(){_cR.go=['coach','sends']}}];
      if(p&&CB.people()[p])l.push('-',{label:CB.people()[p].name||'Client',sub:CB.clientItems(p)});if(CB.ui.cardItems('name').some(function(x){return x.label=='Reset Layout'}))l.push('-',{label:'Reset Layout',fn:_creset});l.push('-',{label:'Settings',fn:function(){_cR.go=['coach','settings']}})}
  }finally{_cin=0}
  return JSON.stringify({l:_clist(l)})}
function _cpress(n){return _crun(function(){var f=_cM[n];if(f)f()})}
function _cact(j){var a=JSON.parse(j),k=a[0],x=a[1],y=a[2],z=a[3],p=CB.sel;return _crun(function(){
  if(k=='pick')CB.pickClient(x);else if(k=='box')CB.goBox(x);else if(k=='step')CB.stepBox(x);else if(k=='drop')CB.dropSlot(x,y,z,a[4]||undefined);
  else if(k=='new')CB.ui.edit(null,x);else if(k=='edit')CB.ui.edit(p);else if(k=='client'){if(CB.saveClient(x||null,y,z,a[4]<0?null:a[4]))_cR.ok=1}else if(k=='setstep')CB.setStep(x,y);
  else if(k=='train')CB.ui.train(p,x||{});else if(k=='week')CB.stepWeek(x);else if(k=='block'){_cstep++;CB.stepBlock(x)}else if(k=='more')CB.moreRecent();else if(k=='check')CB.showCheckin(x);
  else if(k=='print')Rec.setting('coach','rangePrint',x);else if(k=='spots'){_cbd=x;_csave(y)}
  else if(k=='take')CB.takeBags(x.map(function(t){try{return JSON.parse(t)}catch(e){return null}}));else if(k=='sends'){if(_csends.photos&&!_csends.n)_cR.go=['coach','sends'];else CB.lookShelf(true)}else if(k=='view'){CB.view=x;CB.tab='first';CB.editing=''}else _cpact(k,x,y,z,a[4])})}
";
    /* Clients and their last six weeks first, so the screen is up at once; then every row, however old */
    static readonly string[] COACH_WHO = { "cperson", "client", "cprog", "cfield", "cex", "cphase", "cprogram" }, COACH_DAYS = { "cset", "csession", "cval", "checkin", "cphoto", "sesh", "pack" };
    int coached;
    void Coaches(bool every)
    {
        var q = new List<string[]>();
        if (coached == 0)
        {
            coached = 1; foreach (string x in COACH_WHO) Ask(null, q, x, ""); foreach (string x in COACH_DAYS) Ask(null, q, x, "date >= ?", Ago(42)); rules.Feed(rows, q);
            foreach (string f in new[] { "creatures.js", "range.js", "coach.js" }) rules.Run(File.ReadAllText(System.IO.Path.Combine(Native.Shared, f), Encoding.UTF8)); rules.Run(COACHES); rules.Run(PROGS); rules.Run(Print.PAPER);
        }
        if (every && coached == 1) { coached = 2; q.Clear(); foreach (string x in COACH_DAYS) Ask(null, q, x, "date < ?", Ago(42)); Ask(null, q, "ckeep", ""); rules.Feed(rows, q); rules.Run("_cfull=1;_cver++"); }
    }
    bool CoachAgain(HashSet<string> t)
    {
        if (coached == 0) return false; var q = new List<string[]>(); foreach (string x in COACH_WHO) Ask(t, q, x, ""); foreach (string x in COACH_DAYS) { if (coached == 2) Ask(t, q, x, ""); else Ask(t, q, x, "date >= ?", Ago(42)); } if (coached == 2) Ask(t, q, "ckeep", "");
        if (q.Count == 0 || !rules.Feed(rows, q)) return false; rules.Run("_cver++"); return true;
    }
    /* nothing is paired or put back on the word of a copy that is not whole and up to date */
    void CoachLive() { rules.Run("_clive=" + (rows.One("select v from meta where k='state'") == "live" && rows.One("select v from meta where k='full'") == "1" ? "1" : "0")); }
    public bool CoachHalf { get { return coached < 2; } }
    public string CoachView(bool every, double wide, string board, double tall) { Coaches(every); CoachLive(); return rules.Do("_cview", wide, board, tall); }
    public string CoachMenu(object[] a) { return rules.Call("_cmenu", a).ToString(); }
    public string CoachAsk(string fn, params object[] a) { return rules.Call(fn, a).ToString(); }
    public string CoachDo(string fn, params object[] a) { Coaches(false); CoachLive(); return Run(fn, a); }
    public bool Coached { get { return coached == 2; } }
}

partial class Board
{
    Grid coach, cAir; ScrollViewer cScroll, cRgAt; ContentControl cBar, cSide; Canvas cBoard; StackPanel cProg; Border cMark;
    bool cOn, cHeld; int cAsk; string cSaid = ""; Bag cNow; DispatcherTimer cFit;
    class CoCard { public string Id; public FrameworkElement Node; public int X, Y, W, H; }
    List<CoCard> cCards = new List<CoCard>(); double cCw, cRow; int cCols, cBase; const double CGAP = 16, CSIDE = 336;
    static readonly string[] CIDS = { "name", "range", "week", "checkin", "sessions", "strength" };

    void Coach()
    {
        if (!ready) return; if (coach == null) CoachFrame();
        if (!cOn) { Leave(); cOn = true; scroll.Visibility = Visibility.Collapsed; coach.Visibility = Visibility.Visible; Docks(dockApps); }
        CoAgain(); CoAfter();
    }
    bool CoBusy { get { var t = Keyboard.FocusedElement as TextBox; return bMenu || dragEnds != null || Mouse.LeftButton == MouseButtonState.Pressed && coach.IsMouseOver || coach.Children.OfType<Grid>().Any(g => g.Focusable) || t != null && t.IsVisible && coach.IsAncestorOf(t); } }
    string CoName { get { return ActualWidth >= 2880 ? "wide" : "std"; } }
    double CoWide { get { return Math.Max(320, ActualWidth - 16 * 3 - CSIDE - 12); } }
    void CoAgain()
    {
        if (ActualWidth < 100) return; int n = ++cAsk; double w = CoWide; string b = CoName;
        brain.Do(() =>
        {
            if (n != cAsk) return; bool half = brain.CoachHalf; string s = brain.CoachView(false, w, b, 140); Dispatcher.BeginInvoke(new Action(() => { if (n == cAsk && cOn) CoShow(s); }));
            if (!half) return; string all = brain.CoachView(true, w, b, 140), kept = brain.CoachDo("_cwhole"); Dispatcher.BeginInvoke(new Action(() => { if (cOn) CoAgain(); CoHeard(kept); CoAfter(); }));
        });
    }
    void CoShow(string s) { if (CoBusy) { cHeld = true; return; } cHeld = false; if (s == cSaid) return; cSaid = s; cNow = Bag.Read(s); CoDraw(); }
    void CoOver() { if (cHeld && cOn) CoAgain(); }
    void CoAct(params object[] a) { CoDo("_cact", Bag.Write(a)); }
    void CoDo(string fn, params object[] a) { brain.Do(() => { string r = brain.CoachDo(fn, a); Dispatcher.BeginInvoke(new Action(() => { stale = true; CoHeard(r); if (cOn) CoAgain(); })); }); }
    void CoBack() { brain.Do(() => { brain.Run("_back"); Dispatcher.BeginInvoke(new Action(() => { stale = true; if (cOn) CoAgain(); })); }); }
    /* what a press asked for besides the change itself */
    void CoHeard(string r)
    {
        Bag b = Bag.Read(r == "" ? "{}" : r);
        if (b.Has("copy")) try { Clipboard.SetText(b.S("copy")); } catch (System.Runtime.InteropServices.COMException) { b = new Bag(new Dictionary<string, object> { { "bad", "Could not copy" } }); }
        if (b.Has("say")) Undo(b.W("say"), b.B("undo")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
        foreach (object x in (System.Collections.IEnumerable)(b.Raw("later") ?? new object[0])) { var p = (object[])x; var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(Math.Max(50, Convert.ToDouble(p[1], CultureInfo.InvariantCulture))) }; int id = Convert.ToInt32(p[0]); t.Tick += (o, e) => { t.Stop(); if (cOn) CoLate(id); }; t.Start(); }
        if (b.Has("move")) { var m = (object[])b.Raw("move"); CoStep((string)m[0], Convert.ToInt32(m[1])); }
        if (b.Has("edit")) CoClient(b.O("edit")); if (b.Has("step")) CoStepBox(b.O("step")); if (b.Has("file")) CoFile(b.O("file")); if (b.Has("open")) CoOpenFile(); foreach (object x in (System.Collections.IEnumerable)(b.Raw("ask") ?? new object[0])) { var p = (object[])x; CoPost(Convert.ToInt32(p[0]), (string)p[1], (string)p[2]); } if (b.Has("go")) Go(b.Json("go")); if (b.Has("draw") && cOn) CoAgain();
    }
    /* ── Store.exe's post office ── one file asked, one answered. It alone holds the sign-in. */
    readonly Dictionary<string, int> cPosts = new Dictionary<string, int>(); static int cPostN; FileSystemWatcher cPostEye; DateTime cLooked;
    void CoPost(int n, string what, string text)
    {
        string dir = System.IO.Path.Combine(Native.Dir, "post"), done = System.IO.Path.Combine(dir, "done"); Directory.CreateDirectory(done);
        string name = DateTime.UtcNow.Ticks + "-" + System.Diagnostics.Process.GetCurrentProcess().Id + "-" + (++cPostN) + ".json", f = System.IO.Path.Combine(dir, name);
        if (what == "took") text = text.Substring(0, text.Length - 1) + ",\"after\":" + Rules.Quote(Rules.Last) + "}";
        lock (cPosts) cPosts[name] = n;
        if (cPostEye == null) { cPostEye = new FileSystemWatcher(done, "*.json"); FileSystemEventHandler h = (o, e) => CoPosted(done, System.IO.Path.GetFileName(e.FullPath)); cPostEye.Created += h; cPostEye.Renamed += (o, e) => h(o, e); cPostEye.EnableRaisingEvents = true; }
        File.WriteAllText(f + ".part", text, new UTF8Encoding(false)); File.Move(f + ".part", f);
        /* no answer at all: Store.exe is not running. A program keeps its file and goes when it is; a look is let go */
        var t = new DispatcherTimer { Interval = TimeSpan.FromSeconds(120) }; t.Tick += (o, e) => { t.Stop(); lock (cPosts) if (!cPosts.Remove(name)) return; if (what != "give") try { File.Delete(f); } catch (IOException) { } CoGot(n, what == "give" ? "{\"ok\":true,\"data\":{\"left\":1,\"why\":\"offline\"}}" : "{\"ok\":false,\"why\":\"offline\"}"); }; t.Start();
    }
    void CoPosted(string done, string name)
    {
        int n; lock (cPosts) { if (!cPosts.TryGetValue(name, out n)) return; cPosts.Remove(name); } string f = System.IO.Path.Combine(done, name), text = "";
        for (int i = 0; i < 20; i++) try { text = File.ReadAllText(f, Encoding.UTF8); File.Delete(f); break; } catch (IOException) { System.Threading.Thread.Sleep(20); } CoGot(n, text);
    }
    void CoGot(int n, string text) { brain.Do(() => { string r = brain.CoachDo("_cgot", n, text); Dispatcher.BeginInvoke(new Action(() => CoHeard(r))); }); }
    /* a look at what clients sent: on opening COACH, and on coming back to it after five minutes */
    void CoAfter()
    {
        brain.Do(() => { if (!brain.Coached) return; bool look = (DateTime.UtcNow - cLooked).TotalMinutes > 5; if (look) cLooked = DateTime.UtcNow; string r = brain.CoachDo("_cafter", look); Dispatcher.BeginInvoke(new Action(() => CoHeard(r))); });
    }
    /* a rule's own "in a moment": drawn again only if it wrote something, which the store says by itself */
    void CoLate(int id) { brain.Do(() => { string r = brain.CoachDo("_clate", id); Dispatcher.BeginInvoke(new Action(() => CoHeard(r))); }); }

    /* ── the frame ── */
    void CoachFrame()
    {
        coach = new Grid { Visibility = Visibility.Collapsed, Background = Brushes.Transparent }; coach.RowDefinitions.Add(new RowDefinition { Height = new GridLength(65) }); coach.RowDefinitions.Add(new RowDefinition());
        cBar = new ContentControl { Focusable = false }; coach.Children.Add(new Border { Child = cBar, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
        var under = new DockPanel(); SetRow(under, 1); coach.Children.Add(under);
        cSide = new ContentControl { Focusable = false, Width = CSIDE, Margin = new Thickness(16, 16, 16, 16), VerticalAlignment = VerticalAlignment.Top }; DockPanel.SetDock(cSide, Dock.Left); under.Children.Add(cSide);
        cBoard = new Canvas { HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top }; cProg = new StackPanel { MaxWidth = 960, HorizontalAlignment = HorizontalAlignment.Left }; var both = new Grid { Margin = new Thickness(0, 16, 16, 48) }; both.Children.Add(cBoard); both.Children.Add(cProg);
        cScroll = Cornered(new ScrollViewer { Content = both, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled, Focusable = false }); under.Children.Add(cScroll);
        cAir = new Grid { IsHitTestVisible = false }; SetRowSpan(cAir, 2); Panel.SetZIndex(cAir, 9); coach.Children.Add(cAir);
        coach.MouseRightButtonUp += (o, e) => { if (e.Handled || CoOnBox(e.OriginalSource)) return; e.Handled = true; CoMenu(null, "page"); };
        /* a press being made keeps the thing it is on; what came in meanwhile is drawn after it */
        coach.PreviewMouseLeftButtonUp += (o, e) => Dispatcher.BeginInvoke(DispatcherPriority.Background, new Action(CoOver));
        cFit = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(120) }; cFit.Tick += (o, e) => { cFit.Stop(); if (cOn) CoAgain(); }; SizeChanged += (o, e) => { if (cOn) { cFit.Stop(); cFit.Start(); } };
        SetRow(coach, 1); Children.Insert(Children.IndexOf(scroll), coach);
    }
    bool CoOnBox(object o) { return Typed(o) || coach.Children.OfType<Grid>().Any(g => g.Focusable); }
    void CoMenu(UIElement at, string kind, object a = null, object b = null)
    {
        Point p = at == null ? Mouse.GetPosition(coach) : at.TranslatePoint(new Point(0, at.RenderSize.Height), coach); string ord = Bag.Write(CoRead().Select(c => c.Id).ToArray());
        brain.Do(() => { string s = brain.CoachMenu(new[] { kind, a, b, ord }); Dispatcher.BeginInvoke(new Action(() => { var l = Rows2(Bag.Read(s).L("l"), n => CoDo("_cpress", n)); if (l.Count > 0) BDrop(p, l.ToArray()); })); });
    }
    void CoRight(FrameworkElement e, string kind, object a = null, object b = null) { e.MouseRightButtonUp += (o, x) => { if (x.Handled) return; x.Handled = true; CoMenu(null, kind, a, b); }; }
    void CoDraw()
    {
        if (coach.IsKeyboardFocusWithin && !(Keyboard.FocusedElement is TextBox)) Focus();
        foreach (var k in (cNow.Raw("arts") as Dictionary<string, object>) ?? new Dictionary<string, object>()) if (!cArts.ContainsKey(k.Key)) cArts[k.Key] = CoArt((object[])k.Value);
        double y = cScroll.VerticalOffset; bool prog = cNow.S("v") == "prog"; cBar.Content = CoBar(prog); cSide.Content = CoBox();
        cBoard.Visibility = prog ? Visibility.Collapsed : Visibility.Visible; cProg.Visibility = prog ? Visibility.Visible : Visibility.Collapsed;
        if (prog) CoProg(); else { cProg.Children.Clear(); CoCards(); }
        cScroll.ScrollToVerticalOffset(y);
    }
    FrameworkElement CoBar(bool prog)
    {
        var bar = new DockPanel { LastChildFill = false, Margin = new Thickness(16, 0, 16, 0) }; var ink = Look.Brush("--text-1"); Action<FrameworkElement, Dock, double> put = (e, d, gap) => { e.Margin = d == Dock.Left ? new Thickness(0, 0, gap, 0) : new Thickness(gap, 0, 0, 0); e.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(e, d); bar.Children.Add(e); };
        put(Paint.Label("COACH", 18, .1, ink, true), Dock.Left, 16);
        Func<string, string, Action, bool, Button> b = (s, tip, go, on) => { var x = BBox(BSay(s, 14, on ? "--accent" : "--text-1"), s, go); x.Height = 44; x.ToolTip = tip; if (on) x.BorderBrush = Look.Brush("--accent"); return x; };
        put(BBox(Look.Icon("settings", 16, ink), "Settings", () => Go("[\"coach\",\"settings\"]"), 44), Dock.Right, 8); put(b("Open Client File", "A file a client sent", CoOpenFile, false), Dock.Right, 8);
        Bag sn = cNow.O("sends"); double wait = sn.N("n") + (sn.N("n") == 0 && sn.N("photos") > 0 ? 1 : 0); put(b(wait > 0 ? "Sends \u00b7 " + wait : "Sends", wait > 0 ? wait + " waiting" : sn.S("why") != "" ? sn.S("why") : "Nothing waiting", () => CoAct("sends"), wait > 0), Dock.Right, 8); put(b("Programs", "First sets and saved programs", () => CoAct("view", prog ? "client" : "prog"), prog), Dock.Right, 0); return bar;
    }

    /* ── the Pokemon ── one dot a cell, blown up with its edges kept */
    static readonly Dictionary<string, BitmapSource> cArts = new Dictionary<string, BitmapSource>();
    static BitmapSource CoArt(object[] a)
    {
        int w = Convert.ToInt32(a[0]), h = Convert.ToInt32(a[1]), i = 0; string pal = (string)a[2]; var px = new byte[w * h * 4];
        foreach (Match m in Regex.Matches((string)a[3], @"(\d*)([.a-z])"))
        {
            int n = m.Groups[1].Value == "" ? 1 : int.Parse(m.Groups[1].Value); char c = m.Groups[2].Value[0]; if (c == '.') { i += n; continue; } int at = (c - 'a') * 6; byte r = Convert.ToByte(pal.Substring(at, 2), 16), g = Convert.ToByte(pal.Substring(at + 2, 2), 16), b = Convert.ToByte(pal.Substring(at + 4, 2), 16);
            for (; n > 0 && i < w * h; n--, i++) { px[i * 4] = b; px[i * 4 + 1] = g; px[i * 4 + 2] = r; px[i * 4 + 3] = 255; }
        }
        var s = BitmapSource.Create(w, h, 96, 96, PixelFormats.Bgra32, null, px, w * 4); s.Freeze(); return s;
    }
    static FrameworkElement CoMon(string kind, double size)
    {
        var b = new Border { Width = size, Height = size, UseLayoutRounding = false }; BitmapSource s; if (!cArts.TryGetValue(kind, out s)) return b;
        double k = size * .92 / Math.Max(s.PixelWidth, s.PixelHeight); var m = new Image { Source = s, Width = s.PixelWidth * k, Height = s.PixelHeight * k, Stretch = System.Windows.Media.Stretch.Fill }; RenderOptions.SetBitmapScalingMode(m, BitmapScalingMode.NearestNeighbor); b.Child = m; return b;
    }

    /* ── the box ── */
    static Border CoPlate(FrameworkElement in_) { return new Border { Child = in_, Padding = new Thickness(16), Background = Paint.Card, BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = Paint.Every ? Look.CardEdge : new CornerRadius(8) }; }
    Button CoArrow(string role, string says, bool on, Action go) { var b = Press(Look.Icon(role, 16, Look.Brush("--text-1")), says, go); b.Width = b.Height = 44; b.IsEnabled = on; b.Opacity = on ? 1 : .3; return b; }
    readonly List<Border> cSlots = new List<Border>();
    FrameworkElement CoBox()
    {
        Bag b = cNow.O("box"); var all = new StackPanel(); var h = new DockPanel { Margin = new Thickness(-8, -8, -8, 8) }; var l = CoArrow("back", "Previous box", true, () => CoAct("step", -1)); var r = CoArrow("next", "Next box", true, () => CoAct("step", 1)); DockPanel.SetDock(l, Dock.Left); DockPanel.SetDock(r, Dock.Right); h.Children.Add(l); h.Children.Add(r);
        var t = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; var n = BSay(b.S("title"), 14, "--text-1", true); n.HorizontalAlignment = HorizontalAlignment.Center; var c = Paint.Say(b.S("count"), 12, Look.Brush("--text-2")); c.HorizontalAlignment = HorizontalAlignment.Center; t.Children.Add(n); t.Children.Add(c); h.Children.Add(t); all.Children.Add(h);
        var g = new UniformGrid { Columns = 6, Margin = new Thickness(-2, 0, -2, 0) }; cSlots.Clear(); int i = 0;
        foreach (Bag s in b.L("slots"))
        {
            int at = i++; string pid = s.S("pid"), nm = s.S("name"); bool on = s.B("on"), decoy = s.B("decoy"); var card = new Border { Height = 60, Margin = new Thickness(2), CornerRadius = Look.Edge, Cursor = Cursors.Hand, Background = nm == "" ? Brushes.Transparent : on ? Paint.Tint("--accent", .15) : Look.Brush("--surface-2"), BorderBrush = Look.Brush(on ? "--accent" : nm == "" ? "--border" : "--surface-2"), BorderThickness = new Thickness(on ? 2 : 1), Focusable = true, FocusVisualStyle = (Style)Resources["ring"], Tag = pid };
            KeyboardNavigation.SetIsTabStop(card, true); cSlots.Add(card);
            if (nm != "") { var k = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; k.Children.Add(CoMon(s.S("kind"), 34)); var w = Paint.Trim(Paint.Say(nm, 12, Look.Brush("--text-1"))); w.HorizontalAlignment = HorizontalAlignment.Center; k.Children.Add(w); card.Child = k; if (decoy) card.Opacity = .75; }
            Action go = () => { if (pid != "") CoAct("pick", pid); else if (decoy) CoMenu(card, "decoy", at); else CoAct("new", at); }; AutomationProperties.SetName(card, nm == "" ? "Empty slot. Add a client" : nm + (decoy ? ", a decoy" : ""));
            card.KeyDown += (o, e) => { if (e.Key == Key.Enter || e.Key == Key.Space) { e.Handled = true; go(); } }; CoRight(card, pid != "" ? "slot" : decoy ? "decoy" : "empty", pid != "" ? (object)pid : at);
            if (pid != "") CoLift(card, () => new Border { Child = CoMon(s.S("kind"), 34), Width = card.ActualWidth, Height = card.ActualHeight, Background = Look.Brush("--surface-3"), CornerRadius = Look.Edge }, p => CoSlotOver(p, card, pid, at), go); else card.MouseLeftButtonUp += (o, e) => { e.Handled = true; go(); };
            g.Children.Add(card);
        }
        all.Children.Add(g); var tabs = Seg(((object[])cNow.Raw("boxes")).Select(x => ((object[])x).Select(Convert.ToString).ToArray()), cNow.S("bname"), v => CoAct("box", v)); tabs.Margin = new Thickness(0, 12, 0, 0); all.Children.Add(tabs); return CoPlate(all);
    }
    Action CoSlotOver(Point p, Border me, string pid, int from)
    {
        Border hit = null; int at = -1; for (int i = 0; i < cSlots.Count; i++) { Point q = coach.TranslatePoint(p, cSlots[i]); if (cSlots[i] != me && q.X >= 0 && q.Y >= 0 && q.X < cSlots[i].ActualWidth && q.Y < cSlots[i].ActualHeight) { hit = cSlots[i]; at = i; } }
        if (cLit != hit) { if (cLit != null) cLit.BorderBrush = cWas; cLit = hit; if (hit != null) { cWas = hit.BorderBrush; hit.BorderBrush = Look.Brush("--accent"); } } if (hit == null) return null; string other = (string)hit.Tag; return () => CoAct("drop", pid, from, at, other);
    }
    Border cLit; Brush cWas;
    void CoUnlit() { if (cLit != null) { cLit.BorderBrush = cWas; cLit = null; } if (cMark != null) { cBoard.Children.Remove(cMark); cMark = null; } }
    /* Something picked up and carried: `over` hears where the pointer is and says what a drop there would do. It always ends once. */
    void CoLift(FrameworkElement t, Func<FrameworkElement> ghost, Func<Point, Action> over, Action tap, FrameworkElement body = null)
    {
        Point from = new Point(), in_ = new Point(); bool down = false, going = false; Action drop = null; FrameworkElement g = null; var move = new TranslateTransform(); body = body ?? t; Action<bool> end = null; MouseEventHandler track = null; var edge = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(16) }; Point now = new Point();
        edge.Tick += (o, e) => { Point q = coach.TranslatePoint(now, cScroll); double v = q.Y < 56 ? q.Y - 56 : q.Y > cScroll.ActualHeight - 56 ? q.Y - cScroll.ActualHeight + 56 : 0; if (v != 0 && q.X > 0) { cScroll.ScrollToVerticalOffset(cScroll.VerticalOffset + v / 3); cScroll.UpdateLayout(); drop = over(now); } };
        end = keep => { if (!down) return; coach.PreviewMouseMove -= track; bool moved = going; down = going = false; edge.Stop(); if (moved) { dragEnds = null; cAir.Children.Clear(); body.Opacity = 1; CoUnlit(); t.ReleaseMouseCapture(); var d = drop; drop = null; if (keep && d != null) { cHeld = false; d(); } else CoOver(); } };
        t.MouseLeftButtonDown += (o, e) => { if (e.Handled || Typed(e.OriginalSource)) return; e.Handled = true; from = e.GetPosition(coach); in_ = e.GetPosition(body); down = true; going = false; coach.PreviewMouseMove -= track; coach.PreviewMouseMove += track; };
        track = (o, e) =>
        {
            if (!down) return; if (e.LeftButton != MouseButtonState.Pressed) { end(false); return; } now = e.GetPosition(coach);
            if (!going) { if (Math.Abs(now.X - from.X) + Math.Abs(now.Y - from.Y) < 6) return; Focus(); going = true; g = ghost(); g.HorizontalAlignment = HorizontalAlignment.Left; g.VerticalAlignment = VerticalAlignment.Top; g.RenderTransform = move; g.Opacity = .85; cAir.Children.Add(g); body.Opacity = .35; dragEnds = end; t.CaptureMouse(); if (!going) return; edge.Start(); }
            e.Handled = true; move.X = now.X - in_.X; move.Y = now.Y - in_.Y; drop = over(now);
        };
        t.MouseLeftButtonUp += (o, e) => { if (!down) return; e.Handled = true; bool moved = going; end(true); if (!moved && tap != null) tap(); }; t.LostMouseCapture += (o, e) => { if (going && e.OriginalSource == t) end(false); };
    }

    /* ── the board ── the same sums as the page's: a card has a column, a row and a width, and is as tall as what is in it */
    List<CoCard> CoRead() { return cCards.OrderBy(c => c.Y).ThenBy(c => c.X).ToList(); }
    static bool CoHit(CoCard a, CoCard b) { return a.X < b.X + b.W && b.X < a.X + a.W && a.Y < b.Y + b.H && b.Y < a.Y + a.H; }
    void CoSettle(int cols, string first)
    {
        var done = new List<CoCard>(); foreach (CoCard c in cCards.OrderBy(c => c.Id == first ? 0 : 1).ThenBy(c => c.Y).ThenBy(c => c.X)) { c.W = Math.Max(1, Math.Min(c.W, cols)); c.X = Math.Max(1, Math.Min(c.X, cols - c.W + 1)); c.Y = Math.Max(1, c.Y); CoCard d; int g = 0; while (g++ < 999 && (d = done.FirstOrDefault(k => CoHit(c, k))) != null) c.Y = d.Y + d.H; done.Add(c); }
    }
    bool CoStacked { get { return ActualWidth < 1180; } }
    void CoCards()
    {
        CoRangeKeep(); cBoard.Children.Clear(); cCards.Clear(); Bag b = cNow.O("board"); if (!cNow.Has("board")) { var one = CoPlate(CoNobody()); one.Width = Math.Min(960, CoWide); cBoard.Children.Add(one); one.Measure(new Size(one.Width, double.PositiveInfinity)); cBoard.Width = one.Width; cBoard.Height = one.DesiredSize.Height; return; }
        cCw = b.N("cw"); cRow = b.N("row"); cCols = (int)b.N("cols"); cBase = (int)b.N("base");
        foreach (string id in CIDS)
        {
            FrameworkElement in_ = CoCardOf(id); if (in_ == null) continue; Bag at = b.O("at").O(id); var c = new CoCard { Id = id, X = (int)at.N("x"), Y = (int)at.N("y"), W = (int)at.N("w") }; var p = CoPlate(in_); p.Background = Paint.AppCard(cCards.Count, p.Background); CoRight(p, "card", id);
            var g = new Grid(); g.Children.Add(p); var grip = new Border { Width = 16, Height = 16, Background = Brushes.Transparent, Cursor = Cursors.SizeWE, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, Tag = "grip", ToolTip = "Drag to make it wider or narrower" }; grip.Child = new Border { BorderBrush = Look.Brush("--border-strong"), BorderThickness = new Thickness(0, 0, 2, 2), Width = 8, Height = 8 }; if (!CoStacked) g.Children.Add(grip); CoGrip(grip, c); c.Node = g; cCards.Add(c); cBoard.Children.Add(g);
        }
        CoPlace(null);
    }
    double CoSpan(int w) { return w * cCw + (w - 1) * CGAP; }
    void CoPlace(string first)
    {
        if (CoStacked) { double y = 0, w = CoWide; foreach (CoCard c in CoRead()) { c.Node.Width = w; c.Node.Height = double.NaN; c.Node.Measure(new Size(w, double.PositiveInfinity)); Canvas.SetLeft(c.Node, 0); Canvas.SetTop(c.Node, y); c.H = 1; y += c.Node.DesiredSize.Height + CGAP; } cBoard.Width = w; cBoard.Height = y; return; }
        foreach (CoCard c in cCards) { c.W = Math.Max(1, Math.Min(c.W, cCols)); c.Node.Width = CoSpan(c.W); c.Node.Height = double.NaN; c.Node.Measure(new Size(c.Node.Width, double.PositiveInfinity)); c.H = Math.Max(1, (int)Math.Ceiling((c.Node.DesiredSize.Height + CGAP) / cRow - .001)); }
        var put = cCards.Where(c => c.X > 0).ToList(); int most = Math.Min(cCols, cBase); foreach (CoCard c in cCards.Where(c => c.X < 1).ToList()) { int w = Math.Min(c.W, most); for (int y = 1; c.X < 1 && y < 9999; y++) for (int x = 1; x <= most - w + 1; x++) { var t = new CoCard { X = x, Y = y, W = w, H = c.H }; if (put.Any(k => CoHit(t, k))) continue; c.X = x; c.Y = y; c.W = w; put.Add(c); break; } }
        CoSettle(cCols, first); double end = 0; foreach (CoCard c in cCards) { Canvas.SetLeft(c.Node, (c.X - 1) * (cCw + CGAP)); Canvas.SetTop(c.Node, (c.Y - 1) * cRow); c.Node.Height = c.H * cRow - CGAP; end = Math.Max(end, (c.Y + c.H - 1) * cRow); } cBoard.Width = CoSpan(cCols); cBoard.Height = end;
    }
    void CoSave()
    {   /* cards with nothing to show today keep the spots they had */
        Bag at = cNow.O("board").O("at"); var l = CIDS.Select(id => { CoCard c = cCards.FirstOrDefault(k => k.Id == id); Bag o = at.O(id); return c != null ? id + ":" + c.X + "." + c.Y + "." + c.W : o.N("x") < 1 ? "" : id + ":" + o.S("x") + "." + o.S("y") + "." + o.S("w"); }).Where(s => s != ""); cSaid = ""; CoAct("spots", CoName, string.Join("|", l));
    }
    void CoStep(string id, int d)
    {
        var l = CoRead(); int k = l.FindIndex(c => c.Id == id); if (k < 0 || k + d < 0 || k + d >= l.Count) return; CoCard a = l[k], j = l[k + d]; int x = a.X, y = a.Y, w = a.W; a.X = j.X; a.Y = j.Y; j.X = x; j.Y = y; if (CoStacked) { a.W = j.W; j.W = w; } CoPlace(id); CoSave();
    }
    /* a card is picked up by its heading */
    void CoHead(FrameworkElement head, string id)
    {
        head.Cursor = Cursors.SizeAll; Func<CoCard> me = () => cCards.FirstOrDefault(c => c.Id == id); Point in_ = new Point(); head.MouseLeftButtonDown += (o, e) => { var c = me(); if (c != null) in_ = Mouse.GetPosition(c.Node); };
        CoLift(head, () =>
        {
            var c = me(); var s = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(16) }; s.Children.Add(Look.Icon("drag", 16, Look.Brush("--accent"))); var t = BSay(CoTitle(id), 14, "--text-1", true); t.Margin = new Thickness(8, 0, 0, 0); s.Children.Add(t);
            return new Border { Child = s, Width = c.Node.ActualWidth, Height = Math.Min(160, c.Node.ActualHeight), Background = Look.Brush("--surface-3"), BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(8) };
        }, p =>
        {
            var c = me(); if (c == null || CoStacked) return null; Point q = coach.TranslatePoint(p, cBoard); int x = Math.Max(1, Math.Min(cCols - c.W + 1, (int)Math.Floor((q.X - in_.X + cCw / 2 + CGAP / 2) / (cCw + CGAP)) + 1)), y = Math.Max(1, (int)Math.Floor((q.Y - in_.Y + cRow / 2) / cRow) + 1);
            if (cMark == null) { cMark = new Border { BorderBrush = Look.Brush("--accent"), BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(8), Background = Paint.Tint("--accent", .12), IsHitTestVisible = false }; cBoard.Children.Add(cMark); }
            cMark.Width = CoSpan(c.W); cMark.Height = c.H * cRow - CGAP; Canvas.SetLeft(cMark, (x - 1) * (cCw + CGAP)); Canvas.SetTop(cMark, (y - 1) * cRow); return () => { c.X = x; c.Y = y; CoPlace(id); CoSave(); };
        }, null, null);
    }
    static string CoTitle(string id) { return id == "checkin" ? "CHECK IN" : id == "sessions" ? "RECENT SESSIONS" : id.ToUpperInvariant(); }
    void CoGrip(FrameworkElement g, CoCard c)
    {
        double from = 0; int was = 0; bool down = false; Action<bool> end = keep => { if (!down) return; down = false; dragEnds = null; g.ReleaseMouseCapture(); if (keep && c.W != was) { CoPlace(c.Id); CoSave(); } else { c.W = was; c.Node.Width = CoSpan(was); CoOver(); } };
        g.MouseLeftButtonDown += (o, e) => { e.Handled = true; from = e.GetPosition(cBoard).X; was = c.W; down = g.CaptureMouse(); if (down) dragEnds = end; }; g.MouseMove += (o, e) => { if (!down) return; c.W = Math.Max(2, Math.Min(cCols - c.X + 1, was + (int)Math.Round((e.GetPosition(cBoard).X - from) / (cCw + CGAP)))); c.Node.Width = CoSpan(c.W); };
        g.MouseLeftButtonUp += (o, e) => { if (down) { e.Handled = true; end(true); } }; g.LostMouseCapture += (o, e) => end(false);
    }

    /* ── the cards ── */
    static TextBlock CoSay(string s, string token = "--text-2", double px = 14) { return Paint.Wrap(Paint.Say(s, px, Look.Brush(token)), px < 14 ? 16 : 20); }
    static TextBlock CoRich(List<string> l) { var t = CoSay(""); for (int i = 0; i < l.Count; i++) t.Inlines.Add(new Run(l[i]) { FontWeight = i % 2 == 1 ? FontWeights.SemiBold : FontWeights.Normal, Foreground = Look.Brush(i % 2 == 1 ? "--text-1" : "--text-2") }); return t; }
    static TextBlock CoCap(string s) { var t = BSay(s, 12, "--text-muted", true); t.HorizontalAlignment = HorizontalAlignment.Left; return t; }
    static FrameworkElement CoLine(double top, double end) { return new Border { Height = 1, Background = Look.Brush("--border"), Margin = new Thickness(0, top, 0, end) }; }
    FrameworkElement CoTop(string id, string title, Bag b, Action<int> step, string menu)
    {
        var d = new DockPanel { Background = Brushes.Transparent, MinHeight = step == null ? 24 : 44, Margin = new Thickness(0, step == null ? 0 : -10, 0, step == null ? 12 : 0) }; if (step != null) { var l = CoArrow("back", id == "week" ? "Week before" : "Block before", id == "week" || b.B("back"), () => step(-1)); var r = CoArrow("next", id == "week" ? "Week after" : "Block after", b.B("next"), () => step(1)); l.Margin = new Thickness(-14, 0, 0, 0); r.Margin = new Thickness(0, 0, -14, 0); DockPanel.SetDock(l, Dock.Left); DockPanel.SetDock(r, Dock.Right); d.Children.Add(l); d.Children.Add(r); }
        var t = Paint.Trim(BSay(title, 14, "--text-1", true)); t.HorizontalAlignment = step == null ? HorizontalAlignment.Left : HorizontalAlignment.Center; d.Children.Add(t); CoHead(d, id); if (menu != null) CoRight(d, menu); return d;
    }
    FrameworkElement CoNobody() { return cNow.Has("none") ? new StackPanel { Children = { CoCap("CLIENT"), CoRich(new List<string> { "Pick a client in the box, or press an empty slot to add one. You log a 1:1 yourself with ", "Log Session", ". An online client presses ", "Send To Coach", " in TRAIN and it lands under ", "Sends", "." }) } } : (FrameworkElement)CoSay("Loading\u2026"); }
    FrameworkElement CoCardOf(string id)
    {
        bool half = cNow.B("coming"); var wait = new StackPanel(); if (half && (id == "strength" || id == "range" || id == "sessions" && !cNow.Has("recent"))) { wait.Children.Add(CoTop(id, CoTitle(id), null, null, null)); wait.Children.Add(CoSay("Loading\u2026")); return wait; }
        if (id == "name") return CoWho(cNow.O("name")); if (id == "week") return CoWeek(cNow.O("week")); if (id == "checkin") return cNow.Has("check") ? CoCheck(cNow.O("check")) : null;
        if (id == "sessions") { if (cNow.Has("recent")) return CoRecent(cNow.O("recent")); wait.Children.Add(CoTop(id, CoTitle(id), null, null, null)); wait.Children.Add(CoRich(cNow.W("noneYet"))); return wait; }
        if (id == "strength") return cNow.Has("strength") || cNow.O("all").L("rows").Count > 0 ? CoStrength() : null; return cNow.Has("range") ? CoRange(cNow.O("range")) : null;
    }
    Button CoPress(string s, bool gold, Action go) { var b = gold ? Goes(s, go) : BBox(BSay(s, 14, "--text-1"), s, go); if (gold) b.Content = BSay(s, 14, "--accent", true); b.Height = 44; b.ToolTip = null; return b; }
    FrameworkElement CoWho(Bag n)
    {
        var s = new StackPanel(); var who = new DockPanel { Background = Brushes.Transparent }; var m = CoMon(n.S("kind"), 72); m.Margin = new Thickness(0, 0, 16, 0); DockPanel.SetDock(m, Dock.Left); who.Children.Add(m); var ed = Press(Look.Icon("edit", 16, Look.Brush("--text-1")), "Edit client", () => CoAct("edit")); ed.Width = ed.Height = 44; DockPanel.SetDock(ed, Dock.Right); who.Children.Add(ed);
        var w = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; w.Children.Add(Paint.Trim(BSay(n.S("name"), 24, "--text-1", true))); w.Children.Add(CoSay(n.S("sub"), "--text-2", 12)); who.Children.Add(w); CoHead(who, "name"); CoRight(who, "name"); s.Children.Add(who);
        var g = new WrapPanel { Margin = new Thickness(0, 12, 0, 4) }; foreach (Button b in new[] { CoPress("Log Session", true, () => CoAct("train")), CoPress("Import Their Log", false, () => CoAct("train", new Dictionary<string, object> { { "import", 1 } })), CoPress("Program", false, () => CoAct("view", "prog")) }) { b.Margin = new Thickness(0, 0, 8, 8); g.Children.Add(b); } s.Children.Add(g);
        Bag k = n.O("block"); var bl = new DockPanel(); var nb = CoPress("New Block", k.B("go"), () => CoAct("train", new Dictionary<string, object> { { "block", "new" } })); nb.VerticalAlignment = VerticalAlignment.Center; nb.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(nb, Dock.Right); bl.Children.Add(nb);
        var now = new StackPanel(); now.Children.Add(CoCap("TRAINING BLOCK")); now.Children.Add(CoSay(k.S("v"), "--text-1")); if (k.S("m") != "") now.Children.Add(CoSay(k.S("m"), "--text-2", 12)); string edit = k.S("edit"); var nw = Press(now, k.S("name") == "" ? "New training block" : "Edit " + k.S("name"), () => CoAct("train", new Dictionary<string, object> { { "block", edit } })); nw.HorizontalContentAlignment = HorizontalAlignment.Left; nw.MinHeight = 44; bl.Children.Add(nw); s.Children.Add(bl);
        if (n.S("sent") != "") { var t = CoSay(n.S("sent"), "--text-2", 12); t.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(t); }
        if (n.N("lost") > 0) { bool one = n.N("lost") == 1; var t = CoRich(new List<string> { n.S("lost") + (one ? " lift lost its name" : " lifts lost their names") + ". Open a nightly backup from before 4 Dec with ", "Open Client File", " to put the names back." }); t.Margin = new Thickness(0, 8, 0, 0); s.Children.Add(t); }
        var st = new UniformGrid { Rows = 1, Margin = new Thickness(-4, 12, -4, 0) }; foreach (string[] x in new[] { new[] { "SESSIONS", n.S("sessions"), "" }, new[] { "LAST 4 WEEKS", n.S("recent"), "" }, new[] { "VOLUME", n.S("volume"), cNow.B("coming") ? "" : n.S("unit") } }) { var q = new StackPanel(); q.Children.Add(CoCap(x[1 - 1])); var v = BSay(x[1], 24, "--text-1", true); v.HorizontalAlignment = HorizontalAlignment.Left; if (x[2] != "") v.Inlines.Add(new Run(" " + x[2]) { FontSize = 14, FontWeight = FontWeights.Normal, Foreground = Look.Brush("--text-2") }); q.Children.Add(v); st.Children.Add(new Border { Child = q, Background = Look.Brush("--surface-2"), CornerRadius = Look.Edge, Padding = new Thickness(12), Margin = new Thickness(4, 0, 4, 0) }); } s.Children.Add(st); return s;
    }
    FrameworkElement CoWeek(Bag w)
    {
        var s = new StackPanel(); s.Children.Add(CoTop("week", w.S("title"), w, d => CoAct("week", d), "week")); var g = new UniformGrid { Rows = 1, Margin = new Thickness(-2, 4, -2, 0) };
        foreach (Bag d in w.L("days"))
        {
            bool on = d.B("on"), now = d.B("now"); string day = d.S("d"); var c = new StackPanel { Margin = new Thickness(2, 0, 2, 0), Background = Brushes.Transparent, ToolTip = d.S("title") }; var n = BSay(d.S("dn"), 12, now ? "--accent" : "--text-muted"); n.HorizontalAlignment = HorizontalAlignment.Center; c.Children.Add(n);
            var t = new Grid { Height = 64 }; if (on) { t.Children.Add(new Border { Height = Math.Max(3, 62 * d.N("h") / 100), VerticalAlignment = VerticalAlignment.Bottom, Background = Look.Brush("--accent"), CornerRadius = new CornerRadius(0, 0, 5, 5) }); var k = BSay(d.S("n"), 14, "--text-1", true); k.VerticalAlignment = VerticalAlignment.Top; k.HorizontalAlignment = HorizontalAlignment.Center; k.Margin = new Thickness(0, 3, 0, 0); t.Children.Add(k); }
            c.Children.Add(new Border { Child = t, Margin = new Thickness(0, 4, 0, 4), CornerRadius = Look.Edge, Background = on ? (Brush)Look.Brush("--surface-2") : Brushes.Transparent, BorderBrush = Look.Brush(now ? "--accent" : on ? "--surface-2" : "--border"), BorderThickness = new Thickness(1) }); var v = Paint.Say(d.S("vol"), 12, Look.Brush("--text-muted")); v.HorizontalAlignment = HorizontalAlignment.Center; c.Children.Add(v); if (on || d.B("past")) CoRight(c, "day", day); g.Children.Add(c);
        }
        s.Children.Add(g); var sum = CoRich(new List<string> { "", w.S("n"), w.N("n") == 1 ? " session, " : " sessions, ", w.S("sets"), " sets, ", w.S("vol"), " " + w.S("unit") }); sum.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(sum); s.Children.Add(CoSay(w.S("was"), "--text-muted", 12)); return s;
    }
    FrameworkElement CoCheck(Bag c)
    {
        var s = new StackPanel(); s.Children.Add(CoTop("checkin", c.S("title"), null, null, null)); var days = c.L("days");
        if (days.Count > 0) { var w = new WrapPanel { Margin = new Thickness(0, 0, 0, 8) }; foreach (Bag d in days) { string day = d.S("d"); bool on = d.B("on"); var b = BBox(Paint.Say(d.S("t"), 12, Look.Brush(on ? "--accent" : "--text-2")), d.S("t"), () => CoAct("check", day)); b.ToolTip = null; if (on) b.BorderBrush = Look.Brush("--accent"); b.Margin = new Thickness(0, 0, 4, 4); w.Children.Add(b); } s.Children.Add(w); }
        var shots = c.L("shots"); if (shots.Count > 0) { var g = new UniformGrid { Columns = Math.Max(3, shots.Count), Margin = new Thickness(-4, 0, -4, 8) }; foreach (Bag f in shots) { var k = new StackPanel { Margin = new Thickness(4, 0, 4, 0) }; BitmapSource m = CoShot(f.S("img")); string nm = f.S("label"); var b = Press(new Border { Height = 180, CornerRadius = Look.Edge, Background = m == null ? null : new ImageBrush(m) { Stretch = System.Windows.Media.Stretch.UniformToFill } }, "See " + nm + " bigger", () => CoBig(nm, m)); b.HorizontalContentAlignment = HorizontalAlignment.Stretch; k.Children.Add(b); k.Children.Add(CoSay(nm, "--text-2", 12)); g.Children.Add(k); } s.Children.Add(g); }
        foreach (object o in (System.Collections.IEnumerable)c.Raw("lines")) { var x = ((object[])o).Select(Convert.ToString).ToArray(); var r = new DockPanel { Margin = new Thickness(0, 4, 0, 4) }; if (x[2] != "") { var ch = Paint.Say(x[2], 12, Look.Brush("--text-muted")); ch.Width = 64; ch.TextAlignment = TextAlignment.Right; DockPanel.SetDock(ch, Dock.Right); r.Children.Add(ch); } var v = BSay(x[1], 14, "--text-1"); v.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(v, Dock.Right); r.Children.Add(v); r.Children.Add(Paint.Trim(Paint.Say(x[0], 14, Look.Brush("--text-2")))); s.Children.Add(r); s.Children.Add(CoLine(0, 0)); }
        foreach (object o in (System.Collections.IEnumerable)c.Raw("words")) { var x = ((object[])o).Select(Convert.ToString).ToArray(); var h = CoCap(x[0].ToUpperInvariant()); h.Margin = new Thickness(0, 12, 0, 2); s.Children.Add(h); s.Children.Add(CoSay(x[1], "--text-1")); }
        if (c.S("empty") != "") s.Children.Add(CoSay(c.S("empty"))); if (shots.Count == 0) { var b = CoPress("Photos", false, () => Go(Bag.Write(new[] { "coach", "check:" + cNow.S("sel") + "|" + c.S("day") }))); b.ToolTip = "Photos are kept with the page"; b.HorizontalAlignment = HorizontalAlignment.Left; b.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(b); } return s;
    }
    static BitmapSource CoShot(string url) { try { int i = url.IndexOf(','); var b = new BitmapImage(); b.BeginInit(); b.CacheOption = BitmapCacheOption.OnLoad; b.StreamSource = new MemoryStream(Convert.FromBase64String(url.Substring(i + 1))); b.EndInit(); b.Freeze(); return b; } catch (Exception x) { Native.Log("a check-in photo: " + x.Message); return null; } }
    void CoBig(string nm, BitmapSource m) { if (m == null) return; Action close; var card = Sheet(nm.ToUpperInvariant(), out close, CoOver); card.Width = double.NaN; card.Children.Add(new Image { Source = m, MaxHeight = ActualHeight - 220, MaxWidth = ActualWidth - 160 }); }
    FrameworkElement CoRecent(Bag r)
    {
        var s = new StackPanel(); s.Children.Add(CoTop("sessions", "RECENT SESSIONS", null, null, null)); if (r.S("left") != "") { var t = CoSay(r.S("left"), "--text-1"); t.Margin = new Thickness(0, 0, 0, 8); s.Children.Add(t); } var list = r.L("list"); int nth = 0;
        foreach (Bag x in list)
        {
            var b = new StackPanel { Background = Brushes.Transparent, Margin = new Thickness(0, nth++ == 0 ? 0 : 12, 0, 0) }; string day = x.S("date"); var h = new DockPanel { Margin = new Thickness(0, 0, 0, 4) }; var vol = Paint.Say(x.S("vol"), 14, Look.Brush("--text-muted")); DockPanel.SetDock(vol, Dock.Right); h.Children.Add(vol); var ti = BSay(x.S("title"), 14, "--text-1", true); DockPanel.SetDock(ti, Dock.Left); h.Children.Add(ti);
            if (x.S("num") != "") { var n = Paint.Say(x.S("num"), 14, Look.Brush("--text-1")); n.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(n, Dock.Left); h.Children.Add(n); } var sum = Paint.Trim(Paint.Say(x.S("sum").Replace(" \u00b7 ", ", "), 12, Look.Brush("--text-muted"))); sum.Margin = new Thickness(12, 0, 12, 0); h.Children.Add(sum); b.Children.Add(h);
            if (x.S("when") != "") b.Children.Add(CoSay(x.S("when"), "--text-muted", 12)); if (x.S("note") != "") b.Children.Add(CoSay(x.S("note")));
            foreach (Bag l in x.L("lifts"))
            {
                var g = new Grid(); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(2, GridUnitType.Star) }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(3, GridUnitType.Star) }); var nm = Paint.Wrap(Paint.Say(l.S("name"), 14, Look.Brush("--text-2")), 20); nm.VerticalAlignment = VerticalAlignment.Top; nm.Margin = new Thickness(0, 0, 12, 0); g.Children.Add(nm);
                var ls = CoSay(""); ls.VerticalAlignment = VerticalAlignment.Top; var sets = l.L("sets"); for (int i = 0; i < sets.Count; i++) { if (i > 0) ls.Inlines.Add(new Run("  ")); ls.Inlines.Add(new Run(sets[i].S("t").Replace(' ', '\u00a0')) { Foreground = Look.Brush(sets[i].B("pr") ? "--accent" : "--text-1") }); } if (l.N("more") > 0) ls.Inlines.Add(new Run("  +" + l.S("more"))); SetColumn(ls, 1); g.Children.Add(ls);
                var in_ = new StackPanel(); in_.Children.Add(g); foreach (object o in (System.Collections.IEnumerable)l.Raw("said")) { var q = (object[])o; var c = CoRich(new List<string> { "Set " + Convert.ToString(q[0]) + "  ", "", Convert.ToString(q[1]) }); c.Margin = new Thickness(0, 2, 0, 2); in_.Children.Add(c); }
                string ex = l.S("id"); object sn = l.Raw("sn"); var p = Press(in_, "Edit " + l.S("name"), () => { var a = new Dictionary<string, object> { { "date", day }, { "ex", ex } }; if (sn != null) a["sn"] = sn; CoAct("train", a); }); p.ToolTip = l.S("at") == "" ? null : l.S("at"); p.HorizontalContentAlignment = HorizontalAlignment.Stretch; p.Padding = new Thickness(0, 4, 0, 4); b.Children.Add(p);
            }
            CoRight(b, "session", day); s.Children.Add(b); if (nth < list.Count) s.Children.Add(CoLine(12, 0));
        }
        if (r.N("more") > 0) { var m = CoPress("Show " + r.S("more") + " More", false, () => CoAct("more")); m.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(m); } return s;
    }
    static Grid CoCols(params double[] w) { var g = new Grid(); foreach (double x in w) g.ColumnDefinitions.Add(new ColumnDefinition { Width = x < 0 ? new GridLength(-x, GridUnitType.Star) : new GridLength(x) }); return g; }
    static void CoCell(Grid g, int c, FrameworkElement e, bool right) { SetColumn(e, c); e.HorizontalAlignment = right ? HorizontalAlignment.Right : HorizontalAlignment.Left; g.Children.Add(e); }
    FrameworkElement CoStrength()
    {
        var s = new StackPanel(); Bag b = cNow.O("strength"); bool has = cNow.Has("strength"); double wide = cNow.O("board").O("at").O("strength").N("w") * (cCw + CGAP) - CGAP - 34;
        if (has)
        {
            s.Children.Add(CoTop("strength", b.S("title"), b, d => CoAct("block", d), "strength")); var sub = CoSay(b.S("sub").Replace(" \u00b7 ", ", "), "--text-muted", 12); sub.TextAlignment = TextAlignment.Center; s.Children.Add(sub);
            if (b.S("empty") != "") { var e = CoSay(b.S("empty")); e.Margin = new Thickness(0, 12, 0, 0); s.Children.Add(e); }
            else
            {
                double sp = Math.Max(80, Math.Min(280, wide * .3)); double[] cols = { -1, sp, 56, 56, 56 }; var th = CoCols(cols); th.Margin = new Thickness(0, 12, 0, 4); CoCell(th, 0, CoCap("LIFT"), false); CoCell(th, 1, CoCap("EACH SESSION"), false); CoCell(th, 2, CoCap("START"), true); CoCell(th, 3, CoCap("BEST"), true); s.Children.Add(th); s.Children.Add(CoLine(0, 0)); int i = 0;
                foreach (Bag l in b.L("lifts")) { var g = CoCols(cols); g.Background = Brushes.Transparent; g.MinHeight = 48; var nm = Paint.Trim(Paint.Say(l.S("name"), 14, Look.Brush("--text-1"))); nm.ToolTip = l.S("name"); nm.Margin = new Thickness(0, 0, 12, 0); CoCell(g, 0, nm, false); CoCell(g, 1, Plot(l.O("plot"), sp - 12, 40, l.S("name"), null), false); CoCell(g, 2, Paint.Say(l.S("start"), 14, Look.Brush("--text-muted")), true); CoCell(g, 3, Paint.Say(l.S("best"), 14, Look.Brush("--text-1")), true); CoCell(g, 4, Paint.Say(l.S("ch"), 14, Look.Brush("--text-muted")), true); CoRight(g, "lift", i++); s.Children.Add(g); s.Children.Add(CoLine(0, 0)); }
                var h = CoCap("EVERY LIFT, AS A SHARE OF ITS START"); h.Margin = new Thickness(0, 16, 0, 8); s.Children.Add(h); s.Children.Add(Plot(b.O("plot"), wide, 180, "Every lift as a share of its start", null)); var lg = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) }; int n = 0;
                foreach (string x in b.W("legend")) { var q = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 16, 4) }; q.Children.Add(new Border { Width = 12, Height = 3, CornerRadius = new CornerRadius(1), Background = Look.Brush("--data-" + ++n), Margin = new Thickness(0, 0, 6, 0) }); q.Children.Add(Paint.Say(x, 12, Look.Brush("--text-2"))); lg.Children.Add(q); } s.Children.Add(lg);
            }
        }
        var rows = cNow.O("all").L("rows"); if (rows.Count == 0) return s; var a = new StackPanel { Background = Brushes.Transparent, Margin = new Thickness(0, has ? 16 : 0, 0, 0) }; if (has) a.Children.Add(CoCap("ALL TIME")); else a.Children.Add(CoTop("strength", "STRENGTH", null, null, null)); double[] cs = { -1, 104, 96, 48 }; var hd = CoCols(cs); hd.Margin = new Thickness(0, 8, 0, 4); CoCell(hd, 0, CoCap("EXERCISE"), false); CoCell(hd, 1, CoCap("BEST SET"), true); CoCell(hd, 2, CoCap("EST. 1RM"), true); CoCell(hd, 3, CoCap("DAYS"), true); a.Children.Add(hd); a.Children.Add(CoLine(0, 0));
        foreach (Bag x in rows) { var g = CoCols(cs); g.MinHeight = 36; var nm = Paint.Trim(Paint.Say(x.S("name"), 14, Look.Brush("--text-1"))); nm.ToolTip = x.S("name"); nm.Margin = new Thickness(0, 0, 12, 0); CoCell(g, 0, nm, false); int c = 1; foreach (string k in new[] { "set", "rm", "days" }) CoCell(g, c++, Paint.Say(x.S(k), 14, Look.Brush("--text-1")), true); a.Children.Add(g); a.Children.Add(CoLine(0, 0)); } CoRight(a, "all"); s.Children.Add(a); return s;
    }

    /* ── the Range ── the print is painted a piece at a time, only near what is in view, and kept while it is the same history */
    const double TILE = 1024; int cRgN; string cRgPrint = ""; double cRgX = -1; readonly Dictionary<int, BitmapSource> cTiles = new Dictionary<int, BitmapSource>();
    void CoRangeKeep() { cRgX = cRgAt == null ? -1 : cRgAt.HorizontalOffset; cRgAt = null; }
    FrameworkElement CoRange(Bag r)
    {
        int n = (int)r.N("n"); string print = r.S("print"); bool same = n == cRgN; if (!same || print != cRgPrint) cTiles.Clear(); cRgN = n; cRgPrint = print; double W = r.N("w"), H = r.N("h"); var s = new StackPanel(); var top = new UniformGrid { Rows = 1, Background = Brushes.Transparent, Margin = new Thickness(0, 0, 0, 4) };
        foreach (Bag x in r.L("stats")) { var t = new TextBlock { VerticalAlignment = VerticalAlignment.Center }; t.Inlines.Add(new Run(x.S("num")) { FontFamily = Look.Display, FontSize = 18, FontWeight = FontWeights.SemiBold, Foreground = Look.Brush("--text-1") }); t.Inlines.Add(new Run(" " + x.S("lab")) { FontSize = 12, Foreground = Look.Brush("--text-2") }); top.Children.Add(t); } CoHead(top, "range"); s.Children.Add(top);
        var info = CoSay(r.S("info"), "--text-muted", 12); info.MinHeight = 32; info.Margin = new Thickness(0, 0, 0, 8); s.Children.Add(info); var c = new Canvas { Width = W, Height = H, Background = Look.Brush("--surface-2"), Cursor = Cursors.Hand, UseLayoutRounding = false };
        var sc = Cornered(new ScrollViewer { Content = c, HorizontalScrollBarVisibility = ScrollBarVisibility.Auto, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled, Focusable = false, HorizontalAlignment = HorizontalAlignment.Stretch }); s.Children.Add(sc); cRgAt = sc; AutomationProperties.SetName(c, string.Join(", ", r.L("stats").Select(x => x.S("num") + " " + x.S("lab")))); var on = new HashSet<int>(); var m = PresentationSource.FromVisual(this); double dpr = m == null ? 1 : m.CompositionTarget.TransformToDevice.M11;
        Action<int, BitmapSource> put = (i, b) => { var im = new Image { Source = b, Width = Math.Min(TILE, W - i * TILE), Height = H, Stretch = System.Windows.Media.Stretch.Fill }; Canvas.SetLeft(im, i * TILE); c.Children.Add(im); }; Action near = () =>
        {
            for (int i = 0; i * TILE < W; i++)
            {
                if (on.Contains(i) || (i + 1) * TILE < sc.HorizontalOffset - 200 || i * TILE > sc.HorizontalOffset + sc.ViewportWidth + 200) continue; on.Add(i); BitmapSource had; if (cTiles.TryGetValue(i, out had)) { put(i, had); continue; } int me = i; double x = i * TILE, w = Math.Min(TILE, W - x);
                brain.Do(() => { string z = brain.CoachAsk("_ctile", n, print, x, w); if (z == "") return; BitmapSource b = Print.Paint(z, x, w, H, dpr); Dispatcher.BeginInvoke(new Action(() => { if (cRgN != n || cRgPrint != print) return; cTiles[me] = b; if (cRgAt == sc) put(me, b); })); });
            }
        };
        sc.ScrollChanged += (o, e) => near(); double to = same && cRgX >= 0 ? cRgX : -1; sc.Loaded += (o, e) => { sc.UpdateLayout(); sc.ScrollToHorizontalOffset(to >= 0 ? to : Math.Max(0, r.N("end") - sc.ViewportWidth)); near(); };
        sc.PreviewMouseWheel += (o, e) => { if (Keyboard.Modifiers == ModifierKeys.Shift) { sc.ScrollToHorizontalOffset(sc.HorizontalOffset - e.Delta); e.Handled = true; } else { e.Handled = true; cScroll.ScrollToVerticalOffset(cScroll.VerticalOffset - e.Delta); } };
        /* a press says what is under it; a pull moves along the years */
        Point from = new Point(); double at = 0; bool down = false, went = false; c.MouseLeftButtonDown += (o, e) => { e.Handled = true; from = e.GetPosition(sc); at = sc.HorizontalOffset; went = false; down = c.CaptureMouse(); }; c.MouseMove += (o, e) => { if (!down) return; double d = e.GetPosition(sc).X - from.X; if (Math.Abs(d) > 4) went = true; if (went) sc.ScrollToHorizontalOffset(at - d); }; c.LostMouseCapture += (o, e) => down = false;
        c.MouseLeftButtonUp += (o, e) => { if (!down) return; e.Handled = true; c.ReleaseMouseCapture(); if (went) return; Point p = e.GetPosition(c); brain.Do(() => { string z = brain.CoachAsk("_crsay", p.X, p.Y); Dispatcher.BeginInvoke(new Action(() => info.Text = z.Replace(" \u00b7 ", ", "))); }); };
        var seg = Seg(r.L("prints").Select(x => new[] { x.S("id"), x.S("name") }), print, v => CoAct("print", v)); seg.Margin = new Thickness(0, 8, 0, 0); seg.Width = 264; seg.HorizontalAlignment = HorizontalAlignment.Left; s.Children.Add(seg); return s;
    }

    /* ── boxes ── */
    void CoClient(Bag a)
    {
        brain.Do(() => { string s = brain.CoachAsk("_carts"); Dispatcher.BeginInvoke(new Action(() => CoClientBox(a, Bag.Read(s).L("l")))); });
    }
    void CoClientBox(Bag a, List<Bag> kinds)
    {
        bool cur = a.S("pid") != ""; Action close; var card = Sheet(cur ? "CLIENT" : "NEW CLIENT", out close, CoOver); var t = OneLine(a.S("name"), "First name"); card.Children.Add(Framed(t)); string on = a.S("animal"); var w = new UniformGrid { Columns = 8 }; Action<string> lit = null; var all = new Dictionary<string, Button>();
        foreach (Bag k in kinds) { string id = k.S("k"); if (!cArts.ContainsKey(id)) cArts[id] = CoArt((object[])k.Raw("art")); var b = Press(CoMon(id, 44), k.S("name"), () => lit(id)); b.Height = 52; b.BorderThickness = new Thickness(2); all[id] = b; w.Children.Add(b); }
        lit = id => { on = id; foreach (var x in all) { x.Value.BorderBrush = x.Key == id ? (Brush)Look.Brush("--accent") : Brushes.Transparent; x.Value.Background = x.Key == id ? Paint.Tint("--accent", .15) : Brushes.Transparent; } }; lit(on); card.Children.Add(new ScrollViewer { Content = w, Height = Math.Max(208, Math.Min(416, ActualHeight - 340)), Margin = new Thickness(0, 12, 0, 0), VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false });
        Action save = () => { string nm = t.Text; if (nm.Trim() == "") { Undo(new List<string> { "Type a name first" }, false); t.Focus(); return; } close(); CoAct("client", a.S("pid"), nm, on, a.N("at")); }; t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } }; card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes(cur ? "SAVE" : "ADD", save))); if (!cur) { t.Focus(); } if (all.ContainsKey(on)) Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() => all[on].BringIntoView()));
    }
    void CoStepBox(Bag a)
    {
        Action close; var card = Sheet("WEIGHT STEP, " + (a.S("name") == "" ? "CLIENT" : a.S("name").ToUpperInvariant()), out close, CoOver); card.Children.Add(Note("What + and \u2212 move by, in " + a.S("unit").ToUpperInvariant() + ". Blank uses yours, " + a.S("yours") + ". An exercise given its own step keeps it.")); var t = OneLine(a.S("cur"), "Weight step"); card.Children.Add(Framed(t)); Action save = () => { string v = t.Text; close(); CoAct("setstep", a.S("pid"), v); }; t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } }; card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); t.Focus(); t.SelectAll();
    }
    void CoFile(Bag f)
    {
        var d = new Microsoft.Win32.SaveFileDialog { FileName = Regex.Replace((f.S("name") == "" ? Bag.Read(f.S("text")).S("name") : f.S("name") + " program"), "[\\\\/:*?\"<>|]+", " ").Trim() + ".json", Filter = "Program|*.json" }; if (d.ShowDialog() != true) return;
        try { File.WriteAllText(d.FileName, f.S("text"), new UTF8Encoding(false)); Undo(new List<string> { f.S("why") == "" ? "Saved. Send it to them, and TRAIN opens it." : f.S("why") + " Saved." }, false); } catch (Exception x) { Undo(new List<string> { "Could not save it: " + x.Message }, false); }
    }
    /* the page takes it in: what is in a client's file is merged row by row, by the time each was written */
    void CoOpenFile()
    {
        var d = new Microsoft.Win32.OpenFileDialog { Filter = "Client files|*.json", Multiselect = true }; if (d.ShowDialog() != true) return; var l = new List<string>(); foreach (string f in d.FileNames) try { l.Add(File.ReadAllText(f, Encoding.UTF8)); } catch (Exception x) { Undo(new List<string> { "Could not read it: " + x.Message }, false); return; }
        /* a check-in may hold photos, which only the page can keep, and a backup is read for lost names there */
        if (l.All(x => Regex.IsMatch(x, "\"kind\"\\s*:\\s*\"motherbase-train\""))) CoAct("take", l); else Go(Bag.Write(new[] { "coach", "take:" + Bag.Write(l) }));
    }
}
