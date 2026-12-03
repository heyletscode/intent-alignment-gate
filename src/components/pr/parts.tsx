import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Bot,
  Check,
  CircleAlert,
  Clock,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestDraft,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { PersonaId, Tier } from '../../types'
import { people } from '../../data/org'
import { humansLabel, tiers } from '../../data/policy'
import type { CheckInfo, ChipTone, PrState, PrTab, TimelineItem } from '../../lib/pulls'
import { Avatar, Badge, Button, cn } from '../ui'

/* ---------- Identity ---------- */

export function Actor({ actor, name, size = 28 }: { actor: PersonaId | 'gate' | 'agent'; name?: string; size?: number }) {
  if (actor === 'gate') {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-brand text-white"
        style={{ width: size, height: size }}
      >
        <ShieldCheck style={{ width: size * 0.55, height: size * 0.55 }} />
      </span>
    )
  }
  if (actor === 'agent') {
    if (name) {
      return (
        <span
          className="flex shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground"
          style={{ width: size, height: size }}
        >
          {name
            .split(' ')
            .map((x) => x[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
      )
    }
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-700"
        style={{ width: size, height: size }}
      >
        <Bot style={{ width: size * 0.55, height: size * 0.55 }} />
      </span>
    )
  }
  return <Avatar id={actor} size={size} />
}

export const actorName = (a: PersonaId | 'gate' | 'agent', name?: string) =>
  name ?? (a === 'gate' ? 'Intent Gate' : a === 'agent' ? 'Coding agent' : people[a].name)

/* ---------- PR state ---------- */

export function StatePill({ state }: { state: PrState }) {
  const cfg = {
    draft: { icon: GitPullRequestDraft, text: 'Draft', cls: 'bg-muted-foreground/80 text-white' },
    open: { icon: GitPullRequest, text: 'Open', cls: 'bg-success text-white' },
    merged: { icon: GitMerge, text: 'Merged', cls: 'bg-violet-600 text-white' },
  }[state]
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium', cfg.cls)}>
      <cfg.icon className="size-3.5" />
      {cfg.text}
    </span>
  )
}

export function StateIcon({ state }: { state: PrState }) {
  const cfg = {
    draft: { icon: GitPullRequestDraft, cls: 'text-muted-foreground' },
    open: { icon: GitPullRequest, cls: 'text-success' },
    merged: { icon: GitMerge, cls: 'text-violet-600' },
  }[state]
  return <cfg.icon className={cn('size-4 shrink-0', cfg.cls)} />
}

export function IntentChip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <Badge tone={tone} className="gap-1">
      <ShieldCheck className="size-3" />
      {children}
    </Badge>
  )
}

/* ---------- Checks ---------- */

export function CheckIcon({ state, size = 16 }: { state: CheckInfo['state']; size?: number }) {
  const cls = {
    pass: 'text-success',
    fail: 'text-destructive',
    pending: 'text-warning',
  }[state]
  const I = state === 'pass' ? Check : state === 'fail' ? X : Clock
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-full border', cls)}
      style={{ width: size + 4, height: size + 4, borderColor: 'currentColor' }}
    >
      <I style={{ width: size - 6, height: size - 6 }} strokeWidth={3} />
    </span>
  )
}

