import type { ReactNode } from 'react'
import {
  ArrowRight,
  Bot,
  Brain,
  CircleCheck,
  GitPullRequest,
  GraduationCap,
  Layers,
  Network,
  ShieldCheck,
  Users,
  GitMerge,
  MessagesSquare,
  ScanSearch,
  Ticket,
  TriangleAlert,
  UserCheck,
  X,
  type LucideIcon,
} from 'lucide-react'
import { cn, NewTag } from '../components/ui'
import { intents } from '../data/intents'

/* ---------- Primitives ---------- */

export function SlideFrame({
  children,
  dark,
  className,
}: {
  children: ReactNode
  dark?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative flex h-full w-full flex-col px-[88px] pt-[68px] pb-[64px]',
        dark ? 'bg-[#14141c] text-white' : 'bg-white text-foreground',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Everything below the headline. Centres vertically in the space that is left. */
export function Body({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-1 flex-col justify-center pb-10', className)}>{children}</div>
}

export function Kicker({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'warning' | 'light' }) {
  return (
    <div
      className={cn(
        'mb-4 text-[13px] font-semibold tracking-[0.14em] uppercase',
        tone === 'brand' && 'text-brand',
        tone === 'warning' && 'text-warning',
        tone === 'light' && 'text-sky-300',
      )}
    >
      {children}
    </div>
  )
}

export function Headline({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cn('text-[48px] leading-[1.12] font-semibold tracking-tight', className)}>{children}</h1>
}

export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('mt-4 max-w-[900px] text-[21px] leading-[1.45] text-muted-foreground', className)}>{children}</p>
}

/** Keeps its space in the layout and fades in when `show` turns true. */
export function Reveal({ show, children, className }: { show: boolean; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'transition-all duration-500',
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

/* ---------- Slide 2: the iceberg ---------- */

const underwater: { icon: LucideIcon; title: string; caption: string }[] = [
  { icon: Brain, title: 'A shared mental model', caption: 'The whole team knows how the system behaves.' },
  { icon: Layers, title: 'Architecture guardrails', caption: 'Boundaries and rules stay intact over time.' },
  { icon: Network, title: 'Cross-team awareness', caption: 'Neighbours hear about changes before they feel them.' },
  { icon: GraduationCap, title: 'Learning on the job', caption: 'Newer engineers absorb how seniors think.' },
  { icon: CircleCheck, title: 'A human said yes', caption: 'Someone accountable understood what shipped.' },
]

export function IcebergDiagram({ build }: { build: number }) {
  return (
    <div className="flex flex-col">
      <div className="flex h-[112px] items-end justify-center pb-4">
        <div className="flex items-center gap-4 rounded-2xl border bg-white px-6 py-4 shadow-sm">
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <div className="text-[19px] font-semibold">Catch bugs before they ship</div>
            <div className="text-[13.5px] text-muted-foreground">What we say code review is for</div>
          </div>
        </div>
      </div>
      <div className="relative border-t-2 border-dashed border-brand/40">
        <span className="absolute -top-3 right-0 bg-white pl-3 text-[11.5px] font-medium tracking-wide text-brand uppercase">
          What we notice
        </span>
      </div>
      <div className="rounded-b-2xl bg-brand-soft px-6 pt-6 pb-6">
        <div className="mb-4 text-[13px] font-semibold tracking-[0.12em] text-brand uppercase">What it actually did</div>
        <div className="grid grid-cols-5 gap-3">
          {underwater.map((u, i) => (
            <Reveal key={u.title} show={build >= 1} className="h-full">
              <div
                className="h-full rounded-xl border border-brand/20 bg-white p-4"
                style={{ transitionDelay: `${build >= 1 ? i * 90 : 0}ms` }}
              >
                <u.icon className="mb-3 size-5 text-brand" />
                <div className="text-[15.5px] leading-snug font-semibold">{u.title}</div>
                <div className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{u.caption}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- Slide 3: a PR nobody reads ---------- */

export function MockPrCard() {
  return (
    <div className="w-[470px] overflow-hidden rounded-2xl border bg-white shadow-md">
      <div className="flex items-start gap-3 border-b px-5 py-4">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <GitPullRequest className="size-4" />
        </span>
        <div>
          <div className="text-[16.5px] leading-snug font-semibold">Add provider webhook ingestion and invoice sync</div>
          <div className="mt-0.5 font-mono text-[12px] text-muted-foreground">agent/pay-412-webhook-ingest</div>
        </div>
      </div>
      <div className="flex items-center gap-4 border-b bg-muted/30 px-5 py-3 text-[14px]">
        <span>31 files changed</span>
        <span className="font-mono font-semibold text-success">+1,214</span>
        <span className="font-mono font-semibold text-destructive">-87</span>
        <span className="ml-auto flex gap-0.5">
          {['bg-success', 'bg-success', 'bg-success', 'bg-success', 'bg-destructive'].map((c, i) => (
            <span key={i} className={cn('size-2.5 rounded-[2px]', c)} />
          ))}
        </span>
      </div>
      <div className="space-y-3 px-5 py-4">
        <div className="flex items-center gap-2.5 text-[14px]">
          <span className="flex size-7 items-center justify-center rounded-full bg-amber-500 text-[11px] font-semibold text-white">JT</span>
          <span className="font-medium">approved</span>
          <span className="text-muted-foreground">4 minutes after it was opened</span>
        </div>
        <div className="rounded-lg border bg-muted/30 px-3.5 py-2.5 text-[14.5px]">LGTM</div>
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Bot className="size-4" /> Reviewed by AI: 0 issues. Tests: passing.
        </div>
      </div>
    </div>
  )
}

/* ---------- Slide 4: where intent lives now ---------- */

const stages: { icon: LucideIcon; name: string; verdict: string; tone: 'bad' | 'hot' | 'end' }[] = [
  { icon: Ticket, name: 'Ticket', verdict: 'No. They were never written down.', tone: 'bad' },
  { icon: MessagesSquare, name: 'Prompt', verdict: 'No. They live in a chat window.', tone: 'bad' },
  { icon: Bot, name: 'Agent writes code', verdict: 'Made here, silently.', tone: 'hot' },
  { icon: ScanSearch, name: 'AI code review', verdict: 'Checks the code, not the intent.', tone: 'bad' },
  { icon: UserCheck, name: 'Human approval', verdict: 'Skims 1,000 lines. LGTM.', tone: 'bad' },
  { icon: GitMerge, name: 'Merge', verdict: 'Shipped.', tone: 'end' },
]

export function PipelineStrip({ build }: { build: number }) {
  return (
    <div>
      <div className="grid grid-cols-6 gap-4">
        {stages.map((s, i) => (
          <div
            key={s.name}
            className={cn(
              'relative flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-3.5 shadow-xs',
              s.tone === 'hot' && 'border-warning/50 ring-1 ring-warning/30',
            )}
          >
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-lg',
                s.tone === 'hot' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground',
              )}
            >
              <s.icon className="size-4" />
            </span>
            <span className="text-[14.5px] leading-tight font-semibold">{s.name}</span>
            {i < stages.length - 1 && (
              <ArrowRight className="absolute top-1/2 -right-[17px] size-4 -translate-y-1/2 text-muted-foreground/60" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-6 gap-4">
        <div className="col-span-6 mb-1 text-[12px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Can anyone see the {intents.length} decisions here?
        </div>
        {stages.map((s, i) => {
          const show = i < 3 ? build >= 1 : build >= 2
          return (
            <Reveal key={s.name} show={show}>
              <div
                className={cn(
                  'flex items-start gap-2 text-[14.5px] leading-snug',
                  s.tone === 'end' ? 'font-medium text-foreground' : s.tone === 'hot' ? 'font-medium text-warning' : 'text-muted-foreground',
                )}
              >
                {s.tone === 'bad' && <X className="mt-0.5 size-4 shrink-0 text-destructive" />}
                {s.tone === 'hot' && <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />}
                {s.tone === 'end' && <CircleCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                <span>{s.verdict}</span>
              </div>
            </Reveal>
          )
        })}
      </div>

      {/* The gap: no review of intent anywhere between prompt and approval */}
      <Reveal show={build >= 2}>
        <div className="mt-4 grid grid-cols-6 gap-4">
          <div className="col-span-4 col-start-2 rounded-b-xl border-x-2 border-b-2 border-dashed border-destructive/40 px-4 pt-2 pb-3 text-center text-[15px] font-semibold text-destructive">
            No review of intent happens anywhere in here
          </div>
        </div>
      </Reveal>
    </div>
  )
}

/* ---------- Slide 6: the fix ---------- */

const intentSteps = [
  { n: 1, title: 'Intents extracted', caption: 'From the ticket, the prompt and the diff' },
  { n: 2, title: 'Accept or rewrite', caption: 'Humans confirm what it should do' },
  { n: 3, title: 'Agent fixes the code', caption: 'Then the intent is re-reviewed' },
]

const systemPoints = [
  "See how each PR reshapes the system's design",
  'Repos read once into one system graph',
  'Each PR drawn on it: new, changed, affected',
  'Blast radius shown to the teams downstream',
]

export function TwoLayerFlow({ build }: { build: number }) {
  return (
    <div className="flex items-stretch gap-4">
      <div className="flex-1 space-y-3 rounded-2xl border bg-muted/20 p-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
          <GitPullRequest className="size-4" /> Pull request
        </div>

        {/* Lane 1: code review, done by agents */}
        <div className="flex items-center gap-4 rounded-xl border bg-white px-5 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Bot className="size-5" />
          </span>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[16px] font-semibold">
              Code review
              <span className="rounded border bg-muted/60 px-1.5 py-px text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                AI agents
              </span>
            </div>
            <div className="text-[13.5px] text-muted-foreground">Specialised agents review AI-written code: bugs, types, security, style.</div>
          </div>
        </div>

        {/* Lane 2: what humans get, intent review and the system map */}
        <div className="grid grid-cols-[1.35fr_1fr] gap-3">
          <Reveal show={build >= 1} className="h-full">
            <div className="h-full rounded-xl border border-brand/40 bg-brand-soft px-4 py-3 ring-1 ring-brand/20">
              <div className="mb-2.5 flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <Users className="size-5" />
                </span>
                <div className="flex items-center gap-2 text-[16px] font-semibold">
                  Intent review <NewTag />
                  <span className="rounded border border-brand/30 bg-white px-1.5 py-px text-[10px] font-semibold tracking-wide text-brand uppercase">
                    Humans
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {intentSteps.map((s) => (
                  <div key={s.n} className="rounded-lg border border-brand/20 bg-white px-3 py-2">
                    <div className="flex items-center gap-2 text-[13.5px] font-semibold">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[11px] text-brand">{s.n}</span>
                      {s.title}
                    </div>
                    <div className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{s.caption}</div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal show={build >= 2} className="h-full">
            <div className="h-full rounded-xl border border-violet-500/40 bg-violet-50 px-4 py-3 ring-1 ring-violet-500/20">
              <div className="mb-2.5 flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                  <Network className="size-5" />
                </span>
                <div className="flex items-center gap-2 text-[16px] font-semibold">
                  System map <NewTag />
                </div>
              </div>
              <ul className="space-y-1.5">
                {systemPoints.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[13px] leading-snug">
                    <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-violet-500" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>

      <div className="flex items-center">
        <ArrowRight className="size-5 text-muted-foreground/60" />
      </div>

      <div className="flex w-[180px] flex-col justify-center gap-2 rounded-2xl border bg-white p-4 shadow-xs">
        <div className="text-[13px] font-semibold text-muted-foreground">Merge</div>
        <CheckLine label="Code review" show />
        <CheckLine label="Intent review" show={build >= 1} />
      </div>
    </div>
  )
}

function CheckLine({ label, show }: { label: string; show: boolean }) {
  return (
    <Reveal show={show}>
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-[14px] font-medium text-success">
        <CircleCheck className="size-4" /> {label}
      </div>
    </Reveal>
  )
}
