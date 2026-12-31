/* ══════════════ BLOCK, native ══════════════
   BLOCK's Day inside the Main Menu's window, drawn by Windows: the date, the
   days along the top, the routines with their blocks, the bin and the line
   along the bottom. Week and Summary are BlockWeek.cs, Plan is BlockPlan.cs,
   Flow is BlockFlow.cs.

   What it says and writes is shared/block.js, which block/index.html asks
   too. This file only draws, and hands over what was pressed. It is the rest
   of `Board` (Board.cs), as Status.cs is.                                   */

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
    const string BLOCKS = @"
/* The board lives here for as long as the program runs, as it does in the
   page. A menu is a list of functions: they stay here, and the window presses
   one by its number. */
var BB=BlockBook,_bup=0,_bnew=0,_bR={},_bA=null,_bM=[],_bL=null;
function _bplain(h){return String(h==null?'':h).replace(/<br\s*\/?>/g,'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'""').replace(/&amp;/g,'&')}
function _bsay(h){h=String(h).replace(/ — <b>Ctrl\+Z<\/b> to undo| · Ctrl\+Z to undo/g,'');var m=/^([^<]*)<b>(.*?)<\/b>(.*)$/.exec(h),l=(m?[m[1],m[2],m[3]]:[h,'','']).map(_bplain),i=l[0]?0:1;l[i]=l[i].charAt(0).toUpperCase()+l[i].slice(1);return l}
function _bask(kind,q,cur,f,note){_bA=f;_bR.ask={kind:kind,q:q,cur:cur==null?'':String(cur),note:note||''}}
/* a time typed the way he types one; nothing typed clears it */
function _btime(f){return function(v){v=String(v==null?'':v).trim();if(!v)return f('');var p=BB.parseTime(v);if(p)f(p);else _bR.bad='Could not read '+v+' as a time'}}
function _bclock(v){return v?BB.fmt(BB.hm2min(v)):''}
Object.assign(BB.ui,{render:function(){BB.saveQuiet()},toast:function(h){_bR.say=_bsay(h)},beep:function(k){_bR.cue=k},
  ask:function(q,c,f){_bask('words',q.replace(/ \((?:like|a time)[^)]*\)$/,''),c,f)},time:function(q,c,f){_bask('time',q.replace(/ \(HH:MM\)/,''),_bclock(c),_btime(f))},
  sure:function(q,y,n){_bask('sure',q,'',function(v){if(v==='1')y();else if(n)n()})},
  link:function(c,f){_bask('words','Where it goes',c,function(v){f(String(v||'').trim())},'A web address. Leave it empty to take the link off.')},
  undo:function(s,f){_bR.say=_bsay(s);_undo=function(){f();BB.flush()}},
  backfill:function(r){_bask('day','Which day was it done?',Day.shift(Day.today(),-1),function(d){if(d&&d<=Day.today())BB.rhToggle(r,d,true)});_bR.ask.max=Day.today()},
  often:function(r){var e=r.kind=='every',o={},k=Object.keys(e?BB.RH_UNIT:BB.RH_PER);k.forEach(function(x){o[x]=e?BB.RH_UNIT[x][1]:BB.RH_PER[x].how});
    _bask('often','How often','',function(v){v=String(v).split('|');BB.rhSetOften(r,v[0],v[1])});Object.assign(_bR.ask,{every:e?1:0,n:e?r.n:r.times,unit:e?r.unit:BB.rhPer(r),keys:k,opts:o})},show:function(v){_bR.see=v},naming:function(id){_bR.name=id},whole:function(){},
  later:function(f,ms){_bL=f;_bR.later=ms}});
function _brh(){return JSON.stringify(Rec.all('rhythm').map(function(r){return BB.rhTick(Object.assign({id:r.key},r.payload))}).filter(Boolean))}
function _bboot(){_bup=1;BB.boot(null);BB.pullDone()}
/* one press: what it changed is written before this returns, and can be taken back */
function _brun(f){
  if(!_bup)_bboot();_undo=null;_bR={};var h=BB.HIST,was=h[h.length-1];f();
  if(h.length&&h[h.length-1]!==was){if(!_undo)_undo=function(){_bR={};BB.undo();BB.pullDone();BB.save();BB.flush()};BB.save()}
  BB.flush();if(_undo)_bR.undo=1;return JSON.stringify(_bR)}
function _banswer(v){var f=_bA;_bA=null;return _brun(function(){if(f)f(v)})}
function _blate(){var f=_bL;_bL=null;return _brun(function(){if(f)f()})}
function _bpub(){if(!_bup)return '';BB.pushLib();BB.publishToday();return ''}
function _btok(c){var m=/--[\w-]+/.exec(c);return m?m[0]:c}
function _bblock(L,r){
  var it=r.it,m=BB.blockSay(L.id,it,r),t=BB.topWay(L.id,it);
  ['startTip','checkTip','effortTip','priTip'].forEach(function(k){m[k]=_bplain(m[k])});m.flags=m.flags.map(function(f){return {s:f.text,bad:f.bad||0,tip:_bplain(f.tip)}});
  if(m.gap)m.gap={s:m.gap.text,mins:m.gap.mins,tip:_bplain(m.gap.tip)};if(m.days)m.days={s:m.days.text,tip:_bplain(m.days.tip)};
  m.lv=BB.energyOf(it);m.ec=_btok(BB.ECOL[m.lv]);m.sel=BB.SEL.has(it.id)?1:0;m.noteOpen=it.noteOpen?1:0;m.st=r.s;m.en=r.e;m.min=BB.blockMin(it.dur);
  if(t)m.top={prev:t.prev?t.prev.id:'',name:t.prev?t.prev.name:'',lo:t.prev?1-t.prev.dur:-240,hi:it.dur-1};return m}
function _blane(L){
  var o=BB.laneSay(L),sc=BB.schedule(L.id),now=BB.nowMin(),S=BB.S;
  o.by=L.target?BB.fmt(BB.hm2min(L.target)):'';o.tip=_bplain(o.tip);o.shareTip=_bplain(o.shareTip);o.loadTip=_bplain(o.loadTip);o.tags=o.tags.map(function(t){return {s:t.text,tone:t.tone,tip:_bplain(t.tip)}});if(o.heavy)o.tags.push({s:o.heavy.text,tone:'warn',tip:_bplain(o.heavy.tip)});
  if(o.load)o.load=o.load.map(function(x){return {m:x[0],c:_btok(BB.ECOL[x[1]])}});o.focus=L.id===BB.focusId?1:0;o.mins=BB.sizeable(L).reduce(function(a,b){return a+b.dur},0);o.least=BB.sizeable(L).length;
  var line=S.nowline&&L.nowline!==false&&!L.byPri&&L.start!=null&&sc.length&&now>=BB.startMin(L)&&now<=BB.laneEnd(L.id);if(line)o.now=now;
  var view=L.byPri?sc.slice().sort(function(a,b){return ((a.it.pri||9)-(b.it.pri||9))||(a.s-b.s)}):sc;o.byPri=L.byPri?1:0;
  o.blocks=view.map(function(r){return _bblock(L,r)});return o}
function _bopen(free){if(!_bup)_bboot();if(free&&_bnew){_bnew=0;_bR={};BB.adoptRows();if(BB.pullDone())BB.saveQuiet()}BB.fresh()}
/* ── Week and Summary ── */
function _brow(x){var o=Object.assign({},x,{id:x.r.id,name:x.r.name,color:x.r.color||BB.PAL[0]});delete o.r;if(o.streakTip)o.streakTip=_bplain(o.streakTip);return o}
function _bruns(h){return String(h||'').split(/<\/?b>/).map(_bplain)}
function _bfoot(o){o.foot=BB.footSay();o.foot.tip=_bplain(o.foot.tip);o.due=BB.dueCount();o.today=o.day=Day.today();o.bad=BB.RULECHK.count;BB.flush();return JSON.stringify(o)}
function _bweek(free,ym){
  _bopen(free);var w=BB.weekSay(),h=BB.habitsSay(),e=BB.everySay(),m=BB.monthSay(ym),o={v:'week',week:w,every:e,habits:h,month:m,units:{},pers:{},perKeys:Object.keys(BB.RH_PER)};
  ['day','week','month'].forEach(function(k){o.units[k]=BB.RH_UNIT[k][1]});o.perKeys.forEach(function(k){o.pers[k]=BB.RH_PER[k].how});delete w.opts;
  w.cols.forEach(function(c){c.meta.forEach(function(x){if(x.tip)x.tip=_bplain(x.tip)});c.groups.forEach(function(g){g.rows.forEach(function(x){x.tip=_bplain(x.tip);x.ckTip=_bplain(x.ckTip)})})});
  [e,h].forEach(function(s){s.groups.forEach(function(g){g.rows=g.rows.map(_brow);g.rows.forEach(function(x){if(x.grid)x.grid.cols.forEach(function(c){c.days=c.days.map(function(d){return d?d.on+'|'+d.d:''})})})})});
  m.rows=m.rows.map(_brow);return _bfoot(o)}
function _bfrom(){if(!_bup)_bboot();return BB.weekCols()[0].key}
function _bsum(free){_bopen(free);var m=BB.sumSay();m.advice.forEach(function(a){a.html=_bruns(a.html.replace(/ — /g,', '));a.dim=_bruns(a.dim)});m.history.forEach(function(h){h.tip=_bplain(h.tip).replace(/—/g,'none')});m.spark.forEach(function(x){x.tip=x.tip.replace(' — ',', ')});m.cards.forEach(function(c){c.big=c.big=='—'?'\u2013':c.big;if(c.tip)c.tip=c.tip.replace(' — ',', ')});return _bfoot({v:'sum',sum:m})}
function _bday(q,free){
  _bopen(free);var S=BB.S,key=BB.viewKey(),col=BB.viewCol(),dl=BB.dayLanes(col),fit=BB.fitSay(key),M=BB.M(),on=BB.LANES().map(function(l){return l.id});
  var foot=BB.footSay();foot.tip=_bplain(foot.tip);
  var o={v:'day',due:BB.dueCount(),day:key,today:Day.today(),label:BB.dateLabel(key),none:BB.variant(BB.dayForDate(key))?0:1,fit:fit?{s:fit.label,tip:fit.tip}:null,bad:BB.RULECHK.count,
    tabs:S.variants.map(function(v){var t=BB.tabSay(v);t.tip=_bplain(t.tip).replace(/ — /g,', ');return t}),hid:S.binHidden?1:0,shelfOn:S.binTab=='routines'?1:0,gap:S.gap||0,prop:S.proportional?1:0,foot:foot,
    tucked:dl.hidden.length?BB.tuckedSay(dl.hidden):'',lanes:dl.lanes.map(_blane),also:[]};
  if(!dl.lanes.length){o.empty=BB.emptySay();o.fresh=S.lanes.length?0:1}
  if(!col.isFuture&&(S.rhythms||[]).length)o.also=BB.rhFor(key,BB.rhLog()).map(function(x){return {id:x.r.id,name:x.r.name,color:x.r.color||BB.PAL[0],why:x.why,tone:x.tone||'',done:x.done?1:0}});
  if(o.hid)o.bin={};else if(o.shelfOn)o.shelf=S.lanes.map(function(L){return {id:L.id,name:L.name,on:on.indexOf(L.id)>-1?1:0,n:BB.laneCount(L)}});
  else{var b=BB.binSay(q),t=BB.focusLaneObj();o.bin={bare:b.bare?1:0,to:t?t.name:'',tpls:b.tpls.map(function(t){return {id:t.id,name:t.name,n:t.blocks.length,mins:BB.dur2s(t.blocks.reduce(function(a,x){return a+x.dur},0)),list:t.blocks.slice(0,8).map(function(x){return x.name}).join('\n')}}),
    cats:b.cats.map(function(c){return {name:c.name,blocks:c.blocks.map(function(x){var e=x.energy||2;return {id:x.id,name:x.name,color:x.color,dur:BB.dur2s(x.dur),lv:e,ec:_btok(BB.ECOL[e]),say:BB.ENAME[e]}})}}),
    gone:b.gone.length,goneSay:b.gone.map(function(x){return x.name}).join(', ')}}
  BB.flush();return JSON.stringify(o)}
/* ── Plan ──
   A drawing of it names a quest, an event, a routine or a block by its place
   in the lists it was drawn from. They are kept here with the drawing's number,
   so a press on one from a moment ago still means the thing that was pressed. */
var _bpl={n:0,s:'',l:[]};
function _bplq(P,x){P.xs.push(x);return P.xs.length-1}
function _bplr(P,r){var x=r.x;return {q:_bplq(P,x),s:x.text,time:r.time,col:_btok(r.col||''),done:x.done?1:0,at:x.at?1:0}}
function _bplan(free){
  _bopen(free);var d=BB.plDate(),V=BB.planSay(d),D=V.D,g=BB.googleBusy(d),C=BB.planCal(D,V.qs,V.evs,g,null),P={D:D,C:C,d:d,xs:[],un:D.untimed,lo:D.loose},row=function(r){return _bplr(P,r)};
  var ev=function(e){var x=e.ev;return {q:_bplq(P,x),ev:1,name:x.text,s:e.s,len:x.dur||0,col:e.col,ncol:e.ncol,time:BB.plSpan(e.s,e.s+(x.dur||0))}},sp=BB.plSplit();
  var hrs=[];for(var m=0;m<=1440;m+=60)hrs.push(BB.fmt(m).replace(':00',''));
  var o={day:V.day,rel:V.rel,name:V.name,date:d,logd:V.log.d,h24:BB.S.h24?1:0,hrs:hrs,now:d===Day.today()?BB.nowMin():-1,addTip:V.addTip,sum:V.sum,split:sp,open:BB.PL.open||'',google:C.hasEv?1:0,
    allDay:V.allDay.map(function(x){return {q:_bplq(P,x),s:x.text}}),
    evs:C.events.map(function(e){return e.ev?ev(e):{name:e.t,s:e.s,e:e.e,col:e.col,ncol:e.ncol,time:BB.fmt(e.s)+' - '+BB.fmt(e.e)}}),
    quests:C.quests.map(function(q){if(q.ev)return ev(q);var x=q.x,z=BB.plQEnd(x);return {q:_bplq(P,x),name:x.text,src:BB.plSrc(x),done:x.done?1:0,hue:_btok(V.qCol(x)||''),s:q.s,e:q.e,len:Math.max(5,z-q.s),col:q.col,ncol:q.ncol,tip:x.text+', '+BB.fmt(q.s)+(z>q.s?' - '+BB.fmt(z):'')}}),
    pieces:C.pieces.map(function(p){return {id:p.L.id,name:p.L.name,s:p.s,e:p.e,col:p.col,ncol:p.ncol,hue:_btok(p.color),own:p.L.color?1:0,first:p.first?1:0,time:BB.fmt(p.s)+' - '+BB.fmt(p.e),len:BB.plLen(p.mins),
      blocks:p.blocks.map(function(b,i){var w=BB.plTopWay(p,i);return {name:b.it.name,s:b.s,e:b.e,hue:_btok(b.it.color||'--text-muted'),aim:b.aim?_btok(b.aim.col):'',prev:w.prev?1:0,step:w.step,lo:w.lo,hi:w.hi,tip:b.it.name+', '+BB.fmt(b.s)+' - '+BB.fmt(b.e)+(b.aim?', '+b.aim.text:'')}})}}),
    aims:V.aims.map(function(a){return {s:a.text,col:_btok(a.col),ok:a.ok,why:a.why,rows:a.rows.map(row)}}),noAims:V.noAims,noRows:V.noRows,
    untimed:V.untimed.map(function(u){return {s:u.name,how:u.how,col:_btok(u.col),tip:u.tip}}),loose:V.loose.map(function(b){return {s:b.name,how:b.how,col:_btok(b.col),tip:b.tip}}),noTime:V.noTime.map(row),allOn:V.allOn,
    three:V.three?{head:V.three.head.replace(' \u00b7 ',', '),offTip:V.three.offTip,pickTip:V.three.pickTip,swapTip:V.three.swapTip,rows:V.three.rows.map(function(r){return {q:_bplq(P,r.x),s:r.x.text,done:r.x.done?1:0,on:r.on,swap:r.swap}})}:null,
    hint:V.hint,rest:V.rest.map(row),noRest:V.noRest,log:{day:V.log.day.replace(' \u00b7 ',', '),line:V.log.line,none:V.log.none,rows:V.log.rows.map(function(r){return Object.assign({},r,{col:_btok(r.col||'')})})}};
  var r=D.rts.filter(function(x){return x.L.id===BB.PL.open})[0];
  if(r){var w=BB.planPop(r,d,D);P.pop={r:r,rows:w.rows};o.pop={name:r.L.name,head:w.head.replace(' \u00b7 ',', '),fut:w.fut,day:V.day,rows:w.rows.map(function(x){return {name:x.it.name,done:x.done,flags:x.flags.replace(/ \u00b7 /g,', '),at:x.at,len:x.len,hue:_btok(x.it.color||'--text-muted'),aim:x.b.aim?_btok(x.b.aim.col):''}})}}
  var s=JSON.stringify(o);if(s!==_bpl.s){_bpl.s=s;_bpl.n++}P.n=_bpl.n;_bpl.l=_bpl.l.filter(function(x){return x.n!==P.n}).concat(P).slice(-8);
  BB.flush();return JSON.stringify({v:'plan',n:_bpl.n,due:BB.dueCount(),day:d,today:Day.today(),plan:o})}
/* ── Flow ──
   `tall` is the height the window last drew a box at: the lines are laid
   between boxes of that height. */
var _bflof=[];
function _bflow(free,tall){
  _bopen(free);var m=BB.flSay(),o;
  if(m.missing||m.none)o={none:1};else{
    var L=BB.flLines(m,tall),s=m.side;_bflof=L.offers.map(function(x){return x.o});if(s.v=='box')s.at=_bclock(s.at);if(s.v=='arrow')s.gap=s.gap==null?'':String(s.gap);
    o={id:m.f.id,name:m.name,start:m.start,connect:m.connect,plan:m.plan?1:0,kinds:m.kinds,boxes:m.boxes,side:s,tall:tall,w:L.w,h:L.h,pad:L.pad,
      lines:L.lines.map(function(a){return {id:a.id,gold:a.gold,dash:a.dash,p:[].concat.apply([],a.pts)}}),chips:L.chips.map(function(c){return Object.assign({},c,{to:(m.as.filter(function(a){return a.id==c.id})[0]||{}).b})}),
      offers:L.offers.map(function(x){return Object.assign({},x,{o:0,key:x.o.key})})}}
  BB.flush();return JSON.stringify({v:'flow',due:BB.dueCount(),day:Day.today(),today:Day.today(),flow:o})}
BB.ui.flowNaming=function(){_bR.fname=1};
function _bflact(k,a){
  var of=function(){return _bflof.filter(function(x){return x.key==a[0]})[0]};
  if(k=='take'||k=='no'){var o=of();if(o)BB[k=='take'?'flTake':'flDismiss'](o)}
  else if(k=='entries')Rec.setting('block','flowEntries',a[0]);
  else if(k=='at')_btime(function(v){BB.flSetBox(a[0],{at:v||null})})(a[1]);
  else if(k.slice(0,2)=='fl'&&BB[k])BB[k].apply(null,a)}
/* what QUESTS's own menu ends with */
BB.ui.noteItems=function(x){
  var J=Journal,l=[],un=function(say,back){if(back)BB.ui.undo(say,back)};if(!x||x.kind!='todo')return l;
  if(!x.done&&!x.cancelled&&!x.movedAway){
    l.push({label:'Move to tomorrow',fn:function(){un('Moved to tomorrow',J.moveToTomorrow(x.date,x.key,'block',x.day))}});
    l.push({label:'Move to a day',fn:function(){_bask('day','Which day?',Day.shift(Day.today(),1),function(d){if(d)un('Moved to '+Day.label(d),J.moveTo(x.date,x.key,'block',x.day,d))})}})}
  l.push({label:x.link?'Change the link':'Link it',fn:function(){BB.ui.link(x.link||'',function(v){if(v!==(x.link||''))un(v?'Linked':'Link removed',J.patchNote(x.date,x.key,{link:v},'block'))})}});
  l.push(x.cancelled?{label:'Put it back',fn:function(){un('Put back',J.cancel(x.date,x.key,false,'block'))}}:{label:'Cancel it',fn:function(){un('Cancelled',J.cancel(x.date,x.key,true,'block'))}});return l};
function _bplmenu(k,n,i,j){
  var P=_bpl.l.filter(function(p){return p.n===n})[0];if(!P)return [];
  if(k=='q')return BB.plQuestMenu(P.xs[i]);if(k=='r'){return BB.planLaneMenu(P.C.pieces[i].L,P.d)}
  if(k=='b')return BB.plBlockMenu(P.D,P.pop.r.L,P.pop.rows[i].it,P.d);return []}
/* a press or a drop on one drawing of Plan: its number, what, which one, and by how much */
function _bplact(n,k,i,a,b){
  if(k=='go')return BB.plGo(a===0?BB.plDefault():Day.shift(BB.plDate(),a));if(k=='on')return BB.plGo(a);if(k=='log'){BB.PL.logD=Day.shift(BB.PL.logD||Day.shift(BB.plDate(),-1),a);return}
  if(k=='open'){BB.PL.open=BB.PL.open===i?null:i;return}if(k=='add')return BB.plAddQuest();
  var P=_bpl.l.filter(function(p){return p.n===n})[0];if(!P){_bR.bad='The board changed. Try again.';return}
  var x=P.xs[i],pc=P.C.pieces[i],R=P.pop&&P.pop.r;
  if(k=='tick')BB.plTickQuest(x);else if(k=='time')BB.plTimeQuest(x,a);else if(k=='size')BB.plSizeQuest(x,a);else if(k=='top')BB.plTopQuest(x,a);
  else if(k=='pick')BB.plPick(x);else if(k=='swap')BB.plSwap(x);else if(k=='off')BB.plUnpick(x);
  else if(k=='evmove')BB.plMoveEvent(x,a,b);else if(k=='evdrop')BB.plDropEvent(x);
  else if(k=='lane')BB.plNudgeRoutine(pc.L,a);else if(k=='lsize')BB.plSizeRoutine(pc,a);
  else if(k=='bsize')BB.plSizeBlock(pc.blocks[a].it,b);else if(k=='btop')BB.plTopBlock(pc.blocks[a],BB.plTopWay(pc,a).prev,b);
  else if(k=='untimed')BB.plMoveRoutine(P.un[i].L,a);else if(k=='loose')BB.plMoveBlock(P.lo[i].it,a,true);
  else if(k=='pop')BB.plMoveBlock(P.pop.rows[i].it,a,false);else if(k=='new')BB.plNewBlock(P.D,R.L);
  else if(k=='poptick'){var it=P.pop.rows[i].it;BB.plTickBlock(P.D,R.L,it,P.d);if(!_bR.say)_undo=function(){_bR={};BB.plTickBlock(P.D,R.L,it,P.d);BB.flush()}}}
/* the event box: what is typed in it, read. `i` is the event being changed, or -1 */
function _bevread(a,z){var A=String(a||'').trim(),Z=String(z||'').trim(),p=A?BB.parseTime(A):'',q=Z?BB.parseTime(Z):'';return {a:p,z:q,bad:A&&!p?A:Z&&!q?Z:''}}
function _bev(a,z,was){
  var r=_bevread(a,z);if(r.bad)return JSON.stringify({bad:1});var o={at:r.a?BB.hm2min(r.a):-1,len:0,a:_bclock(r.a),z:_bclock(r.z)},w=was?BB.parseTime(was):'';
  if(!r.a)o.z='';else if(r.z){if(w&&w!==r.a){r.z=BB.hhmm(BB.hm2min(r.z)-BB.hm2min(w)+BB.hm2min(r.a));o.z=_bclock(r.z)}o.len=(BB.hm2min(r.z)-BB.hm2min(r.a)+1440)%1440}return JSON.stringify(o)}
function _bevsave(n,i,d,text,a,z,was){return _brun(function(){
  if(!text.trim()){_bR.bad='No name';return}var r=_bevread(a,z);if(r.bad){_bR.bad='Could not read '+r.bad+' as a time';return}
  var P=_bpl.l.filter(function(p){return p.n===n})[0];if(i>=0&&!P){_bR.bad='The board changed. Try again.';return}
  BB.plSaveEvent(d,i>=0?P.xs[i]:null,text,r.a,r.z,was?BB.parseTime(was):'');_bR.shut=1})}
/* ── menus ── */
function _blist(l){return l.map(function(x){
  if(x.sep)return {t:'-'};if(x.head!=null)return {t:'h',s:_bplain(x.head)};if(x.pal)return {t:'p',pal:x.pal.map(function(c){return {c:c.color,s:c.label,on:c.on?1:0,n:_bM.push(c.fn)-1}})};
  var o={s:_bplain(x.label),k:/[a-z0-9]/i.test(x.k||'')?x.k:'',red:x.danger?1:0,keep:x.keepOpen?1:0};if(x.check!=null)o.on=x.check?1:0;
  if(x.sub)o.sub=_blist(typeof x.sub=='function'?x.sub():x.sub);else o.n=_bM.push(x.fn)-1;return o})}
function _bmenu(kind,a,b,n){
  var S=BB.S,f=function(id){return BB.findItem(id)},l=[],L;_bM=[];
  if(kind.slice(0,2)=='pl')l=_bplmenu(kind.slice(2),a,b,n);
  if(kind=='flows')l=BB.flMenu();if(kind=='flb')l=BB.flBoxMenu(a);if(kind=='fla')l=BB.flArrowMenu(a);if(kind=='flat')l=BB.flAtMenu(a)||[];
  if(kind=='day')l=BB.dayMenu(BB.variant(a));
  if(kind=='lane'){L=BB.lane(a);l=BB.laneMenu(L);var i=l.findIndex(function(x){return x.label=='Sort by priority'});l.splice(i+1,0,{label:'Just show them by priority',check:!!L.byPri,fn:function(){L.byPri=!L.byPri;BB.save()}})}
  if(kind=='block'){if(BB.SEL.size>1&&BB.SEL.has(b))l=BB.selMenu();else l=BB.blockMenu(a,f(b).it)}
  if(kind=='rh')l=BB.rhMenu(S.rhythms.filter(function(r){return r.id==a})[0]);
  if(kind=='fits')l=BB.whatFits(a,f(b).i,n);
  if(kind=='pri')l=BB.priMenu(f(a).it);
  if(kind=='add')l=BB.addLaneMenu();if(kind=='target')l=BB.targetMenu();if(kind=='fit')l=BB.fitSay(BB.viewKey()).menu();
  if(kind=='starts')l=BB.weekStartMenu();
  if(kind=='wday')l=[{head:BB.DAYS[a]},{label:'None',check:!b,fn:function(){BB.setWeekday(a,'')}}].concat(BB.templates().map(function(x){return {label:x.name,check:x.id==b,fn:function(){BB.setWeekday(a,x.id)}}}));
  if(kind=='bin')l=BB.binMenu(S.lib.filter(function(x){return x.id==a})[0]);if(kind=='shelf')l=BB.shelfMenu(BB.lane(a));
  if(kind=='new')l=[{head:'Build a day'},{label:'A day that repeats',fn:function(){BB.newDay(false)}},{label:'A one-off for '+BB.dateLabel(BB.viewKey()),fn:function(){BB.newDay(true)}}];
  /* the same way out twice reads as two ways out */
  var seen={};if(kind!='flows')l=l.filter(function(x){if(!x.label)return true;var k=x.label;if(seen[k])return false;seen[k]=1;return true});
  _bM.S=BB.S;return JSON.stringify({l:_blist(l)})}
function _bpress(n){return _brun(function(){if(_bM.S!==BB.S){_bR.bad='The board changed. Try again.';return}var f=_bM[n];if(f)f()})}
/* ── everything else that is pressed, dragged or typed ── */
function _bact(j){var a=JSON.parse(j),k=a[0],x=a[1],y=a[2],z=a[3],S;return _brun(function(){
  S=BB.S;var f=BB.findItem(k=='check'||k=='skip'||k=='top'?y:x),it=f&&f.it,L=BB.lane(x),spot=function(lid,b,not){var l=BB.items(lid).filter(function(i){return i.id!=not}),i=b?l.findIndex(function(q){return q.id==b}):-1;return i<0?l.length:i};
  if(k=='step')BB.goDate(BB.shiftDate(BB.viewKey(),x));else if(k=='go')BB.goDate(x||Day.today());
  else if(k=='tab'){S.current=x;BB.save()}
  else if(k=='check'){var c=BB.viewCol(),l0=BB.lane(x),h0=BB.HIST.length;if(!it)return;BB.pressCheck(x,it);if(!_bL)_undo=function(){_bR={};var g=BB.findItem(y);if(g&&BB.viewKey()==c.key)BB.pressCheck(x,g.it);BB.flush()}}
  else if(k=='skip'){if(it)BB.setSkippedOn(it,BB.viewCol(),BB.lane(x))}
  else if(k=='dur'){if(it)BB.setDur(it,parseInt(y))}else if(k=='step1'){if(it)BB.stepDur(it,y)}
  else if(k=='at'){if(it)_btime(function(v){BB.setAt(it,v)})(y)}else if(k=='end'){if(it&&String(y).trim())_btime(function(v){BB.setEnd(it,z,v)})(y)}
  else if(k=='effort'){if(it)BB.cycleEffort(it)}else if(k=='name'){if(it)BB.renameBlock(it,y)}
  else if(k=='note'){if(it){BB.setNote(it,y);it.noteOpen=false;BB.save()}}
  else if(k=='move')BB.moveBlock(x,y,y?spot(y,z,x):0);
  else if(k=='drop'){var src=(x=='tpl'?S.templates:S.lib).filter(function(q){return q.id==y})[0];if(src){if(x=='tpl')BB.applyTemplate(src,z,spot(z,a[4]));else BB.addItem(z,src,spot(z,a[4]))}}
  else if(k=='use'){src=(x=='tpl'?S.templates:S.lib).filter(function(q){return q.id==y})[0];var to=BB.focusLaneObj();if(!to)_bR.bad='Add a routine first';else if(src){if(x=='tpl')BB.applyTemplate(src,to.id);else BB.useLib(src)}}
  else if(k=='unbin'){src=(x=='tpl'?S.templates:S.lib).filter(function(q){return q.id==y})[0];if(src){if(x=='tpl')BB.dropTemplate(src);else BB.dropLib(src)}}
  else if(k=='lane')BB.putLane(x,y)&&BB.save();
  else if(k=='top'){var t=it&&BB.topWay(x,it);if(t)BB.sizeTop(x,it,t,z)}else if(k=='stretch')BB.sizeLane(L,y);
  else if(k=='lname'){if(y.trim()!=L.name){BB.snap();L.name=y.trim()||'Routine'}}
  else if(k=='start')_btime(function(v){if(v)BB.setLaneStart(L,v)})(y);else if(k=='ease')BB.easeLaneStart(L);else if(k=='timed'){BB.snap();L.start='09:00'}
  else if(k=='target')_btime(function(v){BB.snap();L.target=v})(y);
  else if(k=='focus')BB.focusId=x;
  else if(k=='sel'){if(y&&BB.SEL.size&&f){var ids=f.arr.map(function(q){return q.id}),last=Array.from(BB.SEL).filter(function(q){return ids.indexOf(q)>-1}).pop(),p=ids.indexOf(last),q0=ids.indexOf(x);if(p>-1)ids.slice(Math.min(p,q0),Math.max(p,q0)+1).forEach(function(q){BB.SEL.add(q)});else BB.SEL.add(x)}else if(BB.SEL.has(x))BB.SEL.delete(x);else BB.SEL.add(x)}
  else if(k=='all')BB.LANES().forEach(function(l){BB.items(l.id).forEach(function(q){BB.SEL.add(q.id)})});
  else if(k=='unsel')BB.clearSel();
  else if(k=='delsel'){var P=BB.selected();if(P.length){BB.snap();P.forEach(function(q){var g=BB.findItem(q.it.id);if(g)g.arr.splice(g.i,1)});BB.SEL.clear();_bR.say=['','',P.length+(P.length==1?' block removed':' blocks removed')]}}
  else if(k=='fl')_bflact(x,a.slice(2));
  else if(k=='pl')_bplact(x,y,z,a[4],a[5]);else if(k=='split')Rec.setting('block','planSplit',x);
  else if(k=='untuck')BB.untuck();
  else if(k=='set'){S[x]=y;BB.save()}
  else if(k=='gap'){S.gap=Math.max(0,Math.min(60,(S.gap||0)+x));BB.save()}
  else if(k=='make')BB.makeLib(x,y,z,a[4]);
  else if(k=='back')BB.bringBack(BB.binSay('').gone);
  else if(k=='has'){if(BB.dayHas(BB.M(),x))BB.removeLaneFromDay(x);else BB.addLaneToDay(x)}
  else if(k=='blank')BB.blankBlock(L);else if(k=='routine')BB.newRoutine();
  else if(k=='wtick'){BB.weekTick(x,y,z,a[4]);if(!_bR.say)_undo=function(){_bR={};BB.weekTick(x,y,z,a[4]);BB.flush()}}
  else if(k=='turnon')BB.turnOn(x,y);
  else if(k=='rhadd'){if(BB.rhAddNew(x,y,z,a[4],a[5]))_bR.added=x}
  else if(k=='rhd'){r=S.rhythms.filter(function(q){return q.id==x})[0];d=y||Day.today();if(r){BB.rhToggle(r,d);_undo=function(){BB.rhToggle(r,d);BB.flush()}}}
  else if(k=='since')BB.countFrom(x);else if(k=='wipe')BB.wipeLog();else if(k=='halve')BB.sumHalve(x,y);else if(k=='cut')BB.sumCut(x,y);
  else if(k=='rh'){var r=S.rhythms.filter(function(q){return q.id==x})[0],d=BB.viewKey();if(r){BB.rhToggle(r,d);_undo=function(){BB.rhToggle(r,d);BB.flush()}}}
})}
";
    /* BLOCK reads every row of its own, however old, and the ticks of its Every
       and Habits lines. Older days' notes and ticks come when one is looked at. */
    static readonly string[] BLOCK_OWN = { "lane", "routine", "item", "rhythm", "shift", "blockday" };
    bool blocks; string rhIds = "";
    void Blocks(string day)
    {
        Stat(day);
        if (blocks) return;
        blocks = true; var q = new List<string[]>();
        foreach (string x in BLOCK_OWN) Ask(null, q, x, "");
        Ask(null, q, "setting", "key like 'block.%' and key <> 'block.log'");
        rules.Feed(rows, q);
        rules.Run(File.ReadAllText(System.IO.Path.Combine(Native.Shared, "block.js"), Encoding.UTF8)); rules.Run(BLOCKS);
        Habits(null);
    }
    bool Habits(HashSet<string> t)
    {
        string ids = rules.Ask("_brh()").ToString(); bool more = ids != rhIds; rhIds = ids;
        var q = new List<string[]>();
        foreach (object id in (System.Collections.IEnumerable)new System.Web.Script.Serialization.JavaScriptSerializer().DeserializeObject(ids)) Ask(more ? null : t, q, "tick", "key = ?", Convert.ToString(id));
        return q.Count > 0 && rules.Feed(rows, q);
    }
    bool BlockAgain(HashSet<string> t)
    {
        if (!blocks) return false;
        var q = new List<string[]>(); foreach (string x in BLOCK_OWN) Ask(t, q, x, "");
        bool some = q.Count > 0 && rules.Feed(rows, q); some |= Habits(t);
        rules.Run("_bnew=1"); return some;
    }
    /* Week and Summary: a week that starts before what is held, the walks and the old one-row history come in first */
    bool blockOld;
    public string BlockSee(string view, bool free, string ym, double tall)
    {
        Blocks(""); if (view == "week") { Blocks(rules.Ask("_bfrom()").ToString()); return rules.Do("_bweek", free ? 1 : 0, ym); }
        if (view == "flow")
        {   /* a letter beside each day a path was taken needs that day's readings */
            string s = rules.Do("_bflow", free ? 1 : 0, tall); if (Bag.Read(s).O("flow").Has("side") && Bag.Read(s).O("flow").O("side").L("back").Count == 0) return s;
            bool more = Looks(Ago(30)); more |= Looks(Ago(15)); more |= Looks(Ago(1)); return more ? rules.Do("_bflow", free ? 1 : 0, tall) : s;
        }
        if (view == "plan")
        {   /* the night before may be further back than what is held */
            string s = rules.Do("_bplan", free ? 1 : 0); Bag p = Bag.Read(s).O("plan"); bool more = Looks(p.S("logd")); more |= Looks(p.S("date"));
            return more ? rules.Do("_bplan", free ? 1 : 0) : s;
        }
        if (!blockOld) { blockOld = true; var q = new List<string[]>(); Ask(null, q, "fwalk", ""); Ask(null, q, "setting", "key = 'block.log'"); rules.Feed(rows, q); rules.Run("if(!_bup)_bboot();(function(){var o=Rec.setting('block','log')||{},l=BB.S.log||(BB.S.log={});Object.keys(o).forEach(function(k){if(!l[k]&&!Rec.get('blockday',k,''))l[k]=BB.dayPage(o[k])});Object.keys(l).forEach(function(k){l[k]=BB.dayPage(l[k])});BB.seenLog()})()"); }
        return rules.Do("_bsum", free ? 1 : 0);
    }
    public string BlockView(string q, bool free, string day) { Blocks(day); return rules.Do("_bday", q, free ? 1 : 0); }
    /* a day older than what is held brings its month in; true when it did */
    public bool Looks(string day) { int n = looked.Count; Stat(day); return looked.Count > n; }
    public string BlockMenu(object[] a) { Blocks(""); return rules.Call("_bmenu", a).ToString(); }
    /* reads only: what a time typed in the event box comes to */
    public string BlockAsk(string fn, params object[] a) { return rules.Call(fn, a).ToString(); }
    public string BlockDo(string fn, params object[] a) { Blocks(""); return Run(fn, a); }
}

