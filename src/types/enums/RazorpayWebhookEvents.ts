/**
 * Razorpay webhook events Flexprice processes. Keep in sync with the backend
 * handler (internal/integration/razorpay/webhook/types.go).
 */
export enum RazorpayWebhookEvents {
	// Payment events
	PAYMENT_CAPTURED = 'payment.captured',
	PAYMENT_FAILED = 'payment.failed',

	// Payment link events (https://razorpay.com/docs/webhooks/payment-links/)
	// Note: Razorpay has no payment_link.failed event; failed link payments use PAYMENT_FAILED
	PAYMENT_LINK_PAID = 'payment_link.paid',
	PAYMENT_LINK_EXPIRED = 'payment_link.expired',
	PAYMENT_LINK_CANCELLED = 'payment_link.cancelled',

	// Refund events, for credit notes refunded back to source
	REFUND_CREATED = 'refund.created',
	REFUND_PROCESSED = 'refund.processed',
	REFUND_FAILED = 'refund.failed',

	// Mandate (card, UPI, eNACH) events
	TOKEN_CONFIRMED = 'token.confirmed',
	TOKEN_REJECTED = 'token.rejected',
	TOKEN_CANCELLED = 'token.cancelled',
	INVOICE_EXPIRED = 'invoice.expired',
}

/**
 * Helper function to get default webhook events
 * @returns Array of default Razorpay webhook events
 */
export const getDefaultRazorpayWebhookEvents = (): RazorpayWebhookEvents[] => Object.values(RazorpayWebhookEvents);
