# Codex prompts

## UI-first workflow

Create a polished inventory screen in StarterGui with a left filter rail, 24 responsive slots, a details panel, and a clear equip button. Use the Roblox Studio MCP tools instead of describing the code abstractly. Apply a slate theme and validate responsiveness when done.

## Refactor existing UI

Inspect the current Studio selection, normalize the UI naming, add a list or grid layout where it is missing, and apply a consistent theme token set. Show me which instances were renamed and what responsiveness issues remain.

## Safe script edit

Find the LocalScript driving the selected menu, show me its source, replace only the button activation logic, and run static script checks afterward. Do not replace the whole script if line edits are enough.

## Live hierarchy exploration

Summarize the current place structure, list key services, inspect StarterGui, and tell me where the main HUD and shop UI appear to live.

## Read-only audit

Treat the server as read-only. Inspect the current place, search for all tagged interactables, find scripts that call FireServer, and report the highest-risk issues without changing anything.
