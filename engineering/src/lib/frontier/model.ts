import type { Policy, PolicyReceipt } from '../policy/evaluate';
/**
 * Frontier maintenance: the shared state model behind the feed, draft islands, trials, approval and receipts.
 *
 * Visual components never mutate this state. They emit FrontierIntent values; a controller (preview or live)
 * applies them and publishes a new FrontierState. Every surface (map, inspector, Changes, Activity) reads the
 * same proposal, revision, run, approval and receipt IDs.
 */

export type ReleaseKind = 'open-source' | 'model-api';
export type Provenance = 'owner' | 'scan' | 'unverified';

/** A normalized public release. Facts here must come from the cited source. */
export interface ReleaseRecord {
  id: string;
  kind: ReleaseKind;
  publisher: string;
  product: string;
  version: string;
  /** Publisher's own identifier: a git tag, model ID or changelog slug. */
  releaseId: string;
  /** ISO date the publisher released it. */
  publishedAt: string;
  url: string;
  logo?: string;
  /** Short facts from the source, in plain language. */
  facts: string[];
  /** What the project uses today and what it would move to. */
  change: { from: string; to: string; where: string };
  /** Machine-readable traits the fit evaluator checks against constraints. */
  traits: { majorUpgrade?: boolean; productionDependency?: boolean; requires?: string[] };
  /** Set when this record is a labelled design fixture rather than a sourced release. */
  fixture?: string;
}

export interface Constraint {
  id: string;
  text: string;
  /** Who set it. Owner corrections outrank scan findings. */
  source: Provenance;
  setAt: string;
  enabled: boolean;
  /** What the evaluator enforces when enabled. */
  rule: 'block-production-major-upgrade' | 'never-silent-result-change' | 'keep-feeds-restricted';
}

export interface WorkflowFact {
  id: string;
  label: string;
  value: string;
  source: Provenance;
  /** Repository path or provider record backing the fact. */
  ref?: string;
  /** A newer scan disagrees with what the owner recorded. */
  conflict?: string;
  evidenceRevision?: string;
  correction?: { value: string; at: string; revision: string; originalValue: string; originalRef?: string };
}

export interface WorkflowStep { id: string; label: string; ref?: string }

export interface Workflow {
  id: string;
  name: string;
  trigger: string;
  /** Part IDs on the main map this workflow touches. */
  dependsOn: string[];
  example: string;
  fileRef: string;
  examined: { revision: string; at: string; via: string };
  steps: WorkflowStep[];
  facts: WorkflowFact[];
}

export type Verdict = 'try' | 'investigate' | 'skip';

export interface FitResult {
  /** Recorded decision that suppresses this exact release or an explicit revisit. */
  memorySkip?: { decisionAt: string; kind: DecisionKind; reason: string; release: string };
  releaseId: string;
  workflowId: string;
  verdict: Verdict;
  score: number;
  /** One sentence naming the change to the user's workflow. */
  headline: string;
  why: string;
  question: string;
  acceptance: string;
  /** Present when a saved constraint removes it from recommendations. */
  excludedBy?: { constraintId: string; reason: string };
  /** Whether a trial adapter exists for this workflow. */
  trialable: boolean;
  trialBlockedReason?: string;
  /** Earlier decision this evaluation references, if any. */
  revisits?: { decision: Decision; whatChanged: string };
}

export type DecisionKind = 'adopted' | 'dismissed' | 'deferred' | 'saved';
export interface Decision { releaseId: string; product: string; version: string; kind: DecisionKind; reason?: string; at: string }

/** Policy for incomplete recorded trials. */
export type ReplayPolicy = 'strict' | 'recover';

export interface IslandSettings {
  /** What to do with a saved recording that is missing its per-round difference series. */
  policy: ReplayPolicy;
}

export interface Revision { n: number; settings: IslandSettings; createdAt: string; note: string }

export interface ProposedComponent {
  id: string;
  label: string;
  state: 'unchanged' | 'changed' | 'new';
  detail: string;
  ref?: string;
  /** The exact point where behaviour changes. */
  changePoint?: boolean;
}

