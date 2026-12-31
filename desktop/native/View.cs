/* ══════════════ the page, with no browser: on the screen ══════════════
   The window's side. The page runs on a thread of its own and hands over
   finished pictures; this shows them, scrolls them itself at once, passes on
   what the mouse and the keys do, and lends the one real text box that a
   field being typed in needs. Nothing runs here while nothing changes. */

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using Jint;
using Jint.Native;

namespace Paper
{
/* the page's thread */
class Runner
{
    readonly Thread t; readonly ConcurrentQueue<Action> todo = new ConcurrentQueue<Action>(); readonly AutoResetEvent bell = new AutoResetEvent(false); volatile bool stop, shown = true, asleep; public Site S; public Paint P; public Hand H; public int Typed, Step; public void Again() { fresh = true; } readonly Action<Shot> show; readonly Action<Runner> begin; string said = null; bool fresh = true;
    /* what the engine keeps is shared by every page there is, so they take turns */
    static readonly object turn = new object();
    public Runner(Site s, Action<Runner> first, Action<Shot> to) { S = s; show = to; begin = first; t = new Thread(Loop, 16 << 20) /* all of it is the PC's from the start, so 48 MB a page was 1 GB with every app open */ { IsBackground = true, Name = "page " + s.App }; t.SetApartmentState(ApartmentState.STA); t.Start(); }
    public void Do(Action a) { todo.Enqueue(a); bell.Set(); }
    public void Shown() { shown = true; bell.Set(); }
    public bool Asleep { set { Do(() => { asleep = value; S.Hidden = value; S.Turn(() => S.D.Fire(S.D.Doc, S.D.Event("visibilitychange"))); fresh = true; }); } }
    public Action Ended; public void Stop() { stop = true; bell.Set(); }
    /* waits for an answer, but never for long: the window must not hang on the page */
    public bool Ask(Func<bool> f, bool or) { bool r = or; var done = new ManualResetEventSlim(false); Do(() => { try { r = f(); } finally { done.Set(); } }); return done.Wait(80) ? r : or; }
    void Loop()
    {
        lock (turn) try { Css.Wide = S.W; Css.Tall = S.H; P = new Paint(S.D) { Folder = S.Folder }; H = new Hand(S); S.D.Pixels = P.Pixels; S.D.Shot = P.File0; S.D.Leaf = S.Leaf; S.Ask = (i, u, m, h, b) => ThreadPool.QueueUserWorkItem(x => Asked(i, u, m, h, b)); begin(this); S.Start(); } catch (Exception x) { S.Log("start: " + x); }
        var last = System.Diagnostics.Stopwatch.StartNew(); while (!stop)
        {
            Action a; bool any = false; double due; bool want; lock (turn) { Css.Wide = S.W; Css.Tall = S.H; for (int i = 0; i < 200 && todo.TryDequeue(out a); i++) { any = true; Action b = a; S.Turn(b); } due = S.Tick(); want = fresh || S.D.Dirty || S.D.Lined || S.D.Drawn || S.Moving || S.Settled != settled /* the page measured itself last, so nothing is left to lay but the picture is old */; } if (stop) break; if (want && shown && !asleep) { double gone = last.Elapsed.TotalMilliseconds; if (S.Moving && !any && !fresh && gone < 15) { bell.WaitOne((int)(16 - gone)); continue; } last.Restart(); lock (turn) try { Css.Wide = S.W; Css.Tall = S.H; Picture(); } catch (Exception x) { S.Log("draw: " + x); S.D.Drawn = S.D.Dirty = false; } continue; }
            if (!todo.IsEmpty) continue; bell.WaitOne(due < 0 ? -1 : (int)Math.Min(60000, Math.Ceiling(due) + (due > 0 ? 1 : 0)));
        }
        if (Ended != null) Ended();
    }
    void Asked(int id, string url, string how, string heads, byte[] body)
    {
        int st = 0; string hs = "{}", err = null; byte[] got = null; try
        {
            System.Net.ServicePointManager.SecurityProtocol |= System.Net.SecurityProtocolType.Tls12; var q = (System.Net.HttpWebRequest)System.Net.WebRequest.Create(url); q.Method = how.ToUpperInvariant(); q.Timeout = q.ReadWriteTimeout = 90000; q.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"; q.AutomaticDecompression = System.Net.DecompressionMethods.GZip | System.Net.DecompressionMethods.Deflate;
            foreach (var p in Pairs(heads)) switch (p.Key) { case "content-type": q.ContentType = p.Value; break; case "accept": q.Accept = p.Value; break; case "user-agent": case "content-length": case "host": case "connection": case "origin": case "referer": break; default: q.Headers[p.Key] = p.Value; break; }
            if (body != null) { if (q.ContentType == null) q.ContentType = "text/plain;charset=UTF-8"; using (var o = q.GetRequestStream()) o.Write(body, 0, body.Length); } System.Net.HttpWebResponse r; try { r = (System.Net.HttpWebResponse)q.GetResponse(); } catch (System.Net.WebException x) { r = x.Response as System.Net.HttpWebResponse; if (r == null) throw; }
            using (r) using (var i = r.GetResponseStream()) { var m = new MemoryStream(); i.CopyTo(m); got = m.ToArray(); st = (int)r.StatusCode; var l = new List<string>(); foreach (string k in r.Headers.AllKeys) l.Add(Quote(k.ToLowerInvariant()) + ":" + Quote(r.Headers[k])); hs = "{" + string.Join(",", l) + "}"; }
        }
        catch (Exception x) { err = "Failed to fetch"; S.Log("the web, " + new Uri(url).Host + ": " + x.Message); }
        Do(() => S.Answered(id, st, hs, got, err));
    }
    static string Quote(string s) { return new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(s); }
    static Dictionary<string, string> Pairs(string s) { return new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<Dictionary<string, string>>(s); }
    void Picture()
    {
        var w = System.Diagnostics.Stopwatch.StartNew(); S.Frame(); if (H.X >= 0 && S.D.Held == null) S.Turn(() => H.Look(false)); S.Settle(); if (!fresh && S.Settled == settled && !S.D.Drawn) return; settled = S.Settled; S.D.Drawn = false; fresh = false; var s = new Shot { Typed = Typed, Step = Step, Focus = S.D.Focus, Title = S.Title, Back = P.Ground }; Field f; s.Top = P.Page(out f); s.Field = f; Node h = S.D.Hot; string c = "auto", tip = null; for (Node n = h; n != null && n.Tag != null; n = n.Up) if (n.Has("title")) { tip = n.Get("title"); break; } if (h != null && h.S != null) { c = h.S.Cursor; if (c == "auto" && (h.Tag == "textarea" || h.Tag == "input" && (h.Get("type") == null || !new[] { "checkbox", "radio", "range", "color", "file", "button", "submit" }.Contains(h.Get("type"))))) c = "text"; } s.Cursor = c; s.Tip = tip == "" ? null : tip; s.Ms = w.Elapsed.TotalMilliseconds; shown = false; show(s);
    }
    int settled = -1;
}

/* one drawing on the screen */
class Slab : FrameworkElement { Drawing d; public Slab() { IsHitTestVisible = false; } public Drawing What { get { return d; } set { if (d == value) return; d = value; InvalidateVisual(); } } protected override void OnRender(DrawingContext dc) { if (d != null) dc.DrawDrawing(d); } }
/* the thumb of what scrolls */
class Thumb0 : FrameworkElement { public Pane Of; public bool Hot; public Thumb0() { IsHitTestVisible = false; } protected override void OnRender(DrawingContext dc) { Rect r = Of.Thumb(); if (r.IsEmpty) return; var b = new SolidColorBrush(Of.Ink) { Opacity = Hot ? .55 : .28 }; b.Freeze(); dc.DrawRoundedRectangle(b, null, r, r.Width / 2, r.Width / 2); } }

/* one sheaf on the screen */
class Pane : Canvas
{
    readonly View v; public Sheaf S; public double SX, SY; int sv = -1; readonly Canvas inside = new Canvas(); readonly TranslateTransform move = new TranslateTransform(); public readonly List<Pane> Panes = new List<Pane>(); readonly List<Slab> slabs = new List<Slab>(); Thumb0 thumb; public Pane Over; public bool Rolls { get { return S.Roll; } } public Color Ink { get { return Color.FromRgb((byte)(S.Bar >> 16), (byte)(S.Bar >> 8), (byte)S.Bar); } }
    public Pane(View view) { v = view; inside.RenderTransform = move; Children.Add(inside); }
    public void Show(Sheaf s)
    {
        bool first = S == null; S = s; if (s.Roll) { if (first || s.SV != sv) { SX = s.SX; SY = s.SY; sv = s.SV; if (v.Rolling == this) v.Rolling = null; } SX = Math.Max(0, Math.Min(SX, s.MaxX)); SY = Math.Max(0, Math.Min(SY, s.MaxY)); }
        Clip = s.Clip; Opacity = s.Dim; var kids = new List<UIElement>(); int slab = 0; var was = new Dictionary<object, Pane>(); foreach (Pane p in Panes) if (p.S.Key != null && !was.ContainsKey(p.S.Key)) was[p.S.Key] = p; Panes.Clear();
        foreach (object i in s.Items) { var d = i as Drawing; if (d != null) { if (slab == slabs.Count) slabs.Add(new Slab()); slabs[slab].What = d; kids.Add(slabs[slab++]); continue; } var h = i as Sheaf; if (h != null) { Pane p; if (h.Key == null || !was.TryGetValue(h.Key, out p)) p = new Pane(v); else was.Remove(h.Key); p.Over = this; p.Show(h); Panes.Add(p); kids.Add(p); continue; } var f = i as Field; if (f != null) { var b = v.Box(f, this); SetLeft(b, f.R.X); SetTop(b, f.R.Y); kids.Add(b); } }
        for (int i = slab; i < slabs.Count; i++) slabs[i].What = null; if (slabs.Count > slab + 8) slabs.RemoveRange(slab + 8, slabs.Count - slab - 8); bool same = kids.Count == inside.Children.Count; for (int i = 0; same && i < kids.Count; i++) same = inside.Children[i] == kids[i]; if (!same) { /* only what changed place is moved, so the box with the caret keeps it */ for (int i = inside.Children.Count - 1; i >= 0; i--) if (!kids.Contains(inside.Children[i])) inside.Children.RemoveAt(i); for (int i = 0; i < kids.Count; i++) { if (i < inside.Children.Count && inside.Children[i] == kids[i]) continue; if (kids[i] is TextBox && inside.Children.Contains(kids[i])) { while (inside.Children[i] != kids[i]) { var gone = inside.Children[i]; inside.Children.RemoveAt(i); } continue; } if (inside.Children.Contains(kids[i])) inside.Children.Remove(kids[i]); var up = VisualTreeHelper.GetParent(kids[i]) as Panel; if (up != null) up.Children.Remove(kids[i]); inside.Children.Insert(i, kids[i]); } }
        if (s.Roll && (Tall || Broad)) { if (thumb == null) { thumb = new Thumb0 { Of = this }; Children.Add(thumb); } thumb.InvalidateVisual(); } else if (thumb != null) { Children.Remove(thumb); thumb = null; } Place();
    }
    /* where it stands now, with everything under it scrolled as far as it is */
    public void Place()
    {
        if (S.Roll) { move.X = -Math.Round(SX); move.Y = -Math.Round(SY); } double x = S.X, y = S.Y; if (S.Still) for (Pane p = Over; p != null; p = p.Over) if (p.S.Roll) { x += Math.Round(p.SX); y += Math.Round(p.SY); } if (S.Stick != null) { Pane p = Over; while (p != null && !p.S.Roll) p = p.Over; if (p != null) { var k = Paint.Stuck(S.Stick, p.SX, p.SY); x += k[0]; y += k[1]; } }
        if (S.Turn != null) { var m = S.Turn.Value; m.Translate(x, y); RenderTransform = new MatrixTransform(m); } else if (x == 0 && y == 0) { if (RenderTransform != Transform.Identity) RenderTransform = Transform.Identity; } else RenderTransform = new TranslateTransform(x, y);
    }
    public void Deep() { Place(); foreach (Pane p in Panes) if (p.S.Still || p.S.Stick != null || !p.S.Roll) p.Deep(); }
    public bool Roll(double x, double y) { x = Math.Max(0, Math.Min(x, S.MaxX)); y = Math.Max(0, Math.Min(y, S.MaxY)); if (x == SX && y == SY) return false; SX = x; SY = y; Place(); foreach (Pane p in Panes) p.Deep(); if (thumb != null) thumb.InvalidateVisual(); v.Rolled(this); return true; }
    /* the thumb: over the edge, taking no room, as on a Mac */
    bool Tall { get { return S.MaxY > 0 && !S.FixY; } } bool Broad { get { return S.MaxX > 0 && !S.FixX; } }
    public Rect Thumb() { if (Tall && S.VH > 40) { double h = Math.Max(28, S.VH * S.VH / (S.VH + S.MaxY)); return new Rect(S.VX + S.VW - 8, S.VY + 2 + (S.VH - 4 - h) * (SY / S.MaxY), 6, h); } if (Broad && S.VW > 200 && S.VH > 60) { double w = Math.Max(28, S.VW * S.VW / (S.VW + S.MaxX)); return new Rect(S.VX + 2 + (S.VW - 4 - w) * (SX / S.MaxX), S.VY + S.VH - 8, w, 6); } return Rect.Empty; }
    /* what scrolls under a point, innermost first; `down` how much is asked for */
    public Pane Under(Point p, double dx, double dy, ref bool wall)
    {
        if (RenderTransform != null && RenderTransform != Transform.Identity) { var m = RenderTransform.Value; if (!m.HasInverse) return null; m.Invert(); p = m.Transform(p); } if (S.Clip != null && !S.Clip.Bounds.Contains(p)) return null; Point q = new Point(p.X - move.X, p.Y - move.Y); for (int i = Panes.Count - 1; i >= 0; i--) { var r = Panes[i].Under(q, dx, dy, ref wall); if (r != null || wall) return r; }
        if (S.Still && slabs.Any(s => s.What != null && s.What.Bounds.Contains(q))) wall = true; if (!S.Roll) return null; bool can = dy != 0 && Tall && (dy > 0 ? SY < S.MaxY - .5 : SY > .5) || dx != 0 && Broad && (dx > 0 ? SX < S.MaxX - .5 : SX > .5) || dx == 0 && dy == 0 && !Thumb().IsEmpty && new Rect(S.VX + S.VW - 11, S.VY, 11, S.VH).Contains(p) && Tall; return can ? this : null;
    }
    public Point In(Point p) { return TransformToAncestor(v).Inverse.Transform(p); }
}

/* the page itself, to stand in a window */
class View : Canvas
{
    public readonly Runner R; readonly Site s; Pane top; Shot last; TextBox box; Field field; bool setting; int typed, selN, focusN; DateTime pressed; public Action<string> Open = u => { }; public Action Ready = () => { }; public Action<double> Drawn = ms => { }; bool ready, gone; public Pane Rolling; double toX, toY; DateTime rolledAt; bool ticking; Pane drag; double dragAt, dragY; readonly System.Windows.Controls.ToolTip tip = new System.Windows.Controls.ToolTip();
    public Action<List<string>, int, Rect, Action<int>> Choose;
    public View(Site site, Action<Runner> begin)
    {
        s = site; Focusable = true; FocusVisualStyle = null; ClipToBounds = true; Background = Brushes.Transparent; SnapsToDevicePixels = true; TextOptions.SetTextFormattingMode(this, TextFormattingMode.Ideal); ToolTipService.SetInitialShowDelay(this, 500);
        s.Go = u => Dispatcher.BeginInvoke(new Action(() => Open(u))); s.D.Went = n => { string u = n.Get("href"); if (u != null && u != "" && !u.StartsWith("#")) Dispatcher.BeginInvoke(new Action(() => Open(u))); }; s.Copy = t => Dispatcher.BeginInvoke(new Action(() => { try { Clipboard.SetText(t); } catch (Exception) { } })); s.D.Pick = Picks; s.Print = () => { var l = R.P.Leaves(s, PW, PH); R.Again(); Dispatcher.BeginInvoke(new Action(() => Prints(l))); };
        R = new Runner(s, r => { r.H.List = Listed; r.H.Lifted = g => Dispatcher.BeginInvoke(new Action(() => Carry(g))); begin(r); }, shot => Dispatcher.BeginInvoke(DispatcherPriority.Render, new Action(() => Take(shot)))); SizeChanged += (o, e) => { double w = ActualWidth, h = ActualHeight; if (w > 0 && h > 0) R.Do(() => s.Resize(Math.Round(w), Math.Round(h))); }; IsVisibleChanged += (o, e) => R.Asleep = !IsVisible;
    }
    public void Close(Action then = null) { gone = true; R.Ended = then; R.Stop(); }
    public Action First; /* once, as the first picture lands */
    void Take(Shot x)
    {
        if (gone) return; if (First != null) { var f = First; First = null; f(); } last = x; selfGone = true; if (top == null) { top = new Pane(this); Children.Add(top); } Field had = field; field = null; top.Show(x.Top); if (field == null) Unhint(); if (field == null && box != null) { bool mine = box.IsKeyboardFocused; var b = box; box = null; var up = VisualTreeHelper.GetParent(b) as Panel; if (up != null) up.Children.Remove(b); if (mine || IsKeyboardFocusWithin) Focus(); } Cursor = Arrow(x.Cursor); if ((string)tip.Content != x.Tip) { tip.IsOpen = false; tip.Content = x.Tip; ToolTip = x.Tip == null ? null : tip; } if (box == null) coming = false; if (x.Step > done) done = x.Step; if (x.Typed == typed) ahead = false; Drawn(x.Ms); R.Shown(); if (!ready) { ready = true; Ready(); }
    }
    bool selfGone;
    static Cursor Arrow(string c) { switch (c) { case "pointer": return Cursors.Hand; case "text": return Cursors.IBeam; case "grab": case "grabbing": case "move": case "all-scroll": return Cursors.SizeAll; case "ew-resize": case "col-resize": case "e-resize": case "w-resize": return Cursors.SizeWE; case "ns-resize": case "row-resize": case "n-resize": case "s-resize": return Cursors.SizeNS; case "nwse-resize": case "se-resize": case "nw-resize": return Cursors.SizeNWSE; case "nesw-resize": case "ne-resize": case "sw-resize": return Cursors.SizeNESW; case "not-allowed": case "no-drop": return Cursors.No; case "crosshair": return Cursors.Cross; case "help": return Cursors.Help; case "wait": case "progress": return Cursors.Wait; case "none": return Cursors.None; default: return Cursors.Arrow; } }

