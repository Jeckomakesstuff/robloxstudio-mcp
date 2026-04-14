import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(__dirname, '..');
const bundlePath = path.join(packageRoot, 'dist', 'RobloxStudioMcp.lua');
const pluginsDir = path.join(
  process.env.LOCALAPPDATA ?? '',
  'Roblox',
  'Plugins',
);
const installPath = path.join(pluginsDir, 'RobloxStudioMcp.lua');

if (!process.env.LOCALAPPDATA) {
  throw new Error('LOCALAPPDATA is not defined. This installer currently targets Windows.');
}

await mkdir(pluginsDir, { recursive: true });
await copyFile(bundlePath, installPath);

process.stdout.write(`Installed plugin to ${installPath}\n`);
