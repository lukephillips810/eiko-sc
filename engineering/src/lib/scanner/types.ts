/** Shared types for the Eiko scanner. The scanner runs in the browser (folder scan)
 *  and on the server (harness sync), so this module must stay free of Node/DOM APIs. */

export type GroupId = 'build' | 'services' | 'context' | 'agents';

export type PartStatus = 'in-source' | 'configured' | 'present' | 'detected' | 'connected';

export interface ScanFile {
  /** Path relative to the project root, using forward slashes. */
  path: string;
  /** Text content. Only manifests, config and docs need content; everything else can be a bare path. */
  content?: string;
}

export interface ScanInput {
  name?: string;
  files: ScanFile[];
  /** Harness the scan came from, e.g. "claude-code". Marks that agent as connected. */
  harness?: string;
}

export interface Part {
  id: string;
  name: string;
  group: GroupId;
  kind: string;
  note: string;
  status: PartStatus;
  statusText: string;
  /** Files that prove this part exists. */
  evidence: string[];
  /** Key into the dashboard logo set; undefined renders a neutral glyph. */
  logo?: string;
  /** Planet tint as "r,g,b". */
  color: string;
  version?: string;
}

export interface Finding {
  id: string;
  title: string;
  body: string;
  partIds: string[];
}

export interface ProposalDraft {
  key: string;
  title: string;
  summary: string;
  filePath: string;
  content: string;
  partIds: string[];
}

export interface Snapshot {
  localSource?: { rootBasename:string; packageName:string; manifestSha256:string };
  fictional?: true;
  importedSource?: { url: string; commit: string; scannedAt: string; excluded: Record<string, number> };
  version: 1;
  name: string;
  harness?: string;
  stack: string;
  packageManager?: string;
  stats: { files: number; read: number; parts: number };
  parts: Part[];
  findings: Finding[];
  commands: { name: string; command: string }[];
}

export interface ScanResult {
  snapshot: Snapshot;
  proposals: ProposalDraft[];
}

