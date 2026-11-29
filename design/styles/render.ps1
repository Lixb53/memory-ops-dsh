$ErrorActionPreference = 'Stop'
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$root = "G:\memory-ops-dsh\design\styles"
$shotDir = Join-Path $root 'shots'
$prof = Join-Path (Get-Location) '.tmp\chrome-prof'
New-Item -ItemType Directory -Force -Path $shotDir | Out-Null
New-Item -ItemType Directory -Force -Path $prof | Out-Null
$files = @('01-catalog', '02-terminal', '03-ledger', '04-editorial', '05-cards', '06-nocturne')
foreach ($f in $files) {
  $png = Join-Path $shotDir "$f.png"
  $url = "file:///G:/memory-ops-dsh/design/styles/$f.html"
  $args = @(
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1440,960', '--virtual-time-budget=3000',
    "--user-data-dir=$prof", "--screenshot=$png", $url
  )
  $p = Start-Process -FilePath $chrome -ArgumentList $args -NoNewWindow -Wait -PassThru `
    -RedirectStandardOutput ".tmp\chrome-out.txt" -RedirectStandardError ".tmp\chrome-err.txt"
  if (Test-Path $png) {
    "OK   $f  $((Get-Item $png).Length) bytes"
  } else {
    "FAIL $f  exit=$($p.ExitCode)"
    Get-Content ".tmp\chrome-err.txt" -ErrorAction SilentlyContinue | Select-Object -Last 3
  }
}
