import { DANGEROUS_TOOL_NAMES } from '@roblox-studio-mcp/shared';
import type { JsonObject, ToolDefinition } from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { RobloxStudioMcpError } from '../utils/errors.js';

export interface PolicySnapshot {
  readOnly: boolean;
  dangerousToolsEnabled: boolean;
  confirmationMode: 'off' | 'explicit';
  debug: boolean;
  commandTimeoutMs: number;
}

export function getPolicySnapshot(config: ServerConfig): PolicySnapshot {
  return {
    readOnly: config.readOnly,
    dangerousToolsEnabled: config.dangerousToolsEnabled,
    confirmationMode: config.confirmationMode,
    debug: config.debug,
    commandTimeoutMs: config.commandTimeoutMs,
  };
}

export function assertToolAllowed(
  config: ServerConfig,
  tool: ToolDefinition,
  input: JsonObject,
): void {
  if (config.readOnly && tool.safety !== 'read') {
    throw new RobloxStudioMcpError(
      'read_only',
      `Tool "${tool.name}" is blocked because the server is running in read-only mode.`,
      { statusCode: 403 },
    );
  }

  if (
    DANGEROUS_TOOL_NAMES.includes(tool.name as (typeof DANGEROUS_TOOL_NAMES)[number]) &&
    !config.dangerousToolsEnabled
  ) {
    throw new RobloxStudioMcpError(
      'dangerous_tool_blocked',
      `Tool "${tool.name}" is disabled by default. Enable dangerous tools explicitly to use it.`,
      {
        statusCode: 403,
        details: {
          envVar: 'RSMCP_ENABLE_DANGEROUS',
        },
      },
    );
  }

  if (
    config.confirmationMode === 'explicit' &&
    'confirm' in input &&
    input.confirm !== true &&
    (tool.safety === 'destructive' || tool.safety === 'dangerous')
  ) {
    throw new RobloxStudioMcpError(
      'destructive_confirmation_required',
      `Tool "${tool.name}" requires confirm=true while confirmation mode is enabled.`,
      { statusCode: 400 },
    );
  }
}
