#!/usr/bin/env node

import { createServer } from 'node:http';

import { createApp } from './http/create-app.js';
import { attachMcpRoute } from './mcp/create-mcp-server.js';
import { PluginSessionStore } from './plugin/session-store.js';
import { loadConfig } from './config/load-config.js';
import { AuditLogService } from './services/audit-log.js';
import { FileWorkspaceService } from './services/file-workspace-service.js';
import { RobloxBridgeService } from './services/roblox-bridge.js';
import { ToolService } from './services/tool-service.js';
import { Logger } from './utils/logger.js';

const config = await loadConfig();
const logger = new Logger({
  debug: config.debug,
  capacity: config.diagnosticBufferSize,
});
const sessionStore = new PluginSessionStore(config);
const auditLog = new AuditLogService(config.auditLogPath);
const workspace = new FileWorkspaceService(config);
const bridge = new RobloxBridgeService(config, sessionStore);
const toolService = new ToolService({
  config,
  workspace,
  bridge,
  auditLog,
});

const app = createApp({
  config,
  logger,
  sessionStore,
});

attachMcpRoute({
  app,
  path: config.mcpPath,
  logger,
  toolService,
});

const server = createServer(app);
server.listen(config.port, config.host, () => {
  logger.info('Roblox Studio MCP server listening.', {
    host: config.host,
    port: config.port,
    mcpPath: config.mcpPath,
  });
});
