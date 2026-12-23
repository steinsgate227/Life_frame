param([switch]$Build)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $pnpmCommand = Get-Command pnpm.cmd -ErrorAction Stop
    if ($Build) { & $pnpmCommand.Source run build } else { & $pnpmCommand.Source run dev:web }
    if ($LASTEXITCODE -ne 0) { throw "Frontend command failed: $LASTEXITCODE" }
} finally { Pop-Location }
