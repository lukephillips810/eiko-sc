import type { Decision } from './model';
export interface MemoryCandidate { id:string; product:string; release:string; score?:number; revisits?:{releaseId:string} }
export interface MemorySkip { candidateId:string; because:{decisionAt:string;kind:Decision['kind'];reason:string;release:string} }
const packageName=(s:string)=>s.trim().toLowerCase();
/** Exact release decisions apply directly; a different release needs an explicit same-package revisits link. */
export function rerankWithMemory<T extends MemoryCandidate>(candidates:T[],decisions:Decision[]):{ranked:T[];skipped:MemorySkip[]} {
  const ranked:T[]=[],skipped:MemorySkip[]=[];
  for(const candidate of candidates){
    const related=decisions.filter(d=>Number.isFinite(Date.parse(d.at)) && packageName(d.product)===packageName(candidate.product) &&
      (d.releaseId===candidate.id || d.releaseId===candidate.revisits?.releaseId)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
    const latest=related[0];
    if(latest && ['dismissed','deferred'].includes(latest.kind)) skipped.push({candidateId:candidate.id,because:{decisionAt:latest.at,kind:latest.kind,reason:latest.reason?.trim()||'No reason recorded',release:`${latest.product} ${latest.version}`}});
    else ranked.push(candidate);
  }
  return {ranked:ranked.sort((a,b)=>(b.score??0)-(a.score??0)),skipped};
}
