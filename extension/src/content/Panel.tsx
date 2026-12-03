import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { GitBranch, Hammer, KeyRound, Loader2, Network, ShieldCheck } from 'lucide-react'
import { scopeLabel, type PageContext } from '../lib/pageContext'
import { send, type PullProgress, type PullResult, type Resolved } from '../lib/messages'
import { Badge, Banner, Button, Card, CardHeader, IconTile } from '../../../src/components/ui'
import type { PanelTab } from './mount'

type Load =
  | { s: 'loading' }
  | { s: 'error'; message: string; code?: 'NO_PAT' | 'AUTH' | 'OTHER' }
  | { s: 'ready'; info: Resolved }

type Pull = { s: 'idle' } | { s: 'pulling'; done: number; total: number } | { s: 'done'; r: PullResult } | { s: 'error'; message: string }

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</span>
      <span className="truncate font-mono text-[12.5px]">{children}</span>
    </div>
  )
}

function ContextCard({ ctx, load, pull }: { ctx: PageContext; load: Load; pull: Pull }) {
  const info = load.s === 'ready' ? load.info : null
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Harness Code context"
        sub="Read from this page, then resolved with your token."
        right={
          pull.s === 'pulling' ? (
            <Badge tone="brand">
              <Loader2 className="size-3 animate-spin" />
              Pulling {pull.done} of {pull.total} files
            </Badge>
          ) : pull.s === 'done' ? (
            <Badge tone="success">
              {pull.r.cached ? 'Repo up to date' : 'Repo pulled'}: {pull.r.downloaded} of {pull.r.fileCount} files
              {pull.r.skipped > 0 ? `, ${pull.r.skipped} skipped` : ''}
            </Badge>
          ) : pull.s === 'error' ? (
            <Badge tone="warning">Pull failed</Badge>
          ) : null
        }
      />
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 md:grid-cols-4">
        <Row label="Account">{ctx.accountId}</Row>
        <Row label="Org">{ctx.orgId ?? '-'}</Row>
        <Row label="Project">{ctx.projectId ?? '-'}</Row>
        <Row label="Repository">{scopeLabel(ctx)}</Row>
        <Row label="Branch">
          {info ? (
            <span className="inline-flex items-center gap-1">
              <GitBranch className="size-3" />
              {info.branch}
            </span>
          ) : (
            (ctx.branchFromUrl ?? '...')
          )}
        </Row>
        <Row label="Commit">{info?.sha ? info.sha.slice(0, 8) : '...'}</Row>
        <Row label="Files">{info ? info.fileCount : '...'}</Row>
        <Row label={ctx.kind === 'pr' ? 'Pull request' : 'Default branch'}>
          {ctx.kind === 'pr' ? `#${ctx.prNumber}${info?.targetBranch ? ` into ${info.targetBranch}` : ''}` : (info?.defaultBranch ?? '...')}
        </Row>
      </div>
      {pull.s === 'error' && <div className="border-t px-4 py-2.5 text-[12.5px] text-warning">{pull.message}</div>}
      {pull.s === 'done' && pull.r.note && (
        <div className="border-t px-4 py-2.5 text-[12px] text-muted-foreground">
          Downloaded file by file because the archive download failed: {pull.r.note}
        </div>
      )}
    </Card>
  )
}

