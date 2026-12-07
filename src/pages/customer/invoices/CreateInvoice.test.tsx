import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { createInstance } from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import billingEn from '@/i18n/locales/en/billing.json';
import commonEn from '@/i18n/locales/en/common.json';

const { createInvoice, navigate, updateBreadcrumb } = vi.hoisted(() => ({
	createInvoice: vi.fn(),
	navigate: vi.fn(),
	updateBreadcrumb: vi.fn(),
}));

vi.mock('@/api/InvoiceApi', () => ({ default: { createInvoice } }));
vi.mock('@/api/CustomerApi', () => ({
	default: { getCustomerById: vi.fn().mockResolvedValue({ id: 'cust_1', name: 'Acme' }) },
}));
vi.mock('@/api/TaxApi', () => ({ default: { listTaxAssociations: vi.fn().mockResolvedValue({ items: [] }) } }));
vi.mock('@/hooks/useUser', () => ({ default: () => ({ user: undefined }) }));
vi.mock('@/hooks/useCurrencyOptions', () => ({ default: () => [{ label: 'USD', value: 'usd' }] }));
vi.mock('@/store/useBreadcrumbsStore', () => ({ useBreadcrumbsStore: () => ({ updateBreadcrumb }) }));
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));
vi.mock('react-router', async (importOriginal) => ({
	...(await importOriginal<typeof import('react-router')>()),
	useParams: () => ({ customerId: 'cust_1' }),
	useNavigate: () => navigate,
}));
vi.mock('@/components/molecules/InvoiceTaxAssociationTable/InvoiceTaxAssociationTable', () => ({ default: () => null }));
vi.mock('@/components/organisms/PlanForm/SetupChargesSection', () => ({ AddChargesButton: () => null }));
vi.mock('@/components/atoms', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/components/atoms')>()),
	// Exercise the form's date/payload wiring; the shared picker owns calendar and timezone behavior.
	DateTimePicker: ({ title, date, setDate }: { title?: string; date?: Date; setDate: (date?: Date) => void }) => (
		<input
			aria-label={title}
			value={date?.toISOString() ?? ''}
			onChange={(e) => setDate(e.target.value ? new Date(e.target.value) : undefined)}
		/>
	),
}));

import CreateInvoicePage from './CreateInvoice';

const i18n = createInstance();
beforeAll(async () => {
	await i18n.use(initReactI18next).init({
		lng: 'en',
		fallbackLng: 'en',
		ns: ['billing', 'common'],
		defaultNS: 'billing',
		resources: { en: { billing: billingEn, common: commonEn } },
		interpolation: { escapeValue: false },
	});
});

beforeEach(() => {
	createInvoice.mockReset().mockResolvedValue({ id: 'inv_1' });
	navigate.mockReset();
});

async function renderInvoice() {
	const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
	render(
		<QueryClientProvider client={client}>
			<I18nextProvider i18n={i18n}>
				<MemoryRouter>
					<CreateInvoicePage />
				</MemoryRouter>
			</I18nextProvider>
		</QueryClientProvider>,
	);
	const user = userEvent.setup();
	await user.type(await screen.findByPlaceholderText('Enter item name'), 'Consulting');
	await user.clear(screen.getAllByPlaceholderText('0.00')[0]);
	await user.type(screen.getAllByPlaceholderText('0.00')[0], '25');
	return user;
}

async function submitInvoice(user: ReturnType<typeof userEvent.setup>) {
	await user.click(screen.getByRole('button', { name: /^Create Invoice$/ }));
	await waitFor(() => expect(createInvoice).toHaveBeenCalledTimes(1));
	return createInvoice.mock.calls[0][0];
}

describe('CreateInvoice due date', () => {
	it('sends the selected due date as an ISO timestamp independently of the issue date', async () => {
		const user = await renderInvoice();
		fireEvent.change(screen.getByLabelText('Issue Date'), { target: { value: '2026-12-01T09:00:00+05:30' } });
		fireEvent.change(screen.getByLabelText('Due Date'), { target: { value: '2026-12-31T17:30:00+05:30' } });
		const payload = await submitInvoice(user);
		expect(payload).toMatchObject({
			customer_id: 'cust_1',
			issue_date: '2026-12-01T03:30:00.000Z',
			due_date: '2026-12-31T12:00:00.000Z',
			total: 25,
		});
	});

	it('omits due_date when the optional field is left empty', async () => {
		const user = await renderInvoice();
		expect(screen.getByLabelText('Due Date')).toHaveValue('');
		expect(await submitInvoice(user)).not.toHaveProperty('due_date');
	});

	it('omits due_date when a selected date is cleared', async () => {
		const user = await renderInvoice();
		fireEvent.change(screen.getByLabelText('Due Date'), { target: { value: '2026-12-31T12:00:00Z' } });
		fireEvent.change(screen.getByLabelText('Due Date'), { target: { value: '' } });
		expect(await submitInvoice(user)).not.toHaveProperty('due_date');
	});
});
