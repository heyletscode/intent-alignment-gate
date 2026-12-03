import { MarkerType, type Edge, type Node } from '@xyflow/react'
import type { DemoData } from '../store/demoStore'
import { intentById } from '../data/intents'
import {
  NODE_H,
  NODE_W,
  blastRadius,
  edges as baseEdges,
  fixPatches,
  intentNodes,
  nodes as baseNodes,
  productChanges,
  repos,
  reviewPath,
  type EdgeFlow,
  type EdgeStatus,
  type ReviewStep,
  type ImpactStatus,
  type NodeKind,
  type SysEdge,
  type SysNode,
} from '../data/system'

export type GraphMode = 'before' | 'after' | 'baseline'
export type NodeStatus = ImpactStatus | 'unchanged'

export interface IntentChip {
  id: string
  state: 'open' | 'done'
}

export interface SysNodeData extends Record<string, unknown> {
  label: string
  sub?: string
  kind: NodeKind
  status: NodeStatus
  chips: IntentChip[]
  dim: boolean
  /** Part of a step already walked through: dimmed less than the rest. */
  trail: boolean
  highlight: boolean
  addedBy?: string
}

export interface RepoNodeData extends Record<string, unknown> {
  name: string
  team: string
  role: string
  highlight: boolean
  dim: boolean
}

export type SysFlowNode = Node<SysNodeData, 'sys'>
export type RepoFlowNode = Node<RepoNodeData, 'repo'>

export interface EdgeEnd {
  id: string
  label: string
  repo: string | null
  team: string | null
}

/** Everything the UI needs to explain one arrow. */
export interface EdgeInfo {
  id: string
  from: EdgeEnd
  to: EdgeEnd
  status: EdgeStatus
  via: string
  label?: string
  sends: string
  returns?: string
  expected?: string
  /** What the arrow carried before, when this PR or an agent fix changed it. */
  prev?: { label?: string; sends: string; returns?: string; reason: 'pr' | 'fix' }
  files: string[]
  intents: { id: string; title: string; state: IntentChip['state'] }[]
  /** Agent commits that changed this arrow. */
  fixes: { intent: string; sha: string }[]
}

export interface FlowEdgeData extends Record<string, unknown> {
  info: EdgeInfo
  color: string
}

export type SysFlowEdge = Edge<FlowEdgeData, 'flow'>

/** A set of nodes and edges to spotlight, dimming everything else. */
export interface Spotlight {
  nodes: string[]
  edges: string[]
}

export const STATUS_COLOR: Record<EdgeStatus, string> = {
  added: '#1b841c',
  modified: '#d97706',
  affected: '#7c3aed',
  risk: '#cf2218',
  unchanged: '#9a9bb0',
}

/* ---------- Intent state ---------- */

const intentState = (demo: DemoData, id: string): IntentChip['state'] =>
  demo.reviews[id]?.status === 'accepted' ? 'done' : 'open'

const fixed = (demo: DemoData, id: string) => !!demo.reviews[id]?.commit

/** Intents an agent commit has already fixed, in intent order. */
export const fixedIntents = (demo: DemoData) => Object.keys(fixPatches).filter((id) => fixed(demo, id))

/* ---------- Model ---------- */

type EdgeModel = SysEdge & { prev?: EdgeInfo['prev']; fixes: string[] }

interface Model {
  nodes: (SysNode & { sub?: string; note?: string })[]
  edges: EdgeModel[]
  withPr: boolean
}

const flowOf = (e: SysEdge): EdgeFlow => ({ ...e.flow })

