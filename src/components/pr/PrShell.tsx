import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BookMarked,
  Compass,
  GitBranch,
  GitCommitHorizontal,
  GitPullRequest,
  Network,
  Presentation,
  Settings,
  Tag,
  FileCode2,
  Lock,
} from 'lucide-react'
import { useDemo } from '../../store/demoStore'
import { useUi } from '../../store/uiStore'
import { ORG } from '../../data/org'
import { PR_NUMBERS, getPr } from '../../lib/pulls'
import { Logo, cn } from '../ui'
import { TourOverlay } from '../tour/TourOverlay'

function UserArea() {
  const reset = useDemo((s) => s.reset)
  const nav = useNavigate()
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => {
          useUi.getState().stop()
          reset()
          nav('/pulls')
        }}
        title="Prototype with sample data: clear all demo progress"
        className="text-[12px] text-muted-foreground hover:text-foreground hover:underline"
      >
        Reset demo
      </button>
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand">
        AP
      </span>
    </div>
  )
}

function DemoButton() {
  const active = useUi((s) => s.tourActive)
  const start = useUi((s) => s.start)
  const stop = useUi((s) => s.stop)
  return (
    <button
      onClick={() => (active ? stop() : start())}
      className="flex h-[26px] items-center gap-1.5 rounded-md border border-brand/40 bg-brand-soft px-2.5 text-[12px] font-medium text-brand hover:bg-brand/10"
    >
      <Compass className="size-3.5" />
      {active ? 'Exit demo' : 'Start demo'}
    </button>
  )
}

const inert = [
  { label: 'Files', icon: FileCode2 },
  { label: 'Commits', icon: GitCommitHorizontal },
  { label: 'Branches', icon: GitBranch },
  { label: 'Tags', icon: Tag },
  { label: 'Settings', icon: Settings },
]

export function PrShell() {
  const s = useDemo()
  const nonce = useUi((u) => u.nonce)
  const openCount = PR_NUMBERS.filter((n) => getPr(s, n)?.state !== 'merged').length
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b bg-white px-5">
        <div className="flex items-center gap-3">
          <Link to="/pulls" className="flex items-center gap-2">
            <Logo size={24} />
            <span className="text-[14px] font-semibold tracking-tight">Harness</span>
          </Link>
          <span className="h-4 w-px bg-border" />
          <span className="text-[13px] text-muted-foreground">Code Repository</span>
          <span className="text-[13px] text-muted-foreground">/</span>
          <span className="text-[13px] text-muted-foreground">{ORG}</span>
          <span className="text-[13px] text-muted-foreground">/</span>
          <span className="text-[13px] text-muted-foreground">Payments</span>
          <span className="text-[13px] text-muted-foreground">/</span>
          <span className="text-[13px] font-medium">payments-service</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/deck"
            className="flex h-[26px] items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Presentation className="size-3.5" />
            Presentation
          </Link>
          <DemoButton />
          <UserArea />
        </div>
      </header>

      <div className="border-b bg-sidebar">
        <div className="mx-auto max-w-[1180px] px-6 pt-4">
          <div className="flex items-center gap-2">
            <BookMarked className="size-[18px] text-muted-foreground" />
            <h1 className="text-[18px] font-semibold tracking-tight">payments-service</h1>
            <span className="inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] text-muted-foreground">
              <Lock className="size-3" /> Private
            </span>
          </div>
          <nav className="mt-3 flex gap-1">
            {inert.slice(0, 2).map((t) => (
              <span
                key={t.label}
                title="Not part of this prototype"
                className="flex cursor-default items-center gap-1.5 border-b-2 border-transparent px-3 pb-2 text-[13.5px] text-muted-foreground/70"
              >
                <t.icon className="size-3.5" />
                {t.label}
              </span>
            ))}
            <NavLink
              to="/pulls"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-1.5 border-b-2 px-3 pb-2 text-[13.5px]',
                  isActive ? 'border-brand font-medium text-foreground' : 'border-transparent text-muted-foreground',
                )
              }
            >
              <GitPullRequest className="size-3.5" />
              Pull Requests
              <span className="rounded-full bg-muted px-1.5 text-[11px] leading-[18px]">{openCount}</span>
            </NavLink>
            <NavLink
              to="/system"
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-1.5 border-b-2 px-3 pb-2 text-[13.5px]',
                  isActive ? 'border-brand font-medium text-foreground' : 'border-transparent text-muted-foreground',
                )
              }
            >
              <Network className="size-3.5" />
              System graph
            </NavLink>
            {inert.slice(2).map((t) => (
              <span
                key={t.label}
                title="Not part of this prototype"
                className="flex cursor-default items-center gap-1.5 border-b-2 border-transparent px-3 pb-2 text-[13.5px] text-muted-foreground/70"
              >
                <t.icon className="size-3.5" />
                {t.label}
              </span>
            ))}
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-[1180px] px-6 pt-5 pb-16">
        <div key={nonce}>
          <Outlet />
        </div>
      </main>

      <TourOverlay />
    </div>
  )
}
