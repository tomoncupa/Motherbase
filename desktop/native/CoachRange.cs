/* ══════════════ COACH's Range, painted natively ══════════════
   A client's training as a woodblock print: every block a mountain, every
   session a tree. What is drawn, stroke by stroke, is shared/range.js, which
   COACH's page and TRAIN ask too. It paints on a canvas, and there is none
   here, so it is handed a sheet that only writes down each stroke (PAPER).
   This file reads them back and paints them with Windows, once per picture,
   on the rules' own thread, so the window never waits for it.

   One stroke is one line of text, its parts split by a tab. A paint is a
   colour as Windows writes one, or a gradient: "g x0 y0 x1 y1 at #colour ...". */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

static class Print
{
    public const string PAPER = @"
var _pcol={};
function _phex(s,al){
  var k=s+'|'+al;if(_pcol[k])return _pcol[k];var m=/^hsl\(([-\d.]+) ([\d.]+)% ([\d.]+)%(?: \/ ([\d.]+))?\)$/.exec(s);if(!m)return _pcol[k]='#FF000000';
  var h=((+m[1]%360)+360)%360,S=m[2]/100,l=m[3]/100,a=(m[4]==null?1:+m[4])*al,f=function(n){var q=(n+h/30)%12,c=l-S*Math.min(l,1-l)*Math.max(-1,Math.min(q-3,9-q,1));return Math.round(c*255)},x=function(n){n=Math.max(0,Math.min(255,Math.round(n)));return (n<16?'0':'')+n.toString(16)};
  return _pcol[k]='#'+x(a*255)+x(f(0))+x(f(8))+x(f(4))}
function _pnum(n){return Math.round(n*100)/100}
function _psheet(){
  var out=[],p=[],keep=[],at=[0,0];
  var c={fillStyle:'',strokeStyle:'',lineWidth:1,lineCap:'butt',lineJoin:'miter',globalAlpha:1,font:'',textAlign:'left',textBaseline:'alphabetic',globalCompositeOperation:'source-over',out:out};
  var ink=function(s){if(typeof s=='string')return _phex(s,c.globalAlpha);return 'g '+s.p.map(_pnum).join(' ')+s.k.map(function(x){return ' '+x[0]+' '+_phex(x[1],c.globalAlpha)}).join('')};
  var to=function(x,y){at=[x,y];return _pnum(x)+','+_pnum(y)};
  c.beginPath=function(){p=[]};c.closePath=function(){p.push('Z')};
  c.moveTo=function(x,y){p.push('M'+to(x,y))};c.lineTo=function(x,y){p.push((p.length?'L':'M')+to(x,y))};
  c.quadraticCurveTo=function(a,b,x,y){p.push('Q'+to(a,b)+' '+to(x,y))};
  c.rect=function(x,y,w,h){p.push('M'+to(x,y)+'L'+to(x+w,y)+'L'+to(x+w,y+h)+'L'+to(x,y+h)+'Z')};
  c.ellipse=function(x,y,rx,ry,turn,a,z,back){
    var d=z-a,T=Math.PI*2;if(!back&&d>=T||back&&d<=-T)d=back?-T:T;else{d=d%T;if(!back&&d<0)d+=T;if(back&&d>0)d-=T}
    var P=function(q){var u=Math.cos(q)*rx,v=Math.sin(q)*ry;return to(x+u*Math.cos(turn)-v*Math.sin(turn),y+u*Math.sin(turn)+v*Math.cos(turn))};
    p.push((p.length?'L':'M')+P(a));var n=Math.max(1,Math.ceil(Math.abs(d)/2.2));for(var i=1;i<=n;i++)p.push('A'+_pnum(rx)+','+_pnum(ry)+' '+_pnum(turn*180/Math.PI)+' 0 '+(back?0:1)+' '+P(a+d*i/n))};
  c.arc=function(x,y,r,a,z,back){c.ellipse(x,y,r,r,0,a,z,back)};
  var d=function(){return p.join('')};
  c.fill=function(){if(p.length)out.push('f\t'+ink(c.fillStyle)+'\t'+d()+(c.globalCompositeOperation=='destination-out'?'\tcut':''))};
  c.stroke=function(){if(p.length)out.push('l\t'+ink(c.strokeStyle)+'\t'+_pnum(c.lineWidth)+'\t'+(c.lineCap=='round'?1:0)+'\t'+(c.lineJoin=='round'?1:0)+'\t'+d())};
  c.fillRect=function(x,y,w,h){out.push('r\t'+ink(c.fillStyle)+'\t'+[x,y,w,h].map(_pnum).join('\t'))};
  c.strokeRect=function(x,y,w,h){var was=p;p=[];c.rect(x,y,w,h);c.stroke();p=was};
  c.clip=function(){out.push('c\t'+d())};c.save=function(){keep.push([c.fillStyle,c.strokeStyle,c.lineWidth,c.lineCap,c.lineJoin,c.globalAlpha,c.globalCompositeOperation]);out.push('(')};
  c.restore=function(){var k=keep.pop();out.push(')');if(k){c.fillStyle=k[0];c.strokeStyle=k[1];c.lineWidth=k[2];c.lineCap=k[3];c.lineJoin=k[4];c.globalAlpha=k[5];c.globalCompositeOperation=k[6]}};
  c.createLinearGradient=function(a,b,x,y){var o={p:[a,b,x,y],k:[]};o.addColorStop=function(t,s){o.k.push([t,s])};return o};
  c.measureText=function(s){return {width:s.length*(/ 10px /.test(c.font)?6.5:7)}};
  c.fillText=function(s,x,y){var m=/^(\d+) (\d+)px (\S*)/.exec(c.font)||[0,400,10,''];out.push('t\t'+ink(c.fillStyle)+'\t'+[_pnum(x),_pnum(y),m[2],m[1],/serif$/.test(c.font)&&!/sans/.test(c.font)?1:0,c.textAlign,c.textBaseline,s].join('\t'))};
  c.createImageData=function(w,h){var a=[];a.length=w*h*4;return {data:a,width:w,height:h}};
  c.setTransform=c.scale=c.translate=c.rotate=function(){};
  /* the paper's mottling: one tone, a different strength in every speck */
  c.putImageData=function(i){c.specks=i};
  c.drawImage=function(m,x,y,w,h){var s=m._c;if(s&&s.specks){var i=s.specks,b=i.data,a='';for(var n=3;n<b.length;n+=4)a+=String.fromCharCode(48+(b[n]|0));out.push('m\t'+[x,y,w,h].map(_pnum).join('\t')+'\t'+[i.width,i.height,b[0],b[1],b[2]].join('\t')+'\t'+a)}else if(s)out.push('(','o\t'+_pnum(x)+'\t'+_pnum(y),'n\t'+s.out.join('\n').replace(/\n/g,'\r').replace(/\t/g,'\v'),')')};
  return c}
function _pdesk(f){var was=typeof document=='undefined'?undefined:document;document={createElement:function(){var o={width:0,height:0,style:{},getContext:function(){return o._c||(o._c=_psheet())}};return o}};try{return f(document.createElement('canvas'))}finally{document=was}}
";

