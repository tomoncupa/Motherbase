/* ══════════════ SPEAK's four buttons, native ══════════════
   What a click on SPEAK's tray icon opens: today's takes, and SPEAK, FITNESS,
   OTHER and FREE SPEAK. It was a web page, so SPEAK kept a browser going all
   day for four buttons (Tom, 2026-12-28: "running like an actual EXE
   program"). It is drawn by Windows now, and the browser is started for a
   take (SpeakApp.cs). Compiled into SPEAK.exe.

   It looks like `#wid` in speak/index.html, from the same theme tokens. Its
   buttons press that page's own, so what a button does is still the page's. */

using System;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Markup;
using System.Windows.Media;

/* SPEAK.exe measures in plain pixels, and this window must not change that */
[assembly: DisableDpiAwareness]

class SpeakMini : Window
{
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);

    public const double WIDE = 300, HIGH = 282;      /* the page's own small size */
    TextBlock said;
    readonly Rows rows = new Rows();
    bool heard;

    /* `press` is given the button's place in the page, `full` opens the whole app */
    public SpeakMini(Action<string> press, Action full)
    {
        RenderOptions.SetClearTypeHint(this, ClearTypeHint.Enabled);
        Title = "SPEAK mini";
        ResizeMode = ResizeMode.NoResize; ShowInTaskbar = false; SizeToContent = SizeToContent.WidthAndHeight;
        WindowStartupLocation = WindowStartupLocation.Manual;
        UseLayoutRounding = true; SnapsToDevicePixels = true;
        Wear(press, full);

        PreviewKeyDown += (o, e) => { if (e.Key == Key.Escape) Hide(); };
        /* another theme picked since it was last up: drawn again in it */
        IsVisibleChanged += (o, e) => { if (!IsVisible) return; if (Look.Turned) { Wear(press, full); Bar(); } Count(); };
        SourceInitialized += (o, e) => Bar();
    }
    void Wear(Action<string> press, Action full)
    {
        Look.Load("link", "settings");
        Background = Look.Brush("--bg");
        FontFamily = Look.Body; FontSize = Look.Px("--f-3"); FontWeight = FontWeights.Medium;
        Resources = Styles();

        var top = new DockPanel { Height = 44 };
        var logo = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
        logo.Children.Add(Look.Spaced("SPE", FontSize, .18, Look.Brush("--text-1")));
        logo.Children.Add(Look.Spaced("AK", FontSize, .18, Look.Brush("--accent")));
        DockPanel.SetDock(logo, Dock.Left); top.Children.Add(logo);
        var set = Bare("Settings", Look.Icon("settings", 18, Look.Brush("--text-muted")), () => press("#widSet"));
        var all = Bare("Open the full app", Look.Icon("link", 18, Look.Brush("--text-muted")), full);
        DockPanel.SetDock(set, Dock.Right); DockPanel.SetDock(all, Dock.Right);
        top.Children.Add(set); top.Children.Add(all);
        said = new TextBlock { Foreground = Look.Brush("--text-muted"), TextDecorations = TextDecorations.Underline, TextTrimming = TextTrimming.CharacterEllipsis };
        var takes = Bare("Today's takes", said, () => press("#widSub"));
        takes.Width = double.NaN; takes.HorizontalAlignment = HorizontalAlignment.Right;
        top.Children.Add(takes);

        var col = new StackPanel { Width = WIDE - 32, VerticalAlignment = VerticalAlignment.Center };
        col.Children.Add(top);
        string[,] go = { { "SPEAK", "topics" }, { "FITNESS", "fitness" }, { "OTHER", "other" }, { "FREE SPEAK", "free" } };
        for (int i = 0; i < 4; i++)
        {
            string d = go[i, 1];
            Brush ink = Look.Brush(i == 0 ? "--accent" : "--text-2");
            var b = new Button { Style = (Style)Resources["big"], Height = 44, Margin = new Thickness(0, i == 0 ? 12 : 8, 0, 0), Content = Look.Spaced(go[i, 0], Look.Px("--f-1"), .08, ink) };
            if (i == 0) b.BorderBrush = ink;
            AutomationProperties.SetName(b, go[i, 0]);
            b.Click += (o, e) => press("#wid [data-d=\"" + d + "\"]");
            col.Children.Add(b);
        }
        Content = new Grid { Width = WIDE, Height = HIGH, Children = { col } };
    }

    Button Bare(string says, object what, Action go)
    {
        var b = new Button { Style = (Style)Resources["bare"], Content = what, Width = 32, Height = 44, ToolTip = says };
        AutomationProperties.SetName(b, says);
        b.Click += (o, e) => go();
        return b;
    }

    static ResourceDictionary Styles()
    {
        string x = @"<ResourceDictionary xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' xmlns:x='http://schemas.microsoft.com/winfx/2006/xaml'>
  <Style x:Key='ring'><Setter Property='Control.Template'><Setter.Value><ControlTemplate><Rectangle Stroke='ACCENT' StrokeThickness='1' RadiusX='RAD' RadiusY='RAD' Margin='-3'/></ControlTemplate></Setter.Value></Setter></Style>
  <Style x:Key='bare' TargetType='Button'>
    <Setter Property='Cursor' Value='Hand'/><Setter Property='FocusVisualStyle' Value='{StaticResource ring}'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Border x:Name='b' Background='Transparent' CornerRadius='RAD'><ContentPresenter HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
      <ControlTemplate.Triggers><Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='Background' Value='SURF2'/></Trigger></ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
  <Style x:Key='big' TargetType='Button'>
    <Setter Property='Cursor' Value='Hand'/><Setter Property='FocusVisualStyle' Value='{StaticResource ring}'/><Setter Property='BorderBrush' Value='LINE'/>
    <Setter Property='Template'><Setter.Value><ControlTemplate TargetType='Button'>
      <Border x:Name='b' Background='SURF2' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='1' CornerRadius='RAD'><ContentPresenter HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
      <ControlTemplate.Triggers>
        <Trigger Property='IsMouseOver' Value='True'><Setter TargetName='b' Property='BorderBrush' Value='ACCENT'/></Trigger>
        <Trigger Property='IsPressed' Value='True'><Setter TargetName='b' Property='Background' Value='SURF1'/></Trigger>
      </ControlTemplate.Triggers>
    </ControlTemplate></Setter.Value></Setter>
  </Style>
</ResourceDictionary>";
        return (ResourceDictionary)XamlReader.Parse(x.Replace("SURF2", Look.Token("--surface-2")).Replace("SURF1", Look.Token("--surface-1"))
            .Replace("ACCENT", Look.Token("--accent")).Replace("LINE", Look.Token("--border")).Replace("'RAD'", "'" + Look.Px("--radius-md").ToString(CultureInfo.InvariantCulture) + "'"));
    }

    /* the same count the page makes. Windows says when a row changed; while
       this is hidden nobody counts */
    void Count()
    {
        int n = Takes(rows, DateTime.Now);
        said.Text = n > 0 ? n + (n == 1 ? " take today" : " takes today") : n == 0 ? "No takes today" : "Today's takes";
        if (heard || n < 0) return;
        heard = true;
        try { rows.Changed(t => { if (t == null || t.Contains("take")) Dispatcher.BeginInvoke(new Action(() => { if (IsVisible) Count(); })); }); }
        catch (Exception x) { Native.Log(x.Message); }
    }
    /* how many takes that day has; -1 when Store.exe's copy is not there */
    public static int Takes(Rows r, DateTime day)
    {
        try { return r.Open() ? int.Parse(r.One("select count(*) from rows where type = 'take' and deleted = 0 and date = '" + day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "'")) : -1; }
        catch (Exception x) { Native.Log(x.Message); return -1; }
    }

    /* Windows' own title bar, which drags it, in the page's colours */
    void Bar()
    {
        IntPtr h = new WindowInteropHelper(this).Handle;
        int on = Look.Light ? 0 : 1, bg = Ref("--bg"), ink = Ref("--text-muted");
        try { DwmSetWindowAttribute(h, 20, ref on, 4); DwmSetWindowAttribute(h, 35, ref bg, 4); DwmSetWindowAttribute(h, 34, ref bg, 4); DwmSetWindowAttribute(h, 36, ref ink, 4); }
        catch (DllNotFoundException) { }
    }
    static int Ref(string k) { Color c = Look.Colour(k); return c.R | (c.G << 8) | (c.B << 16); }

    /* the X puts it away; SPEAK is still in the tray */
    protected override void OnClosing(System.ComponentModel.CancelEventArgs e) { e.Cancel = true; Hide(); }
}
