import { localMemoryDay } from './date';
/**
 * Project memory: every attempt, what it showed, and what the owner decided and why.
 *
 * Pure functions over FrontierState. Nothing here invents data: counts come from recorded runs and receipts,
 * branch facts only from what the runner reported, and "used later" only from a newer release that actually
 * cites the decision.
 */
import { POLICY_LABEL, latest, type AgentRef, type AttemptBranch, type DecisionKind, type DeliveryAction, type FrontierState, type Island, type ReleaseKind, type ReplayPolicy, type RunStatus, type TrialRun } from './model';

// ------------------------------------------------------------------ attempts on one draft

export interface AttemptSummary {
  /** Finished attempts (passed or failed) on this draft, every revision. */
  tried: number;
  /** Attempts whose git branch the runner still keeps. */
  kept: number;
  /** Attempts whose git branch the runner removed. Their record stays. */
  pruned: number;
  /** Attempts the runner committed to a branch at all. Zero means the runner didn't report branches. */
  branched: number;
  /** The passing attempt on the current revision and base, if any. */
  recommended?: TrialRun;
  /** Where the approved attempt went outside Eiko. Rehearsals never count. */
  delivered?: { action: DeliveryAction; status: 'verifying' | 'verified' | 'failed'; url?: string };
  /** True only when a non-rehearsal delivery reached the provider. */
  leftEiko: boolean;
}

const FINISHED: RunStatus[] = ['passed', 'failed'];

export function attemptSummary(state: FrontierState, island: Island): AttemptSummary {
  const runs = state.runs.filter((r) => r.islandId === island.id && FINISHED.includes(r.status));
  const rev = latest(island).n;
  const recommended = [...runs].reverse().find((r) => r.status === 'passed' && r.revision === rev && r.baseCommit === state.target.baseCommit);
  const outside = state.receipts.filter((r) => r.islandId === island.id && r.action !== 'patch' && !r.simulated && (r.status === 'verifying' || r.status === 'verified' || r.status === 'failed'));
  const last = outside[outside.length - 1];
  return {
    tried: runs.length,
    kept: runs.filter((r) => r.branch?.retained === 'kept').length,
    pruned: runs.filter((r) => r.branch?.retained === 'pruned').length,
    branched: runs.filter((r) => !!r.branch).length,
    recommended,
    delivered: last ? { action: last.action, status: last.status as 'verifying' | 'verified' | 'failed', url: last.url } : undefined,
    leftEiko: !!last,
  };
}

// ------------------------------------------------------------------ the ledger

export interface MemoryAttempt {
  runId: string;
  revision: number;
  policy?: ReplayPolicy;
  policyTitle?: string;
  status: RunStatus;
  mode: TrialRun['mode'];
  at: string;
  passed: number;
  total: number;
  failed: string[];
  diff: string;
  branch?: AttemptBranch;
  agent?: AgentRef;
  error?: string;
}

export interface MemoryDelivery { receiptId: string; action: DeliveryAction; status: string; simulated: boolean; at: string; url?: string; revision: number }

export interface MemoryEntry {
  releaseId: string;
  product: string;
  version: string;
  kind?: ReleaseKind;
  logo?: string;
  publishedAt?: string;
  url?: string;
  /** Latest decision on this release. 'open' when nothing was decided yet. */
  verdict: { kind: DecisionKind | 'open'; reason?: string; at?: string };
  attempts: MemoryAttempt[];
  deliveries: MemoryDelivery[];
  /** Newer releases whose recommendation cites this decision. */
  usedLater: { releaseId: string; product: string; version: string; whatChanged: string }[];
  /** A rule the owner set keeps this release out of recommendations. */
  heldBackBy?: string;
  /** Most recent time anything happened on this release. */
  lastAt: string;
}

export interface OwnerRule { id: string; text: string; enabled: boolean; setAt: string }

export interface ProjectMemory {
  entries: MemoryEntry[];
  rules: OwnerRule[];
  totals: { attempts: number; adopted: number; rejected: number; deferred: number; branches: number; pruned: number };
}

const max = (a: string, b?: string) => (b && b > a ? b : a);

