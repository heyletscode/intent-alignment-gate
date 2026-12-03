import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { NodeDetailInfo } from '../../lib/system'
import { Badge, Sheet } from '../ui'
import { byId } from '../../lib/dom'
import { KIND_ICON, KIND_LABEL, STATUS_LABEL } from './SystemNode'
import { STATUS_COLOR } from '../../lib/system'

const statusTone = { added: 'success', modified: 'amber', affected: 'violet', unchanged: 'neutral' } as const

/** Side sheet for one node: what changed, which files, which intents. */
export function NodeDetail({
  info,
  prNumber,
  onClose,
  onOpenEdge,
}: {
  info: NodeDetailInfo | null
  prNumber?: number
  onClose: () => void
  onOpenEdge?: (id: string) => void
}) {
  const nav = useNavigate()
  const Icon = info ? KIND_ICON[info.kind] : null

  const openIntent = (id: string) => {
    onClose()
    nav(`/pulls/${prNumber}/intent`)
    window.setTimeout(() => byId(`intent-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250)
  }

  return (
    <Sheet
      open={!!info}
      onClose={onClose}
      title={info?.label ?? ''}
      description={info ? `${KIND_LABEL[info.kind]}${info.repo ? ` in ${info.repo}` : ''}` : undefined}
    >
      {info && Icon && (
        <div className="space-y-4 text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <Icon className="size-4 text-muted-foreground" />
            {info.status !== 'unchanged' ? (
              <Badge tone={statusTone[info.status]}>{STATUS_LABEL[info.status]} in this pull request</Badge>
            ) : (
              <Badge>Not changed</Badge>
            )}
            {info.team && <Badge tone="sky">Owner: {info.team}</Badge>}
          </div>

          {info.what && (
            <section>
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">What changes</div>
              <p>{info.what}</p>
            </section>
          )}

          {info.note && (
            <section className="rounded-md border border-brand/30 bg-brand-soft px-3 py-2">
              <div className="mb-0.5 text-[11px] font-semibold tracking-wide text-brand uppercase">After the agent&apos;s fix</div>
              <p>{info.note}</p>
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

          {info.connections.length > 0 && onOpenEdge && (
            <section>
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Connections</div>
              <ul className="space-y-1.5">
                {info.connections.map((c) => (
                  <li key={c.edgeId}>
                    <button
                      onClick={() => onOpenEdge(c.edgeId)}
                      className="flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left hover:bg-muted/50"
                    >
                      <span
                        className="mt-1 inline-block size-2 shrink-0 rounded-full"
                        style={{ background: STATUS_COLOR[c.status] }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-medium">
                          {c.dir === 'in' ? 'From' : 'To'} {c.other}
                        </span>
                        <span className="block text-[12px] text-muted-foreground">{c.sends}</span>
                      </span>
                      <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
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

          {prNumber && info.status === 'unchanged' && info.intents.length === 0 && (
            <p className="text-muted-foreground">Nothing in this pull request touches this part of the system.</p>
          )}
        </div>
      )}
    </Sheet>
  )
}
