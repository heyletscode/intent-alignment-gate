export type PersonaId = 'priya' | 'marcus' | 'sam'

export interface Person {
  id: PersonaId
  name: string
  role: string
  team: string
  initials: string
  color: string
}

export interface Citation {
  file: string
  /** e.g. "142-151" */
  lines: string
  symbol: string
  grounding: string
  /** Snippet with absolute starting line number; highlight is an inclusive range. */
  startLine: number
  code: string
  highlight?: [number, number]
  note?: string
}

/** The commit the coding agent pushes after the author approves an intent change. */
export interface AgentCommit {
  sha: string
  message: string
  files: string
  /** Unified-diff-like text, lines starting with +/-/space. */
  diff: string
  ci: string
}

/** One thing the change does, written down by the gate from the ticket context and the diff. */
export interface IntentItem {
  id: string
  title: string
  category: 'Failure & Error Path' | 'Silent Assumption' | 'Cross-Team Contract' | 'Data Access'
  /** The intent as the gate wrote it. */
  intent: string
  /** Why the gate raised it. */
  why: string
  evidence: Citation
  reviewer: PersonaId
  /** What the gate sees after the agent's commit. The summary is plain language; the code only shows on the Changes tab. */
  after: { summary: string; evidence: Citation; commit: AgentCommit }
}

export type Tier = 'low' | 'medium' | 'high'

export interface PullRequest {
  number: number
  title: string
  author: string
  repo: string
  branch: string
  updated: string
  files: number
  additions: number
  deletions: number
  triage: 'auto-pass' | 'gated'
  tier: Tier
  /** Policy rules that put the change in this tier, with the file that triggered each. */
  rules: { id: string; file: string }[]
  /** A second, independent check on the tier. It can escalate a zero-human decision. */
  challenger?: { verdict: 'agree' | 'escalate'; note: string }
  /** The human who directed the agent. On agent-authored PRs they count as the required reviewer. */
  directedBy?: string
  triageReason?: string
  analysis?: string[]
}