    /* ── letters typed while the caret is still on its way ──
       a press or a Tab moves the caret on the page's thread, and a quick typist is two letters into the next box
       before the picture of it is here. Those letters go to the page behind the press, which puts them where its
       caret is by then. */
    int step, done; bool coming, ahead; bool Far { get { return done < step || coming || ahead; } }
    void Moves(Action a) { int k = ++step; R.Do(() => { Node was = R.S.D.Focus; try { a(); } finally { if (R.S.D.Focus != was) { R.Step = k; R.Again(); } else Dispatcher.BeginInvoke(new Action(() => { if (k > done) done = k; })); } }); }
    void Sends(string t) { pressed = DateTime.MinValue; int k = ++typed; ahead = true; R.Do(() => { R.Typed = k; R.Again(); R.H.Put(t); }); }
    protected override void OnPreviewTextInput(TextCompositionEventArgs e) { base.OnPreviewTextInput(e); if (R.H == null || !Far || string.IsNullOrEmpty(e.Text) || e.Text[0] < ' ') return; e.Handled = true; Sends(e.Text); }

    /* ── the one real text box ── */
    static readonly ControlTemplate bare = (ControlTemplate)System.Windows.Markup.XamlReader.Parse("<ControlTemplate xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:x='http://schemas.microsoft.com/winfx/2006/xaml' TargetType='{x:Type TextBox}'><ScrollViewer x:Name='PART_ContentHost' Margin='-2,0,-2,0' Padding='0' BorderThickness='0' Background='{x:Null}' Focusable='False'/></ControlTemplate>");
    public TextBox Box(Field f, Pane p)
    {
        bool again = box != null && field0 == f.N; field = f; if (!again)
        {
            Unhint(); if (box != null) { if (box.IsKeyboardFocused) Focus(); var up = VisualTreeHelper.GetParent(box) as Panel; if (up != null) up.Children.Remove(box); } field0 = f.N; coming = true; var b = box = new TextBox { Template = bare, Background = null, BorderThickness = new Thickness(0), Padding = new Thickness(0), FocusVisualStyle = null, AcceptsReturn = f.Many, TextWrapping = f.Many ? TextWrapping.Wrap : TextWrapping.NoWrap, VerticalContentAlignment = f.Many ? VerticalAlignment.Top : VerticalAlignment.Center, HorizontalScrollBarVisibility = ScrollBarVisibility.Hidden, VerticalScrollBarVisibility = ScrollBarVisibility.Hidden, UndoLimit = 200, ContextMenu = null };
            setting = true; b.Text = f.Text; setting = false; Node n = f.N; selN = f.SelN; b.TextChanged += (o, e) => { if (setting) return; int k = ++typed, a = b.SelectionStart, z = a + b.SelectionLength; string t = b.Text.Replace("\r\n", "\n"); a = Unix(b.Text, a); z = Unix(b.Text, z); var c = e.Changes.FirstOrDefault(); string data = c != null && c.AddedLength > 0 && c.AddedLength < 60 && c.Offset + c.AddedLength <= b.Text.Length ? b.Text.Substring(c.Offset, c.AddedLength) : null; R.Do(() => { R.Typed = k; R.H.Typed(n, t, a, z, data, data == null ? "deleteContentBackward" : "insertText"); });  if (!picking) Hinted(b.Text != ""); }; b.SelectionChanged += (o, e) => { if (setting) return; int a = Unix(b.Text, b.SelectionStart), z = Unix(b.Text, b.SelectionStart + b.SelectionLength); R.Do(() => { n.SelA = a; n.SelB = z; }); }; Action caret = null; caret = () => { if (box != b) return; b.Focus(); coming = false; Place(b, field); }; b.Loaded += (o, e) => Dispatcher.BeginInvoke(DispatcherPriority.Input, caret); b.LostKeyboardFocus += (o, e) => Unhint();
        }
        var x = box; string fam = f.Family; x.Width = Math.Max(1, f.R.Width); x.Height = Math.Max(1, f.R.Height); x.FontFamily = Family(fam, f.Weight); x.FontWeight = FontWeight.FromOpenTypeWeight(Math.Max(1, Math.Min(950, f.Weight))); x.FontSize = f.Size; x.Foreground = Ink(f.Ink); x.CaretBrush = Ink(f.Caret); x.SelectionBrush = Ink(Color.FromRgb(f.Mark.R, f.Mark.G, f.Mark.B)); x.IsReadOnly = f.Fixed; x.TextAlignment = f.Align == "center" ? TextAlignment.Center : f.Align == "end" || f.Align == "right" ? TextAlignment.Right : TextAlignment.Left; x.MaxLength = (int)f.Room; if (f.Many) { x.SetValue(TextBlock.LineHeightProperty, Math.Max(1, f.Line)); x.SetValue(TextBlock.LineStackingStrategyProperty, LineStackingStrategy.BlockLineHeight); }
        /* what the page put there, unless it has not yet heard of the last letter typed */
        if (again && last.Typed == typed) { string t = x.Text.Replace("\r\n", "\n"); if (t != f.Text) { setting = true; x.Text = f.Text; Select(x, f.A, f.B); setting = false; } else if (selN != f.SelN) Select(x, f.A, f.B); selN = f.SelN; } return x;
    }
    void Place(TextBox b, Field f) { if (selN == f.SelN && (DateTime.UtcNow - pressed).TotalMilliseconds < 500 && b.Text != "" && f.A == f.B) { try { Point at = Mouse.GetPosition(b); int i = b.GetCharacterIndexFromPoint(new Point(Math.Max(0, Math.Min(at.X, b.ActualWidth - 1)), Math.Max(0, Math.Min(at.Y, b.ActualHeight - 1))), true); if (i >= 0) { if (i == b.Text.Length - 1 && at.X > b.GetRectFromCharacterIndex(i, true).X - 1) i++; b.Select(i, 0); return; } } catch (Exception) { } } Select(b, f.A, f.B); }
    Node field0; static readonly Dictionary<uint, Brush> inks = new Dictionary<uint, Brush>(); static Brush Ink(Color c) { uint k = (uint)(c.A << 24 | c.R << 16 | c.G << 8 | c.B); Brush b; if (inks.TryGetValue(k, out b)) return b; b = new SolidColorBrush(c); b.Freeze(); return inks[k] = b; }
    static int Unix(string t, int i) { int n = 0; for (int k = 0; k < i && k < t.Length; k++) if (t[k] == '\r') n++; return i - n; } static int Dos(string t, int i) { int k = 0; for (int n = 0; k < t.Length && n < i; k++) if (t[k] != '\r') n++; return k; }
    static void Select(TextBox b, int a, int z) { a = Dos(b.Text, a); z = Dos(b.Text, z); a = Math.Min(a, b.Text.Length); z = Math.Min(z, b.Text.Length); b.Select(Math.Min(a, z), Math.Abs(z - a)); }
    static readonly Dictionary<string, FontFamily> families = new Dictionary<string, FontFamily>(); static FontFamily Family(string css, int w) { FontFamily f; if (families.TryGetValue(css, out f)) return f; string dir = new Uri(Type.Dir.TrimEnd('\\', '/') + "/").AbsoluteUri; return families[css] = new FontFamily(new Uri(dir), string.Join(", ", Css.Split(css, ',').Select(x => x.Trim().Trim('"', '\'')).SelectMany(x => { string slug = x.ToLowerInvariant().Replace(' ', '-'); return Directory.Exists(Type.Dir) && Directory.GetFiles(Type.Dir, slug + "-*.ttf").Length > 0 ? new[] { "./#" + x } : x == "system-ui" || x == "sans-serif" || x == "-apple-system" ? new[] { "Segoe UI" } : x == "monospace" || x == "ui-monospace" ? new[] { "Consolas" } : new[] { x }; })) + ", Segoe UI"); }

