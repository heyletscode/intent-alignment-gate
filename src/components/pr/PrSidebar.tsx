import { Link } from 'react-router-dom'
import { Check, CircleDashed, Clock, TriangleAlert } from 'lucide-react'
import { people } from '../../data/org'
import { useDemo } from '../../store/demoStore'
import { summarize } from '../../lib/status'
import type { PrInfo, Reviewer } from '../../lib/pulls'
import { Avatar, Badge } from '../ui'

function ReviewerRow({ r }: { r: Reviewer }) {
  const p = people[r.id]
  const icon =
    r.state === 'approved' ? (
      <Check className="size-4 text-success" />
    ) : r.state === 'changes' ? (
      <TriangleAlert className="size-4 text-warning" />
    ) : r.state === 'requested' ? (
      <Clock className="size-4 text-warning" />
    ) : (
      <CircleDashed className="size-4 text-muted-foreground" />
    )
  const text =
    r.state === 'approved'
      ? 'Accepted all intents'
      : r.state === 'changes'
        ? 'Requested changes'
        : r.state === 'requested'
          ? 'Review requested'
          : 'Author'
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <Avatar id={r.id} size={26} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[13px] font-medium">{p.name}</div>
        <div className="truncate text-[11.5px] text-muted-foreground">
          {r.state === 'author' ? r.role : `${r.role} · ${text}`}
        </div>
      </div>
      <span title={text}>{icon}</span>
    </div>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b py-3 last:border-0">
      <div className="mb-1.5 text-[12px] font-semibold text-muted-foreground">{title}</div>
      {children}
    </div>
  )
}

export function PrSidebar({ pr }: { pr: PrInfo }) {
  const s = useDemo()
  const sum = summarize(s)
  return (
    <aside className="w-[270px] shrink-0 pt-1">
      <Block title="Reviewers">
        {pr.reviewers.length === 0 ? (
          <div className="text-[12.5px] text-muted-foreground">No reviewers needed. The gate found no behavior change.</div>
        ) : (
          pr.reviewers.map((r) => <ReviewerRow key={r.id} r={r} />)
        )}
      </Block>
      <Block title="Labels">
        <div className="flex flex-wrap gap-1.5">
          {pr.labels.map((l) => (
            <Badge key={l} tone={l === 'behavior-change' ? 'violet' : 'neutral'}>
              {l}
            </Badge>
          ))}
        </div>
      </Block>
      {pr.ticket && (
        <Block title="Linked ticket">
          <div className="flex items-center gap-2 text-[13px]">
            <Badge tone="sky">Jira</Badge>
            <span className="font-mono text-[12px]">{pr.ticket}</span>
          </div>
        </Block>
      )}
      {!pr.silent && (
        <Block title="Intent">
          <div className="text-[12.5px] text-muted-foreground">
            {sum.accepted} of {sum.total} intents accepted.
          </div>
          <Link to={`/pulls/${pr.number}/intent`} className="mt-1 inline-block text-[12.5px] text-brand hover:underline">
            Open intent review
          </Link>
        </Block>
      )}
    </aside>
  )
}
