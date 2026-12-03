import { useDemo } from '../../../store/demoStore'
import { getChecks, getTimeline, mergeBlockReason, type PrInfo, type PrTab } from '../../../lib/pulls'
import { MergeBox } from '../MergeBox'
import { TimelineEntry } from '../parts'

export function ConversationTab({
  pr,
  onTab,
  localMerged,
  onLocalMerge,
}: {
  pr: PrInfo
  onTab: (t: PrTab) => void
  localMerged: boolean
  onLocalMerge: () => void
}) {
  const s = useDemo()
  const { merge } = s
  const items = getTimeline(s, pr.number)
  const checks = getChecks(s, pr.number)
  const reason = mergeBlockReason(s, pr.number)
  const isStore = pr.number === 431
  const merged = isStore ? pr.state === 'merged' : localMerged

  return (
    <div className="space-y-4">
      {items.map((it) => (
        <TimelineEntry key={it.id} item={it} onTab={onTab} />
      ))}

      <div className="pt-2">
        <MergeBox
          pr={pr}
          checks={checks}
          reason={reason}
          merged={merged}
          canMerge={reason === null}
          onMerge={isStore ? merge : onLocalMerge}
        />
      </div>
    </div>
  )
}
