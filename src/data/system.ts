/**
 * Sample "System Graph" for the prototype.
 *
 * The baseline is what the gate learned once from the repos below. PR #431 is then overlaid on it:
 * nodes and edges it adds, modifies or affects downstream. Everything here is static sample data.
 */

export type NodeKind = 'service' | 'endpoint' | 'module' | 'datastore' | 'event' | 'external' | 'product'
export type ImpactStatus = 'added' | 'modified' | 'affected'
export type EdgeStatus = ImpactStatus | 'risk' | 'unchanged'
export type Side = 't' | 'b' | 'l' | 'r'

export const NODE_W = 210
export const NODE_H = 60

export interface SysRepo {
  id: string
  team: string
  role: string
  /** Group box on the canvas. */
  x: number
  y: number
  w: number
  h: number
  /** Dependencies the gate detected when it read the repo. */
  deps: string[]
}

export interface SysNode {
  id: string
  /** Repo group the node sits in. Null means a free-standing node (position is absolute). */
  repo: string | null
  label: string
  sub?: string
  kind: NodeKind
  /** Absolute when repo is null, otherwise relative to the repo box. */
  x: number
  y: number
  /** What PR #431 does to this node. */
  impact?: { status: ImpactStatus; what: string; files?: string[] }
}

/** What an arrow carries: the transport, what goes in and what comes back. */
export interface EdgeFlow {
  via: string
  sends: string
  returns?: string
}

export interface SysEdge {
  id: string
  source: string
  target: string
  sh: Side
  th: Side
  label?: string
  /** What the arrow carried before the PR, for edges the PR modifies. */
  before?: { label?: string; sends?: string; returns?: string }
  status: EdgeStatus
  flow: EdgeFlow
  /** For a missing link: what should have happened. */
  expected?: string
  files?: string[]
  /** Intents this edge is evidence for. */
  intents?: string[]
}

/** The baseline repos. Positions are chosen so the map reads left to right. */
export const repos: SysRepo[] = [
  {
    id: 'payments-service',
    team: 'Payments',
    role: 'Provider webhooks and payment state',
    x: 330,
    y: 20,
    w: 260,
    h: 330,
    deps: ['HTTP client to billing-api', 'Imports proto/invoice_status_changed.proto'],
  },
  {
    id: 'billing-api',
    team: 'Billing Platform',
    role: 'Invoices, tenants and billing writes',
    x: 650,
    y: 20,
    w: 260,
    h: 560,
    deps: ['Postgres billing_db', 'Publishes invoice events', 'Tenant rate limiting on the public router'],
  },
  {
    id: 'contracts',
    team: 'Billing Platform',
    role: 'Shared protobuf contracts',
    x: 980,
    y: 200,
    w: 260,
    h: 140,
    deps: ['Imported by payments-service, billing-api and ledger-service'],
  },
  {
    id: 'ledger-service',
    team: 'Finance',
    role: 'Books money movements',
    x: 980,
    y: 20,
    w: 260,
    h: 120,
    deps: ['Reads shared contracts'],
  },
  {
    id: 'notification-service',
    team: 'Comms',
    role: 'Customer emails and alerts',
    x: 980,
    y: 400,
    w: 260,
    h: 120,
    deps: ['Reads shared contracts', 'Sends email through the mail provider'],
  },
  {
    id: 'checkout-web',
    team: 'Web',
    role: 'Customer checkout and invoice pages',
    x: 330,
    y: 400,
    w: 260,
    h: 230,
    deps: ['REST calls to the billing-api public router'],
  },
]

