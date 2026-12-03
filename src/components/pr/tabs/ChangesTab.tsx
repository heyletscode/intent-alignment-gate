import { useDemo } from '../../../store/demoStore'
import { intents } from '../../../data/intents'
import { pr431Files } from '../../../data/prs'
import { reviewOf } from '../../../lib/status'
import type { PrInfo, PrTab } from '../../../lib/pulls'
import { CodeSnippet, DiffBlock } from '../../CodeSnippet'
import { Badge, Banner, Card } from '../../ui'

const extraFiles: { path: string; add: number; del: number }[] = [
  { path: 'src/webhooks/webhook_handler.test.ts', add: 88, del: 0 },
  { path: 'src/billing/invoice_status.test.ts', add: 61, del: 0 },
  { path: 'src/webhooks/signature.test.ts', add: 34, del: 0 },
  { path: 'src/config/providers.ts', add: 9, del: 2 },
  { path: 'package.json', add: 2, del: 1 },
  { path: 'docs/webhooks.md', add: 27, del: 0 },
]

const stat = (path: string) => {
  let h = 0
  for (const c of path) h = (h * 31 + c.charCodeAt(0)) % 997
  return { add: 20 + (h % 90), del: h % 14 }
}

function FileCard({
  path,
  add,
  del,
  right,
  children,
}: {
  path: string
  add: number
  del: number
  right?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate font-mono text-[12px] font-medium">{path}</span>
          <span className="font-mono text-[11.5px]">
            <span className="text-success">+{add}</span> <span className="text-destructive">-{del}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">{right}</div>
      </div>
      <div className="space-y-2 p-3">{children}</div>
    </Card>
  )
}

export function ChangesTab({ pr, onTab }: { pr: PrInfo; onTab: (t: PrTab) => void }) {
  const s = useDemo()

  if (pr.number !== 431) {
    return (
      <div className="space-y-4">
        <Banner>Intent review replaces line-by-line review. {pr.silent ? 'This change had no behavior change, so no diff review was requested.' : 'The directing human accepted the intents, so no line-by-line diff review was requested.'}</Banner>
        <Card className="px-4 py-3 text-[13px]">
          {pr.files} {pr.files === 1 ? 'file' : 'files'} changed · <span className="text-success">+{pr.additions}</span>{' '}
          <span className="text-destructive">-{pr.deletions}</span>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div data-tour="changes-banner">
        <Banner>
          Intent review replaces line-by-line review. The diff is kept for reference, with the lines behind each intent
          highlighted.
        </Banner>
      </div>
      <Card className="flex items-center justify-between px-4 py-2.5 text-[13px]">
        <span>
          {pr.files} files changed · <span className="text-success">+{pr.additions}</span>{' '}
          <span className="text-destructive">-{pr.deletions}</span>
        </span>
        <span className="text-[12px] text-muted-foreground">Showing files with behavior-relevant changes first</span>
      </Card>
      {pr431Files.map((f) => {
        const { add, del } = stat(f.path)
        const related = intents.filter((x) => x.evidence.file === f.path)
        return (
          <FileCard
            key={f.path}
            path={f.path}
            add={add}
            del={del}
            right={
              <>
                <Badge tone={f.domain === 'Payments' ? 'neutral' : 'sky'}>{f.domain}</Badge>
                {f.note && <span className="text-[11.5px] text-muted-foreground">{f.note}</span>}
              </>
            }
          >
            {related.length === 0 && (
              <div className="text-[12.5px] text-muted-foreground">
                Diff collapsed. Intent Review found no behavior-relevant change in this file.
              </div>
            )}
            {related.map((it) => {
              const r = reviewOf(s, it.id)
              return (
                <div key={it.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                    <Badge tone="brand">{it.title}</Badge>
                    <button className="text-brand hover:underline" onClick={() => onTab('intent')}>
                      Open intent
                    </button>
                  </div>
                  <CodeSnippet citation={it.evidence} hideFooter />
                  {r.commit && (
                    <div className="space-y-1.5">
                      <div className="font-mono text-[11.5px] text-muted-foreground">
                        Updated in <span className="text-brand">{it.after.commit.sha}</span> {it.after.commit.message}
                      </div>
                      <DiffBlock diff={it.after.commit.diff} title={it.after.commit.files} />
                    </div>
                  )}
                </div>
              )
            })}
          </FileCard>
        )
      })}
      {extraFiles.map((f) => (
        <FileCard key={f.path} path={f.path} add={f.add} del={f.del}>
          <div className="text-[12.5px] text-muted-foreground">Diff collapsed. No behavior-relevant change.</div>
        </FileCard>
      ))}
    </div>
  )
}
