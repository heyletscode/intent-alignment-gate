import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { PersonaId } from '../types'
import { AUTHOR, intentById } from '../data/intents'

export type ItemStatus = 'pending' | 'accepted' | 'changes' | 'rereview'

export type EntryKind = 'accept' | 'decline' | 'comment' | 'approve' | 'commit'

export interface ThreadEntry {
  /** Global order across every intent, used to build the conversation timeline. */
  seq: number
  by: PersonaId | 'agent'
  kind: EntryKind
  text: string
  sha?: string
}

export interface Review {
  status: ItemStatus
  /** The intent as the reviewer rewrote it (set on decline). */
  proposed?: string
  /** 1 until the agent has pushed a commit for this intent. */
  round: number
  commit?: string
  thread: ThreadEntry[]
}

export interface DemoData {
  reviews: Record<string, Review>
  seq: number
  merged: boolean
}

interface DemoActions {
  /** Reviewer accepts the intent as written (or as agreed). */
  accept: (id: string) => void
  /** Reviewer declines and writes the intent they expected. */
  decline: (id: string, text: string) => void
  /** Anyone adds a comment to an intent's conversation. */
  reply: (id: string, by: PersonaId, text: string) => void
  /** Author approves the proposed intent; the agent starts working. */
  approveIntent: (id: string) => void
  /** Agent finished: new commit pushed, intent goes back to the reviewer. */
  finishAgent: (id: string) => void
  merge: () => void
  reset: () => void
}

const initial: DemoData = { reviews: {}, seq: 0, merged: false }

export const blankReview = (): Review => ({ status: 'pending', round: 1, thread: [] })

export const useDemo = create<DemoData & DemoActions>()(
  persist(
    (set) => {
      const push = (
        s: DemoData,
        id: string,
        entry: Omit<ThreadEntry, 'seq'>,
        patch: Partial<Review> = {},
      ): Pick<DemoData, 'reviews' | 'seq'> => {
        const cur = s.reviews[id] ?? blankReview()
        const seq = s.seq + 1
        return {
          seq,
          reviews: { ...s.reviews, [id]: { ...cur, ...patch, thread: [...cur.thread, { ...entry, seq }] } },
        }
      }
      return {
        ...initial,
        accept: (id) =>
          set((s) => {
            const item = intentById(id)
            if (!item) return s
            return push(s, id, { by: item.reviewer, kind: 'accept', text: 'Accepted this intent.' }, { status: 'accepted' })
          }),
        decline: (id, text) =>
          set((s) => {
            const item = intentById(id)
            if (!item) return s
            return push(s, id, { by: item.reviewer, kind: 'decline', text }, { status: 'changes', proposed: text })
          }),
        reply: (id, by, text) => set((s) => push(s, id, { by, kind: 'comment', text })),
        approveIntent: (id) =>
          set((s) =>
            push(s, id, {
              by: AUTHOR,
              kind: 'approve',
              text: 'Approved the intent change and sent it to the coding agent.',
            }),
          ),
        finishAgent: (id) =>
          set((s) => {
            const item = intentById(id)
            const cur = s.reviews[id]
            if (!item || !cur) return s
            return push(
              s,
              id,
              { by: 'agent', kind: 'commit', text: item.after.commit.message, sha: item.after.commit.sha },
              { status: 'rereview', round: cur.round + 1, commit: item.after.commit.sha },
            )
          }),
        merge: () => set({ merged: true }),
        reset: () => set({ ...initial }),
      }
    },
    {
      name: 'intent-review-demo-v2',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
)

/** Working state of an intent: the author approved and the agent has not pushed yet. */
export const isAgentRunning = (r: Review | undefined) =>
  !!r && r.status === 'changes' && r.thread[r.thread.length - 1]?.kind === 'approve'
