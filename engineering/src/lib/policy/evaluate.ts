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
/** Conservative classification: a mixed patch never inherits a narrower category. */
export function categoryForPaths(paths: string[]): PolicyCategory | 'other' {
  if (!paths.length || paths.some(p => p.startsWith('/') || p.split('/').includes('..'))) return 'other';
  if (paths.every(p => /(?:^docs\/|\.(?:md|mdx|rst|txt)$)/i.test(p))) return 'docs';
  if (paths.every(p => /(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(p))) return 'test-only';
  // Config can execute arbitrary code; only explicitly bounded formatting files qualify.
  if (paths.every(p => ['.editorconfig', '.prettierrc', '.prettierrc.json'].includes(p))) return 'config';
  return 'other';
}

export function categoryForPatch(patch: string): PolicyCategory | 'other' {
  if (/^(?:Binary files |GIT binary patch|rename |copy |old mode |new mode |new file mode 120000)/m.test(patch)) return 'other';
  const paths = [...patch.matchAll(/^(?:--- a\/|\+\+\+ b\/)(.+)$/gm)].map(m => m[1]);
  const unique=[...new Set(paths)];
  if(unique.length===2 && unique.includes('package.json') && unique.includes('package-lock.json')) return packageCategory(patch);
  return categoryForPaths(paths);
}

// Package policy requires full-file unified diff evidence, not a filename or an isolated changed line.
const canonical=(v:any):string=>v===undefined?'null':JSON.stringify(v&&typeof v==='object'?Array.isArray(v)?v.map(x=>JSON.parse(canonical(x))):Object.fromEntries(Object.keys(v).sort().map(k=>[k,JSON.parse(canonical(v[k]))])):v);
const equal=(a:any,b:any)=>canonical(a)===canonical(b);
function fullJsonFiles(patch:string):Map<string,{before:any;after:any}> {
 const lines=patch.trimEnd().split('\n'),files=new Map<string,{before:any;after:any}>();
 for(let i=0;i<lines.length;i++) {
  if(!lines[i].startsWith('--- a/'))continue;
  const path=lines[i].slice(6);if(lines[++i]!==`+++ b/${path}`||files.has(path))throw Error('Paths');
  const m=/^@@ -1,(\d+) \+1,(\d+) @@/.exec(lines[++i]);if(!m)throw Error('Full file context required');
  const before:string[]=[],after:string[]=[];
  for(i++;i<lines.length && !lines[i].startsWith('diff --git ') && !lines[i].startsWith('--- a/');i++) {
   const line=lines[i];if(line==='\\ No newline at end of file')continue;
   if(!/^[ +\-]/.test(line))throw Error('Malformed or multiple hunks');
   if(line[0]!=='+' )before.push(line.slice(1));if(line[0]!=='-')after.push(line.slice(1));
  }
  i--;if(before.length!==Number(m[1])||after.length!==Number(m[2]))throw Error('Incomplete context');
  files.set(path,{before:JSON.parse(before.join('\n')),after:JSON.parse(after.join('\n'))});
 }
 return files;
}
function dependencyClosure(packages:Record<string,any>,name:string):Set<string> {
 const found=new Set<string>(),pending=['node_modules/'+name];
 while(pending.length) {
  const path=pending.pop()!;if(found.has(path)||!packages[path])continue;found.add(path);
  const entry=packages[path];
  for(const name of Object.keys({...entry.dependencies,...entry.optionalDependencies,...entry.peerDependencies})) {
   let parent=path,resolved:string|undefined;
   while(parent){const candidate=parent+'/node_modules/'+name;if(packages[candidate]){resolved=candidate;break;}const index=parent.lastIndexOf('/node_modules/');parent=index<0?'':parent.slice(0,index);}
   resolved??=packages['node_modules/'+name]?'node_modules/'+name:undefined;
   if(resolved)pending.push(resolved);
  }
 }
 return found;
}
function packageCategory(patch:string):PolicyCategory|'other' {
 try {
  const files=fullJsonFiles(patch);if(files.size!==2) return 'other';
  const manifest=files.get('package.json')!,lock=files.get('package-lock.json')!;
  const {devDependencies:a,...oldRest}=manifest.before,{devDependencies:b,...newRest}=manifest.after;
  if(!a||!b||!equal(oldRest,newRest)||!equal(Object.keys(a).sort(),Object.keys(b).sort()))return 'other';
  const changed=Object.keys(a).filter(k=>a[k]!==b[k]);if(changed.length!==1)return 'other';
  const name=changed[0];if(manifest.before.dependencies?.[name]||manifest.before.optionalDependencies?.[name])return 'other';
  const version=(v:unknown)=>typeof v==='string'?/^[~^]?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(v)?.slice(1).map(Number):undefined;
  const old=version(a[name]),next=version(b[name]);
  if(/^[~^]/.test(b[name]) && a[name][0]!==b[name][0])return 'other';
  if(!old||!next||old[0]!==next[0]||next[1]<old[1]||(next[1]===old[1]&&next[2]<=old[2]))return 'other';
  const {packages:ap,...al}=lock.before,{packages:bp,...bl}=lock.after;
  if(!ap||!bp||!equal(al,bl)||![2,3].includes(lock.after.lockfileVersion))return 'other';
  const rootBefore={...ap[''],devDependencies:a},rootAfter={...bp[''],devDependencies:a};
  if(!equal(ap['']?.devDependencies,a)||!equal(bp['']?.devDependencies,b)||!equal(rootBefore,rootAfter))return 'other';
  if(bp['node_modules/'+name]?.version!==next.join('.'))return 'other';
  const closure=new Set([...dependencyClosure(ap,name),...dependencyClosure(bp,name)]);
  for(const path of new Set([...Object.keys(ap),...Object.keys(bp)])) {
   if(path===''||equal(ap[path],bp[path]))continue;
   if(!closure.has(path)||(ap[path]&&ap[path].dev!==true)||(bp[path]&&bp[path].dev!==true))return 'other';
   if(bp[path] && (bp[path].link || (bp[path].resolved && !bp[path].resolved.startsWith('https://registry.npmjs.org/'))))return 'other';
  }
  return next[1]===old[1]?'dev-dependency-patch':'dev-dependency-minor';
 }catch{return 'other';}
}
