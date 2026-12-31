/* ══════════════ FROM DOWNLOADS ══════════════
   Tom, 2026-12-02, in WEALTH: "I want a button that checks my downloads
   folder for files with names very similar to these, opens them, then
   processes them" (a bank's enc-<n>_<n>.pdf and GCash's Transaction
   History.xlsx).

   The page names what it wants as patterns, so a new bank's file name is a
   page edit and never a rebuild. This side only reads, and only so much:
   files lying straight in Downloads (no subfolders), a statement's kinds
   of file, 25 MB at most, the newest few per pattern. The bytes go back to
   the page, which reads them with the same import a dropped file takes,
   passwords and all. Only the suite's own pages may ask, the way Claude's
   panel is guarded.

   Message in:  {mb:'downloads', op:'find', id, want:[{id, re, n}]}
   Message out: {mb:'downloads', op:'found', id, dir, files:[{want, name,
                size, t (ms since 1970), b64}], err}
   Every page also gets window.mbDownloads = 1, so a page draws the button
   only where something will answer it.                                    */

using System;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

class DownloadsBridge
{
    readonly Form form;
    readonly CoreWebView2 web;
    readonly string origin;
    readonly Action<string> log;

    public DownloadsBridge(Form form, CoreWebView2 web, string origin, Action<string> log)
    {
        this.form = form; this.web = web; this.origin = origin; this.log = log;
    }

    public void Attach()
    {
        web.AddScriptToExecuteOnDocumentCreatedAsync("window.mbDownloads=1;");
        web.WebMessageReceived += Received;
    }

    void Received(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source == null || e.Source.IndexOf(origin, StringComparison.OrdinalIgnoreCase) != 0) return;
        string raw;
        try { raw = e.TryGetWebMessageAsString(); } catch { return; }
        if (raw == null || raw.IndexOf("\"downloads\"", StringComparison.Ordinal) < 0) return;
        /* off the window's thread: reading files never freezes the window */
        System.Threading.ThreadPool.QueueUserWorkItem(_ => Find(raw));
    }

    void Find(string raw)
    {
        string s = Found.Answer(raw, log); if (s == null) return;
        Action go = () => { try { web.PostWebMessageAsJson(s); } catch { } };
        try { if (form.InvokeRequired) form.BeginInvoke(go); else go(); } catch { }
    }
}
