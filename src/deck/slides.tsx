import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bot, CircleCheck, Network, ScanSearch, ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react'
import { Badge, Button, Logo, cn } from '../components/ui'
import { intents } from '../data/intents'
import { ticket } from '../data/tickets'
import { useDemo } from '../store/demoStore'
import { useUi } from '../store/uiStore'
import { impactSummary } from '../lib/system'
import {
  Body,
  Headline,
  IcebergDiagram,
  Kicker,
  Lede,
  MockPrCard,
  PipelineStrip,
  Reveal,
  SlideFrame,
  TwoLayerFlow,
} from './parts'

export interface Slide {
  id: string
  /** Number of extra build steps. Each step reveals more of the slide before moving on. */
  builds?: number
  /** Dark slides get light footer chrome. */
  dark?: boolean
  render: (build: number) => ReactNode
  notes: string
}

/* ---------- Small slide-local pieces ---------- */

/** Plain-language version of each agent decision, keyed by intent id. */
const decisionText: Record<string, string> = {
  I1: 'Billing is down: drop the event and still say OK.',
  I2: 'Part-payment arrives: mark the invoice PAID.',
  I3: 'Events arrive out of order: the last one wins.',
  I4: 'New Billing route: no rate limit.',
  I5: 'A 500-line invoice: one database write per line.',
}

function BreakPoint({ title, body, show }: { title: string; body: string; show: boolean }) {
  return (
    <Reveal show={show}>
      <div className="text-[22px] leading-snug font-semibold">{title}</div>
      <div className="mt-1 text-[18px] leading-snug text-muted-foreground">{body}</div>
    </Reveal>
  )
}

/** Last slide: hands over to the live prototype from a clean demo state. */
function OpenDemo() {
  const nav = useNavigate()
  const openDemo = () => {
    useUi.getState().stop()
    useDemo.getState().reset()
    nav('/pulls/431/intent')
  }
  return (
    <div className="rounded-2xl border bg-white p-6 shadow-md">
      <div className="flex items-center gap-2.5">
        <Logo size={26} />
        <div className="text-[15px] font-semibold">payments-service / PR #431</div>
      </div>
      <div className="mt-4 text-[20px] leading-snug font-semibold">{ticket.key}: {ticket.title}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="brand">{intents.length} intents to confirm</Badge>
        <Badge tone="violet">System map: {impactSummary().touched} parts touched</Badge>
        <Badge tone="neutral">14 files, +486 / -21</Badge>
      </div>
      <p className="mt-4 text-[14.5px] leading-snug text-muted-foreground">
        A real pull request with passing CI and a clean AI code review. Intent review is the only thing standing between it and merge.
      </p>
      <Button variant="primary" size="lg" className="mt-5 !h-[40px] w-full !text-[15px]" onClick={openDemo}>
        Open the demo <ArrowRight className="size-4" />
      </Button>
    </div>
  )
}

/* ---------- The slides ---------- */