/** The nodes and edges for a view, with agent fixes applied. */
function resolve(demo: DemoData, mode: GraphMode): Model {
  const withPr = mode === 'after' || (mode === 'baseline' && demo.merged)

  let nodes: Model['nodes'] = baseNodes.map((n) => ({ ...n }))
  let edges: EdgeModel[] = baseEdges.map((e) => ({
    ...e,
    flow: flowOf(e),
    fixes: [],
    prev: e.before
      ? {
          label: e.before.label ?? e.label,
          sends: e.before.sends ?? e.flow.sends,
          returns: e.before.returns ?? e.flow.returns,
          reason: 'pr' as const,
        }
      : undefined,
  }))

  if (!withPr) {
    const gone = new Set(baseNodes.filter((n) => n.impact?.status === 'added').map((n) => n.id))
    nodes = nodes.filter((n) => !gone.has(n.id))
    edges = edges
      .filter((e) => e.status !== 'added' && e.status !== 'risk' && !gone.has(e.source) && !gone.has(e.target))
      .map((e) => ({
        ...e,
        label: e.prev?.label ?? e.label,
        flow: { ...e.flow, sends: e.prev?.sends ?? e.flow.sends, returns: e.prev?.returns ?? e.flow.returns },
        prev: undefined,
        status: 'unchanged' as const,
      }))
    return { nodes, edges, withPr }
  }

  for (const id of fixedIntents(demo)) {
    const p = fixPatches[id]
    nodes = nodes.map((n) => ({
      ...n,
      sub: p.nodeSub?.[n.id] ?? n.sub,
      note: p.nodeNote?.[n.id] ? [n.note, p.nodeNote[n.id]].filter(Boolean).join(' ') : n.note,
    }))
    edges = edges.filter((e) => !p.removeEdges?.includes(e.id))
    edges = edges.map((e) => {
      const label = p.edgeLabel?.[e.id]
      const flow = p.edgeFlow?.[e.id]
      if (!label && !flow) return e
      return {
        ...e,
        // Keep the earliest "before" so the diff always reads from the original.
        prev: e.prev ?? { label: e.label, sends: e.flow.sends, returns: e.flow.returns, reason: 'fix' as const },
        label: label ?? e.label,
        flow: { ...e.flow, ...flow },
        fixes: [...e.fixes, id],
      }
    })
    if (p.addEdges) edges = [...edges, ...p.addEdges.map((e) => ({ ...e, flow: flowOf(e), fixes: [id] }))]
  }
  return { nodes, edges, withPr }
}

const nodeEnd = (nodes: Model['nodes'], id: string): EdgeEnd => {
  const n = nodes.find((x) => x.id === id)
  return { id, label: n?.label ?? id, repo: n?.repo ?? null, team: n?.repo ? (repoTeam.get(n.repo) ?? null) : null }
}

function edgeInfoOf(demo: DemoData, e: EdgeModel, nodes: Model['nodes'], showPr: boolean): EdgeInfo {
  return {
    id: e.id,
    from: nodeEnd(nodes, e.source),
    to: nodeEnd(nodes, e.target),
    status: showPr ? e.status : 'unchanged',
    via: e.flow.via,
    label: e.label,
    sends: e.flow.sends,
    returns: e.flow.returns,
    expected: showPr ? e.expected : undefined,
    prev: showPr ? e.prev : undefined,
    files: showPr ? (e.files ?? []) : [],
    intents: showPr
      ? (e.intents ?? []).map((iid) => ({ id: iid, title: intentById(iid)?.title ?? iid, state: intentState(demo, iid) }))
      : [],
    fixes: showPr ? e.fixes.map((iid) => ({ intent: iid, sha: intentById(iid)?.after.commit.sha ?? '' })) : [],
  }
}

/** Spotlight for one intent: its nodes and the arrows that are evidence for it. */
export function intentSpotlight(demo: DemoData, intent: string): Spotlight {
  const nodes = intentNodes[intent] ?? []
  const set = new Set(nodes)
  const edges = resolve(demo, 'after')
    .edges.filter((e) => e.intents?.includes(intent) || (set.has(e.source) && set.has(e.target)))
    .map((e) => e.id)
  return { nodes, edges }
}

export const stepSpotlight = (step: ReviewStep): Spotlight => ({ nodes: step.nodes, edges: step.edges })

/** Steps `from` up to (not including) `to`, combined. Used for the trail and the summary. */
export function stepsSpotlight(from: number, to: number): Spotlight {
  const nodes = new Set<string>()
  const edges = new Set<string>()
  for (const st of reviewPath.slice(from, to)) {
    st.nodes.forEach((n) => nodes.add(n))
    st.edges.forEach((e) => edges.add(e))
  }
  return { nodes: [...nodes], edges: [...edges] }
}
export { reviewPath }

