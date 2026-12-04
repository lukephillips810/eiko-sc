/** An island belongs to a project revision and one version of a candidate release. */
export interface IslandTarget {
  projectId: string;
  sourceRevision: string;
  candidateId: string;
  candidateVersion: string;
}
export interface TrialEvidence {
  summary: string;
  checks: { label: string; passed: boolean }[];
  artifact: { name: string; content: string; sha256: string };
}
export interface IslandAdapter<Settings> {
  execute(target: Readonly<IslandTarget>, settings: Settings, signal: AbortSignal): Promise<TrialEvidence>;
}
export interface IslandState<Settings> {
  target: IslandTarget;
  settings: Settings;
  revision: number;
  phase: 'draft' | 'running' | 'passed' | 'failed';
  runId?: string;
  error?: string;
  evidence?: TrialEvidence;
}
export function createIsland<Settings>(target: IslandTarget, settings: Settings): IslandState<Settings> {
  if (Object.values(target).some(value => !value.trim())) throw new Error('Choose a project revision and a versioned candidate.');
  return { target: { ...target }, settings: structuredClone(settings), revision: 1, phase: 'draft' };
}
export function reviseIsland<Settings>(island: IslandState<Settings>, settings: Settings): IslandState<Settings> {
  return { ...createIsland(island.target, settings), revision: island.revision + 1 };
}

/** One controller per open island. Old runs cannot publish over edits or a later retry. */
export class IslandTrial<Settings> {
  private state: IslandState<Settings>;
  private active?: AbortController;
  private listeners = new Set<() => void>();

  constructor(target: IslandTarget, settings: Settings, private adapter: IslandAdapter<Settings>) {
    this.state = createIsland(target, settings);
  }
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private publish(state: IslandState<Settings>) {
    this.state = state;
    this.listeners.forEach(listener => listener());
  }
  edit(settings: Settings) {
    this.active?.abort();
    this.active = undefined;
    this.publish(reviseIsland(this.state, settings));
  }
  cancel() {
    if (!this.active) return;
    this.active.abort();
    this.active = undefined;
    this.publish({ ...this.state, phase: 'draft', runId: undefined });
  }
  async run() {
    if (this.active) return;
    const controller = new AbortController();
    this.active = controller;
    const current = structuredClone(this.state);
    this.publish({ ...current, runId: crypto.randomUUID(), phase: 'running', error: undefined, evidence: undefined });
    try {
      const evidence = await this.adapter.execute(current.target, current.settings, controller.signal);
      if (this.active !== controller) return;
      const passed = evidence.checks.length > 0 && evidence.checks.every(check => check.passed);
      this.publish({ ...this.state, phase: passed ? 'passed' : 'failed', evidence });
    } catch (error) {
      if (this.active === controller)
        this.publish({ ...this.state, phase: 'failed', error: error instanceof Error ? error.message : 'Trial failed.' });
    } finally {
      if (this.active === controller) this.active = undefined;
    }
  }
}
