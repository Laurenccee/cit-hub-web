import { createClient } from '@/lib/supabase/server';
import { unwrapQueryResult, type QueryResult } from '@/types/action';
import type { DeskCheckin, DeskStudent, EventAttendance, EventCategory, EventItem } from '../types';
import { attendeeRowsQuery, toDeskStudent } from './attendee';
import {
    LISTING_PAGE_SIZE,
    parsePageNumber,
    postgrestContains,
    postgrestOr,
} from '@/utils/listing';
import { getEventDateBounds } from '../lib/date-range';

const RECENT_CHECKIN_LIMIT = 5;
const EVENT_LISTING_PAGE_SIZE = LISTING_PAGE_SIZE;
const EVENT_TICKER_LIMIT = 8;

export type EventListingTab = 'all' | 'upcoming' | 'week' | 'month';

export interface EventListingOptions {
    search?: string;
    tab?: EventListingTab;
    page?: number;
}

export interface EventListingPage {
    items: EventItem[];
    total: number;
    page: number;
    pageCount: number;
}

interface RawEventRow {
    id: string;
    title: string;
    description: string;
    image_url: string | null;
    image_alt: string | null;
    slug: string;
    category_id: string | null;
    is_published: boolean;
    is_featured: boolean;
    start_date: string;
    end_date: string | null;
    location: string;
    created_at: string;
    updated_at: string | null;
    category: { label: string; color: string | null } | null;
}

interface RawEventAttendanceRow {
    id: string;
    event_id: string;
    check_in: string | null;
    check_out: string | null;
    created_at: string;
}

interface RawDeskCheckinRow extends RawEventAttendanceRow {
      student_id: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
    return value === null || typeof value === 'string';
}

function isRawEventRow(value: unknown): value is RawEventRow {
    const category = isRecord(value) ? value.category : null;
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.title === 'string' &&
        typeof value.description === 'string' &&
        isNullableString(value.image_url) &&
        isNullableString(value.image_alt) &&
        typeof value.slug === 'string' &&
        isNullableString(value.category_id) &&
        typeof value.is_published === 'boolean' &&
        typeof value.is_featured === 'boolean' &&
        typeof value.start_date === 'string' &&
        isNullableString(value.end_date) &&
        typeof value.location === 'string' &&
        typeof value.created_at === 'string' &&
        isNullableString(value.updated_at) &&
        (value.category === null ||
            (isRecord(category) &&
                typeof category.label === 'string' &&
                isNullableString(category.color)))
    );
}

function toEventItem(value: unknown): EventItem {
    if (!isRawEventRow(value)) {
        throw new Error('Invalid event data returned by Supabase.');
    }

    return {
        id: value.id,
        title: value.title,
        description: value.description,
        image_url: value.image_url,
        image_alt: value.image_alt,
        slug: value.slug,
        category_id: value.category_id,
        is_published: value.is_published,
        is_featured: value.is_featured,
        start_date: value.start_date,
        end_date: value.end_date,
        location: value.location,
        created_at: value.created_at,
        updated_at: value.updated_at,
        category: value.category,
    };
}

function toEventItems(value: unknown): EventItem[] {
    if (!Array.isArray(value)) {
        throw new Error('Invalid event list returned by Supabase.');
    }
    return value.map(toEventItem);
}

function toEventCategories(value: unknown): EventCategory[] {
    if (!Array.isArray(value)) {
        throw new Error('Invalid event categories returned by Supabase.');
    }
    return value.map((row): EventCategory => {
        if (
            !isRecord(row) ||
            typeof row.id !== 'string' ||
            typeof row.label !== 'string' ||
            !isNullableString(row.color)
        ) {
            throw new Error('Invalid event category data returned by Supabase.');
        }
        return { id: row.id, label: row.label, color: row.color };
    });
}