    /* ── what a box offers as it is typed in: the page's own list, under it ── */
    Border hints; readonly StackPanel offered = new StackPanel(); int lit = -1; bool picking; bool Hinting { get { return hints != null && hints.Visibility == Visibility.Visible; } }
    void Unhint() { lit = -1; if (hints != null) hints.Visibility = Visibility.Collapsed; }
    void Hinted(bool on)
    {
        var l = field == null || box == null ? null : field.Hints; if (!on || l == null) { Unhint(); return; } string t = box.Text.Trim(); var top8 = l.Where(x => x.IndexOf(t, StringComparison.OrdinalIgnoreCase) >= 0).OrderBy(x => x.StartsWith(t, StringComparison.OrdinalIgnoreCase) ? 0 : 1).Take(8).ToList(); if (top8.Count == 0 || top8.Count == 1 && top8[0] == box.Text) { Unhint(); return; }
        if (hints == null) { hints = new Border { Background = Look.Brush("--surface-2"), BorderBrush = Look.Brush("--border"), BorderThickness = new Thickness(1), CornerRadius = new CornerRadius(8), Padding = new Thickness(4), Child = offered }; SetZIndex(hints, 98); Children.Add(hints); }
        lit = -1; offered.Children.Clear(); foreach (string x in top8) { string v = x; var r = new Border { Background = Brushes.Transparent, CornerRadius = new CornerRadius(6), Padding = new Thickness(10, 7, 10, 7), Cursor = Cursors.Hand, Tag = v, Child = new TextBlock { Text = v, FontFamily = box.FontFamily, FontSize = Math.Max(13, box.FontSize), Foreground = Look.Brush("--text-1"), TextTrimming = TextTrimming.CharacterEllipsis } }; r.MouseEnter += (o, e) => Light(offered.Children.IndexOf(r)); r.PreviewMouseDown += (o, e) => { e.Handled = true; Hint(v); }; offered.Children.Add(r); }
        offered.MinWidth = Math.Min(460, Math.Max(160, box.ActualWidth)); offered.MaxWidth = 460; hints.Visibility = Visibility.Visible; hints.Measure(new Size(480, 1000)); Point at = box.TransformToAncestor(this).Transform(new Point(0, 0)); double high = hints.DesiredSize.Height, below = at.Y + box.ActualHeight + 8; SetLeft(hints, Math.Max(4, Math.Min(at.X - 5, ActualWidth - hints.DesiredSize.Width - 4))); SetTop(hints, below + high > ActualHeight - 4 && at.Y - high - 8 > 0 ? at.Y - high - 8 : below);
    }
    void Light(int i) { lit = i; for (int k = 0; k < offered.Children.Count; k++) ((Border)offered.Children[k]).Background = k == i ? Look.Brush("--surface-3") : Brushes.Transparent; }
    void Hint(string v) { if (box == null) return; Node n = field0; picking = true; box.Text = v; box.CaretIndex = v.Length; picking = false; Unhint(); R.Do(() => { if (!n.On) return; n.Set0 = Dom.Value(n); R.S.D.Fire(n, R.S.D.Event("change")); }); }
    /* the keys the list wants for itself */
    bool Hints(string k) { if (box == null || field == null || field.Hints == null) return false; if (!Hinting) { if (k != "ArrowDown") return false; Hinted(true); return Hinting; } int n = offered.Children.Count; if (k == "ArrowDown") { Light(lit + 1 >= n ? 0 : lit + 1); return true; } if (k == "ArrowUp") { Light(lit <= 0 ? n - 1 : lit - 1); return true; } if (k == "Escape") { Unhint(); return true; } if (k == "Enter" && lit >= 0) { Hint((string)((Border)offered.Children[lit]).Tag); return true; } if (k == "Enter" || k == "Tab") Unhint(); return false; }

