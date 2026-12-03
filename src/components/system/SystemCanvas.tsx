import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Background,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import { STATUS_COLOR, type EdgeInfo } from '../../lib/system'
import { EdgeHoverCard } from './EdgeCard'
import { FlowEdge } from './FlowEdge'
import type { NodeKind } from '../../data/system'
import { KIND_ICON, KIND_LABEL, RepoGroup, SystemNode } from './SystemNode'

const nodeTypes = { sys: SystemNode, repo: RepoGroup }
const edgeTypes = { flow: FlowEdge }

function Legend({ showChanges, merged }: { showChanges: boolean; merged?: boolean }) {
  if (!showChanges) {
    return (
      <div className="space-y-1 border-b bg-muted/30 px-3 py-1.5 text-[11.5px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0 w-4 border-t-2" style={{ borderColor: STATUS_COLOR.unchanged }} />
            Arrow: one part depends on another
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-5 rounded-sm border bg-muted/50" />
            Repo, with its team
          </span>
          {merged && (
            <span className="flex items-center gap-1.5">
              <span className="rounded bg-violet-600 px-1.5 py-px text-[9px] font-bold tracking-wide text-white uppercase">
                Added by #431
              </span>
              New since the last baseline
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-muted-foreground">
          {(Object.keys(KIND_LABEL) as NodeKind[]).map((k) => {
            const Icon = KIND_ICON[k]
            return (
              <span key={k} className="flex items-center gap-1">
                <Icon className="size-3.5" />
                {KIND_LABEL[k]}
              </span>
            )
          })}
        </div>
      </div>
    )
  }
  const items: { label: string; color: string; style: 'solid' | 'dotted' | 'dashed' }[] = [
    { label: 'New part or connection', color: STATUS_COLOR.added, style: 'dotted' },
    { label: 'Changed', color: STATUS_COLOR.modified, style: 'dotted' },
    { label: 'Affected downstream', color: STATUS_COLOR.affected, style: 'solid' },
    { label: 'Missing link', color: STATUS_COLOR.risk, style: 'dashed' },
    { label: 'Unchanged', color: STATUS_COLOR.unchanged, style: 'solid' },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b bg-muted/30 px-3 py-1.5 text-[11.5px]">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span className="inline-block h-0 w-5 border-t-[3px]" style={{ borderColor: i.color, borderStyle: i.style }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

function Inner({
  nodes,
  edges,
  fitKey,
  fitNodeIds,
  onSelect,
  onSelectEdge,
  onHoverEdge,
}: {
  nodes: Node[]
  edges: Edge[]
  fitKey: string
  fitNodeIds?: string[]
  onSelect?: (id: string) => void
  onSelectEdge?: (id: string) => void
  onHoverEdge: (hover: { id: string; x: number; y: number } | null, e?: React.MouseEvent) => void
}) {
  const { fitView } = useReactFlow()

  // Re-frame when the view changes (before/after, a focused intent).
  useEffect(() => {
    const t = window.setTimeout(() => {
      fitView({
        padding: fitNodeIds?.length ? 0.6 : 0.08,
        duration: 400,
        maxZoom: 1.1,
        nodes: fitNodeIds?.length ? fitNodeIds.map((id) => ({ id })) : undefined,
      })
    }, 60)
    return () => window.clearTimeout(t)
    // fitKey encodes everything that should re-frame the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      forceColorMode="light"
      connectionMode={ConnectionMode.Loose}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      fitView
      fitViewOptions={{ padding: 0.08 }}
      minZoom={0.3}
      maxZoom={1.6}
      proOptions={{ hideAttribution: true }}
      onNodeClick={(_, n) => n.type === 'sys' && onSelect?.(n.id)}
      onEdgeClick={(_, e) => onSelectEdge?.(e.id)}
      onEdgeMouseEnter={(ev, e) => onHoverEdge({ id: e.id, x: ev.clientX, y: ev.clientY }, ev)}
      onEdgeMouseMove={(ev, e) => onHoverEdge({ id: e.id, x: ev.clientX, y: ev.clientY }, ev)}
      onEdgeMouseLeave={() => onHoverEdge(null)}
      onMoveStart={() => onHoverEdge(null)}
    >
      <Background gap={20} size={1} color="#e5e5ed" bgColor="#ffffff" />
      <Controls showInteractive={false} position="bottom-left" />
      <MiniMap pannable zoomable position="bottom-right" nodeStrokeWidth={2} style={{ width: 150, height: 96 }} className="!hidden md:!block" />
    </ReactFlow>
  )
}

export function SystemCanvas(props: {
  nodes: Node[]
  edges: Edge[]
  /** Changes whenever the view should be re-framed. */
  fitKey: string
  fitNodeIds?: string[]
  showChanges: boolean
  /** Baseline only: a pull request has been merged into the graph. */
  merged?: boolean
  height?: number | string
  tour?: string
  onSelect?: (id: string) => void
  onSelectEdge?: (id: string) => void
  /** A panel shown beside the canvas. Hides the baseline legend, the change legend always shows. */
  rail?: ReactNode
  railWidth?: number
}) {
  const { height = 580, tour, showChanges, merged, rail, railWidth = 270, ...rest } = props
  const box = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null)

  const onHoverEdge = (h: { id: string; x: number; y: number } | null) => {
    if (!h || !box.current) return setHover(null)
    const r = box.current.getBoundingClientRect()
    setHover({ id: h.id, x: h.x - r.left, y: h.y - r.top })
  }

  const hovered = hover ? (props.edges.find((e) => e.id === hover.id)?.data as { info?: EdgeInfo } | undefined)?.info : undefined
  const w = box.current?.clientWidth ?? 900
  const below = hover ? hover.y < (box.current?.clientHeight ?? (typeof height === 'number' ? height : 600)) * 0.5 : true

  return (
    <div data-tour={tour} className="flex overflow-hidden rounded-lg border bg-white" style={{ height }}>
      <div ref={box} className="relative flex min-w-0 flex-1 flex-col">
        {(!rail || showChanges) && <Legend showChanges={showChanges} merged={merged} />}
        <div className="min-h-0 flex-1">
          <ReactFlowProvider>
            <Inner {...rest} onHoverEdge={onHoverEdge} />
          </ReactFlowProvider>
        </div>
        {hover && hovered && (
          <div
            className="pointer-events-none absolute z-50"
            style={{
              left: Math.max(8, Math.min(hover.x + 14, w - 336)),
              top: below ? hover.y + 16 : hover.y - 16,
              transform: below ? undefined : 'translateY(-100%)',
            }}
          >
            <EdgeHoverCard info={hovered} />
          </div>
        )}
      </div>
      {rail && <aside className="shrink-0 overflow-y-auto border-l bg-white" style={{ width: railWidth }}>
          {rail}
        </aside>}
    </div>
  )
}
