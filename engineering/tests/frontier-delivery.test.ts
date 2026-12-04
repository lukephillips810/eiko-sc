import { expect, it, vi } from 'vitest';
import { deliverRelease, type DeliveryProvider } from '../src/lib/frontier/delivery';
const candidate = { repository: 'owner/example', projectId: 'project', baseCommit: 'a'.repeat(40), candidateTree: 'b'.repeat(40), patchSha256: 'c'.repeat(64), previousDeploymentId: 'old' };
const approval = { ...candidate, operationId: 'op1', environment: 'production' as const };
function provider(): DeliveryProvider {
  return {
    inspectTarget: vi.fn(async () => ({ baseCommit: candidate.baseCommit, productionDeploymentId: 'old' })),
    deploy: vi.fn(async () => ({ id: 'new', projectId: 'project', candidateTree: candidate.candidateTree, environment: 'production' as const, url: 'https://immutable.example.com' })),
    verify: vi.fn(async () => ({ deploymentId: 'new', passed: true, detail: 'Workflow passed' })),
  };
}
it('requires matching approval before any provider call', async () => {
  const p = provider();
  expect((await deliverRelease(candidate, { ...approval, patchSha256: 'd'.repeat(64) }, p)).status).toBe('failed');
  expect(p.inspectTarget).not.toHaveBeenCalled();
});
it('does not deploy after the target moves', async () => {
  const p = provider(); p.inspectTarget = vi.fn(async () => ({ baseCommit: 'd'.repeat(40), productionDeploymentId: 'old' }));
  expect((await deliverRelease(candidate, approval, p)).status).toBe('failed'); expect(p.deploy).not.toHaveBeenCalled();
});
it('requires workflow evidence from the same deployment and preserves failed deployment identity', async () => {
  const p = provider(); p.verify = vi.fn(async () => ({ deploymentId: 'other', passed: true, detail: 'Wrong deployment' }));
  const result = await deliverRelease(candidate, approval, p);
  expect(result.status).toBe('failed'); expect(result.deployment?.id).toBe('new');
});
it('marks verified only after matching provider and workflow evidence', async () => {
  const p = provider();
  expect(await deliverRelease(candidate, approval, p)).toMatchObject({ status: 'verified', simulated: false, deployment: { id: 'new' } });
  expect(p.verify).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://immutable.example.com' }));
});
it('rejects a provider deployment for another project before verification', async () => {
  const p = provider(); const deploy = p.deploy;
  p.deploy = async a => ({ ...await deploy(a), projectId: 'wrong-project' });
  expect((await deliverRelease(candidate, approval, p)).status).toBe('failed');
  expect(p.verify).not.toHaveBeenCalled();
});
it('keeps failed workflow checks failed even when the deployment exists', async () => {
  const p = provider(); p.verify = async () => ({ deploymentId: 'new', passed: false, detail: 'Wrong round count' });
  expect(await deliverRelease(candidate, approval, p)).toMatchObject({ status: 'failed', deployment: { id: 'new' } });
});
