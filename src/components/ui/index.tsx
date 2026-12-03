import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  ChevronRight,
  CircleAlert,
  Info,
  Loader2,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react'
import { people } from '../../data/org'
import type { PersonaId } from '../../types'

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

/* ---------- Buttons ---------- */

export function Button({
  children,
  onClick,
  variant = 'outline',
  size = 'sm',
  disabled,
  className,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'outline' | 'ghost' | 'link' | 'danger'
  size?: 'sm' | 'lg'
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  const v = {
    primary: 'bg-primary text-white border-transparent hover:bg-primary/90',
    outline: 'bg-white border-border hover:bg-muted',
    ghost: 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground',
    link: 'border-transparent text-brand hover:underline px-0',
    danger: 'bg-white border-destructive/40 text-destructive hover:bg-destructive/5',
  }[variant]
  const s = size === 'lg' ? 'h-[30px] rounded-lg px-3 text-[13px]' : 'h-[26px] rounded-md px-2.5 text-[12px]'
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 border font-medium whitespace-nowrap transition-all select-none',
        'focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none active:translate-y-px disabled:opacity-50',
        s,
        v,
        className,
      )}
    >
      {children}
    </button>
  )
}

/* ---------- Badges ---------- */

type Tone = 'neutral' | 'success' | 'warning' | 'destructive' | 'brand' | 'violet' | 'teal' | 'sky' | 'amber'

const toneClass: Record<Tone, string> = {
  neutral: 'border-border bg-muted/60 text-muted-foreground',
  success: 'border-success/30 bg-success/5 text-success',
  warning: 'border-warning/30 bg-warning/5 text-warning',
  destructive: 'border-destructive/30 bg-destructive/5 text-destructive',
  brand: 'border-brand/30 bg-brand/5 text-brand',
  violet: 'border-violet-500/20 bg-violet-500/10 text-violet-700',
  teal: 'border-teal-500/20 bg-teal-500/10 text-teal-700',
  sky: 'border-sky-500/20 bg-sky-500/10 text-sky-700',
  amber: 'border-amber-500/25 bg-amber-400/15 text-amber-700',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1 rounded border px-1.5 text-[11px] font-medium whitespace-nowrap',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function TypeTag({ tone = 'violet', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] shrink-0 items-center rounded border px-1.5 text-[10px] font-semibold tracking-wide',
        toneClass[tone],
      )}
    >
      {children}
    </span>
  )
}

export function NeedsYou() {
  return (
    <span className="rounded bg-warning/15 px-1.5 py-px text-[9.5px] font-semibold tracking-wide text-warning uppercase">
      Needs you
    </span>
  )
}

export function NewTag({ children = 'New' }: { children?: ReactNode }) {
  return (
    <span className="rounded bg-amber-400/15 px-1.5 py-px text-[9px] font-bold tracking-wider text-amber-700 uppercase ring-1 ring-amber-500/25 ring-inset">
      {children}
    </span>
  )
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('font-mono text-[11.5px]', className)}>{children}</span>
}

export function StatusDot({ tone = 'muted' }: { tone?: 'brand' | 'success' | 'warning' | 'destructive' | 'muted' }) {
  const c = {
    brand: 'bg-brand',
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    muted: 'bg-muted-foreground/40',
  }[tone]
  return <span className={cn('inline-block size-1.5 shrink-0 rounded-full', c)} />
}

/* ---------- Cards ---------- */

export function Card({
  children,
  className,
  id,
  tour,
}: {
  children: ReactNode
  className?: string
  id?: string
  /** Guided-demo anchor. */
  tour?: string
}) {
  return (
    <div id={id} data-tour={tour} className={cn('scroll-mt-16 rounded-lg border bg-card', className)}>
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  sub,
  right,
  border = true,
}: {
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
  border?: boolean
}) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 py-3', border && 'border-b')}>
      <div className="min-w-0">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {sub && <div className="text-[12px] text-muted-foreground">{sub}</div>}
      </div>
      {right}
    </div>
  )
}

export function KpiTile({ label, value, caption }: { label: string; value: ReactNode; caption: string }) {
  return (
    <div className="rounded-lg border bg-card px-4 py-3">
      <div className="text-[12px] text-muted-foreground">{label}</div>
      <div className="mt-1 text-[22px] leading-tight font-semibold tracking-tight">{value}</div>
      <div className="mt-0.5 text-[11.5px] text-muted-foreground">{caption}</div>
    </div>
  )
}

