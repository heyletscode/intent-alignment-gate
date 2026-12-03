import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GitBranch, Network, RefreshCw } from 'lucide-react'
import { useDemo } from '../store/demoStore'
import { repos } from '../data/system'
import { buildGraph, edgeDetail, nodeDetail } from '../lib/system'
import { SystemCanvas } from '../components/system/SystemCanvas'
import { NodeDetail } from '../components/system/NodeDetail'
import { EdgeDetail } from '../components/system/EdgeDetail'
import { Badge, Banner, Button, Card, CardHeader, PageHeader } from '../components/ui'

export function SystemPage() {
  const s = useDemo()
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null)
  const graph = useMemo(
    () => buildGraph({ mode: 'baseline', demo: s }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.merged, s.reviews],
  )
  const info = selected ? nodeDetail(s, selected, 'baseline') : null
  const edgeInfo = selectedEdge ? edgeDetail(s, selectedEdge, 'baseline') : null

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: 'payments-service', to: '/pulls' }, { label: 'System graph' }]}
        icon={Network}
        title="System graph"
        subtitle="The gate reads your repos once and keeps a picture of how services, endpoints, data and contracts depend on each other. Every pull request is drawn on top of it."
      />

      {s.merged && (
        <Banner tone="success">
          Pull request #431 is merged. The new endpoint, sync module, batch route and event contract are now part of the baseline,
          marked <b>Added by #431</b>.
        </Banner>
      )}

      <div className="grid grid-cols-[1fr_290px] items-start gap-4">
        <div className="space-y-2">
          <SystemCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            fitKey={`baseline-${s.merged}`}
            showChanges={false}
            merged={s.merged}
            height={600}
            onSelect={setSelected}
            onSelectEdge={setSelectedEdge}
          />
          <p className="text-[12px] text-muted-foreground">
            Drag to pan and scroll to zoom. Hover an arrow to see what it carries. Click a box for its owner and role. Open a pull request to see it drawn on this map.
          </p>
        </div>

        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader title="Sources" sub={`${repos.length} repos, read together`} />
            <ul className="divide-y">
              {repos.map((r) => (
                <li key={r.id} className="px-4 py-2.5">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                    <GitBranch className="size-3.5 text-muted-foreground" />
                    <span className="font-mono text-[12px]">{r.id}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                    <Badge tone="sky" className="h-[18px] text-[10px]">
                      {r.team}
                    </Badge>
                    {r.role}
                  </div>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11.5px] text-muted-foreground">
                    {r.deps.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <div className="border-t bg-muted/30 px-4 py-3">
              <Button size="lg" disabled className="w-full">
                Add repository
              </Button>
              <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-muted-foreground">
                <RefreshCw className="mt-0.5 size-3 shrink-0" />
                Dependencies between repos are detected from imports, API clients and shared contracts. The graph updates on every
                merge.
              </p>
            </div>
          </Card>
          <p className="text-[12px] text-muted-foreground">
            Try it on{' '}
            <Link to="/pulls/431/system" className="text-brand hover:underline">
              pull request #431
            </Link>
            .
          </p>
        </aside>
      </div>

      <NodeDetail
        info={info}
        onClose={() => setSelected(null)}
        onOpenEdge={(id) => {
          setSelected(null)
          setSelectedEdge(id)
        }}
      />
      <EdgeDetail info={edgeInfo} onClose={() => setSelectedEdge(null)} />
    </div>
  )
}
