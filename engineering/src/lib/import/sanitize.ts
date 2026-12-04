import { isSecretPath } from '../scanner/scan.js';
import type { ScanFile } from '../scanner/types.js';

/** Only scanner inputs survive this boundary; raw configuration never becomes map data. */
export function sanitizeMetadataContent(path: string, text: string): string | undefined {
  if (isSecretPath(path)) return undefined;
  if (path === '.mcp.json' || path === '.cursor/mcp.json') {
    try {
      const config = JSON.parse(text);
      if (!config?.mcpServers || typeof config.mcpServers !== 'object' || Array.isArray(config.mcpServers)) return undefined;
      const servers: Record<string, { type?: string }> = Object.create(null);
      for (const [name, value] of Object.entries(config.mcpServers).slice(0, 50)) {
        // Names are labels, never URLs, shell fragments or arbitrary config values.
        if (!/^[a-zA-Z][a-zA-Z0-9._-]{0,63}$/.test(name)) continue;
        const type = value && typeof value === 'object' && 'type' in value ? value.type : undefined;
        servers[name] = typeof type === 'string' && ['stdio', 'sse', 'http', 'streamable-http'].includes(type) ? { type } : {};
      }
      return JSON.stringify({ mcpServers: servers });
    } catch { return undefined; }
  }
  if (/(^|\/)package\.json$/i.test(path)) {
    try {
      const config = JSON.parse(text);
      const metadata: Record<string, unknown> = {};
      for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
        const source = config?.[field];
        if (!source || typeof source !== 'object' || Array.isArray(source)) continue;
        metadata[field] = Object.fromEntries(Object.entries(source)
          .filter(([key]) => /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(key))
          .map(([key, version]) => [key, typeof version === 'string' ? version.match(/\d+(?:\.\d+){0,2}/)?.[0] ?? '*' : '*']));
      }
      // Commands can embed tokens and URL credentials. Keep script presence only.
      if (config?.scripts && typeof config.scripts === 'object') {
        metadata.scripts = Object.fromEntries(['dev', 'build', 'test', 'lint', 'typecheck', 'start']
          .filter((key) => typeof config.scripts[key] === 'string')
          .map((key) => [key, '[configured in package.json; inspect locally]']));
      }
      return JSON.stringify(metadata);
    } catch { return undefined; }
  }
  if (/^(requirements[\w-]*\.txt|pyproject\.toml|Pipfile)$/i.test(path)) {
    // The scanner only checks dependency names, so retain names rather than lines/URLs.
    return text.split('\n').flatMap((line) => {
      const match = line.trim().match(/^["']?([a-zA-Z][a-zA-Z0-9_-]*)(?:[\s"'=<>~!\[;]|$)/);
      return match ? [match[1]] : [];
    }).join('\n');
  }
  // Docs/config are detected by path. Their bodies are not required by this scanner.
  return undefined;
}

export function sanitizeScanFile(file: ScanFile): ScanFile {
  return { path: file.path, content: typeof file.content === 'string' ? sanitizeMetadataContent(file.path, file.content) : undefined };
}
