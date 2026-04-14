import { ZodError } from 'zod';

import {
  getCuratedClassInfo,
  toolCatalogByName,
} from '@roblox-studio-mcp/shared';
import type { JsonObject, ToolDefinition } from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { assertToolAllowed } from '../security/policy.js';
import { RobloxStudioMcpError } from '../utils/errors.js';
import type { AuditLogService } from './audit-log.js';
import type { FileWorkspaceService } from './file-workspace-service.js';
import type { RobloxBridgeService } from './roblox-bridge.js';

export class ToolService {
  readonly #config: ServerConfig;
  readonly #workspace: FileWorkspaceService;
  readonly #bridge: RobloxBridgeService;
  readonly #auditLog: AuditLogService;

  constructor(options: {
    config: ServerConfig;
    workspace: FileWorkspaceService;
    bridge: RobloxBridgeService;
    auditLog: AuditLogService;
  }) {
    this.#config = options.config;
    this.#workspace = options.workspace;
    this.#bridge = options.bridge;
    this.#auditLog = options.auditLog;
  }

  async execute(toolName: string, rawInput: unknown): Promise<JsonObject> {
    const tool = toolCatalogByName.get(toolName);
    if (!tool) {
      throw new RobloxStudioMcpError('bad_request', `Unknown tool "${toolName}".`, {
        statusCode: 404,
      });
    }

    const startedAt = Date.now();
    try {
      const input = this.parseInput(tool, rawInput);
      assertToolAllowed(this.#config, tool, input);

      const data =
        tool.source === 'server'
          ? await this.executeLocalTool(tool, input)
          : await this.#bridge.execute(tool.name, input);

      await this.#auditLog.write({
        type: 'tool_call',
        toolName,
        ok: true,
        durationMs: Date.now() - startedAt,
        metadata: {
          safety: tool.safety,
        },
      });

      return {
        toolName,
        safety: tool.safety,
        source: tool.source,
        data,
      };
    } catch (error) {
      await this.#auditLog.write({
        type: 'tool_call',
        toolName,
        ok: false,
        durationMs: Date.now() - startedAt,
        metadata: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      throw error;
    }
  }

  private parseInput(tool: ToolDefinition, rawInput: unknown): JsonObject {
    try {
      return tool.inputSchema.parse(rawInput ?? {}) as JsonObject;
    } catch (error) {
      if (error instanceof ZodError) {
        throw new RobloxStudioMcpError('validation_failed', error.issues[0]?.message ?? 'Invalid tool input.', {
          statusCode: 400,
          details: {
            issues: error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          },
        });
      }

      throw error;
    }
  }

  private async executeLocalTool(
    tool: ToolDefinition,
    input: JsonObject,
  ): Promise<JsonObject> {
    switch (tool.localHandler) {
      case 'get_file_tree':
        return {
          tree: await this.#workspace.getFileTree({
            root: typeof input.root === 'string' ? input.root : undefined,
            maxDepth: typeof input.maxDepth === 'number' ? input.maxDepth : undefined,
            includeHidden:
              typeof input.includeHidden === 'boolean' ? input.includeHidden : undefined,
          }),
        };
      case 'search_files':
        return await this.#workspace.searchFiles({
          query: String(input.query),
          glob: typeof input.glob === 'string' ? input.glob : undefined,
          mode:
            input.mode === 'content' || input.mode === 'path' || input.mode === 'both'
              ? input.mode
              : undefined,
          maxResults:
            typeof input.maxResults === 'number' ? input.maxResults : undefined,
          caseSensitive:
            typeof input.caseSensitive === 'boolean' ? input.caseSensitive : undefined,
        });
      case 'get_class_info':
        return {
          classInfo: getCuratedClassInfo(String(input.className)),
        };
      default:
        throw new RobloxStudioMcpError(
          'internal_error',
          `Tool "${tool.name}" is missing a local handler implementation.`,
          { statusCode: 500 },
        );
    }
  }
}
