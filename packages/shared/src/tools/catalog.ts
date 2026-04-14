import type { ToolDefinition } from './helpers.js';
import { attributeTools } from './definitions/attributes.js';
import { editingTools } from './definitions/editing.js';
import { executionTools } from './definitions/execution.js';
import { projectTools } from './definitions/project.js';
import { scriptTools } from './definitions/scripts.js';
import { uiTools } from './definitions/ui.js';

export const toolCatalog = [
  ...projectTools,
  ...editingTools,
  ...uiTools,
  ...scriptTools,
  ...attributeTools,
  ...executionTools,
] satisfies ToolDefinition[];

export type ToolName = (typeof toolCatalog)[number]['name'];

export const toolCatalogByName = new Map(toolCatalog.map((tool) => [tool.name, tool]));
