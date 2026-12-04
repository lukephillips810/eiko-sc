import { CATALOG, CONTEXT_DOCS, HARNESS_PARTS, STATUS_TEXT, type CatalogEntry } from './catalog.js';
import { buildProposals } from './proposals.js';
import type { Finding, Part, ScanFile, ScanInput, ScanResult, Snapshot } from './types.js';

export const SCANNER_VERSION = 1;
/** Max files considered; harness agents may send long `git ls-files` lists. */
export const MAX_FILES = 5000;
/** Content beyond this is ignored per file. */
export const MAX_CONTENT = 64_000;

const IGNORED_DIR = /(^|\/)(node_modules|\.git|dist|build|\.next|\.nuxt|\.svelte-kit|\.turbo|coverage|\.venv|venv|__pycache__|vendor|\.cache|out)\//;
/** Never read these, even when content is supplied. */
const SECRET_FILE = /(^|\/)(\.env(\..*)?|.*\.(pem|key|p12|pfx|keystore)|id_(rsa|ed25519|ecdsa)(\.pub)?|credentials(\.json)?|\.npmrc|\.netrc)$/i;

export function isSecretPath(path: string): boolean {
  return SECRET_FILE.test(path) && !/\.env\.(example|sample|template)$/i.test(path);
}

export function isIgnoredPath(path: string): boolean {
  return IGNORED_DIR.test(path);
}

/** Normalises paths, drops ignored folders and strips content from secret files. */
export function normaliseFiles(files: ScanFile[]): ScanFile[] {
  const seen = new Set<string>();
  const out: ScanFile[] = [];
  for (const f of files) {
    if (!f || typeof f.path !== 'string') continue;
    const path = f.path.replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '').trim();
    if (!path || path.includes('..') || seen.has(path) || isIgnoredPath(path)) continue;
    seen.add(path);
    const content = isSecretPath(path) || typeof f.content !== 'string' ? undefined : f.content.slice(0, MAX_CONTENT);
    out.push({ path, content });
    if (out.length >= MAX_FILES) break;
  }
  return out;
}

interface Manifest { path: string; deps: Record<string, string>; scripts: Record<string, string> }

function readJson(content: string | undefined): Record<string, unknown> | null {
  if (!content) return null;
  try {
    const value: unknown = JSON.parse(content);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function asStringMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) if (typeof v === 'string') out[k] = v;
  return out;
}

function readManifests(files: ScanFile[]): Manifest[] {
  return files
    .filter((f) => /(^|\/)package\.json$/.test(f.path) && f.path.split('/').length <= 3)
    .map((f) => {
      const json = readJson(f.content);
      if (!json) return null;
      return {
        path: f.path,
        deps: { ...asStringMap(json.dependencies), ...asStringMap(json.devDependencies), ...asStringMap(json.peerDependencies) },
        scripts: f.path === 'package.json' ? asStringMap(json.scripts) : {},
      };
    })
    .filter((m): m is Manifest => m !== null);
}

function depMatches(pattern: string, dep: string): boolean {
  return pattern.endsWith('*') ? dep.startsWith(pattern.slice(0, -1)) : dep === pattern;
}

function cleanVersion(v: string | undefined): string | undefined {
  if (!v) return undefined;
  const m = v.match(/\d+(\.\d+){0,2}/);
  return m ? m[0] : undefined;
}

function detectCatalog(entry: CatalogEntry, files: ScanFile[], manifests: Manifest[], pyText: string): Part | null {
  const evidence: string[] = [];
  let version: string | undefined;
  let configured = false;
  for (const m of manifests) {
    for (const pattern of entry.deps ?? []) {
      const dep = Object.keys(m.deps).find((d) => depMatches(pattern, d));
      if (dep) {
        if (!evidence.includes(m.path)) evidence.push(m.path);
        version ??= cleanVersion(m.deps[dep]);
      }
    }
  }
  for (const f of files) {
    if ((entry.configFiles ?? []).some((re) => re.test(f.path))) {
      configured = true;
      if (evidence.length < 4 && !evidence.includes(f.path)) evidence.push(f.path);
    } else if ((entry.files ?? []).some((re) => re.test(f.path))) {
      const shown = f.path.split('/').slice(0, 2).join('/');
      if (evidence.length < 4 && !evidence.includes(shown)) evidence.push(shown);
    }
  }
  if (entry.py && pyText && entry.py.some((w) => new RegExp(`(^|[\\s"'\\[,])${w}([\\s=<>~!\\[;"',]|$)`, 'im').test(pyText))) {
    evidence.push('requirements');
  }
  if (!evidence.length) return null;
  const status = entry.group === 'agents' ? 'detected' : configured ? 'configured' : 'in-source';
  return {
    id: entry.id, name: entry.name, group: entry.group, kind: entry.kind, note: entry.note,
    status, statusText: STATUS_TEXT[status], evidence, logo: entry.logo, color: entry.color, version,
  };
}

