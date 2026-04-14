# Roblox Studio MCP

Open-source Roblox Studio MCP server plus Roblox Studio plugin for safe, fast inspection and editing of a live Studio session.

This repo is built around one idea: a Roblox MCP server should feel boring to install and trustworthy to use. The server is TypeScript/Node.js, the Studio bridge is a Luau plugin, and both sides share one typed protocol and one tool catalog so they stay in sync.

## Why this repo exists

Most community Roblox MCP experiments are promising, but they usually break down in one of four places:

1. Setup is too fragile.
2. Studio reconnection is unreliable.
3. Tool naming is inconsistent or generic.
4. Safety is bolted on after the fact.

This project is opinionated about fixing those problems.

## Architecture

- `packages/shared`: shared protocol, tool schemas, tool metadata, and Roblox-aware JSON value encoding.
- `packages/server`: HTTP MCP server, plugin session broker, local file search/tree services, safety policy, audit log, and health/status/diagnostics endpoints.
- `packages/plugin`: Roblox Studio plugin written in Luau, bundled into one installable file for Windows.
- `examples`: Codex/VS Code examples, prompts, and starter config files.

### Runtime flow

1. The Node server starts locally and exposes:
   - MCP over HTTP at `/mcp`
   - plugin endpoints under `/plugin/*`
   - status endpoints at `/health`, `/status`, and `/diagnostics`
2. The Roblox Studio plugin registers with the local server.
3. The plugin sends heartbeats and long-polls for commands.
4. MCP tool calls are validated on the server, checked against safety policy, and then either:
   - run locally on the server for file/class info, or
   - dispatched to the connected Studio plugin for live DataModel work.

### Why HTTP first

HTTP keeps Studio connectivity and MCP connectivity independent. That gives us:

- easy local debugging with browser or curl
- explicit health/status endpoints
- cleaner reconnect logic
- a straight path to adding stdio later without changing the tool core

## Repo layout

```text
packages/
  shared/   Shared protocol, schemas, class info, and tool catalog
  server/   MCP HTTP server, safety policy, file services, session broker
  plugin/   Luau plugin source, bundler, and Windows installer
examples/
  .vscode/mcp.example.json
  codex.config.example.toml
  roblox-studio-mcp.config.example.json
  prompts/codex-prompts.md
scripts/
  setup-windows.ps1
  clean.ps1
```

## What is implemented now

### Shared foundation

- typed shared plugin/server protocol
- version compatibility handshake
- shared tool catalog with structured Zod validation
- Roblox-aware value serialization for common Studio types like `Color3`, `UDim2`, `Vector2`, `Vector3`, `Enum`, and sequences

### Server

- Express-based HTTP server
- MCP HTTP route at `/mcp`
- plugin register, heartbeat, poll, and command-result endpoints
- `/health`, `/status`, `/diagnostics`
- in-memory plugin session broker with long-poll command dispatch
- explicit read-only mode
- dangerous tool denylist by default
- destructive confirmation enforcement
- rate limiting
- audit log output at `.roblox-studio-mcp/audit-log.jsonl`
- local file tree and search services for Rojo-style projects

### Roblox Studio plugin

- bundled one-file local plugin install for Windows
- auto-register, heartbeat, and long-poll reconnect loop
- live status dock widget inside Studio
- runtime log capture
- instance resolution by path or session id cache
- UI scaffolding helpers as the standout feature area

### Tool coverage in v1

- Project/hierarchy: implemented
- Editing/object creation: implemented
- UI tools: implemented
- Script tools: implemented
- Attributes/tags: implemented
- Execution/testing: implemented with an honest caveat

`start_playtest` and `stop_playtest` are present, but Studio does not expose stable automation hooks across builds. In v1 they return a structured unsupported response instead of pretending to work unreliably.

## Planned next

- import UI from JSON spec
- export selected UI tree to JSON
- remote inspection tools
- remote reference search in scripts
- batch rename beyond UI-only naming cleanup
- reusable prefab/template registry
- richer token system for colors, spacing, radius, and typography
- optional stdio transport sharing the same tool core
- deeper playtest automation if/when Studio exposes stable APIs

## Windows quickstart

### Requirements

- Node.js 20.18+ or newer
- Roblox Studio
- PowerShell

### One-command setup

From the repo root:

```powershell
npm run setup:windows
```

That does three things:

1. installs dependencies
2. builds the shared package, server, and plugin bundle
3. installs the plugin to `%LOCALAPPDATA%\Roblox\Plugins\RobloxStudioMcp.lua`

### Start the local server

```powershell
npm run dev:server
```

Or use the built server:

```powershell
npm run start
```

### Rebuild the plugin during development

```powershell
npm run dev:plugin
```

### Reinstall the plugin after changes

```powershell
npm run install:plugin
```

## Optional local config

Create `roblox-studio-mcp.config.json` in the repo root to override defaults:

```json
{
  "port": 7357,
  "mcpPath": "/mcp",
  "readOnly": false,
  "dangerousToolsEnabled": false,
  "confirmationMode": "explicit",
  "debug": true
}
```

An example is included at [examples/roblox-studio-mcp.config.example.json](examples/roblox-studio-mcp.config.example.json).

## Connect it to Codex in VS Code

### Workspace-local VS Code MCP config

Copy [examples/.vscode/mcp.example.json](examples/.vscode/mcp.example.json) to `.vscode/mcp.json`:

```json
{
  "servers": {
    "robloxStudio": {
      "type": "http",
      "url": "http://127.0.0.1:7357/mcp"
    }
  }
}
```

### Codex CLI / shared Codex config

Use the example at [examples/codex.config.example.toml](examples/codex.config.example.toml):

```toml
[mcp_servers.robloxStudio]
url = "http://127.0.0.1:7357/mcp"
```

## Local development

### Useful scripts

```powershell
npm run build
npm run lint
npm run test
npm run typecheck
npm run clean
```

### Dev loop

1. Start the server with `npm run dev:server`.
2. Start plugin bundling with `npm run dev:plugin`.
3. Reinstall the plugin with `npm run install:plugin` after bundle changes.
4. Restart Roblox Studio if it already had the old plugin loaded.

## Troubleshooting

### The plugin shows disconnected

- Make sure the server is running on `http://127.0.0.1:7357`.
- Open `http://127.0.0.1:7357/health` in a browser and confirm the server responds.
- Restart Roblox Studio after reinstalling the plugin.

### The server is running but Studio never connects

- Check the Studio plugin dock widget for the latest error.
- Open `http://127.0.0.1:7357/diagnostics` and inspect the active session state.
- Confirm Studio can make local HTTP requests in your environment.

### File search is slow

- Install `rg` (ripgrep) if you want the fastest local file search path.
- The server falls back to a pure Node search when `rg` is unavailable.

### Destructive tools are blocked

- This is expected by default.
- Enable them explicitly with `RSMCP_ENABLE_DANGEROUS=true` or config.
- Some tools also require `confirm: true` while confirmation mode is enabled.

### You only want inspection

Set read-only mode:

```powershell
$env:RSMCP_READ_ONLY = "true"
npm run dev:server
```

## Example prompts for Codex

See [examples/prompts/codex-prompts.md](examples/prompts/codex-prompts.md) for ready-to-use prompts.

## Safety model

- Dangerous tools are disabled by default.
- Read-only mode blocks all writes.
- Destructive actions require confirmation when confirmation mode is on.
- Every tool call is validated before execution.
- Every tool call is written to the audit log.
- Studio write operations mark waypoints so normal Studio undo/redo remains useful where supported.

## License

MIT
