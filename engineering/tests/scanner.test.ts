import { describe, expect, it } from 'vitest';

import { normaliseFiles, scanProject } from '../src/lib/scanner/index.js';

const pkg = (deps: Record<string, string>, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ name: 'demo', dependencies: deps, ...extra });

describe('scanProject', () => {
  it('never keeps content from secret files', () => {
    const files = normaliseFiles([
      { path: '.env', content: 'SECRET=1' },
      { path: '.env.local', content: 'SECRET=2' },
      { path: 'certs/server.pem', content: 'x' },
      { path: '.env.example', content: 'SECRET=' },
      { path: 'node_modules/react/package.json', content: '{}' },
      { path: '../escape.md', content: 'x' },
    ]);
    expect(files.find((f) => f.path === '.env')?.content).toBeUndefined();
    expect(files.find((f) => f.path === '.env.local')?.content).toBeUndefined();
    expect(files.find((f) => f.path === 'certs/server.pem')?.content).toBeUndefined();
    expect(files.find((f) => f.path === '.env.example')?.content).toBe('SECRET=');
    expect(files.some((f) => f.path.startsWith('node_modules'))).toBe(false);
    expect(files.some((f) => f.path.includes('..'))).toBe(false);
  });

  it('proposes AGENTS.md when no agent instructions exist, and flags it', () => {
    const { snapshot, proposals } = scanProject({
      name: 'bare',
      files: [{ path: 'package.json', content: pkg({ next: '15.0.0', react: '19.0.0', stripe: '17.0.0' }, { scripts: { dev: 'next dev', build: 'next build' } }) }],
    });
    expect(proposals.map((p) => p.key)).toEqual(['stack-map', 'agents-md']);
    expect(snapshot.findings.map((f) => f.id)).toContain('no-agent-doc');
    const agents = proposals.find((p) => p.key === 'agents-md');
    expect(agents?.content).toContain('npm run dev');
    expect(agents?.filePath).toBe('AGENTS.md');
  });

  it('marks the syncing harness as connected and suggests a CLAUDE.md import', () => {
    const { snapshot, proposals } = scanProject({
      name: 'h', harness: 'claude-code',
      files: [{ path: 'AGENTS.md', content: '# hi' }, { path: 'package.json', content: pkg({ vite: '7.0.0' }) }],
    });
    const claude = snapshot.parts.find((p) => p.id === 'claude-code');
    expect(claude?.status).toBe('connected');
    const imp = proposals.find((p) => p.key === 'claude-md-import');
    expect(imp?.content).toContain('@AGENTS.md');
  });

  it('reads MCP servers, skills and Python frameworks', () => {
    const { snapshot } = scanProject({
      name: 'py',
      files: [
        { path: 'requirements.txt', content: 'fastapi==0.115\nopenai>=1.0\n' },
        { path: '.mcp.json', content: JSON.stringify({ mcpServers: { github: {}, supabase: {} } }) },
        { path: '.claude/skills/deploy/SKILL.md' },
        { path: '.env' },
      ],
    });
    const ids = snapshot.parts.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['python', 'fastapi', 'openai', 'mcp:github', 'mcp:supabase', 'claude-skills']));
    expect(snapshot.findings.map((f) => f.id)).toContain('no-env-example');
  });

  it('survives junk input', () => {
    const { snapshot } = scanProject({ files: [{ path: 'package.json', content: '{not json' }, { path: '' }] });
    expect(snapshot.name).toBe('My project');
    expect(snapshot.parts).toEqual([]);
  });
});

