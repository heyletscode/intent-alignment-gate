import { ArrowRight, CircleHelp, GitCommitHorizontal, PartyPopper, RotateCcw } from 'lucide-react'
import { STATUS_COLOR, reviewPath, type EdgeInfo, type StepDetail } from '../../lib/system'
import { Button, cn } from '../ui'
import { EdgeFlowRows, EdgeStatusLine } from './EdgeCard'

function Heading({ children }: { children: string }) {
  return <div className="mb-1.5 text-[10.5px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">{children}</div>
}

function IntentRow({ id, title, state, onOpen }: { id: string; title: string; state: 'open' | 'done'; onOpen: (id: string) => void }) {
  return (
    <button
      onClick={() => onOpen(id)}
      className="flex w-full items-center gap-2 rounded-md border bg-white px-2.5 py-1.5 text-left hover:bg-muted/50"
    >
      <span
        className={cn(
          'rounded px-1.5 py-px text-[10px] font-bold',
          state === 'done' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning ring-1 ring-warning/30',
        )}
      >
        {id}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12px]">{title}</span>
      <span className="text-[11px] text-muted-foreground">{state === 'done' ? 'Accepted' : 'Open'}</span>
      <ArrowRight className="size-3 text-muted-foreground" />
    </button>
  )
}

function ConnectionCard({ info, onOpen }: { info: EdgeInfo; onOpen: (id: string) => void }) {
  return (
    <div className="rounded-lg border bg-white p-2.5">
      <button onClick={() => onOpen(info.id)} className="mb-2 flex w-full flex-wrap items-center gap-1.5 text-left">
        <span className="text-[12px] font-semibold">{info.from.label}</span>
        <ArrowRight className="size-3 text-muted-foreground" />
        <span className="text-[12px] font-semibold">{info.to.label}</span>
        <span className="rounded border bg-muted/50 px-1.5 py-px font-mono text-[10px] text-muted-foreground">{info.via}</span>
      </button>
      <EdgeFlowRows info={info} />
      <div className="mt-2 border-t pt-1.5">
        <EdgeStatusLine info={info} />
      </div>
    </div>
  )
}

/** The side column in walkthrough mode: only what the current step is about. */
export function StepRail({
  index,
  detail,
  onOpenNode,
  onOpenEdge,
  onOpenIntent,
}: {
  index: number
  detail: StepDetail
  onOpenNode: (id: string) => void
  onOpenEdge: (id: string) => void
  onOpenIntent: (id: string) => void
}) {
  const { step } = detail
  return (
    <div>
      <div className="sticky top-0 z-10 border-b bg-brand-soft px-4 py-3">
        <div className="text-[11px] font-semibold tracking-wide text-brand uppercase">
          Step {index + 1} of {reviewPath.length}
        </div>
        <div className="mt-0.5 text-[14.5px] leading-snug font-semibold">{step.title}</div>
        <p className="mt-1 text-[12.5px] leading-snug text-foreground/75">{step.text}</p>
      </div>

      <div className="space-y-4 p-4">
        {detail.fixes.length > 0 && (
          <div className="rounded-md border border-brand/30 bg-brand-soft px-3 py-2">
            {detail.fixes.map((f) => (
              <p key={f.intent} className="flex items-start gap-1.5 text-[12px] text-brand">
                <GitCommitHorizontal className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  <b>Updated by the agent ({f.intent}):</b> {f.text}
                </span>
              </p>
            ))}
          </div>
        )}

        {detail.nodes.length > 0 && (
          <section>
            <Heading>What changes here</Heading>
            <ul className="space-y-1.5">
              {detail.nodes.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => onOpenNode(n.id)}
                    className="w-full rounded-md px-2 py-1.5 text-left hover:bg-muted/60"
                  >
                    <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                      <span className="inline-block size-2 rounded-full" style={{ background: STATUS_COLOR[n.status] }} />
                      {n.label}
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {n.status === 'added' ? 'new' : n.status === 'modified' ? 'changed' : 'affected'}
                      </span>
                    </div>
                    <div className="pl-3.5 text-[12px] leading-snug text-muted-foreground">{n.what}</div>
                    {n.note && <div className="pl-3.5 text-[11.5px] leading-snug text-brand">{n.note}</div>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {detail.edges.length > 0 && (
          <section>
            <Heading>What goes in and out</Heading>
            <div className="space-y-2">
              {detail.edges.map((e) => (
                <ConnectionCard key={e.id} info={e} onOpen={onOpenEdge} />
              ))}
            </div>
          </section>
        )}

        {detail.product.length > 0 && (
          <section>
            <Heading>What users will notice</Heading>
            <ul className="space-y-1.5">
              {detail.product.map((p) => (
                <li key={p.id} className="rounded-md bg-muted/40 px-2.5 py-1.5">
                  <div className="text-[12px] font-medium">
                    {p.title}
                    {p.changed && <span className="ml-1.5 text-[10.5px] font-semibold text-success">after the fix</span>}
                  </div>
                  <div className="text-[12px] leading-snug text-muted-foreground">{p.text}</div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-lg border border-warning/30 bg-warning/5 p-3">
          <Heading>Decide</Heading>
          {step.ask ? (
            <>
              <p className="flex items-start gap-1.5 text-[13px] leading-snug font-medium">
                <CircleHelp className="mt-0.5 size-4 shrink-0 text-warning" />
                {step.ask}
              </p>
              <div className="mt-2 space-y-1.5">
                {detail.intents.map((i) => (
                  <IntentRow key={i.id} {...i} onOpen={onOpenIntent} />
                ))}
              </div>
            </>
          ) : (
            <p className="text-[12.5px] text-muted-foreground">Nothing to decide here. This step is plumbing between the parts above.</p>
          )}
        </section>
      </div>
    </div>
  )
}

/** The last stop of the walkthrough. */
export function SummaryRail({
  touched,
  open,
  onReview,
  onRestart,
}: {
  touched: number
  open: string[]
  onReview: () => void
  onRestart: () => void
}) {
  return (
    <div>
      <div className="sticky top-0 z-10 border-b bg-brand-soft px-4 py-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-brand uppercase">
          <PartyPopper className="size-3.5" /> Walkthrough complete
        </div>
        <div className="mt-0.5 text-[14.5px] leading-snug font-semibold">You have walked through the whole change</div>
      </div>
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border p-2.5">
            <div className="text-[22px] leading-none font-semibold">{touched}</div>
            <div className="mt-1 text-[11.5px] text-muted-foreground">parts touched</div>
          </div>
          <div className="rounded-lg border p-2.5">
            <div className={cn('text-[22px] leading-none font-semibold', open.length > 0 && 'text-warning')}>{open.length}</div>
            <div className="mt-1 text-[11.5px] text-muted-foreground">intents still open</div>
          </div>
        </div>
        {open.length > 0 ? (
          <p className="text-[12.5px] leading-snug text-muted-foreground">
            Now say what you think. {open.join(', ')} {open.length === 1 ? 'is' : 'are'} waiting for someone to accept or rewrite.
          </p>
        ) : (
          <p className="text-[12.5px] leading-snug text-muted-foreground">Every intent behind this change is accepted.</p>
        )}
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="lg" onClick={onReview} className="w-full">
            {open.length > 0 ? 'Review the open intents' : 'Open the intent review'} <ArrowRight className="size-3.5" />
          </Button>
          <Button size="lg" onClick={onRestart} className="w-full">
            <RotateCcw className="size-3.5" /> Walk through again
          </Button>
        </div>
      </div>
    </div>
  )
}
