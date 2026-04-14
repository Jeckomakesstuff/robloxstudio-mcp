import { z } from 'zod';

import {
  defineTool,
  instanceTargetSchema,
  themeTokenSetSchema,
  uiComponentSpecSchema,
  uiLayoutSpecSchema,
} from '../helpers.js';

const themeNameSchema = z
  .enum(['slate', 'ocean', 'sunrise', 'forest', 'mono'])
  .default('slate');

export const uiTools = [
  defineTool({
    name: 'create_ui_screen',
    title: 'Create a ScreenGui scaffold',
    description:
      'Create a polished ScreenGui shell with a root container and safe defaults for IgnoreGuiInset, ResetOnSpawn, and display order.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'create_ui_screen',
    inputSchema: z.object({
      name: z.string().min(1),
      parent: instanceTargetSchema.optional(),
      themeName: themeNameSchema,
      includeRootFrame: z.boolean().default(true),
    }),
  }),
  defineTool({
    name: 'create_ui_component',
    title: 'Create a reusable UI component',
    description:
      'Create a focused UI component like a button, panel, modal, inventory slot, or shop card using Roblox-friendly defaults.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'create_ui_component',
    inputSchema: z.object({
      component: uiComponentSpecSchema,
    }),
  }),
  defineTool({
    name: 'update_ui_layout',
    title: 'Apply or update layout helpers',
    description:
      'Apply UIListLayout, UIGridLayout, UIPadding, UIScale, or aspect constraints in a structured way.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'update_ui_layout',
    inputSchema: z.object({
      target: instanceTargetSchema,
      layout: uiLayoutSpecSchema,
    }),
  }),
  defineTool({
    name: 'apply_ui_theme',
    title: 'Apply a theme token set',
    description:
      'Apply a named theme or explicit design tokens recursively to a UI tree, with sensible mappings for common GUI properties.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'apply_ui_theme',
    inputSchema: z.object({
      target: instanceTargetSchema,
      themeName: themeNameSchema.optional(),
      tokens: themeTokenSetSchema.optional(),
      recursive: z.boolean().default(true),
    }),
  }),
  defineTool({
    name: 'generate_hud_scaffold',
    title: 'Generate a gameplay HUD scaffold',
    description:
      'Create a HUD-oriented ScreenGui with top bar, side rail, action tray, and notification anchor points.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'generate_hud_scaffold',
    inputSchema: z.object({
      name: z.string().min(1).default('HUD'),
      parent: instanceTargetSchema.optional(),
      themeName: themeNameSchema,
    }),
  }),
  defineTool({
    name: 'generate_shop_ui',
    title: 'Generate a shop UI',
    description:
      'Create a usable in-game shop scaffold with item listing, preview panel, purchase call to action, and currency header.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'generate_shop_ui',
    inputSchema: z.object({
      name: z.string().min(1).default('ShopUI'),
      parent: instanceTargetSchema.optional(),
      themeName: themeNameSchema,
    }),
  }),
  defineTool({
    name: 'generate_inventory_ui',
    title: 'Generate an inventory UI',
    description:
      'Create an inventory layout with slots, details panel, category controls, and responsive list behavior.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'generate_inventory_ui',
    inputSchema: z.object({
      name: z.string().min(1).default('InventoryUI'),
      parent: instanceTargetSchema.optional(),
      themeName: themeNameSchema,
    }),
  }),
  defineTool({
    name: 'generate_settings_ui',
    title: 'Generate a settings menu',
    description:
      'Create a settings interface scaffold with rows, toggles, labels, and navigation framing.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'generate_settings_ui',
    inputSchema: z.object({
      name: z.string().min(1).default('SettingsUI'),
      parent: instanceTargetSchema.optional(),
      themeName: themeNameSchema,
    }),
  }),
  defineTool({
    name: 'validate_ui_responsiveness',
    title: 'Check UI responsiveness',
    description:
      'Inspect a UI tree for common Roblox responsiveness problems like hard-coded offsets, missing anchors, and non-scaling containers.',
    category: 'ui',
    safety: 'read',
    source: 'plugin',
    pluginCommand: 'validate_ui_responsiveness',
    inputSchema: z.object({
      target: instanceTargetSchema,
      strict: z.boolean().default(false),
    }),
  }),
  defineTool({
    name: 'normalize_ui_naming',
    title: 'Normalize UI naming',
    description:
      'Rename selected or scoped UI instances into cleaner, more predictable component names.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'normalize_ui_naming',
    inputSchema: z.object({
      target: instanceTargetSchema.optional(),
      preferPascalCase: z.boolean().default(true),
      includeDescendants: z.boolean().default(true),
    }),
  }),
  defineTool({
    name: 'convert_selection_to_component',
    title: 'Convert selection into a component root',
    description:
      'Wrap the current selection inside a component root, preserving hierarchy while preparing it for reuse.',
    category: 'ui',
    safety: 'write',
    source: 'plugin',
    pluginCommand: 'convert_selection_to_component',
    inputSchema: z.object({
      name: z.string().min(1),
      parent: instanceTargetSchema.optional(),
      componentClass: z.enum(['Frame', 'CanvasGroup', 'Folder']).default('Frame'),
    }),
  }),
] as const;
