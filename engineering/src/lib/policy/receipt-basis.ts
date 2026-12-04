import type { Policy, PolicyReceipt } from './evaluate';
/** Legacy P1 v1 was used for both default and saved policies. Do not guess when history is insufficient. */
export function migrateReceiptPolicy(policy: PolicyReceipt | undefined, at: string, saved?: Policy): PolicyReceipt | undefined {
 if(!policy || policy.basis)return policy;
 // A formerly unresolved receipt can become identifiable when first-save history is available.
 const {basisUnresolved: _unresolved, ...known}=policy;
 if(policy.ref==='P0 default')return {...known,basis:'default'};
 if(policy.ref!=='P1 v1'||policy.decision==='by_policy')return {...known,basis:'saved'};
 const reviewFirst=policy.reason.includes('Review first requires owner approval.');
 const receiptAt=Date.parse(at),savedAt=Date.parse(saved?.setAt??'');
 if(reviewFirst && (!saved || (saved.id==='P1'&&saved.version===1&&Number.isFinite(receiptAt)&&receiptAt<savedAt)))return {...known,ref:'P0 default',basis:'default'};
 if(saved?.id==='P1'&&saved.version===1&&receiptAt>savedAt)return {...known,basis:'saved'};
 return {...policy,basisUnresolved:true};
}
