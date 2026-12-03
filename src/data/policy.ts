import type { Tier } from '../types'

export interface TierInfo {
  label: string
  humans: 0 | 1 | 2
  /** Who fills the human slots. */
  who: string
  /** What usually lands here. */
  scope: string
  tone: 'neutral' | 'sky' | 'warning'
}

export const tiers: Record<Tier, TierInfo> = {
  low: {
    label: 'Low risk',
    humans: 0,
    who: 'Nobody. Merges once the checks pass.',
    scope: 'Copy, dependency bumps, behavior-preserving refactors, changes behind a feature flag',
    tone: 'neutral',
  },
  medium: {
    label: 'Medium risk',
    humans: 1,
    who: 'The person who directed the agent.',
    scope: 'Routine behavior changes in product code',
    tone: 'sky',
  },
  high: {
    label: 'High risk',
    humans: 2,
    who: 'The owners of each domain it touches.',
    scope: 'Billing writes, auth, shared contracts, CI workflows, the policy file itself',
    tone: 'warning',
  },
}

export interface PolicyRule {
  id: string
  tier: Tier
  /** Plain-language match, as it would read in the policy file. */
  match: string
}

/** Read from .gate/approvals.yml on the default branch. A pull request cannot change its own rules. */
export const policyRules: PolicyRule[] = [
  { id: 'copy-only', tier: 'low', match: 'Only string literals change in a presentation component' },
  { id: 'dependency-bump', tier: 'low', match: 'Lockfile and version change, no source files' },
  { id: 'refactor', tier: 'low', match: 'Behavior-preserving move or rename, no new call edges' },
  { id: 'product-behavior', tier: 'medium', match: 'Behavior change in product code inside one repo' },
  { id: 'billing-writes', tier: 'high', match: 'Writes to billing tables or fans out database writes' },
  { id: 'shared-contract', tier: 'high', match: 'Adds or changes a shared contract (proto, OpenAPI, SQL schema)' },
]

export const ruleById = (id: string) => policyRules.find((r) => r.id === id)

export const humansLabel = (n: number) => `${n} ${n === 1 ? 'human' : 'humans'}`