partial class Board
{
    /* one routine on screen, for a drag to ask where it is */
    class BLane { public Bag Say; public Border Card; public StackPanel List; public ScrollViewer Scroll; public readonly List<KeyValuePair<string, FrameworkElement>> Rows = new List<KeyValuePair<string, FrameworkElement>>(); }
    class BSkin { public Color Hue; public bool Done; public double Wide; }
    Grid block, bAir; ContentControl bBar, bTo, bTop, bEnd, bFoot; Border bBin; ScrollViewer bWide, bShelf; StackPanel bLanes; TextBox bFilter; FrameworkElement bFind;
    bool bOn, bHeld, bMenu; int bAsk; string bSaid = "", bName = ""; Bag bNow; DispatcherTimer bPub, bLater;
    readonly List<BLane> bCols = new List<BLane>(); readonly Dictionary<string, double> bAt = new Dictionary<string, double>(), bGrams = new Dictionary<string, double>();
    const double BWIDE = 304;

    string bView = "day", bSeek = "";
    void Block(string view = "")
    {
        if (!ready) return; string on = Regex.IsMatch(view, @"^\d{4}-\d\d-\d\d$") ? view : ""; if (on != "") view = "plan";      /* a date opens Plan on it */
        view = view == "summary" ? "sum" : view; if (view == "every" || view == "anytime" || view == "habits") { bSeek = view; view = "week"; } bView = view == "schedule" ? "week" : view == "week" || view == "sum" || view == "plan" || view == "flow" ? view : "day";
        if (block == null) BlockFrame();
        if (!bOn) { Leave(); bOn = true; scroll.Visibility = Visibility.Collapsed; block.Visibility = Visibility.Visible; Docks(dockApps); BPublish(); }
        if (on != "") BAct("pl", 0, "on", 0, on, 0); else BlockAgain();
    }
    /* typing, a menu, a box or something in the hand: what is on screen stays put until it is over */
    bool BBusy { get { return bMenu || dragEnds != null || block.Children.OfType<Grid>().Any(g => g.Focusable) || BTyping; } }
    bool BTyping { get { var t = Keyboard.FocusedElement as TextBox; return t != null && t != bFilter && !Equals(t.Tag, "stays") && t.IsVisible && block.IsAncestorOf(t); } }
    void BlockAgain()
    {
        string q = bFilter.Text, view = bView, ym = bYm; double tall = bTall; bool free = !BBusy; int n = ++bAsk;
        if (view != "day") { brain.Do(() => { if (n != bAsk) return; string s = brain.BlockSee(view, free, ym, tall); Dispatcher.BeginInvoke(new Action(() => { if (n == bAsk && bOn) BlockShow(s); })); }); return; }
        brain.Do(() => { if (n != bAsk) return; string s = brain.BlockView(q, free, ""), d = Bag.Read(s).S("day"); if (d != "" && brain.Looks(d)) s = brain.BlockView(q, free, d); Dispatcher.BeginInvoke(new Action(() => { if (n == bAsk && bOn) BlockShow(s); })); });
    }
    void BlockShow(string s)
    {
        if (bMenu && !bKeep || dragEnds != null || BTyping) { bHeld = true; return; }
        bHeld = false; bKeep = false;
        if (s == bSaid) return;
        bSaid = s; bNow = Bag.Read(s); BlockDraw();
    }
    bool bKeep;
    void BOver() { if (bHeld && bOn) BlockAgain(); }
    void BAct(params object[] a) { BDo("_bact", Bag.Write(a)); }
    void BDo(string fn, params object[] a)
    {
        brain.Do(() =>
        {
            string r = brain.BlockDo(fn, a);
            Dispatcher.BeginInvoke(new Action(() =>
            {
                stale = true; Bag b = Bag.Read(r == "" ? "{}" : r);
                if (b.Has("cue")) Tones.Cue(b.S("cue")); if (b.Has("say")) Undo(b.W("say"), b.B("undo")); if (b.Has("bad")) Undo(new List<string> { b.S("bad") }, false);
                if (b.Has("name")) bName = b.S("name"); if (b.Has("fname")) bFNew = true; if (b.Has("see")) { string v = b.S("see"); bSeek = v == "day" || v == "week" ? "" : v; bView = v == "day" || v == "sum" ? v : "week"; } if (b.Has("shut") && bEvShut != null) bEvShut(true);
                if (b.Has("added")) { var t = b.S("added") == "every" ? bRoundName : bAnyName; t.Text = ""; t.Focus(); }
                if (b.Has("ask")) BAsk(b.O("ask"));
                if (b.Has("later")) { if (bLater != null) bLater.Stop(); bLater = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(Math.Max(50, b.N("later"))) }; var me = bLater; me.Tick += (o, e) => { me.Stop(); BDo("_blate"); }; me.Start(); }
                BPublish(); if (bOn) BlockAgain();
            }));
        });
    }
    void BlockBack() { brain.Do(() => { brain.Run("_back"); Dispatcher.BeginInvoke(new Action(() => { stale = true; BPublish(); if (bOn) BlockAgain(); })); }); }
    /* today's plan, for everything that reads it, a moment after the last change */
    void BPublish()
    {
        if (bPub == null) { bPub = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1.5) }; bPub.Tick += (o, e) => { bPub.Stop(); brain.Do(() => brain.BlockDo("_bpub")); }; }
        bPub.Stop(); bPub.Start();
    }

    /* ── the frame: a bar, the bin, the day, a line along the bottom ── */
    void BlockFrame()
    {
        block = new Grid { Visibility = Visibility.Collapsed }; block.RowDefinitions.Add(new RowDefinition { Height = new GridLength(65) }); block.RowDefinitions.Add(new RowDefinition());
        bBar = new ContentControl { Focusable = false }; block.Children.Add(new Border { Child = bBar, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 0, 1) });
        var under = new DockPanel(); SetRow(under, 1); block.Children.Add(under);
        bFoot = new ContentControl { Focusable = false }; var foot = new Border { Child = bFoot, Height = 45, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 0, 0) }; DockPanel.SetDock(foot, Dock.Bottom); under.Children.Add(foot);
        var bin = new DockPanel(); bTop = new ContentControl { Focusable = false }; bTo = new ContentControl { Focusable = false }; bEnd = new ContentControl { Focusable = false };
        bFilter = OneLine("", "Filter blocks"); bFilter.FontSize = 14; var says = Paint.Say("Filter", 14, Look.Brush("--text-muted")); says.IsHitTestVisible = false; says.Margin = new Thickness(12, 0, 0, 0);
        var find = new Grid { Margin = new Thickness(12, 12, 12, 0) }; var fr = Quieted(bFilter); fr.Padding = new Thickness(12, 6, 12, 6); find.Children.Add(fr); find.Children.Add(says); bFind = find;
        bFilter.TextChanged += (o, e) => { says.Visibility = bFilter.Text == "" ? Visibility.Visible : Visibility.Collapsed; BlockAgain(); };
        bFilter.PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) { e.Handled = true; bFilter.Text = ""; Focus(); } };
        bShelf = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false };
        foreach (FrameworkElement x in new FrameworkElement[] { bTop, find, bTo }) { DockPanel.SetDock(x, Dock.Top); bin.Children.Add(x); } DockPanel.SetDock(bEnd, Dock.Bottom); bin.Children.Add(bEnd); bin.Children.Add(bShelf);
        bBin = new Border { Child = bin, Width = 240, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 0, 1, 0) }; DockPanel.SetDock(bBin, Dock.Left); under.Children.Add(bBin);
        bLanes = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(12, 12, 12, 12) };
        bWide = Cornered(new ScrollViewer { HorizontalScrollBarVisibility = ScrollBarVisibility.Auto, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled, Content = bLanes, Focusable = false }); WeekFrame(); PlanFrame(); FlowFrame(); var mid = new Grid(); mid.Children.Add(bWide); mid.Children.Add(bWeek); mid.Children.Add(bSum); mid.Children.Add(bPlan); mid.Children.Add(bFlow); under.Children.Add(mid);
        bWide.PreviewMouseWheel += (o, e) =>
        {   /* the wheel moves the routine under it; over anything else, or with Shift, it moves the day sideways */
            var l = bCols.FirstOrDefault(c => c.Card.IsMouseOver); if (l != null && l.Scroll.ScrollableHeight > 0 && Keyboard.Modifiers != ModifierKeys.Shift) return;
            if (bWide.ScrollableWidth > 0) { bWide.ScrollToHorizontalOffset(bWide.HorizontalOffset - e.Delta); e.Handled = true; }
        };
        bAir = new Grid { IsHitTestVisible = false }; SetRowSpan(bAir, 2); Panel.SetZIndex(bAir, 9); block.Children.Add(bAir);
        SizeChanged += (o, e) => { if (bOn && bNow != null && !BBusy) BlockDraw(); };
        SetRow(block, 1); Children.Insert(Children.IndexOf(scroll), block);
    }
    Button BBox(object what, string says, Action go, double w = 0)
    {
        var b = Press(what, says, go); b.Height = 36; if (w > 0) b.Width = w; else b.Padding = new Thickness(12, 0, 12, 0);
        b.Background = Look.Brush("--surface-1"); b.BorderBrush = Look.Brush("--border"); b.BorderThickness = new Thickness(1); return b;
    }
    static TextBlock BSay(string s, double px, string token = "--text-2", bool bold = false) { return Paint.Say(s, px, Look.Brush(token), Look.Display, bold ? FontWeights.SemiBold : FontWeights.Medium); }
    void BlockDraw()
    {
        if (block.IsKeyboardFocusWithin && !(Keyboard.FocusedElement is TextBox)) Focus();            /* what was pressed is about to go, and the keys with it */
        string v = bNow.S("v"); bBin.Visibility = bWide.Visibility = v == "day" ? Visibility.Visible : Visibility.Collapsed; bWeek.Visibility = v == "week" ? Visibility.Visible : Visibility.Collapsed; bSum.Visibility = v == "sum" ? Visibility.Visible : Visibility.Collapsed; bPlan.Visibility = v == "plan" ? Visibility.Visible : Visibility.Collapsed; bFlow.Visibility = v == "flow" ? Visibility.Visible : Visibility.Collapsed; ((Border)bFoot.Parent).Visibility = v == "plan" || v == "flow" ? Visibility.Collapsed : Visibility.Visible;
        if (v == "plan") { bBar.Content = BlockBar(); PlanDraw(); return; }
        if (v == "flow") { bBar.Content = BlockBar(); FlowDraw(); return; }
        if (v != "day")
        {
            bBar.Content = BlockBar(); bFoot.Content = BlockFoot(); if (v == "sum") { bSays.Content = SumDraw(); return; }
            WeekDraw(); if (bSeek != "") { var t = bSeek == "every" ? bRoundName : bAnyName; bSeek = ""; Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() => { t.BringIntoView(); t.Focus(); })); } return;
        }
        foreach (BLane l in bCols) bAt[l.Say.S("id")] = l.Scroll.VerticalOffset;
        double across = bWide.HorizontalOffset, down = bShelf.VerticalOffset;
        bBar.Content = BlockBar(); BinDraw(); bFoot.Content = BlockFoot();
        bLanes.Children.Clear(); bCols.Clear();
        var also = bNow.L("also"); if (also.Count > 0) bLanes.Children.Add(Also(also));
        double high = Math.Max(320, ActualHeight - HEAD - 1 - 65 - 45 - 24 - (bNow.L("lanes").Count * (BWIDE + 12) + 340 > ActualWidth - 240 ? 12 : 0));
        foreach (Bag l in bNow.L("lanes")) bLanes.Children.Add(Lane(l, high));
        if (bNow.Has("empty"))
        {
            Bag e = bNow.O("empty"); var p = new StackPanel { Width = 480, Margin = new Thickness(24, 96, 0, 0) }; p.Children.Add(Paint.Wrap(Paint.Say(e.S("title"), 18, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold), 24));
            var t = Paint.Wrap(Paint.Say(e.S("text"), 14, Look.Brush("--text-2")), 20); t.Margin = new Thickness(0, 8, 0, 16); p.Children.Add(t);
            var g = Goes(e.S("add").ToUpperInvariant(), () => { if (bNow.B("fresh")) BAct("routine"); else BMenu(null, "add"); }); g.ToolTip = null; g.HorizontalAlignment = HorizontalAlignment.Left; p.Children.Add(g); bLanes.Children.Add(p);
        }
        else { var add = Press(BSay("+", 18), "Add a routine", null); add.Click += (o, e) => BMenu(add, "add"); add.Width = 44; add.Height = high; add.VerticalAlignment = VerticalAlignment.Top; var g = new Grid(); g.Children.Add(Dashed(8)); g.Children.Add(add); g.VerticalAlignment = VerticalAlignment.Top; bLanes.Children.Add(g); }
        bWide.ScrollToHorizontalOffset(across); bShelf.ScrollToVerticalOffset(down);
        foreach (BLane l in bCols) { double y; if (bAt.TryGetValue(l.Say.S("id"), out y) && y > 0) l.Scroll.ScrollToVerticalOffset(y); }
        if (bName != "") { string id = bName; bName = ""; Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() => { Action go; if (bNames.TryGetValue(id, out go)) go(); })); }
    }
    static Rectangle Dashed(double r, string token = "--border-strong") { return new Rectangle { Stroke = Look.Brush(token), StrokeThickness = 1, StrokeDashArray = new DoubleCollection { 4, 3 }, RadiusX = r, RadiusY = r, IsHitTestVisible = false }; }

    /* ── the bar ── */
    FrameworkElement BlockBar()
    {
        var bar = new DockPanel { LastChildFill = true, Margin = new Thickness(16, 0, 16, 0) }; var ink = Look.Brush("--text-1");
        Action<FrameworkElement, Dock, double> put = (e, d, gap) => { e.Margin = d == Dock.Left ? new Thickness(0, 0, gap, 0) : new Thickness(gap, 0, 0, 0); e.VerticalAlignment = VerticalAlignment.Center; DockPanel.SetDock(e, d); bar.Children.Add(e); };
        var strip = new StackPanel { Orientation = Orientation.Horizontal };
        foreach (string[] v in new[] { new[] { "Day", "day" }, new[] { "Plan", "plan" }, new[] { "Flow", "flow" }, new[] { "Week", "week" }, new[] { "Summary", "sum" } })
        {
            string to = v[1]; bool on = to == bNow.S("v"); FrameworkElement says = Paint.Say(v[0], 14, Look.Brush(on ? "--accent" : "--text-2"), null, FontWeights.Medium);
            if (to == "week" && bNow.N("due") > 0) { var w = new StackPanel { Orientation = Orientation.Horizontal }; w.Children.Add(says); var n = BSay(bNow.S("due"), 12, "--accent"); n.Margin = new Thickness(6, 0, 0, 0); w.Children.Add(n); says = w; }
            var b = Press(says, v[0], () => { if (on) return; bView = to; BlockAgain(); });
            b.ToolTip = null; b.Height = 42; b.Padding = new Thickness(14, 0, 14, 0); if (on) b.Background = Look.Brush("--surface-3"); strip.Children.Add(b);
        }
        put(new Border { Height = 44, Child = strip, Background = Look.Brush("--surface-1"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(6) }, Dock.Left, 16); put(BBox(Look.Icon("settings", 16, ink), "Settings, rules, compare, import, export and print", () => Go("[\"block\",\"settings\"]"), 44), Dock.Right, 8); if (bNow.S("v") == "flow") FlowBar(put); if (bNow.S("v") != "day") { bar.LastChildFill = false; return bar; }
        string day = bNow.S("day"); bool today = day == bNow.S("today");
        put(BBox(Look.Icon("back", 16, ink), "Day before", () => BAct("step", -1), 44), Dock.Left, 0);
        var nm = new StackPanel { Orientation = Orientation.Horizontal }; nm.Children.Add(Paint.Say(bNow.S("label"), 16, ink, Look.Display, FontWeights.SemiBold)); if (today) { var t = BSay("TODAY", 12, "--accent"); t.Margin = new Thickness(8, 0, 0, 0); nm.Children.Add(t); }
        var pick = Press(nm, "Pick a day", null); pick.MinWidth = 176; pick.Height = 44; pick.Click += (o, e) => MonthPop(pick, day, "", d => BAct("go", d)); put(pick, Dock.Left, 0);
        put(BBox(Look.Icon("next", 16, ink), "Day after", () => BAct("step", 1), 44), Dock.Left, 8);
        if (!today) put(BBox(BSay("TODAY", 12), "Back to today", () => BAct("go", "")), Dock.Left, 8);
        if (bNow.Has("fit")) { var f = BBox(BSay(bNow.O("fit").S("s"), 12), bNow.O("fit").S("tip"), null); f.Click += (o, e) => BMenu(f, "fit"); put(f, Dock.Left, 8); }
        var more = BBox(Look.Icon("more", 16, ink), "More", null, 44); put(more, Dock.Right, 8); string cur = "";
        var tabs = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Left };
        foreach (Bag t in bNow.L("tabs"))
        {
            string id = t.S("id"); bool on = t.B("on"); if (on) cur = id; var s = new StackPanel { Orientation = Orientation.Horizontal }; s.Children.Add(Paint.Say(t.S("name"), 14, Look.Brush(on ? "--accent" : "--text-1"), Look.Display, FontWeights.Medium));
            if (t.S("pip") != "") { var p = BSay(t.S("pip"), 12); p.Margin = new Thickness(6, 0, 0, 0); s.Children.Add(p); }
            var b = BBox(s, t.S("tip"), () => { if (!on) BAct("tab", id); }); b.Margin = new Thickness(0, 0, 6, 0); if (on) b.BorderBrush = Look.Brush("--accent"); b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "day", id); }; tabs.Children.Add(b);
        }
        more.Click += (o, e) => BMenu(more, "day", cur);
        var add = BBox(BSay("+ DAY", 12), "Build a day", null); add.Click += (o, e) => BMenu(add, "new"); put(add, Dock.Right, 8);
        var wide = new ScrollViewer { HorizontalScrollBarVisibility = ScrollBarVisibility.Hidden, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled, Content = tabs, Focusable = false, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(8, 0, 0, 0) };
        wide.PreviewMouseWheel += (o, e) => { wide.ScrollToHorizontalOffset(wide.HorizontalOffset - e.Delta); e.Handled = true; }; bar.Children.Add(wide); return bar;
    }

    /* ── the line along the bottom ── */
    FrameworkElement BlockFoot()
    {
        Bag f = bNow.O("foot"); var g = new Grid { Margin = new Thickness(16, 0, 16, 0) };
        var a = Paint.Say("", 12, Look.Brush("--text-2")); Action<string, bool> run = (s, b) => a.Inlines.Add(new Run(s) { FontWeight = b ? FontWeights.SemiBold : FontWeights.Normal, Foreground = Look.Brush(b ? "--text-1" : "--text-2") });
        run(f.S("name"), true); run("  " + f.S("count") + "  ", false); run(f.S("long"), true); run("  load ", false); run(f.S("load"), true); a.HorizontalAlignment = HorizontalAlignment.Left;
        var left = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Left }; left.Children.Add(a); g.Children.Add(left);
        if (f.N("picked") > 0)
        {
            var p = BSay(f.S("picked") + " selected", 12, "--accent"); p.Margin = new Thickness(16, 0, 8, 0); left.Children.Add(p);
            foreach (string[] x in new[] { new[] { "Remove", "delsel" }, new[] { "Clear", "unsel" } }) { string k = x[1]; var b = BBox(BSay(x[0], 12), x[0], () => BAct(k)); b.ToolTip = null; b.Height = 32; b.Margin = new Thickness(0, 0, 6, 0); left.Children.Add(b); }
        }
        var m = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Background = Brushes.Transparent, ToolTip = f.S("tip") }; double of = f.N("of");
        m.Children.Add(BSay(f.S("day") + "  " + (of > 0 ? f.S("done") + "/" + f.S("of") + " done" : f.S("none")), 12)); if (of > 0) { var s = Share(f.N("done") / of, 96); s.Margin = new Thickness(8, 0, 0, 0); m.Children.Add(s); } g.Children.Add(m);
        if (bNow.S("v") != "day") return g;
        var r = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Right };
        bool prop = bNow.B("prop"); var fit = BBox(BSay("Fit to time", 12, prop ? "--accent" : "--text-2"), "Draw blocks in proportion to their length", () => BAct("set", "proportional", !prop)); fit.Height = 32; if (prop) fit.BorderBrush = Look.Brush("--accent"); r.Children.Add(fit);
        var bl = BSay("Buffer", 12); bl.Margin = new Thickness(16, 0, 8, 0); bl.ToolTip = "Empty time put between every block in a routine"; r.Children.Add(bl);
        r.Children.Add(BStep("Less buffer", "minus", () => BAct("gap", -5))); var n = BSay(bNow.S("gap") + "m", 12, "--text-1"); n.MinWidth = 32; n.TextAlignment = TextAlignment.Center; r.Children.Add(n); r.Children.Add(BStep("More buffer", "add", () => BAct("gap", 5))); g.Children.Add(r); return g;
    }
    Button BStep(string says, string role, Action go) { var b = Press(Look.Icon(role, 12, Look.Brush("--text-2")), says, go); b.ToolTip = null; b.Width = 28; b.Height = 32; return b; }
    static FrameworkElement Share(double part, double w)
    {
        var g = new Grid { Height = 4, VerticalAlignment = VerticalAlignment.Center }; if (w > 0) g.Width = w; part = Math.Max(0, Math.Min(1, part));
        g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(part, GridUnitType.Star) }); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1 - part, GridUnitType.Star) });
        var a = new Border { Background = Look.Brush("--surface-3"), CornerRadius = new CornerRadius(2) }; SetColumnSpan(a, 2); g.Children.Add(a); if (part > 0) g.Children.Add(new Border { Background = Look.Brush("--success"), CornerRadius = new CornerRadius(2) }); return g;
    }

    /* ── the bin ── */
    void BinDraw()
    {
        bool hid = bNow.B("hid"), sh = bNow.B("shelfOn"); bBin.Width = hid ? 44 : 240; bFind.Visibility = hid || sh ? Visibility.Collapsed : Visibility.Visible; bTo.Content = bEnd.Content = bShelf.Content = null;
        if (hid) { var o = Press(Look.Icon("next", 16, Look.Brush("--text-2")), "Show the bin", () => BAct("set", "binHidden", false)); o.Height = 44; bTop.Content = o; return; }
        var top = new Grid { Height = 44 }; foreach (double w in new[] { 1.0, 1.0, 0 }) top.ColumnDefinitions.Add(new ColumnDefinition { Width = w > 0 ? new GridLength(1, GridUnitType.Star) : new GridLength(36) });
        for (int i = 0; i < 2; i++) { string to = i == 0 ? "blocks" : "routines"; bool on = sh == (i == 1); var b = Press(BSay(i == 0 ? "BLOCKS" : "ROUTINES", 12, on ? "--accent" : "--text-2", true), i == 0 ? "Blocks" : "Routines", () => { if (!on) BAct("set", "binTab", to); }); b.ToolTip = null; b.Height = 43; b.BorderBrush = Look.Brush(on ? "--accent" : "--border"); b.BorderThickness = new Thickness(0, 0, 0, on ? 2 : 1); SetColumn(b, i); top.Children.Add(b); }
        var x = Press(Look.Icon("back", 12, Look.Brush("--text-2")), "Hide the bin", () => BAct("set", "binHidden", true)); x.Height = 43; SetColumn(x, 2); top.Children.Add(x); bTop.Content = top;
        var all = new StackPanel { Margin = new Thickness(12, 12, 8, 12) }; bShelf.Content = all;
        if (sh)
        {
            foreach (Bag l in bNow.L("shelf"))
            {
                string id = l.S("id"); bool on = l.B("on"); var g = new DockPanel(); var c = BCheck(on, Look.Colour("--accent")); DockPanel.SetDock(c, Dock.Left); g.Children.Add(c); var n = BSay(l.S("n"), 12); DockPanel.SetDock(n, Dock.Right); g.Children.Add(n); var t = Paint.Trim(Paint.Say(l.S("name"), 14, Look.Brush(on ? "--text-1" : "--text-2"))); t.Margin = new Thickness(8, 0, 8, 0); g.Children.Add(t);
                var b = BBox(g, l.S("name"), () => BAct("has", id)); b.ToolTip = null; b.HorizontalContentAlignment = HorizontalAlignment.Stretch; b.Height = 40; b.Margin = new Thickness(0, 0, 0, 4); b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "shelf", id); }; all.Children.Add(b);
            }
            var nr = Boxed("+ NEW ROUTINE", "New routine", () => BAct("routine")); nr.ToolTip = null; nr.Margin = new Thickness(12); bEnd.Content = nr; return;
        }
        Bag bin = bNow.O("bin"); var ts = new DockPanel(); var ti = Look.Icon("expand", 12, Look.Brush("--text-2")); DockPanel.SetDock(ti, Dock.Right); ts.Children.Add(ti); ts.Children.Add(BSay("Clicks go to ", 12)); ts.Children.Add(Paint.Trim(BSay(bin.S("to") == "" ? "nowhere yet" : bin.S("to"), 12, "--accent")));
        var tb = BBox(ts, "Which routine a click adds to", null); tb.HorizontalContentAlignment = HorizontalAlignment.Stretch; tb.Margin = new Thickness(12, 8, 12, 0); tb.Click += (o, e) => BMenu(tb, "target"); bTo.Content = tb;
        Action<string> head = s => { var h = BSay(s.ToUpperInvariant(), 12); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(0, all.Children.Count > 0 ? 12 : 0, 0, 6); all.Children.Add(h); };
        if (bin.L("tpls").Count > 0) { head("Templates"); foreach (Bag t in bin.L("tpls")) all.Children.Add(Chip2("tpl", t.S("id"), t.S("name"), t.S("mins"), Look.Colour("--accent"), "", t.S("list"))); }
        foreach (Bag c in bin.L("cats")) { head(c.S("name")); foreach (Bag b in c.L("blocks")) all.Children.Add(Chip2("lib", b.S("id"), b.S("name"), b.S("dur"), Hue(b.S("color")), b.S("ec"), "")); }
        int gone = (int)bin.N("gone"); if (gone > 0) { var r = Boxed("RESTORE " + gone + " STARTER" + (gone == 1 ? "" : "S"), bin.S("goneSay"), () => BAct("back")); r.Margin = new Thickness(0, 12, 0, 0); all.Children.Add(r); }
        var nb = Boxed("+ NEW BLOCK", "New block", NewBlock); nb.ToolTip = null; nb.Margin = new Thickness(12); bEnd.Content = nb;
    }
    static Color Hue(string s) { try { Match m = Regex.Match(s, @"^var\((--[\w-]+)"); return m.Success ? Look.Colour(m.Groups[1].Value) : (Color)ColorConverter.ConvertFromString(s); } catch (FormatException) { return Look.Colour("--accent"); } }
    FrameworkElement Chip2(string kind, string id, string name, string dur, Color c, string effort, string tip)
    {
        var g = new DockPanel { Margin = new Thickness(8, 0, 8, 0) }; var d = BSay(dur, 12); DockPanel.SetDock(d, Dock.Right); g.Children.Add(d); if (effort != "") { var e = new Ellipse { Width = 6, Height = 6, Fill = Look.Brush(effort), Margin = new Thickness(6, 0, 6, 0), VerticalAlignment = VerticalAlignment.Center }; DockPanel.SetDock(e, Dock.Right); g.Children.Add(e); }
        g.Children.Add(Paint.Trim(Paint.Say(name, 14, Look.Brush("--text-1")))); var in_ = new Border { Child = g, BorderBrush = new SolidColorBrush(c), BorderThickness = new Thickness(3, 0, 0, 0) };
        var b = new Border { Child = in_, Height = 34, Margin = new Thickness(0, 0, 0, 4), Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(0, 1, 1, 1), Cursor = Cursors.Hand }; if (tip != "") b.ToolTip = tip; AutomationProperties.SetName(b, "Add " + name);
        b.MouseEnter += (o, e) => b.BorderBrush = Look.Brush("--border-strong"); b.MouseLeave += (o, e) => b.BorderBrush = Look.Brush("--border");
        b.MouseRightButtonUp += (o, e) => { e.Handled = true; if (kind == "lib") BMenu(null, "bin", id); else BDrop(null, Item("Remove from the bin", () => BAct("unbin", "tpl", id))); };
        Lift(b, p => Land(p, "", (lane, before) => BAct("drop", kind, id, lane, before)), () => BAct("use", kind, id)); return b;
    }
    void NewBlock()
    {
        Action close; var card = Sheet("NEW BLOCK", out close, BOver); var n = OneLine("", "Name"); card.Children.Add(Named("Name", Quieted(n))); var d = Small("30", "Minutes"); var c = Hues[0]; int lv = 2;
        card.Children.Add(Named("Minutes", Quieted(d))); var lh = new ContentControl { Focusable = false }; Action<string> eff = null; eff = v => { lv = int.Parse(v); lh.Content = Seg(new[] { new[] { "1", "Light" }, new[] { "2", "Medium" }, new[] { "3", "Heavy" } }, v, x => eff(x)); }; eff("2"); card.Children.Add(Named("Effort", lh));
        var hs = new WrapPanel(); Action draw = null; draw = () => { hs.Children.Clear(); foreach (string h in Hues) { string me = h; hs.Children.Add(Swatch(me, me == c, "", () => { c = me; draw(); })); } }; draw(); card.Children.Add(Named("Colour", hs));
        Action save = () => { if (n.Text.Trim() == "") { n.Focus(); return; } string nm = n.Text, mins = d.Text; close(); BAct("make", nm, mins, c, lv); };
        card.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter && Keyboard.FocusedElement is TextBox) { e.Handled = true; save(); } }; card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("ADD", save))); n.Focus();
    }
    Button Swatch(string c, bool on, string says, Action go) { var b = Press(new Border { Width = 20, Height = 20, CornerRadius = new CornerRadius(4), Background = new SolidColorBrush(Hue(c)), BorderBrush = Look.Brush("--text-1"), BorderThickness = new Thickness(on ? 2 : 0) }, says == "" ? "Colour" : says, go); if (says == "") b.ToolTip = null; b.Width = b.Height = 32; return b; }
    static string[] hues;
    static string[] Hues { get { if (hues == null) { Match m = Regex.Match(File.ReadAllText(System.IO.Path.Combine(Native.Shared, "block.js"), Encoding.UTF8), @"const PAL = \[([^\]]*)\]"); hues = Regex.Matches(m.Value, "#[0-9a-fA-F]{6}").Cast<Match>().Select(x => x.Value).ToArray(); if (hues.Length == 0) hues = new[] { "var(--accent)" }; } return hues; } }

    /* ── Every and Habits lines due that day ── */
    FrameworkElement Also(List<Bag> l)
    {
        var p = new StackPanel { Margin = new Thickness(12) }; var h = Paint.Say("Also today", 16, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); if (bNow.S("day") != bNow.S("today")) h.Text = "Also this day"; h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(0, 0, 0, 8); p.Children.Add(h);
        foreach (Bag x in l)
        {
            string id = x.S("id"); Color c = Hue(x.S("color")); bool done = x.B("done"); var g = new DockPanel(); var k = Press(BCheck(done, c), (done ? "Untick " : "Tick ") + x.S("name"), () => BAct("rh", id)); k.ToolTip = null; k.Width = k.Height = 44; DockPanel.SetDock(k, Dock.Left); g.Children.Add(k);
            var t = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; t.Children.Add(Paint.Wrap(Paint.Say(x.S("name"), 14, Look.Brush(done ? "--text-2" : "--text-1")), 18)); t.Children.Add(Paint.Wrap(BSay(x.S("why"), 12, x.S("tone") == "owed" ? "--warn" : "--text-2"), 16)); g.Children.Add(t);
            var b = new Border { Child = g, BorderBrush = new SolidColorBrush(c), BorderThickness = new Thickness(3, 0, 0, 0), Margin = new Thickness(0, 0, 0, 6), Background = Brushes.Transparent, MinHeight = 48 }; b.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "rh", id); }; p.Children.Add(b);
        }
        var o1 = new Grid { Width = 264, Margin = new Thickness(0, 0, 12, 0), VerticalAlignment = VerticalAlignment.Top }; o1.Children.Add(Dashed(8)); o1.Children.Add(p); return o1;
    }
    static Border BCheck(bool on, Color c, bool skip = false)
    {
        return new Border { Width = 18, Height = 18, CornerRadius = new CornerRadius(4), BorderBrush = new SolidColorBrush(c), BorderThickness = new Thickness(1.5), Background = on ? new SolidColorBrush(c) : (Brush)Brushes.Transparent, VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center,
            Child = on ? Look.Icon("done", 12, Look.Brush("--bg")) : skip ? (UIElement)new Border { Height = 2, Width = 8, Background = new SolidColorBrush(c) } : null };
    }

    /* ── a routine ── */
    readonly Dictionary<string, Action> bNames = new Dictionary<string, Action>();
    FrameworkElement Lane(Bag l, double high)
    {
        string id = l.S("id"); var L = new BLane { Say = l }; bCols.Add(L); double in_ = BWIDE - 26;
        var head = new StackPanel { Margin = new Thickness(12, 8, 4, 8), Background = Brushes.Transparent }; var top = new DockPanel(); var more = Press(Look.Icon("more", 16, Look.Brush("--text-2")), "Routine menu", null); more.ToolTip = null; more.Width = 36; more.Height = 32; more.Click += (o, e) => BMenu(more, "lane", id); DockPanel.SetDock(more, Dock.Right); top.Children.Add(more);
        top.Children.Add(Slot(Paint.Trim(Paint.Say(l.S("name"), 16, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold)), "Rename " + l.S("name"), l.S("name"), 16, false, v => BAct("lname", id, v), null)); head.Children.Add(top);
        var when = new WrapPanel { Margin = new Thickness(0, 0, 8, 0) }; Action<FrameworkElement> say = e => { e.Margin = new Thickness(0, 0, 6, 4); when.Children.Add(e); };
        if (l.B("untimed")) { var b = Press(BSay("No set time", 12), "Give it a start time", () => BAct("timed", id)); b.Height = 24; say(b); }
        else
        {
            var at = Slot(BSay(l.S("from"), 14, "--accent"), l.S("tip"), l.S("from"), 14, true, v => BAct("start", id, v), null); at.MouseRightButtonUp += (o, e) => { e.Handled = true; BAct("ease", id); }; say(at);
            if (l.Has("moved")) say(BSay("this day", 12)); say(BSay(l.B("off") ? "set aside" : "\u2013 " + l.S("end"), 14, "--text-1"));
        }
        if (l.Has("target")) { string was = l.S("by"); say(Slot(Tagged(was == "" ? "Finish by" : "By " + was, "--text-2", null), "The time this has to be done by", was, 12, true, v => BAct("target", id, v), null)); }
        head.Children.Add(when); var tags = new WrapPanel { Margin = new Thickness(0, 0, 8, 0) }; Action<FrameworkElement> tag = e => { e.Margin = new Thickness(0, 0, 6, 4); tags.Children.Add(e); };
        tag(BSay(l.S("read").Replace(" \u00b7 ", ", "), 12)); foreach (Bag t in l.L("tags")) tag(Tagged(t.S("s"), t.S("tone") == "ok" ? "--success" : t.S("tone") == "over" ? "--danger" : "--warn", t.S("tip")));
        if (l.S("days") != "") tag(Tagged(l.S("days"), "--text-2", l.S("daysTip")));
        head.Children.Add(tags);
        if (l.Has("load"))
        {
            var s = Share(l.N("share"), 0); s.ToolTip = l.S("shareTip"); s.Margin = new Thickness(0, 4, 8, 6); head.Children.Add(s);
            var bar = new Grid { Height = 4, Margin = new Thickness(0, 0, 8, 0), ToolTip = l.S("loadTip"), Background = Brushes.Transparent }; int n = 0; foreach (Bag x in l.L("load")) { bar.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(Math.Max(.01, x.N("m")), GridUnitType.Star) }); var r = new Rectangle { Fill = Look.Brush(x.S("c")), Opacity = .8, Margin = new Thickness(0, 0, 1, 0) }; SetColumn(r, n++); bar.Children.Add(r); } head.Children.Add(bar);
        }
        head.MouseRightButtonUp += (o, e) => { if (e.Handled) return; e.Handled = true; BMenu(null, "lane", id); };
        Lift(head, p => LaneOver(p, id), () => { if (!l.B("focus")) BAct("focus", id); }, () => L.Card);
        var all = new DockPanel(); FrameworkElement hat = head;
        /* a routine he gave a colour: its head wears it, as .lane.hue does */
        if (l.S("color") != "") { Color hc = Hue(l.S("color")); hat = new Border { Child = head, Background = new SolidColorBrush(Color.FromArgb(46, hc.R, hc.G, hc.B)), BorderBrush = new SolidColorBrush(hc), BorderThickness = new Thickness(0, 3, 0, 0), CornerRadius = new CornerRadius(7, 7, 0, 0) }; }
        DockPanel.SetDock(hat, Dock.Top); all.Children.Add(hat); var line = new Rectangle { Height = 1, Fill = Look.Brush("--border") }; DockPanel.SetDock(line, Dock.Top); all.Children.Add(line);
        var add = Press(BSay("+ blank block", 12), "Add a block", () => BAct("blank", id)); add.ToolTip = null; add.Height = 32; var ag = new Grid { Margin = new Thickness(8, 4, 8, 8) }; ag.Children.Add(Dashed(6)); ag.Children.Add(add); DockPanel.SetDock(ag, Dock.Bottom);
        if (l.B("sizes")) { var z = LaneSize(l); DockPanel.SetDock(z, Dock.Bottom); all.Children.Add(z); }
        all.Children.Add(ag);
        L.List = new StackPanel { Margin = new Thickness(8, 8, 8, 4), MinHeight = 24 }; L.Scroll = new ScrollViewer { Content = L.List, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, Focusable = false }; all.Children.Add(L.Scroll);
        L.Card = new Border { Child = all, Width = BWIDE, MaxHeight = high, Margin = new Thickness(0, 0, 12, 0), Background = Paint.Card, BorderBrush = Look.Brush(l.B("focus") ? "--border-strong" : "--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(8), VerticalAlignment = VerticalAlignment.Top, Opacity = l.B("off") ? .6 : 1 };
        var blocks = l.L("blocks"); double per = 0, room = high - Paint.High(hat, BWIDE - 2) - 98 - blocks.Count * 6;
        if (bNow.B("prop") && l.N("mins") > 0) { double small = 0, mins = l.N("mins"); foreach (Bag b in blocks.OrderBy(b => b.N("mins"))) { per = (room - small) / Math.Max(1, mins); if (b.N("mins") * per >= 34) break; small += 34; mins -= b.N("mins"); } per = Math.Max(.1, per); }
        bool past = !l.Has("now");
        foreach (Bag b in blocks)
        {
            if (!past && b.N("en") > l.N("now")) { past = true; L.List.Children.Add(NowLine(l.N("now"))); }
            var e = OneBlock(l, b, in_, per); L.Rows.Add(new KeyValuePair<string, FrameworkElement>(b.S("id"), e)); L.List.Children.Add(e);
        }
        return L.Card;
    }
    static FrameworkElement NowLine(double at) { var g = new DockPanel { Margin = new Thickness(0, 0, 0, 6) }; var t = BSay("Now", 12, "--accent"); t.Margin = new Thickness(0, 0, 8, 0); DockPanel.SetDock(t, Dock.Left); g.Children.Add(t); g.Children.Add(new Rectangle { Height = 2, Fill = Look.Brush("--accent"), VerticalAlignment = VerticalAlignment.Center }); return g; }
    static Border Tagged(string s, string token, string tip) { var b = new Border { Child = BSay(s, 12, token), Padding = new Thickness(5, 1, 5, 2), BorderBrush = Paint.Tint(token, .5), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(3), Background = Brushes.Transparent }; if (!string.IsNullOrEmpty(tip)) b.ToolTip = tip; return b; }

    /* words that turn into a box when pressed. Enter or leaving saves, Escape puts them back. */
    Border Slot(FrameworkElement words, string tip, string text, double px, bool pickAll, Action<string> save, Brush ink)
    {
        var b = new Border { Child = words, Background = Brushes.Transparent, Cursor = Cursors.IBeam, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Center }; if (!string.IsNullOrEmpty(tip)) { b.ToolTip = tip; AutomationProperties.SetName(b, tip); }
        Action open = () =>
        {
            if (b.Child is TextBox) return; double w = Math.Max(pickAll ? 72 : 120, b.ActualWidth + 24); bool shut = false; b.ToolTip = null;
            var t = new TextBox { Style = (Style)Resources["words"], Text = text, FontSize = px, FontFamily = Look.Display, FontWeight = FontWeights.Medium, Background = Look.Brush("--surface-1"), MinWidth = w, VerticalAlignment = VerticalAlignment.Center }; if (!pickAll) { t.TextWrapping = TextWrapping.Wrap; t.MaxWidth = 230; } AutomationProperties.SetName(t, tip ?? "");
            Action<bool> end = keep => { if (shut) return; shut = true; string v = t.Text; b.Child = words; b.ToolTip = tip; if (keep && v.Trim() != text.Trim()) save(v); else Dispatcher.BeginInvoke(new Action(BOver)); };
            t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; end(true); Focus(); } else if (e.Key == Key.Escape) { e.Handled = true; end(false); Focus(); } };
            t.LostKeyboardFocus += (o, e) => { if (b.ContextMenu == null) end(true); };
            b.Child = t; t.Focus(); if (pickAll || text == "New block") t.SelectAll(); else t.CaretIndex = t.Text.Length;
        };
        bool mine = false; b.Tag = open; b.MouseLeftButtonDown += (o, e) => mine = true; b.MouseLeave += (o, e) => mine = false; b.MouseLeftButtonUp += (o, e) => { if (!mine || b.Child is TextBox || Keyboard.Modifiers != ModifierKeys.None) return; e.Handled = true; open(); };
        b.PreviewMouseLeftButtonDown += (o, e) => { if (e.ClickCount == 2 && !(b.Child is TextBox)) { e.Handled = true; open(); } }; return b;
    }

    /* ── a block: its time and length, then its box and name ── */
    FrameworkElement OneBlock(Bag l, Bag b, double w, double per)
    {
        string id = b.S("id"), lane = l.S("id"); Color c = Hue(b.S("color")), s1 = Look.Colour("--surface-1"), ink = Paint.Mix(c, Look.Colour("--text-1"), .35); bool done = b.B("done"), skip = b.B("skip"), mini = b.B("mini");
        double dur = b.N("mins"), high = per > 0 ? Math.Max(34, dur * per) : mini ? 34 : Math.Max(64, Math.Max(b.N("min"), 22 + dur * .75)); if (per > 0 && high < 60) mini = true; var br = new SolidColorBrush(ink);
        var chk = Press(BCheck(done, c, skip), b.S("checkTip"), () => BAct("check", lane, id)); chk.Width = 32; chk.Height = 28; chk.Margin = new Thickness(-6, 0, 2, 0); AutomationProperties.SetName(chk, (done ? "Untick " : "Tick ") + b.S("name"));
        var nt = Paint.Say(b.S("name"), 14, Look.Brush(done || skip ? "--text-2" : "--text-1"), null, FontWeights.Medium); if (done) nt.TextDecorations = TextDecorations.Strikethrough; if (mini) Paint.Trim(nt); else Paint.Wrap(nt, 18);
        var name = Slot(nt, null, b.S("name"), 14, false, v => BAct("name", id, v), null); AutomationProperties.SetName(name, b.S("name")); bNames[id] = (Action)name.Tag;
        Func<FrameworkElement> length = () => { var t = Slot(BSay(b.S("dur"), 12, "--text-1"), "Length", dur.ToString(CultureInfo.InvariantCulture), 12, true, v => BDur(id, v), null); return t; };
        var body = new DockPanel { LastChildFill = true, Margin = new Thickness(10, mini ? 0 : 6, 6, mini ? 0 : 6) }; TextBlock lt = null;
        if (mini)
        {
            var r = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center }; if (b.S("s") != "") { var t = BSay(b.S("s"), 12); t.Foreground = br; r.Children.Add(t); } lt = BSay(b.S("dur"), 12); lt.Margin = new Thickness(8, 0, 2, 0); r.Children.Add(lt); DockPanel.SetDock(r, Dock.Right); body.Children.Add(r); DockPanel.SetDock(chk, Dock.Left); body.Children.Add(chk); body.Children.Add(name);
        }
        else
        {
            var one = new DockPanel { LastChildFill = false, Height = 22 }; DockPanel.SetDock(one, Dock.Top); body.Children.Add(one); Func<string, string, Action<string>, FrameworkElement> clock = (say, tip, save) => { var t = BSay(say, 12); t.Foreground = br; return Slot(t, tip, say, 12, true, save, null); };
            if (b.S("s") != "")
            {
                if (b.B("fixed")) { var pin = Look.Icon("pin", 12, br); pin.Margin = new Thickness(0, 0, 4, 0); pin.VerticalAlignment = VerticalAlignment.Center; one.Children.Add(pin); }
                one.Children.Add(clock(b.S("s"), b.S("startTip"), v => BAct("at", id, v))); var d = BSay(" \u2013 ", 12); d.Foreground = br; one.Children.Add(d); one.Children.Add(clock(b.S("e"), "Click to set when it ends", v => BAct("end", id, v, b.N("st"))));
            }
            var r = new StackPanel { Orientation = Orientation.Horizontal }; DockPanel.SetDock(r, Dock.Right); one.Children.Add(r); var less = BStep("Shorter", "minus", () => BAct("step1", id, -1)); var longer = BStep("Longer", "add", () => BAct("step1", id, 1)); less.Height = longer.Height = 22; r.Children.Add(less); var len = (Border)length(); lt = (TextBlock)len.Child; r.Children.Add(len); r.Children.Add(longer); less.Opacity = longer.Opacity = 0; body.MouseEnter += (o, e) => less.Opacity = longer.Opacity = 1; body.MouseLeave += (o, e) => less.Opacity = longer.Opacity = 0;
            var two = new DockPanel { Margin = new Thickness(0, 2, 0, 0) }; DockPanel.SetDock(two, Dock.Top); body.Children.Add(two); DockPanel.SetDock(chk, Dock.Left); chk.VerticalAlignment = VerticalAlignment.Top; two.Children.Add(chk);
            var ends = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Top, Height = 28 }; DockPanel.SetDock(ends, Dock.Right); two.Children.Add(ends);
            if (b.N("pri") > 0) { var p = Press(BSay("P" + b.S("pri"), 12, b.N("pri") == 1 ? "--danger" : b.N("pri") == 2 ? "--warn" : "--text-2", true), b.S("priTip"), null); p.Width = 28; p.Height = 28; p.Click += (o, e) => BMenu(p, "pri", id); ends.Children.Add(p); }
            var ef = Press(Effort((int)b.N("lv"), b.S("ec")), b.S("effortTip"), () => BAct("effort", id)); ef.Width = ef.Height = 28; ends.Children.Add(ef); name.Margin = new Thickness(0, 5, 4, 5); two.Children.Add(name);
            var more = new WrapPanel { Margin = new Thickness(0, 2, 0, 0) }; DockPanel.SetDock(more, Dock.Top); Action<FrameworkElement> chip = e => { e.Margin = new Thickness(0, 0, 6, 4); more.Children.Add(e); };
            if (b.Has("gap")) { Bag g = b.O("gap"); var t = Tagged(g.S("s").Substring(1) + " free before", "--text-2", g.S("tip")); t.Cursor = Cursors.Hand; t.MouseLeftButtonUp += (o, e) => { e.Handled = true; BMenu(null, "fits", lane, id, g.N("mins")); }; chip(t); }
            foreach (Bag f in b.L("flags")) chip(Tagged(f.S("s"), f.B("bad") ? "--danger" : "--text-2", f.S("tip"))); if (b.Has("days")) chip(Tagged(b.O("days").S("s"), "--text-2", b.O("days").S("tip"))); if (skip) chip(Tagged("Not needed", "--text-2", null)); if (b.B("hid")) chip(Tagged("Hidden", "--text-2", null));
            if (b.S("link") != "") { string to = b.S("link"); var t = Tagged("Open link", "--accent", to); t.Cursor = Cursors.Hand; t.MouseLeftButtonUp += (o, e) => { e.Handled = true; Link(to); }; chip(t); }
            if (more.Children.Count > 0) body.Children.Add(more);
            if (b.S("note") != "" || b.B("noteOpen")) { bool none = b.S("note") == ""; var n = Paint.Wrap(Paint.Say(none ? "Note" : b.S("note"), 12, Look.Brush(none ? "--text-muted" : "--text-2")), 16); var ns = Slot(n, null, b.S("note"), 12, false, v => BAct("note", id, v), null); DockPanel.SetDock(ns, Dock.Top); body.Children.Add(ns); if (b.B("noteOpen") && none) ns.Loaded += (o, e) => { if (dragEnds == null) ((Action)ns.Tag)(); }; }
            body.Children.Add(new Border());
        }
        var a = Paint.Mix(s1, c, .34); var z = Paint.Mix(s1, c, .18); bool sel = b.B("sel"), broke = b.B("broke");
        var card = new Border { Child = body, MinHeight = high, Background = new LinearGradientBrush(a, z, 90), BorderBrush = sel ? Look.Brush("--text-1") : broke ? Look.Brush("--danger") : (Brush)new SolidColorBrush(Paint.Mix(Look.Colour("--border"), c, .55)), BorderThickness = new Thickness(sel ? 2 : 1), CornerRadius = new CornerRadius(6), Opacity = done || skip || b.B("hid") ? .5 : 1, VerticalAlignment = VerticalAlignment.Top };
        var all = new Grid { Margin = new Thickness(0, 0, 0, 6), Background = Brushes.Transparent }; all.Children.Add(card);
        all.MouseRightButtonUp += (o, e) => { e.Handled = true; BMenu(null, "block", lane, id); };
        Lift(all, p => Land(p, id, (to, before) => BAct("move", id, to, before)), () => { if (Keyboard.Modifiers == ModifierKeys.Control) BAct("sel", id, false); else if (Keyboard.Modifiers == ModifierKeys.Shift) BAct("sel", id, true); });
        if (!b.B("ongoing"))
        {
            all.Children.Add(Grip(VerticalAlignment.Bottom, dm => { double m = Math.Max(1, Math.Min(1440, dur + dm)); lt.Text = Long(m); card.Height = Math.Max(mini ? 34 : 52, high + (m - dur) * (per > 0 ? per : .75)); return m; }, m => { if (m != dur) BAct("dur", id, m); }, () => dur));
            if (b.Has("top")) { Bag t = b.O("top"); all.Children.Add(Grip(VerticalAlignment.Top, dm => { double m = Math.Max(t.N("lo"), Math.Min(t.N("hi"), dm)); lt.Text = Long(dur - m); card.Height = Math.Max(mini ? 34 : 52, high - m * (per > 0 ? per : .75)); return m; }, m => { if (m != 0) BAct("top", lane, id, m); }, () => 0)); }
        }
        return all;
    }
    /* "1h 20", "90" or "45m": minutes, however he types a length */
    void BDur(string id, string v)
    {
        Match m = Regex.Match(v.Trim().ToLowerInvariant(), @"^(?:(\d+(?:\.\d+)?)\s*h\w*)?\s*(?:(\d+)\s*m?\w*)?$"); double h = 0, n = 0; if (!m.Success || v.Trim() == "") { Undo(new List<string> { "Could not read " + v + " as a length" }, false); BOver(); return; }
        double.TryParse(m.Groups[1].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out h); double.TryParse(m.Groups[2].Value, NumberStyles.Float, CultureInfo.InvariantCulture, out n); BAct("dur", id, Math.Round(h * 60 + n));
    }
    static string Long(double m) { int n = (int)Math.Round(m); return n < 60 ? n + "m" : n / 60 + "h" + (n % 60 > 0 ? (n % 60).ToString("00") : ""); }
    static FrameworkElement Effort(int lv, string token) { var s = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Bottom, Height = 12 }; for (int i = 1; i <= 3; i++) s.Children.Add(new Rectangle { Width = 3, Height = 3 + i * 3, Margin = new Thickness(i > 1 ? 2 : 0, 0, 0, 0), VerticalAlignment = VerticalAlignment.Bottom, Fill = i <= lv ? Look.Brush(token) : Paint.Tint("--text-2", .3) }); return s; }
    /* the page's own rounding: by one minute under fifteen, by five past it */
    static double StepMin(double px, double per) { double v = px / per; return Math.Abs(v) < 15 ? Math.Round(v) : Math.Round(v / 5) * 5; }
    FrameworkElement Grip(VerticalAlignment side, Func<double, double> move, Action<double> done, Func<double> was)
    {
        var g = new Border { Height = 8, VerticalAlignment = side, Background = Brushes.Transparent, Cursor = Cursors.SizeNS, Tag = "grip" }; double y0 = 0, at = 0; bool on = false;
        Action<bool> end = keep => { if (!on) return; on = false; dragEnds = null; g.ReleaseMouseCapture(); if (keep) done(at); if (!keep || at == was()) { bSaid = ""; BlockAgain(); } else BOver(); };
        g.PreviewMouseLeftButtonDown += (o, e) => { e.Handled = true; Focus(); y0 = e.GetPosition(block).Y; at = was(); on = g.CaptureMouse(); if (on) dragEnds = end; };
        g.PreviewMouseMove += (o, e) => { if (on) { e.Handled = true; at = move(StepMin(e.GetPosition(block).Y - y0, .75)); } };
        g.PreviewMouseLeftButtonUp += (o, e) => { if (on) { e.Handled = true; end(true); } }; g.LostMouseCapture += (o, e) => end(false); return g;
    }
    FrameworkElement LaneSize(Bag l)
    {
        double t0 = l.N("mins"), least = l.N("least"), at = 0; var t = BSay(l.S("total"), 12); t.HorizontalAlignment = HorizontalAlignment.Center; var g = new Grid { Height = 24, Margin = new Thickness(8, 0, 8, 4), Background = Brushes.Transparent, ToolTip = "Drag to make every block longer or shorter by the same share" }; t.IsHitTestVisible = false;
        g.Children.Add(new Rectangle { Height = 2, Width = 40, Fill = Look.Brush("--border-strong"), VerticalAlignment = VerticalAlignment.Bottom, IsHitTestVisible = false }); g.Children.Add(t); string id = l.S("id"), was = l.S("total");
        var h = Grip(VerticalAlignment.Stretch, dm => { at = Math.Max(least - t0, dm); t.Text = Long(t0) + " to " + Long(t0 + at); return at; }, m => { if (m != 0) BAct("stretch", id, m); }, () => 0); h.Height = double.NaN; g.Children.Add(h); return g;
    }

    /* ── picking something up ──
       A picture of it follows the pointer. `over` is told where that is and
       hands back what letting go there would do. */
    void Lift(FrameworkElement t, Func<Point, Action> over, Action press, Func<FrameworkElement> whole = null)
    {
        Point from = new Point(), in_ = new Point(), now = new Point(); bool down = false, going = false, clean = false; Action drop = null; Border ghost = null; FrameworkElement body = null; var move = new TranslateTransform(); double op = 1; MouseEventHandler track = null;
        var edge = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(30) };
        edge.Tick += (o, e) => { if (Nudge(now)) { drop = over(now); } };
        Action<bool> end = keep =>
        {
            if (!down) return; block.PreviewMouseMove -= track; bool moved = going; down = going = false; edge.Stop(); bAir.Children.Clear(); Unmark(); if (body != null) body.Opacity = op; var d = drop; drop = null;
            if (moved) { dragEnds = null; t.ReleaseMouseCapture(); if (keep && d != null) d(); else BOver(); if (d != null) bHeld = false; }
        };
        t.PreviewMouseLeftButtonDown += (o, e) => { if (Typed(e.OriginalSource)) return; from = e.GetPosition(block); body = whole == null ? t : whole(); in_ = e.GetPosition(body); down = true; going = false; block.PreviewMouseMove -= track; block.PreviewMouseMove += track; };
        /* heard by the whole screen: a quick flick is off a thin strip before its first move arrives */
        track = (o, e) =>
        {
            if (!down) return; if (e.LeftButton != MouseButtonState.Pressed) { end(false); return; }
            now = e.GetPosition(block);
            if (!going)
            {
                if (Math.Abs(now.X - from.X) + Math.Abs(now.Y - from.Y) < 6) return;
                Focus(); going = true; ghost = new Border { Child = Picture(body), HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, RenderTransform = move, Opacity = .85 }; bAir.Children.Add(ghost); op = body.Opacity; body.Opacity = op * .35; dragEnds = end; t.CaptureMouse(); if (!going) return; edge.Start();
            }
            e.Handled = true; move.X = now.X - in_.X; move.Y = now.Y - in_.Y; drop = over(now);
        };
        t.PreviewMouseLeftButtonUp += (o, e) => { bool mine = going; clean = down && !going; end(true); if (mine) e.Handled = true; };
        t.LostMouseCapture += (o, e) => { if (going && e.OriginalSource == t) end(false); };
        if (press != null) t.MouseLeftButtonUp += (o, e) => { if (!e.Handled && clean) press(); };
    }
    static bool Typed(object o) { for (var d = o as DependencyObject; d != null; d = d is Visual ? VisualTreeHelper.GetParent(d) : LogicalTreeHelper.GetParent(d)) if (d is TextBox || d is FrameworkElement && Equals(((FrameworkElement)d).Tag, "grip")) return true; return false; }
    static Image Picture(FrameworkElement e)
    {
        double w = Math.Max(1, e.ActualWidth), h = Math.Max(1, e.ActualHeight); var v = new DrawingVisual(); using (DrawingContext c = v.RenderOpen()) c.DrawRectangle(new VisualBrush(e) { Stretch = System.Windows.Media.Stretch.None, AlignmentX = AlignmentX.Left, AlignmentY = AlignmentY.Top }, null, new Rect(0, 0, w, h));
        var m = PresentationSource.FromVisual(e); double k = m == null ? 1 : m.CompositionTarget.TransformToDevice.M11; var b = new RenderTargetBitmap((int)Math.Ceiling(w * k), (int)Math.Ceiling(h * k), 96 * k, 96 * k, PixelFormats.Pbgra32); b.Render(v); b.Freeze(); return new Image { Source = b, Width = w, Height = h };
    }
    /* near an edge the routine, or the day, moves along under the pointer */
    bool Nudge(Point p)
    {
        bool did = false; if (bView == "plan") { Point h = block.TranslatePoint(p, bHours); double was = bCalAt.VerticalOffset; if (bZoom <= 1 || h.X < 0 || h.X > bHours.ActualWidth) return false; if (h.Y > 0 && h.Y < 32) bCalAt.ScrollToVerticalOffset(was - 12); else if (h.Y > bHours.ActualHeight - 32 && h.Y < bHours.ActualHeight) bCalAt.ScrollToVerticalOffset(was + 12); return bCalAt.VerticalOffset != was; } Point w = block.TranslatePoint(p, bWide); if (w.Y > 0 && w.X > 0 && w.X < 40 && bWide.HorizontalOffset > 0) { bWide.ScrollToHorizontalOffset(bWide.HorizontalOffset - 14); did = true; } else if (w.X > bWide.ActualWidth - 40 && bWide.HorizontalOffset < bWide.ScrollableWidth) { bWide.ScrollToHorizontalOffset(bWide.HorizontalOffset + 14); did = true; }
        foreach (BLane l in bCols) { Point q = block.TranslatePoint(p, l.Scroll); if (q.X < 0 || q.X > l.Scroll.ActualWidth) continue; if (q.Y < 32 && q.Y > -60 && l.Scroll.VerticalOffset > 0) { l.Scroll.ScrollToVerticalOffset(l.Scroll.VerticalOffset - 10); did = true; } else if (q.Y > l.Scroll.ActualHeight - 32 && l.Scroll.VerticalOffset < l.Scroll.ScrollableHeight) { l.Scroll.ScrollToVerticalOffset(l.Scroll.VerticalOffset + 10); did = true; } }
        return did;
    }
    Grid bHole; Border bLit; Brush bWas;
    void Unmark() { if (bMark != null && bMark.Parent != null) bCal.Children.Remove(bMark); if (bHole != null && bHole.Parent is Panel) ((Panel)bHole.Parent).Children.Remove(bHole); if (bLit != null) { bLit.BorderBrush = bWas; bLit = null; } }
    void Lit(Border b, string token) { if (bLit == b) return; if (bLit != null) bLit.BorderBrush = bWas; bLit = b; bWas = b.BorderBrush; b.BorderBrush = Look.Brush(token); }
    /* where a block let go here would go: a dashed gap shows it, and it is said as the block it lands before */
    Action Land(Point p, string id, Action<string, string> put)
    {
        if (id != "" && bBin.IsVisible && block.TranslatePoint(p, bBin).X < bBin.ActualWidth) { Unmark(); Lit(bBin, "--danger"); return () => put("", ""); }
        foreach (BLane l in bCols)
        {
            Point c = block.TranslatePoint(p, l.Card); if (c.X < 0 || c.X > l.Card.ActualWidth) continue;
            if (bLit != null) Unmark();
            int hole = bHole != null && bHole.Parent == l.List ? l.List.Children.IndexOf(bHole) : -1; double skip = hole < 0 ? 0 : bHole.ActualHeight + bHole.Margin.Bottom; string before = "", after = ""; FrameworkElement at = null; double y = block.TranslatePoint(p, l.List).Y;
            if (!l.Say.B("byPri")) foreach (var r in l.Rows) { double top = r.Value.TranslatePoint(new Point(), l.List).Y - (hole >= 0 && l.List.Children.IndexOf(r.Value) > hole ? skip : 0); if (y < top + r.Value.ActualHeight / 2) { before = r.Key; at = r.Value; break; } after = r.Key; } else after = l.Rows.Count > 0 ? l.Rows[l.Rows.Count - 1].Key : "";
            if (id != "" && (before == id || after == id)) { Unmark(); return null; }
            if (bHole == null) { bHole = new Grid { Height = 40, Margin = new Thickness(0, 0, 0, 6), IsHitTestVisible = false }; bHole.Children.Add(Dashed(6, "--accent")); }
            int want = at == null ? l.List.Children.Count - (hole >= 0 ? 1 : 0) : l.List.Children.IndexOf(at) - (hole >= 0 && l.List.Children.IndexOf(at) > hole ? 1 : 0);
            if (want != hole) { Unmark(); l.List.Children.Insert(want, bHole); l.List.UpdateLayout(); }
            string to = l.Say.S("id"); return () => put(to, before);
        }
        Unmark(); return null;
    }
    Action LaneOver(Point p, string id)
    {
        foreach (BLane l in bCols) { Point c = block.TranslatePoint(p, l.Card); if (c.X < 0 || c.X > l.Card.ActualWidth) continue; string on = l.Say.S("id"); if (on == id) break; Lit(l.Card, "--accent"); return () => BAct("lane", id, on); }
        Unmark(); return null;
    }

    /* ── menus and boxes ── */
    void BMenu(UIElement at, string kind, params object[] a)
    {
        var all = new object[] { kind, a.Length > 0 ? a[0] : null, a.Length > 1 ? a[1] : null, a.Length > 2 ? a[2] : null }; Point p = at == null ? Mouse.GetPosition(block) : at.TranslatePoint(new Point(0, at.RenderSize.Height), block);
        brain.Do(() => { string s = brain.BlockMenu(all); Dispatcher.BeginInvoke(new Action(() => { var l = Rows2(Bag.Read(s).L("l")); if (l.Count > 0) BDrop(p, l.ToArray()); })); });
    }
    List<object> Rows2(List<Bag> l, Action<int> to = null)
    {
        if (to == null) to = n => BDo("_bpress", n); var o = new List<object>(); bool ticks = l.Any(x => x.Has("on"));
        foreach (Bag x in l)
        {
            string t = x.S("t");
            if (t == "-") { if (o.Count > 0 && !(o[o.Count - 1] is Separator)) o.Add(new Separator()); }
            else if (t == "h") { var h = BSay(x.S("s"), 12); h.HorizontalAlignment = HorizontalAlignment.Left; h.Margin = new Thickness(0, 6, 0, 0); h.IsHitTestVisible = false; o.Add(new MenuItem { Header = h, IsEnabled = false, Height = 28 }); }
            else if (t == "p") { var w = new WrapPanel { Width = 264 }; foreach (Bag c in x.L("pal")) { int n = (int)c.N("n"); w.Children.Add(Swatch(c.S("c"), c.B("on"), c.S("s"), () => { if (bDrop != null) bDrop.IsOpen = false; to(n); })); } o.Add(new MenuItem { Header = w, StaysOpenOnClick = true, Height = double.NaN }); }
            else
            {
                var g = new DockPanel { MinWidth = 200 }; Border tick = null; bool on = x.B("on"), has = x.Has("on"); Bag me = x; Func<bool, UIElement> mark = y => y ? Look.Icon("done", 14, Look.Brush("--accent")) : null;
                if (ticks) { tick = new Border { Width = 22, Child = mark(on) }; DockPanel.SetDock(tick, Dock.Left); g.Children.Add(tick); }
                if (x.Has("sub")) { var ar = Look.Icon("next", 12, Look.Brush("--text-2")); ar.Margin = new Thickness(12, 0, 0, 0); DockPanel.SetDock(ar, Dock.Right); g.Children.Add(ar); }
                if (x.S("k") != "") { var k = BSay(x.S("k"), 12); k.Margin = new Thickness(16, 0, 0, 0); DockPanel.SetDock(k, Dock.Right); g.Children.Add(k); }
                g.Children.Add(Paint.Say(x.S("s").Replace(" \u2014 ", ", "), 14, Look.Brush(x.B("red") ? "--danger" : "--text-1"))); var m = new MenuItem { Header = g, Height = 32 }; AutomationProperties.SetName(m, x.S("s"));
                if (x.Has("sub")) foreach (object s in Rows2(x.L("sub"), to)) m.Items.Add(s);
                else { bool stay = x.B("keep") && has; m.StaysOpenOnClick = stay; m.Click += (o1, e) => { if (e.OriginalSource != m) return; if (stay) { on = !on; tick.Child = mark(on); bKeep = true; } to((int)me.N("n")); }; }
                o.Add(m);
            }
        }
        if (o.Count > 0 && o[o.Count - 1] is Separator) o.RemoveAt(o.Count - 1); return o;
    }
    ContextMenu bDrop;
    void BDrop(Point? p, params object[] items)
    {
        var m = new ContextMenu { Resources = Resources }; foreach (object x in items) m.Items.Add(x); Grid host = Host; Point at = p ?? Mouse.GetPosition(host);
        m.PlacementTarget = host; m.Placement = PlacementMode.RelativePoint; m.HorizontalOffset = at.X; m.VerticalOffset = at.Y; bMenu = true; bDrop = m;
        m.Closed += (o, e) => { bMenu = false; bShutAt = DateTime.UtcNow; Dispatcher.BeginInvoke(DispatcherPriority.Input, new Action(() => { if (!IsKeyboardFocusWithin && !(Keyboard.FocusedElement is MenuItem || Keyboard.FocusedElement is TextBox)) Focus(); BOver(); CoOver(); })); }; m.IsOpen = true;
    }
    void BAsk(Bag a)
    {
        string kind = a.S("kind"); if (kind == "often") { AskOften(a); return; } if (kind == "day") { MonthPop(null, a.S("cur"), a.S("max"), d => BDo("_banswer", d)); return; }
        Action close; bool said = false; string q = a.S("q"), more = a.S("note"); int cut = q.IndexOf("? "); if (cut > 0) { more = q.Substring(cut + 2) + (more == "" ? "" : " " + more); q = q.Substring(0, cut); } var card = Sheet(q.ToUpperInvariant().TrimEnd('?', '\u2026') + (kind == "sure" ? "?" : ""), out close, () => { if (!said && kind == "sure") BDo("_banswer", ""); BOver(); }); if (more != "") card.Children.Add(Note(more));
        if (kind == "sure") { var y = Goes("YES", () => { said = true; close(); BDo("_banswer", "1"); }); card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), y)); y.Focus(); return; }
        var t = OneLine(a.S("cur"), a.S("q")); card.Children.Add(Framed(t)); Action save = () => { said = true; string v = t.Text; close(); if (v.Trim() != "" || kind == "time" || a.S("note") != "") BDo("_banswer", v); };
        t.PreviewKeyDown += (o, e) => { if (e.Key == Key.Enter) { e.Handled = true; save(); } }; card.Children.Add(Presses(Boxed("CANCEL", "Cancel", close), Goes("SAVE", save))); t.Focus(); t.SelectAll();
    }
    /* a month to press a day in; `max` is the last day that can be picked, or nothing */
    void MonthPop(UIElement at, string day, string max, Action<string> pick)
    {
        var all = new StackPanel { Width = 308, Margin = new Thickness(8) }; var pop = Pop(at, all); DateTime on = D(day), m = new DateTime(on.Year, on.Month, 1); Action draw = null; string today = bNow == null ? "" : bNow.S("today");
        draw = () =>
        {
            all.Children.Clear(); var h = new DockPanel(); var a = Press(Look.Icon("back", 16, Look.Brush("--text-1")), "Month before", () => { m = m.AddMonths(-1); draw(); }); var z = Press(Look.Icon("next", 16, Look.Brush("--text-1")), "Month after", () => { m = m.AddMonths(1); draw(); }); a.ToolTip = z.ToolTip = null; a.Width = z.Width = a.Height = z.Height = 44; DockPanel.SetDock(a, Dock.Left); DockPanel.SetDock(z, Dock.Right); h.Children.Add(a); h.Children.Add(z); var t = Paint.Say(m.ToString("MMMM yyyy", CultureInfo.InvariantCulture), 16, Look.Brush("--text-1"), Look.Display, FontWeights.SemiBold); t.HorizontalAlignment = HorizontalAlignment.Center; h.Children.Add(t); all.Children.Add(h);
            var g = new UniformGrid { Columns = 7 }; foreach (string s in "M T W T F S S".Split(' ')) { var w = BSay(s, 12); w.HorizontalAlignment = HorizontalAlignment.Center; w.Height = 24; g.Children.Add(w); }
            int lead = ((int)m.DayOfWeek + 6) % 7, n = DateTime.DaysInMonth(m.Year, m.Month); for (int i = 0; i < lead; i++) g.Children.Add(new Border());
            for (int i = 1; i <= n; i++) { string d = D(m.AddDays(i - 1)); bool me = d == day, no = max != "" && string.CompareOrdinal(d, max) > 0; var b = Press(Paint.Say(i.ToString(), 14, Look.Brush(no ? "--text-muted" : me ? "--accent-fg" : d == today ? "--accent" : "--text-1"), Look.Display, FontWeights.Medium), d, () => { pop.IsOpen = false; pick(d); }); b.ToolTip = null; b.Height = 44; b.IsEnabled = !no; if (me) b.Background = Look.Brush("--accent"); g.Children.Add(b); } all.Children.Add(g);
        }; draw(); pop.IsOpen = true;
    }

    bool BlockKey(KeyEventArgs e)
    {
        if (bNow.S("v") == "plan") return PlanKey(e); if (bNow.S("v") == "flow") return FlowKey(e);
        if (bNow.S("v") != "day") return false;
        if (Keyboard.Modifiers == ModifierKeys.Control && e.Key == Key.A) { BAct("all"); return true; }
        if (Keyboard.Modifiers != ModifierKeys.None) return false; bool some = bNow.O("foot").N("picked") > 0;
        if (e.Key == Key.Left || e.Key == Key.Right) { BAct("step", e.Key == Key.Left ? -1 : 1); return true; }
        if (e.Key == Key.Delete && some) { BAct("delsel"); return true; } if (e.Key == Key.Escape && some) { BAct("unsel"); return true; } return false;
    }
}
