' Tez Ofisi baslatici: sunucuyu gizli calistirir, paneli uygulama penceresinde acar.
Option Explicit
Dim sh, fso, dir, port, url, cfg, txt, m, i, ok

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir

' Port: config.json icinden oku (yoksa 3737)
port = "3737"
cfg = dir & "\config.json"
' Ilk kurulum: anahtarsiz ayar dosyasi olusturulur; anahtar panelin Kurulum ekranindan girilir
If Not fso.FileExists(cfg) And fso.FileExists(dir & "\config.ornek.json") Then fso.CopyFile dir & "\config.ornek.json", cfg
If fso.FileExists(cfg) Then
  txt = fso.OpenTextFile(cfg, 1).ReadAll
  Set m = New RegExp
  m.Pattern = """port""\s*:\s*(\d+)"
  If m.Test(txt) Then port = m.Execute(txt)(0).SubMatches(0)
End If
url = "http://localhost:" & port

Function Calisiyor()
  Dim x
  Calisiyor = False
  On Error Resume Next
  Set x = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  x.setTimeouts 1000, 1000, 1000, 1000
  x.Open "GET", "http://127.0.0.1:" & port & "/api/durum", False
  x.Send
  If Err.Number = 0 Then
    If x.Status = 200 Then Calisiyor = True
  End If
  On Error GoTo 0
End Function

If Not Calisiyor() Then
  ' Node.js kurulu mu?
  If sh.Run("cmd /c where node >nul 2>nul", 0, True) <> 0 Then
    MsgBox "Node.js bulunamadi." & vbCrLf & "https://nodejs.org adresinden LTS surumunu kurup tekrar deneyin.", 16, "Tez Ofisi"
    WScript.Quit
  End If
  If Not fso.FolderExists(dir & "\calisma") Then fso.CreateFolder dir & "\calisma"
  ' GitHub'daki yeni surumu sessizce cek (git deposu degilse ya da internet yoksa atlar)
  If fso.FolderExists(dir & "\.git") Then sh.Run "cmd /c node guncelleme.js >> ""calisma\guncelleme.log"" 2>&1", 0, True
  sh.Environment("PROCESS")("TEZ_NO_BROWSER") = "1"
  sh.Run "cmd /c node server.js > ""calisma\sunucu.log"" 2>&1", 0, False
  ok = False
  For i = 1 To 40
    WScript.Sleep 250
    If Calisiyor() Then
      ok = True
      Exit For
    End If
  Next
  If Not ok Then
    MsgBox "Tez Ofisi baslatilamadi. Ayrinti: calisma\sunucu.log", 16, "Tez Ofisi"
    sh.Run "notepad """ & dir & "\calisma\sunucu.log""", 1, False
    WScript.Quit
  End If
End If

' Paneli uygulama penceresinde ac: once Edge, sonra Chrome, olmazsa varsayilan tarayici
On Error Resume Next
Err.Clear
sh.Run "msedge --app=" & url & " --window-size=1500,900", 1, False
If Err.Number <> 0 Then
  Err.Clear
  sh.Run "chrome --app=" & url & " --window-size=1500,900", 1, False
  If Err.Number <> 0 Then
    Err.Clear
    sh.Run url, 1, False
  End If
End If
On Error GoTo 0
