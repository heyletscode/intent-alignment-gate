import { FileText, ShieldCheck } from 'lucide-react'
import { useDemo } from '../../../store/demoStore'
import { coreChanges, contextSources, intents } from '../../../data/intents'
import { people } from '../../../data/org'
import { summarize, statusOf } from '../../../lib/status'
import type { PrInfo } from '../../../lib/pulls'
import { IntentCard } from '../../IntentCard'
import { Badge, Banner, Card, CardHeader, IconTile } from '../../ui'
import { IntentLayout, type OutlineItem } from '../IntentLayout'

/* ---------- PR #431: the intent review ---------- */

function IntentReview() {
  const s = useDemo()
  const sum = summarize(s)

  const outline: OutlineItem[] = intents.map((i, idx) => {
    const st = statusOf(s, i.id)
    const prev = intents[idx - 1]
    return {
      id: `intent-${i.id}`,
      label: i.title,
      state: st === 'accepted' ? 'done' : st === 'changes' ? 'bad' : 'todo',
      group: !prev || prev.reviewer !== i.reviewer ? `${people[i.reviewer].name} · ${people[i.reviewer].team}` : undefined,
    }
  })

  return (
    <IntentLayout outline={outline}>
      <Card className="overflow-hidden" tour="core-changes">
        <CardHeader
          title="What the gate understood"
          sub="It read the ticket context and the diff, and wrote down what this change actually does."
          right={
            <Badge tone={sum.accepted === sum.total ? 'success' : 'warning'}>
              {sum.accepted} of {sum.total} intents accepted
            </Badge>
          }
        />
        <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2.5 text-[12px] text-muted-foreground">
          Context used:
          {contextSources.map((c) => (
            <Badge key={c}>{c}</Badge>
          ))}
        </div>
        <ul className="divide-y">
          {coreChanges.map((c) => (
            <li key={c.title} className="flex gap-3 px-4 py-2.5">
              <IconTile icon={FileText} tone="sky" />
              <div className="min-w-0">
                <div className="text-[13px] font-medium">{c.title}</div>
                <div className="text-[12.5px] text-muted-foreground">{c.detail}</div>
                <div className="mt-0.5 font-mono text-[11px] text-muted-foreground/80">{c.files}</div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {!s.merged && (
        <Banner tone="info">
          {sum.total} behaviors came out of this change that the ticket does not state. Reviewers accept each intent, or decline and
          write the intent they expected. The author replies, approves, and an agent pushes a new commit for re-review.
        </Banner>
      )}

      {intents.map((i, idx) => (
        <div
          id={`intent-${i.id}`}
          key={i.id}
          className="scroll-mt-16"
          data-tour={idx === 0 ? 'intent-first' : undefined}
        >
          <IntentCard item={i} index={idx + 1} total={intents.length} locked={s.merged} />
        </div>
      ))}
    </IntentLayout>
  )
}

/* ---------- Auto-passed PRs ---------- */

function SilentIntent({ pr }: { pr: PrInfo }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex gap-3 px-4 py-4">
        <IconTile icon={ShieldCheck} tone="success" />
        <div>
          <div className="text-[14px] font-semibold">No behavior change detected</div>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            The Intent Gate stayed silent on this pull request: {pr.triageReason?.toLowerCase()}. Nobody was interrupted.
          </p>
        </div>
      </div>
      <div className="border-t bg-muted/30 px-4 py-3">
        <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Why it stayed silent</div>
        <ul className="list-disc space-y-1 pl-4 text-[12.5px] text-muted-foreground">
          {pr.analysis?.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

export function IntentTab({ pr }: { pr: PrInfo }) {
  return pr.silent ? <SilentIntent pr={pr} /> : <IntentReview />
}
