import { describe, expect, it } from 'vitest';

import { toolCatalog } from './catalog.js';

describe('toolCatalog', () => {
  it('contains unique tool names', () => {
    const names = toolCatalog.map((tool) => tool.name);
    const uniqueNames = new Set(names);

    expect(uniqueNames.size).toBe(names.length);
  });

  it('covers the first release tool surface', () => {
    expect(toolCatalog.length).toBeGreaterThanOrEqual(50);
    expect(toolCatalog.some((tool) => tool.name === 'create_ui_screen')).toBe(true);
    expect(toolCatalog.some((tool) => tool.name === 'execute_luau')).toBe(true);
    expect(toolCatalog.some((tool) => tool.name === 'search_files')).toBe(true);
  });
});
