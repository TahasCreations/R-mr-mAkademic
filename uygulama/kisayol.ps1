# Tez Ofisi kisayolunu Masaustu ve Baslat menusune ekler (varsa yeniler).
$uyg = Split-Path -Parent $MyInvocation.MyCommand.Path
$kok = Split-Path -Parent $uyg
$sh = New-Object -ComObject WScript.Shell
$hedefler = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))
foreach ($p in $hedefler) {
  if (-not $p -or -not (Test-Path $p)) { continue }
  $l = $sh.CreateShortcut((Join-Path $p 'Tez Ofisi.lnk'))
  $l.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
  $l.Arguments = '"' + (Join-Path $uyg 'baslat.vbs') + '"'
  $l.WorkingDirectory = $kok
  $l.IconLocation = (Join-Path $uyg 'public\tez-ofisi.ico') + ',0'
  $l.Description = 'Tez Ofisi - EVREN destekli tez geri bildirim ekibi'
  $l.Save()
}