    /* ── paper ── */
    class Papers : System.Windows.Documents.DocumentPaginator
    {
        readonly List<Drawing> l; readonly double w, h; Size size; public Papers(List<Drawing> pages, double wide, double tall, Size paper) { l = pages; w = wide; h = tall; size = paper; }
        public override bool IsPageCountValid { get { return true; } } public override int PageCount { get { return l.Count; } } public override Size PageSize { get { return size; } set { size = value; } } public override System.Windows.Documents.IDocumentPaginatorSource Source { get { return null; } }
        public override System.Windows.Documents.DocumentPage GetPage(int n) { double k = Math.Min(1, Math.Min((size.Width - 72) / w, (size.Height - 72) / h)); var v = new DrawingVisual(); using (var c = v.RenderOpen()) { c.PushTransform(new TranslateTransform((size.Width - w * k) / 2, Math.Max(36, Math.Min(48, (size.Height - h * k) / 2)))); c.PushTransform(new ScaleTransform(k, k)); c.DrawDrawing(l[n]); } return new System.Windows.Documents.DocumentPage(v, size, new Rect(size), new Rect(size)); }
    }
    const double PW = 698, PH = 1000; public Action<List<Drawing>> Printed;
    void Prints(List<Drawing> l) { if (Printed != null) { Printed(l); return; } if (l.Count == 0) return; var d = new PrintDialog { UserPageRangeEnabled = false }; if (d.ShowDialog() != true) return; try { d.PrintDocument(new Papers(l, PW, PH, new Size(d.PrintableAreaWidth, d.PrintableAreaHeight)), s.Title ?? "Motherbase"); } catch (Exception x) { s.Log("print: " + x); } }

