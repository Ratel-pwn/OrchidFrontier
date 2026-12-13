using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("灵数奇缘 · 幽兰边境")]
[assembly: System.Reflection.AssemblyProduct("Orchid Frontier")]
[assembly: System.Reflection.AssemblyVersion("0.10.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("0.10.0.0")]

sealed class Orchid : Form {
    const string Host = "orchid-frontier.local";
    readonly WebView2 game = new WebView2();
    readonly string folder = AppDomain.CurrentDomain.BaseDirectory;
    readonly string verify;
    Rectangle oldBounds;
    FormWindowState oldState;

    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

    [STAThread] static void Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Orchid(args.Length == 1 && args[0]=="--verify" ?
            Path.Combine(Path.GetTempPath(),"Orchid.Verify") : null));
    }
    Orchid(string check) {
        verify=check;
        Text="灵数奇缘 · 幽兰边境  0.10";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(22,23,44);
        ClientSize=new Size(1280,720);
        MinimumSize=new Size(880,540);
        StartPosition=FormStartPosition.CenterScreen;
        if(verify!=null){
            StartPosition=FormStartPosition.Manual;
            Location=new Point(-8000,0);
            ShowInTaskbar=false;
            Directory.CreateDirectory(verify);
        } else WindowState=FormWindowState.Maximized;
        game.Dock=DockStyle.Fill;
        game.DefaultBackgroundColor=BackColor;
        Controls.Add(game);
        Shown+=StartGame;
    }
    void Fullscreen() {
        if(FormBorderStyle!=FormBorderStyle.None) {
            oldBounds=RestoreBounds;oldState=WindowState;
            var screen=Screen.FromControl(this);
            WindowState=FormWindowState.Normal;
            FormBorderStyle=FormBorderStyle.None;
            Bounds=screen.Bounds;
        } else {
            FormBorderStyle=FormBorderStyle.Sizable;
            Bounds=oldBounds;WindowState=oldState;
        }
    }
    async void StartGame(object sender,EventArgs a) {
        try {
            string data=Path.Combine(verify??Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OrchidFrontier","WebView");
            var env=await CoreWebView2Environment.CreateAsync(null,data);
            await game.EnsureCoreWebView2Async(env);
            var core=game.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.SetVirtualHostNameToFolderMapping(Host,Path.Combine(folder,"Game"),CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting+=(s,e)=>{if(!e.Uri.StartsWith("https://"+Host+"/")) e.Cancel=true;};
            core.NewWindowRequested+=(s,e)=>{
                e.Handled=true;
                if(e.Uri.StartsWith("https://luv-sense-digital.readthedocs.io/")) Process.Start(e.Uri);
            };
            core.WebMessageReceived+=(s,e)=>{
                if(e.Source.StartsWith("https://"+Host+"/")&&e.WebMessageAsJson=="\"fullscreen\"") Fullscreen();
            };
            var inspect=Array.IndexOf(Environment.GetCommandLineArgs(),"--gallery")>=0;
            core.Navigate("https://"+Host+"/index.html"+(inspect?"?gallery":""));
            game.Focus();
            if(verify!=null) await Verify(core);
        } catch(Exception e){
            if(verify!=null) File.WriteAllText(Path.Combine(verify,"status.txt"),e.ToString());
            else MessageBox.Show("无法启动游戏。请确认已安装 Microsoft Edge WebView2 运行时，并完整解压游戏文件。\n"+e.Message,Text);
            Environment.ExitCode=1;
            Close();
        }
    }
    async Task WaitFor(CoreWebView2 core,string code) {
        for(int i=0;i<120;i++){
            if(await core.ExecuteScriptAsync("Boolean("+code+")")=="true")return;
            await Task.Delay(200);
        }
        throw new Exception("Timeout: "+code);
    }
    async Task Verify(CoreWebView2 core) {
        await WaitFor(core,"document.querySelector('[data-action=start]')");
        var before=await core.ExecuteScriptAsync("document.querySelector('[data-action=start]').textContent");
        await core.ExecuteScriptAsync("document.querySelector('[data-action=start]').click()");
        await WaitFor(core,"document.querySelector('#hud:not([hidden]) #goal')?.textContent");
        await Task.Delay(1500);
        using(var stream=File.Create(Path.Combine(verify,"play.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
        var after=await core.ExecuteScriptAsync("document.querySelector('#goal').textContent");
        File.WriteAllText(Path.Combine(verify,"status.txt"),before+" "+after);
        Close();
    }
}