function toEventAttendanceRecords(value: unknown): RawEventAttendanceRow[] {
    if (
        !Array.isArray(value) ||
        !value.every(
            (row): row is RawEventAttendanceRow =>
                isRecord(row) &&
                typeof row.id === 'string' &&
                typeof row.event_id === 'string' &&
                isNullableString(row.check_in) &&
                isNullableString(row.check_out) &&
                typeof row.created_at === 'string',
        )
    ) {
        throw new Error('Invalid event attendance data returned by Supabase.');
    }
    return value;
}

function toDeskCheckinRows(value: unknown): RawDeskCheckinRow[] {
    if (
        !Array.isArray(value) ||
        !value.every(
            (row): row is RawDeskCheckinRow =>
                isRecord(row) &&
                typeof row.id === 'string' &&
                typeof row.event_id === 'string' &&
                isNullableString(row.check_in) &&
                isNullableString(row.check_out) &&
                isNullableString(row.student_id) &&
                typeof row.created_at === 'string',
        )
    ) {
        throw new Error('Invalid desk check-in data returned by Supabase.');
    }
    return value;
}

function publishedEventsQuery(
    supabase: Awaited<ReturnType<typeof createClient>>,
    countExact = false,
) {
    return supabase
        .from('events')
        .select(
            'id, title, description, image_url, image_alt, slug, category_id, is_published, is_featured, start_date, end_date, location, created_at, updated_at, category:event_categories(label, color)',
            countExact ? { count: 'exact' } : undefined,
        )
        .eq('is_archived', false)
        .eq('is_published', true);
}

/**
 * Fetches published events as two buckets — upcoming (soonest first) and
 * past (most recent first) — so past events stay visible in listings
 * instead of being dropped by a start-date cutoff.
 */
export async function GetEventCategories(): Promise<QueryResult<EventCategory[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('event_categories')
        .select('id, label, color')
        .order('label', { ascending: true });

    if (error) {
        console.error('Error fetching event categories:', error.message);
        return { success: false, error };
    }

    return { success: true, data: toEventCategories(data) };
}

async function getEventTickerEvents(): Promise<QueryResult<EventItem[]>> {
    const supabase = await createClient();
    const now = new Date().toISOString();

    const { data: upcoming, error: upcomingError } = await publishedEventsQuery(supabase)
        .gte('start_date', now)
        .order('start_date', { ascending: true })
        .limit(EVENT_TICKER_LIMIT);
    if (upcomingError) {
        console.error('Error fetching upcoming event ticker items:', upcomingError.message);
        return { success: false, error: upcomingError };
    }

    const remaining = EVENT_TICKER_LIMIT - upcoming.length;
    if (remaining === 0) return { success: true, data: toEventItems(upcoming) };

    const { data: past, error: pastError } = await publishedEventsQuery(supabase)
        .lt('start_date', now)
        .order('start_date', { ascending: false })
        .limit(remaining);
    if (pastError) {
        console.error('Error fetching past event ticker items:', pastError.message);
        return { success: false, error: pastError };
    }
    return { success: true, data: [...toEventItems(upcoming), ...toEventItems(past)] };
}

