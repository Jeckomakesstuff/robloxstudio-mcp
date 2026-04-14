import { randomUUID } from 'node:crypto';

import {
  PROTOCOL_VERSION,
  SERVER_VERSION,
  type JsonObject,
  type LogEntry,
  type PlaceInfo,
  type PluginCommandEnvelope,
  type PluginCommandResult,
  type PluginHeartbeatRequest,
  type PluginHeartbeatResponse,
  type PluginPollRequest,
  type PluginPollResponse,
  type PluginRegistrationRequest,
  type PluginRegistrationResponse,
  type SelectionInfo,
} from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { RingBuffer } from '../store/ring-buffer.js';
import { RobloxStudioMcpError } from '../utils/errors.js';

interface PendingCommand {
  sessionId: string;
  toolName: string;
  resolve: (result: PluginCommandResult) => void;
  reject: (error: unknown) => void;
  timer: NodeJS.Timeout;
}

interface PollWaiter {
  maxCommands: number;
  resolve: (commands: PluginCommandEnvelope[]) => void;
  timer: NodeJS.Timeout;
}

interface PluginSession {
  sessionId: string;
  installationId: string;
  pluginVersion: string;
  protocolVersion: string;
  studioVersion?: string;
  capabilities: string[];
  connectedAt: number;
  lastSeenAt: number;
  compatible: boolean;
  compatibilityMessage?: string;
  placeInfo?: PlaceInfo;
  selection?: SelectionInfo;
  recentLogs: RingBuffer<LogEntry>;
  recentResults: RingBuffer<PluginCommandResult>;
  commandQueue: PluginCommandEnvelope[];
  waiter?: PollWaiter;
}

function takeCommands(queue: PluginCommandEnvelope[], maxCommands: number): PluginCommandEnvelope[] {
  return queue.splice(0, Math.max(1, maxCommands));
}

export class PluginSessionStore {
  readonly #config: ServerConfig;
  readonly #sessions = new Map<string, PluginSession>();
  readonly #pending = new Map<string, PendingCommand>();
  #activeSessionId?: string;

  constructor(config: ServerConfig) {
    this.#config = config;
  }

