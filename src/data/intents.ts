import type { IntentItem } from '../types'

/** The author of PR #431. Every other person in the demo is a reviewer. */
export const AUTHOR = 'priya' as const

export const intents: IntentItem[] = [
  {
    id: 'I1',
    title: 'Billing outage during webhook ingestion',
    category: 'Failure & Error Path',
    intent:
      'When the Billing API returns 503 while a webhook is being processed, the service answers the provider with 200 OK and only logs a warning. The event is not retried and not queued, so it is dropped.',
    why: 'PAY-412 says nothing about what should happen when Billing is unavailable.',
    reviewer: 'sam',
    evidence: {
      file: 'src/webhooks/webhook_handler.ts',
      lines: '142-151',
      symbol: 'handleInvoiceEvent',
      grounding: 'AST (catch clause swallows the exception) + CI trace (a test asserts 200)',
      startLine: 136,
      code: `export async function handleInvoiceEvent(evt: ProviderEvent, res: Response) {
  const update = toInvoiceUpdate(evt)
  try {
    await billing.batchUpdate(evt.invoiceId, update)
    return res.status(200).send('ok')
  } catch (err) {
    // billing is flaky, don't fail the webhook
    logger.warn('billing update failed', { eventId: evt.id, err })
    metrics.increment('webhook.billing_update_failed')
    return res.status(200).send('ok')
  }
}`,
      highlight: [142, 146],
      note: 'The agent-authored test "returns 200 when billing fails" passes, so the test suite encodes this behavior.',
    },
    after: {
      summary:
        'Billing 503 errors are now retried up to 3 times with backoff. If Billing is still down, the provider gets a 503 so it redelivers the event, and nothing is acknowledged that was not saved.',
      commit: {
        sha: 'a91f3c2',
        message: 'fix(webhooks): handle Billing outage as the reviewer described',
        files: 'src/webhooks/webhook_handler.ts',
        diff: ` try {
-    await billing.batchUpdate(evt.invoiceId, update)
+    await withBackoff(() => billing.batchUpdate(evt.invoiceId, update), {
+      retries: 3,
+      baseMs: 200,
+    })
   return res.status(200).send('ok')
 } catch (err) {
-    logger.warn('billing update failed', { eventId: evt.id, err })
-    return res.status(200).send('ok')
+    logger.error('billing update failed after retries', { eventId: evt.id, err })
+    return res.status(503).send('retry later')
 }`,
        ci: '148 passed, 0 failed (1 test updated, 1 added)',
      },
      evidence: {
        file: 'src/webhooks/webhook_handler.ts',
        lines: '139-152',
        symbol: 'handleInvoiceEvent',
        grounding: 'AST (catch clause now returns 503) + CI trace (new retry test passes)',
        startLine: 136,
        code: `export async function handleInvoiceEvent(evt: ProviderEvent, res: Response) {
  const update = toInvoiceUpdate(evt)
  try {
    await withBackoff(() => billing.batchUpdate(evt.invoiceId, update), {
      retries: 3,
      baseMs: 200,
    })
    return res.status(200).send('ok')
  } catch (err) {
    logger.error('billing update failed after retries', { eventId: evt.id, err })
    return res.status(503).send('retry later')
  }
}`,
        highlight: [139, 142],
      },
    },
  },
  {
    id: 'I2',
    title: 'Partial payments',
    category: 'Silent Assumption',
    intent:
      'A payment_succeeded event always marks the invoice PAID, even when the paid amount is lower than the invoice total. The amount is stored but never compared with the total.',
    why: 'PAY-412 does not define what happens when the amount differs from the invoice total.',
    reviewer: 'sam',
    evidence: {
      file: 'src/billing/invoice_status.ts',
      lines: '58-66',
      symbol: 'applyPaymentSucceeded',
      grounding: 'AST (no comparison of evt.amount with invoice.total on this path)',
      startLine: 54,
      code: `export function applyPaymentSucceeded(inv: Invoice, evt: ProviderEvent): Invoice {
  // payment went through, invoice is settled
  return {
    ...inv,
    status: 'PAID',
    settledAmount: evt.amount,
    settledAt: evt.createdAt,
  }
}`,
      highlight: [57, 59],
      note: 'A 4,000 payment against a 10,000 invoice produces PAID.',
    },
    after: {
      summary:
        'Payments below the invoice total now mark the invoice PARTIALLY_PAID and record the outstanding balance. Only full or higher payments mark it PAID.',
      commit: {
        sha: 'c5d2a18',
        message: 'fix(invoice): handle underpayments as the reviewer described',
        files: 'src/billing/invoice_status.ts',
        diff: ` return {
   ...inv,
-    status: 'PAID',
+    status: evt.amount >= inv.total ? 'PAID' : 'PARTIALLY_PAID',
+    outstanding: Math.max(inv.total - evt.amount, 0),
   settledAmount: evt.amount,`,
        ci: '151 passed, 0 failed (3 tests added for under, exact and over payment)',
      },
      evidence: {
        file: 'src/billing/invoice_status.ts',
        lines: '58-68',
        symbol: 'applyPaymentSucceeded',
        grounding: 'AST (status now depends on evt.amount versus inv.total) + 3 new tests',
        startLine: 54,
        code: `export function applyPaymentSucceeded(inv: Invoice, evt: ProviderEvent): Invoice {
  return {
    ...inv,
    status: evt.amount >= inv.total ? 'PAID' : 'PARTIALLY_PAID',
    outstanding: Math.max(inv.total - evt.amount, 0),
    settledAmount: evt.amount,
    settledAt: evt.createdAt,
  }
}`,
        highlight: [57, 58],
      },
    },
  },
  {
    id: 'I3',
    title: 'Out-of-order provider events',
    category: 'Silent Assumption',
    intent:
      'Provider events that are older than the last event already applied to an invoice are ignored and logged. A payment_failed that arrives after a payment_succeeded is skipped.',
    why: 'PAY-412 does not mention event ordering, but the provider retries and reorders deliveries.',
    reviewer: 'sam',
    evidence: {
      file: 'src/billing/invoice_status.ts',
      lines: '34-41',
      symbol: 'shouldApply',
      grounding: 'AST + call graph (guard on inv.lastEventAt before both apply functions)',
      startLine: 30,
      code: `function shouldApply(inv: Invoice, evt: ProviderEvent): boolean {
  if (inv.lastEventAt && evt.createdAt <= inv.lastEventAt) {
    logger.info('skipping stale event', { eventId: evt.id })
    return false
  }
  return true
}`,
      highlight: [31, 34],
    },
    after: {
      summary:
        'Events are now held for up to 30 seconds per invoice and applied in provider-timestamp order, so a late payment_failed no longer overrides an earlier payment_succeeded.',
      commit: {
        sha: 'f48a7ce',
        message: 'feat(invoice): handle event ordering as the reviewer described',
        files: 'src/billing/invoice_status.ts, src/billing/event_buffer.ts',
        diff: `-  if (inv.lastEventAt && evt.createdAt <= inv.lastEventAt) {
-    return false
-  }
-  return true
+  eventBuffer.push(inv.id, evt)
+  return eventBuffer.flushReady(inv.id, { windowMs: 30_000 })`,
        ci: '152 passed, 0 failed (4 tests added)',
      },
      evidence: {
        file: 'src/billing/invoice_status.ts',
        lines: '30-34',
        symbol: 'shouldApply',
        grounding: 'AST (events are buffered and flushed in provider-timestamp order)',
        startLine: 30,
        code: `function shouldApply(inv: Invoice, evt: ProviderEvent): boolean {
  eventBuffer.push(inv.id, evt)
  return eventBuffer.flushReady(inv.id, { windowMs: 30_000 })
}`,
        highlight: [31, 32],
      },
    },
  },
  {
    id: 'I4',
    title: 'Billing batch endpoint under load',
    category: 'Cross-Team Contract',
    intent:
      'Invoice updates sent through the internal batch endpoint skip the per-tenant rate limit, because the internal router does not mount it. One tenant can send an unlimited burst of updates.',
    why: 'The new call path uses the /internal router, which has no tenantRateLimiter.',
    reviewer: 'marcus',
    evidence: {
      file: 'billing-api/src/routes/internal.ts',
      lines: '34-41',
      symbol: 'internalRouter.post("/v2/invoices:batchUpdate")',
      grounding: 'Call graph (route middleware chain) + staging trace (5k burst, 0 throttled)',
      startLine: 30,
      code: `const internalRouter = Router()

internalRouter.use(authInternal) // service-token auth only

// NOTE: tenantRateLimiter is mounted on publicRouter, not here
internalRouter.post('/v2/invoices:batchUpdate', async (req, res) => {
  const result = await invoiceUpdater.applyBatch(req.body.items)
  res.json(result)
})`,
      highlight: [34, 41],
      note: 'Staging trace: 5,000 updates in 10s from one tenant, 0 requests throttled, Billing p99 rose from 90ms to 2.4s.',
    },
    after: {
      summary:
        'The internal batch endpoint now enforces the per-tenant rate limit. A burst of 5,000 updates is throttled with 429 and Retry-After, and Payments retries after the delay.',
      commit: {
        sha: '1c9e5f0',
        message: 'fix(billing): handle batch load as the reviewer described',
        files: 'billing-api/src/routes/internal.ts, src/billing/client.ts',
        diff: `-internalRouter.post('/v2/invoices:batchUpdate', async (req, res) => {
+internalRouter.post('/v2/invoices:batchUpdate', tenantRateLimiter, async (req, res) => {
   const result = await invoiceUpdater.applyBatch(req.body.items)
   res.json(result)
 })
+
+// payments client: treat 429 as retryable using Retry-After
+if (resp.status === 429) throw new RetryableError(resp.headers['retry-after'])`,
        ci: '159 passed, 0 failed (burst test added: 5k in 10s is now throttled)',
      },
      evidence: {
        file: 'billing-api/src/routes/internal.ts',
        lines: '34-38',
        symbol: 'internalRouter.post("/v2/invoices:batchUpdate")',
        grounding: 'Call graph (tenantRateLimiter now in the middleware chain) + staging trace (burst throttled)',
        startLine: 30,
        code: `const internalRouter = Router()

internalRouter.use(authInternal)

internalRouter.post('/v2/invoices:batchUpdate', tenantRateLimiter, async (req, res) => {
  const result = await invoiceUpdater.applyBatch(req.body.items)
  res.json(result)
})`,
        highlight: [34, 34],
        note: 'Staging trace: the same 5,000 update burst now returns 429 with Retry-After.',
      },
    },
  },
  {
    id: 'I5',
    title: 'Invoice line-item writes',
    category: 'Data Access',
    intent:
      'When an invoice changes status, Billing updates its line items one row at a time in a loop. An invoice with 500 line items produces 501 database statements per webhook.',
    why: 'Database fan-out grows linearly with invoice size on every webhook.',
    reviewer: 'marcus',
    evidence: {
      file: 'billing-api/src/services/invoiceUpdater.ts',
      lines: '72-84',
      symbol: 'applyStatus',
      grounding: 'AST (await inside a for-of loop) + query trace (501 statements for a 500-line invoice)',
      startLine: 68,
      code: `async function applyStatus(invoiceId: string, status: InvoiceStatus) {
  const lines = await db.lineItems.findByInvoice(invoiceId)
  for (const line of lines) {
    await db.lineItems.update(line.id, { status })
  }
  await db.invoices.update(invoiceId, { status })
  events.emit('invoice.status_changed', { invoiceId, status })
}`,
      highlight: [70, 72],
      note: 'Query trace: 501 statements for a 500-line invoice. Billing DB write p95 rises by 340ms per event.',
    },
    after: {
      summary:
        'An invoice and all its line items now update in one database transaction. A 500-line invoice takes 2 statements instead of 501.',
      commit: {
        sha: '3e1b7c9',
        message: 'perf(billing): handle line-item writes as the reviewer described',
        files: 'billing-api/src/services/invoiceUpdater.ts',
        diff: `-  const lines = await db.lineItems.findByInvoice(invoiceId)
-  for (const line of lines) {
-    await db.lineItems.update(line.id, { status })
-  }
-  await db.invoices.update(invoiceId, { status })
+  await db.transaction(async (tx) => {
+    await tx.lineItems.updateWhere({ invoiceId }, { status })
+    await tx.invoices.update(invoiceId, { status })
+  })`,
        ci: '161 passed, 0 failed (statement-count test: 501 down to 2)',
      },
      evidence: {
        file: 'billing-api/src/services/invoiceUpdater.ts',
        lines: '68-76',
        symbol: 'applyStatus',
        grounding: 'AST (single transaction, no loop) + query trace (2 statements for a 500-line invoice)',
        startLine: 68,
        code: `async function applyStatus(invoiceId: string, status: InvoiceStatus) {
  await db.transaction(async (tx) => {
    await tx.lineItems.updateWhere({ invoiceId }, { status })
    await tx.invoices.update(invoiceId, { status })
  })
  events.emit('invoice.status_changed', { invoiceId, status })
}`,
        highlight: [69, 72],
        note: 'Query trace: 2 statements for a 500-line invoice.',
      },
    },
  },
]

export const intentById = (id: string) => intents.find((i) => i.id === id)

/** What the gate concluded after reading the ticket context and the diff. */
export const coreChanges: { title: string; detail: string; files: string }[] = [
  {
    title: 'New webhook endpoint for provider events',
    detail: 'Validates the provider signature, then handles payment_succeeded and payment_failed.',
    files: 'src/webhooks/webhook_handler.ts, signature.ts',
  },
  {
    title: 'Invoice status now follows payment events',
    detail: 'Payments updates the matching invoice through the Billing batch endpoint and emits invoice.status_changed.',
    files: 'src/billing/invoice_status.ts, client.ts',
  },
  {
    title: 'New internal batch route in Billing',
    detail: 'A service-to-service route that applies many invoice updates in one call.',
    files: 'billing-api/src/routes/internal.ts',
  },
  {
    title: 'Billing writes line items per invoice',
    detail: 'The updater now fans out to every line item when a status changes.',
    files: 'billing-api/src/services/invoiceUpdater.ts',
  },
]

export const contextSources = ['Jira PAY-412', 'Code graph', 'Diff of 14 files', 'Similar past changes']
