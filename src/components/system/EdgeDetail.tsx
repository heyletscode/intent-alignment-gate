import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { EdgeInfo } from '../../lib/system'
import { Badge, Sheet } from '../ui'
import { byId } from '../../lib/dom'
import { EdgeFlowRows, EdgeStatusLine } from './EdgeCard'

function End({ label, repo, team }: { label: string; repo: string | null; team: string | null }) {
  return (
    <div className="min-w-0 flex-1 rounded-md border bg-muted/30 px-3 py-2">
      <div className="truncate text-[13px] font-semibold">{label}</div>
      <div className="truncate font-mono text-[11px] text-muted-foreground">{repo ?? 'External'}</div>
      {team && <div className="text-[11px] text-muted-foreground">Owner: {team}</div>}
    </div>
  )
}

/** Side sheet for one arrow: what it sends and returns, what changed, where, and which intents. */
export function EdgeDetail({
  info,
  prNumber,
  onClose,
}: {
  info: EdgeInfo | null
  prNumber?: number
  onClose: () => void
}) {
  const nav = useNavigate()

  const openIntent = (id: string) => {
    onClose()
    nav(`/pulls/${prNumber}/intent`)
    window.setTimeout(() => byId(`intent-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250)
  }

  return (
    <Sheet
      open={!!info}
      onClose={onClose}
      title={info ? `${info.from.label} to ${info.to.label}` : ''}
      description={info ? `Connection over ${info.via}` : undefined}
    >
      {info && (
        <div className="space-y-4 text-[13px]">
          <div className="flex items-center gap-2">
            <End {...info.from} />
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            <End {...info.to} />
          </div>

          <EdgeStatusLine info={info} />

          <section>
            <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {info.prev ? 'What this arrow carries, before and now' : 'What this arrow carries'}
            </div>
            <EdgeFlowRows info={info} />
          </section>

          {info.fixes.length > 0 && (
            <section className="rounded-md border border-brand/30 bg-brand-soft px-3 py-2">
              <div className="mb-0.5 text-[11px] font-semibold tracking-wide text-brand uppercase">Updated by the agent</div>
              {info.fixes.map((f) => (
                <p key={f.intent}>
                  Fix for {f.intent}, commit <span className="font-mono">{f.sha}</span>
                </p>
              ))}
            </section>
          )}

          {info.files.length > 0 && (
            <section>
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Files</div>
              <ul className="space-y-1">
                {info.files.map((f) => (
                  <li key={f} className="font-mono text-[12px]">
                    {f}
                  </li>
                ))}
              </ul>
              {prNumber && (
                <button
                  onClick={() => {
                    onClose()
                    nav(`/pulls/${prNumber}/changes`)
                  }}
                  className="mt-1.5 text-[12px] text-brand hover:underline"
                >
                  Open the Changes tab
                </button>
              )}
            </section>
          )}

          {info.intents.length > 0 && (
            <section>
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Linked intents</div>
              <ul className="space-y-1.5">
                {info.intents.map((i) => (
                  <li key={i.id}>
                    <button
                      onClick={() => openIntent(i.id)}
                      className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left hover:bg-muted/50"
                    >
                      <Badge tone={i.state === 'done' ? 'success' : 'warning'}>{i.id}</Badge>
                      <span className="min-w-0 flex-1 truncate">{i.title}</span>
                      <span className="text-[12px] text-muted-foreground">{i.state === 'done' ? 'Accepted' : 'Open'}</span>
                      <ArrowRight className="size-3.5 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Sheet>
  )
}