  register(request: PluginRegistrationRequest): PluginRegistrationResponse {
    const compatible = request.protocolVersion === PROTOCOL_VERSION;
    const sessionId = randomUUID();

    const session: PluginSession = {
      sessionId,
      installationId: request.installationId,
      pluginVersion: request.pluginVersion,
      protocolVersion: request.protocolVersion,
      studioVersion: request.studioVersion,
      capabilities: request.capabilities,
      connectedAt: Date.now(),
      lastSeenAt: Date.now(),
      compatible,
      compatibilityMessage: compatible
        ? undefined
        : `Protocol mismatch. Server expects ${PROTOCOL_VERSION}, plugin reported ${request.protocolVersion}.`,
      placeInfo: request.placeInfo,
      recentLogs: new RingBuffer<LogEntry>(this.#config.diagnosticBufferSize),
      recentResults: new RingBuffer<PluginCommandResult>(this.#config.diagnosticBufferSize),
      commandQueue: [],
    };

    this.#sessions.set(sessionId, session);
    this.#activeSessionId = sessionId;

    return {
      ok: true,
      sessionId,
      serverVersion: SERVER_VERSION,
      protocolVersion: PROTOCOL_VERSION,
      compatible,
      compatibilityMessage: session.compatibilityMessage,
      heartbeatIntervalMs: this.#config.heartbeatIntervalMs,
      pollIntervalMs: this.#config.pollIntervalMs,
      maxPollWaitMs: this.#config.longPollWaitMs,
      commandTimeoutMs: this.#config.commandTimeoutMs,
      policy: {
        readOnly: this.#config.readOnly,
        dangerousToolsEnabled: this.#config.dangerousToolsEnabled,
        confirmationMode: this.#config.confirmationMode,
        debug: this.#config.debug,
        commandTimeoutMs: this.#config.commandTimeoutMs,
      },
    };
  }

  heartbeat(request: PluginHeartbeatRequest): PluginHeartbeatResponse {
    const session = this.getVerifiedSession(request.sessionId, request.installationId);
    session.lastSeenAt = Date.now();
    session.placeInfo = request.placeInfo ?? session.placeInfo;
    session.selection = request.selection ?? session.selection;

    for (const logEntry of request.recentLogs ?? []) {
      session.recentLogs.push(logEntry);
    }

    return {
      ok: true,
      status: 'active',
      policy: {
        readOnly: this.#config.readOnly,
        dangerousToolsEnabled: this.#config.dangerousToolsEnabled,
        confirmationMode: this.#config.confirmationMode,
        debug: this.#config.debug,
        commandTimeoutMs: this.#config.commandTimeoutMs,
      },
    };
  }

  async poll(request: PluginPollRequest): Promise<PluginPollResponse> {
    const session = this.getVerifiedSession(request.sessionId, request.installationId);
    session.lastSeenAt = Date.now();

    const maxCommands = request.maxCommands ?? 1;
    if (session.commandQueue.length > 0) {
      return {
        ok: true,
        commands: takeCommands(session.commandQueue, maxCommands),
        retryAfterMs: this.#config.pollIntervalMs,
        serverTime: new Date().toISOString(),
      };
    }

    const commands = await new Promise<PluginCommandEnvelope[]>((resolve) => {
      if (session.waiter) {
        clearTimeout(session.waiter.timer);
        session.waiter.resolve([]);
      }

      session.waiter = {
        maxCommands,
        resolve,
        timer: setTimeout(() => {
          session.waiter = undefined;
          resolve([]);
        }, this.#config.longPollWaitMs),
      };
    });

    return {
      ok: true,
      commands,
      retryAfterMs: this.#config.pollIntervalMs,
      serverTime: new Date().toISOString(),
    };
  }

  async enqueueCommand(
    toolName: string,
    args: JsonObject,
    options: {
      timeoutMs?: number;
      dryRun?: boolean;
    } = {},
  ): Promise<PluginCommandResult> {
    const session = this.getActiveSession();
    const commandId = randomUUID();
    const envelope: PluginCommandEnvelope = {
      commandId,
      toolName: toolName as PluginCommandEnvelope['toolName'],
      issuedAt: new Date().toISOString(),
      timeoutMs: options.timeoutMs ?? this.#config.commandTimeoutMs,
      args,
      dryRun: options.dryRun ?? false,
      policy: {
        readOnly: this.#config.readOnly,
        dangerousToolsEnabled: this.#config.dangerousToolsEnabled,
        confirmationMode: this.#config.confirmationMode,
        debug: this.#config.debug,
        commandTimeoutMs: this.#config.commandTimeoutMs,
      },
    };

    const resultPromise = new Promise<PluginCommandResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(commandId);
        session.commandQueue = session.commandQueue.filter(
          (command) => command.commandId !== commandId,
        );
        reject(
          new RobloxStudioMcpError(
            'command_timeout',
            `Timed out waiting for plugin command "${toolName}".`,
            { statusCode: 504, retryable: true },
          ),
        );
      }, envelope.timeoutMs);

      this.#pending.set(commandId, {
        sessionId: session.sessionId,
        toolName,
        resolve,
        reject,
        timer,
      });
    });

    session.commandQueue.push(envelope);
    this.flushWaiter(session);

    return resultPromise;
  }

  submitResult(result: PluginCommandResult): void {
    const session = this.getVerifiedSession(result.sessionId, result.installationId);
    const pending = this.#pending.get(result.commandId);

    if (!pending) {
      return;
    }

    clearTimeout(pending.timer);
    this.#pending.delete(result.commandId);
    session.recentResults.push(result);

    if (result.ok) {
      pending.resolve(result);
      return;
    }

    pending.reject(
      new RobloxStudioMcpError(
        result.error?.code ?? 'plugin_execution_failed',
        result.error?.message ?? `Plugin command "${pending.toolName}" failed.`,
        {
          statusCode: 500,
          details: result.error?.details,
          retryable: result.error?.retryable ?? false,
        },
      ),
    );
  }

  getActiveSession(): PluginSession {
    if (this.#activeSessionId === undefined) {
      throw new RobloxStudioMcpError(
        'plugin_not_connected',
        'No Roblox Studio plugin is connected yet.',
        { statusCode: 503, retryable: true },
      );
    }

    const session = this.#sessions.get(this.#activeSessionId);
    if (!session) {
      throw new RobloxStudioMcpError(
        'plugin_not_connected',
        'The last known Roblox Studio plugin session is gone.',
        { statusCode: 503, retryable: true },
      );
    }

    if (Date.now() - session.lastSeenAt > this.#config.pluginStaleMs) {
      throw new RobloxStudioMcpError(
        'plugin_not_connected',
        'The Roblox Studio plugin connection is stale. Reopen Studio or wait for the plugin to reconnect.',
        { statusCode: 503, retryable: true },
      );
    }

    if (!session.compatible) {
      throw new RobloxStudioMcpError(
        'plugin_incompatible',
        session.compatibilityMessage ?? 'The connected plugin is not protocol-compatible.',
        { statusCode: 409 },
      );
    }

    return session;
  }

  getStatus(): JsonObject {
    const session = this.#activeSessionId
      ? this.#sessions.get(this.#activeSessionId)
      : undefined;

    return {
      pluginConnected:
        session !== undefined && Date.now() - session.lastSeenAt <= this.#config.pluginStaleMs,
      mcpServerActive: true,
      activeSessionId: session?.sessionId ?? null,
      compatiblePlugin: session?.compatible ?? false,
      placeInfo: (session?.placeInfo as JsonObject | undefined) ?? null,
      selectionCount: session?.selection?.count ?? 0,
      pendingCommands: this.#pending.size,
      queuedCommands: session?.commandQueue.length ?? 0,
      pluginVersion: session?.pluginVersion ?? null,
      protocolVersion: session?.protocolVersion ?? null,
      compatibilityMessage: session?.compatibilityMessage ?? null,
      readOnly: this.#config.readOnly,
      dangerousToolsEnabled: this.#config.dangerousToolsEnabled,
      confirmationMode: this.#config.confirmationMode,
    };
  }

  getDiagnostics(): JsonObject {
    const session = this.#activeSessionId
      ? this.#sessions.get(this.#activeSessionId)
      : undefined;

    return {
      status: this.getStatus(),
      activeSession: session
        ? {
            connectedAt: new Date(session.connectedAt).toISOString(),
            lastSeenAt: new Date(session.lastSeenAt).toISOString(),
            capabilities: session.capabilities,
            recentPluginLogs: session.recentLogs.latest(50),
            recentResults: session.recentResults.latest(25),
          }
        : null,
    };
  }

  private getVerifiedSession(sessionId: string, installationId: string): PluginSession {
    const session = this.#sessions.get(sessionId);

    if (!session || session.installationId !== installationId) {
      throw new RobloxStudioMcpError(
        'plugin_not_connected',
        'Unknown or expired plugin session.',
        { statusCode: 401, retryable: true },
      );
    }

    return session;
  }

  private flushWaiter(session: PluginSession): void {
    if (!session.waiter || session.commandQueue.length === 0) {
      return;
    }

    const waiter = session.waiter;
    session.waiter = undefined;
    clearTimeout(waiter.timer);
    waiter.resolve(takeCommands(session.commandQueue, waiter.maxCommands));
  }
}