export const slides: Slide[] = [
  /* 1. Title */
  {
    id: 'title',
    render: () => (
      <SlideFrame className="justify-center">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <span className="text-[16px] font-semibold tracking-tight">Intent Review</span>
        </div>
        <Headline className="mt-10 max-w-[740px] text-[60px] leading-[1.06]">
          We still ship it.
          <br />
          <span className="text-muted-foreground">We just don&apos;t know what it is anymore.</span>
        </Headline>
        <Lede className="mt-8 max-w-[700px] text-[22px]">
          <span className="font-semibold text-foreground">Merge faster and keep the team aligned.</span>
          <br />
          Code review for the era when humans write intent and AI writes the code.
        </Lede>
        {/* Decorative diff, fading out to the right */}
        <div
          className="pointer-events-none absolute top-0 right-0 h-full w-[380px] overflow-hidden"
          style={{ maskImage: 'linear-gradient(to left, black 20%, transparent)' }}
        >
          <div className="mt-[60px] space-y-2 pl-6 font-mono text-[13px]">
            {Array.from({ length: 24 }).map((_, i) => (
              <div
                key={i}
                className={cn('h-[18px] rounded-sm', i % 5 === 3 ? 'bg-destructive/10' : 'bg-success/10')}
                style={{ width: `${40 + ((i * 37) % 55)}%` }}
              />
            ))}
          </div>
        </div>
      </SlideFrame>
    ),
    notes:
      'Open with the punchline: we ship more than ever, and understand less of it than ever.\nThe goal for the whole talk is on the slide: merge PRs faster and keep the team aligned.\nThe next few minutes: what code review used to do for us, why it no longer works, what that costs, and what we do about it. Then I will show you.',
  },

  /* 2. What code review was really for */
  {
    id: 'iceberg',
    builds: 1,
    render: (b) => (
      <SlideFrame>
        <Kicker>How it used to work</Kicker>
        <Headline>Code review was how a team stayed aligned</Headline>
        <Lede>A person wrote it. Others read it line by line, and learned the system.</Lede>
        <Body className="pt-4">
          <IcebergDiagram build={b} />
        </Body>
      </SlideFrame>
    ),
    notes:
      'Ask the room what code review is for. Most people say bugs.\nThen reveal the part under the waterline. Review was also how the team learned the system, how architecture stayed coherent, how a neighbouring team heard about a change, how juniors learned, and how someone accountable said yes.\nWriting forced understanding in the author. Reviewing spread it to everyone else.\nMachines can take over the top part. The bottom part is the one that matters here.',
  },

  /* 3. The break */
  {
    id: 'break',
    builds: 4,
    render: (b) => (
      <SlideFrame>
        <Kicker tone="warning">What changed</Kicker>
        <Headline>AI writes the code now. Nobody really reviews it.</Headline>
        <Body className="pt-6">
          <div className="flex items-center gap-14">
            <MockPrCard />
            <div className="flex-1 space-y-5">
              <BreakPoint show={b >= 1} title="Humans write prompts, not code." body="The agent types the lines." />
              <BreakPoint show={b >= 2} title="1,000+ line PRs, dozens a week." body="Humans skim and approve." />
              <BreakPoint
                show={b >= 3}
                title="AI review checks the code."
                body="Nobody checks what it was meant to do, or what else it touches."
              />
            </div>
          </div>
          <Reveal show={b >= 4} className="mt-5">
            <div className="rounded-xl border border-warning/30 bg-warning/5 px-5 py-3">
              <div className="text-[16px] font-semibold">The goal: merge faster, with the team still aligned</div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(
                  [
                    ['Read everything', 'Aligned, but 1,000-line PRs queue up and merging slows down.'],
                    ['Skim and approve', 'Fast, but nobody knows what shipped and the team drifts.'],
                  ] as [string, string][]
                ).map(([t, d]) => (
                  <div key={t} className="rounded-lg border bg-white px-3 py-1.5">
                    <div className="text-[15px] font-semibold">{t}</div>
                    <div className="text-[13px] leading-snug text-muted-foreground">{d}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[14.5px] font-medium">Today you pick one. We want both.</div>
            </div>
          </Reveal>
        </Body>
      </SlideFrame>
    ),
    notes:
      'Everyone in the room has approved a PR like this. Four minutes, LGTM, green checks. The review step is still in the process, but it no longer reviews anything.\nHumans now write prompts and intents. The agent types the lines, so nobody fully knows every line.\nThis is not an argument against AI code review. Keep it. It is good at local correctness: does it compile, are the types safe, any known vulnerability patterns. But it cannot know what you meant.\nThen the real problem: teams either read everything and merge slowly, or skim and merge fast without staying aligned. That tradeoff is what we solve.\nOptional spoken line: GitClear reports more error-masking constructs and duplicated code in AI-assisted codebases (+47% and +81% in the analysis cited in our framework document). Verify the source before quoting numbers.',
  },

  /* 4. Asked for vs shipped */
  {
    id: 'chat',
    builds: 2,
    render: (b) => (
      <SlideFrame>
        <Kicker tone="warning">What actually shipped</Kicker>
        <Headline>
          You asked for {ticket.acceptance.length} things. {intents.length} more decisions shipped.
        </Headline>
        <Body>
          <div className="grid grid-cols-[1fr_1.25fr] gap-8">
            <div className="rounded-2xl border bg-muted/20 p-6">
              <div className="mb-4 text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                What the ticket said · {ticket.key}
              </div>
              <ul className="space-y-4">
                {ticket.acceptance.map((a) => (
                  <li key={a} className="flex items-start gap-3 text-[18px] leading-snug">
                    <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" />
                    {a}
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t pt-4 text-[14.5px] leading-snug text-muted-foreground">
                Clear and reasonable. Nothing about outages, partial payments, ordering or load.
              </p>
            </div>
            <Reveal show={b >= 1}>
              <div className="rounded-2xl border border-warning/30 bg-warning/5 p-6">
                <div className="mb-4 flex items-center gap-2 text-[13px] font-semibold tracking-[0.12em] text-warning uppercase">
                  <Bot className="size-4" /> What the agent also decided
                </div>
                <ul className="space-y-2.5">
                  {intents.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-xl border bg-white px-4 py-2.5 shadow-xs">
                      <Badge tone="warning" className="shrink-0">{i.id}</Badge>
                      <span className="text-[16.5px] leading-snug font-medium">{decisionText[i.id] ?? i.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
          <Reveal show={b >= 2} className="mt-7">
            <p className="flex items-center gap-3 text-[22px] font-medium">
              <TriangleAlert className="size-6 shrink-0 text-warning" />
              These assumptions aren't in the PR conversation, so the people responsible never see them.
            </p>
          </Reveal>
        </Body>
      </SlideFrame>
    ),
    notes:
      'This is the same ticket and the same five findings you will see in the demo, so the story carries straight through.\nThe human gave a clear, reasonable instruction with three acceptance criteria. The agent filled every gap with a plausible guess: drop events when Billing is down, mark partial payments as paid, let late events overwrite newer ones, skip rate limits on an internal route, write one row at a time.\nEach of those is an assumption nobody chose on purpose. None of them appear in the PR conversation, so the people responsible are never made aware. The reasoning stays in a chat window.',
  },

  /* 5. Where does a human see the decisions */
  {
    id: 'see',
    builds: 3,
    render: (b) => (
      <SlideFrame>
        <Kicker tone="warning">Why nobody catches it</Kicker>
        <Headline>Where does a human see those decisions?</Headline>
        <Body>
          <PipelineStrip build={b} />
          <Reveal show={b >= 3} className="mt-9">
            <p className="max-w-[1000px] text-[26px] leading-snug font-medium">
              The first time anyone finds out is when a customer or another team hits it. Sometimes never.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span className="text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Examples from this PR</span>
              {[
                'A part-payment shows PAID',
                "Another team's service slows under load",
                'Events dropped, no alert',
              ].map((t) => (
                <span key={t} className="rounded-full border border-warning/30 bg-warning/5 px-3.5 py-1.5 text-[14.5px]">
                  {t}
                </span>
              ))}
            </div>
          </Reveal>
        </Body>
      </SlideFrame>
    ),
    notes:
      'Walk left to right and ask at each stage: could a human see the five decisions here?\nThe ticket never mentioned them. The prompt lives in a chat window. The agent makes the decisions silently while writing code. AI code review checks the code, not what it was meant to do. The human approver faces a 1,000-line diff and says LGTM.\nReview stages exist. None of them is aimed at intent.\nThe consequence: intent only becomes visible when someone uses the product, and sometimes never. The examples are findings from the demo PR.\nIf you have time, name the compounding costs: intent debt (the team cannot explain its own system), cross-team blindness (a PR is a list of file paths, diagrams go stale within weeks), nobody accountable ("the agent decided"), and an onboarding cliff because newer engineers no longer learn by reading code. Humans are still on the hook for what ships, but we ask them to answer for things they cannot see.',
  },

  /* 6. The fix */
  {
    id: 'layers',
    builds: 3,
    render: (b) => (
      <SlideFrame>
        <Kicker>The fix</Kicker>
        <Headline>Humans author intent now. Review the intent.</Headline>
        <Lede>Agents review the code, humans review the intent: faster merges, aligned teams.</Lede>
        <Body className="pt-6 pb-3">
          <TwoLayerFlow build={b} />
          <Reveal show={b >= 3} className="mt-3">
            <div className="rounded-xl border border-success/30 bg-success/5 px-5 py-3">
              <div className="flex items-center gap-2 text-[16px] font-semibold">
                <ShieldCheck className="size-5 shrink-0 text-success" /> Humans only where the risk is
              </div>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {(
                  [
                    ['0 humans', 'Copy, dependency bumps, refactors'],
                    ['1 human', 'Routine features, signed off by the director'],
                    ['2 humans', 'Billing, auth, shared contracts'],
                  ] as [string, string][]
                ).map(([n, what]) => (
                  <div key={n} className="rounded-lg border bg-white px-3 py-1.5">
                    <div className="text-[15px] font-semibold">{n}</div>
                    <div className="text-[13px] leading-snug text-muted-foreground">{what}</div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </Body>
      </SlideFrame>
    ),
    notes:
      'This is the pivot. Review has always been aimed at whatever humans author. When that was code, we reviewed code. Now it is intent, so we review intent.\nThree things in one PR. First, the code review we have today, done by specialised agents on code written by agents.\nSecond, intent review: the intents behind the change are extracted in plain language. The team accepts or rewrites them. If they rewrite one, the agent fixes the code and the intent is reviewed again.\nThird, the system map: repos are read once into a system graph and every PR is drawn on it, so reviewers see what is new, what changed and who is affected downstream.\nWhat the change touches sets the risk tier, and the tier sets how many humans are needed: none for copy, dependency bumps and refactors, one for routine features, two for billing, auth and shared contracts. So the gate does not become one more checkbox.\nThis is how we get both speed and alignment: low-risk PRs need no human, and human time goes only where alignment is at stake.',
  },

  /* 7. See it */
  {
    id: 'demo',
    render: () => (
      <SlideFrame>
        <Kicker>See it on a real pull request</Kicker>
        <Headline>Review what the change means, not every line</Headline>
        <Body>
          <div className="grid grid-cols-[1fr_440px] items-center gap-12">
            <ul className="space-y-6">
              {(
                [
                  [ScanSearch, 'Plain language, backed by evidence', 'Anyone can judge an intent without reading the diff, and each one points to the code behind it.'],
                  [Network, 'See the blast radius', 'A map of what the change touches, including services whose code never changed.'],
                  [Bot, 'Risk sets the reviewers', 'Low risk merges with no human. Billing and shared contracts need two.'],
                ] as [LucideIcon, string, string][]
              ).map(([Icon, title, body]) => (
                <li key={title} className="flex items-start gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <div className="text-[19px] leading-snug font-semibold">{title}</div>
                    <div className="text-[15px] leading-snug text-muted-foreground">{body}</div>
                  </div>
                </li>
              ))}
            </ul>
            <OpenDemo />
          </div>
        </Body>
      </SlideFrame>
    ),
    notes:
      'Hand over to the prototype. The button resets the demo to a clean state and opens PR #431 on the Intent tab.\nWatch how long it takes to get PR #431 aligned, not how long it takes to read it.\nThree things to look for: how the risk tier on each PR sets 0, 1 or 2 humans, how the five intents on PR #431 get accepted, rewritten, fixed by the agent and re-reviewed, and the System map tab, which draws the same PR on the system graph (the System graph page in the repo nav shows the baseline).\nIf asked about feedback: declining an intent sends it to the agent, which fixes the code for re-review.\nTo come back to the deck, use the Presentation link in the header.',
  },
]