export interface Island {
  id: string;
  releaseId: string;
  workflowId: string;
  dx: number;
  dy: number;
  createdAt: string;
  revisions: Revision[];
  status: 'draft' | 'shipping' | 'live';
}

export type RunStatus = 'queued' | 'running' | 'passed' | 'failed' | 'cancelled';

export interface RunOutput {
  status: 'opened' | 'excluded' | 'invalid replay';
  headline: string;
  detail: string;
  /** Per-round difference, in percentage points, as the replay screen shows it. */
  rounds?: string[];
}
export interface CaseResult {
  caseId: string;
  label: string;
  kind: 'normal' | 'constraint' | 'edge';
  constraintSource?: Provenance;
  input: string;
  current: RunOutput;
  candidate: RunOutput;
  check: { name: string; pass: boolean; detail: string };
}

export interface RunEvent { at: string; status: RunStatus | 'case'; text: string }

/**
 * Where an attempt lives. Reported by the runner after it commits the candidate on its own branch store
 * (never on GitHub). The UI never invents these fields: no `branch` means the runner didn't report one.
 */
export interface AttemptBranch {
  /** e.g. eiko/trials/vitest-5-1/r2-3f9a1c */
  name: string;
  headSha: string;
  /** Commit the attempt was branched from. */
  baseSha: string;
  /** The runner's retention decision. Pruned attempts keep their decision record; the git branch is gone. */
  retained: 'kept' | 'pruned';
  prunedAt?: string;
}

/** Which agent did the work. Eiko stays neutral: every record names its worker. */
export type AgentId = 'eiko-runner' | 'codex' | 'claude-code' | 'cursor' | 'grok-bot' | 'other';
export interface AgentRef { id: AgentId; label: string }
export const AGENT_LABEL: Record<AgentId, string> = {
  'eiko-runner': 'Eiko runner', codex: 'Codex', 'claude-code': 'Claude Code', cursor: 'Cursor', 'grok-bot': 'Grok Bot', other: 'Coding agent',
};

export interface TrialRun {
  id: string;
  islandId: string;
  revision: number;
  /** Commit of the target branch the trial ran against. */
  baseCommit: string;
  status: RunStatus;
  mode: 'fresh' | 'replay';
  startedAt: string;
  finishedAt?: string;
  cases: CaseResult[];
  events: RunEvent[];
  /** Only set when actually measured by a runner. */
  measured?: { label: string; current: string; candidate: string }[];
  diff: { path: string; summary: string; add: number; del: number }[];
  patch?: string;
  /** Runner receipt fields that prove what was evaluated. */
  evidence?: { runnerRunId: string; testedAt: string; scope: string; sourceSha256: string; patchSha256: string };
  error?: string;
  /** Set only when the runner committed this attempt to its branch store. */
  branch?: AttemptBranch;
  /** Who ran the attempt. Absent for recorded (replay) runs. */
  agent?: AgentRef;
  /** Copied at creation so the attempt stays attributable after its draft is discarded. */
  releaseId?: string;
  policy?: ReplayPolicy;
}

export type DeliveryAction = 'patch' | 'pull-request' | 'staging' | 'production';

export interface DeliveryOption { action: DeliveryAction; label: string; available: boolean; reason?: string }

export interface Target {
  id: string;
  name: string;
  provider: string;
  project: string;
  environment: string;
  domain: string;
  repo: string;
  branch: string;
  baseCommit: string;
  knownGood: string;
  options: DeliveryOption[];
  check: string;
  recovery: string;
  notes: string[];
}

export interface Approval { authorization?: 'by_owner' | 'by_policy'; policyRef?: string; opId: string; islandId: string; revision: number; runId: string; action: DeliveryAction; targetId: string; baseCommit: string; at: string }

export type ReceiptStatus = 'waiting' | 'verifying' | 'verified' | 'failed' | 'recovering' | 'recovered';
export interface Receipt {
  policy?: PolicyReceipt;
  costUsd?: number;
  dispatchedAt?: string;
  id: string;
  opId: string;
  islandId: string;
  revision: number;
  runId: string;
  action: DeliveryAction;
  targetId: string;
  status: ReceiptStatus;
  providerRevision?: string;
  url?: string;
  check: { name: string; passed?: boolean; detail?: string };
  failure?: string;
  restoredRevision?: string;
  events: RunEvent[];
  /** Preview receipts never claim a real deployment. */
  simulated: boolean;
  at: string;
}

