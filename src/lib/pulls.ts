import type { PersonaId, Tier } from '../types'
import type { DemoData } from '../store/demoStore'
import { prs, pr432Intents } from '../data/prs'
import { tiers } from '../data/policy'
import { intents, intentById } from '../data/intents'
import { ticket } from '../data/tickets'
import { allAccepted, commitCount, reviewerState, summarize, statusOf } from './status'
import { impactSummary } from './system'

export type PrTab = 'conversation' | 'intent' | 'system' | 'changes' | 'checks'
export const PR_TABS: PrTab[] = ['conversation', 'intent', 'system', 'changes', 'checks']

export type PrState = 'draft' | 'open' | 'merged'
export type ChipTone = 'brand' | 'success' | 'warning' | 'destructive' | 'neutral'

export interface Reviewer {
  id: PersonaId
  role: string
  state: 'author' | 'requested' | 'approved' | 'changes'
}

export interface PrInfo {
  number: number
  title: string
  authorName: string
  authorId?: PersonaId
  repo: string
  branch: string
  opened: string
  state: PrState
  files: number
  additions: number
  deletions: number
  labels: string[]
  silent: boolean
  triageReason?: string
  analysis?: string[]
  tier: Tier
  rules: { id: string; file: string }[]
  challenger?: { verdict: 'agree' | 'escalate'; note: string }
  /** The human who directed the agent, when the PR is agent-authored and not one of the demo personas. */
  directedBy?: string
  /** Human approvals the policy needs for this tier. */
  humansRequired: number
  ticket?: string
  intent: { tone: ChipTone; text: string }
  /** Number of intents that are not accepted yet. */
  intentOpen: number
  reviewers: Reviewer[]
  comments: number
}

export const PR_NUMBERS = [431, 432, 430, 429, 428]

const REVIEWER_ROLE: Partial<Record<PersonaId, string>> = {
  sam: 'Payments',
  marcus: 'Billing Platform',
}

export function getPr(s: DemoData, n: number): PrInfo | undefined {
  if (n === 431) {
    const sum = summarize(s)
    const open = sum.total - sum.accepted
    let intent: PrInfo['intent']
    if (s.merged || open === 0) {
      intent = { tone: 'success', text: 'Intent aligned' }
    } else if (sum.toReview > 0 && sum.withAuthor > 0) {
      intent = { tone: 'warning', text: `Intent: ${sum.toReview} to review, ${sum.withAuthor} with the author` }
    } else if (sum.withAuthor > 0) {
      intent = {
        tone: 'warning',
        text: `Intent: ${sum.withAuthor} ${sum.withAuthor === 1 ? 'change needs' : 'changes need'} the author`,
      }
    } else if (sum.running > 0 && sum.toReview === 0) {
      intent = { tone: 'brand', text: 'Intent: agent is updating the code' }
    } else {
      intent = { tone: 'warning', text: `Intent: ${sum.toReview} to review` }
    }
    const reviewers: Reviewer[] = [{ id: 'priya', role: 'Author', state: 'author' }]
    for (const who of ['sam', 'marcus'] as const) {
      reviewers.push({ id: who, role: REVIEWER_ROLE[who] ?? 'Reviewer', state: reviewerState(s, who) })
    }
    const thread = intents.reduce((n2, i) => n2 + (s.reviews[i.id]?.thread.length ?? 0), 0)
    return {
      number: 431,
      title: 'PAY-412: Ingest provider webhooks and update invoice status',
      authorName: 'Priya Nair',
      authorId: 'priya',
      repo: 'payments-service',
      branch: 'priya/pay-412-webhook-ingest',
      opened: '12 min ago',
      state: s.merged ? 'merged' : 'open',
      files: 14,
      additions: 486,
      deletions: 21,
      labels: ['behavior-change', 'cross-team', 'agent-authored'],
      silent: false,
      tier: 'high',
      rules: prs[0].rules,
      humansRequired: tiers.high.humans,
      ticket: ticket.key,
      intent,
      intentOpen: s.merged ? 0 : open,
      reviewers,
      comments: 1 + thread,
    }
  }
  const p = prs.find((x) => x.number === n)
  if (!p) return undefined
  return {
    number: p.number,
    title: p.title,
    authorName: p.author,
    repo: p.repo,
    branch: p.branch,
    opened: p.updated,
    state: 'open',
    files: p.files,
    additions: p.additions,
    deletions: p.deletions,
    labels: p.tier === 'medium' ? ['behavior-change', 'agent-authored'] : [p.triageReason ?? 'auto-passed'],
    silent: p.tier === 'low',
    triageReason: p.triageReason,
    analysis: p.analysis,
    tier: p.tier,
    rules: p.rules,
    challenger: p.challenger,
    directedBy: p.directedBy,
    humansRequired: tiers[p.tier].humans,
    intent:
      p.tier === 'medium'
        ? { tone: 'success', text: `Intent aligned (${pr432Intents.length} of ${pr432Intents.length})` }
        : { tone: 'neutral', text: 'No behavior change' },
    intentOpen: 0,
    reviewers: [],
    comments: 1,
  }
}

