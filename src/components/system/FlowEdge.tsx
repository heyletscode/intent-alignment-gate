import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from '@xyflow/react'
import type { SysFlowEdge } from '../../lib/system'

/** An arrow that shows its label, with the old value struck through when this PR changed it. */
export function FlowEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  data,
}: EdgeProps<SysFlowEdge>) {
  const [path, lx, ly] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })
  const info = data?.info
  const color = data?.color ?? '#9a9bb0'
  const label = info?.label
  const old = info?.prev?.label
  const diff = !!label && old !== undefined && old !== label

  return (
    <>
      <BaseEdge path={path} markerEnd={markerEnd} style={style} interactionWidth={28} />
      {(label || (old && diff)) && (
        <EdgeLabelRenderer>
          <div
            className="pointer-events-none absolute rounded border bg-white/95 px-1.5 py-0.5 text-[10.5px] leading-tight font-semibold whitespace-nowrap"
            style={{
              transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`,
              borderColor: info?.status === 'unchanged' ? '#e4e4ec' : color,
              color: info?.status === 'unchanged' ? '#6b6d85' : color,
              opacity: style?.opacity as number | undefined,
            }}
          >
            {diff && old && <span className="mr-1 text-destructive line-through decoration-destructive/60">{old}</span>}
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