export const nodes: SysNode[] = [
  { id: 'provider', repo: null, label: 'Payment provider', sub: 'External', kind: 'external', x: 0, y: 130 },

  // payments-service
  {
    id: 'webhook',
    repo: 'payments-service',
    label: 'Webhook endpoint',
    sub: 'POST /webhooks/provider',
    kind: 'endpoint',
    x: 25,
    y: 55,
    impact: {
      status: 'added',
      what: 'A new endpoint that verifies the provider signature and handles payment_succeeded and payment_failed.',
      files: ['src/webhooks/webhook_handler.ts', 'src/webhooks/signature.ts', 'src/webhooks/dedupe.ts'],
    },
  },
  {
    id: 'sync',
    repo: 'payments-service',
    label: 'Invoice status sync',
    sub: 'invoice_status.ts',
    kind: 'module',
    x: 25,
    y: 150,
    impact: {
      status: 'added',
      what: 'Turns payment events into invoice status updates: PAID on success, plus ordering rules for late events.',
      files: ['src/billing/invoice_status.ts'],
    },
  },
  {
    id: 'client',
    repo: 'payments-service',
    label: 'Billing client',
    sub: 'client.ts',
    kind: 'module',
    x: 25,
    y: 245,
    impact: {
      status: 'modified',
      what: 'Now calls the Billing batch endpoint to update invoices.',
      files: ['src/billing/client.ts'],
    },
  },

  // billing-api
  { id: 'public', repo: 'billing-api', label: 'Public router', sub: 'Customer-facing API', kind: 'endpoint', x: 25, y: 55 },
  {
    id: 'limiter',
    repo: 'billing-api',
    label: 'Tenant rate limiter',
    sub: 'Mounted on the public router',
    kind: 'module',
    x: 25,
    y: 145,
  },
  {
    id: 'batch',
    repo: 'billing-api',
    label: 'Batch update endpoint',
    sub: 'POST /v2/invoices:batchUpdate',
    kind: 'endpoint',
    x: 25,
    y: 275,
    impact: {
      status: 'added',
      what: 'A service-to-service route on the internal router that applies many invoice updates in one call.',
      files: ['billing-api/src/routes/internal.ts'],
    },
  },
  {
    id: 'updater',
    repo: 'billing-api',
    label: 'Invoice updater',
    sub: 'invoiceUpdater.ts',
    kind: 'service',
    x: 25,
    y: 375,
    impact: {
      status: 'modified',
      what: 'Now fans out to every line item when an invoice changes status.',
      files: ['billing-api/src/services/invoiceUpdater.ts'],
    },
  },
  { id: 'db', repo: 'billing-api', label: 'Billing DB', sub: 'Postgres', kind: 'datastore', x: 25, y: 475 },

  // contracts
  {
    id: 'event',
    repo: 'contracts',
    label: 'invoice.status_changed',
    sub: 'proto event',
    kind: 'event',
    x: 25,
    y: 60,
    impact: {
      status: 'added',
      what: 'A new shared event contract. Any service can now subscribe to invoice status changes.',
      files: ['proto/invoice_status_changed.proto'],
    },
  },

  // downstream
  {
    id: 'ledger',
    repo: 'ledger-service',
    label: 'Ledger posting',
    sub: 'Books invoice movements',
    kind: 'service',
    x: 25,
    y: 50,
    impact: {
      status: 'affected',
      what: 'Code is unchanged, but it starts receiving a status event for every invoice, including partial payments.',
    },
  },
  {
    id: 'notifier',
    repo: 'notification-service',
    label: 'Invoice emails',
    sub: 'Paid and failed emails',
    kind: 'service',
    x: 25,
    y: 50,
    impact: {
      status: 'affected',
      what: 'Code is unchanged, but "invoice paid" emails now fire from the new status event.',
    },
  },

  // checkout-web
  { id: 'checkoutUi', repo: 'checkout-web', label: 'Checkout flow', sub: 'Creates invoices', kind: 'product', x: 25, y: 55 },
  {
    id: 'invoicePage',
    repo: 'checkout-web',
    label: 'Customer invoice page',
    sub: 'Shows invoice status',
    kind: 'product',
    x: 25,
    y: 145,
    impact: {
      status: 'affected',
      what: 'Code is unchanged, but the status customers see is now driven by provider webhooks.',
    },
  },
]

