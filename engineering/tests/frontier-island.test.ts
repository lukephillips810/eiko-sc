import { expect, it, vi } from 'vitest';
import { IslandTrial, type TrialEvidence } from '../src/lib/frontier/island';
const target = { projectId: 'sample', sourceRevision: 'main-1', candidateId: 'feature', candidateVersion: 'v2' };
const evidence: TrialEvidence = { summary: 'Ran sample', checks: [{label:'sample',passed:true}], artifact:{name:'out',content:'ok',sha256:'example'} };
it('discards a superseded run even when its adapter ignores cancellation and the newer run finishes first', async () => {
  let finish!: (value: TrialEvidence) => void;
  const execute = vi.fn().mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce(evidence);
  const trial = new IslandTrial(target, 'a', {execute});
  const old = trial.run();
  await trial.run();
  expect(execute).toHaveBeenCalledTimes(1);
  trial.edit('b');
  await trial.run();
  finish({...evidence,summary:'Old result'});
  await old;
  expect(trial.snapshot()).toMatchObject({revision:2,phase:'passed',settings:'b',evidence});
});
it('keeps a cancelled late result out of the draft',async()=>{
  let finish!: (value: TrialEvidence) => void;
  const trial = new IslandTrial(target,null,{execute:()=>new Promise(resolve=>{finish=resolve;})});
  const pending=trial.run();
  trial.cancel();
  finish(evidence);
  await pending;
  expect(trial.snapshot().phase).toBe('draft');
  expect(trial.snapshot().evidence).toBeUndefined();
});

