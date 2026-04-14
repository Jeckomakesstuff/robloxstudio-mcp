import { z } from 'zod';

import { defineTool, instanceTargetSchema, propertyValueSchema } from '../helpers.js';

export const attributeTools = [
  defineTool({
    name: 'get_attribute',
    title: 'Read an attribute',
    description:
      'Read a single attribute value from an instance with Roblox-aware serialization.',
    category: 'attributes',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_attribute',
    inputSchema: z.object({
      target: instanceTargetSchema,
      name: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'set_attribute',
    title: 'Set an attribute',
    description:
      'Set an attribute on an instance.',
    category: 'attributes',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'set_attribute',
    inputSchema: z.object({
      target: instanceTargetSchema,
      name: z.string().min(1),
      value: propertyValueSchema,
    }),
  }),
  defineTool({
    name: 'get_attributes',
    title: 'Read all attributes',
    description:
      'Return all attributes on an instance as a serialized map.',
    category: 'attributes',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_attributes',
    inputSchema: z.object({
      target: instanceTargetSchema,
    }),
  }),
  defineTool({
    name: 'delete_attribute',
    title: 'Delete an attribute',
    description:
      'Delete one attribute from an instance.',
    category: 'attributes',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'delete_attribute',
    inputSchema: z.object({
      target: instanceTargetSchema,
      name: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'get_tags',
    title: 'Read collection tags',
    description:
      'Return all tags currently applied to an instance.',
    category: 'attributes',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_tags',
    inputSchema: z.object({
      target: instanceTargetSchema,
    }),
  }),
  defineTool({
    name: 'add_tag',
    title: 'Add a collection tag',
    description:
      'Add a CollectionService tag to an instance.',
    category: 'attributes',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'add_tag',
    inputSchema: z.object({
      target: instanceTargetSchema,
      tag: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'remove_tag',
    title: 'Remove a collection tag',
    description:
      'Remove a CollectionService tag from an instance.',
    category: 'attributes',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'remove_tag',
    inputSchema: z.object({
      target: instanceTargetSchema,
      tag: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'get_tagged',
    title: 'Find instances by tag',
    description:
      'Return instances tagged with the provided CollectionService tag.',
    category: 'attributes',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'get_tagged',
    inputSchema: z.object({
      tag: z.string().min(1),
    }),
  }),
] as const;
