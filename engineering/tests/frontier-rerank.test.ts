import {expect,it} from 'vitest';
import {rerankWithMemory} from '../src/lib/frontier/rerank';
import type {Decision} from '../src/lib/frontier/model';
const decision:Decision={releaseId:'vitest@5.1.0',product:'Vitest',version:'5.1.0',kind:'dismissed',reason:'Changes recorded results',at:'2026-11-16T12:00:00Z'};
it('suppresses exact releases and explicit same-package revisits, preserving the decision reason',()=>{
 const candidates=[{id:decision.releaseId,product:'vitest',release:'5.1.0'},{id:'vitest@5.2',product:'Vitest',release:'5.2',revisits:{releaseId:decision.releaseId}},{id:'vitest@6',product:'Vitest',release:'6'},{id:'other',product:'Other',release:'1',revisits:{releaseId:decision.releaseId}}];
 const r=rerankWithMemory(candidates,[decision]);expect(r.ranked.map(x=>x.id)).toEqual(['vitest@6','other']);expect(r.skipped).toHaveLength(2);expect(r.skipped[1].because.reason).toBe(decision.reason);
});
it('latest reconsideration overrides rejection and independent candidates rank by score',()=>{
 const candidates=[{id:decision.releaseId,product:'Vitest',release:'5.1.0',score:1},{id:'other',product:'Other',release:'2',score:2}];
 const r=rerankWithMemory(candidates,[decision,{...decision,kind:'saved',at:'2026-11-17T00:00:00Z'}]);expect(r.skipped).toEqual([]);expect(r.ranked[0].id).toBe('other');
});
