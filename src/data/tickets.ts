export const ticket = {
  key: 'PAY-412',
  title: 'Ingest payment-provider webhooks and update invoice status',
  reporter: 'Dana Whitfield (Product)',
  body: [
    'When the payment provider notifies us about a payment, we should update the matching invoice in Billing so that customers see an accurate invoice status.',
    'Handle payment_succeeded and payment_failed events. Emit invoice.status_changed so downstream services stay in sync.',
  ],
  acceptance: [
    'Webhook endpoint validates the provider signature',
    'Invoice status reflects the latest payment outcome',
    'invoice.status_changed event is emitted',
  ],
}
