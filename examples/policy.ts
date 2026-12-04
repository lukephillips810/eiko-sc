export type PolicyCategory = 'dev-dependency-patch' | 'dev-dependency-minor' | 'docs' | 'test-only' | 'config';
export interface Policy {
  id: string;
  version: number;
  mode: 'review_first' | 'scoped';
  categories: PolicyCategory[];
  limits: { changesPerDay: number; spendPerWeekUsd: number };
  setBy: string;
  setAt: string;
}
export const DEFAULT_POLICY: Policy = { id: 'P0', version: 1, mode: 'review_first', categories: [], limits: { changesPerDay: 0, spendPerWeekUsd: 0 }, setBy: 'Eiko default', setAt: '2026-11-16T00:00:00Z' };
export interface PolicyChange {
  category: PolicyCategory | 'other';
  trialPassed: boolean;
  sourceCurrent: boolean;
  /** Null means unknown, never free. Bound must come from the execution adapter. */
  maxCostUsd: number | null;
}
export interface PolicyUsage { changesToday: number; spendThisWeekUsd: number; complete: boolean }
export interface PolicyDecision { allowed: boolean; reason: string; policyRef: string }
export interface PolicyReceipt { basis?: 'default' | 'saved'; /** Only legacy records with insufficient policy history. */ basisUnresolved?: boolean; ref: string; decision: 'by_policy' | 'by_owner'; reason: string }
export function validPolicy(p: Policy): boolean {
  return !!p && typeof p.id === 'string' && !!p.id.trim() && Number.isSafeInteger(p.version) && p.version > 0 &&
    ['review_first', 'scoped'].includes(p.mode) && Array.isArray(p.categories) &&
    p.categories.every(c => ['dev-dependency-patch', 'dev-dependency-minor', 'docs', 'test-only', 'config'].includes(c)) &&
    !!p.limits && Number.isSafeInteger(p.limits.changesPerDay) && p.limits.changesPerDay >= 0 &&
    Number.isFinite(p.limits.spendPerWeekUsd) && p.limits.spendPerWeekUsd >= 0 &&
    typeof p.setBy === 'string' && !!p.setBy.trim() && Number.isFinite(Date.parse(p.setAt));
}
/** Pure; call with current policy, source evidence and receipt-derived usage at both gates. */
export function evaluatePolicy(policy: Policy, change: PolicyChange, usage: PolicyUsage): PolicyDecision {
  const policyRef = policy?.id === 'P0' && policy.setBy === 'Eiko default' ? 'P0 default' : `${policy?.id ?? 'unknown'} v${policy?.version ?? '?'}`;
  const deny = (reason: string) => ({ allowed: false, reason, policyRef });
  if (!validPolicy(policy)) return deny('Policy is invalid.');
  if (policy.mode === 'review_first') return deny('Review first requires owner approval.');
  if (change.category === 'other' || !policy.categories.includes(change.category)) return deny('Change category is outside this policy.');
  if (!change.trialPassed) return deny('A passing trial is required.');
  if (!change.sourceCurrent) return deny('Source changed since the trial.');
  if (!usage.complete || !Number.isSafeInteger(usage.changesToday) || usage.changesToday < 0 || !Number.isFinite(usage.spendThisWeekUsd) || usage.spendThisWeekUsd < 0) return deny('Real receipt usage is incomplete.');
  if (usage.changesToday >= policy.limits.changesPerDay) return deny('Daily change limit reached.');
  if (change.maxCostUsd === null || !Number.isFinite(change.maxCostUsd) || change.maxCostUsd < 0) return deny('Execution cost bound is unknown.');
  if (usage.spendThisWeekUsd + change.maxCostUsd > policy.limits.spendPerWeekUsd) return deny('Weekly spend limit would be exceeded.');
  return { allowed: true, reason: 'Passing, current change fits the saved category and limits.', policyRef };
}
export interface UsageReceipt {
  id: string;
  at: string;
  simulated: boolean;
  /** True only if an execution was dispatched; includes failed work that consumed resources. */
  dispatched: boolean;
  costUsd?: number;
}
/** UTC calendar day and rolling seven-day spending window. Ignore rehearsals and deduplicate IDs. */
export function usageFromReceipts(receipts: UsageReceipt[], now: string): PolicyUsage {
  const time = Date.parse(now);
  if (!Number.isFinite(time)) return { changesToday: 0, spendThisWeekUsd: 0, complete: false };
  const day = new Date(time).toISOString().slice(0, 10);
  let changesToday = 0, spendThisWeekUsd = 0, complete = true;
  const seen = new Set<string>();
  for (const r of receipts) {
    if (r.simulated || !r.dispatched || seen.has(r.id)) continue;
    seen.add(r.id);
    const at = Date.parse(r.at);
    if (!Number.isFinite(at) || at > time) { complete = false; continue; }
    if (new Date(at).toISOString().slice(0, 10) === day) changesToday++;
    if (at >= time - 7 * 86400000) {
      if (r.costUsd === undefined || !Number.isFinite(r.costUsd) || r.costUsd < 0) complete = false;
      else spendThisWeekUsd += r.costUsd;
    }
  }
  return { changesToday, spendThisWeekUsd, complete };
}
