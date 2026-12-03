import { ArrowRight } from 'lucide-react'
import type { EdgeInfo } from '../../lib/system'
import { STATUS_COLOR } from '../../lib/system'
import { cn } from '../ui'

/** One line of an arrow: what it sends or returns, with the old value struck through when it changed. */
function FlowRow({ label, now, before, expected }: { label: string; now?: string; before?: string; expected?: string }) {
  if (!now && !before && !expected) return null
  const changed = before !== undefined && before !== now
  return (
    <div className="space-y-1">
      <div className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</div>
      {expected && <div className="rounded bg-success/10 px-2 py-1 text-[12px] leading-snug text-success">{expected}</div>}
      {changed && (
        <div className="rounded bg-destructive/10 px-2 py-1 text-[12px] leading-snug text-destructive line-through decoration-destructive/50">
          {before || 'Nothing'}
        </div>
      )}
      {now !== undefined && (
        <div
          className={cn(
            'rounded px-2 py-1 text-[12px] leading-snug',
            changed ? 'bg-success/10 text-success' : 'bg-muted/50 text-foreground',
          )}
        >
          {now}
        </div>
      )}
    </div>
  )
}

export const statusText = (i: EdgeInfo) =>
  i.status === 'risk'
    ? 'Missing link'
    : i.status === 'added'
      ? 'New connection'
      : i.status === 'modified'
        ? 'Changed by this pull request'
        : i.status === 'affected'
          ? 'Affected downstream'
          : 'Unchanged'

export function EdgeStatusLine({ info }: { info: EdgeInfo }) {
  const color = STATUS_COLOR[info.status]
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
      <span className="flex items-center gap-1.5 font-semibold" style={{ color }}>
        <span className="inline-block size-2 rounded-full" style={{ background: color }} />
        {statusText(info)}
      </span>
      {info.fixes.map((f) => (
        <span key={f.intent} className="font-medium text-brand">
          Updated by agent for {f.intent} <span className="font-mono">{f.sha}</span>
        </span>
      ))}
    </div>
  )
}

/** Sends, returns and expected, shared by the hover card and the side sheet. */
export function EdgeFlowRows({ info }: { info: EdgeInfo }) {
  return (
    <div className="space-y-2.5">
      <FlowRow label="Sends" now={info.sends} before={info.prev?.sends} />
      <FlowRow label="Returns" now={info.returns} before={info.prev?.returns} />
      {info.expected && <FlowRow label="What should happen" expected={info.expected} />}
    </div>
  )
}

export function EdgeHoverCard({ info }: { info: EdgeInfo }) {
  return (
    <div className="w-[320px] space-y-2.5 rounded-xl border bg-white p-3.5 shadow-lg">
      <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
        <span className="truncate">{info.from.label}</span>
        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{info.to.label}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded border bg-muted/50 px-1.5 py-px font-mono text-[10.5px] text-muted-foreground">{info.via}</span>
        {info.label && <span className="text-[11.5px] text-muted-foreground">{info.label}</span>}
      </div>
      <EdgeFlowRows info={info} />
      <div className="border-t pt-2">
        <EdgeStatusLine info={info} />
        {info.intents.length > 0 && (
          <div className="mt-1.5 flex gap-1">
            {info.intents.map((i) => (
              <span
                key={i.id}
                className={cn(
                  'rounded px-1.5 py-px text-[10px] font-bold',
                  i.state === 'done' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning ring-1 ring-warning/30',
                )}
              >
                {i.id}
              </span>
            ))}
          </div>
        )}
        <div className="mt-1.5 text-[10.5px] text-muted-foreground">Click for details</div>
      </div>
    </div>
  )
}