    /* ── the picture of what is being carried ── */
    Image ghost; double gx, gy;
    void Carry(double[] g)
    {
        if (ghost != null) { Children.Remove(ghost); ghost = null; } if (g == null || top == null || g[2] < 1 || g[3] < 1) return; double w = Math.Min(g[2], 420), h = Math.Min(g[3], 220), k = PresentationSource.FromVisual(this) == null ? 1 : PresentationSource.FromVisual(this).CompositionTarget.TransformToDevice.M11; var dv = new DrawingVisual(); using (var c = dv.RenderOpen()) c.DrawRectangle(new VisualBrush(top) { ViewboxUnits = BrushMappingMode.Absolute, Viewbox = new Rect(g[0], g[1], w, h), Stretch = Stretch.None, AlignmentX = AlignmentX.Left, AlignmentY = AlignmentY.Top }, null, new Rect(0, 0, w, h)); var b = new System.Windows.Media.Imaging.RenderTargetBitmap((int)Math.Ceiling(w * k), (int)Math.Ceiling(h * k), 96 * k, 96 * k, PixelFormats.Pbgra32); b.Render(dv); b.Freeze();
        gx = Math.Min(g[4] - g[0], w); gy = Math.Min(g[5] - g[1], h); ghost = new Image { Source = b, Width = w, Height = h, Opacity = .8, IsHitTestVisible = false }; SetZIndex(ghost, 99); Children.Add(ghost); Haul(Mouse.GetPosition(this));
    }
    void Haul(Point p) { if (ghost == null) return; SetLeft(ghost, Math.Round(p.X - gx)); SetTop(ghost, Math.Round(p.Y - gy)); }

