import type { Citation } from '../types'

export function CodeSnippet({ citation, hideFooter, ok }: { citation: Citation; hideFooter?: boolean; ok?: boolean }) {
  const lines = citation.code.split('\n')
  const [hs, he] = citation.highlight ?? [0, -1]
  return (
    <div className="overflow-hidden rounded-md border bg-background">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
        <span className="truncate">
          {citation.file}:{citation.lines}
        </span>
        <span className="shrink-0">{citation.symbol}</span>
      </div>
      <pre className="overflow-x-auto py-1.5 font-mono text-[11px] leading-relaxed">
        {lines.map((text, i) => {
          const n = citation.startLine + i
          const hl = n >= hs && n <= he
          return (
            <div key={n} className={`flex px-3 ${hl ? (ok ? 'bg-success/10' : 'bg-brand/10') : ''}`}>
              <span className="w-9 shrink-0 pr-3 text-right text-muted-foreground/60 select-none">{n}</span>
              <span className={hl ? (ok ? 'text-success' : 'text-brand') : ''}>{text || ' '}</span>
            </div>
          )
        })}
      </pre>
      {!hideFooter && (
        <div className="border-t bg-muted/40 px-3 py-1.5 text-[11.5px] text-muted-foreground">
          Grounded in: <span className="text-foreground">{citation.grounding}</span>
          {citation.note && <div className="mt-1">{citation.note}</div>}
        </div>
      )}
    </div>
  )
}

export function DiffBlock({ diff, title }: { diff: string; title?: string }) {
  return (
    <div className="overflow-hidden rounded-md border bg-background">
      {title && (
        <div className="border-b bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground">{title}</div>
      )}
      <pre className="overflow-x-auto py-1.5 font-mono text-[11px] leading-relaxed">
        {diff.split('\n').map((line, i) => {
          const c = line[0]
          const cls =
            c === '+'
              ? 'bg-success/10 text-success'
              : c === '-'
                ? 'bg-destructive/10 text-destructive'
                : 'text-muted-foreground'
          return (
            <div key={i} className={`px-3 py-px ${cls}`}>
              {line || ' '}
            </div>
          )
        })}
      </pre>
    </div>
  )
}
