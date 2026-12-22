import { describe, it, expect } from 'vitest';
import { SortDirection } from '@/types/common/QueryBuilder';
import { toEventSortParams } from './eventSort';

describe('toEventSortParams', () => {
	it('maps the first sort to sort/order', () => {
		expect(toEventSortParams([{ field: 'event_name', direction: SortDirection.ASC }])).toEqual({ sort: 'event_name', order: 'asc' });
		expect(toEventSortParams([{ field: 'timestamp', direction: SortDirection.DESC }])).toEqual({ sort: 'timestamp', order: 'desc' });
	});

	it('sends only one sort, because GET /events takes a single field', () => {
		expect(
			toEventSortParams([
				{ field: 'timestamp', direction: SortDirection.ASC },
				{ field: 'event_name', direction: SortDirection.DESC },
			]),
		).toEqual({ sort: 'timestamp', order: 'asc' });
	});

	it('drops fields the backend rejects instead of sending a request that 400s', () => {
		expect(toEventSortParams([{ field: 'updated_at', direction: SortDirection.DESC }])).toEqual({});
		expect(
			toEventSortParams([
				{ field: 'created_at', direction: SortDirection.DESC },
				{ field: 'event_name', direction: SortDirection.DESC },
			]),
		).toEqual({ sort: 'event_name', order: 'desc' });
	});

	it('leaves sort out when none is selected, so the backend default applies', () => {
		expect(toEventSortParams([])).toEqual({});
	});
});
