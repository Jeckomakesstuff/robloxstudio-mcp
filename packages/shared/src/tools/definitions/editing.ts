import { z } from 'zod';

import {
  calculatedPropertySpecSchema,
  defineTool,
  instanceTargetSchema,
  objectSpecSchema,
  propertyMapSchema,
  propertyValueSchema,
  relativePropertySpecSchema,
} from '../helpers.js';

export const editingTools = [
  defineTool({
    name: 'create_object',
    title: 'Create a single instance',
    description:
      'Create one Roblox instance under a parent with optional naming. This is the safest low-level object creation tool.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'create_object',
    inputSchema: z.object({
      className: z.string().min(1),
      name: z.string().min(1).optional(),
      parent: instanceTargetSchema,
    }),
  }),
  defineTool({
    name: 'create_object_with_properties',
    title: 'Create an instance tree with properties',
    description:
      'Create an object and immediately apply properties, attributes, tags, and optional children in a single transaction.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'create_object_with_properties',
    inputSchema: z.object({
      object: objectSpecSchema,
    }),
  }),
  defineTool({
    name: 'mass_create_objects',
    title: 'Batch-create instances',
    description:
      'Create several objects in one round trip. This is optimized for UI trees and prefab-style generation.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'mass_create_objects',
    inputSchema: z.object({
      objects: z.array(objectSpecSchema).min(1).max(100),
    }),
  }),
  defineTool({
    name: 'delete_object',
    title: 'Delete an instance',
    description:
      'Destroy an instance and its descendants. This requires explicit confirmation when confirmation mode is enabled.',
    category: 'editing',
    safety: 'destructive',
    source: 'plugin',
    pluginCommand: 'delete_object',
    inputSchema: z.object({
      target: instanceTargetSchema,
      confirm: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'clone_instance',
    title: 'Clone an instance',
    description:
      'Clone an instance, optionally move it to a new parent, and optionally rename it after cloning.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'clone_instance',
    inputSchema: z.object({
      target: instanceTargetSchema,
      parent: instanceTargetSchema.optional(),
      name: z.string().min(1).optional(),
    }),
  }),
  defineTool({
    name: 'smart_duplicate',
    title: 'Duplicate with auto-offsets',
    description:
      'Duplicate one or more copies of an instance and optionally nudge position-like properties between copies.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'smart_duplicate',
    inputSchema: z.object({
      target: instanceTargetSchema,
      copies: z.number().int().min(1).max(25).default(1),
      parent: instanceTargetSchema.optional(),
      renamePattern: z.string().optional(),
      positionOffset: propertyMapSchema.optional(),
    }),
  }),
  defineTool({
    name: 'reparent_instance',
    title: 'Move an instance',
    description:
      'Move an existing instance under a different parent without recreating it.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'reparent_instance',
    inputSchema: z.object({
      target: instanceTargetSchema,
      newParent: instanceTargetSchema,
    }),
  }),
  defineTool({
    name: 'set_property',
    title: 'Set one property',
    description:
      'Set a single property on an instance using validated Roblox-aware value encoding.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'set_property',
    inputSchema: z.object({
      target: instanceTargetSchema,
      property: z.string().min(1),
      value: propertyValueSchema,
    }),
  }),
  defineTool({
    name: 'mass_set_property',
    title: 'Batch-set properties',
    description:
      'Apply a single property to many targets or apply several explicit property updates in a single request.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'mass_set_property',
    inputSchema: z.object({
      targets: z.array(instanceTargetSchema).min(1).max(100).optional(),
      property: z.string().min(1).optional(),
      value: propertyValueSchema.optional(),
      updates: z
        .array(
          z.object({
            target: instanceTargetSchema,
            property: z.string().min(1),
            value: propertyValueSchema,
          }),
        )
        .min(1)
        .max(100)
        .optional(),
    }),
  }),
  defineTool({
    name: 'mass_get_property',
    title: 'Batch-read a property',
    description:
      'Read the same property from many targets in one command to reduce round trips on large selections.',
    category: 'editing',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'mass_get_property',
    inputSchema: z.object({
      targets: z.array(instanceTargetSchema).min(1).max(200),
      property: z.string().min(1),
    }),
  }),
  defineTool({
    name: 'set_relative_property',
    title: 'Set a property relative to another value',
    description:
      'Compute a property from another instance or parent value using a constrained relative specification instead of raw code.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'set_relative_property',
    inputSchema: z.object({
      target: instanceTargetSchema,
      property: z.string().min(1),
      spec: relativePropertySpecSchema,
    }),
  }),
  defineTool({
    name: 'set_calculated_property',
    title: 'Set a calculated property',
    description:
      'Compute a numeric property using a limited calculation spec that is safe to validate and replay.',
    category: 'editing',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'set_calculated_property',
    inputSchema: z.object({
      target: instanceTargetSchema,
      property: z.string().min(1),
      calculation: calculatedPropertySpecSchema,
    }),
  }),
] as const;
