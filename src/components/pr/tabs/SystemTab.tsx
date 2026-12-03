import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { GitCommitHorizontal, Maximize2, Minimize2, Network, ShieldCheck, X } from 'lucide-react'
import { useDemo } from '../../../store/demoStore'
import { intentNodes, silentGraph } from '../../../data/system'
import { intentById } from '../../../data/intents'
import {
  buildGraph,
  changeGroups,
  edgeDetail,
  impactSummary,
  intentSpotlight,
  mapChanges,
  nodeDetail,
  reviewPath,
  stepDetail,
  stepSpotlight,
  stepsSpotlight,
  walkSummary,
  type ChangeRow,
  type GraphMode,
  type Spotlight,
} from '../../../lib/system'
import type { PrInfo } from '../../../lib/pulls'
import { SystemCanvas } from '../../system/SystemCanvas'
import { NodeDetail } from '../../system/NodeDetail'
import { EdgeDetail } from '../../system/EdgeDetail'
import { ChangeRail } from '../../system/ChangeRail'
import { ReviewStepper } from '../../system/ReviewStepper'
import { StepRail, SummaryRail } from '../../system/StepRail'
import { byId } from '../../../lib/dom'
import { Badge, Banner, Button, Card, CardHeader, IconTile, KpiTile, Segmented, Switch, cn } from '../../ui'

/* ---------- PR #431 ---------- */

