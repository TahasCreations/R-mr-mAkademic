# Tez Ofisi kisayollarini Masaustu ve Baslat menusune ekler.
$d = Split-Path -Parent $MyInvocation.MyCommand.Path
$sh = New-Object -ComObject WScript.Shell
$hedefler = @([Environment]::GetFolderPath('Desktop'), (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'))
foreach ($p in $hedefler) {
  $l = $sh.CreateShortcut((Join-Path $p 'Tez Ofisi.lnk'))
  $l.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
  $l.Arguments = '"' + (Join-Path $d 'Tez Ofisi.vbs') + '"'
  $l.WorkingDirectory = $d
  $l.IconLocation = (Join-Path $d 'public\tez-ofisi.ico') + ',0'
  $l.Description = 'Tez Ofisi - EVREN destekli tez ekibi'
  $l.Save()
  Write-Host ('Kisayol olusturuldu: ' + $p)
}
Write-Host ''
Write-Host 'Tamam. Masaustundeki veya Baslat menusundeki "Tez Ofisi" simgesiyle acabilirsiniz.'
