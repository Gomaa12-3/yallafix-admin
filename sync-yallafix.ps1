# Pushes the admin app to Gomaa12-3/yallafix-admin, then copies the committed files
# into the admin-app/ folder on main of HaneenAyman23/YallaFix (the team project).
# Run from the yallafix-admin folder after committing:
#   git sync
# (or: powershell -ExecutionPolicy Bypass -File .\sync-yallafix.ps1)

$admin = $PSScriptRoot
$repo = Join-Path (Split-Path $admin -Parent) 'YallaFix-main'
$target = Join-Path $repo 'admin-app'
$tarFile = Join-Path $env:TEMP 'admin-app.tar'
# Always Windows' own tar. When this runs through "git sync", Git puts its own tar first,
# and that one cannot read paths like C:\..., which would leave the folder empty.
$tarExe = Join-Path $env:SystemRoot 'System32\tar.exe'

function Stop-Sync([string]$message) {
  Write-Host $message -ForegroundColor Red
  exit 1
}

# 0. Only committed work is copied: warn about anything not committed yet.
if (git -C $admin status --porcelain) {
  Write-Host 'You have changes that are not committed. Only committed work will be copied.' -ForegroundColor Yellow
}

# 1. Push to Gomaa12-3/yallafix-admin.
git -C $admin push origin main
if ($LASTEXITCODE -ne 0) { Stop-Sync 'Push to yallafix-admin failed.' }

# 2. Get (or update) a separate copy of the team project next to this folder
#    (the same copy the provider app's sync uses).
if (-not (Test-Path $repo)) {
  git clone https://github.com/HaneenAyman23/YallaFix.git $repo
  if ($LASTEXITCODE -ne 0) { Stop-Sync 'Could not download YallaFix.' }
}
git -C $repo checkout main
git -C $repo pull --rebase origin main
if ($LASTEXITCODE -ne 0) { Stop-Sync 'Could not update YallaFix main.' }

# 3. Export the committed files (node_modules, dist and .env are never included).
git -C $admin archive --format=tar -o $tarFile HEAD
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tarFile)) { Stop-Sync 'Could not export the project files.' }

# 4. Replace admin-app/ with them.
if (Test-Path $target) { Remove-Item $target -Recurse -Force }
New-Item -ItemType Directory $target | Out-Null
& $tarExe -xf $tarFile -C $target
$tarExit = $LASTEXITCODE
Remove-Item $tarFile -ErrorAction SilentlyContinue
if (Test-Path (Join-Path $target '.github')) { Remove-Item (Join-Path $target '.github') -Recurse -Force }

# 5. Safety check: never send an empty or broken folder. If the copy failed, undo it here.
$copied = (Test-Path (Join-Path $target 'package.json')) -and (Test-Path (Join-Path $target 'src'))
if ($tarExit -ne 0 -or -not $copied) {
  git -C $repo checkout -- admin-app 2>$null
  git -C $repo clean -fdq -- admin-app
  Stop-Sync 'The files were not copied correctly, so nothing was sent to YallaFix.'
}

# 6. Commit and push to the team project only if something changed.
git -C $repo add -A admin-app
git -C $repo diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host 'YallaFix/admin-app is already up to date.' -ForegroundColor Green; exit 0 }
$message = git -C $admin log -1 --pretty=%s
git -C $repo commit -m "admin-app: $message"
git -C $repo push origin main
if ($LASTEXITCODE -ne 0) { Stop-Sync 'Push to YallaFix failed.' }
Write-Host 'Done: https://github.com/Gomaa12-3/yallafix-admin and https://github.com/HaneenAyman23/YallaFix/tree/main/admin-app' -ForegroundColor Green
