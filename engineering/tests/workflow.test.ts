import { expect, it } from 'vitest';
import { scanProject } from '../src/lib/scanner';
import { sanitizeScanFile } from '../src/lib/import/sanitize';
import { IslandTrial } from '../src/lib/frontier/island';
import { evaluatePolicy, categoryForPaths, usageFromReceipts, type Policy } from '../src/lib/policy/evaluate';
import { deliverRelease, type DeliveryProvider } from '../src/lib/frontier/delivery';
import { approvalBlock, type FrontierState, type Island } from '../src/lib/frontier/model';
import { attemptSummary, buildMemory } from '../src/lib/frontier/memory';

it('passes sanitized project metadata through proposal, trial, policy and synthetic delivery', async () => {
  const marker = 'fixture-private-value';
  const files = [
    { path: 'package.json', content: JSON.stringify({ dependencies: { react: '19.0.0' }, scripts: { build: `echo ${marker}` } }) },
    { path: '.env', content: marker },
    { path: '.mcp.json', content: JSON.stringify({ mcpServers: { demo: { type: 'stdio', args: [marker], env: { TOKEN: marker } } } }) },
  ].map(sanitizeScanFile);
  expect(JSON.stringify(files)).not.toContain(marker);
  const scan = scanProject({ name: 'Synthetic project', files });
  const proposal = scan.proposals.find(p => p.key === 'stack-map')!;
  expect(proposal.content).toContain('React');
  expect(proposal.content).not.toContain(marker);
  const hash = 'c'.repeat(64);
  const trial = new IslandTrial({ projectId: 'sample', sourceRevision: 'a'.repeat(40), candidateId: proposal.key, candidateVersion: hash }, null, {
    execute: async () => ({ summary: 'Synthetic artifact checks', checks: [{ label: 'Expected heading', passed: proposal.content.startsWith('# Stack map') }], artifact: { name: proposal.filePath, content: proposal.content, sha256: hash } }),
  });
  await trial.run();
  expect(trial.snapshot().phase).toBe('passed');
  const policy: Policy = { id: 'sample-policy', version: 1, mode: 'scoped', categories: ['docs'], limits: { changesPerDay: 1, spendPerWeekUsd: 0 }, setBy: 'synthetic-owner', setAt: '2026-01-01T00:00:00Z' };
  const decision = evaluatePolicy(policy, { category: categoryForPaths([proposal.filePath]), trialPassed: true, sourceCurrent: true, maxCostUsd: 0 }, usageFromReceipts([], '2026-01-02T00:00:00Z'));
  expect(decision.allowed).toBe(true);
  const candidate = { repository: 'example/demo', projectId: 'sample', baseCommit: 'a'.repeat(40), candidateTree: 'b'.repeat(40), patchSha256: hash, previousDeploymentId: 'old' };
  const calls: string[] = [];
  const provider: DeliveryProvider = {
    inspectTarget: async () => { calls.push('inspect'); return { baseCommit: candidate.baseCommit, productionDeploymentId: 'old' }; },
    deploy: async a => { calls.push('deploy-stub'); return { id: 'synthetic-deployment', projectId: a.projectId, candidateTree: a.candidateTree, environment: a.environment, url: 'https://preview.example.com' }; },
    verify: async d => { calls.push('verify-stub'); return { deploymentId: d.id, passed: true, detail: 'Synthetic contract check' }; },
  };
  expect((await deliverRelease(candidate, { ...candidate, operationId: 'sample-operation', environment: 'preview' }, provider)).status).toBe('verified');
  expect(calls).toEqual(['inspect', 'deploy-stub', 'verify-stub']);
  // This test exercises the provider contract; it deploys nothing.
});

function state(): { state: FrontierState; island: Island } {
  const island: Island = { id: 'draft', releaseId: 'release', workflowId: 'workflow', dx: 0, dy: 0, createdAt: '2026-01-01', revisions: [{ n: 1, settings: { policy: 'strict' }, createdAt: '2026-01-01', note: 'Synthetic revision' }], status: 'draft' };
  // Only fields read by the pure selectors are supplied; no production state is loaded.
  const state = { projectId: 'sample', islands: [island], constraints: [], fits: [], releases: [], decisions: [{ releaseId: 'release', product: 'Fixture', version: '1', kind: 'saved', at: '2026-01-01' }], receipts: [], target: { baseCommit: 'base', options: [{ action: 'patch', available: true }] }, runs: [{ id: 'run', islandId: 'draft', revision: 1, baseCommit: 'base', status: 'passed', mode: 'fresh', startedAt: '2026-01-01', cases: [], events: [], diff: [], branch: { name: 'sample/trial', headSha: 'a'.repeat(40), baseSha: 'b'.repeat(40), retained: 'pruned' } }] } as unknown as FrontierState;
  return { state, island };
}
it('blocks approval after revision or target drift and preserves pruned attempts in memory', () => {
  const fixture = state();
  expect(approvalBlock(fixture.state, fixture.island, 'patch')).toBeNull();
  expect(attemptSummary(fixture.state, fixture.island)).toMatchObject({ tried: 1, pruned: 1, leftEiko: false });
  expect(buildMemory(fixture.state).totals).toMatchObject({ attempts: 1, pruned: 1 });
  fixture.state.target.baseCommit = 'new-base';
  expect(approvalBlock(fixture.state, fixture.island, 'patch')).toContain('target base');
  fixture.island.revisions.push({ n: 2, settings: { policy: 'recover' }, createdAt: '2026-01-02', note: 'Changed' });
  expect(approvalBlock(fixture.state, fixture.island, 'patch')).toContain('edited to r2');
});
