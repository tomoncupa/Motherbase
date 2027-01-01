/* The home board inside Main Menu's window (MenuApp.cs). Everything WPF is
   kept in here and in Board.cs, so MenuApp.cs stays a plain window. */

using System;
using System.Drawing;
using System.Windows.Forms;
using System.Windows.Forms.Integration;
using System.Windows.Interop;
using System.Windows.Media;
using Color = System.Drawing.Color;

class Front
{
    public Action<string> Open, Page, Size, Cannot;
    public Action Near;
    readonly ElementHost host;
    Board board;
    readonly Action<string> log;
    bool shown = true;

    public Front(Form form, Action<string> log)
    {
        this.log = log;
        /* the processor draws it: no graphics memory held, nothing while a game runs */
        RenderOptions.ProcessRenderMode = RenderMode.SoftwareOnly;
        /* one card that fails is a line in the log, not a window that dies */
        System.Windows.Threading.Dispatcher.CurrentDispatcher.UnhandledException += (s, e) => { log("board: " + e.Exception); e.Handled = true; };
        board = Make(null);
        host = new ElementHost { Dock = DockStyle.Fill, BackColor = form.BackColor, Child = board };
        form.Controls.Add(host);
        board.Focus();
    }
    Board Make(Brain b)
    {
        return new Board(b)
        {
            Open = s => Open(s), Page = s => Page(s), Size = s => Size(s), Near = () => Near(),
            Cannot = s => { if (shown) Cannot(s); }, Worn = Again
        };
    }
    /* another theme: a new board in the old one's place, its rules kept */
    public Action Worn;
    void Again(Brain b)
    {
        Board old = board;
        board = Make(b); board.Hold(hold); host.Child = board; old.Gone();
        if (shown) board.Focus();
        if (Worn != null) Worn();
    }
    public bool Visible { get { return shown; } }
    public int Tall { get { return host.Height; } }          /* what a page here would call its height */
    string hold = "";
    public void Hold(string b) { hold = b; board.Hold(b); }
    public void Waiting(bool on) { board.Wait(on); }
    public void Say(string s) { board.Say(s); }
    public void Hide() { if (!shown) return; shown = false; board.Commit(); board.Wait(false); host.Visible = false; }
    public void Show() { board.Home(); shown = true; host.Visible = true; board.Focus(); }
    public void BringToFront() { host.BringToFront(); }
    public void Close() { board.Commit(); board.Flush(); }
    /* can it draw the board he has? asked before it comes back */
    public void Try(Action<bool> then) { board.Try(then); }
    public Color Bar { get { var c = Look.Colour("--surface-1"); return Color.FromArgb(c.R, c.G, c.B); } }
}