export const edges: SysEdge[] = [
  // Existing
  {
    id: 'public-limiter',
    source: 'public',
    target: 'limiter',
    sh: 'b',
    th: 't',
    label: 'rate limited',
    status: 'unchanged',
    flow: { via: 'Middleware', sends: 'Every customer request', returns: 'Allowed, or 429 when a tenant is over its limit' },
  },
  {
    id: 'checkout-public',
    source: 'checkoutUi',
    target: 'public',
    sh: 'r',
    th: 'l',
    status: 'unchanged',
    flow: { via: 'HTTPS', sends: 'Create invoice requests', returns: 'The new invoice' },
  },
  {
    id: 'page-public',
    source: 'invoicePage',
    target: 'public',
    sh: 'r',
    th: 'l',
    status: 'unchanged',
    flow: { via: 'HTTPS GET', sends: 'A request for one invoice', returns: 'The invoice and its status' },
  },
  // Added or changed by the PR
  {
    id: 'provider-webhook',
    source: 'provider',
    target: 'webhook',
    sh: 'r',
    th: 'l',
    label: 'always 200 OK',
    status: 'added',
    flow: {
      via: 'HTTPS webhook',
      sends: 'payment_succeeded or payment_failed, signed by the provider',
      returns: '200 OK, even if the invoice update failed',
    },
    files: ['src/webhooks/webhook_handler.ts', 'src/webhooks/signature.ts'],
    intents: ['I1'],
  },
  {
    id: 'webhook-sync',
    source: 'webhook',
    target: 'sync',
    sh: 'b',
    th: 't',
    status: 'added',
    flow: { via: 'Function call', sends: 'A verified payment event', returns: 'The new invoice status' },
    files: ['src/webhooks/webhook_handler.ts'],
    intents: ['I2', 'I3'],
  },
  {
    id: 'sync-client',
    source: 'sync',
    target: 'client',
    sh: 'b',
    th: 't',
    status: 'added',
    flow: { via: 'Function call', sends: 'Invoice status updates to apply', returns: 'Whether Billing accepted them' },
    files: ['src/billing/invoice_status.ts'],
  },
  {
    id: 'client-batch',
    source: 'client',
    target: 'batch',
    sh: 'r',
    th: 'l',
    label: 'batchUpdate',
    status: 'added',
    flow: { via: 'HTTPS POST /v2/invoices:batchUpdate', sends: 'Up to 100 invoice status updates in one call', returns: 'A result for each invoice' },
    files: ['src/billing/client.ts', 'billing-api/src/routes/internal.ts'],
  },
  {
    id: 'batch-updater',
    source: 'batch',
    target: 'updater',
    sh: 'b',
    th: 't',
    status: 'added',
    flow: { via: 'Function call', sends: 'Each invoice update from the batch', returns: 'The updated invoice' },
    files: ['billing-api/src/routes/internal.ts'],
  },
  {
    id: 'batch-limiter-risk',
    source: 'batch',
    target: 'limiter',
    sh: 't',
    th: 'b',
    label: 'no rate limit',
    status: 'risk',
    flow: { via: 'Middleware (missing)', sends: 'Nothing. The route is mounted on /internal, so no request is checked.' },
    expected: 'Every batch request checked against the per-tenant limit, like the public router.',
    files: ['billing-api/src/routes/internal.ts'],
    intents: ['I4'],
  },
  {
    id: 'updater-db',
    source: 'updater',
    target: 'db',
    sh: 'b',
    th: 't',
    label: '501 writes per event',
    before: { label: 'status update', sends: '1 UPDATE on invoices', returns: 'OK' },
    status: 'modified',
    flow: { via: 'SQL', sends: '1 UPDATE on invoices, plus 500 UPDATEs on line_items', returns: 'OK' },
    files: ['billing-api/src/services/invoiceUpdater.ts'],
    intents: ['I5'],
  },
  {
    id: 'updater-event',
    source: 'updater',
    target: 'event',
    sh: 'r',
    th: 'l',
    label: 'emits',
    status: 'added',
    flow: { via: 'Event bus', sends: 'invoice.status_changed with the invoice id and new status', returns: 'No reply' },
    files: ['proto/invoice_status_changed.proto'],
  },
  {
    id: 'event-ledger',
    source: 'event',
    target: 'ledger',
    sh: 't',
    th: 'b',
    label: 'consumes',
    status: 'affected',
    flow: { via: 'Event bus', sends: 'invoice.status_changed for every invoice', returns: 'No reply. The ledger books an entry.' },
  },
  {
    id: 'event-notifier',
    source: 'event',
    target: 'notifier',
    sh: 'b',
    th: 't',
    label: 'consumes',
    status: 'affected',
    flow: { via: 'Event bus', sends: 'invoice.status_changed for every invoice', returns: 'No reply. A customer email goes out.' },
    intents: ['I2'],
  },
]

/** Which nodes each intent is about. */
export const intentNodes: Record<string, string[]> = {
  I1: ['webhook'],
  I2: ['sync', 'notifier'],
  I3: ['sync', 'invoicePage'],
  I4: ['batch', 'limiter'],
  I5: ['updater', 'db'],
}

/** What the map looks like after an agent commit lands for an intent. */
export interface FixPatch {
  nodeSub?: Record<string, string>
  nodeNote?: Record<string, string>
  edgeLabel?: Record<string, string>
  /** Changes to what an arrow sends or returns. */
  edgeFlow?: Record<string, Partial<EdgeFlow>>
  removeEdges?: string[]
  addEdges?: SysEdge[]
  /** Plain-language description of the map change. */
  mapChange: string
}