export function IconTile({ icon: Icon, tone = 'sky' }: { icon: LucideIcon; tone?: Tone }) {
  const t = {
    sky: 'bg-sky-500/10 text-sky-700',
    teal: 'bg-teal-500/10 text-teal-700',
    violet: 'bg-violet-500/10 text-violet-700',
    amber: 'bg-amber-500/10 text-amber-700',
    success: 'bg-emerald-500/10 text-emerald-700',
    warning: 'bg-warning/10 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
    brand: 'bg-brand/10 text-brand',
    neutral: 'bg-muted text-muted-foreground',
  }[tone]
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', t)}>
      <Icon className="size-4" />
    </span>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="border-b bg-muted/40 px-4 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="px-4 py-8 text-center text-[13px] text-muted-foreground">{children}</div>
}

/* ---------- Grid table ---------- */

export function GridHeader({ cols, children }: { cols: string; children: ReactNode }) {
  return (
    <div
      className="grid items-center gap-4 border-b bg-muted/40 px-4 py-2 text-[11px] font-medium text-muted-foreground"
      style={{ gridTemplateColumns: cols }}
    >
      {children}
    </div>
  )
}

export function GridRow({
  cols,
  children,
  onClick,
  className,
}: {
  cols: string
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onClick()
        }
      }}
      className={cn(
        'grid items-center gap-4 border-b px-4 py-2.5 text-[13px] transition-colors last:border-0',
        onClick && 'cursor-pointer hover:bg-muted/40',
        className,
      )}
      style={{ gridTemplateColumns: cols }}
    >
      {children}
    </div>
  )
}

/* ---------- Tabs and segmented control ---------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
}) {
  return (
    <div className="inline-flex rounded-lg border bg-muted/50 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-md px-3 py-1 text-[12.5px] transition-colors',
            value === o.value ? 'bg-background font-medium shadow-xs' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function UnderlineTabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T
  onChange: (v: T) => void
  tabs: { value: T; label: ReactNode }[]
}) {
  return (
    <nav className="flex gap-6 border-b">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            '-mb-px flex items-center gap-1.5 border-b-2 pb-2 text-[13.5px] transition-colors',
            value === t.value
              ? 'border-brand font-medium text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}

/* ---------- Stepper ---------- */

export interface StepDef {
  title: string
  caption: string
  state: 'done' | 'active' | 'idle' | 'running'
  needsYou?: boolean
  disabled?: boolean
  onClick?: () => void
}

export function Stepper({ steps }: { steps: StepDef[] }) {
  return (
    <div className="flex items-stretch gap-0">
      {steps.map((s, i) => (
        <div key={s.title} className="flex flex-1 items-center">
          <button
            disabled={s.disabled}
            onClick={s.onClick}
            className={cn(
              'flex min-w-0 flex-1 items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors',
              s.state === 'active'
                ? 'border-brand/60 bg-brand-soft ring-1 ring-brand/30'
                : 'bg-muted/30 hover:border-brand/40 disabled:hover:border-border',
              s.disabled && 'opacity-60',
            )}
          >
            <span
              className={cn(
                'mt-px flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
                s.state === 'done' && 'border-success/40 bg-success/10 text-success',
                s.state === 'running' && 'border-brand/40 bg-white text-brand',
                s.needsYou && s.state !== 'done' && 'border-warning/40 bg-warning/10 text-warning',
                s.state === 'idle' && !s.needsYou && 'bg-white text-muted-foreground',
                s.state === 'active' && !s.needsYou && 'border-brand/40 bg-white text-brand',
              )}
            >
              {s.state === 'done' ? (
                <Check className="size-3.5" />
              ) : s.state === 'running' ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : s.needsYou ? (
                <CircleAlert className="size-3.5" />
              ) : (
                i + 1
              )}
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[13px] font-medium">
                {s.title}
                {s.needsYou && s.state !== 'done' && <NeedsYou />}
              </span>
              <span className="block truncate text-[11.5px] text-muted-foreground">{s.caption}</span>
            </span>
          </button>
          {i < steps.length - 1 && <span className="h-px w-3 shrink-0 bg-border" />}
        </div>
      ))}
    </div>
  )
}

/* ---------- Banner ---------- */