export const getPrs = (s: DemoData): PrInfo[] => PR_NUMBERS.flatMap((n) => getPr(s, n) ?? [])

/* ---------- Checks ---------- */

export interface CheckInfo {
  id: string
  name: string
  state: 'pass' | 'fail' | 'pending'
  summary: string
  details: string[]
  /** Required checks block merge. */
  required: boolean
  intent?: boolean
}

const STATUS_WORD: Record<string, string> = {
  pending: 'waiting for the reviewer',
  changes: 'change requested, waiting for the author',
  rereview: 're-review after the new commit',
  accepted: 'accepted',
}

export function getChecks(s: DemoData, n: number): CheckInfo[] {
  const pr = getPr(s, n)
  if (!pr) return []
  if (n === 431) {
    const sum = summarize(s)
    const commits = commitCount(s)
    const approvals = (['sam', 'marcus'] as const).filter((w) => reviewerState(s, w) === 'approved').length
    return [
      {
        id: 'ci',
        name: 'CI: payments-service',
        state: 'pass',
        summary: '148 tests passed',
        details: [
          'Unit: 112 passed',
          'Integration: 36 passed',
          commits > 0
            ? `Re-ran after ${commits} agent commit${commits > 1 ? 's' : ''} from intent review: passed`
            : 'No re-runs needed',
        ],
        required: true,
      },
      {
        id: 'ai',
        name: 'AI code review',
        state: 'pass',
        summary: '0 issues',
        details: ['Syntax, types, and security are clean.'],
        required: true,
      },
      {
        id: 'intent',
        name: 'Intent Review',
        state: allAccepted(s) ? 'pass' : 'pending',
        summary: allAccepted(s)
          ? `All ${sum.total} intents accepted`
          : `${sum.accepted} of ${sum.total} intents accepted`,
        details: intents.map((i) => `${i.title}: ${STATUS_WORD[statusOf(s, i.id)]}`),
        required: true,
        intent: true,
      },
      {
        id: 'policy',
        name: 'Approval policy',
        state: allAccepted(s) ? 'pass' : 'pending',
        summary: `High risk: ${approvals} of ${pr.humansRequired} human approvals`,
        details: [
          ...pr.rules.map((r) => `Rule ${r.id}: ${r.file}`),
          'Sam Ortiz (Payments) and Marcus Chen (Billing Platform) must accept their intents.',
          'Agent approvals never count toward a human slot.',
        ],
        required: true,
        intent: true,
      },
    ]
  }
  const base: CheckInfo[] = [
    { id: 'ci', name: 'CI', state: 'pass', summary: 'All tests passed', details: [], required: true },
    { id: 'ai', name: 'AI code review', state: 'pass', summary: '0 issues', details: [], required: true },
  ]
  if (pr.tier === 'medium') {
    return [
      ...base,
      {
        id: 'intent',
        name: 'Intent Review',
        state: 'pass',
        summary: `All ${pr432Intents.length} intents accepted`,
        details: pr432Intents.map((i) => `${i.title}: accepted by ${pr.directedBy}`),
        required: true,
        intent: true,
      },
      {
        id: 'policy',
        name: 'Approval policy',
        state: 'pass',
        summary: `Medium risk: 1 of 1 human approval (${pr.directedBy})`,
        details: [...pr.rules.map((r) => `Rule ${r.id}: ${r.file}`), `${pr.directedBy} directed the agent, so they fill the human slot.`],
        required: true,
        intent: true,
      },
    ]
  }
  return [
    ...base,
    {
      id: 'policy',
      name: 'Approval policy',
      state: 'pass',
      summary: `Low risk: 0 humans required. ${pr.triageReason ?? ''}`.trim(),
      details: [...(pr.analysis ?? []), ...(pr.challenger ? [`Challenger agrees: ${pr.challenger.note}`] : [])],
      required: true,
      intent: true,
    },
  ]
}

/** Why Merge is blocked, or null when ready. */
export function mergeBlockReason(s: DemoData, n: number): string | null {
  const pr = getPr(s, n)
  if (!pr) return null
  if (pr.state === 'merged') return null
  const failing = getChecks(s, n).filter((c) => c.required && c.state !== 'pass')
  if (failing.length === 0) return null
  return `Required checks are not passing: ${failing.map((c) => c.name).join(', ')}.`
}

/* ---------- Timeline ---------- */

export interface TimelineItem {
  id: string
  kind: 'comment' | 'bot' | 'event' | 'commit'
  actor: PersonaId | 'gate' | 'agent'
  /** Display name for authors outside the demo personas. */
  actorName?: string
  title: string
  time: string
  body?: string[]
  sha?: string
  tone?: 'success' | 'warning' | 'destructive' | 'brand' | 'violet'
  cta?: { label: string; tab: PrTab }
  cta2?: { label: string; tab: PrTab }
}

