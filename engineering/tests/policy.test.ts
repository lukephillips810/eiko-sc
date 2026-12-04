import { describe, expect, it } from 'vitest';
import { categoryForPatch, categoryForPaths, evaluatePolicy, usageFromReceipts, validPolicy, type Policy, type PolicyChange } from '../src/lib/policy/evaluate';
const p: Policy = { id: 'P1', version: 2, mode: 'scoped', categories: ['docs', 'dev-dependency-minor', 'test-only', 'config'], limits: {changesPerDay: 2, spendPerWeekUsd: 5}, setBy: 'owner', setAt: '2026-11-16T00:00:00Z' };
const c: PolicyChange = { category: 'docs', trialPassed: true, sourceCurrent: true, maxCostUsd: 1 };
const u = { changesToday: 1, spendThisWeekUsd: 4, complete: true };
describe('versioned policy gates', () => {
  it('permits the exact budget boundary and includes provenance', () => {
    expect(evaluatePolicy(p, c, u)).toEqual({allowed:true, reason:'Passing, current change fits the saved category and limits.', policyRef:'P1 v2'});
  });
  it('denies review-first, unknown, stale, failed, outside-scope and invalid inputs', () => {
    expect(evaluatePolicy({...p,mode:'review_first'}, c, u).allowed).toBe(false);
    for (const change of [{...c, maxCostUsd:null}, {...c,maxCostUsd:NaN}, {...c,sourceCurrent:false}, {...c,trialPassed:false}, {...c,category:'other' as const}]) expect(evaluatePolicy(p,change,u).allowed).toBe(false);
    expect(validPolicy({...p,version:0})).toBe(false);
    expect(evaluatePolicy({...p,limits:{...p.limits, spendPerWeekUsd:NaN}},c,u).allowed).toBe(false);
  });
  it('rechecks current usage and policy rather than trusting the earlier verdict', () => {
    expect(evaluatePolicy(p,c,u).allowed).toBe(true);
    expect(evaluatePolicy(p,c,{...u,changesToday:2}).allowed).toBe(false);
    expect(evaluatePolicy(p,c,{...u,spendThisWeekUsd:4.01}).allowed).toBe(false);
    expect(evaluatePolicy(p,c,{...u,complete:false}).allowed).toBe(false);
    expect(evaluatePolicy({...p,version:3,mode:'review_first'},c,u).policyRef).toBe('P1 v3');
    expect(evaluatePolicy({...p,version:3,mode:'review_first'},c,u).allowed).toBe(false);
  });
  it('counts only real dispatched receipts once, including failures, and rejects unknown spending', () => {
    const receipt = {id:'a', at:'2026-11-16T01:00:00Z', simulated:false, dispatched:true, costUsd:2};
    expect(usageFromReceipts([receipt, receipt, {...receipt,id:'rehearsal',simulated:true,costUsd:100}, {...receipt,id:'unstarted',dispatched:false}], '2026-11-16T10:00:00Z')).toEqual({changesToday:1, spendThisWeekUsd:2, complete:true});
    expect(usageFromReceipts([{...receipt,costUsd:undefined}], '2026-11-16T10:00:00Z').complete).toBe(false);
    expect(usageFromReceipts([{...receipt,at:'2026-11-01T01:00:00Z'}], '2026-11-16T10:00:00Z')).toEqual({changesToday:0,spendThisWeekUsd:0,complete:true});
  });
  it('never labels a mixed source patch docs, tests, or a dependency minor', () => {
    expect(categoryForPaths(['docs/a.md','README.md'])).toBe('docs');
    expect(categoryForPaths(['src/x.test.ts'])).toBe('test-only');
    expect(categoryForPaths(['.prettierrc.json'])).toBe('config');
    expect(categoryForPaths(['docs/a.md','src/auth.ts'])).toBe('other');
    expect(categoryForPaths(['package.json','package-lock.json'])).toBe('other');
    expect(categoryForPaths(['../README.md'])).toBe('other');
  });
});

it('includes deleted source files when classifying a mixed patch',()=>{
 expect(categoryForPatch('--- a/src/auth.ts\n+++ /dev/null\n--- a/README.md\n+++ b/README.md\n')).toBe('other');
 expect(categoryForPatch('rename from src/auth.ts\nrename to docs/auth.md\n')).toBe('other');
});

const packagePatch=(before:any,after:any,path:string)=>{
 const a=JSON.stringify(before,null,2).split('\n'),b=JSON.stringify(after,null,2).split('\n');
 return `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1,${a.length} +1,${b.length} @@\n`+a.map(l=>'-'+l).join('\n')+'\n'+b.map(l=>'+'+l).join('\n')+'\n';
};
function dependencyPatch(next='4.1.12',mutate?:(m:any,l:any)=>void){
 const before={name:'fixture',devDependencies:{vitest:'4.1.9'}};
 const after={name:'fixture',devDependencies:{vitest:next}};
 const lock=(m:any)=>({name:'fixture',lockfileVersion:3,packages:{'':m,'node_modules/vitest':{version:m.devDependencies.vitest,dev:true,resolved:'https://registry.npmjs.org/vitest/-/vitest.tgz'}}});
 const oldLock=lock(before),newLock=lock(after);mutate?.(after,newLock);
 return packagePatch(before,after,'package.json')+packagePatch(oldLock,newLock,'package-lock.json');
}
it('validates full dev package and lock diffs and distinguishes patch/minor',()=>{
 expect(categoryForPatch(dependencyPatch())).toBe('dev-dependency-patch');
 expect(categoryForPatch(dependencyPatch('4.2.0'))).toBe('dev-dependency-minor');
 for(const version of ['5.0.0','4.1.8','4.1.12-beta.1','^4.1.12'])expect(categoryForPatch(dependencyPatch(version))).toBe('other');
 expect(categoryForPatch(dependencyPatch('4.1.12',m=>m.scripts={postinstall:'bad'}))).toBe('other');
 expect(categoryForPatch(dependencyPatch('4.1.12',(_m,l)=>l.packages['node_modules/unrelated']={version:'1.0.0',dev:true}))).toBe('other');
 expect(categoryForPatch(dependencyPatch('4.1.12',(_m,l)=>l.packages['node_modules/vitest'].dev=false))).toBe('other');
 expect(categoryForPatch(dependencyPatch('4.1.12',(_m,l)=>l.packages['node_modules/vitest'].resolved='https://untrusted.example/a.tgz'))).toBe('other');
 expect(categoryForPatch(dependencyPatch()+'--- a/src/a.ts\n+++ b/src/a.ts\n@@ -1 +1 @@\n-a\n+b\n')).toBe('other');
 expect(categoryForPatch('--- a/package.json\n+++ b/package.json\n@@ -4 +4 @@\n-"vitest":"4.1.9"\n+"vitest":"4.1.12"\n')).toBe('other');
 const policy={...p,categories:['dev-dependency-patch' as const]};
 expect(evaluatePolicy(policy,{...c,category:categoryForPatch(dependencyPatch()),maxCostUsd:0},u).allowed).toBe(true);
 expect(evaluatePolicy(p,{...c,category:'dev-dependency-patch'},u).allowed).toBe(false);
});
