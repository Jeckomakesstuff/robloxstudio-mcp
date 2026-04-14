import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PROTOCOL_VERSION, SERVER_VERSION } from '@roblox-studio-mcp/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(__dirname, '..');
const srcRoot = path.join(packageRoot, 'src');
const distRoot = path.join(packageRoot, 'dist');
const entryModule = 'init';

async function collectModuleFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectModuleFiles(absolutePath)));
    } else if (entry.name.endsWith('.luau') || entry.name.endsWith('.lua')) {
      files.push(absolutePath);
    }
  }

  return files;
}

function moduleIdFor(filePath) {
  return path
    .relative(srcRoot, filePath)
    .replace(/\\/g, '/')
    .replace(/\.(luau|lua)$/u, '');
}

function indentBlock(text, prefix = '\t') {
  return text
    .split(/\r?\n/u)
    .map((line) => `${prefix}${line}`)
    .join('\n');
}

function buildVirtualModules() {
  return {
    'core/Generated': [
      'return {',
      `\tprotocolVersion = "${PROTOCOL_VERSION}",`,
      `\tserverVersion = "${SERVER_VERSION}",`,
      '\tpluginVersion = "0.1.0",',
      '\tdefaultServerUrl = "http://127.0.0.1:7357",',
      '}',
    ].join('\n'),
  };
}

function createBundle(modules) {
  const lines = [];
  lines.push('-- Roblox Studio MCP plugin bundle');
  lines.push(`-- Built at ${new Date().toISOString()}`);
  lines.push('local __modules = {}');
  lines.push('local __cache = {}');
  lines.push('');

  for (const [moduleId, source] of Object.entries(modules)) {
    lines.push(`__modules[${JSON.stringify(moduleId)}] = function(requireModule)`);
    lines.push(indentBlock(source.trimEnd()));
    lines.push('end');
    lines.push('');
  }

  lines.push('local function requireModule(moduleId)');
  lines.push('\tlocal cached = __cache[moduleId]');
  lines.push('\tif cached ~= nil then');
  lines.push('\t\treturn cached');
  lines.push('\tend');
  lines.push('\tlocal factory = __modules[moduleId]');
  lines.push('\tif factory == nil then');
  lines.push('\t\terror("Missing bundled module: " .. tostring(moduleId))');
  lines.push('\tend');
  lines.push('\tlocal result = factory(requireModule)');
  lines.push('\tif result == nil then');
  lines.push('\t\tresult = true');
  lines.push('\tend');
  lines.push('\t__cache[moduleId] = result');
  lines.push('\treturn result');
  lines.push('end');
  lines.push('');
  lines.push(`requireModule(${JSON.stringify(entryModule)})`);
  lines.push('');

  return lines.join('\n');
}

async function main() {
  await mkdir(distRoot, { recursive: true });

  const moduleFiles = await collectModuleFiles(srcRoot);
  const modules = buildVirtualModules();

  for (const filePath of moduleFiles) {
    modules[moduleIdFor(filePath)] = await readFile(filePath, 'utf8');
  }

  const bundle = createBundle(modules);
  const outputPath = path.join(distRoot, 'RobloxStudioMcp.lua');
  await writeFile(outputPath, bundle, 'utf8');

  process.stdout.write(`Built plugin bundle: ${outputPath}\n`);
}

await main();