function SystemMap({ pr }: { pr: PrInfo }) {
  const s = useDemo()
  const [params, setParams] = useSearchParams()
  const focus = params.get('focus') && intentNodes[params.get('focus')!] ? params.get('focus') : null
  const [mode, setMode] = useState<GraphMode>('after')
  const [changesOnly, setChangesOnly] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const [pick, setPick] = useState<ChangeRow | null>(null)

  const sum = impactSummary()

  // Fullscreen: the whole map area (toolbar, walkthrough, map and its sheets) goes fullscreen together.
  const mapArea = useRef<HTMLDivElement>(null)
  const [isFs, setIsFs] = useState(false)
  useEffect(() => {
    const onChange = () => setIsFs(document.fullscreenElement === mapArea.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFs = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void mapArea.current?.requestFullscreen().catch(() => undefined)
  }

  // One spotlight at a time: the walkthrough, a picked row, or an intent from "Show on map".
  const spotKey =
    mode !== 'after' ? '' : step !== null ? `step${step}` : pick ? `row:${pick.kind}:${pick.id}` : focus ? `focus${focus}` : ''
  const total = reviewPath.length
  const { spotlight, trail } = useMemo<{ spotlight: Spotlight | null; trail: Spotlight | null }>(() => {
    if (!spotKey) return { spotlight: null, trail: null }
    // The summary shows the whole path at full strength. A step shows the steps before it as a fainter trail.
    if (step !== null) {
      if (step >= total) return { spotlight: stepsSpotlight(0, total), trail: null }
      return { spotlight: stepSpotlight(reviewPath[step]), trail: step > 0 ? stepsSpotlight(0, step) : null }
    }
    if (pick) return { spotlight: pick.spotlight, trail: null }
    return { spotlight: focus ? intentSpotlight(s, focus) : null, trail: null }
    // The demo store changes identity on every action, so depend on the parts the graph reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotKey, s.reviews])

  const graph = useMemo(
    () => buildGraph({ mode, demo: s, spotlight, trail, changesOnly: mode === 'after' && changesOnly }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, s.reviews, s.merged, spotlight, trail, changesOnly],
  )
  const groups = useMemo(
    () => changeGroups(s),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.reviews],
  )
  const info = selected ? nodeDetail(s, selected, mode) : null
  const edgeInfo = selectedEdge ? edgeDetail(s, selectedEdge, mode) : null
  const changes = mapChanges(s)
  const focused = focus ? intentById(focus) : null
  const clearSpotlight = () => {
    setPick(null)
    if (focus) setParams({}, { replace: true })
  }
  const nav = useNavigate()
  const openIntent = (id: string) => {
    nav(`/pulls/${pr.number}/intent`)
    window.setTimeout(() => byId(`intent-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250)
  }
  const goStep = (n: number | null) => {
    setStep(n === null ? null : Math.max(0, Math.min(n, total)))
    if (n !== null) setPick(null)
  }

  // Arrow keys move through the walkthrough and Esc leaves it. Ignored while typing or while a sheet is open.
  const sheetOpen = !!selected || !!selectedEdge
  useEffect(() => {
    if (step === null || sheetOpen) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setStep((v) => (v === null ? v : Math.min(v + 1, total)))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setStep((v) => (v === null ? v : Math.max(v - 1, 0)))
      } else if (e.key === 'Escape') setStep(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, sheetOpen, total])

  const pickRow = (r: ChangeRow) => {
    setStep(null)
    setPick(r)
    if (r.kind === 'node') setSelected(r.id)
    else setSelectedEdge(r.id)
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <CardHeader
          title="What this pull request touches in the system"
          sub="The gate reads the repos once to build the system graph, then overlays each pull request on it."
          right={<Badge tone="brand">{sum.touched} parts of the system touched</Badge>}
        />
        <div className="grid grid-cols-4 gap-3 p-4">
          <KpiTile label="Repos changed" value={sum.reposChanged} caption={`${sum.reposAffected} more affected downstream`} />
          <KpiTile label="Teams involved" value={sum.teams} caption="Code owners of everything touched" />
          <KpiTile label="Parts new or changed" value={sum.added + sum.modified} caption={`${sum.added} new, ${sum.modified} changed`} />
          <KpiTile label="Shared contracts changed" value={sum.contracts} caption="invoice.status_changed" />
        </div>
      </Card>

      <div ref={mapArea} className={cn(isFs ? 'flex h-full flex-col gap-2 overflow-y-auto bg-white p-4' : 'space-y-2')}>
        {step === null && (pick || focused) && mode === 'after' && (
          <Banner
            action={
              <button onClick={clearSpotlight} className="flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
                <X className="size-3.5" /> Show everything
              </button>
            }
          >
            {pick ? `Showing: ${pick.title}` : `Showing intent ${focused!.id}: ${focused!.title}`}
          </Banner>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m)
              if (m === 'before') setStep(null)
            }}
            options={[
              { value: 'before', label: 'Before this PR' },
              { value: 'after', label: 'With this PR' },
            ]}
          />
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              Changes only
              <Switch checked={changesOnly && mode === 'after'} onChange={(v) => mode === 'after' && setChangesOnly(v)} />
            </label>
            <Button size="lg" onClick={toggleFs}>
              {isFs ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              {isFs ? 'Exit fullscreen' : 'Fullscreen'}
            </Button>
          </div>
        </div>
        {mode === 'after' && <ReviewStepper step={step} onStep={goStep} />}
        <div className={cn(isFs && 'min-h-0 flex-1')}>
        <SystemCanvas
          tour="system-canvas"
          height={isFs ? '100%' : 640}
          nodes={graph.nodes}
          edges={graph.edges}
          fitKey={`${mode}|${spotKey}`}
          fitNodeIds={spotlight?.nodes}
          showChanges={mode === 'after'}
          onSelect={setSelected}
          onSelectEdge={setSelectedEdge}
          railWidth={step !== null && mode === 'after' ? 340 : 270}
          rail={
            mode !== 'after' ? undefined : step !== null ? (
              step >= total ? (
                <SummaryRail
                  {...walkSummary(s)}
                  onReview={() => openIntent(walkSummary(s).open[0] ?? 'I1')}
                  onRestart={() => goStep(0)}
                />
              ) : (
                <StepRail
                  index={step}
                  detail={stepDetail(s, step)}
                  onOpenNode={setSelected}
                  onOpenEdge={setSelectedEdge}
                  onOpenIntent={openIntent}
                />
              )
            ) : (
              <ChangeRail groups={groups} activeKey={pick ? `${pick.kind}:${pick.id}` : null} onPick={pickRow} />
            )
          }
        />
        </div>
        <p className="text-[12px] text-muted-foreground">
          Hover an arrow to see what it sends and returns. Click anything for details. Orange tags are intents that still need a
          reviewer. Drag to pan and scroll to zoom.
        </p>

        {/* Inside the fullscreen element so the detail sheets stay visible in fullscreen. */}
        <NodeDetail
          info={info}
          prNumber={pr.number}
          onClose={() => setSelected(null)}
          onOpenEdge={(id) => {
            setSelected(null)
            setSelectedEdge(id)
          }}
        />
        <EdgeDetail info={edgeInfo} prNumber={pr.number} onClose={() => setSelectedEdge(null)} />
      </div>

      {changes.length > 0 && (
        <Card className="fade-in overflow-hidden border-violet-500/30">
          <CardHeader title="The map changed after agent commits" sub="Each fix is re-read and drawn on the map, so the picture stays true." border />
          <ul className="divide-y">
            {changes.map((c) => (
              <li key={c.intent} className="flex items-start gap-3 px-4 py-2.5 text-[13px]">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-700">
                  <GitCommitHorizontal className="size-3.5" />
                </span>
                <div>
                  <div>
                    <b className="font-semibold">{c.intent}</b> {c.title}{' '}
                    <span className="font-mono text-[11.5px] text-brand">{c.sha}</span>
                  </div>
                  <div className="text-[12.5px] text-muted-foreground">{c.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

/* ---------- Auto-passed PRs ---------- */

function SilentMap({ pr }: { pr: PrInfo }) {
  const s = useDemo()
  const g = silentGraph[pr.number]
  const graph = useMemo(
    () => buildGraph({ mode: 'baseline', demo: s, highlightRepo: g?.repo ?? null }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.merged, s.reviews, g?.repo],
  )
  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="flex gap-3 px-4 py-4">
          <IconTile icon={ShieldCheck} tone="success" />
          <div>
            <div className="text-[14px] font-semibold">
              {pr.tier === 'medium' ? 'Contained to one repo' : 'No change to the system graph'}
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              {g ? `${g.headline}. ${g.detail}` : 'No nodes, edges or contracts change.'}
            </p>
          </div>
        </div>
      </Card>
      <SystemCanvas
        nodes={graph.nodes}
        edges={graph.edges}
        fitKey={`silent-${pr.number}`}
        showChanges={false}
        height={460}
      />
      <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <Network className="size-3.5" />
        {g ? `The outlined repo is where this pull request sits.` : 'The baseline system graph is shown.'}{' '}
        {pr.tier === 'medium' ? 'No other repo is affected.' : 'Nothing is added, changed or affected.'}
      </p>
    </div>
  )
}

export function SystemTab({ pr }: { pr: PrInfo }) {
  return pr.number !== 431 ? <SilentMap pr={pr} /> : <SystemMap pr={pr} />
}
