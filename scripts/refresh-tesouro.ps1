# ============================================================
# MUNDO: refresh the Brazilian government yields from this PC.
# ------------------------------------------------------------
# The Tesouro Nacional open-data site blocks GitHub's servers, so this PC
# downloads the official Tesouro Direto rates, writes data-src/tesouro.json,
# and pushes it. The push triggers the GitHub publish, which uses that file.
# The same run also updates the ISM PMI history (data-src/ism.json).
#
# Run by the Windows scheduled task "MUNDO - Tesouro yields refresh"
# (weekdays 12:00 and 19:00). Safe to run by hand at any time.
# Log: %LOCALAPPDATA%\mundo\refresh-tesouro.log
# ============================================================
$ErrorActionPreference = 'Continue'
$repo = Split-Path $PSScriptRoot -Parent
$logDir = Join-Path $env:LOCALAPPDATA 'mundo'
New-Item -ItemType Directory -Force $logDir | Out-Null
$log = Join-Path $logDir 'refresh-tesouro.log'

function Write-Log($msg) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $msg" | Out-File $log -Append -Encoding utf8 }

Set-Location $repo
$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;$env:Path"
Write-Log '--- start'

# 1. Download the official data and write the snapshot
$out = & node scripts/fetch-fred.mjs --tesouro-only 2>&1
$out | ForEach-Object { Write-Log "    $_" }
if ($LASTEXITCODE -ne 0) { Write-Log 'FAILED: Tesouro download (site unreachable?). Nothing pushed.'; exit 1 }

# 2. Commit only those files, if they changed
& git add data-src/tesouro.json data-src/ism.json 2>&1 | Out-Null
& git diff --cached --quiet -- data-src/tesouro.json data-src/ism.json
if ($LASTEXITCODE -eq 0) { Write-Log 'No new Tesouro data since the last push.'; exit 0 }
& git commit -q -m 'data: Tesouro Direto yields + ISM history (PC refresh)' -- data-src/tesouro.json data-src/ism.json 2>&1 | ForEach-Object { Write-Log "    $_" }

# 3. Push (rebase first in case the repo moved on)
& git pull -q --rebase --autostash 2>&1 | ForEach-Object { Write-Log "    $_" }
& git push -q 2>&1 | ForEach-Object { Write-Log "    $_" }
if ($LASTEXITCODE -ne 0) { Write-Log 'FAILED: git push. The commit is saved locally and will go out with the next push.'; exit 1 }
Write-Log 'Pushed. GitHub will publish the update in about a minute.'
