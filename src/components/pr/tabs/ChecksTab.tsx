import { useDemo } from '../../../store/demoStore'
import { getChecks, type PrInfo } from '../../../lib/pulls'
import { Card, CardHeader } from '../../ui'
import { CheckRow } from '../parts'

export function ChecksTab({ pr }: { pr: PrInfo }) {
  const s = useDemo()
  const checks = getChecks(s, pr.number)
  const classic = checks.filter((c) => !c.intent)
  const intent = checks.filter((c) => c.intent)
  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <CardHeader title="Pipeline and code review" sub="Existing checks, unchanged." />
        {classic.map((c) => (
          <CheckRow key={c.id} c={c} />
        ))}
      </Card>
      <Card className="overflow-hidden border-brand/30" tour="intent-checks">
        <CardHeader
          title="Intent Review"
          sub="New: merge is gated on every intent being accepted by its reviewer."
        />
        {intent.map((c) => (
          <CheckRow key={c.id} c={c} />
        ))}
      </Card>
    </div>
  )
}
