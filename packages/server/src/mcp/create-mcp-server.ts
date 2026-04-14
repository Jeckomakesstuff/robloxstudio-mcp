import { randomUUID } from 'node:crypto';

import type express from 'express';
import { toolCatalog } from '@roblox-studio-mcp/shared';
import type { JsonObject } from '@roblox-studio-mcp/shared';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';

import type { Logger } from '../utils/logger.js';
import type { ToolService } from '../services/tool-service.js';

function formatToolResult(result: JsonObject) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
    structuredContent: result,
  };
}

export function attachMcpRoute(options: {
  app: express.Express;
  path: string;
  logger: Logger;
  toolService: ToolService;
}): void {
  const transports = new Map<string, StreamableHTTPServerTransport>();

  options.app.all(options.path, async (request, response) => {
    const existingSessionId = request.headers['mcp-session-id'];
    const sessionId =
      typeof existingSessionId === 'string' ? existingSessionId : undefined;
    let transport = sessionId ? transports.get(sessionId) : undefined;

    if (!transport) {
      const server = new McpServer({
        name: 'roblox-studio-mcp',
        version: '0.1.0',
      });

      for (const tool of toolCatalog) {
        server.registerTool(
          tool.name,
          {
            title: tool.title,
            description: tool.description,
            inputSchema: tool.inputSchema,
          },
          async (input: unknown) => {
            const result = await options.toolService.execute(tool.name, input);
            return formatToolResult(result);
          },
        );
      }

      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (newSessionId) => {
          transports.set(newSessionId, transport!);
          options.logger.info('MCP session initialized.', {
            sessionId: newSessionId,
          });
        },
      });

      transport.onclose = () => {
        if (transport?.sessionId) {
          transports.delete(transport.sessionId);
        }
      };

      await server.connect(transport);
    }

    await transport.handleRequest(request, response, request.body);
  });
}