export interface GraphOptions {
  mode: GraphMode
  demo: DemoData
  /** Nodes and arrows to spotlight. Everything else is dimmed. */
  spotlight?: Spotlight | null
  /** Parts already walked through. Shown fainter than the spotlight, but not fully dimmed. */
  trail?: Spotlight | null
  /** Dim everything the PR does not touch. */
  changesOnly?: boolean
  /** Repo to outline, used for PRs that do not change the graph. */
  highlightRepo?: string | null
}

export function buildGraph({ mode, demo, spotlight, trail, changesOnly, highlightRepo }: GraphOptions) {
  const { nodes, edges, withPr } = resolve(demo, mode)
  const spotNodes = new Set(spotlight?.nodes ?? [])
  const spotEdges = new Set(spotlight?.edges ?? [])
  const trailNodes = new Set(trail?.nodes ?? [])
  const trailEdges = new Set(trail?.edges ?? [])

  const chipsFor = (id: string): IntentChip[] =>
    withPr && mode === 'after'
      ? Object.entries(intentNodes)
          .filter(([, ns]) => ns.includes(id))
          .map(([iid]) => ({ id: iid, state: intentState(demo, iid) }))
      : []

  const repoNodes: RepoFlowNode[] = repos.map((r) => ({
    id: `repo:${r.id}`,
    type: 'repo',
    position: { x: r.x, y: r.y },
    style: { width: r.w, height: r.h },
    draggable: false,
    selectable: false,
    zIndex: 0,
    data: {
      name: r.id,
      team: r.team,
      role: r.role,
      highlight: highlightRepo === r.id,
      dim: !!highlightRepo && highlightRepo !== r.id,
    },
  }))

  const sysNodes: SysFlowNode[] = nodes.map((n) => {
    const status: NodeStatus = mode === 'after' && n.impact ? n.impact.status : 'unchanged'
    const touched = status !== 'unchanged'
    const onTrail = !!spotlight && !spotNodes.has(n.id) && trailNodes.has(n.id)
    const dim = spotlight ? !spotNodes.has(n.id) && !onTrail : changesOnly ? !touched : false
    return {
      id: n.id,
      type: 'sys',
      position: { x: n.x, y: n.y },
      parentId: n.repo ? `repo:${n.repo}` : undefined,
      draggable: false,
      width: NODE_W,
      height: NODE_H,
      zIndex: 2,
      data: {
        label: n.label,
        sub: n.sub,
        kind: n.kind,
        status,
        chips: chipsFor(n.id),
        dim,
        trail: onTrail,
        highlight: spotNodes.has(n.id),
        addedBy: mode === 'baseline' && demo.merged && n.impact?.status === 'added' ? '#431' : undefined,
      },
    }
  })

  const flowEdges: SysFlowEdge[] = edges.map((e) => {
    const status: EdgeStatus = mode === 'after' ? e.status : 'unchanged'
    const onTrail = !!spotlight && !spotEdges.has(e.id) && trailEdges.has(e.id)
    const dim = spotlight ? !spotEdges.has(e.id) && !onTrail : changesOnly ? status === 'unchanged' : false
    const color = STATUS_COLOR[status]
    return {
      id: e.id,
      type: 'flow',
      source: e.source,
      target: e.target,
      sourceHandle: e.sh,
      targetHandle: e.th,
      animated: !dim && !onTrail && (status === 'added' || status === 'modified' || status === 'risk'),
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
      zIndex: 1,
      data: { info: edgeInfoOf(demo, e, nodes, mode === 'after'), color },
      style: {
        stroke: color,
        strokeWidth: status === 'unchanged' ? 1.5 : 2.2,
        strokeDasharray: status === 'risk' ? '6 4' : undefined,
        opacity: dim ? 0.18 : onTrail ? 0.5 : 1,
      },
    }
  })

  return { nodes: [...repoNodes, ...sysNodes] as Node[], edges: flowEdges as Edge[] }
}

/* ---------- Summaries ---------- */

export interface ImpactSummary {
  reposChanged: number
  reposAffected: number
  teams: number
  added: number
  modified: number
  affected: number
  contracts: number
  touched: number
}

