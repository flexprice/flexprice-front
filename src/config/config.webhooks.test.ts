import { describe, it, expect, vi } from 'vitest';
import { Svix } from 'svix';
import { resolveWebhookProvider, resolveWebhookServerUrl, WEBHOOK_PROVIDER } from './config';

describe('resolveWebhookProvider', () => {
	it('returns Svix when provider is unset and svixUrl is empty', () => {
		expect(resolveWebhookProvider(undefined, '')).toBe(WEBHOOK_PROVIDER.Svix);
		expect(resolveWebhookProvider('', undefined)).toBe(WEBHOOK_PROVIDER.Svix);
	});

	it('returns Custom when VITE_WEBHOOK_PROVIDER is flexprice', () => {
		expect(resolveWebhookProvider('flexprice', '')).toBe(WEBHOOK_PROVIDER.Custom);
		expect(resolveWebhookProvider('  Flexprice  ', undefined)).toBe(WEBHOOK_PROVIDER.Custom);
	});

	it('returns Custom when VITE_SVIX_URL is set and provider is empty', () => {
		expect(resolveWebhookProvider(undefined, 'https://svix.example.com')).toBe(WEBHOOK_PROVIDER.Custom);
		expect(resolveWebhookProvider('', '  https://svix.example.com  ')).toBe(WEBHOOK_PROVIDER.Custom);
	});

	it('returns Svix when provider is explicitly svix even if svixUrl is set', () => {
		expect(resolveWebhookProvider('svix', 'https://svix.example.com')).toBe(WEBHOOK_PROVIDER.Svix);
	});

	it('returns Custom when both flexprice provider and svixUrl are set', () => {
		expect(resolveWebhookProvider('flexprice', 'https://svix.example.com')).toBe(WEBHOOK_PROVIDER.Custom);
	});

	it('returns Svix for unknown provider values when svixUrl is empty', () => {
		expect(resolveWebhookProvider('other', '')).toBe(WEBHOOK_PROVIDER.Svix);
	});

	it('returns Svix when provider is explicitly svix and svixUrl is empty', () => {
		expect(resolveWebhookProvider('svix', '')).toBe(WEBHOOK_PROVIDER.Svix);
	});
});

describe('resolveWebhookServerUrl', () => {
	it.each([undefined, '', '  ', 'https://app.svix.com/api/us', 'https://app.svix.com/api/eu/', 'https://app.svix.com/login#key=example'])(
		'lets the SDK choose the token region for %s',
		(value) => {
			expect(resolveWebhookServerUrl(value)).toBeUndefined();
		},
	);

	it('preserves self-hosted API origins and path prefixes', () => {
		expect(resolveWebhookServerUrl(' https://hooks.example.com/svix/ ')).toBe('https://hooks.example.com/svix');
		expect(resolveWebhookServerUrl('http://localhost:8071/')).toBe('http://localhost:8071');
	});

	it('preserves an explicit hosted API server', () => {
		expect(resolveWebhookServerUrl('https://api.eu.svix.com')).toBe('https://api.eu.svix.com');
	});
});

describe('Svix endpoint request routing', () => {
	it('sends US portal tokens to the regional API with exactly one API prefix', async () => {
		const fetchRequest = vi.fn<typeof fetch>().mockResolvedValue(
			new Response(JSON.stringify({ data: [], done: true, iterator: null, prevIterator: null }), {
				headers: { 'Content-Type': 'application/json' },
			}),
		);
		const client = new Svix('sk_app_example.us', {
			serverUrl: resolveWebhookServerUrl('https://app.svix.com/api/us'),
			fetch: fetchRequest,
		});
		await client.endpoint.list('tenant_env', { limit: 20 });
		expect(String(fetchRequest.mock.calls[0]?.[0])).toBe('https://api.us.svix.com/api/v1/app/tenant_env/endpoint?limit=20');
	});
});
