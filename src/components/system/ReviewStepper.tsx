import { Check, ChevronLeft, ChevronRight, Route, X } from 'lucide-react'
import { reviewPath } from '../../lib/system'
import { Button, cn } from '../ui'

/** `step` is an index into the walkthrough, or `reviewPath.length` for the summary, or null when it is not running. */
export function ReviewStepper({ step, onStep }: { step: number | null; onStep: (n: number | null) => void }) {
  const total = reviewPath.length

  if (step === null) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-brand/30 bg-brand-soft px-4 py-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
          <Route className="size-4" />
        </span>
        <div className="flex-1">
          <div className="text-[13.5px] font-semibold">Follow the change</div>
          <div className="text-[12.5px] text-muted-foreground">Walk through what this pull request does in {total} steps, without reading code.</div>
        </div>
        <Button variant="primary" size="lg" onClick={() => onStep(0)}>
          Start walkthrough
        </Button>
      </div>
    )
  }

  const done = step >= total
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-brand/40 bg-brand-soft px-3 py-2 ring-1 ring-brand/15">
      <span className="flex items-center gap-1.5 text-[11.5px] font-semibold tracking-wide text-brand uppercase">
        <Route className="size-3.5" /> {done ? 'Summary' : `Step ${step + 1} of ${total}`}
      </span>

      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {reviewPath.map((p, i) => (
          <button
            key={p.id}
            onClick={() => onStep(i)}
            className={cn(
              'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
              i === step
                ? 'border-brand bg-brand text-white'
                : i < step
                  ? 'border-brand/30 bg-brand/10 text-brand hover:bg-brand/15'
                  : 'border-border bg-white text-muted-foreground hover:bg-muted',
            )}
          >
            {i < step ? <Check className="size-3" /> : <span className="text-[10.5px] opacity-70">{i + 1}</span>}
            {p.short}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="lg" disabled={step === 0} onClick={() => onStep(step - 1)}>
          <ChevronLeft className="size-3.5" /> Back
        </Button>
        {!done && (
          <Button variant="primary" size="lg" onClick={() => onStep(step + 1)}>
            {step + 1 < total ? 'Next' : 'Finish'} <ChevronRight className="size-3.5" />
          </Button>
        )}
        <Button variant="ghost" size="lg" onClick={() => onStep(null)}>
          <X className="size-3.5" /> Exit
        </Button>
      </div>
    </div>
  )
}
