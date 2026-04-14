$ErrorActionPreference = "Stop"

$paths = @(
  "packages/server/dist",
  "packages/shared/dist",
  "packages/plugin/dist",
  ".roblox-studio-mcp"
)

foreach ($path in $paths) {
  if (Test-Path $path) {
    Remove-Item -LiteralPath $path -Recurse -Force
  }
}
