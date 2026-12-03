import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileDiff, GitBranch, MessageSquare, Network, ShieldCheck, ListChecks } from 'lucide-react'
import { useDemo } from '../store/demoStore'
import { PR_TABS, getChecks, getPr, type PrTab } from '../lib/pulls'
import { touchedCount } from '../lib/system'
import { SystemTab } from '../components/pr/tabs/SystemTab'
import { IntentChip, PrTabsNav, StatePill, type TabDef } from '../components/pr/parts'
import { PrSidebar } from '../components/pr/PrSidebar'
import { ConversationTab } from '../components/pr/tabs/ConversationTab'
import { IntentTab } from '../components/pr/tabs/IntentTab'
import { ChangesTab } from '../components/pr/tabs/ChangesTab'
import { ChecksTab } from '../components/pr/tabs/ChecksTab'

export function PrPage() {
  const { number, tab } = useParams()
  const nav = useNavigate()
  const s = useDemo()
  const n = Number(number)
  const pr = getPr(s, n)
  const [localMerged, setLocalMerged] = useState<Record<number, boolean>>({})

  if (!pr) return <Navigate to="/pulls" replace />
  const active: PrTab = PR_TABS.includes(tab as PrTab) ? (tab as PrTab) : 'conversation'
  if (tab && !PR_TABS.includes(tab as PrTab)) return <Navigate to={`/pulls/${n}`} replace />

  const checks = getChecks(s, n)
  const goTab = (t: PrTab) => nav(`/pulls/${n}/${t}`)
  const base = `/pulls/${n}`
  const tabs: TabDef[] = [
    { tab: 'conversation', label: 'Conversation', count: pr.comments, icon: <MessageSquare className="size-3.5" />, to: base },
    {
      tab: 'intent',
      label: 'Intent',
      count: pr.number === 431 ? pr.intentOpen : undefined,
      attention: pr.intentOpen > 0,
      icon: <ShieldCheck className="size-3.5 text-brand" />,
      to: `${base}/intent`,
    },
    {
      tab: 'system',
      label: 'System map',
      count: pr.number === 431 ? touchedCount() : undefined,
      icon: <Network className="size-3.5 text-brand" />,
      to: `${base}/system`,
    },
    { tab: 'changes', label: 'Changes', count: pr.files, icon: <FileDiff className="size-3.5" />, to: `${base}/changes` },
    { tab: 'checks', label: 'Checks', count: checks.length, icon: <ListChecks className="size-3.5" />, to: `${base}/checks` },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Link to="/pulls" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3" /> Pull Requests
        </Link>
        <h1 className="text-[22px] leading-[30px] font-semibold tracking-tight">
          {pr.title} <span className="font-normal text-muted-foreground">#{pr.number}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted-foreground">
          <StatePill state={pr.state} />
          <IntentChip tone={pr.intent.tone}>{pr.intent.text}</IntentChip>
          <span>
            <b className="font-medium text-foreground">{pr.authorName}</b> wants to merge {pr.files} files into{' '}
            <code className="rounded bg-muted px-1 font-mono text-[11.5px] text-foreground">main</code> from
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11.5px] text-foreground">
            <GitBranch className="size-3" />
            {pr.branch}
          </span>
        </div>
      </div>

      <PrTabsNav tabs={tabs} active={active} />

      <div className="pt-1">
        {active === 'conversation' && (
          <div className="flex items-start gap-6">
            <div className="min-w-0 flex-1">
              <ConversationTab
                pr={pr}
                onTab={goTab}
                localMerged={!!localMerged[n]}
                onLocalMerge={() => setLocalMerged((m) => ({ ...m, [n]: true }))}
              />
            </div>
            <PrSidebar pr={pr} />
          </div>
        )}
        {active === 'intent' && <IntentTab pr={pr} />}
        {active === 'system' && <SystemTab pr={pr} />}
        {active === 'changes' && <ChangesTab pr={pr} onTab={goTab} />}
        {active === 'checks' && <ChecksTab pr={pr} />}
      </div>
    </div>
  )
}
