/* ══════════════ the page, with no browser: running it ══════════════
   One app's own file, read off the disk and run: its rules on Jint, its rows
   from Store.exe's copy, its writes handed back to Store.exe. Everything here
   is called on one thread, the page's own (Sheet in Paint.cs is the window's
   side). Nothing is fetched from anywhere but the suite's folder. */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using Jint;
using Jint.Native;
using Jint.Native.Object;

namespace Paper
{
class Site
{
    public readonly string App, Folder; public readonly Dom D; public readonly Engine E; public string Title = ""; public readonly Css.Book Book = new Css.Book(); public Action<string> Log = s => { };
    public Func<string, string> RowsOf; /* every row of a type, as a list in JSON */ public Func<List<string>> Kinds; public Action<string> Write; /* a file for Store.exe */
    readonly Dictionary<string, string> keep = new Dictionary<string, string>(StringComparer.Ordinal); public string KeepFile; bool kept;
    class Due { public int Id; public DateTime At; public JsValue F; public JsValue[] A; public double Every; } readonly List<Due> due = new List<Due>(); int ids; readonly List<KeyValuePair<int, JsValue>> frames = new List<KeyValuePair<int, JsValue>>();
    string sheets = ""; public string Search = "";

    /* what a page takes for granted, that Jint has not got */
    const string BOOT = @"
var window=globalThis,self=globalThis,top=globalThis,parent=globalThis,frames=[],opener=null;
var console={log:function(){_log([].map.call(arguments,String).join(' '))},error:function(){_log('error: '+[].map.call(arguments,function(x){return x&&x.stack?x.message+' '+x.stack:String(x)}).join(' '))},debug:function(){},group:function(){},groupEnd:function(){},time:function(){},timeEnd:function(){},table:function(){}};console.info=console.log;console.warn=console.log;
var performance={now:function(){return _now()},mark:function(){},measure:function(){},getEntriesByType:function(){return []},getEntriesByName:function(){return []},timeOrigin:Date.now()-_now()};
function _bag(get,set,del,keys){return {getItem:function(k){return get(String(k))},setItem:function(k,v){set(String(k),String(v))},removeItem:function(k){del(String(k))},key:function(i){var l=keys();return i<l.length?l[i]:null},clear:function(){keys().forEach(function(k){del(k)})},get length(){return keys().length}}}
var localStorage=_bag(_kget,_kset,_kdel,_keys),sessionStorage=(function(){var m={};return _bag(function(k){return k in m?m[k]:null},function(k,v){m[k]=v},function(k){delete m[k]},function(){return Object.keys(m)})})();
var navigator={userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Motherbase',platform:'Win32',language:'en-US',languages:['en-US'],onLine:true,maxTouchPoints:0,vibrate:function(){return false},clipboard:{writeText:function(s){_copy(String(s));return Promise.resolve()},readText:function(){return Promise.resolve(_pasted())},write:function(){return Promise.reject(new Error('not here'))}},storage:{persist:function(){return Promise.resolve(true)},persisted:function(){return Promise.resolve(true)},estimate:function(){return Promise.resolve({usage:0,quota:1e12})}}};
var location={href:_here,protocol:'app:',host:'',hostname:'',origin:'app://motherbase',pathname:_here.replace(/^app:\/\/motherbase/,'').split('?')[0],search:_search,hash:'',reload:function(){_go('')},replace:function(u){_go(String(u))},assign:function(u){_go(String(u))},toString:function(){return this.href}};
var history=(function(){var l=[null],i=0;return {get length(){return l.length},get state(){return l[i]},pushState:function(s){l.length=i+1;l.push(s);i++},replaceState:function(s){l[i]=s},go:function(n){var j=i+(n||0);if(j<0||j>=l.length)return;setTimeout(function(){i=j;_fire(null,'popstate',{state:l[i]})},0)},back:function(){this.go(-1)},forward:function(){this.go(1)},scrollRestoration:'auto'}})();
var screen={get width(){return _wide()},get height(){return _tall()},get availWidth(){return _wide()},get availHeight(){return _tall()},orientation:{type:'landscape-primary',addEventListener:function(){}}};
['innerWidth','outerWidth'].forEach(function(k){Object.defineProperty(window,k,{get:function(){return _wide()},configurable:true})});['innerHeight','outerHeight'].forEach(function(k){Object.defineProperty(window,k,{get:function(){return _tall()},configurable:true})});
['scrollX','pageXOffset'].forEach(function(k){Object.defineProperty(window,k,{get:function(){return document.documentElement.scrollLeft},configurable:true})});['scrollY','pageYOffset'].forEach(function(k){Object.defineProperty(window,k,{get:function(){return document.documentElement.scrollTop},configurable:true})});
var devicePixelRatio=1;function scrollTo(a,b){document.documentElement.scrollTo(a,b)}function scrollBy(a,b){document.documentElement.scrollBy(a,b)}
function queueMicrotask(f){Promise.resolve().then(f)}function structuredClone(x){return x===undefined?x:JSON.parse(JSON.stringify(x))}
function requestIdleCallback(f){return setTimeout(function(){f({didTimeout:false,timeRemaining:function(){return 40}})},30)}function cancelIdleCallback(i){clearTimeout(i)}
function alert(s){_log('alert '+s)}function confirm(){return false}function prompt(){return null}function open(u){_go(String(u));return null}function close(){}function print(){}function postMessage(m){setTimeout(function(){_fire(null,'message',{data:m,origin:location.origin,source:window})},0)}
function _anim(){var a={play:function(){},pause:function(){},cancel:function(){},finish:function(){},reverse:function(){},commitStyles:function(){},persist:function(){},playState:'finished',effect:null,currentTime:0,addEventListener:function(n,f){if(n=='finish')setTimeout(f,0)},removeEventListener:function(){}};a.finished=a.ready=Promise.resolve(a);var fin=null;Object.defineProperty(a,'onfinish',{get:function(){return fin},set:function(f){fin=f;if(f)setTimeout(function(){f.call(a,{})},0)}});return a}
var _mq=[];function matchMedia(q){var o={media:q,get matches(){return _media(q)},l:[],addEventListener:function(n,f){o.l.push(f)},removeEventListener:function(n,f){o.l=o.l.filter(function(x){return x!==f})},addListener:function(f){o.l.push(f)},removeListener:function(){},onchange:null};o.was=o.matches;_mq.push(o);return o}
function _resized(){_mq.forEach(function(o){var m=o.matches;if(m!==o.was){o.was=m;o.l.concat(o.onchange||[]).forEach(function(f){f.call(o,{matches:m,media:o.media})})}});_fire(null,'resize',{});}
var _ro=[],_io=[],_mo=[];
function ResizeObserver(f){this.f=f;this.t=[]}ResizeObserver.prototype={observe:function(n){if(this.t.some(function(x){return x.n===n}))return;this.t.push({n:n,w:-1,h:-1});if(_ro.indexOf(this)<0)_ro.push(this)},unobserve:function(n){this.t=this.t.filter(function(x){return x.n!==n})},disconnect:function(){this.t=[];var i=_ro.indexOf(this);if(i>-1)_ro.splice(i,1)}};
function _sizes(){var any=false;_ro.slice().forEach(function(o){var l=[];o.t.forEach(function(x){if(!x.n.isConnected){return}var w=x.n.clientWidth,h=x.n.clientHeight;if(w!==x.w||h!==x.h){x.w=w;x.h=h;l.push({target:x.n,contentRect:{width:w,height:h,top:0,left:0},contentBoxSize:[{inlineSize:w,blockSize:h}],borderBoxSize:[{inlineSize:w,blockSize:h}]})}});if(l.length){any=true;o.f.call(o,l,o)}});
  _io.slice().forEach(function(o){var l=[];o.t.forEach(function(x){if(!x.n.isConnected)return;var r=x.n.getBoundingClientRect(),m=o.m,on=r.bottom>-m&&r.top<_tall()+m&&r.right>-m&&r.left<_wide()+m&&(r.width>0||r.height>0);if(on!==x.on){x.on=on;l.push({target:x.n,isIntersecting:on,intersectionRatio:on?1:0,boundingClientRect:r})}});if(l.length){any=true;o.f.call(o,l,o)}});return any}
function IntersectionObserver(f,o){this.f=f;this.t=[];this.m=o&&o.rootMargin?parseFloat(o.rootMargin)||0:0}IntersectionObserver.prototype={observe:function(n){this.t.push({n:n,on:null});if(_io.indexOf(this)<0)_io.push(this)},unobserve:function(n){this.t=this.t.filter(function(x){return x.n!==n})},disconnect:function(){this.t=[];var i=_io.indexOf(this);if(i>-1)_io.splice(i,1)},takeRecords:function(){return []}};
function MutationObserver(f){this.f=f;this.t=[]}MutationObserver.prototype={observe:function(n,o){this.t.push({n:n,o:o||{}});if(_mo.indexOf(this)<0)_mo.push(this)},disconnect:function(){this.t=[];var i=_mo.indexOf(this);if(i>-1)_mo.splice(i,1)},takeRecords:function(){return []}};
function _moved(list){_mo.slice().forEach(function(o){var l=list.filter(function(r){return o.t.some(function(x){return r.kids?x.o.childList&&(x.n===r.target||x.o.subtree&&x.n.contains(r.target)):x.o.attributes&&(x.n===r.target||x.o.subtree&&x.n.contains(r.target))&&(!x.o.attributeFilter||x.o.attributeFilter.indexOf(r.attributeName)>-1)})});if(l.length)try{o.f.call(o,l.map(function(r){return {type:r.kids?'childList':'attributes',target:r.target,attributeName:r.attributeName,addedNodes:r.added||[],removedNodes:[]}}),o)}catch(e){console.error(e)}})}
function getComputedStyle(n,p){return {getPropertyValue:function(k){return _look(n,String(k))},get display(){return _look(n,'display')},get color(){return _look(n,'color')},get backgroundColor(){return _look(n,'background-color')},get position(){return _look(n,'position')},get visibility(){return _look(n,'visibility')},get overflowY(){return _look(n,'overflow-y')},get overflowX(){return _look(n,'overflow-x')},get overflow(){return _look(n,'overflow-y')},get fontSize(){return _look(n,'font-size')},get fontFamily(){return _look(n,'font-family')},get fontWeight(){return _look(n,'font-weight')},get lineHeight(){return _look(n,'line-height')},get opacity(){return _look(n,'opacity')},get paddingLeft(){return _look(n,'padding-left')},get paddingRight(){return _look(n,'padding-right')},get paddingTop(){return _look(n,'padding-top')},get paddingBottom(){return _look(n,'padding-bottom')},get rowGap(){return _look(n,'row-gap')},get columnGap(){return _look(n,'column-gap')},get gap(){return _look(n,'row-gap')},get gridTemplateColumns(){return _look(n,'grid-template-columns')},get transform(){return 'none'},get cursor(){return _look(n,'cursor')},get borderRadius(){return _look(n,'border-radius')},get zIndex(){return _look(n,'z-index')},get letterSpacing(){return _look(n,'letter-spacing')},length:0}}
function fetch(u){u=String(u&&u.url||u);return new Promise(function(ok,no){var t=_read(u);if(t==null){no(new TypeError('Failed to fetch'));return}ok({ok:true,status:200,url:u,headers:{get:function(){return null}},text:function(){return Promise.resolve(t)},json:function(){try{return Promise.resolve(JSON.parse(t))}catch(e){return Promise.reject(e)}},clone:function(){return this}})})}
function Event(n,o){return _event(n,o||{})}function CustomEvent(n,o){return _event(n,o||{})}function KeyboardEvent(n,o){return _event(n,o||{})}function MouseEvent(n,o){return _event(n,o||{})}function PointerEvent(n,o){return _event(n,o||{})}function InputEvent(n,o){return _event(n,o||{})}function FocusEvent(n,o){return _event(n,o||{})}
function Blob(p,o){this.parts=p||[];this.type=o&&o.type||'';this.size=this.parts.reduce(function(a,x){return a+(x&&(x.length||x.byteLength||x.size)||0)},0)}Blob.prototype={text:function(){return Promise.resolve(this.parts.map(String).join(''))},slice:function(){return this}};function File(p,n,o){Blob.call(this,p,o);this.name=n}File.prototype=Object.create(Blob.prototype);
function _file(n,b64,t){var s=atob(b64),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);var f=new File([a],n);f.bytes=a;f.size=a.length;f.lastModified=t;var x=n.split('.').pop().toLowerCase();f.type={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',csv:'text/csv',json:'application/json',pdf:'application/pdf',txt:'text/plain'}[x]||'';f.url='data:'+f.type+';base64,'+b64;f.text=function(){return Promise.resolve(new TextDecoder().decode(a))};f.arrayBuffer=function(){return Promise.resolve(a.buffer)};return f}
function FileReader(){}FileReader.prototype={readAsArrayBuffer:function(b){var me=this;b.arrayBuffer().then(function(r){me.result=r;if(me.onload)me.onload({target:me})})},readAsText:function(b){var me=this;b.text().then(function(t){me.result=t;var e={target:me};if(me.onload)me.onload(e);if(me.onloadend)me.onloadend(e)})},readAsDataURL:function(b){var me=this;setTimeout(function(){me.result=b.url||'data:,';if(me.onload)me.onload({target:me})},0)}};
var _urls={},_urln=0,URL=function(u,b){u=String(u);var m=/^([a-z]+:)?(\/\/[^\/?#]*)?([^?#]*)(\?[^#]*)?(#.*)?$/.exec(u)||[];this.href=u;this.protocol=m[1]||'app:';this.host=(m[2]||'').slice(2);this.hostname=this.host;this.origin=this.protocol+(m[2]||'');this.pathname=m[3]||'/';this.search=m[4]||'';this.hash=m[5]||'';this.searchParams=new URLSearchParams(this.search);this.toString=function(){return this.href}};URL.createObjectURL=function(b){var k='blob:'+(++_urln);_urls[k]=b;return k};URL.revokeObjectURL=function(){};
function URLSearchParams(s){var m=[];if(typeof s=='string')s.replace(/^\?/,'').split('&').forEach(function(x){if(!x)return;var i=x.indexOf('=');m.push([decodeURIComponent(i<0?x:x.slice(0,i)),i<0?'':decodeURIComponent(x.slice(i+1).replace(/\+/g,' '))])});else if(s)Object.keys(s).forEach(function(k){m.push([k,String(s[k])])});this.get=function(k){for(var i=0;i<m.length;i++)if(m[i][0]==k)return m[i][1];return null};this.has=function(k){return this.get(k)!=null};this.set=function(k,v){m=m.filter(function(x){return x[0]!=k});m.push([k,String(v)])};this.append=function(k,v){m.push([k,String(v)])};this.delete=function(k){m=m.filter(function(x){return x[0]!=k})};this.toString=function(){return m.map(function(x){return encodeURIComponent(x[0])+'='+encodeURIComponent(x[1])}).join('&')};this.forEach=function(f){m.forEach(function(x){f(x[1],x[0])})}}
function TextEncoder(){}TextEncoder.prototype.encode=function(s){var u=unescape(encodeURIComponent(s)),a=new Uint8Array(u.length);for(var i=0;i<u.length;i++)a[i]=u.charCodeAt(i);return a};function TextDecoder(){}TextDecoder.prototype.decode=function(b){var a=new Uint8Array(b.buffer||b),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);try{return decodeURIComponent(escape(s))}catch(e){return s}};
var _b64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';function btoa(s){var o='';for(var i=0;i<s.length;i+=3){var a=s.charCodeAt(i),b=s.charCodeAt(i+1),c=s.charCodeAt(i+2),n=a<<16|(b||0)<<8|(c||0);o+=_b64[n>>18]+_b64[n>>12&63]+(i+1<s.length?_b64[n>>6&63]:'=')+(i+2<s.length?_b64[n&63]:'=')}return o}function atob(s){s=String(s).replace(/[^A-Za-z0-9+\/]/g,'');var o='',n=0,b=0;for(var i=0;i<s.length;i++){n=n<<6|_b64.indexOf(s[i]);b+=6;if(b>=8){b-=8;o+=String.fromCharCode(n>>b&255)}}return o}
var crypto={getRandomValues:function(a){for(var i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*4294967296);return a},randomUUID:function(){return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,function(){return (Math.random()*16|0).toString(16)})}};
function Path2D(d){this.d=d&&d.d||d||''}Path2D.prototype={moveTo:function(x,y){this.d+='M'+x+' '+y},lineTo:function(x,y){this.d+='L'+x+' '+y},closePath:function(){this.d+='Z'},rect:function(x,y,w,h){this.d+='M'+x+' '+y+'h'+w+'v'+h+'h'+(-w)+'Z'},arc:function(x,y,r,a,b){var full=Math.abs(b-a)>6.28;if(full)this.d+='M'+(x+r)+' '+y+'A'+r+' '+r+' 0 1 1 '+(x-r)+' '+y+'A'+r+' '+r+' 0 1 1 '+(x+r)+' '+y;else this.d+='M'+(x+r*Math.cos(a))+' '+(y+r*Math.sin(a))+'A'+r+' '+r+' 0 '+(Math.abs(b-a)>Math.PI?1:0)+' 1 '+(x+r*Math.cos(b))+' '+(y+r*Math.sin(b))},quadraticCurveTo:function(a,b,x,y){this.d+='Q'+[a,b,x,y].join(' ')},bezierCurveTo:function(a,b,c,d,x,y){this.d+='C'+[a,b,c,d,x,y].join(' ')},addPath:function(p){this.d+=p.d}};
function AbortController(){this.signal={aborted:false,addEventListener:function(){}};this.abort=function(){this.signal.aborted=true}}function DOMParser(){}DOMParser.prototype.parseFromString=function(s){var d=document.createElement('div');d.innerHTML=s;d.documentElement=d.firstElementChild;return d};function Image(){return document.createElement('img')}
function HTMLElement(){}var Element=HTMLElement,Node=HTMLElement,HTMLInputElement=HTMLElement;Object.defineProperty(HTMLElement,Symbol.hasInstance,{value:function(x){return !!x&&x.nodeType===1}});
var CSS={escape:function(s){return String(s).replace(/[^\w-]/g,function(c){return '\\'+c})},supports:function(){return true}};var visualViewport={get width(){return _wide()},get height(){return _tall()},offsetTop:0,offsetLeft:0,scale:1,addEventListener:function(){},removeEventListener:function(){}};
/* dates in words, as Chrome says them */
(function(){var D=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],M=['January','February','March','April','May','June','July','August','September','October','November','December'],p=function(n){return (n<10?'0':'')+n};
function day(d,o){var w=o.weekday?(o.weekday=='long'?D[d.getDay()]:o.weekday=='narrow'?D[d.getDay()][0]:D[d.getDay()].slice(0,3)):'',y=o.year?(o.year=='2-digit'?p(d.getFullYear()%100):String(d.getFullYear())):'',dd=o.day?(o.day=='2-digit'?p(d.getDate()):String(d.getDate())):'';
  if(o.month=='numeric'||o.month=='2-digit'||!o.month&&!w&&!dd&&!y){var m=o.month=='2-digit'?p(d.getMonth()+1):String(d.getMonth()+1);return (w?w+', ':'')+[m,dd,y].filter(String).join('/')}
  var mm=o.month?(o.month=='long'?M[d.getMonth()]:o.month=='narrow'?M[d.getMonth()][0]:M[d.getMonth()].slice(0,3)):'',md=[mm,dd].filter(String).join(' ');return [w,dd&&y?md+', '+y:[md,y].filter(String).join(' ')].filter(String).join(', ')}
function time(d,o){var h=d.getHours(),z=o.hour12===false||o.hourCycle=='h23',s=(z?p(h):o.hour=='2-digit'?p(h%12||12):String(h%12||12));if(o.minute)s+=':'+p(d.getMinutes());if(o.second)s+=':'+p(d.getSeconds());return s+(z?'':' '+(h<12?'AM':'PM'))}
Date.prototype.toLocaleDateString=function(l,o){return day(this,o&&(o.weekday||o.year||o.month||o.day)?o:{year:'numeric',month:'numeric',day:'numeric'})};Date.prototype.toLocaleTimeString=function(l,o){return time(this,o&&(o.hour||o.minute||o.second)?o:Object.assign({hour:'numeric',minute:'2-digit',second:'2-digit'},o||{}))};
Date.prototype.toLocaleString=function(l,o){if(o&&(o.hour||o.minute)&&!(o.weekday||o.year||o.month||o.day))return time(this,o);if(o&&!(o.hour||o.minute)&&(o.weekday||o.year||o.month||o.day))return day(this,o);var a=o&&o.hour?o:{year:'numeric',month:'numeric',day:'numeric'},b=o&&o.hour?o:{hour:'numeric',minute:'2-digit',second:'2-digit'};return day(this,a)+', '+time(this,b)};
Intl.DateTimeFormat=function(l,o){return {format:function(d){return new Date(d==null?Date.now():d).toLocaleString('en-US',o||{year:'numeric',month:'numeric',day:'numeric'})},resolvedOptions:function(){return {timeZone:_zone,locale:'en-US'}},formatToParts:function(){return []}}};})();
";
    /* the rows, by the kind, the first time the page asks for one; and what it writes, kept to hand over */
    const string STORE = @"
var _ops=[],_deep=0,_had={},_feeding=0;
(function(){['set','patch','del'].forEach(function(w){var was=Rec[w];Rec[w]=function(type,date,key,x){_want(type);var id=Rec.idOf(type,date,key),old=Rec._rows[id];_deep++;try{var r=was.apply(Rec,arguments)}finally{_deep--}
if(!_deep&&Rec._rows[id]!==old){var o={'do':w,type:type,date:date||null,key:String(key)};if(w=='set')o.payload=x;if(w=='patch'){o.changes={};o.drop=[];Object.keys(x).forEach(function(f){if(x[f]===undefined)o.drop.push(f);else o.changes[f]=x[f]})}_ops.push(JSON.stringify(o))}return r}});
var merge=Rec.merge;Rec.merge=function(l){if(_feeding||_deep)return merge.apply(Rec,arguments);(l||[]).forEach(function(r){if(r&&r.type)_want(r.type)});var old=l.map(function(r){return Rec._rows[r.id]});_deep++;try{var n=merge.apply(Rec,arguments)}finally{_deep--}
l.forEach(function(r,i){var now=Rec._rows[r.id];if(now&&now!==old[i]&&!(old[i]&&old[i].updated_at===now.updated_at))_ops.push(JSON.stringify({'do':'merge',type:r.type,date:r.date||null,key:String(r.key),row:now}))});return n};
var on=Rec.on;Rec.on=function(f){return on.call(Rec,function(){if(_feeding!==1)return f.apply(null,arguments)})};
['get','has','row','tombstone','tombstones','all','map','keys','count'].forEach(function(w){var was=Rec[w];if(was)Rec[w]=function(t){_want(t);return was.apply(Rec,arguments)}});var st=Rec.setting;Rec.setting=function(){_want('setting');return st.apply(Rec,arguments)};
['export','newerThan','types','stats','need','whole'].forEach(function(w){var was=Rec[w];if(was)Rec[w]=function(t){if(w!='need'&&w!='whole')(Array.isArray(t)&&t.length?t:_kinds()).forEach(_want);else if(w=='need'&&t)[].concat(t).forEach(_want);else _kinds().forEach(_want);return was.apply(Rec,arguments)}});
})();
function _want(t){if(_had[t]||typeof t!='string')return;_had[t]=1;var s=_rowsOf(t);if(s&&s!='[]'){var was=_feeding;_feeding=1;try{Rec.merge(JSON.parse(s))}finally{_feeding=was}}}
function _fed(s){_feeding=2;try{Rec.merge(JSON.parse(s).filter(function(r){return _had[r.type]}))}finally{_feeding=0}}
function _took(){if(!_ops.length)return '';var o=_ops;_ops=[];return '{""kind"":""motherbase-write"",""by"":'+JSON.stringify(_app)+',""t"":""'+new Date().toISOString()+'"",""ops"":['+o.join(',')+']}'}
";

    public Site(string shared, string app)
    {
        App = app; Folder = app == "" ? Path.GetFullPath(Path.Combine(shared, "..")) : Path.GetFullPath(Path.Combine(shared, "..", app)); E = new Engine(o => o.LocalTimeZone(TimeZoneInfo.Local)); D = new Dom(E) { Settle = Settle, Fault = x => Log("fault: " + Say(x)), Watch = Watch, Moved = n => { n.ScrollV++; D.Drawn = true; if (!rolled.Contains(n)) rolled.Add(n); } }; D.Window = E.Global;
    }
    string Say(Exception x) { var j = x as Jint.Runtime.JavaScriptException; return j != null ? j.Message + " at " + j.JavaScriptStackTrace : x.ToString(); }
    void Give(string n, Delegate f) { E.SetValue(n, f); }
    static JsValue Un { get { return JsValue.Undefined; } }
    void Fn(string n, Func<JsValue[], JsValue> f) { D.Fn(E.Global, n, (t, a) => f(a) ?? JsValue.Undefined); }
    readonly System.Diagnostics.Stopwatch clock = System.Diagnostics.Stopwatch.StartNew(); public Action<string> Copy = s => { }, Go = s => { }; public Func<string> Pasted = () => "";
    public void Start()
    {
        if (KeepFile != null && File.Exists(KeepFile)) try { foreach (string l in File.ReadAllLines(KeepFile, Encoding.UTF8)) { int t = l.IndexOf('\t'); if (t > 0) keep[Uri.UnescapeDataString(l.Substring(0, t))] = Uri.UnescapeDataString(l.Substring(t + 1)); } } catch (IOException) { }
        Fn("_log", a => { Log(Dom.Str(a[0])); return null; }); Fn("_now", a => clock.Elapsed.TotalMilliseconds); Fn("_kget", a => { string v; return keep.TryGetValue(a[0].AsString(), out v) ? v : JsValue.Null; }); Fn("_kset", a => { string k = a[0].AsString(); if (!k.StartsWith("mb.r.")) { keep[k] = a[1].AsString(); kept = true; } return null; }); Fn("_kdel", a => { if (keep.Remove(a[0].AsString())) kept = true; return null; }); Fn("_keys", a => new JsArray(E, keep.Keys.Select(k => (JsValue)k).ToArray()));
        Fn("_wide", a => Css.Wide); Fn("_tall", a => Css.Tall); Fn("_media", a => Css.Media(Dom.Str(a[0]))); Fn("_copy", a => { Copy(a[0].AsString()); return null; }); Fn("_pasted", a => Pasted()); Fn("_go", a => { Go(Dom.Str(a[0])); return null; }); Fn("_look", a => Look(a[0] as Node, a[1].AsString())); Fn("_read", a => { string p = Where(Dom.Str(a[0])); return p != null && File.Exists(p) ? (JsValue)File.ReadAllText(p, Encoding.UTF8) : JsValue.Null; });
        Fn("_rowsOf", a => RowsOf == null ? "[]" : RowsOf(a[0].AsString())); Fn("_kinds", a => new JsArray(E, (Kinds == null ? new List<string>() : Kinds()).Select(k => (JsValue)k).ToArray()));
        Fn("_fire", a => { var e = D.Event(a[1].AsString()); var o = Dom.Arg(a, 2) as ObjectInstance; if (o != null) foreach (var p in o.GetOwnProperties()) e.Set(p.Key, o.Get(p.Key)); return D.Fire(a[0] as Node, e); }); Fn("_event", a => { var e = D.Event(Dom.Str(a[0])); e.Set("bubbles", false); var o = Dom.Arg(a, 1) as ObjectInstance; if (o != null) foreach (var p in o.GetOwnProperties()) e.Set(p.Key, o.Get(p.Key)); return e; });
        Fn("setTimeout", a => { if (!Dom.Arg(a, 0).IsCallable()) return 0; due.Add(new Due { Id = ++ids, F = a[0], At = DateTime.UtcNow.AddMilliseconds(Math.Max(0, Dom.Num(Dom.Arg(a, 1)))), A = a.Skip(2).ToArray() }); return ids; }); Fn("setInterval", a => { double w = Math.Max(4, Dom.Num(Dom.Arg(a, 1))); due.Add(new Due { Id = ++ids, F = a[0], At = DateTime.UtcNow.AddMilliseconds(w), Every = w, A = a.Skip(2).ToArray() }); return ids; }); Func<JsValue[], JsValue> stop = a => { int i = (int)Dom.Num(Dom.Arg(a, 0)); due.RemoveAll(x => x.Id == i); return null; }; Fn("clearTimeout", stop); Fn("clearInterval", stop);
        Fn("requestAnimationFrame", a => { frames.Add(new KeyValuePair<int, JsValue>(++ids, a[0])); return ids; }); Fn("cancelAnimationFrame", a => { int i = (int)Dom.Num(Dom.Arg(a, 0)); frames.RemoveAll(x => x.Key == i); return null; });
        E.SetValue("_here", "app://motherbase/" + (App == "" ? "" : App + "/") + "index.html" + Search); E.SetValue("_search", Search); E.SetValue("_zone", TimeZoneInfo.Local.Id); E.SetValue("_app", App == "" ? "home" : App); Document();
        D.Fn(E.Global, "addEventListener", (t, a) => { D.Hear(D.WinEars, a); return Un; }); D.Fn(E.Global, "removeEventListener", (t, a) => { D.WinEars.RemoveAll(e => e.Name == Dom.Str(a[0]) && e.F == Dom.Arg(a, 1)); return Un; }); D.Fn(E.Global, "dispatchEvent", (t, a) => D.Fire(null, (ObjectInstance)a[0]));
        E.Execute(BOOT); E.Advanced.PromiseRejectionTracker += (o, e) => { if (e.Operation == Jint.Native.Promise.PromiseRejectionOperation.Reject) Log("rejected: " + (e.Value is ObjectInstance ? Dom.Str(((ObjectInstance)e.Value).Get("message")) + " " + Dom.Str(((ObjectInstance)e.Value).Get("stack")) : Dom.Str(e.Value))); };
        Css.Add(Book, Css.BASE, null); Book.Own = Book.All.Count;
        string html = File.ReadAllText(Path.Combine(Folder, "index.html"), Encoding.UTF8); var top = new Node(D, "#", D.Element); Html.Fill(D, top, html, false); D.Root = top.Kids.FirstOrDefault(n => n.Tag == "html"); D.Root.Up = null; D.Doc.Kids.Add(D.Root); D.Root.Up = D.Doc; Parts();
        var scripts = D.Root.All().Where(n => n.Tag == "script").ToList(); D.Placed = n => { foreach (Node s in new[] { n }.Concat(n.Tag == null ? new Node[0] : n.All())) if (s.Tag == "script" && s.On) Late(s); };
        foreach (Node s in scripts) Script(s); state = "interactive"; D.Fire(D.Doc, D.Event("DOMContentLoaded")); Turn(null); state = "complete"; D.Fire(null, D.Event("load")); Turn(null);
    }
    string state = "loading"; Node now;
    /* head and body, made when the file leaves them out */
    void Parts() { D.Head = D.Root.Kids.FirstOrDefault(n => n.Tag == "head"); D.Body = D.Root.Kids.FirstOrDefault(n => n.Tag == "body"); if (D.Body == null) { D.Body = D.Make("body"); foreach (Node n in D.Root.Kids.Where(k => k != D.Head).ToList()) D.Body.Give(n, D.Body.Kids.Count); D.Root.Give(D.Body, D.Root.Kids.Count); } }
    string Where(string u) { u = u.Split('?', '#')[0]; if (u.StartsWith("app://motherbase/")) return Path.GetFullPath(Path.Combine(Folder, App == "" ? "." : "..", u.Substring(17))); if (u.IndexOf(':') >= 0 || u.StartsWith("//")) return null; string p = Path.GetFullPath(Path.Combine(Folder, u)), root = Path.GetFullPath(Path.Combine(Folder, App == "" ? "." : "..")); return p.StartsWith(root, StringComparison.OrdinalIgnoreCase) ? p : null; }
    static readonly HashSet<string> skip = new HashSet<string> { "cloud.js", "report.js", "phone.js", "sw.js", "demo.js", "boot.js", "claude.js" };
    static readonly Dictionary<string, Prepared<Acornima.Ast.Script>> read = new Dictionary<string, Prepared<Acornima.Ast.Script>>();
    void Script(Node s)
    {
        string type = s.Get("type") ?? ""; if (type != "" && type != "text/javascript") return; now = s; string src = s.Get("src"), text, name = App + "/index.html", key = null; if (src != null) { string p = Where(src); name = Path.GetFileName(src.Split('?')[0]); if (p == null || skip.Contains(name) || !File.Exists(p)) { now = null; D.Fire(s, D.Event("error")); return; } key = p + File.GetLastWriteTimeUtc(p).Ticks; text = null; if (!read.ContainsKey(key)) text = File.ReadAllText(p, Encoding.UTF8); } else text = s.Words;
        try { if (key != null) { Prepared<Acornima.Ast.Script> q; if (!read.TryGetValue(key, out q)) read[key] = q = Engine.PrepareScript(text, name); E.Execute(ref q); } else E.Execute(text, name); } catch (Exception x) { Log("script " + name + ": " + Say(x)); } now = null; if (name == "records.js") E.Execute(STORE); if (src != null) D.Fire(s, D.Event("load"));
    }
    readonly HashSet<Node> ran = new HashSet<Node>(); void Late(Node s) { if (!ran.Add(s)) return; due.Add(new Due { Id = ++ids, At = DateTime.UtcNow, F = null, A = new JsValue[] { s } }); }
    void Document()
    {
        var o = D.Doc; Action<string, Func<JsValue>, Action<JsValue>> p = (n, g, s) => D.Prop(o, n, t => g() ?? JsValue.Null, s == null ? (Action<JsValue, JsValue>)null : (t, v) => s(v)); E.SetValue("document", (JsValue)o);
        p("body", () => D.Body, null); p("head", () => D.Head, null); p("documentElement", () => D.Root, null); p("scrollingElement", () => D.Root, null); p("defaultView", () => E.Global, null); p("title", () => Title != "" ? Title : (D.Root == null ? "" : (D.Root.All().FirstOrDefault(n => n.Tag == "title") ?? D.Root).Words), v => { Title = Dom.Str(v); }); p("activeElement", () => D.Focus ?? D.Body, null); p("hidden", () => Hidden, null); p("visibilityState", () => Hidden ? "hidden" : "visible", null); p("readyState", () => state, null); p("cookie", () => "", v => { }); p("currentScript", () => now, null); p("referrer", () => "", null); p("designMode", () => "off", v => { }); p("fullscreenElement", () => JsValue.Null, null); p("styleSheets", () => new JsArray(E, 0, 0), null); p("baseURI", () => E.GetValue("_here"), null); p("URL", () => E.GetValue("_here"), null); p("location", () => E.GetValue("location"), null); p("compatMode", () => "CSS1Compat", null);
        D.Fn(o, "getElementById", (t, a) => D.Id(Dom.Str(a[0])) ?? (JsValue)JsValue.Null); D.Fn(o, "createElement", (t, a) => D.Make(Dom.Str(a[0]))); D.Fn(o, "createElementNS", (t, a) => D.Make(Dom.Str(a[1]), Dom.Str(a[0]).EndsWith("svg"))); D.Fn(o, "createTextNode", (t, a) => D.Say(Dom.Str(a[0]))); D.Fn(o, "createComment", (t, a) => { var n = D.Say(""); n.Kind = 8; return n; }); D.Fn(o, "createDocumentFragment", (t, a) => new Node(D, "#fragment", D.Element) { Kind = 11 }); D.Fn(o, "hasFocus", (t, a) => true); D.Fn(o, "execCommand", (t, a) => false); D.Fn(o, "getSelection", (t, a) => JsValue.Null); D.Fn(o, "createEvent", (t, a) => D.Event("")); D.Fn(o, "createRange", (t, a) => JsValue.Null);
        D.Fn(o, "elementFromPoint", (t, a) => { Settle(); return Hit(Dom.Num(a[0]), Dom.Num(a[1])) ?? (JsValue)JsValue.Null; }); D.Fn(o, "elementsFromPoint", (t, a) => { Settle(); var l = new List<Node>(); for (Node n = Hit(Dom.Num(a[0]), Dom.Num(a[1])); n != null && n != D.Doc; n = n.Up) l.Add(n); return D.List(l); }); var f = D.Plain(); E.SetValue("_fonts", f); o.Set("fonts", E.Evaluate("({ready:Promise.resolve(),load:function(){return Promise.resolve([])},check:function(){return true},addEventListener:function(){},status:'loaded',forEach:function(){}})")); D.Fn(o, "importNode", (t, a) => a[0]);
    }
    public bool Hidden;

    /* ── a turn: something happened, and what it set off ── */
    readonly List<object[]> moved = new List<object[]>(); bool telling;
    void Watch(Node n, string k) { if (n.Tag == "style" || k == null && n.Up != null && n.Up.Tag == "style" || n == D.Head || k == null && n.Tag == "head") sheets = null; if (telling || moved.Count > 400) return; moved.Add(new object[] { n, k }); }
    void Tell()
    {
        if (moved.Count == 0) return; if (Dom.Num(((ObjectInstance)E.GetValue("_mo")).Get("length")) == 0) { moved.Clear(); return; } var l = new JsArray(E, 0, 0); int i = 0; var seen = new HashSet<string>(); foreach (var m in moved.ToArray()) { var n = (Node)m[0]; if (!n.On) continue; string id = System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(n) + "|" + m[1]; if (!seen.Add(id)) continue; var o = D.Plain(); o.Set("target", n); o.Set("kids", m[1] == null); if (m[1] == null) o.Set("added", D.List(n.Kids)); else o.Set("attributeName", (string)m[1]); l.Set(i++, o); } moved.Clear(); if (i > 0) E.Invoke("_moved", l);
    }
    /* runs `f`, then all that follows from it. The page is settled after. */
    public void Turn(Action f)
    {
        try { if (f != null) f(); E.Advanced.ProcessTasks(); for (int i = 0; i < 8 && moved.Count > 0; i++) { Tell(); E.Advanced.ProcessTasks(); } } catch (Exception x) { Log("turn: " + Say(x)); }
        if (E.Global.HasProperty("_took")) { string w = Dom.Str(E.Invoke("_took")); if (w != "" && Write != null) Write(w); } if (kept && KeepFile != null) { kept = false; try { File.WriteAllLines(KeepFile, keep.Select(k => Uri.EscapeDataString(k.Key) + "\t" + Big(k.Value)), new UTF8Encoding(false)); } catch (IOException) { } }
    }
    static string Big(string s) { if (s.Length < 30000) return Uri.EscapeDataString(s); var b = new StringBuilder(); for (int i = 0; i < s.Length;) { int n = Math.Min(20000, s.Length - i); if (char.IsHighSurrogate(s[i + n - 1])) n--; b.Append(Uri.EscapeDataString(s.Substring(i, n))); i += n; } return b.ToString(); }
    /* what is due now. Says when the next is, in ms; -1 for never. */
    public double Tick()
    {
        for (int guard = 0; guard < 50; guard++) { var now = DateTime.UtcNow; var d = due.Where(x => x.At <= now).OrderBy(x => x.At).ThenBy(x => x.Id).FirstOrDefault(); if (d == null) break; if (d.Every > 0) d.At = now.AddMilliseconds(d.Every); else due.Remove(d); Turn(() => { if (d.F == null) Script((Node)d.A[0]); else E.Invoke(d.F, E.Global, d.A); }); }
        if (due.Count == 0) return frames.Count > 0 ? 0 : -1; return Math.Max(0, (due.Min(x => x.At) - DateTime.UtcNow).TotalMilliseconds);
    }
    readonly List<Node> rolled = new List<Node>();
    public bool Moving { get { return frames.Count > 0; } }
    /* once a picture: what asked to run before it, the sizes, and the page settled */
    public void Frame()
    {
        if (rolled.Count > 0) { var r = rolled.ToArray(); rolled.Clear(); Turn(() => { foreach (Node n in r) if (n.On) D.Fire(n == D.Root ? D.Doc : n, D.Event("scroll")); }); }
        if (frames.Count > 0) { var l = frames.ToArray(); frames.Clear(); double t = clock.Elapsed.TotalMilliseconds; Turn(() => { foreach (var f in l) try { E.Invoke(f.Value, t); } catch (Exception x) { Log("frame: " + Say(x)); } }); } Settle();
        for (int i = 0; i < 4; i++) { bool any = false; Turn(() => { any = Dom.Yes(E.Invoke("_sizes")); }); Settle(); if (!any) break; }
    }
    public int Settled; public double DressMs, LayMs;
    public void Settle()
    {
        if (!D.Dirty || D.Root == null || settling) return; settling = true; try
        {
            if (sheets == null || sheets == "") { sheets = "."; Book.All.RemoveRange(Book.Own, Book.All.Count - Book.Own); foreach (var l in Book.By.Values) l.RemoveAll(r => r.N >= Book.Own); foreach (Node n in D.Root.All()) if (n.Tag == "style") Css.Add(Book, n.Words, n.Get("media")); D.Top = null; }
            D.Dirty = false; double a = clock.Elapsed.TotalMilliseconds; Css.Dress(D, Book); double b = clock.Elapsed.TotalMilliseconds; Paper.Lay.Page(D); double c = clock.Elapsed.TotalMilliseconds; DressMs = b - a; LayMs = c - b; Settled++;
        } finally { settling = false; }
    }
    bool settling;
    public void Resize(double w, double h) { if (w == Css.Wide && h == Css.Tall) return; Css.Wide = w; Css.Tall = h; D.Dirty = true; Turn(() => E.Invoke("_resized")); }

    /* ── what is under a point ── the topmost thing there that can be pressed */
    public Node Hit(double x, double y) { return D.Root == null || D.Root.B == null ? null : Hit(D.Root.B, x + D.Root.ScrollX, y + D.Root.ScrollY, true, x, y) ?? D.Root; }
    static Node Owner(Box b) { for (; b != null; b = b.Up) if (b.N != null) return b.N; return null; }
    static Node Hit(Box b, double x, double y, bool top, double vx, double vy)
    {
        /* x and y are measured from the corner of the box `b` stands in */
        Style s = b.S; if (s.Position == "fixed") { x = vx; y = vy; } if (s.Position == "sticky" && b.N != null) { var o = Lay.Stick(b); x -= o[0]; y -= o[1]; } if (s.MoveX != null) x -= s.MoveX.Px(b.W); if (s.MoveY != null) y -= s.MoveY.Px(b.H); double ix = x - b.X, iy = y - b.Y; bool me = ix >= 0 && iy >= 0 && ix < b.W && iy < b.H; if (!top && s.Clips && !me && b.Mode != 'i') return null; if (b.N != null && b.N.Scrolls && !top) { ix += b.N.ScrollX; iy += b.N.ScrollY; }
        var kids = Ordered(b); for (int i = kids.Count - 1; i >= 0; i--) { Node n = Hit(kids[i], ix, iy, false, vx, vy); if (n != null) return n; }
        if (b.Lines != null) foreach (Line l in b.Lines) if (iy >= l.Y && iy < l.Y + l.H) { foreach (Bit t in b.Bits) if (t.K == '(' && t.B.Parts != null) { } Node best = null; foreach (Frag f in l.F) if (f.Of.K == 't' && ix >= f.X && ix < f.X + f.W && !f.Of.S.Hidden) best = f.Of.N.Tag == null ? f.Of.N.Up : f.Of.N; if (best == null) foreach (Bit t in b.Bits) if (t.K == '(' && t.B.Parts != null) foreach (var q in t.B.Parts) if (ix >= q[0] && ix < q[2] && iy >= q[1] && iy < q[3]) best = t.N; if (best != null && best.S.Pointer != "none") return best; }
        if (!me || s.Hidden || s.Pointer == "none" || b.Mode == 'i') return null; return b.N ?? null;
    }
    /* what a box holds, in the order it is drawn: first drawn, first here */
    public static List<Box> Ordered(Box b)
    {
        var l = new List<Box>(b.Kids); if (b.Bits != null) foreach (Bit t in b.Bits) if (t.K == 'a') l.Add(t.B); if (b.Abs != null) l.AddRange(b.Abs); bool any = false; foreach (Box k in l) if (k.S.Position != "static" || k.S.Z != null || k.S.Opacity < 1) { any = true; break; } if (!any) return l; return l.Select((k, i) => new { k, i, z = Rank(k) }).OrderBy(q => q.z).ThenBy(q => q.i).Select(q => q.k).ToList();
    }
    static double Rank(Box k) { bool pos = k.S.Position != "static" || k.Up != null && (k.Up.Mode == 'f' || k.Up.Mode == 'g') && k.S.Z != null; if (pos && k.S.Z != null && k.S.Z != 0) return k.S.Z.Value > 0 ? k.S.Z.Value + .5 : k.S.Z.Value - .5; return k.S.Position != "static" || k.S.Opacity < 1 || k.S.MoveX != null ? .25 : 0; }
    string Look(Node n, string k)
    {
        Settle(); if (n == null || n.S == null) return ""; Style s = n.S; Func<double, string> px = v => Math.Round(v, 3).ToString(CultureInfo.InvariantCulture) + "px"; Func<uint, string> ink = c => { uint a = c >> 24; return a == 255 ? "rgb(" + (c >> 16 & 255) + ", " + (c >> 8 & 255) + ", " + (c & 255) + ")" : "rgba(" + (c >> 16 & 255) + ", " + (c >> 8 & 255) + ", " + (c & 255) + ", " + Math.Round(a / 255.0, 3).ToString(CultureInfo.InvariantCulture) + ")"; }; string v0; if (k.StartsWith("--")) return s.Vars.TryGetValue(k, out v0) ? v0.Trim() : ""; Box b = n.B;
        switch (k) { case "display": return s.Display; case "color": return ink(s.Color); case "background-color": return ink(s.Back); case "position": return s.Position; case "visibility": return s.Hidden ? "hidden" : "visible"; case "overflow-y": return s.OverY; case "overflow-x": return s.OverX; case "font-size": return px(s.Size); case "font-family": return s.Family; case "font-weight": return s.Weight.ToString(); case "line-height": return double.IsNaN(s.LineK) && double.IsNaN(s.LinePx) ? "normal" : px(s.LineH(0)); case "opacity": return s.Opacity.ToString(CultureInfo.InvariantCulture); case "padding-left": return px(b == null ? s.Pad[3].A : b.PL); case "padding-right": return px(b == null ? s.Pad[1].A : b.PR); case "padding-top": return px(b == null ? s.Pad[0].A : b.PT); case "padding-bottom": return px(b == null ? s.Pad[2].A : b.PB); case "row-gap": return px(s.RowGap.A); case "column-gap": return px(s.ColGap.A); case "cursor": return s.Cursor; case "border-radius": return px(s.Radius[0].A); case "z-index": return s.Z == null ? "auto" : s.Z.ToString(); case "letter-spacing": return px(s.Spacing); case "width": return px(b == null ? 0 : s.Sizing == "border-box" ? b.W : b.W - b.SideW); case "height": return px(b == null ? 0 : s.Sizing == "border-box" ? b.H : b.H - b.SideH); case "grid-template-columns": return s.Cols; case "margin-top": return px(b == null ? 0 : b.MT); case "margin-bottom": return px(b == null ? 0 : b.MB); default: return ""; }
    }
}
}
