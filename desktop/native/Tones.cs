/* ══════════════ the suite's sounds, with no browser ══════════════
   shared/sound.js decides every sound, as it does on the web: which notes, how
   loud, which pack. It asks for a Web Audio graph, and JS here stands in for
   that, writing the graph down; Play works it out as plain samples and hands
   them to Windows. Nothing is open or running between sounds. */

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;

static class Tones
{
    /* sampleRate is small on purpose: sound.js fills its echo a sample at a time by it, and the echo is made here instead */
    public const string JS = @"var AudioContext=(function(){
function P(v){this.v=v;this.e=[]}P.prototype={get value(){return this.v},set value(x){this.v=+x},setValueAtTime:function(v,t){this.e.push([0,v,t]);return this},linearRampToValueAtTime:function(v,t){this.e.push([1,v,t]);return this},exponentialRampToValueAtTime:function(v,t){this.e.push([2,v,t]);return this},setTargetAtTime:function(v,t){this.e.push([0,v,t]);return this},cancelScheduledValues:function(){this.e=[];return this}};
function N(k){this.k=k;this.to=[]}N.prototype={connect:function(n){this.to.push(n);return n},disconnect:function(){this.to=[]}};
var q=[];function out(){var l=q;q=[];var r=[];l.forEach(function(s){var ps=[];(function go(n,g,wet,f){n.to.forEach(function(m){if(m.k=='d')ps.push({g:g,w:wet?1:0,f:f});else if(m.k=='g')go(m,g.concat([[m.gain.v,m.gain.e]]),wet,f);else if(m.k=='c')go(m,g,true,f);else if(m.k=='b')go(m,g,wet,[m.frequency.v,m.Q.v]);else go(m,g,wet,f)})})(s,[],false,null);r.push({k:s.k,t:s.type||'',a:s.a,z:s.z==null?s.a+.005:s.z,f:s.frequency?[s.frequency.v,s.frequency.e]:0,p:ps})});if(r.length)_tone(JSON.stringify(r))}
function src(n){n.start=function(t){this.a=t||0;if(q.push(this)==1)Promise.resolve().then(out)};n.stop=function(t){this.z=t};n.addEventListener=function(){};return n}
function AC(){this.sampleRate=800;this.state='running';this.destination=new N('d')}
AC.prototype={get currentTime(){return Date.now()/1000%100000},resume:function(){return Promise.resolve()},suspend:function(){return Promise.resolve()},close:function(){return Promise.resolve()},createGain:function(){var n=new N('g');n.gain=new P(1);return n},createOscillator:function(){var n=src(new N('o'));n.type='sine';n.frequency=new P(440);n.detune=new P(0);return n},createBufferSource:function(){return src(new N('n'))},createBuffer:function(c,l,r){return{length:l,sampleRate:r,numberOfChannels:c,getChannelData:function(){return new Float32Array(l)}}},createBiquadFilter:function(){var n=new N('b');n.frequency=new P(350);n.Q=new P(1);n.gain=new P(0);return n},createConvolver:function(){return new N('c')},createDynamicsCompressor:function(){return new N('x')},createStereoPanner:function(){var n=new N('x');n.pan=new P(0);return n}};
return AC})();";

    const int RATE = 44100; const double TAIL = .7;

    /* a value that moves, as Web Audio moves it */
    class Moving
    {
        readonly double v; readonly double[][] e; int i; public Moving(object[] a, double t0) { v = D(a[0]); e = L(a[1]).Select(x => { var q = L(x); return new[] { D(q[0]), D(q[1]), D(q[2]) - t0 }; }).ToArray(); }
        public double At(double t) { while (i < e.Length && e[i][2] <= t) i++; double was = i == 0 ? v : e[i - 1][1]; if (i == e.Length || e[i][0] == 0) return was; double from = i == 0 ? 0 : e[i - 1][2], k = e[i][2] <= from ? 1 : (t - from) / (e[i][2] - from); return e[i][0] == 1 ? was + (e[i][1] - was) * k : was <= 0 ? was : was * Math.Pow(e[i][1] / was, k); }
    }
    static double D(object o) { return Convert.ToDouble(o, CultureInfo.InvariantCulture); }
    static object[] L(object o) { var l = o as System.Collections.IEnumerable; return l == null ? new object[0] : l.Cast<object>().ToArray(); }

    public static float[] Render(string json)
    {
        var all = L(new System.Web.Script.Serialization.JavaScriptSerializer { MaxJsonLength = int.MaxValue }.DeserializeObject(json)).Cast<Dictionary<string, object>>().ToList(); double t0 = all.Min(s => D(s["a"])), end = all.Max(s => D(s["z"])) - t0; bool echo = all.Any(s => L(s["p"]).Any(p => D(((Dictionary<string, object>)p)["w"]) > 0)); int dry = (int)(Math.Min(4, end) * RATE) + 1, n = dry + (echo ? (int)(TAIL * RATE) : 0); var o = new double[n]; var wet = new double[dry]; var dice = new Random(7);
        foreach (var s in all)
        {
            double a = D(s["a"]) - t0, z = D(s["z"]) - t0; string k = (string)s["k"], shape = (string)s["t"]; int from = (int)(a * RATE), to = Math.Min(dry, (int)(z * RATE)); if (to <= from) continue; var x = new double[to - from]; if (k == "o") { var f = new Moving(L(s["f"]), t0); double ph = 0; for (int i = 0; i < x.Length; i++) { x[i] = shape == "square" ? (ph < .5 ? 1 : -1) : shape == "triangle" ? (ph < .25 ? 4 * ph : ph < .75 ? 2 - 4 * ph : 4 * ph - 4) : shape == "sawtooth" ? 2 * ph - 1 : Math.Sin(2 * Math.PI * ph); ph += f.At((from + i) / (double)RATE) / RATE; ph -= Math.Floor(ph); } } else for (int i = 0; i < x.Length; i++) x[i] = (dice.NextDouble() * 2 - 1) * Math.Pow(1 - i / (double)x.Length, 6);
            foreach (Dictionary<string, object> p in L(s["p"]))
            {
                var y = x; var bf = L(p["f"]); if (bf.Length == 2) { double w = 2 * Math.PI * Math.Min(D(bf[0]), RATE * .45) / RATE, al = Math.Sin(w) / (2 * Math.Max(.01, D(bf[1]))), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.Cos(w) / a0, a2 = (1 - al) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; y = new double[x.Length]; for (int i = 0; i < x.Length; i++) { double v = b0 * x[i] - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } }
                var g = L(p["g"]).Select(q => new Moving(L(q), t0)).ToArray(); var into = D(p["w"]) > 0 ? wet : o; for (int i = 0; i < y.Length; i++) { double v = y[i], t = (from + i) / (double)RATE; for (int j = 0; j < g.Length; j++) v *= g[j].At(t); into[from + i] += v; }
            }
        }
        /* the echo: a noise that dies away, here as a scatter of single taps, as loud as the browser's */
        if (echo) { int m = 420; var at = new int[m]; var by = new double[m]; double sum = 0; for (int i = 0; i < m; i++) { double u = (i + dice.NextDouble()) / m; at[i] = (int)(u * TAIL * RATE); by[i] = Math.Pow(1 - u, 3.2) * (dice.Next(2) == 0 ? -1 : 1); sum += by[i] * by[i]; } double k = Math.Sqrt(TAIL * RATE) * .00125 / Math.Sqrt(sum); for (int i = 0; i < m; i++) { double v = by[i] * k; int d = at[i], top = Math.Min(dry, n - d); for (int j = 0; j < top; j++) o[d + j] += wet[j] * v; } }
        return o.Select(v => (float)Math.Max(-1, Math.Min(1, v))).ToArray();
    }

    /* ── out loud ── each on a line of its own, so a tick never cuts a chord short */
    [StructLayout(LayoutKind.Sequential, Pack = 1)] struct Shape { public ushort Tag, Channels; public uint Rate, Bytes; public ushort Align, Bits, Extra; }
    [StructLayout(LayoutKind.Sequential)] struct Head { public IntPtr Data; public uint Length, Done; public IntPtr User; public uint Flags, Loops; public IntPtr Next, Hold; }
    [DllImport("winmm.dll")] static extern int waveOutOpen(out IntPtr h, int device, ref Shape f, IntPtr call, IntPtr with, int flags);
    [DllImport("winmm.dll")] static extern int waveOutPrepareHeader(IntPtr h, IntPtr head, int size);
    [DllImport("winmm.dll")] static extern int waveOutWrite(IntPtr h, IntPtr head, int size);
    [DllImport("winmm.dll")] static extern int waveOutReset(IntPtr h);
    [DllImport("winmm.dll")] static extern int waveOutUnprepareHeader(IntPtr h, IntPtr head, int size);
    [DllImport("winmm.dll")] static extern int waveOutClose(IntPtr h);
    static int playing; static bool dumb;
    /* a sound by its name, for a window that has no page of its own. BLOCK's three are the ones its page plays */
    static Jint.Engine book; static readonly object one = new object();
    public static void Cue(string kind)
    {
        ThreadPool.QueueUserWorkItem(q => { try { lock (one) { if (book == null) { var e = Rules.Fresh(); e.SetValue("_tone", new Action<string>(Play)); e.Execute("var navigator={},document={addEventListener:function(){}};" + JS + System.IO.File.ReadAllText(System.IO.Path.Combine(Native.Shared, "sound.js"), System.Text.Encoding.UTF8)); book = e; } book.Execute(kind == "complete" ? "Sfx.play('complete',{level:3})" : kind == "untick" ? "Sfx.play('untick')" : "Sfx.play('done')"); } } catch (Exception x) { Native.Log("a sound: " + x.Message); } });
    }
    public static void Play(string json)
    {
        if (dumb || playing > 5) return; Interlocked.Increment(ref playing); ThreadPool.QueueUserWorkItem(q =>
        {
            IntPtr h = IntPtr.Zero, data = IntPtr.Zero, head = IntPtr.Zero; int size = Marshal.SizeOf(typeof(Head)); try
            {
                float[] s = Render(json); var pcm = new short[s.Length]; for (int i = 0; i < s.Length; i++) pcm[i] = (short)(s[i] * 32000); var f = new Shape { Tag = 1, Channels = 1, Rate = RATE, Bytes = RATE * 2, Align = 2, Bits = 16 }; if (waveOutOpen(out h, -1, ref f, IntPtr.Zero, IntPtr.Zero, 0) != 0) { h = IntPtr.Zero; return; } data = Marshal.AllocHGlobal(pcm.Length * 2); Marshal.Copy(pcm, 0, data, pcm.Length); head = Marshal.AllocHGlobal(size); Marshal.StructureToPtr(new Head { Data = data, Length = (uint)pcm.Length * 2 }, head, false); if (waveOutPrepareHeader(h, head, size) == 0 && waveOutWrite(h, head, size) == 0) Thread.Sleep(pcm.Length * 1000 / RATE + 120);
            }
            catch (DllNotFoundException) { dumb = true; }
            catch (Exception x) { Native.Log("a sound: " + x.Message); }
            finally { if (h != IntPtr.Zero) { waveOutReset(h); if (head != IntPtr.Zero) waveOutUnprepareHeader(h, head, size); waveOutClose(h); } if (head != IntPtr.Zero) Marshal.FreeHGlobal(head); if (data != IntPtr.Zero) Marshal.FreeHGlobal(data); Interlocked.Decrement(ref playing); }
        });
    }
}
