import express from 'express';
import type { ErrorRequestHandler } from 'express';

import type {
  PluginCommandResult,
  PluginHeartbeatRequest,
  PluginPollRequest,
  PluginRegistrationRequest,
} from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { PluginSessionStore } from '../plugin/session-store.js';
import { createRateLimitMiddleware } from '../security/rate-limit.js';
import { toStructuredError } from '../utils/errors.js';
import type { Logger } from '../utils/logger.js';

export function createApp(options: {
  config: ServerConfig;
  logger: Logger;
  sessionStore: PluginSessionStore;
}): express.Express {
  const { config, logger, sessionStore } = options;
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));
  app.use(createRateLimitMiddleware(config));

  app.get('/', (_request, response) => {
    response.json({
      name: 'roblox-studio-mcp',
      version: '0.1.0',
      health: '/health',
      status: '/status',
      diagnostics: '/diagnostics',
      mcp: config.mcpPath,
    });
  });

  app.get('/health', (_request, response) => {
    response.json(sessionStore.getStatus());
  });

  app.get('/status', (_request, response) => {
    response.json(sessionStore.getStatus());
  });

  app.get('/diagnostics', (_request, response) => {
    response.json({
      ...sessionStore.getDiagnostics(),
      recentServerLogs: logger.recent(100),
    });
  });

  app.post('/plugin/register', (request, response) => {
    const payload = request.body as PluginRegistrationRequest;
    const registration = sessionStore.register(payload);
    logger.info('Plugin registered.', {
      installationId: payload.installationId,
      compatible: registration.compatible,
    });
    response.json(registration);
  });

  app.post('/plugin/heartbeat', (request, response) => {
    const heartbeat = sessionStore.heartbeat(request.body as PluginHeartbeatRequest);
    response.json(heartbeat);
  });

  app.post('/plugin/poll', async (request, response, next) => {
    try {
      const result = await sessionStore.poll(request.body as PluginPollRequest);
      response.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post('/plugin/commands/:commandId/result', (request, response) => {
    const payload = request.body as PluginCommandResult;
    if (payload.commandId !== request.params.commandId) {
      response.status(400).json({
        ok: false,
        error: {
          code: 'bad_request',
          message: 'Command id in the path does not match the request body.',
        },
      });
      return;
    }

    sessionStore.submitResult(payload);
    response.json({ ok: true });
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
    void next;
    const structured = toStructuredError(error);
    logger.error(structured.message, structured.details);
    response.status((error as { statusCode?: number }).statusCode ?? 500).json({
      ok: false,
      error: structured,
    });
  };

  app.use(errorHandler);

  return app;
}