export function getTimeline(s: DemoData, n: number): TimelineItem[] {
  const pr = getPr(s, n)
  if (!pr) return []
  const items: TimelineItem[] = []
  const sysSum = impactSummary()

  if (n === 431) {
    items.push({
      id: 'desc',
      kind: 'comment',
      actor: 'priya',
      title: 'opened this pull request',
      time: '12 min ago',
      body: [
        `Implements ${ticket.key}: ${ticket.title}.`,
        ...ticket.acceptance.map((a) => `- ${a}`),
        'Generated by the Cursor agent.',
      ],
    })
    items.push({
      id: 'gate',
      kind: 'bot',
      actor: 'gate',
      title: 'reviewed the change for intent',
      time: '10 min ago',
      body: [
        `Read ${ticket.key}, the code graph and the diff of ${pr.files} files. ${intents.length} intents need a human to confirm:`,
        ...intents.map((i) => `- ${i.title}`),
        `System map: ${sysSum.reposChanged} repos changed and ${sysSum.reposAffected} more affected downstream, ${sysSum.touched} parts of the system touched.`,
      ],
      cta: { label: 'Open Intent tab', tab: 'intent' },
      cta2: { label: 'Open System map', tab: 'system' },
    })
    items.push({
      id: 'req',
      kind: 'event',
      actor: 'gate',
      title: 'requested intent reviews from Sam Ortiz (Payments) and Marcus Chen (Billing Platform)',
      time: '10 min ago',
    })

    const events: { seq: number; item: TimelineItem }[] = []
    for (const i of intents) {
      for (const e of s.reviews[i.id]?.thread ?? []) {
        const id = `${i.id}-${e.seq}`
        let item: TimelineItem
        if (e.kind === 'accept')
          item = { id, kind: 'event', actor: e.by as PersonaId, title: `accepted the intent "${i.title}"`, time: 'just now', tone: 'success' }
        else if (e.kind === 'decline')
          item = {
            id,
            kind: 'comment',
            actor: e.by as PersonaId,
            title: `declined the intent "${i.title}" and wrote a change`,
            time: 'just now',
            body: [e.text],
          }
        else if (e.kind === 'comment')
          item = {
            id,
            kind: 'comment',
            actor: e.by as PersonaId,
            title: `commented on "${i.title}"`,
            time: 'just now',
            body: [e.text],
          }
        else if (e.kind === 'approve')
          item = { id, kind: 'event', actor: e.by as PersonaId, title: `approved the intent change for "${i.title}"`, time: 'just now' }
        else
          item = {
            id,
            kind: 'commit',
            actor: 'agent',
            title: `pushed a commit for "${i.title}"`,
            time: 'just now',
            sha: e.sha,
            body: [e.text, intentById(i.id)?.after.commit.ci ?? ''],
          }
        events.push({ seq: e.seq, item })
      }
    }
    events.sort((a, b) => a.seq - b.seq).forEach((e) => items.push(e.item))

    if (!s.merged && allAccepted(s)) {
      items.push({
        id: 'aligned',
        kind: 'bot',
        actor: 'gate',
        title: 'marked Intent Review as passed',
        time: 'just now',
        tone: 'success',
        body: [`All ${intents.length} intents are accepted by their reviewers. This pull request can be merged.`],
      })
    }
    if (s.merged) {
      items.push({
        id: 'merged',
        kind: 'event',
        actor: 'priya',
        title: 'merged this pull request into main',
        time: 'just now',
        tone: 'violet',
      })
    }
    return items
  }

  items.push({
    id: 'desc',
    kind: 'comment',
    actor: 'agent',
    actorName: pr.authorName,
    title: 'opened this pull request',
    time: pr.opened,
    body: [pr.title],
  })
  if (pr.tier === 'medium') {
    items.push({
      id: 'gate',
      kind: 'bot',
      actor: 'gate',
      title: 'classified this pull request as medium risk',
      time: pr.opened,
      tone: 'brand',
      body: [
        `Rule ${pr.rules[0].id}: ${pr.rules[0].file}. ${pr.triageReason}.`,
        'Policy needs 1 human. On an agent-authored pull request, the person who directed the agent fills that slot.',
        `${pr.directedBy} accepted both intents. Nobody else was interrupted.`,
        ...(pr.analysis ?? []).map((a) => `- ${a}`),
      ],
      cta: { label: 'Open Intent tab', tab: 'intent' },
    })
    return items
  }
  items.push({
    id: 'gate',
    kind: 'bot',
    actor: 'gate',
    title: 'classified this pull request as low risk',
    time: pr.opened,
    tone: 'success',
    body: [
      `No behavior change: ${pr.triageReason}. Policy needs 0 humans.`,
      ...(pr.analysis ?? []).map((a) => `- ${a}`),
      ...(pr.challenger ? [`Challenger agrees: ${pr.challenger.note}`] : []),
    ],
  })
  return items
}