function contextParts(files: ScanFile[]): Part[] {
  const parts: Part[] = [];
  for (const doc of CONTEXT_DOCS) {
    const hit = files.find((f) => doc.pattern.test(f.path));
    if (!hit) continue;
    parts.push({
      id: `doc:${hit.path}`, name: hit.path.split('/').pop() ?? hit.path, group: 'context', kind: doc.kind, note: doc.note,
      status: 'present', statusText: STATUS_TEXT.present, evidence: [hit.path], color: '111,169,142', logo: 'doc',
    });
  }
  for (const folder of ['docs', 'context']) {
    const md = files.filter((f) => f.path.startsWith(`${folder}/`) && /\.mdx?$/i.test(f.path) && f.path !== 'docs/stack-map.md');
    if (md.length) {
      parts.push({
        id: `doc:${folder}/`, name: `${folder}/`, group: 'context', kind: 'Docs folder',
        note: `${md.length} Markdown file${md.length === 1 ? '' : 's'} agents can read.`,
        status: 'present', statusText: STATUS_TEXT.present, evidence: md.slice(0, 4).map((f) => f.path), color: '111,169,142', logo: 'folder',
      });
    }
  }
  const knownTop = new Set(parts.map((p) => p.evidence[0]));
  const extraTop = files.filter((f) => /^[^/]+\.md$/i.test(f.path) && !knownTop.has(f.path) && !/^(CHANGELOG|LICENSE|CODE_OF_CONDUCT|SECURITY)\.md$/i.test(f.path));
  for (const f of extraTop.slice(0, 3)) {
    parts.push({
      id: `doc:${f.path}`, name: f.path, group: 'context', kind: 'Project doc', note: 'Top-level project document.',
      status: 'present', statusText: STATUS_TEXT.present, evidence: [f.path], color: '111,169,142', logo: 'doc',
    });
  }
  return parts;
}

function agentExtras(files: ScanFile[]): Part[] {
  const parts: Part[] = [];
  const mcp = files.find((f) => f.path === '.mcp.json' || f.path === '.cursor/mcp.json');
  const servers = Object.keys((readJson(mcp?.content)?.mcpServers as Record<string, unknown> | undefined) ?? {}).slice(0, 6);
  for (const name of servers) {
    parts.push({
      id: `mcp:${name}`, name, group: 'agents', kind: 'MCP server', note: `MCP server configured in ${mcp?.path}.`,
      status: 'configured', statusText: STATUS_TEXT.configured, evidence: [mcp?.path ?? '.mcp.json'], color: '96,112,120', logo: 'plug',
    });
  }
  const skills = new Set(files.map((f) => f.path.match(/^\.claude\/skills\/([^/]+)\/SKILL\.md$/)?.[1]).filter(Boolean));
  if (skills.size) {
    parts.push({
      id: 'claude-skills', name: `Skills (${skills.size})`, group: 'agents', kind: 'Claude Code skills',
      note: `Project skills: ${[...skills].slice(0, 6).join(', ')}${skills.size > 6 ? '…' : ''}.`,
      status: 'detected', statusText: STATUS_TEXT.detected, evidence: ['.claude/skills/'], color: '217,119,87', logo: 'spark',
    });
  }
  const commands = files.filter((f) => /^\.claude\/commands\/.+\.md$/.test(f.path));
  if (commands.length) {
    parts.push({
      id: 'claude-commands', name: `Commands (${commands.length})`, group: 'agents', kind: 'Claude Code commands',
      note: 'Custom slash commands for this repo.', status: 'detected', statusText: STATUS_TEXT.detected,
      evidence: ['.claude/commands/'], color: '217,119,87', logo: 'terminal',
    });
  }
  return parts;
}

function packageManager(files: ScanFile[]): { name?: string; locks: string[] } {
  const locks = [
    ['package-lock.json', 'npm'], ['yarn.lock', 'yarn'], ['pnpm-lock.yaml', 'pnpm'], ['bun.lockb', 'bun'], ['bun.lock', 'bun'],
  ].filter(([file]) => files.some((f) => f.path === file));
  return { name: locks[0]?.[1], locks: locks.map(([file]) => file) };
}

