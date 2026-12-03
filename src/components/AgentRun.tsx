import { useEffect, useState, type ReactNode } from 'react'
import { Check, Loader2 } from 'lucide-react'
import type { AgentCommit } from '../types'
import { Card, cn } from './ui'

const STEP_MS = 1100

/** The coding agent working on one approved intent change, ending in a new commit. */
export function AgentRun({ intent, commit, onDone }: { intent: string; commit: AgentCommit; onDone: () => void }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const ids = [1, 2, 3, 4].map((i) =>
      window.setTimeout(() => {
        setStep(i)
        if (i === 4) onDone()
      }, STEP_MS * i),
    )
    return () => ids.forEach((id) => window.clearTimeout(id))
    // The run starts once when the card appears in the running state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const steps: { title: string; result: string; detail: ReactNode }[] = [
    {
      title: 'Approved intent sent to the coding agent',
      result: 'intent only',
      detail: <div className="rounded-md border bg-muted/30 px-3 py-2 text-[12.5px]">{intent}</div>,
    },
    {
      title: 'Agent writes a commit',
      result: commit.sha,
      detail: (
        <div className="space-y-1">
          <div className="font-mono text-[11.5px]">
            {commit.sha} {commit.message}
          </div>
          <div className="text-[12px] text-muted-foreground">
            Files: <span className="font-mono text-[11.5px]">{commit.files}</span>
          </div>
        </div>
      ),
    },
    { title: 'CI re-runs', result: 'passed', detail: <div className="text-[12.5px] text-success">{commit.ci}</div> },
    {
      title: 'Intent re-review queued',
      result: 'round 2',
      detail: <div className="text-[12.5px] text-muted-foreground">The gate re-reads the new diff against the approved intent.</div>,
    },
  ]

  return (
    <Card className="overflow-hidden" tour="agent-run">
      {steps.map((st, i) => {
        const done = step > i
        const active = step === i
        return (
          <div key={st.title} className={cn('border-b px-4 py-2.5 last:border-0', !done && !active && 'opacity-40')}>
            <div className="flex items-center gap-3 text-[13px]">
              <span className="flex size-4 items-center justify-center">
                {done ? (
                  <Check className="size-4 text-success" />
                ) : active ? (
                  <Loader2 className="size-3.5 animate-spin text-brand" />
                ) : (
                  <span className="size-1.5 rounded-full bg-muted-foreground/40" />
                )}
              </span>
              <span className="flex-1 font-medium">{st.title}</span>
              {done && <span className="fade-in font-mono text-[11.5px] text-muted-foreground">{st.result}</span>}
            </div>
            {(done || active) && <div className="fade-in mt-2 pl-7">{st.detail}</div>}
          </div>
        )
      })}
    </Card>
  )
}