export async function getEventListingPage(
    options: EventListingOptions = {},
): Promise<QueryResult<EventListingPage>> {
    const supabase = await createClient();
    const search = (options.search ?? '').trim().slice(0, 100);
    let matchingCategoryIds: string[] = [];

    if (search) {
        const { data: categories, error: categoriesError } = await supabase
            .from('event_categories')
            .select('id')
            .ilike('label', `%${search}%`);
        if (categoriesError) {
            console.error('Error finding event search categories:', categoriesError.message);
            return { success: false, error: categoriesError };
        }
        matchingCategoryIds = (categories as Array<{ id: string }>).map((row) => row.id);
    }

    const pageSize = EVENT_LISTING_PAGE_SIZE;
    const requestedPage = parsePageNumber(String(options.page ?? 1));
    const now = new Date();
    const bounds = getEventDateBounds(options.tab ?? 'all', now);
    const queryPage = (page: number) => {
        let query = publishedEventsQuery(supabase, true);
        if (bounds?.from) query = query.gte('start_date', bounds.from);
        if (bounds?.until) query = query.lt('start_date', bounds.until);
        if (search) {
            const clauses = ['title', 'description', 'location'].map((field) =>
                postgrestContains(field, search),
            );
            for (const id of matchingCategoryIds) clauses.push(`category_id.eq.${id}`);
            query = query.or(postgrestOr(clauses));
        }
        query = query
            .order('start_date', { ascending: true })
            .order('id', { ascending: true });
        return query.range((page - 1) * pageSize, page * pageSize - 1);
    };

    const initialPage = await queryPage(requestedPage);
    if (initialPage.error) {
        console.error('Error fetching event listing page:', initialPage.error.message);
        return { success: false, error: initialPage.error };
    }
    if (initialPage.count === null) {
        return { success: false, error: { message: 'Event listing count was not returned.' } };
    }

    const total = initialPage.count;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pageCount);
    let data = initialPage.data;
    if (page !== requestedPage) {
        const clampedPage = await queryPage(page);
        if (clampedPage.error) {
            console.error('Error fetching clamped event listing page:', clampedPage.error.message);
            return { success: false, error: clampedPage.error };
        }
        data = clampedPage.data;
    }

    return {
        success: true,
        data: { items: toEventItems(data), total, page, pageCount },
    };
}

/** The next published events that have not started yet, soonest first. */
export async function GetUpcomingEvents(limit: number): Promise<QueryResult<EventItem[]>> {
    const supabase = await createClient();

    const { data, error } = await publishedEventsQuery(supabase)
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(limit);

    if (error) {
        console.error('Error fetching upcoming events:', error.message);
        return { success: false, error };
    }

    return { success: true, data: toEventItems(data) };
}

const RELATED_EVENT_LIMIT = 3;

/**
 * Up to three other published events in the same category, upcoming first
 * (soonest first) then past (most recent first) — fetched with small limited
 * queries instead of loading the whole catalogue.
 */
export async function GetRelatedEvents(event: Pick<EventItem, 'id' | 'category_id'>): Promise<QueryResult<EventItem[]>> {
    const supabase = await createClient();
    const now = new Date().toISOString();

    const related = () => {
        const query = publishedEventsQuery(supabase).neq('id', event.id).limit(RELATED_EVENT_LIMIT);
        return event.category_id == null ? query.is('category_id', null) : query.eq('category_id', event.category_id);
    };

    const [upcomingRes, pastRes] = await Promise.all([
        related().gte('start_date', now).order('start_date', { ascending: true }),
        related().lt('start_date', now).order('start_date', { ascending: false }),
    ]);

    if (upcomingRes.error) {
        console.error('Error fetching related events:', upcomingRes.error.message);
        if (pastRes.error) console.error('Error fetching related events:', pastRes.error.message);
        return { success: false, error: upcomingRes.error };
    }
    if (pastRes.error) {
        console.error('Error fetching related events:', pastRes.error.message);
        return { success: false, error: pastRes.error };
    }

    const events = [...toEventItems(upcomingRes.data), ...toEventItems(pastRes.data)];
    return { success: true, data: events.slice(0, RELATED_EVENT_LIMIT) };
}

/**
 * The hero spotlight: the currently-live event when one is running
 * (started, not yet ended), otherwise the next upcoming featured event,
 * otherwise the next upcoming event.
 */
async function GetFeaturedEvent(): Promise<QueryResult<EventItem | null>> {
    const supabase = await createClient();
    const now = new Date().toISOString();

    const { data, error } = await publishedEventsQuery(supabase)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order('is_featured', { ascending: false })
        .order('start_date', { ascending: true })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error('Error fetching featured event:', error.message);
        return { success: false, error };
    }

    return { success: true, data: data ? toEventItem(data) : null };
}