const repoTeam = new Map(repos.map((r) => [r.id, r.team]))

export function impactSummary(): ImpactSummary {
  const hit = baseNodes.filter((n) => n.impact)
  const count = (s: ImpactStatus) => hit.filter((n) => n.impact!.status === s).length
  const changedRepos = new Set(hit.filter((n) => n.impact!.status !== 'affected').map((n) => n.repo))
  const allRepos = new Set(hit.map((n) => n.repo))
  const teams = new Set([...allRepos].map((r) => (r ? repoTeam.get(r) : undefined)).filter(Boolean))
  return {
    reposChanged: changedRepos.size,
    reposAffected: [...allRepos].filter((r) => !changedRepos.has(r)).length,
    teams: teams.size,
    added: count('added'),
    modified: count('modified'),
    affected: count('affected'),
    contracts: hit.filter((n) => n.kind === 'event').length,
    touched: hit.length,
  }
}

/** Number of nodes PR #431 touches. */
export const touchedCount = () => impactSummary().touched

export interface NodeDetailInfo {
  id: string
  label: string
  kind: NodeKind
  repo: string | null
  team: string | null
  status: NodeStatus
  what?: string
  files: string[]
  note?: string
  intents: { id: string; title: string; state: IntentChip['state'] }[]
  connections: { edgeId: string; dir: 'in' | 'out'; other: string; status: EdgeStatus; sends: string }[]
}

export function nodeDetail(demo: DemoData, id: string, mode: GraphMode): NodeDetailInfo | null {
  const { nodes, edges } = resolve(demo, mode)
  const n = nodes.find((x) => x.id === id)
  if (!n) return null
  const showPr = mode === 'after'
  return {
    id: n.id,
    label: n.label,
    kind: n.kind,
    repo: n.repo,
    team: n.repo ? (repoTeam.get(n.repo) ?? null) : null,
    status: showPr && n.impact ? n.impact.status : 'unchanged',
    what: showPr ? n.impact?.what : undefined,
    files: showPr ? (n.impact?.files ?? []) : [],
    note: showPr ? n.note : undefined,
    intents: showPr
      ? Object.entries(intentNodes)
          .filter(([, ns]) => ns.includes(id))
          .map(([iid]) => ({ id: iid, title: intentById(iid)?.title ?? iid, state: intentState(demo, iid) }))
      : [],
    connections: edges
      .filter((e) => e.source === id || e.target === id)
      .map((e) => {
        const out = e.source === id
        return {
          edgeId: e.id,
          dir: out ? ('out' as const) : ('in' as const),
          other: nodeEnd(nodes, out ? e.target : e.source).label,
          status: showPr ? e.status : ('unchanged' as const),
          sends: e.flow.sends,
        }
      }),
  }
}

export function edgeDetail(demo: DemoData, id: string, mode: GraphMode): EdgeInfo | null {
  const { nodes, edges } = resolve(demo, mode)
  const e = edges.find((x) => x.id === id)
  return e ? edgeInfoOf(demo, e, nodes, mode === 'after') : null
}

/* ---------- Walkthrough step ---------- */

export interface StepDetail {
  step: ReviewStep
  /** Nodes of the step that the PR touches. */
  nodes: { id: string; label: string; status: NodeStatus; what: string; note?: string }[]
  edges: EdgeInfo[]
  product: { id: string; title: string; text: string; changed: boolean }[]
  intents: { id: string; title: string; state: IntentChip['state'] }[]
  /** Map changes from agent fixes to this step's intents. */
  fixes: { intent: string; text: string }[]
}

/** Everything the side column needs for one walkthrough step. */
export function stepDetail(demo: DemoData, index: number): StepDetail {
  const step = reviewPath[index]
  const { nodes, edges } = resolve(demo, 'after')
  const product = productSummary(demo).filter((p) => step.product.includes(p.id))
  return {
    step,
    nodes: nodes
      .filter((n) => step.nodes.includes(n.id) && n.impact)
      .map((n) => ({ id: n.id, label: n.label, status: n.impact!.status, what: n.impact!.what, note: n.note })),
    edges: edges.filter((e) => step.edges.includes(e.id)).map((e) => edgeInfoOf(demo, e, nodes, true)),
    product,
    intents: step.intents.map((id) => ({ id, title: intentById(id)?.title ?? id, state: intentState(demo, id) })),
    fixes: step.intents.filter((id) => fixed(demo, id)).map((id) => ({ intent: id, text: fixPatches[id].mapChange })),
  }
}

