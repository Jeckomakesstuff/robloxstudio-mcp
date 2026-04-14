import { z } from 'zod';

import type { PluginCommandName } from '../protocol/plugin.js';

export type ToolCategory =
  | 'project'
  | 'editing'
  | 'ui'
  | 'scripts'
  | 'attributes'
  | 'execution';

export type ToolSafety = 'read' | 'write' | 'destructive' | 'dangerous';
export type ToolSource = 'server' | 'plugin';
export type LocalToolHandlerName = 'get_file_tree' | 'search_files' | 'get_class_info';

export interface ToolDefinition<TSchema extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  title: string;
  description: string;
  category: ToolCategory;
  safety: ToolSafety;
  source: ToolSource;
  inputSchema: TSchema;
  pluginCommand?: PluginCommandName;
  localHandler?: LocalToolHandlerName;
}

export const emptyInputSchema = z.object({});

export const instanceTargetSchema = z
  .object({
    id: z.string().min(1).optional(),
    path: z.string().min(1).optional(),
  })
  .refine((value) => value.id !== undefined || value.path !== undefined, {
    message: 'Provide either target.id or target.path.',
  });

const primitivePropertyValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);

const color3Schema = z.object({
  type: z.literal('Color3'),
  hex: z.string().regex(/^#?[0-9a-fA-F]{6}$/),
  r: z.number().min(0).max(255),
  g: z.number().min(0).max(255),
  b: z.number().min(0).max(255),
});

const brickColorSchema = z.object({
  type: z.literal('BrickColor'),
  name: z.string().min(1),
  number: z.number().int(),
});

const enumSchema = z.object({
  type: z.literal('Enum'),
  enumType: z.string().min(1),
  value: z.string().min(1),
});

const uDimSchema = z.object({
  type: z.literal('UDim'),
  scale: z.number(),
  offset: z.number(),
});

const uDim2Schema = z.object({
  type: z.literal('UDim2'),
  xScale: z.number(),
  xOffset: z.number(),
  yScale: z.number(),
  yOffset: z.number(),
});

const vector2Schema = z.object({
  type: z.literal('Vector2'),
  x: z.number(),
  y: z.number(),
});

const vector3Schema = z.object({
  type: z.literal('Vector3'),
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

const rectSchema = z.object({
  type: z.literal('Rect'),
  minX: z.number(),
  minY: z.number(),
  maxX: z.number(),
  maxY: z.number(),
});

const numberRangeSchema = z.object({
  type: z.literal('NumberRange'),
  min: z.number(),
  max: z.number(),
});

const numberSequenceSchema = z.object({
  type: z.literal('NumberSequence'),
  keypoints: z
    .array(
      z.object({
        time: z.number().min(0).max(1),
        value: z.number(),
        envelope: z.number().optional(),
      }),
    )
    .min(1),
});

const colorSequenceSchema = z.object({
  type: z.literal('ColorSequence'),
  keypoints: z
    .array(
      z.object({
        time: z.number().min(0).max(1),
        value: color3Schema,
      }),
    )
    .min(1),
});

export const propertyValueSchema: z.ZodType = z.lazy(() =>
  z.union([
    primitivePropertyValueSchema,
    color3Schema,
    brickColorSchema,
    enumSchema,
    uDimSchema,
    uDim2Schema,
    vector2Schema,
    vector3Schema,
    rectSchema,
    numberRangeSchema,
    numberSequenceSchema,
    colorSequenceSchema,
    z.array(propertyValueSchema),
    z.record(z.string(), propertyValueSchema),
  ]),
);

export const propertyMapSchema = z.record(z.string(), propertyValueSchema);
export const attributeMapSchema = z.record(z.string(), propertyValueSchema);
export const tagListSchema = z.array(z.string().min(1)).max(64);

export const objectSpecSchema: z.ZodType = z.lazy(() =>
  z.object({
    className: z.string().min(1),
    name: z.string().min(1).optional(),
    parent: instanceTargetSchema.optional(),
    properties: propertyMapSchema.optional(),
    attributes: attributeMapSchema.optional(),
    tags: tagListSchema.optional(),
    children: z.array(objectSpecSchema).optional(),
  }),
);

export const relativePropertySpecSchema = z.object({
  axis: z.enum(['x', 'y', 'z', 'xy', 'all']).optional(),
  mode: z.enum(['copy', 'sum', 'difference', 'scale', 'center']),
  sourceTarget: instanceTargetSchema.optional(),
  sourceProperty: z.string().min(1).optional(),
  factor: z.number().optional(),
  offset: z.number().optional(),
});

export const calculatedPropertySpecSchema = z.object({
  mode: z.enum(['sum', 'difference', 'multiply', 'divide', 'clamp']),
  sourceProperty: z.string().min(1),
  sourceTarget: instanceTargetSchema.optional(),
  factor: z.number().optional(),
  offset: z.number().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const themeTokenSetSchema = z.object({
  colors: z.record(z.string(), propertyValueSchema).optional(),
  spacing: z.record(z.string(), z.number()).optional(),
  radii: z.record(z.string(), z.number()).optional(),
  text: z.record(z.string(), propertyValueSchema).optional(),
});

export const uiLayoutSpecSchema = z.object({
  kind: z.enum(['list', 'grid', 'page', 'padding', 'aspect', 'scale']),
  properties: propertyMapSchema.optional(),
});

export const uiComponentSpecSchema = z.object({
  type: z.enum([
    'panel',
    'button',
    'label',
    'image',
    'scroll',
    'list',
    'card',
    'modal',
    'inventory_slot',
    'shop_item',
    'settings_row',
  ]),
  name: z.string().min(1).optional(),
  text: z.string().optional(),
  parent: instanceTargetSchema.optional(),
  properties: propertyMapSchema.optional(),
  tokens: themeTokenSetSchema.optional(),
});

export function defineTool<TSchema extends z.ZodTypeAny>(
  definition: ToolDefinition<TSchema>,
): ToolDefinition<TSchema> {
  return definition;
}