    /* ── the mouse ── */
    void Mods(Hand h) { var m = Keyboard.Modifiers; bool a = (m & ModifierKeys.Shift) != 0, b = (m & ModifierKeys.Control) != 0, c = (m & ModifierKeys.Alt) != 0; mods = new[] { a, b, c }; } bool[] mods = new bool[3]; void Set() { var m = mods; R.H.Shift = m[0]; R.H.Ctrl = m[1]; R.H.Alt = m[2]; }
    double[] at; protected override void OnPreviewMouseMove(MouseEventArgs e)
    {
        base.OnPreviewMouseMove(e); if (R.H == null) return; Point p = e.GetPosition(this); Haul(p); if (drag != null) { double h = drag.Thumb().Height, room = drag.S.VH - 4 - h; if (room > 0) drag.Roll(drag.SX, dragAt + (p.Y - dragY) / room * drag.S.MaxY); e.Handled = true; return; } Mods(R.H); /* only where it is now, not every place it has been */ bool ask = Interlocked.Exchange(ref at, new[] { p.X, p.Y }) == null; if (ask) R.Do(() => { var q = Interlocked.Exchange(ref at, null); if (q == null) return; Set(); R.H.Move(q[0], q[1]); });
    }
    protected override void OnMouseLeave(MouseEventArgs e) { base.OnMouseLeave(e); if (R.H != null && e.LeftButton != MouseButtonState.Pressed) R.Do(() => R.H.Out()); }
    protected override void OnPreviewMouseDown(MouseButtonEventArgs e)
    {
        base.OnPreviewMouseDown(e); if (R.H == null || top == null || Hinting && hints.IsMouseOver) return; Unhint(); if (!IsKeyboardFocusWithin) Focus(); Point p = e.GetPosition(this); bool wall = false; if (e.ChangedButton == MouseButton.Left) { var r = top.Under(p, 0, 0, ref wall); if (r != null) { drag = r; dragAt = r.SY; dragY = p.Y; Rect t = r.Thumb(); Point q = r.In(p); if (q.Y < t.Y || q.Y > t.Bottom) { r.Roll(r.SX, (q.Y - r.S.VY - t.Height / 2) / Math.Max(1, r.S.VH - t.Height) * r.S.MaxY); dragAt = r.SY; } CaptureMouse(); e.Handled = true; return; } }
        bool own = box != null && box.IsMouseOver; pressed = DateTime.UtcNow; Mods(R.H); int b = e.ChangedButton == MouseButton.Left ? 0 : e.ChangedButton == MouseButton.Right ? 2 : e.ChangedButton == MouseButton.Middle ? 1 : 3; if (!own) { CaptureMouse(); e.Handled = true; } Moves(() => { Set(); R.H.Move(p.X, p.Y); R.H.Down(b); });
    }
    protected override void OnPreviewMouseUp(MouseButtonEventArgs e)
    {
        base.OnPreviewMouseUp(e); if (R.H == null || Hinting && hints.IsMouseOver) return; if (drag != null) { drag = null; ReleaseMouseCapture(); e.Handled = true; return; } Point p = e.GetPosition(this); int b = e.ChangedButton == MouseButton.Left ? 0 : e.ChangedButton == MouseButton.Right ? 2 : e.ChangedButton == MouseButton.Middle ? 1 : 3; bool own = box != null && box.IsMouseOver; Moves(() => { R.H.Move(p.X, p.Y); R.H.Up(b); if (b == 2 && !R.H.Menu() && own) Dispatcher.BeginInvoke(new Action(Words)); }); if (IsMouseCaptured) ReleaseMouseCapture();
    }
    protected override void OnLostMouseCapture(MouseEventArgs e) { base.OnLostMouseCapture(e); if (R.H != null && drag == null) R.Do(() => R.H.Cancel()); }
    /* cut, copy and paste, on a right click in a box */
    void Words() { if (box == null) return; var m = new ContextMenu(); foreach (var c in new[] { ApplicationCommands.Cut, ApplicationCommands.Copy, ApplicationCommands.Paste }) m.Items.Add(new MenuItem { Command = c, CommandTarget = box }); m.PlacementTarget = box; m.IsOpen = true; }
    protected override void OnPreviewMouseWheel(MouseWheelEventArgs e)
    {
        base.OnPreviewMouseWheel(e); if (R.H == null || top == null) return; e.Handled = true; Point p = e.GetPosition(this); Mods(R.H); bool side = mods[0]; double d = -e.Delta * 100.0 / 120, dx = side ? d : 0, dy = side ? 0 : d; bool ctrl = mods[1]; if (box != null && box.IsMouseOver && box.ExtentHeight > box.ViewportHeight + 1 && field.Many) { box.ScrollToVerticalOffset(box.VerticalOffset + d); return; }
        if (!wheels && !ctrl) { By(p, dx, dy); return; } R.Do(() => { Set(); R.H.Move(p.X, p.Y); if (!R.H.Wheel(dx, dy) && !ctrl) Dispatcher.BeginInvoke(new Action(() => By(p, dx, dy))); });
    }
    /* whether anything on the page listens to the wheel; asked once a picture would be wasteful, so when it starts */
    public bool wheels = true;
    void By(Point p, double dx, double dy) { bool wall = false; var r = top.Under(p, dx, dy, ref wall); if (r == null) return; if (Rolling != r) { Rolling = r; toX = r.SX; toY = r.SY; } toX = Math.Max(0, Math.Min(toX + dx, r.S.MaxX)); toY = Math.Max(0, Math.Min(toY + dy, r.S.MaxY)); rolledAt = DateTime.UtcNow; if (!ticking) { ticking = true; CompositionTarget.Rendering += Glide; } }
    TimeSpan glideAt; void Glide(object o, EventArgs e) { var t = ((RenderingEventArgs)e).RenderingTime; double ms = Math.Min(50, (t - glideAt).TotalMilliseconds); if (ms <= 0) return; glideAt = t; var r = Rolling; double k = r == null ? 1 : 1 - Math.Exp(-ms / 45); if (r != null) { double x = r.SX + (toX - r.SX) * k, y = r.SY + (toY - r.SY) * k; if (Math.Abs(toX - x) < .6 && Math.Abs(toY - y) < .6) { x = toX; y = toY; } r.Roll(x, y); if (x != toX || y != toY) return; } Rolling = null; ticking = false; CompositionTarget.Rendering -= Glide; }
    readonly Dictionary<Node, double[]> rolls = new Dictionary<Node, double[]>(); public void Rolled(Pane p) { var n = p.S.Key as Node; if (n == null) return; lock (rolls) { bool ask = rolls.Count == 0; rolls[n] = new[] { p.SX, p.SY }; if (!ask) return; } R.Do(() => { KeyValuePair<Node, double[]>[] l; lock (rolls) { l = rolls.ToArray(); rolls.Clear(); } foreach (var k in l) R.H.Scrolled(k.Key, k.Value[0], k.Value[1]); }); }

