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
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

class DownloadsBridge
{
    [DllImport("shell32.dll")]
    static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid id, uint flags, IntPtr token, out IntPtr path);
    static readonly Guid FOLDERID_Downloads = new Guid("374DE290-123F-4565-9164-39C4925E467B");

    const long MOST = 25L * 1024 * 1024;
    static readonly string[] KINDS = { ".pdf", ".xlsx", ".xls", ".csv", ".tsv", ".txt" };

    readonly Form form;
    readonly CoreWebView2 web;
    readonly string origin;
    readonly Action<string> log;
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };

    public DownloadsBridge(Form form, CoreWebView2 web, string origin, Action<string> log)
    {
        this.form = form; this.web = web; this.origin = origin; this.log = log;
    }

    public void Attach()
    {
        web.AddScriptToExecuteOnDocumentCreatedAsync("window.mbDownloads=1;");
        web.WebMessageReceived += Received;
    }

    /* Downloads can be moved off C:, so ask Windows where it is. */
    static string Folder()
    {
        IntPtr p;
        try
        {
            if (SHGetKnownFolderPath(FOLDERID_Downloads, 0, IntPtr.Zero, out p) == 0)
            {
                string s = Marshal.PtrToStringUni(p);
                Marshal.FreeCoTaskMem(p);
                if (!string.IsNullOrEmpty(s) && Directory.Exists(s)) return s;
            }
        }
        catch { }
        return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
    }

    void Received(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source == null || e.Source.IndexOf(origin, StringComparison.OrdinalIgnoreCase) != 0) return;
        string raw;
        try { raw = e.TryGetWebMessageAsString(); } catch { return; }
        if (raw == null || raw.IndexOf("\"downloads\"", StringComparison.Ordinal) < 0) return;
        Dictionary<string, object> m;
        try { m = json.DeserializeObject(raw) as Dictionary<string, object>; } catch { return; }
        if (m == null || Str(m, "mb") != "downloads" || Str(m, "op") != "find") return;
        string id = Str(m, "id");
        object wantObj;
        m.TryGetValue("want", out wantObj);
        /* off the window's thread: reading files never freezes the window */
        System.Threading.ThreadPool.QueueUserWorkItem(_ => Find(id, wantObj as object[]));
    }

    void Find(string id, object[] want)
    {
        var reply = new Dictionary<string, object> { { "mb", "downloads" }, { "op", "found" }, { "id", id } };
        var files = new List<object>();
        try
        {
            string dir = Folder();
            reply["dir"] = dir;
            FileInfo[] all = new DirectoryInfo(dir).GetFiles()
                .Where(f => KINDS.Contains(f.Extension.ToLowerInvariant()) && f.Length > 0 && f.Length <= MOST)
                .OrderByDescending(f => f.LastWriteTimeUtc).ToArray();
            foreach (object w in want ?? new object[0])
            {
                var d = w as Dictionary<string, object>;
                if (d == null) continue;
                Regex re;
                try { re = new Regex(Str(d, "re"), RegexOptions.IgnoreCase, TimeSpan.FromMilliseconds(200)); }
                catch { continue; }
                int n = 1;
                object no;
                if (d.TryGetValue("n", out no) && no is int) n = Math.Max(1, Math.Min(5, (int)no));
                foreach (FileInfo f in all.Where(f => re.IsMatch(f.Name)).Take(n))
                {
                    files.Add(new Dictionary<string, object> {
                        { "want", Str(d, "id") }, { "name", f.Name }, { "size", f.Length },
                        { "t", (long)(f.LastWriteTimeUtc - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds },
                        { "b64", Convert.ToBase64String(File.ReadAllBytes(f.FullName)) },
                    });
                }
            }
            log("downloads: " + files.Count + " file(s) found");
        }
        catch (Exception x) { reply["err"] = x.Message; log("downloads: failed, " + x.Message); }
        reply["files"] = files;
        string s = json.Serialize(reply);
        Action go = () => { try { web.PostWebMessageAsJson(s); } catch { } };
        try { if (form.InvokeRequired) form.BeginInvoke(go); else go(); } catch { }
    }

    static string Str(Dictionary<string, object> m, string k)
    {
        object v;
        return m.TryGetValue(k, out v) && v != null ? v.ToString() : "";
    }
}
