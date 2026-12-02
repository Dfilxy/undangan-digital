$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$runtime = if ($env:VOW_DATA_ROOT) { $env:VOW_DATA_ROOT } else { 'C:/laragon/data/vow-studio' }
$env:VOW_STUDIO_RUNTIME = $runtime.Replace('\', '/')
$apache = 'C:/laragon/bin/apache/httpd-2.4.54-win64-VS16'
$config = (Join-Path $PSScriptRoot 'httpd.conf').Replace('\', '/')
if (!(Test-Path (Join-Path $workspace '.next/BUILD_ID'))) { throw 'Jalankan npm run build terlebih dahulu.' }
if (!(Test-Path (Join-Path $runtime 'mysql.json')) -and !$env:MYSQL_USER) { throw 'Jalankan npm run setup:mysql terlebih dahulu.' }
New-Item -ItemType Directory -Force -Path $runtime | Out-Null
$running = Get-NetTCPConnection -State Listen -LocalPort 8000,8001 -ErrorAction SilentlyContinue
if ($running | Where-Object { ($_.LocalPort -eq 8000 -and $_.LocalAddress -in '::','::1') -or $_.LocalPort -eq 8001 }) {
    throw 'Port internal 8001 atau port IPv6 8000 sudah dipakai. Periksa apakah Vow Studio sudah berjalan.'
}
& "$apache/bin/httpd.exe" -d $apache -f $config -t
if ($LASTEXITCODE -ne 0) { throw 'Konfigurasi Apache tidak valid.' }
$backend = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList 'node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 8001' -WorkingDirectory $workspace -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime/next-output.log" -RedirectStandardError "$runtime/next-error.log"
$proxy = $null
try {
    $proxy = Start-Process -FilePath "$apache/bin/httpd.exe" -ArgumentList ('-d "' + $apache + '" -f "' + $config + '"') -WorkingDirectory $workspace -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime/apache-output.log" -RedirectStandardError "$runtime/apache-startup.log"
    curl.exe -6 --noproxy '*' --retry 4 --retry-connrefused --retry-delay 1 --max-time 5 -fsS 'http://[::1]:8000/' -o NUL
    if ($LASTEXITCODE -ne 0) { throw "Vow Studio belum merespons. Periksa log di $runtime." }
    Write-Output "Vow Studio berjalan di http://[::1]:8000/ (Next.js $($backend.Id), Apache $($proxy.Id))."
} catch {
    if ($proxy -and !$proxy.HasExited) { Stop-Process -InputObject $proxy -ErrorAction SilentlyContinue }
    if (!$backend.HasExited) { Stop-Process -InputObject $backend -ErrorAction SilentlyContinue }
    throw
}