    /* ── the keys ── */
    static string[] Name(KeyEventArgs e)
    {
        Key k = e.Key == Key.System ? e.SystemKey : e.Key == Key.ImeProcessed ? e.ImeProcessedKey : e.Key; int vk = KeyInterop.VirtualKeyFromKey(k); string key, code; bool shift = (Keyboard.Modifiers & ModifierKeys.Shift) != 0; if (k >= Key.A && k <= Key.Z) { bool up = shift != Keyboard.IsKeyToggled(Key.CapsLock); key = up ? k.ToString() : k.ToString().ToLowerInvariant(); code = "Key" + k; } else if (k >= Key.D0 && k <= Key.D9) { int i = k - Key.D0; key = shift ? ")!@#$%^&*(".Substring(i, 1) : i.ToString(); code = "Digit" + i; } else if (k >= Key.NumPad0 && k <= Key.NumPad9) { key = (k - Key.NumPad0).ToString(); code = "Numpad" + key; } else if (k >= Key.F1 && k <= Key.F12) key = code = k.ToString(); else switch (k)
        {
            case Key.Return: key = code = "Enter"; break; case Key.Escape: key = code = "Escape"; break; case Key.Tab: key = code = "Tab"; break; case Key.Back: key = code = "Backspace"; break; case Key.Delete: key = code = "Delete"; break; case Key.Space: key = " "; code = "Space"; break; case Key.Left: key = code = "ArrowLeft"; break; case Key.Right: key = code = "ArrowRight"; break; case Key.Up: key = code = "ArrowUp"; break; case Key.Down: key = code = "ArrowDown"; break; case Key.Home: key = code = "Home"; break; case Key.End: key = code = "End"; break; case Key.Prior: key = code = "PageUp"; break; case Key.Next: key = code = "PageDown"; break; case Key.LeftShift: case Key.RightShift: key = "Shift"; code = k == Key.LeftShift ? "ShiftLeft" : "ShiftRight"; break; case Key.LeftCtrl: case Key.RightCtrl: key = "Control"; code = "ControlLeft"; break; case Key.LeftAlt: case Key.RightAlt: key = "Alt"; code = "AltLeft"; break;
            case Key.OemComma: key = shift ? "<" : ","; code = "Comma"; break; case Key.OemPeriod: key = shift ? ">" : "."; code = "Period"; break; case Key.OemQuestion: key = shift ? "?" : "/"; code = "Slash"; break; case Key.OemSemicolon: key = shift ? ":" : ";"; code = "Semicolon"; break; case Key.OemQuotes: key = shift ? "\"" : "'"; code = "Quote"; break; case Key.OemOpenBrackets: key = shift ? "{" : "["; code = "BracketLeft"; break; case Key.OemCloseBrackets: key = shift ? "}" : "]"; code = "BracketRight"; break; case Key.OemPipe: key = shift ? "|" : "\\"; code = "Backslash"; break; case Key.OemMinus: key = shift ? "_" : "-"; code = "Minus"; break; case Key.OemPlus: key = shift ? "+" : "="; code = "Equal"; break; case Key.OemTilde: key = shift ? "~" : "`"; code = "Backquote"; break; case Key.Add: key = "+"; code = "NumpadAdd"; break; case Key.Subtract: key = "-"; code = "NumpadSubtract"; break; case Key.Multiply: key = "*"; code = "NumpadMultiply"; break; case Key.Divide: key = "/"; code = "NumpadDivide"; break; case Key.Decimal: key = "."; code = "NumpadDecimal"; break; default: return null;
        }
        return new[] { key, code, vk.ToString() };
    }
    protected override void OnPreviewKeyDown(KeyEventArgs e)
    {
        base.OnPreviewKeyDown(e); if (R.H == null) return; var n = Name(e); if (n == null) return; int vk = int.Parse(n[2]); bool rep = e.IsRepeat; Mods(R.H); string k = n[0]; bool here = box != null && box.IsKeyboardFocused, plain = k.Length == 1 && !mods[1] && !mods[2]; if (Far) { if (k == "Backspace" && !mods[1]) { e.Handled = true; R.Do(() => { Set(); R.H.Key("keydown", k, n[1], vk, rep); }); Sends(null); return; } if (plain) { R.Do(() => { Set(); R.H.Key("keydown", k, n[1], vk, rep); }); return; } }
        if (here && plain) { R.Do(() => { Set(); R.H.Key("keydown", k, n[1], vk, rep); }); return; }
        if (here) { if (k == "Shift" || k == "Control" || k == "Alt") return; if (Hints(k)) { e.Handled = true; return; } bool go; if (k == "Tab" || k == "Enter" && !field.Many) { Moves(() => { Set(); R.H.Key("keydown", k, n[1], vk, rep); }); go = false; } else go = R.Ask(() => { Set(); return R.H.Key("keydown", k, n[1], vk, rep); }, true); if (!go || k == "Tab" || k == "Enter" && !field.Many) e.Handled = true; return; }
        if (k == "Alt" || k == "F4" && mods[2]) return; e.Handled = true; Moves(() => { Set(); bool go = R.H.Key("keydown", k, n[1], vk, rep); if (go) Dispatcher.BeginInvoke(new Action(() => Paged(k))); });
    }
    protected override void OnPreviewKeyUp(KeyEventArgs e) { base.OnPreviewKeyUp(e); if (R.H == null) return; var n = Name(e); if (n == null) return; int vk = int.Parse(n[2]); Mods(R.H); R.Do(() => { Set(); R.H.Key("keyup", n[0], n[1], vk, false); }); }
    /* the keys that move a page, when the page had no other use for them */
    void Paged(string k) { if (top == null) return; double h = ActualHeight * .85, d = k == "PageDown" || k == " " ? h : k == "PageUp" ? -h : k == "ArrowDown" ? 60 : k == "ArrowUp" ? -60 : k == "End" ? 1e7 : k == "Home" ? -1e7 : 0; if (d == 0) return; Point p = Mouse.GetPosition(this); if (p.X < 0 || p.Y < 0 || p.X > ActualWidth || p.Y > ActualHeight) p = new Point(ActualWidth / 2, ActualHeight / 2); By(p, 0, d); }

