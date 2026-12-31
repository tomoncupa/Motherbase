/* ══════════════ WHAT IS IN DOWNLOADS ══════════════
   The looking itself, asked by a web page through Downloads.cs and by a page
   drawn natively through Page.cs. It reads only what Downloads.cs says it may. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

static class Found
{
    [DllImport("shell32.dll")]
    static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid id, uint flags, IntPtr token, out IntPtr path);
    static readonly Guid FOLDERID_Downloads = new Guid("374DE290-123F-4565-9164-39C4925E467B");

    const long MOST = 25L * 1024 * 1024;
    static readonly string[] KINDS = { ".pdf", ".xlsx", ".xls", ".csv", ".tsv", ".txt" };

    /* Downloads can be moved off C:, so ask Windows where it is. */
    public static string Folder()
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

    /* a file saved from a page lands here, beside any of the same name rather than over it */
    public static string Save(string name, byte[] what)
    {
        foreach (char c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '-'); string dir = Folder(), at = Path.Combine(dir, name); Directory.CreateDirectory(dir);
        for (int i = 1; File.Exists(at); i++) at = Path.Combine(dir, Path.GetFileNameWithoutExtension(name) + " (" + i + ")" + Path.GetExtension(name)); File.WriteAllBytes(at, what); return at;
    }

    /* what the page asked for, answered as the page reads it. Null: it asked for something else. */
    public static string Answer(string raw, Action<string> log)
    {
        var json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue }; Dictionary<string, object> m;
        try { m = json.DeserializeObject(raw) as Dictionary<string, object>; } catch { return null; }
        if (m == null || Str(m, "mb") != "downloads" || Str(m, "op") != "find") return null;
        string id = Str(m, "id"); object wantObj; m.TryGetValue("want", out wantObj); var want = wantObj as object[];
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
        return json.Serialize(reply);
    }

    static string Str(Dictionary<string, object> m, string k)
    {
        object v;
        return m.TryGetValue(k, out v) && v != null ? v.ToString() : "";
    }
}