export const fixPatches: Record<string, FixPatch> = {
  I1: {
    edgeLabel: { 'provider-webhook': '503 if not saved' },
    edgeFlow: { 'provider-webhook': { returns: '200 if saved, 503 if not, so the provider retries' } },
    nodeNote: { webhook: 'Replies 503 to the provider after 3 retries, so the provider redelivers the event.' },
    mapChange: 'The provider edge now replies 503 when Billing cannot save the update, instead of 200.',
  },
  I2: {
    edgeLabel: { 'event-notifier': 'consumes (paid only)' },
    edgeFlow: { 'event-notifier': { sends: 'invoice.status_changed, only when an invoice is paid in full', returns: 'No reply. A paid email goes out.' } },
    nodeNote: { sync: 'Marks the invoice PARTIALLY_PAID when the amount is below the total.' },
    mapChange: 'Under-payments no longer count as paid, so the email and ledger paths see PARTIALLY_PAID.',
  },
  I3: {
    nodeSub: { sync: 'ordering buffer, 30 s' },
    edgeFlow: { 'webhook-sync': { sends: 'Verified payment events, held up to 30 seconds and put in provider order' } },
    nodeNote: { invoicePage: 'Shows the status after late events are reordered, so it does not flip back.' },
    mapChange: 'Invoice status sync now holds events for up to 30 seconds and applies them in provider order.',
  },
  I4: {
    removeEdges: ['batch-limiter-risk'],
    addEdges: [
      {
        id: 'batch-limiter',
        source: 'batch',
        target: 'limiter',
        sh: 't',
        th: 'b',
        label: 'rate limited',
        status: 'added',
        flow: { via: 'Middleware', sends: 'Every batch request, checked against the tenant limit', returns: 'Allowed, or 429 with Retry-After' },
        files: ['billing-api/src/routes/internal.ts'],
        intents: ['I4'],
      },
    ],
    mapChange: 'The batch endpoint now passes through the tenant rate limiter. The missing link is closed.',
  },
  I5: {
    edgeLabel: { 'updater-db': '1 transaction' },
    edgeFlow: { 'updater-db': { sends: '1 transaction with 2 statements: 1 UPDATE on invoices, 1 batched UPDATE on line_items' } },
    nodeNote: { db: 'Receives 2 statements for a 500-line invoice instead of 501.' },
    mapChange: 'The write to Billing DB is now one transaction instead of one statement per line item.',
  },
}

/** A guided walk through the change, one hop at a time. */
export interface ReviewStep {
  id: string
  /** Short label for the step chips. */
  short: string
  title: string
  text: string
  nodes: string[]
  edges: string[]
  intents: string[]
  /** `productChanges` ids that this step explains. */
  product: string[]
  /** The question a reviewer should answer, or empty when there is nothing to decide. */
  ask: string
}

export const reviewPath: ReviewStep[] = [
  {
    id: 'webhook',
    short: 'Webhook',
    title: 'The provider calls a new webhook',
    text: 'Payment events now arrive at a new endpoint in Payments. It checks the signature and answers the provider.',
    nodes: ['provider', 'webhook'],
    edges: ['provider-webhook'],
    intents: ['I1'],
    product: ['outage'],
    ask: 'Should the provider hear OK when the invoice update failed?',
  },
  {
    id: 'status',
    short: 'Status',
    title: 'The webhook turns events into invoice statuses',
    text: 'A new module decides what each payment event means for the invoice: paid, failed, or ignored.',
    nodes: ['webhook', 'sync'],
    edges: ['webhook-sync'],
    intents: ['I2', 'I3'],
    product: ['status', 'partial', 'order'],
    ask: 'Should a part-payment count as paid, and which event wins when they arrive late?',
  },
  {
    id: 'batch',
    short: 'Batch call',
    title: "Payments calls Billing's new batch route",
    text: 'The Billing client now sends status updates to a new service-to-service endpoint, up to 100 at a time.',
    nodes: ['sync', 'client', 'batch'],
    edges: ['sync-client', 'client-batch'],
    intents: [],
    product: [],
    ask: '',
  },
  {
    id: 'limit',
    short: 'Rate limit',
    title: 'The batch route skips the tenant rate limiter',
    text: 'The public router limits each tenant. The new internal route is not covered, so one tenant can flood Billing.',
    nodes: ['batch', 'limiter'],
    edges: ['batch-limiter-risk', 'batch-limiter'],
    intents: ['I4'],
    product: ['burst'],
    ask: 'Should this internal route be rate limited per tenant?',
  },
  {
    id: 'writes',
    short: 'Writes',
    title: 'Billing writes the invoice and every line item',
    text: 'Each status change now touches every line item, so a 500-line invoice costs 501 database writes.',
    nodes: ['batch', 'updater', 'db'],
    edges: ['batch-updater', 'updater-db'],
    intents: ['I5'],
    product: ['writes'],
    ask: 'Are 501 database writes per status change acceptable?',
  },
  {
    id: 'event',
    short: 'Downstream',
    title: 'A new event reaches other teams',
    text: 'Finance and Comms start receiving status events, and the customer invoice page now shows webhook-driven status.',
    nodes: ['updater', 'event', 'ledger', 'notifier', 'invoicePage'],
    edges: ['updater-event', 'event-ledger', 'event-notifier'],
    intents: ['I2', 'I3'],
    product: [],
    ask: 'Are Finance and Comms ready for a status event on every invoice?',
  },
]