    /* ── what a page asks the window for ── */
    void Listed(Node n)
    {
        var o = n.All().Where(x => x.Tag == "option").ToList(); var says = o.Select(x => x.Words.Trim()).ToList(); string v = Dom.Value(n); int now = o.FindIndex(x => (x.Get("value") ?? x.Words.Trim()) == v); var p = Dom.Spot(n, true); Rect r = new Rect(p[0], p[1], p[2], p[3]); Dispatcher.BeginInvoke(new Action(() => { Action<int> take = i => R.Do(() => R.H.Chosen(n, i)); if (Choose != null) { Choose(says, now, r, take); return; } var m = new ContextMenu { PlacementTarget = this, Placement = System.Windows.Controls.Primitives.PlacementMode.RelativePoint, HorizontalOffset = r.X, VerticalOffset = r.Bottom, MinWidth = r.Width, MaxHeight = 420 }; for (int i = 0; i < says.Count; i++) { int k = i; var z = new MenuItem { Header = new TextBlock { Text = says[i] }, IsChecked = i == now }; z.Click += (a, b) => take(k); m.Items.Add(z); } m.IsOpen = true; }));
    }
    void Picks(Node n)
    {
        string want = n.Get("accept") ?? ""; bool many = n.Has("multiple"); Dispatcher.BeginInvoke(new Action(() => { var d = new Microsoft.Win32.OpenFileDialog { Multiselect = many }; var ex = want.Split(',').Select(x => x.Trim()).Where(x => x.StartsWith(".")).ToList(); if (want.Contains("image/")) ex.AddRange(new[] { ".png", ".jpg", ".jpeg", ".webp", ".gif" }); if (ex.Count > 0) d.Filter = "Files|" + string.Join(";", ex.Select(x => "*" + x)) + "|All files|*.*"; if (d.ShowDialog(Window.GetWindow(this)) != true) return; var l = d.FileNames; R.Do(() => { var e = s.E; var a = new JsArray(e, l.Select(f => e.Invoke("_file", Path.GetFileName(f), Convert.ToBase64String(File.ReadAllBytes(f)), new DateTimeOffset(File.GetLastWriteTime(f)).Ticks / 10000.0 - 62135596800000.0)).ToArray()); n.Set("_files", a); s.D.Fire(n, s.D.Event("input")); s.D.Fire(n, s.D.Event("change")); }); }));
    }
}
}
