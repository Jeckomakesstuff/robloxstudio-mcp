import { z } from 'zod';

import {
  defineTool,
  emptyInputSchema,
  instanceTargetSchema,
  propertyValueSchema,
} from '../helpers.js';

export const projectTools = [
  defineTool({
    name: 'get_place_info',
    title: 'Get place metadata',
    description:
      'Return high-signal information about the currently open Roblox place, including team create and session data.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_place_info',
    inputSchema: emptyInputSchema,
  }),
  defineTool({
    name: 'get_project_structure',
    title: 'Inspect the live DataModel hierarchy',
    description:
      'Traverse the live Studio hierarchy from game or a specific root instance and return a trimmed tree for navigation.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_project_structure',
    inputSchema: z.object({
      root: instanceTargetSchema.optional(),
      maxDepth: z.number().int().min(1).max(8).default(4),
      includeProperties: z.array(z.string().min(1)).max(20).optional(),
    }),
  }),
  defineTool({
    name: 'get_services',
    title: 'List top-level services',
    description:
      'Return the main services in the open place so an agent can orient itself quickly before doing deeper reads.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_services',
    inputSchema: emptyInputSchema,
  }),
  defineTool({
    name: 'get_file_tree',
    title: 'Inspect the synced file tree',
    description:
      'Walk the local workspace on disk. This is optimized for Rojo-style projects and large codebases.',
    category: 'project',
    safety: 'read',
    source: 'server',
    localHandler: 'get_file_tree',
    inputSchema: z.object({
      root: z.string().min(1).optional(),
      maxDepth: z.number().int().min(1).max(12).default(6),
      includeHidden: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'search_files',
    title: 'Search synced files on disk',
    description:
      'Search file names and script contents from the local workspace using ripgrep when available with a safe fallback otherwise.',
    category: 'project',
    safety: 'read',
    source: 'server',
    localHandler: 'search_files',
    inputSchema: z.object({
      query: z.string().min(1),
      glob: z.string().optional(),
      mode: z.enum(['content', 'path', 'both']).default('both'),
      maxResults: z.number().int().min(1).max(200).default(50),
      caseSensitive: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'search_objects',
    title: 'Search live instances',
    description:
      'Search by object name, class name, or path across the open DataModel with optional scoping and result limiting.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'search_objects',
    inputSchema: z.object({
      query: z.string().min(1),
      root: instanceTargetSchema.optional(),
      className: z.string().min(1).optional(),
      limit: z.number().int().min(1).max(200).default(50),
    }),
  }),
  defineTool({
    name: 'get_instance_properties',
    title: 'Read instance properties',
    description:
      'Return properties for a specific instance, including Roblox typed values like Color3, UDim2, and Enum items.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_instance_properties',
    inputSchema: z.object({
      target: instanceTargetSchema,
      properties: z.array(z.string().min(1)).max(100).optional(),
    }),
  }),
  defineTool({
    name: 'get_instance_children',
    title: 'Read child instances',
    description:
      'Return direct or nested child instances for the target with a compact serialized representation.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_instance_children',
    inputSchema: z.object({
      target: instanceTargetSchema,
      maxDepth: z.number().int().min(1).max(6).default(1),
    }),
  }),
  defineTool({
    name: 'search_by_property',
    title: 'Find objects by property',
    description:
      'Search the live hierarchy for instances whose property values match a specific literal or partial string.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'search_by_property',
    inputSchema: z.object({
      property: z.string().min(1),
      value: propertyValueSchema.optional(),
      contains: z.string().optional(),
      className: z.string().min(1).optional(),
      root: instanceTargetSchema.optional(),
      limit: z.number().int().min(1).max(200).default(50),
    }),
  }),
  defineTool({
    name: 'get_class_info',
    title: 'Get curated class guidance',
    description:
      'Return class guidance tuned for Roblox workflows, with especially strong coverage for UI and scripting classes.',
    category: 'project',
    safety: 'read',
    source: 'server',
    localHandler: 'get_class_info',
    inputSchema: z.object({
      className: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'get_selection',
    title: 'Inspect the Studio selection',
    description:
      'Return the current Studio selection, including resolved paths and common identifying metadata.',
    category: 'project',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_selection',
    inputSchema: emptyInputSchema,
  }),
] as const;
