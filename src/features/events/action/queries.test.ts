import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createClient: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
    createClient: mocks.createClient,
}));

import {
    getEventListingPage,
    getEventsPageData,
    GetEventAttendance,
    GetRelatedEvents,
} from './queries';

interface MockQuery extends PromiseLike<unknown> {
    eq: (...args: unknown[]) => MockQuery;
    not: (...args: unknown[]) => MockQuery;
    is: (...args: unknown[]) => MockQuery;
    order: (...args: unknown[]) => MockQuery;
    limit: (...args: unknown[]) => MockQuery;
}

interface AttendanceResponse {
    data: unknown;
    count: number | null;
    error: { message: string } | null;
}

function createQuery(response: AttendanceResponse): MockQuery {
    const query: MockQuery = {
        eq: () => query,
        not: () => query,
        is: () => query,
        order: () => query,
        limit: () => query,
        then: (onfulfilled, onrejected) =>
            Promise.resolve(response).then(onfulfilled, onrejected),
    };
    return query;
}

function mockAttendanceQueries(failedCountIndex: number | null) {
    const recent = Array.from({ length: 5 }, (_, index) => ({
        id: `record-${index}`,
        event_id: 'event-1',
        check_in: '2026-12-11T08:00:00.000Z',
        check_out: null,
        created_at: '2026-12-11T08:00:00.000Z',
    }));
    const responses: AttendanceResponse[] = [
        { data: null, count: 12, error: null },
        { data: null, count: 3, error: null },
        { data: null, count: 15, error: null },
        { data: recent, count: null, error: null },
    ];
    if (failedCountIndex !== null) {
        responses[failedCountIndex] = {
            data: null,
            count: null,
            error: { message: 'Count request failed.' },
        };
    }
    let responseIndex = 0;

    mocks.createClient.mockResolvedValue({
        from: () => ({
            select: () => {
                const response = responses[responseIndex];
                if (!response) throw new Error('Unexpected attendance query.');
                responseIndex += 1;
                return createQuery(response);
            },
        }),
    });
}

interface EventResponse {
    data: unknown;
    error: { message: string } | null;
    count?: number | null;
}

interface EventQuery extends PromiseLike<EventResponse> {
    eq: (...args: unknown[]) => EventQuery;
    neq: (...args: unknown[]) => EventQuery;
    is: (...args: unknown[]) => EventQuery;
    gte: (...args: unknown[]) => EventQuery;
    lt: (...args: unknown[]) => EventQuery;
    or: (...args: unknown[]) => EventQuery;
    order: (...args: unknown[]) => EventQuery;
    limit: (...args: unknown[]) => EventQuery;
    range: (...args: unknown[]) => EventQuery;
    maybeSingle: () => EventQuery;
}

function createEventQuery(
    responses: Record<string, EventResponse>,
    rangeCalls: Array<[number, number]> = [],
): EventQuery {
    let bucket = '';
    const query: EventQuery = {
        eq: () => query,
        neq: () => query,
        is: () => query,
        gte: () => {
            bucket = 'upcoming';
            return query;
        },
        lt: () => {
            bucket = 'past';
            return query;
        },
        or: () => {
            bucket = 'featured';
            return query;
        },
        order: () => query,
        limit: () => query,
        range: (start, end) => {
            rangeCalls.push([Number(start), Number(end)]);
            if (!bucket) bucket = 'listing';
            return query;
        },
        maybeSingle: () => query,
        then: (onfulfilled, onrejected) => {
            const response = responses[bucket];
            if (!response) throw new Error(`Unexpected ${bucket || 'unclassified'} event query.`);
            return Promise.resolve(response).then(onfulfilled, onrejected);
        },
    };
    return query;
}

function mockEventPageQueries(failedBucket: 'listing' | 'upcoming' | 'past') {
    const error = { message: `${failedBucket} event query failed.` };
    const responses = {
        listing: {
            data: [],
            error: failedBucket === 'listing' ? error : null,
        },
        upcoming: {
            data: [],
            error: failedBucket === 'upcoming' ? error : null,
        },
        past: {
            data: [],
            error: failedBucket === 'past' ? error : null,
        },
        featured: { data: null, error: null },
    };

    mocks.createClient.mockResolvedValue({
        from: (table: string) => ({
            select: () =>
                table === 'event_categories'
                    ? createQuery({ data: [], count: null, error: null })
                    : createEventQuery(responses),
        }),
    });

    return error;
}

describe('GetEventAttendance', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each([
        { label: 'present', index: 0 },
        { label: 'departed', index: 1 },
        { label: 'total', index: 2 },
    ])('does not use recent rows when the $label count query fails', async ({ index }) => {
        mockAttendanceQueries(index);

        await expect(GetEventAttendance('event-1')).rejects.toThrow(
            'Could not fetch event attendance totals.',
        );
    });

    it('does not return recent rows when the recent attendance query fails', async () => {
        mockAttendanceQueries(3);

        await expect(GetEventAttendance('event-1')).rejects.toThrow(
            'Could not fetch recent event attendance records.',
        );
    });

    it('returns exact totals and maps the selected recent attendance columns', async () => {
        mockAttendanceQueries(null);

        const attendance = await GetEventAttendance('event-1');

        expect(attendance).toMatchObject({
            present: 12,
            departed: 3,
            total: 15,
        });
        expect(attendance.recent[0]).toMatchObject({
            id: 'record-0',
            event_id: 'event-1',
        });
    });
});

describe('event query result handling', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each(['upcoming', 'past'] as const)(
        'preserves a %s query failure instead of returning partial event data',
        async (failedBucket) => {
            const error = { message: `${failedBucket} event query failed.` };
            const responses = {
                upcoming: { data: [], error: failedBucket === 'upcoming' ? error : null },
                past: { data: [], error: failedBucket === 'past' ? error : null },
            };
            mocks.createClient.mockResolvedValue({
                from: () => ({ select: () => createEventQuery(responses) }),
            });

            const result = await GetRelatedEvents({ id: 'event-1', category_id: 'category-1' });

            expect(result).toEqual({ success: false, error });
        },
    );

    it.each(['upcoming', 'past'] as const)(
        'rejects the events page data when the %s ticker bucket fails',
        async (failedBucket) => {
            const error = mockEventPageQueries(failedBucket);

            await expect(getEventsPageData()).rejects.toThrow(error.message);
        },
    );

    it('rejects the events page data when its bounded listing query fails', async () => {
        const error = mockEventPageQueries('listing');

        await expect(getEventsPageData()).rejects.toThrow(error.message);
    });

    it('uses a bounded stable range and exact count for the selected page', async () => {
        const ranges: Array<[number, number]> = [];
        mocks.createClient.mockResolvedValue({
            from: () => ({
                select: () =>
                    createEventQuery(
                        {
                            listing: { data: [], count: 40, error: null },
                        },
                        ranges,
                    ),
            }),
        });

        const result = await getEventListingPage({ page: 3 });

        expect(result).toMatchObject({
            success: true,
            data: { total: 40, page: 3, pageCount: 7, items: [] },
        });
        expect(ranges).toEqual([[12, 17]]);
    });
});
