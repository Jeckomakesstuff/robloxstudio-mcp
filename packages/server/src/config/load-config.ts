import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  DEFAULT_COMMAND_TIMEOUT_MS,
  DEFAULT_DIAGNOSTIC_BUFFER_SIZE,
  DEFAULT_FILE_TREE_DEPTH,
  DEFAULT_HEARTBEAT_INTERVAL_MS,
  DEFAULT_LONG_POLL_WAIT_MS,
  DEFAULT_MCP_PATH,
  DEFAULT_PLUGIN_STALE_MS,
  DEFAULT_POLL_INTERVAL_MS,
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  DEFAULT_SEARCH_RESULT_LIMIT,
  DEFAULT_SERVER_HOST,
  DEFAULT_SERVER_PORT,
  LOG_FILE_NAME,
} from '@roblox-studio-mcp/shared';

export interface ServerConfig {
  host: string;
  port: number;
  mcpPath: string;
  workspaceRoot: string;
  stateDir: string;
  auditLogPath: string;
  readOnly: boolean;
  dangerousToolsEnabled: boolean;
  confirmationMode: 'off' | 'explicit';
  debug: boolean;
  commandTimeoutMs: number;
  heartbeatIntervalMs: number;
  pollIntervalMs: number;
  longPollWaitMs: number;
  pluginStaleMs: number;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  defaultFileTreeDepth: number;
  defaultSearchResultLimit: number;
  diagnosticBufferSize: number;
}

interface ConfigFileShape {
  host?: string;
  port?: number;
  mcpPath?: string;
  workspaceRoot?: string;
  readOnly?: boolean;
  dangerousToolsEnabled?: boolean;
  confirmationMode?: 'off' | 'explicit';
  debug?: boolean;
  commandTimeoutMs?: number;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function readOptionalConfigFile(
  workspaceRoot: string,
): Promise<ConfigFileShape | undefined> {
  const configPath = path.join(workspaceRoot, 'roblox-studio-mcp.config.json');

  try {
    const raw = await readFile(configPath, 'utf8');
    return JSON.parse(raw) as ConfigFileShape;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}

export async function loadConfig(
  cwd = process.cwd(),
  env = process.env,
): Promise<ServerConfig> {
  const workspaceRoot = path.resolve(env.RSMCP_WORKSPACE_ROOT ?? cwd);
  const fileConfig = await readOptionalConfigFile(workspaceRoot);
  const stateDir = path.join(workspaceRoot, '.roblox-studio-mcp');

  await mkdir(stateDir, { recursive: true });

  return {
    host: env.RSMCP_HOST ?? fileConfig?.host ?? DEFAULT_SERVER_HOST,
    port: parseNumber(env.RSMCP_PORT, fileConfig?.port ?? DEFAULT_SERVER_PORT),
    mcpPath: env.RSMCP_MCP_PATH ?? fileConfig?.mcpPath ?? DEFAULT_MCP_PATH,
    workspaceRoot: path.resolve(fileConfig?.workspaceRoot ?? workspaceRoot),
    stateDir,
    auditLogPath: path.join(stateDir, LOG_FILE_NAME),
    readOnly: parseBoolean(env.RSMCP_READ_ONLY, fileConfig?.readOnly ?? false),
    dangerousToolsEnabled: parseBoolean(
      env.RSMCP_ENABLE_DANGEROUS,
      fileConfig?.dangerousToolsEnabled ?? false,
    ),
    confirmationMode:
      (env.RSMCP_CONFIRMATION_MODE as ServerConfig['confirmationMode'] | undefined) ??
      fileConfig?.confirmationMode ??
      'explicit',
    debug: parseBoolean(env.RSMCP_DEBUG, fileConfig?.debug ?? false),
    commandTimeoutMs: parseNumber(
      env.RSMCP_COMMAND_TIMEOUT_MS,
      fileConfig?.commandTimeoutMs ?? DEFAULT_COMMAND_TIMEOUT_MS,
    ),
    heartbeatIntervalMs: parseNumber(
      env.RSMCP_HEARTBEAT_INTERVAL_MS,
      DEFAULT_HEARTBEAT_INTERVAL_MS,
    ),
    pollIntervalMs: parseNumber(env.RSMCP_POLL_INTERVAL_MS, DEFAULT_POLL_INTERVAL_MS),
    longPollWaitMs: parseNumber(
      env.RSMCP_LONG_POLL_WAIT_MS,
      DEFAULT_LONG_POLL_WAIT_MS,
    ),
    pluginStaleMs: parseNumber(env.RSMCP_PLUGIN_STALE_MS, DEFAULT_PLUGIN_STALE_MS),
    rateLimitWindowMs: parseNumber(
      env.RSMCP_RATE_LIMIT_WINDOW_MS,
      DEFAULT_RATE_LIMIT_WINDOW_MS,
    ),
    rateLimitMaxRequests: parseNumber(
      env.RSMCP_RATE_LIMIT_MAX_REQUESTS,
      DEFAULT_RATE_LIMIT_MAX_REQUESTS,
    ),
    defaultFileTreeDepth: parseNumber(
      env.RSMCP_FILE_TREE_DEPTH,
      DEFAULT_FILE_TREE_DEPTH,
    ),
    defaultSearchResultLimit: parseNumber(
      env.RSMCP_SEARCH_RESULT_LIMIT,
      DEFAULT_SEARCH_RESULT_LIMIT,
    ),
    diagnosticBufferSize: parseNumber(
      env.RSMCP_DIAGNOSTIC_BUFFER_SIZE,
      DEFAULT_DIAGNOSTIC_BUFFER_SIZE,
    ),
  };
}