/** How the product behaves for users, before and after the intents are settled. */
export interface ProductChange {
  id: string
  title: string
  text: string
  /** Shown instead of `text` once the agent has fixed this intent. */
  fixed?: { intent: string; text: string }
}

export const productChanges: ProductChange[] = [
  {
    id: 'status',
    title: 'Invoices follow payments',
    text: 'Customers see an invoice move to PAID as soon as the provider confirms a payment.',
  },
  {
    id: 'partial',
    title: 'Partial payments',
    text: 'A 4,000 payment on a 10,000 invoice shows PAID, and a "paid" email goes out.',
    fixed: { intent: 'I2', text: 'The same payment shows Partially paid with 6,000 outstanding, and no "paid" email.' },
  },
  {
    id: 'outage',
    title: 'Billing outages',
    text: 'If Billing is down when a payment arrives, the update is dropped and the provider is told all is well.',
    fixed: { intent: 'I1', text: 'If Billing is down, the provider is told to retry, so the update lands once Billing is back.' },
  },
  {
    id: 'order',
    title: 'Late provider events',
    text: 'A payment_failed that arrives after a success is skipped, so a real failed retry is never shown.',
    fixed: { intent: 'I3', text: 'Events are ordered by provider time within 30 seconds, so the latest real outcome wins.' },
  },
  {
    id: 'burst',
    title: 'Tenant bursts',
    text: 'One tenant can flood Billing through the internal route with no limit.',
    fixed: { intent: 'I4', text: 'Bursts are throttled with 429 and Retry-After, and Payments retries after the delay.' },
  },
  {
    id: 'writes',
    title: 'Database load',
    text: 'Each webhook on a 500-line invoice costs 501 database statements.',
    fixed: { intent: 'I5', text: 'The same webhook costs 2 statements in one transaction.' },
  },
]

/** Who else feels this PR, even though their code is untouched. */
export const blastRadius: { team: string; service: string; what: string; intents: string[] }[] = [
  {
    team: 'Finance',
    service: 'ledger-service',
    what: 'Starts receiving a status event for every invoice. Partial payments would be booked as fully paid until I2 is settled.',
    intents: ['I2'],
  },
  {
    team: 'Comms',
    service: 'notification-service',
    what: 'Sends "invoice paid" emails from the new event, including for under-payments today.',
    intents: ['I2'],
  },
  {
    team: 'Web',
    service: 'checkout-web',
    what: 'The customer invoice page now shows statuses driven by webhooks, so ordering matters to what customers see.',
    intents: ['I3'],
  },
  {
    team: 'Billing Platform',
    service: 'billing-api',
    what: 'Takes a new internal route with no per-tenant limit, and heavier writes for every status change.',
    intents: ['I4', 'I5'],
  },
]

/** Auto-passed PRs: what the system graph says about them. */
export const silentGraph: Record<number, { repo: string; headline: string; detail: string }> = {
  430: {
    repo: 'payments-service',
    headline: 'Same nodes, same edges',
    detail: '2 functions moved inside payments-service. No new call paths and no changed contracts.',
  },
  429: {
    repo: 'payments-service',
    headline: 'No new dependency edges',
    detail: 'Only a library version changed. No new services, endpoints or data stores are touched.',
  },
  428: {
    repo: 'checkout-web',
    headline: 'Presentation only',
    detail: 'Text in one checkout-web component changed. No calls to other services were added or removed.',
  },
  432: {
    repo: 'checkout-web',
    headline: 'Contained to one repo',
    detail: 'The order history page reads a refund status it already receives. No new calls, services or contracts.',
  },
}
