import { appendFile } from 'node:fs/promises';

import type { JsonObject } from '@roblox-studio-mcp/shared';

export class AuditLogService {
  readonly #auditLogPath: string;

  constructor(auditLogPath: string) {
    this.#auditLogPath = auditLogPath;
  }

  async write(event: {
    type: string;
    toolName?: string;
    ok: boolean;
    durationMs?: number;
    metadata?: JsonObject;
  }): Promise<void> {
    const line = JSON.stringify({
      timestamp: new Date().toISOString(),
      ...event,
    });

    await appendFile(this.#auditLogPath, `${line}\n`, 'utf8');
  }
}