export function Banner({
  tone = 'info',
  children,
  action,
  className,
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger'
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  const t = {
    info: { box: 'border-brand/40 bg-brand-soft', icon: <Info className="size-4 text-brand" /> },
    warning: { box: 'border-warning/40 bg-warning/5', icon: <TriangleAlert className="size-4 text-warning" /> },
    success: { box: 'border-success/40 bg-success/5', icon: <Check className="size-4 text-success" /> },
    danger: { box: 'border-destructive/40 bg-destructive/5', icon: <CircleAlert className="size-4 text-destructive" /> },
  }[tone]
  return (
    <div className={cn('flex items-center justify-between gap-3 rounded-lg border px-4 py-3', t.box, className)}>
      <div className="flex items-center gap-2.5 text-[13.5px] font-medium">
        <span className="shrink-0">{t.icon}</span>
        <div>{children}</div>
      </div>
      {action}
    </div>
  )
}

/* ---------- Switch ---------- */

export function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('relative h-[18px] w-8 shrink-0 rounded-full transition-colors', checked ? 'bg-brand' : 'bg-input')}
    >
      <span
        className={cn(
          'absolute top-0.5 size-3.5 rounded-full bg-white transition-all',
          checked ? 'left-[16px]' : 'left-0.5',
        )}
      />
    </button>
  )
}

/* ---------- Overlays ---------- */

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
}) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/10 backdrop-blur-xs" onClick={onClose} />
      <aside className="slide-in-right absolute inset-y-0 right-0 flex w-[480px] max-w-full flex-col bg-popover shadow-lg ring-1 ring-foreground/10">
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-[16px] font-medium">{title}</h2>
            {description && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  )
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  width = 480,
  footer,
}: {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  width?: number
  footer?: ReactNode
}) {
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-[oklch(0.2_0.02_260/0.45)] backdrop-blur-xs" onClick={onClose} />
      <div
        className="zoom-in relative flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto rounded-xl bg-popover p-5 ring-1 ring-foreground/10"
        style={{ maxWidth: width }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
        {title && (
          <div className="pr-6">
            <h2 className="text-[16px] font-semibold">{title}</h2>
            {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
          </div>
        )}
        {children}
        {footer && <div className="flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------- Agent checklist ---------- */

export function AgentChecklist({
  steps,
  done,
  running,
}: {
  steps: { label: string; result?: string }[]
  /** Number of completed steps. */
  done: number
  running: boolean
}) {
  return (
    <div className="divide-y">
      {steps.map((s, i) => {
        const complete = i < done
        const active = running && i === done
        return (
          <div
            key={s.label}
            className={cn('flex items-center gap-3 px-4 py-2 text-[13px]', !complete && !active && 'opacity-40')}
          >
            <span className="flex size-4 items-center justify-center">
              {complete ? (
                <Check className="size-4 text-success" />
              ) : active ? (
                <Loader2 className="size-3.5 animate-spin text-brand" />
              ) : (
                <span className="size-1.5 rounded-full bg-muted-foreground/40" />
              )}
            </span>
            <span className="flex-1">{s.label}</span>
            {complete && s.result && <span className="fade-in text-[12px] text-muted-foreground">{s.result}</span>}
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Page chrome ---------- */

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <div className="flex items-center gap-1 text-[12px] text-muted-foreground">
      {items.map((it, i) => (
        <span key={it.label} className="flex items-center gap-1">
          {it.to ? (
            <Link to={it.to} className="hover:text-foreground hover:underline">
              {it.label}
            </Link>
          ) : (
            <span>{it.label}</span>
          )}
          {i < items.length - 1 && <ChevronRight className="size-3" />}
        </span>
      ))}
    </div>
  )
}

export function PageHeader({
  crumbs,
  title,
  subtitle,
  icon: Icon,
  actions,
}: {
  crumbs: { label: string; to?: string }[]
  title: ReactNode
  subtitle?: ReactNode
  icon?: LucideIcon
  actions?: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Breadcrumb items={crumbs} />
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-[22px] leading-[33px] font-semibold tracking-tight">
            {Icon && <Icon className="size-[18px] shrink-0 text-muted-foreground" />}
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 max-w-3xl text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function Avatar({ id, size = 28 }: { id: PersonaId; size?: number }) {
  const p = people[id]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand"
      style={{ width: size, height: size }}
    >
      {p.initials}
    </span>
  )
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