/** Counts for the summary at the end of the walkthrough. */
export const walkSummary = (demo: DemoData) => ({
  touched: impactSummary().touched,
  open: Object.keys(intentNodes).filter((id) => intentState(demo, id) === 'open'),
})

/* ---------- What changed ---------- */

export interface ChangeRow {
  kind: 'node' | 'edge'
  id: string
  title: string
  summary: string
  chips: IntentChip[]
  spotlight: Spotlight
}

export interface ChangeGroup {
  key: 'risk' | 'added' | 'modified' | 'affected' | 'agent'
  title: string
  color: string
  rows: ChangeRow[]
}

/** Everything the PR changes, grouped for review. */
export function changeGroups(demo: DemoData): ChangeGroup[] {
  const { nodes, edges } = resolve(demo, 'after')
  const chipsOf = (ids: string[] | undefined): IntentChip[] => (ids ?? []).map((id) => ({ id, state: intentState(demo, id) }))
  const nodeRow = (n: Model['nodes'][number]): ChangeRow => ({
    kind: 'node',
    id: n.id,
    title: n.label,
    summary: n.impact?.what ?? '',
    chips: chipsOf(Object.entries(intentNodes).filter(([, ns]) => ns.includes(n.id)).map(([iid]) => iid)),
    spotlight: { nodes: [n.id], edges: edges.filter((e) => e.source === n.id || e.target === n.id).map((e) => e.id) },
  })
  const edgeRow = (e: EdgeModel): ChangeRow => {
    const info = edgeInfoOf(demo, e, nodes, true)
    return {
      kind: 'edge',
      id: e.id,
      title: `${info.from.label} to ${info.to.label}`,
      summary: e.status === 'risk' ? (e.expected ?? '') : e.label ? `${e.label}. ${e.flow.sends}` : e.flow.sends,
      chips: chipsOf(e.intents),
      spotlight: { nodes: [e.source, e.target], edges: [e.id] },
    }
  }
  const byStatus = (st: ImpactStatus) => nodes.filter((n) => n.impact?.status === st).map(nodeRow)
  const groups: ChangeGroup[] = [
    { key: 'risk', title: 'Missing links', color: STATUS_COLOR.risk, rows: edges.filter((e) => e.status === 'risk').map(edgeRow) },
    { key: 'added', title: 'New', color: STATUS_COLOR.added, rows: byStatus('added') },
    {
      key: 'modified',
      title: 'Changed',
      color: STATUS_COLOR.modified,
      rows: [...byStatus('modified'), ...edges.filter((e) => e.status === 'modified').map(edgeRow)],
    },
    { key: 'affected', title: 'Affected downstream', color: STATUS_COLOR.affected, rows: byStatus('affected') },
    { key: 'agent', title: 'Updated by the agent', color: '#1d6fd0', rows: edges.filter((e) => e.fixes.length > 0).map(edgeRow) },
  ]
  return groups.filter((g) => g.rows.length > 0)
}

/** Product behaviour text, following the agent fixes. */
export const productSummary = (demo: DemoData) =>
  productChanges.map((p) => ({
    id: p.id,
    title: p.title,
    text: p.fixed && fixed(demo, p.fixed.intent) ? p.fixed.text : p.text,
    changed: !!p.fixed && fixed(demo, p.fixed.intent),
  }))

export const blast = (demo: DemoData) =>
  blastRadius.map((b) => ({
    ...b,
    open: b.intents.filter((i) => demo.reviews[i]?.status !== 'accepted'),
  }))

/** Map changes caused by agent commits, for the "updated by the agent" card. */
export const mapChanges = (demo: DemoData) =>
  fixedIntents(demo).map((id) => ({
    intent: id,
    title: intentById(id)?.title ?? id,
    sha: intentById(id)?.after.commit.sha ?? '',
    text: fixPatches[id].mapChange,
  }))
