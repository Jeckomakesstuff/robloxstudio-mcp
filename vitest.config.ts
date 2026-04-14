import path from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@roblox-studio-mcp/shared': path.resolve('packages/shared/src/index.ts'),
    },
  },
  test: {
    exclude: ['**/dist/**', '**/node_modules/**'],
  },
});
