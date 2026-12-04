/** Provider-neutral delivery sequence. Providers own credentials and durable idempotency. */
export interface ReleaseCandidate {
  repository: string;
  projectId: string;
  baseCommit: string;
  candidateTree: string;
  patchSha256: string;
  previousDeploymentId: string;
}
export interface ReleaseApproval extends ReleaseCandidate {
  operationId: string;
  environment: 'preview' | 'production';
}
export interface DeploymentIdentity {
  id: string;
  projectId: string;
  candidateTree: string;
  environment: 'preview' | 'production';
  url: string;
}
export interface DeliveryProvider {
  inspectTarget(candidate: ReleaseCandidate): Promise<{ baseCommit: string; productionDeploymentId: string }>;
  /** Must bind a durable operation ID to this exact approval before dispatching. */
  deploy(approval: ReleaseApproval): Promise<DeploymentIdentity>;
  /** Exercise the exact deployment URL, not a mutable production alias. */
  verify(deployment: DeploymentIdentity): Promise<{ deploymentId: string; passed: boolean; detail: string }>;
}
export type DeliveryResult =
  | { status: 'verified'; simulated: false; deployment: DeploymentIdentity; detail: string }
  | { status: 'failed'; simulated: false; deployment?: DeploymentIdentity; detail: string };

/** Never substitutes timers or sample outcomes for provider evidence. Does not auto-rollback. */
export async function deliverRelease(candidate: ReleaseCandidate, approval: ReleaseApproval, provider: DeliveryProvider): Promise<DeliveryResult> {
  let deployment: DeploymentIdentity | undefined;
  try {
    // Snapshot inputs before awaiting external work so approval cannot change mid-flight.
    const c = { ...candidate }, a = { ...approval };
    const keys = ['repository', 'projectId', 'baseCommit', 'candidateTree', 'patchSha256', 'previousDeploymentId'] as const;
    if (!a.operationId || !['preview', 'production'].includes(a.environment) || keys.some(key => !c[key] || c[key] !== a[key]))
      throw new Error('Approval does not match the exact release candidate.');
    if (!/^[a-f0-9]{40}$/.test(c.baseCommit) || !/^[a-f0-9]{40}$/.test(c.candidateTree) || !/^[a-f0-9]{64}$/.test(c.patchSha256))
      throw new Error('Release candidate has invalid source fingerprints.');
    const current = await provider.inspectTarget(c);
    if (current.baseCommit !== c.baseCommit || current.productionDeploymentId !== c.previousDeploymentId)
      throw new Error('The repository or production deployment changed. Review a new candidate before delivery.');
    deployment = { ...await provider.deploy(a) };
    if (deployment.projectId !== c.projectId || deployment.candidateTree !== c.candidateTree || deployment.environment !== a.environment || !deployment.id)
      throw new Error('Provider returned a deployment for a different candidate or target.');
    const url = new URL(deployment.url);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Provider returned an invalid deployment URL.');
    const check = await provider.verify({ ...deployment });
    if (check.deploymentId !== deployment.id || check.passed !== true)
      throw new Error('Deployment workflow was not verified: ' + check.detail);
    return { status: 'verified', simulated: false, deployment, detail: check.detail };
  } catch (error) {
    return { status: 'failed', simulated: false, ...(deployment ? { deployment } : {}), detail: error instanceof Error ? error.message : 'Delivery failed.' };
  }
}
