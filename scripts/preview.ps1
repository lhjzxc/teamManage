$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeCandidates = @()
$installedNode = Get-Command node.exe -ErrorAction SilentlyContinue
if ($installedNode) { $runtimeCandidates += $installedNode.Source }
$codexRuntimeRoot = Join-Path $env:LOCALAPPDATA 'OpenAI\Codex\runtimes\cua_node'
if (Test-Path -LiteralPath $codexRuntimeRoot) {
  $runtimeCandidates += Get-ChildItem -LiteralPath $codexRuntimeRoot -Directory | ForEach-Object { Join-Path $_.FullName 'bin\node.exe' }
}
$selectedNode = $null
foreach ($candidate in $runtimeCandidates) {
  if (!(Test-Path -LiteralPath $candidate)) { continue }
  $version = & $candidate --version 2>$null
  if ($LASTEXITCODE -eq 0 -and $version -match '^v(2[2-9]|[3-9][0-9])\.') { $selectedNode = $candidate; break }
}
if (!$selectedNode) { throw '需要 Node.js >=22.13.0；请先配置 Node.js。' }
$env:PATH = (Split-Path -Parent $selectedNode) + ';' + $env:PATH
Push-Location -LiteralPath $projectRoot
try { & $selectedNode 'scripts/run-framework.mjs' dev --hostname 127.0.0.1 --port 5173 } finally { Pop-Location }
