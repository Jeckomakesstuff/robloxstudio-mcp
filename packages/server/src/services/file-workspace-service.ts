import { access, readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';

import type { FileSearchMatch, FileTreeNode } from '@roblox-studio-mcp/shared';

import type { ServerConfig } from '../config/load-config.js';
import { RobloxStudioMcpError } from '../utils/errors.js';

const execFile = promisify(execFileCallback);

interface FileTreeOptions {
  root?: string;
  maxDepth?: number;
  includeHidden?: boolean;
}

interface SearchFilesOptions {
  query: string;
  glob?: string;
  mode?: 'content' | 'path' | 'both';
  maxResults?: number;
  caseSensitive?: boolean;
}

export class FileWorkspaceService {
  readonly #config: ServerConfig;
  #hasRipgrep?: boolean;

  constructor(config: ServerConfig) {
    this.#config = config;
  }

  async getFileTree(options: FileTreeOptions): Promise<FileTreeNode> {
    const rootPath = this.resolveWorkspacePath(options.root);
    const maxDepth = options.maxDepth ?? this.#config.defaultFileTreeDepth;
    return this.walkTree(rootPath, maxDepth, options.includeHidden ?? false);
  }

  async searchFiles(options: SearchFilesOptions): Promise<{
    matches: FileSearchMatch[];
    usedRipgrep: boolean;
  }> {
    const normalized = {
      maxResults: options.maxResults ?? this.#config.defaultSearchResultLimit,
      mode: options.mode ?? 'both',
      caseSensitive: options.caseSensitive ?? false,
    };

    const pathMatches =
      normalized.mode === 'path' || normalized.mode === 'both'
        ? await this.searchPaths(options.query, normalized.maxResults)
        : [];

    const contentMatches =
      normalized.mode === 'content' || normalized.mode === 'both'
        ? await this.searchContent({
            query: options.query,
            glob: options.glob,
            caseSensitive: normalized.caseSensitive,
            maxResults: normalized.maxResults,
          })
        : { matches: [], usedRipgrep: false };

    const combined = [...pathMatches, ...contentMatches.matches].slice(
      0,
      normalized.maxResults,
    );

    return {
      matches: combined,
      usedRipgrep: contentMatches.usedRipgrep,
    };
  }

  private resolveWorkspacePath(relativePath?: string): string {
    const candidate = path.resolve(this.#config.workspaceRoot, relativePath ?? '.');
    const workspaceRoot = this.#config.workspaceRoot.toLowerCase();

    if (!candidate.toLowerCase().startsWith(workspaceRoot)) {
      throw new RobloxStudioMcpError(
        'bad_request',
        'Requested path escapes the configured workspace root.',
        { statusCode: 400 },
      );
    }

    return candidate;
  }

  private async walkTree(
    absolutePath: string,
    remainingDepth: number,
    includeHidden: boolean,
  ): Promise<FileTreeNode> {
    const stats = await stat(absolutePath);
    const node: FileTreeNode = {
      name: path.basename(absolutePath),
      path: path.relative(this.#config.workspaceRoot, absolutePath) || '.',
      kind: stats.isDirectory() ? 'directory' : 'file',
    };

    if (!stats.isDirectory() || remainingDepth <= 0) {
      return node;
    }

    const entries = await readdir(absolutePath, { withFileTypes: true });
    const children: FileTreeNode[] = [];

    for (const entry of entries) {
      if (!includeHidden && entry.name.startsWith('.')) {
        continue;
      }

      const childPath = path.join(absolutePath, entry.name);
      children.push(await this.walkTree(childPath, remainingDepth - 1, includeHidden));
    }

    node.children = children.sort((left, right) => left.path.localeCompare(right.path));
    return node;
  }

  private async searchPaths(
    query: string,
    maxResults: number,
  ): Promise<FileSearchMatch[]> {
    const matches: FileSearchMatch[] = [];
    const normalizedQuery = query.toLowerCase();

    const visit = async (directory: string): Promise<void> => {
      if (matches.length >= maxResults) {
        return;
      }

      for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (matches.length >= maxResults) {
          return;
        }

        if (entry.name.startsWith('.')) {
          continue;
        }

        const absolutePath = path.join(directory, entry.name);
        const relativePath = path.relative(this.#config.workspaceRoot, absolutePath);

        if (relativePath.toLowerCase().includes(normalizedQuery)) {
          matches.push({ path: relativePath });
        }

        if (entry.isDirectory()) {
          await visit(absolutePath);
        }
      }
    };

    await visit(this.#config.workspaceRoot);
    return matches;
  }

  private async searchContent(options: {
    query: string;
    glob?: string;
    caseSensitive: boolean;
    maxResults: number;
  }): Promise<{ matches: FileSearchMatch[]; usedRipgrep: boolean }> {
    if (await this.hasRipgrep()) {
      return this.searchContentWithRipgrep(options);
    }

    return {
      matches: await this.searchContentWithNode(options),
      usedRipgrep: false,
    };
  }

  private async hasRipgrep(): Promise<boolean> {
    if (this.#hasRipgrep !== undefined) {
      return this.#hasRipgrep;
    }

    try {
      await execFile('rg', ['--version']);
      this.#hasRipgrep = true;
    } catch {
      this.#hasRipgrep = false;
    }

    return this.#hasRipgrep;
  }

  private async searchContentWithRipgrep(options: {
    query: string;
    glob?: string;
    caseSensitive: boolean;
    maxResults: number;
  }): Promise<{ matches: FileSearchMatch[]; usedRipgrep: boolean }> {
    const args = [
      '--json',
      '--line-number',
      '--column',
      '--max-count',
      String(options.maxResults),
      options.caseSensitive ? '--case-sensitive' : '--ignore-case',
      options.query,
      this.#config.workspaceRoot,
    ];

    if (options.glob) {
      args.unshift('--glob', options.glob);
    }

    const { stdout } = await execFile('rg', args, {
      cwd: this.#config.workspaceRoot,
      maxBuffer: 10 * 1024 * 1024,
    });

    const matches: FileSearchMatch[] = [];

    for (const line of stdout.split(/\r?\n/)) {
      if (!line.trim()) {
        continue;
      }

      const parsed = JSON.parse(line) as {
        type: string;
        data?: {
          path?: { text?: string };
          line_number?: number;
          submatches?: Array<{ start: number; end: number; match?: { text?: string } }>;
          lines?: { text?: string };
        };
      };

      if (parsed.type !== 'match' || !parsed.data?.path?.text) {
        continue;
      }

      const submatch = parsed.data.submatches?.[0];
      matches.push({
        path: path.relative(this.#config.workspaceRoot, parsed.data.path.text),
        line: parsed.data.line_number,
        column: submatch?.start !== undefined ? submatch.start + 1 : undefined,
        excerpt: parsed.data.lines?.text?.trim(),
      });
    }

    return { matches, usedRipgrep: true };
  }

  private async searchContentWithNode(options: {
    query: string;
    caseSensitive: boolean;
    maxResults: number;
  }): Promise<FileSearchMatch[]> {
    const matches: FileSearchMatch[] = [];
    const normalizedQuery = options.caseSensitive
      ? options.query
      : options.query.toLowerCase();

    const visit = async (directory: string): Promise<void> => {
      if (matches.length >= options.maxResults) {
        return;
      }

      for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (matches.length >= options.maxResults) {
          return;
        }

        if (entry.name.startsWith('.') || entry.isDirectory()) {
          if (entry.isDirectory() && !entry.name.startsWith('.')) {
            await visit(path.join(directory, entry.name));
          }
          continue;
        }

        const filePath = path.join(directory, entry.name);
        try {
          await access(filePath);
          const contents = await readFile(filePath, 'utf8');
          const lines = contents.split(/\r?\n/);
          for (let index = 0; index < lines.length; index += 1) {
            const lineText = lines[index] ?? '';
            const haystack = options.caseSensitive ? lineText : lineText.toLowerCase();
            const column = haystack.indexOf(normalizedQuery);
            if (column >= 0) {
              matches.push({
                path: path.relative(this.#config.workspaceRoot, filePath),
                line: index + 1,
                column: column + 1,
                excerpt: lineText.trim(),
              });
            }
            if (matches.length >= options.maxResults) {
              return;
            }
          }
        } catch {
          // Ignore unreadable files.
        }
      }
    };

    await visit(this.#config.workspaceRoot);
    return matches;
  }
}