function BuildGraph({ ctx, branch }: { ctx: PageContext; branch: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function build() {
    setState('busy')
    // Placeholder for now: the real builder will replace these logs.
    console.log('hello world')
    const res = await send({ type: 'BUILD_SYSTEM_GRAPH', ctx, branch })
    if (res.ok) setState('sent')
    else {
      setError(res.error)
      setState('error')
    }
  }

  return (
    <Banner
      tone="warning"
      action={
        <Button variant="primary" onClick={build} disabled={state === 'busy'}>
          <Hammer className="size-3.5" />
          Build system graph
        </Button>
      }
    >
      <div>
        No <code className="font-mono">.system-graph</code> folder on <code className="font-mono">{branch}</code>.
      </div>
      <div className="text-[12.5px] font-normal text-muted-foreground">
        {state === 'sent'
          ? 'Build requested. For now this only prints "hello world" to the console.'
          : state === 'error'
            ? error
            : 'Build it once and every pull request is drawn on top of it.'}
      </div>
    </Banner>
  )
}

function NoToken({ code, message }: { code?: string; message: string }) {
  return (
    <Banner tone={code === 'NO_PAT' ? 'info' : 'danger'}>
      <div className="flex items-start gap-2">
        <KeyRound className="mt-0.5 size-4 shrink-0" />
        <div>
          {code === 'NO_PAT' ? 'Add a personal access token to continue.' : message}
          <div className="text-[12.5px] font-normal text-muted-foreground">
            Click the Intent Review icon in the Chrome toolbar, paste a Harness token and press Save. Then reopen this tab.
          </div>
        </div>
      </div>
    </Banner>
  )
}

/** Only real data is shown. Until a system graph exists for the branch, each tab says so instead of drawing anything. */
function TabBody({ tab, info }: { tab: PanelTab; info: Resolved }) {
  let title: string
  let text: string
  if (tab === 'system') {
    if (!info.hasSystemGraph) {
      title = 'No system graph for this branch'
      text = `There is no .system-graph folder on ${info.branch}, so there is nothing to draw. Use "Build system graph" above to create it.`
    } else {
      title = 'System graph found'
      text = `${info.systemGraphFiles} file${info.systemGraphFiles === 1 ? '' : 's'} in .system-graph on ${info.branch}. Drawing the graph from these files is not built yet.`
    }
  } else {
    title = 'No intents for this change'
    text = info.hasSystemGraph
      ? 'Intent review needs analysis results for this pull request, and none are available yet.'
      : 'Intent review needs a system graph for this branch. Build one first, then intents can be derived for this pull request.'
  }
  return (
    <Card className="overflow-hidden">
      <div className="flex gap-3 px-4 py-4">
        <IconTile icon={tab === 'system' ? Network : ShieldCheck} tone="sky" />
        <div>
          <div className="text-[14px] font-semibold">{title}</div>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{text}</p>
        </div>
      </div>
    </Card>
  )
}

export function Panel({ ctx, initialTab }: { ctx: PageContext; initialTab: PanelTab }) {
  const [load, setLoad] = useState<Load>({ s: 'loading' })
  const [pull, setPull] = useState<Pull>({ s: 'idle' })

  const run = useCallback(async () => {
    setLoad({ s: 'loading' })
    setPull({ s: 'idle' })
    const res = await send<Resolved>({ type: 'RESOLVE_CONTEXT', ctx })
    if (!res.ok) {
      setLoad({ s: 'error', message: res.error, code: res.code })
      return
    }
    setLoad({ s: 'ready', info: res.data })
    setPull({ s: 'pulling', done: 0, total: res.data.fileCount })
    const pulled = await send<PullResult>({ type: 'PULL_REPO', ctx, branch: res.data.branch })
    setPull(pulled.ok ? { s: 'done', r: pulled.data } : { s: 'error', message: pulled.error })
  }, [ctx])

  useEffect(() => {
    void run()
  }, [run])

  useEffect(() => {
    const onMsg = (m: PullProgress) => {
      if (m?.type === 'PULL_PROGRESS') setPull((p) => (p.s === 'pulling' ? { s: 'pulling', done: m.done, total: m.total } : p))
    }
    chrome.runtime.onMessage.addListener(onMsg)
    return () => chrome.runtime.onMessage.removeListener(onMsg)
  }, [])

  return (
    <div className="space-y-4 p-4">
      <ContextCard ctx={ctx} load={load} pull={pull} />

      {load.s === 'loading' && (
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Reading the repository from Harness...
        </div>
      )}
      {load.s === 'error' && <NoToken code={load.code} message={load.message} />}
      {load.s === 'ready' && !load.info.hasSystemGraph && <BuildGraph ctx={ctx} branch={load.info.branch} />}

      {load.s === 'ready' && <TabBody tab={initialTab} info={load.info} />}
    </div>
  )
}