export function buildMemory(state: FrontierState): ProjectMemory {
  const islandRelease = new Map(state.islands.map((i) => [i.id, i]));
  const releaseOf = (r: TrialRun) => r.releaseId ?? islandRelease.get(r.islandId)?.releaseId;
  const policyOf = (r: TrialRun): ReplayPolicy | undefined => {
    if (r.policy) return r.policy;
    const isl = islandRelease.get(r.islandId);
    return isl?.revisions.find((v) => v.n === r.revision)?.settings.policy;
  };
  const ids = new Set<string>();
  for (const d of state.decisions) ids.add(d.releaseId);
  for (const i of state.islands) ids.add(i.releaseId);
  for (const r of state.runs) { const id = releaseOf(r); if (id) ids.add(id); }

  const entries: MemoryEntry[] = [];
  for (const id of ids) {
    const release = state.releases.find((r) => r.id === id);
    const decision = state.decisions.find((d) => d.releaseId === id);
    if (!release && !decision) continue;
    const runs = state.runs.filter((r) => releaseOf(r) === id && r.status !== 'queued' && r.status !== 'running');
    const islandIds = new Set(runs.map((r) => r.islandId));
    for (const i of state.islands) if (i.releaseId === id) islandIds.add(i.id);
    const attempts: MemoryAttempt[] = runs.map((r) => {
      const policy = policyOf(r);
      return {
        runId: r.id, revision: r.revision, policy, policyTitle: policy ? POLICY_LABEL[policy].title : undefined, status: r.status, mode: r.mode,
        at: r.finishedAt ?? r.startedAt, passed: r.cases.filter((c) => c.check.pass).length, total: r.cases.length,
        failed: r.cases.filter((c) => !c.check.pass).map((c) => c.label),
        diff: r.diff.length ? r.diff.map((d) => `${d.path} +${d.add} -${d.del}`).join(', ') : '',
        branch: r.branch, agent: r.agent, error: r.error,
      };
    });
    const deliveries: MemoryDelivery[] = state.receipts.filter((r) => islandIds.has(r.islandId)).map((r) => ({ receiptId: r.id, action: r.action, status: r.status, simulated: r.simulated, at: r.at, url: r.url, revision: r.revision }));
    const usedLater = state.fits
      .filter((f) => f.revisits?.decision.releaseId === id && f.releaseId !== id)
      .map((f) => { const r = state.releases.find((x) => x.id === f.releaseId); return { releaseId: f.releaseId, product: r?.product ?? '', version: r?.version ?? '', whatChanged: f.revisits!.whatChanged }; });
    const fit = state.fits.find((f) => f.releaseId === id);
    let lastAt = decision?.at ?? '';
    for (const a of attempts) lastAt = max(lastAt, a.at);
    for (const d of deliveries) lastAt = max(lastAt, d.at);
    entries.push({
      releaseId: id, product: release?.product ?? decision!.product, version: release?.version ?? decision!.version,
      kind: release?.kind, logo: release?.logo, publishedAt: release?.publishedAt, url: release?.url,
      verdict: decision ? { kind: decision.kind, reason: decision.reason, at: decision.at } : { kind: 'open' },
      attempts, deliveries, usedLater, heldBackBy: fit?.excludedBy?.reason, lastAt,
    });
  }
  entries.sort((a, b) => (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0));
  const rules = state.constraints.filter((c) => c.source === 'owner').map((c) => ({ id: c.id, text: c.text, enabled: c.enabled, setAt: c.setAt }));
  const all = entries.flatMap((e) => e.attempts);
  return {
    entries, rules,
    totals: {
      attempts: all.length,
      adopted: entries.filter((e) => e.verdict.kind === 'adopted').length,
      rejected: entries.filter((e) => e.verdict.kind === 'dismissed').length,
      deferred: entries.filter((e) => e.verdict.kind === 'deferred').length,
      branches: all.filter((a) => a.branch?.retained === 'kept').length,
      pruned: all.filter((a) => a.branch?.retained === 'pruned').length,
    },
  };
}

// ------------------------------------------------------------------ export

export const VERDICT_LABEL: Record<DecisionKind | 'open', string> = { adopted: 'Adopted', dismissed: 'Rejected', deferred: 'Later', saved: 'Exploring', open: 'Not decided' };

const day = (iso?: string) => (iso ? localMemoryDay(iso) : 'unknown date');

/** Markdown an owner can keep, paste into a repo, or hand to any agent. */
export function memoryMarkdown(memory: ProjectMemory, projectName: string, now = new Date().toISOString()): string {
  const out: string[] = [`# ${projectName}: project memory`, '', `Exported from Eiko on ${day(now)}. Every attempt, what it showed, and what was decided.`, ''];
  if (memory.rules.length) {
    out.push('## Rules you set', '');
    for (const r of memory.rules) out.push(`- ${r.enabled ? '' : '(off) '}${r.text} (set ${day(r.setAt)})`);
    out.push('');
  }
  out.push('## Decisions', '');
  if (!memory.entries.length) out.push('Nothing tried or decided yet.', '');
  for (const e of memory.entries) {
    out.push(`### ${e.product} ${e.version}: ${VERDICT_LABEL[e.verdict.kind]}`, '');
    if (e.verdict.at) out.push(`Decided ${day(e.verdict.at)}${e.verdict.reason ? `. Reason: ${e.verdict.reason}` : '.'}`);
    if (e.heldBackBy) out.push(`Held back: ${e.heldBackBy}`);
    for (const a of e.attempts) {
      const who = a.agent ? ` by ${a.agent.label}` : a.mode === 'replay' ? ' (recorded run)' : '';
      const branch = a.branch ? ` on ${a.branch.name} @ ${a.branch.headSha.slice(0, 7)}${a.branch.retained === 'pruned' ? ' (branch pruned)' : ''}` : '';
      out.push(`- r${a.revision}${a.policyTitle ? ` (${a.policyTitle})` : ''}: ${a.status}, ${a.passed} of ${a.total} checks${who}${branch}, ${day(a.at)}${a.failed.length ? `. Failed: ${a.failed.join('; ')}` : ''}${a.error ? `. Error: ${a.error}` : ''}`);
    }
    for (const d of e.deliveries) out.push(`- Delivery r${d.revision}: ${d.action} ${d.status}${d.simulated ? ' (rehearsal)' : ''}, ${day(d.at)}`);
    for (const u of e.usedLater) out.push(`- Used later by ${u.product} ${u.version}: ${u.whatChanged}`);
    out.push('');
  }
  return out.join('\n');
}
