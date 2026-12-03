import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, CircleCheck, GitCommitHorizontal, MessageSquarePlus, Network, Send } from 'lucide-react'
import type { IntentItem, PersonaId } from '../types'
import { isAgentRunning, useDemo, type ThreadEntry } from '../store/demoStore'
import { useUi } from '../store/uiStore'
import { reviewOf } from '../lib/status'
import { people } from '../data/org'
import { AUTHOR } from '../data/intents'
import { AgentRun } from './AgentRun'
import { Actor } from './pr/parts'
import { Badge, Button, Card, CardHeader, Sheet, cn } from './ui'

function EvidenceSheet({ item, open, onClose }: { item: IntentItem; open: boolean; onClose: () => void }) {
  const c = item.evidence
  return (
    <Sheet open={open} onClose={onClose} title="Evidence" description="What the gate based this intent on. The code itself is on the Changes tab.">
      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2.5 text-[13px]">
        <dt className="text-muted-foreground">Where</dt>
        <dd className="font-mono text-[12px]">
          {c.file}:{c.lines}
        </dd>
        <dt className="text-muted-foreground">Grounded in</dt>
        <dd>{c.grounding}</dd>
        <dt className="text-muted-foreground">Why it was raised</dt>
        <dd>{item.why}</dd>
      </dl>
      {c.note && (
        <div className="mt-3 rounded-md border bg-muted/40 px-3 py-2 text-[12.5px] text-muted-foreground">{c.note}</div>
      )}
    </Sheet>
  )
}

function Entry({ e }: { e: ThreadEntry }) {
  const who = e.by === 'agent' ? 'Coding agent' : people[e.by].name
  if (e.kind === 'accept')
    return (
      <div className="flex items-center gap-2.5 text-[12.5px]">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <Check className="size-3.5" />
        </span>
        <span>
          <b className="font-semibold">{who}</b> <span className="text-muted-foreground">accepted this intent</span>
        </span>
      </div>
    )
  if (e.kind === 'approve')
    return (
      <div className="flex items-center gap-2.5 text-[12.5px]">
        <Actor actor={e.by} size={24} />
        <span>
          <b className="font-semibold">{who}</b>{' '}
          <span className="text-muted-foreground">approved the intent change and sent it to the coding agent</span>
        </span>
      </div>
    )
  if (e.kind === 'commit')
    return (
      <div className="flex items-center gap-2.5 text-[12.5px]">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-700">
          <GitCommitHorizontal className="size-3.5" />
        </span>
        <span className="min-w-0">
          <b className="font-semibold">{who}</b> <span className="text-muted-foreground">pushed</span>{' '}
          <span className="font-mono text-[11.5px] text-brand">{e.sha}</span>{' '}
          <span className="text-muted-foreground">{e.text}</span>
        </span>
      </div>
    )
  return (
    <div className="flex items-start gap-2.5">
      <Actor actor={e.by} size={24} />
      <div className="min-w-0 flex-1 rounded-lg border bg-muted/20 px-3 py-2 text-[13px]">
        <div className="text-[12px]">
          <b className="font-semibold">{who}</b>{' '}
          <span className="text-muted-foreground">
            {e.kind === 'decline' ? 'declined this intent and wrote the change' : 'commented'}
          </span>
        </div>
        <p className="mt-0.5">{e.text}</p>
      </div>
    </div>
  )
}

