import { z } from 'zod';

import { defineTool, emptyInputSchema, instanceTargetSchema } from '../helpers.js';

export const executionTools = [
  defineTool({
    name: 'execute_luau',
    title: 'Execute constrained Luau',
    description:
      'Execute Luau inside a restricted sandbox with optional scoped targets. This is disabled by default unless explicitly enabled.',
    category: 'execution',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'execute_luau',
    inputSchema: z.object({
      code: z.string().min(1),
      target: instanceTargetSchema.optional(),
      includeSelection: z.boolean().default(true),
      timeoutMs: z.number().int().min(100).max(20_000).default(5_000),
      allowWrites: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'start_playtest',
    title: 'Start a Studio playtest',
    description:
      'Attempt to start a playtest session or return a structured unsupported response if the current Studio build blocks automation.',
    category: 'execution',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'start_playtest',
    inputSchema: z.object({
      mode: z.enum(['play', 'run']).default('play'),
    }),
  }),
  defineTool({
    name: 'stop_playtest',
    title: 'Stop a Studio playtest',
    description:
      'Attempt to stop the active playtest session or return a structured unsupported response when Studio does not expose that action.',
    category: 'execution',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'stop_playtest',
    inputSchema: emptyInputSchema,
  }),
  defineTool({
    name: 'get_playtest_output',
    title: 'Read recent playtest output',
    description:
      'Return recent output, warning, and error lines captured by the plugin from Studio logs.',
    category: 'execution',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_playtest_output',
    inputSchema: z.object({
      level: z.enum(['all', 'info', 'warning', 'error']).default('all'),
      maxEntries: z.number().int().min(1).max(500).default(100),
    }),
  }),
  defineTool({
    name: 'run_ui_smoke_test',
    title: 'Run a UI smoke test',
    description:
      'Run lightweight structural checks over a UI tree, combining responsiveness and runtime log checks into one summary.',
    category: 'execution',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'run_ui_smoke_test',
    inputSchema: z.object({
      target: instanceTargetSchema.optional(),
      strict: z.boolean().default(false),
      includeRuntimeLogs: z.boolean().default(true),
    }),
  }),
  defineTool({
    name: 'capture_runtime_errors',
    title: 'Capture recent runtime errors',
    description:
      'Return recent runtime errors and warnings observed by the plugin while Studio is open.',
    category: 'execution',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'capture_runtime_errors',
    inputSchema: z.object({
      sinceSeconds: z.number().int().min(1).max(86_400).default(300),
      maxEntries: z.number().int().min(1).max(500).default(100),
    }),
  }),
] as const;
