import { z } from 'zod';

import { defineTool, instanceTargetSchema } from '../helpers.js';

export const scriptTools = [
  defineTool({
    name: 'get_script_source',
    title: 'Read script source',
    description:
      'Read the full source for a Script, LocalScript, or ModuleScript directly from the open Studio session.',
    category: 'scripts',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_script_source',
    inputSchema: z.object({
      target: instanceTargetSchema,
    }),
  }),
  defineTool({
    name: 'set_script_source',
    title: 'Replace script source',
    description:
      'Replace the entire script source in one write operation. This is guarded more heavily than line-oriented edits.',
    category: 'scripts',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'set_script_source',
    inputSchema: z.object({
      target: instanceTargetSchema,
      source: z.string(),
      confirm: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'edit_script_lines',
    title: 'Replace a line range',
    description:
      'Replace a contiguous range of lines inside a script while preserving everything outside that range.',
    category: 'scripts',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'edit_script_lines',
    inputSchema: z.object({
      target: instanceTargetSchema,
      startLine: z.number().int().min(1),
      endLine: z.number().int().min(1),
      newLines: z.array(z.string()),
    }),
  }),
  defineTool({
    name: 'insert_script_lines',
    title: 'Insert script lines',
    description:
      'Insert new lines at a specific line number without replacing the rest of the script.',
    category: 'scripts',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'insert_script_lines',
    inputSchema: z.object({
      target: instanceTargetSchema,
      line: z.number().int().min(1),
      lines: z.array(z.string()).min(1),
    }),
  }),
  defineTool({
    name: 'delete_script_lines',
    title: 'Delete script lines',
    description:
      'Delete a line range from a script. This is considered destructive and may require confirmation.',
    category: 'scripts',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'delete_script_lines',
    inputSchema: z.object({
      target: instanceTargetSchema,
      startLine: z.number().int().min(1),
      endLine: z.number().int().min(1),
      confirm: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'search_replace_scripts',
    title: 'Search and replace across scripts',
    description:
      'Search across script sources and optionally replace matches in one pass, with dry-run support for safer review.',
    category: 'scripts',
    safety: 'dangerous',
    source: 'plugin',
    pluginCommand: 'search_replace_scripts',
    inputSchema: z.object({
      query: z.string().min(1),
      replacement: z.string(),
      root: instanceTargetSchema.optional(),
      caseSensitive: z.boolean().default(false),
      useRegex: z.boolean().default(false),
      dryRun: z.boolean().default(true),
    }),
  }),
  defineTool({
    name: 'create_script_from_template',
    title: 'Create script from template',
    description:
      'Create a script from a curated Roblox template such as a service module, client controller, or UI button handler.',
    category: 'scripts',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'create_script_from_template',
    inputSchema: z.object({
      template: z.enum([
        'module_service',
        'local_controller',
        'ui_button_handler',
        'settings_store',
        'remote_wrapper',
      ]),
      name: z.string().min(1),
      parent: instanceTargetSchema,
      variables: z.record(z.string(), z.string()).optional(),
    }),
  }),
  defineTool({
    name: 'run_static_script_checks',
    title: 'Run static checks on scripts',
    description:
      'Run practical static checks over live scripts, focusing on Roblox-specific issues like missing waits, unsafe remotes, and deep nesting.',
    category: 'scripts',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'run_static_script_checks',
    inputSchema: z.object({
      root: instanceTargetSchema.optional(),
      includeSelection: z.boolean().default(false),
    }),
  }),
] as const;
