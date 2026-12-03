import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageSquare, Search } from 'lucide-react'
import { useDemo } from '../store/demoStore'
import { getChecks, getPrs, type PrInfo } from '../lib/pulls'
import { Actor, CheckIcon, IntentChip, StateIcon, TierPill } from '../components/pr/parts'
import { Avatar, Badge, Button, cn } from '../components/ui'

function Row({ pr }: { pr: PrInfo }) {
  const s = useDemo()
  const nav = useNavigate()
  const checks = getChecks(s, pr.number)
  const failing = checks.some((c) => c.state === 'fail')
  const pending = checks.some((c) => c.state === 'pending')
  const overall = failing ? 'fail' : pending ? 'pending' : 'pass'
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => nav(`/pulls/${pr.number}`)}
      onKeyDown={(e) => e.key === 'Enter' && nav(`/pulls/${pr.number}`)}
      className="flex cursor-pointer items-start gap-3 border-b px-4 py-3 last:border-0 hover:bg-muted/40"
    >
      <span className="mt-0.5">
        <StateIcon state={pr.state} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold">{pr.title}</span>
          {pr.state === 'draft' && <Badge>Draft</Badge>}
          {pr.labels.map((l) => (
            <Badge key={l} tone={l === 'behavior-change' ? 'violet' : 'neutral'}>
              {l}
            </Badge>
          ))}
        </div>
        <div className="mt-1 text-[12px] text-muted-foreground">
          #{pr.number} opened {pr.opened} by {pr.authorName} · {pr.branch} into main
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-4 pt-0.5">
        <TierPill tier={pr.tier} />
        <span data-tour={pr.number === 431 ? 'intent-chip' : undefined} className="rounded-full">
          <IntentChip tone={pr.intent.tone}>{pr.intent.text}</IntentChip>
        </span>
        <CheckIcon state={overall} />
        <span className="flex min-w-8 items-center gap-1 text-[12px] text-muted-foreground">
          <MessageSquare className="size-3.5" />
          {pr.comments}
        </span>
        <span className="flex w-14 -space-x-1.5">
          {pr.reviewers.length === 0 ? (
            <Actor actor="agent" name={pr.authorName} size={22} />
          ) : (
            pr.reviewers.map((r) => (
              <span key={r.id} className="rounded-full ring-2 ring-white">
                <Avatar id={r.id} size={22} />
              </span>
            ))
          )}
        </span>
      </div>
    </div>
  )
}

export function PullsPage() {
  const s = useDemo()
  const all = getPrs(s)
  const [tab, setTab] = useState<'open' | 'merged'>('open')
  const [q, setQ] = useState('')
  const open = all.filter((p) => p.state !== 'merged')
  const merged = all.filter((p) => p.state === 'merged')
  const list = (tab === 'open' ? open : merged).filter(
    (p) => !q || p.title.toLowerCase().includes(q.toLowerCase()) || `#${p.number}`.includes(q),
  )
  const needing = open.filter((p) => p.intentOpen > 0).length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {(['open', 'merged'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded-md px-3 py-1.5 text-[13px]',
                tab === t ? 'bg-muted font-medium' : 'text-muted-foreground hover:bg-muted/60',
              )}
            >
              {t === 'open' ? `Open ${open.length}` : `Merged ${merged.length}`}
            </button>
          ))}
          {needing > 0 && (
            <span className="ml-2 text-[12px] text-warning">
              {needing} {needing === 1 ? 'pull request needs' : 'pull requests need'} a human
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search pull requests"
              className="h-[30px] w-[240px] rounded-lg border border-input bg-transparent pr-2.5 pl-7 text-[13px] outline-none focus:border-brand focus:ring-3 focus:ring-ring/20"
            />
          </div>
          <Button variant="primary" size="lg" disabled>
            New Pull Request
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        {list.length === 0 ? (
          <div className="px-4 py-10 text-center text-[13px] text-muted-foreground">
            {tab === 'merged' ? 'Nothing merged yet. Merge PR #431 to see it here.' : 'No pull requests match.'}
          </div>
        ) : (
          list.map((p) => <Row key={p.number} pr={p} />)
        )}
      </div>
    </div>
  )
}
