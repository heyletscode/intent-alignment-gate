import type { PersonaId } from '../types'
import { intents } from '../data/intents'
import { blankReview, isAgentRunning, type DemoData, type ItemStatus, type Review } from '../store/demoStore'

type Snap = Pick<DemoData, 'reviews'>

export const reviewOf = (s: Snap, id: string): Review => s.reviews[id] ?? blankReview()

export const statusOf = (s: Snap, id: string): ItemStatus => reviewOf(s, id).status

export interface IntentSummary {
  total: number
  accepted: number
  /** Waiting for a reviewer: first look, or a re-review after a commit. */
  toReview: number
  /** A reviewer asked for a change; the author has to respond. */
  withAuthor: number
  /** The agent is working on a commit. */
  running: number
}

export function summarize(s: Snap): IntentSummary {
  let accepted = 0
  let toReview = 0
  let withAuthor = 0
  let running = 0
  for (const i of intents) {
    const r = reviewOf(s, i.id)
    if (r.status === 'accepted') accepted++
    else if (r.status === 'changes') {
      if (isAgentRunning(r)) running++
      else withAuthor++
    } else toReview++
  }
  return { total: intents.length, accepted, toReview, withAuthor, running }
}

export const allAccepted = (s: Snap) => intents.every((i) => statusOf(s, i.id) === 'accepted')

/** Review state of a person across the intents assigned to them. */
export function reviewerState(s: Snap, who: PersonaId): 'approved' | 'changes' | 'requested' {
  const mine = intents.filter((i) => i.reviewer === who)
  if (mine.length > 0 && mine.every((i) => statusOf(s, i.id) === 'accepted')) return 'approved'
  if (mine.some((i) => statusOf(s, i.id) === 'changes')) return 'changes'
  return 'requested'
}

/** Number of agent commits pushed during intent review. */
export const commitCount = (s: Snap) => intents.filter((i) => reviewOf(s, i.id).commit).length