    static double Num(string s) { return double.Parse(s, NumberStyles.Float, CultureInfo.InvariantCulture); }
    static readonly Dictionary<string, Brush> kept = new Dictionary<string, Brush>();
    static Brush Ink(string s)
    {
        Brush b; if (kept.TryGetValue(s, out b)) return b;
        if (s[0] != 'g') b = new SolidColorBrush((Color)ColorConverter.ConvertFromString(s));
        else
        {
            string[] p = s.Split(' '); var g = new LinearGradientBrush { MappingMode = BrushMappingMode.Absolute, StartPoint = new Point(Num(p[1]), Num(p[2])), EndPoint = new Point(Num(p[3]), Num(p[4])) };
            for (int i = 5; i + 1 < p.Length; i += 2) g.GradientStops.Add(new GradientStop((Color)ColorConverter.ConvertFromString(p[i + 1]), Num(p[i]))); b = g;
        }
        b.Freeze(); if (kept.Count > 4000) kept.Clear(); kept[s] = b; return b;
    }
    /** the strokes as a picture w by h, at the screen's own sharpness. Any thread that can draw. */
    public static BitmapSource Paint(string strokes, double x0, double w, double h, double dpr)
    {
        int W = Math.Max(1, (int)Math.Round(w * dpr)), H = Math.Max(1, (int)Math.Round(h * dpr)); BitmapSource under = null; var lines = strokes.Split('\n'); int i = 0;
        while (true)
        {
            var v = new DrawingVisual(); string[] m = null;
            using (DrawingContext c = v.RenderOpen())
            {
                if (under != null) c.DrawImage(under, new Rect(0, 0, w, h)); c.PushTransform(new TranslateTransform(-x0, 0));
                i = Strokes(c, lines, i, out m); c.Pop();
            }
            var b = new RenderTargetBitmap(W, H, 96 * dpr, 96 * dpr, PixelFormats.Pbgra32); b.Render(v); if (m == null) { b.Freeze(); return b; }
            under = Speckle(b, W, H, m);
        }
    }
    /* reads on until the paper's mottling, which needs every pixel under it, or the end */
    static int Strokes(DrawingContext c, string[] lines, int from, out string[] speck)
    {
        var open = new List<int>(); Func<int> pop = () => { int z = open[open.Count - 1]; open.RemoveAt(open.Count - 1); return z; }; int n = 0; speck = null;
        for (int i = from; i < lines.Length; i++)
        {
            string[] a = lines[i].Split('\t');
            switch (a[0])
            {
                case "(": open.Add(n); n = 0; break;
                case ")": while (n-- > 0) c.Pop(); n = open.Count > 0 ? pop() : 0; break;
                case "c": c.PushClip(Shape(a[1])); n++; break;
                case "o": c.PushTransform(new TranslateTransform(Num(a[1]), Num(a[2]))); n++; break;
                case "f": c.DrawGeometry(Ink(a[1]), null, Shape(a[2])); break;
                case "r": c.DrawRectangle(Ink(a[1]), null, new Rect(Num(a[2]), Num(a[3]), Math.Max(0, Num(a[4])), Math.Max(0, Num(a[5])))); break;
                case "l":
                    var cap = a[3] == "1" ? PenLineCap.Round : PenLineCap.Flat; var pen = new Pen(Ink(a[1]), Num(a[2])) { StartLineCap = cap, EndLineCap = cap, LineJoin = a[4] == "1" ? PenLineJoin.Round : PenLineJoin.Miter }; pen.Freeze();
                    c.DrawGeometry(null, pen, Shape(a[5])); break;
                case "t":
                    var t = new FormattedText(a[9], CultureInfo.InvariantCulture, FlowDirection.LeftToRight, new Typeface(a[6] == "1" ? new FontFamily("Yu Mincho, MS Mincho, Georgia") : Look.Display, FontStyles.Normal, FontWeight.FromOpenTypeWeight((int)Num(a[5])), FontStretches.Normal), Num(a[4]), Ink(a[1]));
                    c.DrawText(t, new Point(Num(a[2]) - (a[7] == "center" ? t.Width / 2 : a[7] == "right" ? t.Width : 0), Num(a[3]) - (a[8] == "middle" ? t.Height / 2 : t.Baseline))); break;
                case "n":
                    /* a shape with another cut out of it: the moon */
                    Geometry g = null; string ink = ""; foreach (string l in a[1].Split('\r')) { var q = l.Split('\v'); if (q[0] != "f") continue; if (q.Length > 3 && g != null) g = new CombinedGeometry(GeometryCombineMode.Exclude, g, Shape(q[2])); else { g = Shape(q[2]); ink = q[1]; } }
                    if (g != null) c.DrawGeometry(Ink(ink), null, g); break;
                case "m": while (n-- > 0) c.Pop(); while (open.Count > 0) for (n = pop(); n > 0; n--) c.Pop(); speck = a; return i + 1;
            }
        }
        while (n-- > 0) c.Pop(); while (open.Count > 0) for (n = pop(); n > 0; n--) c.Pop(); return lines.Length;
    }
    static Geometry Shape(string d) { var g = Geometry.Parse("F1" + d); g.Freeze(); return g; }
    /* one tone multiplied into the picture, each speck as strong as it was dealt, blended into the next */
    static BitmapSource Speckle(BitmapSource b, int W, int H, string[] m)
    {
        var px = new byte[W * H * 4]; b.CopyPixels(px, W * 4, 0); int w = (int)Num(m[5]), h = (int)Num(m[6]); double[] tone = { Num(m[9]) / 255, Num(m[8]) / 255, Num(m[7]) / 255 }; string s = m[10];
        Func<int, int, double> at = (x, y) => (s[Math.Max(0, Math.Min(h - 1, y)) * w + Math.Max(0, Math.Min(w - 1, x))] - 48) / 255.0;
        for (int y = 0; y < H; y++)
        {
            double v = (y + .5) * h / H - .5; int v0 = (int)Math.Floor(v); double fv = v - v0;
            for (int x = 0; x < W; x++)
            {
                double u = (x + .5) * w / W - .5; int u0 = (int)Math.Floor(u); double fu = u - u0;
                double a = (at(u0, v0) * (1 - fu) + at(u0 + 1, v0) * fu) * (1 - fv) + (at(u0, v0 + 1) * (1 - fu) + at(u0 + 1, v0 + 1) * fu) * fv; int k = (y * W + x) * 4;
                for (int q = 0; q < 3; q++) px[k + q] = (byte)Math.Round(px[k + q] * (1 - a + a * tone[q]));
            }
        }
        var o = BitmapSource.Create(W, H, b.DpiX, b.DpiY, PixelFormats.Pbgra32, null, px, W * 4); o.Freeze(); return o;
    }
}
