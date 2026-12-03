import { useDemo } from '../store/demoStore'
import { useUi } from '../store/uiStore'

export interface TourStep {
  path: string
  /** `data-tour` key of the element to spotlight. Omit for a centered card. */
  target?: string
  title: string
  body: string
  /** Builds the demo state for this step by replaying real review actions on a fresh demo. */
  script: () => void
  /** Open the decline edit box on this intent when the step appears. */
  forceDecline?: string
}

const d = () => useDemo.getState()

const REVIEWER_REWRITE =
  'When the Billing API returns 503, retry up to 3 times with backoff, then return 503 to the provider so it redelivers the event. An event that was not saved is never acknowledged.'

/* Composable demo-state scripts. */
const accepted = () => {
  d().accept('I3')
  d().accept('I4')
}
const declined = () => d().decline('I1', REVIEWER_REWRITE)
const discussion = () => {
  declined()
  d().reply('I1', 'priya', 'Agreed on retries. Should we cap the total wait at 2 seconds so the provider does not time out?')
  d().reply('I1', 'sam', 'A 2 second cap is fine, as long as the provider gets a 503 once the cap is hit.')
}
const reReview = () => {
  discussion()
  d().approveIntent('I1')
  d().finishAgent('I1')
}
const allAccepted = () => {
  reReview()
  for (const id of ['I1', 'I2', 'I3', 'I4', 'I5']) d().accept(id)
}

export const tourSteps: TourStep[] = [
  {
    path: '/pulls',
    target: 'intent-chip',
    title: 'Intent status next to CI',
    body: 'Every pull request now shows an Intent Review status beside CI and AI code review. It tells you how many intents still need a person.',
    script: () => {},
  },
  {
    path: '/pulls/431',
    target: 'pr-tabs',
    title: 'Review moves from the diff to intent',
    body: 'The pull request page looks the way you know it, with two new tabs. Intent is where reviewers work, and the orange count is how many intents are still open. System map shows what the change touches.',
    script: () => {},
  },
  {
    path: '/pulls/431/intent',
    target: 'core-changes',
    title: 'The gate reads the context and the diff',
    body: 'It combines the ticket, the code graph and the diff of 14 files, and writes down what this change really does. Reviewers start from this summary, not from the diff.',
    script: () => {},
  },
  {
    path: '/pulls/431/system',
    target: 'system-canvas',
    title: 'See what the change touches',
    body: 'The gate read all the repos once and drew the system. This pull request is laid over it: new parts in green, changed parts in amber, and the teams affected downstream in purple. The red dashed line is a missing link: the new batch route skips the rate limiter.',
    script: () => {},
  },
  {
    path: '/pulls/431/intent',
    target: 'intent-first',
    title: 'Each intent is written down and assigned',
    body: 'The things the ticket never stated become a list of intents in plain language. Each has its evidence, a reviewer chosen from the code owners, and its own conversation.',
    script: () => {},
  },
  {
    path: '/pulls/431/intent',
    target: 'review-actions',
    title: 'The reviewer accepts or declines',
    body: 'If the written intent is what the reviewer wants, one click accepts it. Accepted intents turn green in the outline. If it is not what they want, they decline.',
    script: accepted,
  },
  {
    path: '/pulls/431/intent',
    target: 'decline-box',
    title: 'Declining opens an edit box',
    body: 'The reviewer rewrites the intent in their own words, describing what the code should do instead, and sends it as a change request.',
    script: () => {},
    forceDecline: 'I1',
  },
  {
    path: '/pulls/431/intent',
    target: 'item-thread',
    title: 'A conversation on every intent',
    body: 'The change request lands in that intent’s thread. The author and the reviewer can keep talking until they agree, without touching any other intent.',
    script: discussion,
  },
  {
    path: '/pulls/431/intent',
    target: 'rereview',
    title: 'Approve, new commit, re-review',
    body: 'When the author is ready, one click approves the new intent. A coding agent pushes a commit, CI re-runs, and the gate re-reads the new diff so the reviewer can accept it again.',
    script: reReview,
  },
  {
    path: '/pulls/431/intent',
    target: 'outline',
    title: 'Done when every intent is accepted',
    body: 'The outline shows where each intent stands. When all of them are green, intent review has passed.',
    script: allAccepted,
  },
  {
    path: '/pulls/431/conversation',
    target: 'merge-box',
    title: 'Merge is gated on intent',
    body: 'Intent Review sits in the merge box next to CI and AI code review. It turns green only when every intent is accepted, and the full history is in the timeline above.',
    script: allAccepted,
  },
  {
    path: '/pulls',
    title: 'Code review, for intent',
    body: 'The same pull request page, with one new tab. The gate writes the intents, reviewers accept or rewrite them, authors reply, and an agent fixes the code. Use Reset demo any time to start over.',
    script: () => {},
  },
]

/** Reset the demo and replay one step's actions. */
export function applyTourStep(step: TourStep) {
  d().reset()
  step.script()
  useUi.setState({ forceDecline: step.forceDecline ?? null })
}
