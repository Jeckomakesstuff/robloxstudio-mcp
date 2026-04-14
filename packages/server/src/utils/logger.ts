import { randomUUID } from 'node:crypto';

import type { JsonObject, LogEntry } from '@roblox-studio-mcp/shared';

import { RingBuffer } from '../store/ring-buffer.js';

export interface ServerLogEntry extends LogEntry {
  context?: JsonObject;
}

export class Logger {
  readonly #debugEnabled: boolean;
  readonly #buffer: RingBuffer<ServerLogEntry>;
  readonly #scope?: string;

  constructor(options: {
    debug: boolean;
    capacity: number;
    scope?: string;
    buffer?: RingBuffer<ServerLogEntry>;
  }) {
    this.#debugEnabled = options.debug;
    this.#buffer = options.buffer ?? new RingBuffer<ServerLogEntry>(options.capacity);
    this.#scope = options.scope;
  }

  child(scope: string): Logger {
    return new Logger({
      debug: this.#debugEnabled,
      capacity: 1,
      scope: this.#scope ? `${this.#scope}:${scope}` : scope,
      buffer: this.#buffer,
    });
  }

  debug(message: string, context?: JsonObject): void {
    if (this.#debugEnabled) {
      this.log('debug', message, context);
    }
  }

  info(message: string, context?: JsonObject): void {
    this.log('info', message, context);
  }

  warning(message: string, context?: JsonObject): void {
    this.log('warning', message, context);
  }

  error(message: string, context?: JsonObject): void {
    this.log('error', message, context);
  }

  recent(limit = 100): ServerLogEntry[] {
    return this.#buffer.latest(limit);
  }

  log(
    level: ServerLogEntry['level'],
    message: string,
    context?: JsonObject,
  ): ServerLogEntry {
    const entry: ServerLogEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      message: this.#scope ? `[${this.#scope}] ${message}` : message,
      source: 'server',
      context,
    };

    this.#buffer.push(entry);

    const sink = level === 'error' ? console.error : console.log;
    sink(
      JSON.stringify({
        timestamp: entry.timestamp,
        level,
        message: entry.message,
        context,
      }),
    );

    return entry;
  }
}
