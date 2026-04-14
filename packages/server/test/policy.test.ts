import { describe, expect, it } from 'vitest';

import type { ToolDefinition } from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../src/config/load-config.js';
import { assertToolAllowed } from '../src/security/policy.js';

const baseConfig: ServerConfig = {
  host: '127.0.0.1',
  port: 7357,
  mcpPath: '/mcp',
  workspaceRoot: process.cwd(),
  stateDir: `${process.cwd()}/.roblox-studio-mcp`,
  auditLogPath: `${process.cwd()}/.roblox-studio-mcp/audit-log.jsonl`,
  readOnly: false,
  dangerousToolsEnabled: false,
  confirmationMode: 'explicit',
  debug: false,
  commandTimeoutMs: 20_000,
  heartbeatIntervalMs: 2_000,
  pollIntervalMs: 500,
  longPollWaitMs: 25_000,
  pluginStaleMs: 10_000,
  rateLimitWindowMs: 10_000,
  rateLimitMaxRequests: 120,
  defaultFileTreeDepth: 6,
  defaultSearchResultLimit: 50,
  diagnosticBufferSize: 250,
};

describe('assertToolAllowed', () => {
  it('blocks dangerous tools unless explicitly enabled', () => {
    const tool = {
      name: 'execute_luau',
      safety: 'dangerous',
    } as ToolDefinition;

    expect(() => assertToolAllowed(baseConfig, tool, {})).toThrow(/disabled by default/i);
  });

  it('blocks writes in read-only mode', () => {
    const tool = {
      name: 'set_property',
      safety: 'write',
    } as ToolDefinition;

    expect(() =>
      assertToolAllowed({ ...baseConfig, readOnly: true }, tool, {}),
    ).toThrow(/read-only mode/i);
  });

  it('requires confirm=true when confirmation mode is enabled', () => {
    const tool = {
      name: 'delete_object',
      safety: 'destructive',
    } as ToolDefinition;

    expect(() =>
      assertToolAllowed(
        { ...baseConfig, dangerousToolsEnabled: true },
        tool,
        { confirm: false },
      ),
    ).toThrow(/requires confirm=true/i);
  });
});