export function IntentCard({
  item,
  index,
  total,
  locked,
}: {
  item: IntentItem
  index: number
  total: number
  /** After merge, nothing can change any more. */
  locked?: boolean
}) {
  const s = useDemo()
  const { accept, decline, reply, approveIntent, finishAgent } = s
  const r = reviewOf(s, item.id)
  const reviewer = people[item.reviewer]
  const author = people[AUTHOR]
  const running = isAgentRunning(r)
  const first = index === 1

  const agreed = r.proposed ?? item.intent
  const [declining, setDeclining] = useState(() => useUi.getState().forceDecline === item.id)
  const [draft, setDraft] = useState(agreed)
  const [sheet, setSheet] = useState(false)
  const [replyOpen, setReplyOpen] = useState(false)
  const [replyAs, setReplyAs] = useState<PersonaId>(r.status === 'changes' ? AUTHOR : item.reviewer)
  const [text, setText] = useState('')

  const waitingReviewer = r.status === 'pending' || r.status === 'rereview'
  const waitingAuthor = r.status === 'changes' && !running
  const canReply = !locked && r.status !== 'accepted' && !running

  const badge =
    r.status === 'accepted' ? (
      <Badge tone="success">Accepted</Badge>
    ) : running ? (
      <Badge tone="brand">Agent is updating the code</Badge>
    ) : r.status === 'changes' ? (
      <Badge tone="warning">Change requested</Badge>
    ) : r.status === 'rereview' ? (
      <Badge tone="violet">Re-review, round {r.round}</Badge>
    ) : (
      <Badge tone="neutral">Waiting for {reviewer.name.split(' ')[0]}</Badge>
    )

  const sendReply = () => {
    if (text.trim().length < 2) return
    reply(item.id, replyAs, text.trim())
    setText('')
  }

  const unchanged = draft.trim() === agreed.trim()

  return (
    <Card className={cn(r.status === 'changes' && 'border-warning/40', r.status === 'accepted' && 'border-success/30')}>
      <CardHeader
        title={`Intent ${index} of ${total}: ${item.title}`}
        right={
          <div className="flex items-center gap-1.5">
            <Badge>{item.category}</Badge>
            <Badge tone={item.reviewer === 'marcus' ? 'sky' : 'brand'}>Reviewer: {reviewer.name.split(' ')[0]}</Badge>
            {badge}
          </div>
        }
      />
      <div className="space-y-3 px-4 py-3">
        {/* The intent as it currently stands */}
        {r.status === 'changes' || running ? (
          <div className="grid gap-2 md:grid-cols-2">
            <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Intent written by the gate
              </div>
              <p className="text-[13px] text-muted-foreground line-through decoration-muted-foreground/40">{item.intent}</p>
            </div>
            <div className="rounded-lg border border-brand/40 bg-brand-soft px-3 py-2.5">
              <div className="mb-1 text-[11px] font-semibold tracking-wide text-brand uppercase">
                {reviewer.name.split(' ')[0]}&apos;s intent
              </div>
              <p className="text-[13px]">{r.proposed}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                {r.round > 1 ? 'Agreed intent' : 'Intent written by the gate'}
              </span>
              <span className="flex items-center gap-3">
                <Link to={`/pulls/431/system?focus=${item.id}`} className="flex items-center gap-1 text-[12px] text-brand hover:underline">
                  <Network className="size-3" /> Show on map
                </Link>
                <button className="text-[12px] text-brand hover:underline" onClick={() => setSheet(true)}>
                  View evidence
                </button>
              </span>
            </div>
            <p className="text-[13.5px]">{agreed}</p>
            {r.round === 1 && <p className="mt-1.5 text-[12px] text-muted-foreground">Why asked: {item.why}</p>}
          </div>
        )}

        {/* Re-review block after the agent's commit */}
        {r.status === 'rereview' && (
          <div data-tour={first ? 'rereview' : undefined} className="fade-in space-y-2 rounded-lg border border-violet-500/30 bg-violet-500/5 p-3">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <GitCommitHorizontal className="size-4 text-violet-700" />
              <span className="font-mono text-[11.5px] text-brand">{item.after.commit.sha}</span>
              <span>{item.after.commit.message}</span>
              <span className="text-success">{item.after.commit.ci}</span>
            </div>
            <p className="text-[12.5px]">
              <b className="font-semibold">What changed:</b> {item.after.summary}
            </p>
            <p className="text-[12px] text-muted-foreground">
              The gate re-read the new diff against the agreed intent and found it matches. Files touched:{' '}
              <span className="font-mono text-[11.5px]">{item.after.commit.files}</span>. The diff is on the Changes tab.
            </p>
          </div>
        )}

        {/* Agent working */}
        {running && <AgentRun intent={agreed} commit={item.after.commit} onDone={() => finishAgent(item.id)} />}

        {/* Reviewer actions */}
        {waitingReviewer && !locked && !declining && (
          <div data-tour={first ? 'review-actions' : undefined} className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted-foreground">Reviewer: {reviewer.name}</span>
            <Button variant="primary" size="lg" onClick={() => accept(item.id)}>
              <Check className="size-3.5" /> Accept intent
            </Button>
            <Button
              size="lg"
              onClick={() => {
                setDraft(agreed)
                setDeclining(true)
              }}
            >
              Decline
            </Button>
          </div>
        )}

        {waitingReviewer && !locked && declining && (
          <div data-tour={first ? 'decline-box' : undefined} className="fade-in space-y-2 rounded-lg border border-warning/40 bg-warning/5 p-3">
            <div className="text-[12.5px] font-medium">What should this do instead? Write the intent you expected.</div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-input bg-white px-2.5 py-2 text-[13px] outline-none focus:border-brand focus:ring-3 focus:ring-ring/20"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="lg"
                disabled={unchanged || draft.trim().length < 10}
                onClick={() => {
                  decline(item.id, draft.trim())
                  setDeclining(false)
                  setReplyAs(AUTHOR)
                }}
              >
                Send change request
              </Button>
              <Button size="lg" variant="ghost" onClick={() => setDeclining(false)}>
                Cancel
              </Button>
              {unchanged && <span className="text-[12px] text-muted-foreground">Edit the text so it says what you expected.</span>}
            </div>
          </div>
        )}

        {/* Author actions */}
        {waitingAuthor && !locked && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted-foreground">Author: {author.name}</span>
            <Button variant="primary" size="lg" onClick={() => approveIntent(item.id)}>
              <CircleCheck className="size-3.5" /> Approve intent and send to agent
            </Button>
            <span className="text-[12px] text-muted-foreground">
              The agent pushes a new commit, then {reviewer.name.split(' ')[0]} re-reviews it.
            </span>
          </div>
        )}

        {r.status === 'accepted' && (
          <div className="fade-in flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2.5 text-[13px] text-success">
            <CircleCheck className="size-4" />
            {reviewer.name} accepted this intent{r.commit ? ` after commit ${r.commit}` : ''}.
          </div>
        )}

        {/* Conversation on this intent */}
        {(r.thread.length > 0 || canReply) && (
          <div data-tour={first ? 'item-thread' : undefined} className="space-y-2.5 border-t pt-3">
            {r.thread.length > 0 && (
              <div className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Conversation</div>
            )}
            {r.thread.map((e) => (
              <Entry key={e.seq} e={e} />
            ))}
            {canReply &&
              (replyOpen || waitingAuthor ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    Reply as
                    {([AUTHOR, item.reviewer] as PersonaId[]).map((p) => (
                      <button
                        key={p}
                        onClick={() => setReplyAs(p)}
                        className={cn(
                          'rounded-md border px-2 py-0.5',
                          replyAs === p ? 'border-brand/50 bg-brand-soft font-medium text-brand' : 'hover:bg-muted',
                        )}
                      >
                        {people[p].name.split(' ')[0]} ({p === AUTHOR ? 'author' : 'reviewer'})
                      </button>
                    ))}
                  </div>
                  <div className="flex items-start gap-2">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={2}
                      placeholder="Write a comment on this intent"
                      className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-[13px] outline-none focus:border-brand focus:ring-3 focus:ring-ring/20"
                    />
                    <Button size="lg" disabled={text.trim().length < 2} onClick={sendReply}>
                      <Send className="size-3.5" /> Comment
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setReplyAs(item.reviewer)
                    setReplyOpen(true)
                  }}
                  className="flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"
                >
                  <MessageSquarePlus className="size-3.5" /> Add a comment
                </button>
              ))}
          </div>
        )}
      </div>
      <EvidenceSheet item={item} open={sheet} onClose={() => setSheet(false)} />
    </Card>
  )
}
