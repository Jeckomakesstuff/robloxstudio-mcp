import type { JsonObject } from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { PluginSessionStore } from '../plugin/session-store.js';

export class RobloxBridgeService {
  readonly #config: ServerConfig;
  readonly #sessionStore: PluginSessionStore;

  constructor(config: ServerConfig, sessionStore: PluginSessionStore) {
    this.#config = config;
    this.#sessionStore = sessionStore;
  }

  async execute(toolName: string, input: JsonObject): Promise<JsonObject> {
    const result = await this.#sessionStore.enqueueCommand(toolName, input, {
      timeoutMs: this.#config.commandTimeoutMs,
      dryRun: this.#config.readOnly,
    });

    return (result.data as JsonObject | undefined) ?? {};
  }
}
