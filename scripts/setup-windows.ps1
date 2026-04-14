$ErrorActionPreference = "Stop"

Write-Host "Installing workspace dependencies..." -ForegroundColor Cyan
npm install

Write-Host "Building shared package, plugin bundle, and server..." -ForegroundColor Cyan
npm run build

Write-Host "Installing Roblox Studio plugin into LocalAppData..." -ForegroundColor Cyan
npm run install:plugin --workspace @roblox-studio-mcp/plugin

Write-Host ""
Write-Host "Setup complete." -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Green
Write-Host "  1. Start the MCP server: npm run dev:server"
Write-Host "  2. Restart Roblox Studio if it was already open."
Write-Host "  3. Copy examples/.vscode/mcp.example.json to .vscode/mcp.json if you want workspace-local VS Code config."
