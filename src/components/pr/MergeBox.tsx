import { GitMerge } from 'lucide-react'
import type { CheckInfo, PrInfo } from '../../lib/pulls'
import { Button, Card } from '../ui'
import { CheckRow } from './parts'

export function MergeBox({
  pr,
  checks,
  reason,
  merged,
  canMerge,
  onMerge,
}: {
  pr: PrInfo
  checks: CheckInfo[]
  reason: string | null
  merged: boolean
  /** Required checks all pass. */
  canMerge: boolean
  onMerge: () => void
}) {
  if (merged) {
    return (
      <Card className="border-violet-500/40 bg-violet-500/5 px-4 py-3" tour="merge-box">
        <div className="flex items-center gap-2 text-[13.5px] font-medium text-violet-700">
          <GitMerge className="size-4" /> Pull request successfully merged into main
        </div>
        <p className="mt-0.5 pl-6 text-[12.5px] text-muted-foreground">
          {pr.number === 431
            ? 'Every intent was accepted by its reviewer before merge. Both required humans signed off.'
            : pr.tier === 'medium'
              ? `${pr.directedBy} filled the one required human slot before merge.`
              : 'Low risk: the policy needed 0 humans, so it merged once the checks passed.'}
        </p>
      </Card>
    )
  }
  const passing = checks.filter((c) => c.state === 'pass').length
  return (
    <Card className="overflow-hidden" tour="merge-box">
      <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2.5">
        <div className="text-[13px] font-semibold">Merge</div>
        <div className="text-[12px] text-muted-foreground">
          {passing} of {checks.length} required checks passing
        </div>
      </div>
      {checks.map((c) => (
        <CheckRow key={c.id} c={c} compact />
      ))}
      <div className="flex items-center justify-between gap-3 border-t bg-muted/30 px-4 py-3">
        <span className={canMerge ? 'text-[12.5px] text-muted-foreground' : 'text-[12.5px] text-warning'}>
          {canMerge ? (pr.tier === 'low' ? 'Auto-merge: no human approval required.' : '') : reason}
        </span>
        <Button variant="primary" size="lg" disabled={!canMerge} onClick={onMerge}>
          <GitMerge className="size-3.5" /> Merge pull request
        </Button>
      </div>
    </Card>
  )
}
