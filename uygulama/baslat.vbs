' Tez Ofisi baslaticisi: sunucuyu gizli calistirir, paneli uygulama penceresinde acar.
' Kurulum klasoru = bu dosyanin bir ust klasoru (config.json ve calisma\ orada durur).
Option Explicit
Dim sh, fso, uyg, kok, port, url, cfg, txt, m, i, ok

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
uyg = fso.GetParentFolderName(WScript.ScriptFullName)
kok = fso.GetParentFolderName(uyg)
sh.CurrentDirectory = kok

' Ilk kurulum: anahtarsiz ayar dosyasi olusturulur; anahtar panelin Kurulum ekranindan girilir
cfg = kok & "\config.json"
If Not fso.FileExists(cfg) And fso.FileExists(uyg & "\config.ornek.json") Then fso.CopyFile uyg & "\config.ornek.json", cfg
port = "3737"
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
  If sh.Run("cmd /c where node >nul 2>nul", 0, True) <> 0 Then
    MsgBox "Node.js bulunamadi." & vbCrLf & "Kurulum klasorundeki 'Tez Ofisi.bat' dosyasini calistirin; Node.js'i sizin icin kurabilir.", 16, "Tez Ofisi"
    WScript.Quit
  End If
  If Not fso.FolderExists(kok & "\calisma") Then fso.CreateFolder kok & "\calisma"
  ' Yeni surumu sessizce al (internet yoksa atlar). Kullanici verisine dokunmaz.
  sh.Run "cmd /c node ""uygulama\guncelleme.js"" >> ""calisma\guncelleme.log"" 2>&1", 0, True
  sh.Environment("PROCESS")("TEZ_NO_BROWSER") = "1"
  sh.Run "cmd /c node ""uygulama\server.js"" > ""calisma\sunucu.log"" 2>&1", 0, False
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
    sh.Run "notepad """ & kok & "\calisma\sunucu.log""", 1, False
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
