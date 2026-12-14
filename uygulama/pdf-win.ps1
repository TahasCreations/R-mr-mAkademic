param(
  [ValidateSet("ocr", "render", "info")]
  [string]$Mode = "ocr",
  [string]$PdfPath = "",
  [string]$OutDir = "",
  [int]$StartPage = 1,
  [int]$EndPage = 0,
  [int]$Width = 1500,
  [string]$Lang = "tr"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
if (-not $PdfPath -and $env:TEZ_PDF_B64) {
  $PdfPath = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($env:TEZ_PDF_B64))
}
if (-not $OutDir -and $env:TEZ_OUT_B64) {
  $OutDir = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($env:TEZ_OUT_B64))
}
if (-not $PdfPath) { throw "PdfPath required" }

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
$asTaskAction = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'
})[0]

function AwaitOp($op, $type) {
  $m = $asTaskGeneric.MakeGenericMethod($type)
  $t = $m.Invoke($null, @($op))
  $t.Wait()
  return $t.Result
}

function AwaitAct($op) {
  $t = $asTaskAction.Invoke($null, @($op))
  $t.Wait()
}

$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.CreationCollisionOption, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Storage.FileAccessMode, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType=WindowsRuntime]
$null = [Windows.Data.Pdf.PdfPageRenderOptions, Windows.Data.Pdf, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapEncoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapPixelFormat, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime]

function SetRenderSize($page, $opts, $maxW) {
  $sz = $page.Size
  $w = [int]$maxW
  $h = if ($sz.Width -gt 0) { [int][Math]::Round($w * ($sz.Height / $sz.Width)) } else { $w }
  if ($h -gt 2400 -and $sz.Height -gt 0) {
    $opts.DestinationHeight = [uint32]2400
    $opts.DestinationWidth = [uint32][Math]::Max(1, [Math]::Round(2400 * ($sz.Width / $sz.Height)))
  } else {
    $opts.DestinationWidth = [uint32]$w
  }
}

try {
  $fullPath = [System.IO.Path]::GetFullPath($PdfPath)
  $file = AwaitOp ([Windows.Storage.StorageFile]::GetFileFromPathAsync($fullPath)) ([Windows.Storage.StorageFile])
  $pdf = AwaitOp ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
  $total = [int]$pdf.PageCount

  if ($Mode -eq "info") {
    @{ ok = $true; pageCount = $total } | ConvertTo-Json -Compress
    exit 0
  }

  $s = [Math]::Max(1, $StartPage)
  $e = if ($EndPage -le 0 -or $EndPage -gt $total) { $total } else { $EndPage }

  if ($Mode -eq "render") {
    if (-not $OutDir) { throw "OutDir required for render mode" }
    New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
    $outFolder = AwaitOp ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync([System.IO.Path]::GetFullPath($OutDir))) ([Windows.Storage.StorageFolder])
    $files = @()
    for ($p = $s; $p -le $e; $p++) {
      $page = $pdf.GetPage([uint32]($p - 1))
      $name = ("page-{0:D4}.jpg" -f $p)
      $outFile = AwaitOp ($outFolder.CreateFileAsync($name, [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
      $stream = AwaitOp ($outFile.OpenAsync([Windows.Storage.FileAccessMode]::ReadWrite)) ([Windows.Storage.Streams.IRandomAccessStream])
      try {
        $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
        SetRenderSize $page $opts $Width
        try { $opts.BitmapEncoderId = [Windows.Graphics.Imaging.BitmapEncoder]::JpegEncoderId } catch {}
        AwaitAct ($page.RenderToStreamAsync($stream, $opts))
      } finally {
        $stream.Dispose()
        $page.Dispose()
      }
      $files += @{ page = $p; path = (Join-Path $OutDir $name) }
    }
    @{ ok = $true; pageCount = $total; files = $files } | ConvertTo-Json -Compress -Depth 4
    exit 0
  }

  $ocr = $null
  if ($Lang -and $Lang -ne "auto") {
    try {
      $lObj = New-Object Windows.Globalization.Language($Lang)
      if ([Windows.Media.Ocr.OcrEngine]::IsLanguageSupported($lObj)) {
        $ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lObj)
      }
    } catch {}
  }
  if (-not $ocr) {
    $ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  }
  if (-not $ocr) {
    $avail = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
    if ($avail.Count -gt 0) {
      $ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($avail[0])
    }
  }
  if (-not $ocr) {
    @{ ok = $false; error = "No Windows OCR language pack found" } | ConvertTo-Json -Compress
    exit 0
  }

  $pages = @()
  for ($p = $s; $p -le $e; $p++) {
    $page = $null
    $ras = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
    $bmp = $null
    $ocrBmp = $null
    try {
      $page = $pdf.GetPage([uint32]($p - 1))
      $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
      SetRenderSize $page $opts $Width
      AwaitAct ($page.RenderToStreamAsync($ras, $opts))
      $ras.Seek(0)
      $dec = AwaitOp ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $bmp = AwaitOp ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      if ($bmp.BitmapPixelFormat -ne [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8) {
        $ocrBmp = [Windows.Graphics.Imaging.SoftwareBitmap]::Convert($bmp, [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8)
      } else {
        $ocrBmp = $bmp
      }
      $res = AwaitOp ($ocr.RecognizeAsync($ocrBmp)) ([Windows.Media.Ocr.OcrResult])
      $lines = @()
      foreach ($ln in $res.Lines) { $lines += $ln.Text }
      $pages += @{ page = $p; text = ($lines -join "`n") }
    } catch {
      $pages += @{ page = $p; text = "" }
    } finally {
      if ($ocrBmp -and ($ocrBmp -ne $bmp)) { $ocrBmp.Dispose() }
      if ($bmp) { $bmp.Dispose() }
      $ras.Dispose()
      if ($page) { $page.Dispose() }
    }
  }

  @{ ok = $true; pageCount = $total; lang = $ocr.RecognizerLanguage.LanguageTag; pages = $pages } | ConvertTo-Json -Compress -Depth 4
} catch {
  $err = $_.Exception
  while ($err.InnerException) { $err = $err.InnerException }
  @{ ok = $false; error = $err.Message } | ConvertTo-Json -Compress
  exit 1
}
