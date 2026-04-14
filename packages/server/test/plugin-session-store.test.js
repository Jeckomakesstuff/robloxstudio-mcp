import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION } from '@roblox-studio-mcp/shared';
import { PluginSessionStore } from '../src/plugin/session-store.js';
const config = {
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
    commandTimeoutMs: 2_000,
    heartbeatIntervalMs: 2_000,
    pollIntervalMs: 10,
    longPollWaitMs: 50,
    pluginStaleMs: 10_000,
    rateLimitWindowMs: 10_000,
    rateLimitMaxRequests: 120,
    defaultFileTreeDepth: 6,
    defaultSearchResultLimit: 50,
    diagnosticBufferSize: 250,
};
describe('PluginSessionStore', () => {
    it('registers a compatible plugin session and resolves a queued command', async () => {
        const store = new PluginSessionStore(config);
        const registration = store.register({
            installationId: 'plugin-test',
            pluginVersion: '0.1.0',
            protocolVersion: PROTOCOL_VERSION,
            capabilities: ['inspect'],
        });
        const resultPromise = store.enqueueCommand('get_place_info', {});
        const pollResponse = await store.poll({
            sessionId: registration.sessionId,
            installationId: 'plugin-test',
            maxCommands: 1,
        });
        expect(pollResponse.commands).toHaveLength(1);
        store.submitResult({
            sessionId: registration.sessionId,
            installationId: 'plugin-test',
            commandId: pollResponse.commands[0].commandId,
            ok: true,
            data: {
                placeId: 1,
            },
            durationMs: 12,
            finishedAt: new Date().toISOString(),
        });
        await expect(resultPromise).resolves.toMatchObject({
            ok: true,
            data: {
                placeId: 1,
            },
        });
    });
});
//# sourceMappingURL=plugin-session-store.test.js.map