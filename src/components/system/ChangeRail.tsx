import { Network, Plug } from 'lucide-react'
import type { ChangeGroup, ChangeRow } from '../../lib/system'
import { cn } from '../ui'

/** The checklist beside the canvas: every part and arrow the PR changes, grouped by what happened to it. */
export function ChangeRail({
  groups,
  activeKey,
  onPick,
}: {
  groups: ChangeGroup[]
  activeKey: string | null
  onPick: (row: ChangeRow) => void
}) {
  const total = groups.filter((g) => g.key !== 'agent').reduce((n, g) => n + g.rows.length, 0)
  return (
    <div>
      <div className="sticky top-0 z-10 border-b bg-white px-3.5 py-2.5">
        <div className="text-[13px] font-semibold">What changed</div>
        <div className="text-[11.5px] text-muted-foreground">{total} parts and arrows. Click one to focus it.</div>
      </div>
      {groups.map((g) => (
        <section key={g.key} className="border-b last:border-0">
          <div className="flex items-center gap-2 px-3.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide uppercase" style={{ color: g.color }}>
            <span className="inline-block size-2 rounded-full" style={{ background: g.color }} />
            {g.title}
            <span className="text-muted-foreground">{g.rows.length}</span>
          </div>
          <ul className="px-1.5 pb-1.5">
            {g.rows.map((r) => {
              const Icon = r.kind === 'node' ? Network : Plug
              const key = `${r.kind}:${r.id}`
              return (
                <li key={key}>
                  <button
                    onClick={() => onPick(r)}
                    className={cn(
                      'w-full rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/60',
                      activeKey === key && 'bg-brand-soft ring-1 ring-brand/30',
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{r.title}</span>
                      {r.chips.map((c) => (
                        <span
                          key={c.id}
                          className={cn(
                            'rounded px-1 py-px text-[9px] font-bold',
                            c.state === 'done' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning ring-1 ring-warning/30',
                          )}
                        >
                          {c.id}
                        </span>
                      ))}
                    </div>
                    {r.summary && <div className="mt-0.5 line-clamp-2 pl-5 text-[11.5px] leading-snug text-muted-foreground">{r.summary}</div>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
