export const PACKAGE_NAME = 'roblox-studio-mcp';
export const SERVER_VERSION = '0.1.0';
export const PROTOCOL_VERSION = '2026-04-14';

export const DEFAULT_SERVER_HOST = '127.0.0.1';
export const DEFAULT_SERVER_PORT = 7357;
export const DEFAULT_MCP_PATH = '/mcp';

export const DEFAULT_COMMAND_TIMEOUT_MS = 20_000;
export const DEFAULT_HEARTBEAT_INTERVAL_MS = 2_000;
export const DEFAULT_POLL_INTERVAL_MS = 500;
export const DEFAULT_LONG_POLL_WAIT_MS = 25_000;
export const DEFAULT_PLUGIN_STALE_MS = 10_000;
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 10_000;
export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 120;
export const DEFAULT_FILE_TREE_DEPTH = 6;
export const DEFAULT_SEARCH_RESULT_LIMIT = 50;
export const DEFAULT_DIAGNOSTIC_BUFFER_SIZE = 250;

export const LOG_FILE_NAME = 'audit-log.jsonl';

export const DANGEROUS_TOOL_NAMES = [
  'delete_object',
  'execute_luau',
  'set_script_source',
  'edit_script_lines',
  'insert_script_lines',
  'delete_script_lines',
  'search_replace_scripts',
  'start_playtest',
  'stop_playtest',
] as const;

export type DangerousToolName = (typeof DANGEROUS_TOOL_NAMES)[number];