export function CheckRow({ c, compact }: { c: CheckInfo; compact?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b last:border-0">
      <button
        onClick={() => !compact && setOpen((o) => !o)}
        className={cn('flex w-full items-center gap-3 px-4 py-2.5 text-left', !compact && 'hover:bg-muted/40')}
      >
        <CheckIcon state={c.state} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[13px] font-medium">
            {c.name}
            {c.intent && c.id === 'intent' && (
              <Badge tone="brand" className="h-[18px] text-[10px]">
                Intent Review
              </Badge>
            )}
            {c.required && <span className="text-[11px] font-normal text-muted-foreground">Required</span>}
          </span>
          <span
            className={cn(
              'block text-[12px]',
              c.state === 'fail' ? 'text-destructive' : c.state === 'pending' ? 'text-warning' : 'text-muted-foreground',
            )}
          >
            {c.summary}
          </span>
        </span>
        {!compact && <span className="text-[11.5px] text-muted-foreground">{open ? 'Hide details' : 'Details'}</span>}
      </button>
      {open && !compact && (
        <ul className="fade-in space-y-1 border-t bg-muted/30 px-4 py-2.5 pl-14 text-[12px] text-muted-foreground">
          {c.details.length === 0 && <li>No additional details.</li>}
          {c.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- Tabs ---------- */

export interface TabDef {
  tab: PrTab
  label: string
  count?: number
  /** Count is rendered as an attention badge. */
  attention?: boolean
  icon?: ReactNode
  to: string
}

export function PrTabsNav({ tabs, active }: { tabs: TabDef[]; active: PrTab }) {
  return (
    <nav data-tour="pr-tabs" className="flex gap-1 border-b">
      {tabs.map((t) => (
        <Link
          key={t.tab}
          to={t.to}
          className={cn(
            '-mb-px flex items-center gap-1.5 border-b-2 px-3 pt-1.5 pb-2.5 text-[13.5px] transition-colors',
            active === t.tab
              ? 'border-brand font-medium text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {t.icon}
          {t.label}
          {t.count !== undefined && (
            <span
              className={cn(
                'min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] font-medium',
                t.attention ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground',
              )}
            >
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}

/* ---------- Timeline ---------- */

export function TimelineEntry({ item, onTab }: { item: TimelineItem; onTab: (t: PrTab) => void }) {
  const who = actorName(item.actor, item.actorName)
  const header = (
    <div className="min-w-0 text-[13px] leading-[22px]">
      <b className="font-semibold">{who}</b>{' '}
      {item.actor === 'gate' && (
        <>
          <Badge tone="brand" className="h-[18px] align-middle text-[10px]">
            Bot
          </Badge>{' '}
        </>
      )}
      <span className="text-muted-foreground">{item.title}</span>{' '}
      <span className="text-[12px] whitespace-nowrap text-muted-foreground/80">· {item.time}</span>
    </div>
  )

  if (item.kind === 'event') {
    const dot = {
      success: 'bg-success/10 text-success',
      warning: 'bg-warning/10 text-warning',
      destructive: 'bg-destructive/10 text-destructive',
      brand: 'bg-brand/10 text-brand',
      violet: 'bg-violet-500/10 text-violet-700',
    }[item.tone ?? 'brand']
    return (
      <div className="fade-in flex items-center gap-3 pl-1.5">
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', dot)}>
          {item.tone === 'violet' ? (
            <GitMerge className="size-3.5" />
          ) : item.tone === 'success' ? (
            <Check className="size-3.5" />
          ) : item.tone === 'destructive' ? (
            <CircleAlert className="size-3.5" />
          ) : (
            <Actor actor={item.actor} name={item.actorName} size={24} />
          )}
        </span>
        {header}
      </div>
    )
  }

  if (item.kind === 'commit') {
    return (
      <div className="fade-in flex items-start gap-3 pl-1.5">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-700">
          <GitCommitHorizontal className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          {header}
          <div className="rounded-md border bg-muted/30 px-3 py-2">
            <div className="flex items-center gap-2 font-mono text-[11.5px]">
              <span className="text-brand">{item.sha}</span>
              <span className="truncate">{item.body?.[0]}</span>
            </div>
            {item.body?.[1] && <div className="mt-1 text-[12px] text-success">{item.body[1]}</div>}
          </div>
        </div>
      </div>
    )
  }

  const border =
    item.kind === 'bot'
      ? item.tone === 'destructive'
        ? 'border-destructive/40'
        : item.tone === 'success'
          ? 'border-success/40'
          : 'border-brand/40'
      : ''
  const headBg =
    item.kind === 'bot'
      ? item.tone === 'destructive'
        ? 'bg-destructive/5'
        : item.tone === 'success'
          ? 'bg-success/5'
          : 'bg-brand-soft'
      : 'bg-muted/40'

  return (
    <div className="fade-in flex items-start gap-3">
      <Actor actor={item.actor} name={item.actorName} />
      <div className={cn('min-w-0 flex-1 overflow-hidden rounded-lg border', border)}>
        <div className={cn('border-b px-3 py-2', headBg)}>{header}</div>
        <div className="space-y-1.5 px-3 py-2.5 text-[13px]">
          {item.body?.map((line, i) => (
            <p key={i} className={cn(line.startsWith('- ') && 'pl-3 text-muted-foreground')}>
              {line.startsWith('- ') ? `\u2022 ${line.slice(2)}` : line}
            </p>
          ))}
          {item.cta && (
            <div className="flex gap-2 pt-1">
              <Button variant="outline" onClick={() => onTab(item.cta!.tab)}>
                {item.cta.label}
              </Button>
              {item.cta2 && (
                <Button variant="outline" onClick={() => onTab(item.cta2!.tab)}>
                  {item.cta2.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** The risk tier of a pull request and how many humans it needs. */
export function TierPill({ tier }: { tier: Tier }) {
  const t = tiers[tier]
  return (
    <span title={`${t.label}: ${t.scope}`}>
      <Badge tone={t.tone}>{humansLabel(t.humans)}</Badge>
    </span>
  )
}