function findings(parts: Part[], files: ScanFile[], locks: string[]): Finding[] {
  const out: Finding[] = [];
  const unchecked = parts.filter((p) => (p.group === 'build' || p.group === 'services') && (p.status === 'in-source' || p.status === 'configured'));
  if (unchecked.length) {
    out.push({
      id: 'unchecked', partIds: unchecked.map((p) => p.id),
      title: `${unchecked.length} part${unchecked.length === 1 ? ' hasn’t' : 's haven’t'} been checked at runtime`,
      body: 'They are declared in your code, but nothing has confirmed they run. Eiko can watch them once runtime checks are on.',
    });
  }
  const has = (re: RegExp) => files.some((f) => re.test(f.path));
  if (!has(/^AGENTS\.md$/) && !has(/^CLAUDE\.md$/)) {
    out.push({
      id: 'no-agent-doc', partIds: parts.filter((p) => p.group === 'agents').map((p) => p.id),
      title: 'Agents start without instructions',
      body: 'Your project has no shared project instructions, so every coding agent session starts by guessing how it works.',
    });
  }
  if (locks.length > 1) {
    out.push({ id: 'two-lockfiles', partIds: [], title: 'More than one package manager', body: `Found ${locks.join(' and ')}. Agents may install with the wrong one.` });
  }
  const testing = parts.some((p) => p.kind === 'Testing') || has(/\.(test|spec)\.[cm]?[jt]sx?$/) || has(/(^|\/)tests?\//);
  if (!testing && files.length > 10) {
    out.push({ id: 'no-tests', partIds: [], title: 'No tests found', body: 'No test runner or test files, so nothing checks a change before it ships.' });
  }
  if (has(/(^|\/)\.env(\.[\w-]+)?$/) && !has(/\.env\.(example|sample|template)$/)) {
    out.push({ id: 'no-env-example', partIds: [], title: 'No .env.example', body: 'There are env files but no example, so a new machine or agent can’t tell which variables are needed. Eiko never reads .env values.' });
  }
  return out.slice(0, 5);
}

/** Turns a list of project files into the ecosystem map Eiko shows. */
export function scanProject(input: ScanInput): ScanResult {
  const files = normaliseFiles(input.files ?? []);
  const manifests = readManifests(files);
  const pyText = files.filter((f) => /^(requirements[\w-]*\.txt|pyproject\.toml|Pipfile)$/.test(f.path)).map((f) => f.content ?? '').join('\n');

  const parts: Part[] = [];
  for (const entry of CATALOG) {
    const part = detectCatalog(entry, files, manifests, pyText);
    if (part) parts.push(part);
  }
  // shadcn/ui is built on Radix; showing both adds noise without information.
  const hasShadcn = parts.some((p) => p.id === 'shadcn');
  let kept = parts.filter((p) => !(hasShadcn && p.id === 'radix'));

  const harnessPart = input.harness ? HARNESS_PARTS[input.harness.toLowerCase()] : undefined;
  if (harnessPart) {
    const entry = CATALOG.find((e) => e.id === harnessPart);
    if (kept.some((p) => p.id === harnessPart)) {
      kept = kept.map((p): Part => (p.id === harnessPart ? { ...p, status: 'connected', statusText: STATUS_TEXT.connected } : p));
    } else if (entry) {
      kept = [...kept, { id: entry.id, name: entry.name, group: 'agents', kind: entry.kind, note: entry.note, status: 'connected', statusText: STATUS_TEXT.connected, evidence: [], logo: entry.logo, color: entry.color }];
    }
  }

  const all = [...kept, ...contextParts(files), ...agentExtras(files)].slice(0, 48);
  const pm = packageManager(files);
  const scripts = manifests.find((m) => m.path === 'package.json')?.scripts ?? {};
  const runner = pm.name === 'yarn' ? 'yarn' : pm.name === 'pnpm' ? 'pnpm' : pm.name === 'bun' ? 'bun run' : 'npm run';
  const commands = ['dev', 'build', 'test', 'lint', 'typecheck', 'start']
    .filter((k) => scripts[k])
    .map((k) => ({ name: `${runner} ${k}`, command: scripts[k].slice(0, 160) }));

  const name = (input.name ?? '').trim().slice(0, 120) || 'My project';
  const stackParts = all.filter((p) => p.group === 'build' && /framework|Language|Build tool/i.test(p.kind)).slice(0, 3).map((p) => p.name);
  const snapshot: Snapshot = {
    version: SCANNER_VERSION,
    name,
    harness: input.harness?.slice(0, 60),
    stack: stackParts.join(' + '),
    packageManager: pm.name,
    stats: { files: files.length, read: files.filter((f) => typeof f.content === 'string').length, parts: all.length },
    parts: all,
    findings: findings(all, files, pm.locks),
    commands,
  };
  return { snapshot, proposals: buildProposals(snapshot, files) };
}

