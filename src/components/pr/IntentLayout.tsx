import type { ReactNode } from 'react'
import { Check, CircleAlert } from 'lucide-react'
import { cn } from '../ui'
import { byId } from '../../lib/dom'

export interface OutlineItem {
  id: string
  label: string
  /** done = resolved, todo = needs action, bad = mismatch, idle = not reachable yet */
  state: 'done' | 'todo' | 'bad' | 'idle'
  group?: string
}

function Dot({ state }: { state: OutlineItem['state'] }) {
  if (state === 'done')
    return (
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
        <Check className="size-3" strokeWidth={3} />
      </span>
    )
  if (state === 'bad')
    return (
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
        <CircleAlert className="size-3" />
      </span>
    )
  if (state === 'todo')
    return (
      <span className="flex size-4 shrink-0 items-center justify-center">
        <span className="size-2 rounded-full bg-warning" />
      </span>
    )
  return (
    <span className="flex size-4 shrink-0 items-center justify-center">
      <span className="size-2 rounded-full border border-muted-foreground/40" />
    </span>
  )
}

/** Left outline (the intent equivalent of the file tree) plus the main review pane. */
export function IntentLayout({ outline, children }: { outline: OutlineItem[]; children: ReactNode }) {
  const jump = (id: string) => byId(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <div className="grid grid-cols-[220px_1fr] items-start gap-5">
      <nav data-tour="outline" className="sticky top-16 rounded-lg border bg-sidebar py-2">
        {outline.map((o) => (
          <div key={o.id}>
            {o.group && (
              <div className="px-3 pt-2 pb-1 text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
                {o.group}
              </div>
            )}
            <button
              onClick={() => jump(o.id)}
              className={cn(
                'flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12.5px] hover:bg-muted',
                o.state === 'idle' && 'text-muted-foreground',
              )}
            >
              <Dot state={o.state} />
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
            </button>
          </div>
        ))}
      </nav>
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  )
}