export async function GetEventBySlug(slug: string): Promise<QueryResult<EventItem | null>> {
    const supabase = await createClient();

    const { data, error } = await publishedEventsQuery(supabase).eq('slug', slug).maybeSingle();

    if (error) {
        console.error('Error fetching event by slug:', error.message);
        return { success: false, error };
    }

    return { success: true, data: data ? toEventItem(data) : null };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GetEventByIdOrSlug(value: string): Promise<QueryResult<EventItem | null>> {
    const supabase = await createClient();

    if (UUID_RE.test(value)) {
        const { data, error } = await publishedEventsQuery(supabase).eq('id', value).maybeSingle();

        if (error) {
            console.error('Error fetching event by id:', error.message);
            return { success: false, error };
        }
        if (data) {
            return { success: true, data: toEventItem(data) };
        }
    }

    return GetEventBySlug(value);
}

export async function GetEventAttendance(eventId: string): Promise<EventAttendance> {
    const supabase = await createClient();

    const [presentRes, departedRes, totalRes, recentRes] = await Promise.all([
        supabase
            .from('event_attendance')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .not('check_in', 'is', null)
            .is('check_out', null),
        supabase
            .from('event_attendance')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .not('check_out', 'is', null),
        supabase
            .from('event_attendance')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .not('check_in', 'is', null),
        supabase
            .from('event_attendance')
            .select('id, event_id, check_in, check_out, created_at')
            .eq('event_id', eventId)
            .order('created_at', { ascending: false })
            .limit(RECENT_CHECKIN_LIMIT),
    ]);

    const countError = presentRes.error ?? departedRes.error ?? totalRes.error;
    if (countError) {
        console.error('Error fetching event attendance counts:', countError.message);
        throw new Error('Could not fetch event attendance totals.');
    }

    if (recentRes.error) {
        console.error('Error fetching event attendance:', recentRes.error.message);
        throw new Error('Could not fetch recent event attendance records.');
    }

    if (presentRes.count === null || departedRes.count === null || totalRes.count === null) {
        throw new Error('Could not fetch exact event attendance totals.');
    }

    return {
        present: presentRes.count,
        departed: departedRes.count,
        total: totalRes.count,
        recent: toEventAttendanceRecords(recentRes.data),
    };
}

export async function GetDeskCheckins(eventId: string, limit = 50): Promise<QueryResult<DeskCheckin[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('event_attendance')
        .select('id, event_id, check_in, check_out, student_id, created_at')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching desk check-ins:', error.message);
        return { success: false, error };
    }

    const rows = toDeskCheckinRows(data);
    const studentIds = Array.from(new Set(rows.map((row) => row.student_id).filter((id): id is string => Boolean(id))));

    let studentsById = new Map<string, DeskStudent>();
    if (studentIds.length > 0) {
        const { createAdminClient } = await import('@/lib/supabase/admin');
        const admin = createAdminClient();
        const { data: students, error: studentsError } = await attendeeRowsQuery(admin, studentIds);

        if (studentsError) {
            console.error('Error fetching check-in students:', studentsError.message);
            return { success: false, error: studentsError };
        }
        studentsById = new Map(
            students.map((studentRow) => {
                const student = toDeskStudent(studentRow);
                return [student.id, student];
            }),
        );
    }

    return {
        success: true,
        data: rows.map((row) => ({
            ...row,
            student: row.student_id ? (studentsById.get(row.student_id) ?? null) : null,
        })),
    };
}

export async function getEventsPageData(options: EventListingOptions = {}) {
    const [categoryResult, featuredResult, listingResult, tickerResult] = await Promise.all([
        GetEventCategories(),
        GetFeaturedEvent(),
        getEventListingPage(options),
        getEventTickerEvents(),
    ]);

    return {
        categories: unwrapQueryResult(categoryResult),
        featuredEvent: unwrapQueryResult(featuredResult),
        listing: unwrapQueryResult(listingResult),
        tickerEvents: unwrapQueryResult(tickerResult),
    };
}

