import { SortDirection } from '@/types/common/QueryBuilder';
import { TypedBackendSort } from '@/types/formatters/QueryBuilder';
import { EventSortField, GetEventsPayload } from '@/types/dto/Events';

/** The fields GET /events can sort by; anything else is rejected by the backend. */
export const EVENT_SORT_FIELDS: readonly EventSortField[] = ['timestamp', 'event_name'];

const isEventSortField = (field: string): field is EventSortField => (EVENT_SORT_FIELDS as readonly string[]).includes(field);

/**
 * Turns the query builder's sorts into the `sort` / `order` params of GET /events.
 *
 * The endpoint sorts by a single field, so only the first valid sort is sent; with none, the
 * params are left out and the backend's default (timestamp, newest first) applies.
 */
export const toEventSortParams = (sorts: TypedBackendSort[]): Pick<GetEventsPayload, 'sort' | 'order'> => {
	const sort = sorts.find((s) => isEventSortField(s.field));
	if (!sort || !isEventSortField(sort.field)) return {};
	return {
		sort: sort.field,
		order: sort.direction === SortDirection.ASC ? 'asc' : 'desc',
	};
};
