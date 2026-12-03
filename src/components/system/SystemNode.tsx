import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Cloud, Database, MonitorSmartphone, Package, Plug, Radio, Server, type LucideIcon } from 'lucide-react'
import type { NodeKind } from '../../data/system'
import type { RepoFlowNode, SysFlowNode } from '../../lib/system'
import { cn } from '../ui'

export const KIND_ICON: Record<NodeKind, LucideIcon> = {
  service: Server,
  endpoint: Plug,
  module: Package,
  datastore: Database,
  event: Radio,
  external: Cloud,
  product: MonitorSmartphone,
}

export const KIND_LABEL: Record<NodeKind, string> = {
  service: 'Service',
  endpoint: 'Endpoint',
  module: 'Module',
  datastore: 'Data store',
  event: 'Event contract',
  external: 'External system',
  product: 'Product surface',
}

export const STATUS_LABEL = {
  added: 'New',
  modified: 'Changed',
  affected: 'Affected',
  unchanged: '',
} as const

const ring = {
  added: 'border-success bg-success/5',
  modified: 'border-amber-500 bg-amber-50',
  affected: 'border-violet-500 border-dashed bg-violet-50',
  unchanged: 'border-border bg-white',
} as const

const tag = {
  added: 'bg-success text-white',
  modified: 'bg-amber-500 text-white',
  affected: 'bg-violet-600 text-white',
  unchanged: '',
} as const

const sides: [string, Position][] = [
  ['t', Position.Top],
  ['b', Position.Bottom],
  ['l', Position.Left],
  ['r', Position.Right],
]

export function SystemNode({ data, selected }: NodeProps<SysFlowNode>) {
  const Icon = KIND_ICON[data.kind]
  return (
    <div
      className={cn(
        'relative flex h-[60px] w-[210px] cursor-pointer items-center gap-2.5 rounded-lg border-2 px-3 shadow-xs transition-opacity',
        ring[data.status],
        data.dim && 'opacity-30',
        data.trail && 'opacity-60',
        data.highlight && 'ring-4 ring-brand/30',
        selected && 'ring-2 ring-brand',
      )}
    >
      {sides.map(([id, pos]) => (
        <Handle key={id} id={id} type="source" position={pos} className="!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent" />
      ))}
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-md',
          data.status === 'unchanged' ? 'bg-muted text-muted-foreground' : 'bg-white/80 text-foreground',
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[12.5px] font-semibold">{data.label}</div>
        {data.sub && <div className="truncate font-mono text-[10px] text-muted-foreground">{data.sub}</div>}
      </div>
      <div className="absolute -top-2.5 right-2 flex items-center gap-1">
        {data.addedBy && (
          <span className="rounded bg-violet-600 px-1.5 py-px text-[9px] font-bold tracking-wide text-white uppercase">
            Added by {data.addedBy}
          </span>
        )}
        {data.status !== 'unchanged' && (
          <span className={cn('rounded px-1.5 py-px text-[9px] font-bold tracking-wide uppercase', tag[data.status])}>
            {STATUS_LABEL[data.status]}
          </span>
        )}
        {data.chips.map((c) => (
          <span
            key={c.id}
            title={c.state === 'done' ? 'Intent accepted' : 'Intent still open'}
            className={cn(
              'rounded px-1.5 py-px text-[9px] font-bold',
              c.state === 'done' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning ring-1 ring-warning/30',
            )}
          >
            {c.id}
          </span>
        ))}
      </div>
    </div>
  )
}

export function RepoGroup({ data }: NodeProps<RepoFlowNode>) {
  return (
    <div
      className={cn(
        'h-full w-full rounded-xl border bg-muted/30 transition-opacity',
        data.highlight && 'border-brand bg-brand-soft/60 ring-4 ring-brand/20',
        data.dim && 'opacity-50',
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3 pt-2">
        <span className="truncate font-mono text-[11.5px] font-semibold">{data.name}</span>
        <span className="shrink-0 rounded-full border bg-white px-2 py-px text-[10px] font-medium text-muted-foreground">
          {data.team}
        </span>
      </div>
      <div className="truncate px-3 text-[10.5px] text-muted-foreground">{data.role}</div>
    </div>
  )
}
