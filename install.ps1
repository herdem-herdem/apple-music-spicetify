# Apple Music Spicetify installer (Windows). No administrator rights needed.
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
#   Light scheme:  $env:SCHEME = 'light'   before running
#   Dry run:       $env:DRY_RUN = '1'      before running (only prints actions)
$ErrorActionPreference = 'Stop'

$Scheme = if ($env:SCHEME) { $env:SCHEME } else { 'dark' }
$DryRun = $env:DRY_RUN -eq '1'
$Src = Join-Path $PSScriptRoot 'AppleMusic'
$Files = 'color.ini', 'user.css', 'theme.js'

function Stop-Install([string]$Message) {
    Write-Host "Error: $Message" -ForegroundColor Red
    exit 1
}

if ('dark', 'light' -notcontains $Scheme) { Stop-Install 'SCHEME must be dark or light' }

if (-not (Get-Command spicetify -ErrorAction SilentlyContinue)) {
    Stop-Install 'spicetify not found. Install it first: https://spicetify.app'
}

foreach ($f in $Files) {
    if (-not (Test-Path -LiteralPath (Join-Path $Src $f) -PathType Leaf)) {
        Stop-Install "missing file: $(Join-Path $Src $f)"
    }
}

$UserData = "$(spicetify path userdata)".Trim()
if ($LASTEXITCODE -ne 0 -or -not $UserData -or -not (Test-Path -LiteralPath $UserData -PathType Container)) {
    Stop-Install "Spicetify folder not found: $UserData"
}
$Dest = Join-Path (Join-Path $UserData 'Themes') 'AppleMusic'
$Old = Join-Path (Join-Path $UserData 'Themes') 'Melodia'  # name used by earlier versions
$Backup = Join-Path $UserData ('AppleMusic-backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))

function Show-OldThemeNote {
    if (Test-Path -LiteralPath $Old -PathType Container) {
        Write-Host "Note: this theme used to be called Melodia. The old copy was left in place: $Old"
        Write-Host 'You can delete that folder if you no longer need it.'
    }
}

function Copy-ThemeFile([string]$From, [string]$ToDir) {
    if ($DryRun) {
        Write-Host "[dry run] copy $From -> $ToDir"
        return
    }
    New-Item -ItemType Directory -Force -Path $ToDir | Out-Null
    Copy-Item -LiteralPath $From -Destination $ToDir -Force
}

Write-Host "Theme folder: $Dest"
foreach ($f in $Files) {
    $new = Join-Path $Src $f
    $old = Join-Path $Dest $f
    # Keep a copy of any file that is about to be replaced by a different one.
    if ((Test-Path -LiteralPath $old -PathType Leaf) -and
        (Get-FileHash -LiteralPath $old).Hash -ne (Get-FileHash -LiteralPath $new).Hash) {
        Copy-ThemeFile $old $Backup
    }
    Copy-ThemeFile $new $Dest
}

$ConfigArgs = 'config', 'current_theme', 'AppleMusic', 'color_scheme', $Scheme,
    'inject_css', '1', 'replace_colors', '1', 'inject_theme_js', '1'

if ($DryRun) {
    Write-Host "[dry run] spicetify $($ConfigArgs -join ' ')"
    Write-Host '[dry run] spicetify apply'
    Write-Host 'Dry run finished, nothing was changed.'
    Show-OldThemeNote
    exit 0
}

& spicetify @ConfigArgs
if ($LASTEXITCODE -ne 0) { Stop-Install "'spicetify config' failed" }

& spicetify apply
if ($LASTEXITCODE -ne 0) {
    Write-Host 'The files are in place, but "spicetify apply" failed. Try one of these:' -ForegroundColor Yellow
    Write-Host '  First time using Spicetify:  spicetify backup apply'
    Write-Host '  After a Spotify update:      spicetify restore backup apply'
    exit 1
}

Write-Host "Apple Music Spicetify ($Scheme) is installed."
Show-OldThemeNote