export type FeedStatus = 'ok' | 'stale' | 'offline';

export interface FrontierState {
  autonomyPolicy?: Policy;
  projectId: string;
  feed: { status: FeedStatus; lastChecked?: string; lastSuccess?: string; error?: string };
  releases: ReleaseRecord[];
  fits: FitResult[];
  decisions: Decision[];
  constraints: Constraint[];
  workflow: Workflow;
  islands: Island[];
  runs: TrialRun[];
  approvals: Approval[];
  receipts: Receipt[];
  target: Target;
}

/** Everything a visual component may ask for. The controller decides what actually happens. */
export type FrontierIntent =
  | { type: 'add-candidate'; releaseId: string; at?: { dx: number; dy: number } }
  | { type: 'save-release'; releaseId: string }
  | { type: 'dismiss-release'; releaseId: string; reason?: string }
  | { type: 'defer-release'; releaseId: string; reason?: string }
  | { type: 'revise-island'; islandId: string; settings: Partial<IslandSettings>; note: string }
  | { type: 'undo-edit'; islandId: string }
  | { type: 'discard-island'; islandId: string }
  | { type: 'move-island'; islandId: string; to: { dx: number; dy: number } }
  | { type: 'request-trial'; islandId: string; revision: number }
  | { type: 'set-autonomy-policy'; policy: Policy }
  | { type: 'authorize-by-policy'; islandId: string; revision: number; runId: string; action: DeliveryAction; opId: string }
  | { type: 'approve-revision'; islandId: string; revision: number; runId: string; action: DeliveryAction; opId: string }
  | { type: 'recover'; receiptId: string }
  | { type: 'correct-fact'; factId: string; value: string }
  | { type: 'set-constraint'; constraintId: string; enabled: boolean }
  | { type: 'refresh-feed' };

export const POLICY_LABEL: Record<ReplayPolicy, { title: string; detail: string }> = {
  strict: { title: 'Skip incomplete recordings', detail: 'Keep intact runs. Leave out any run missing its per-round difference.' },
  recover: { title: 'Recover differences from recorded means', detail: 'Rebuild the missing difference from the two recorded means, then open it.' },
};

export const ACTION_VERB: Record<DeliveryAction, string> = {
  patch: 'Create patch',
  'pull-request': 'Open pull request',
  staging: 'Deploy to staging',
  production: 'Deploy to production',
};

/** Latest revision of an island. */
export function latest(island: Island): Revision {
  return island.revisions[island.revisions.length - 1];
}

/** The newest run for an island, and whether it belongs to the current revision. */
export function latestRun(state: Pick<FrontierState, 'runs'>, island: Island): { run?: TrialRun; stale: boolean } {
  const runs = state.runs.filter((r) => r.islandId === island.id);
  const run = runs[runs.length - 1];
  return { run, stale: !!run && run.revision !== latest(island).n };
}

/** Approval is valid only for a passing run of the current revision on the current base. */
export function approvalBlock(state: FrontierState, island: Island, action: DeliveryAction): string | null {
  const opt = state.target.options.find((o) => o.action === action);
  if (!opt?.available) return opt?.reason ?? 'This action is not available for the connected target.';
  const { run, stale } = latestRun(state, island);
  if (!run) return 'Run a trial first. Approval applies to a tested revision.';
  if (stale) return `The last trial tested r${run.revision}. You edited to r${latest(island).n}, so run the trial again.`;
  if (run.baseCommit !== state.target.baseCommit) return `This trial tested ${run.baseCommit}, but the target is ${state.target.baseCommit}. Run it again on the target base.`;
  if (run.status === 'running' || run.status === 'queued') return 'The trial is still running.';
  if (run.status !== 'passed') return 'The last trial failed. Edit the draft or run it again.';
  if (island.status !== 'draft') return 'This revision is already being delivered.';
  return null;
}
