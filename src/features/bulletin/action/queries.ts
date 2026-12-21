import { createClient } from '@/lib/supabase/server';
import { unwrapQueryResult, type QueryResult } from '@/types/action';
import type { ContentType, NewsItem } from '../types';
import {
    LISTING_PAGE_SIZE,
    parsePageNumber,
    postgrestContains,
    postgrestOr,
} from '@/utils/listing';

const NEWS_LIST_SELECT =
    'id, title, description, image_url, image_alt, slug, content_type_id, is_published, is_featured, created_at, updated_at, content_type:content_types(label)';
const NEWS_DETAIL_SELECT =
    'id, title, description, content, image_url, image_alt, slug, content_type_id, is_published, is_featured, created_at, updated_at, content_type:content_types(label)';

export type BulletinSortOrder = 'latest' | 'oldest' | 'alphabetical';

export interface BulletinListingOptions {
    search?: string;
    contentTypeId?: string;
    sort?: BulletinSortOrder;
    page?: number;
}

export interface BulletinListingPage {
    items: NewsItem[];
    total: number;
    page: number;
    pageCount: number;
}

interface RawNewsRow {
    id: string;
    title: string;
    description: string;
    content?: string | null;
    image_url: string;
    image_alt: string;
    slug: string;
    content_type_id: string | null;
    is_published: boolean;
    is_featured: boolean;
    created_at: string;
    updated_at: string | null;
    content_type: { label: string } | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
    return value === null || typeof value === 'string';
}

function isRawNewsRow(value: unknown): value is RawNewsRow {
    const contentType = isRecord(value) ? value.content_type : null;
    if (
        !isRecord(value) ||
        typeof value.id !== 'string' ||
        typeof value.title !== 'string' ||
        typeof value.description !== 'string' ||
        (value.content !== undefined && !isNullableString(value.content)) ||
        typeof value.image_url !== 'string' ||
        typeof value.image_alt !== 'string' ||
        typeof value.slug !== 'string' ||
        !isNullableString(value.content_type_id) ||
        typeof value.is_published !== 'boolean' ||
        typeof value.is_featured !== 'boolean' ||
        typeof value.created_at !== 'string' ||
        !isNullableString(value.updated_at) ||
        (value.content_type !== null &&
            (!isRecord(contentType) || typeof contentType.label !== 'string'))
    ) {
        return false;
    }
    return true;
}

function toNewsItem(value: unknown): NewsItem {
    if (!isRawNewsRow(value)) {
        throw new Error('Invalid news data returned by Supabase.');
    }

    return {
        id: value.id,
        title: value.title,
        description: value.description,
        content: value.content ?? null,
        image_url: value.image_url,
        image_alt: value.image_alt,
        slug: value.slug,
        content_type_id: value.content_type_id,
        is_published: value.is_published,
        is_featured: value.is_featured,
        created_at: value.created_at,
        updated_at: value.updated_at,
        content_type: value.content_type,
    };
}

function toNewsItems(value: unknown): NewsItem[] {
    if (!Array.isArray(value)) {
        throw new Error('Invalid news list returned by Supabase.');
    }
    return value.map(toNewsItem);
}

function toContentTypes(value: unknown): ContentType[] {
    if (!Array.isArray(value)) {
        throw new Error('Invalid content types returned by Supabase.');
    }
    return value.map((row): ContentType => {
        if (
            !isRecord(row) ||
            typeof row.id !== 'string' ||
            typeof row.slug !== 'string' ||
            typeof row.label !== 'string'
        ) {
            throw new Error('Invalid content type data returned by Supabase.');
        }
        return { id: row.id, slug: row.slug, label: row.label };
    });
}

function publishedNewsQuery(
    supabase: Awaited<ReturnType<typeof createClient>>,
    includeContent = false,
    countExact = false,
) {
    return supabase
        .from('news')
        .select(
            includeContent ? NEWS_DETAIL_SELECT : NEWS_LIST_SELECT,
            countExact ? { count: 'exact' } : undefined,
        )
        .eq('is_archived', false)
        .eq('is_published', true);
}

export async function GetContentTypes(): Promise<QueryResult<ContentType[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('content_types')
        .select('id, slug, label')
        .order('label', { ascending: true });

    if (error) {
        console.error('Error fetching content types:', error.message);
        return { success: false, error };
    }

    return { success: true, data: toContentTypes(data) };
}

async function GetFeaturedNews(): Promise<QueryResult<NewsItem[]>> {
    const supabase = await createClient();

    const { data, error } = await publishedNewsQuery(supabase)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error('Error fetching featured news:', error.message);
        return { success: false, error };
    }

    return { success: true, data: data ? [toNewsItem(data)] : [] };
}

async function GetNews(limit?: number): Promise<QueryResult<NewsItem[]>> {
    const supabase = await createClient();

    let query = publishedNewsQuery(supabase).order('created_at', { ascending: false });
    query = query.limit(limit ?? LISTING_PAGE_SIZE);
    const { data, error } = await query;

    if (error) {
        console.error('Error fetching news:', error.message);
        return { success: false, error };
    }

    return { success: true, data: toNewsItems(data) };
}

/** A single published dispatch, used by the full-detail page. */
export async function GetNewsBySlug(slug: string): Promise<QueryResult<NewsItem | null>> {
    const supabase = await createClient();
    const normalized = slug
        .split('/')
        .map((segment) => segment.trim())
        .filter(Boolean)
        .join('/');

    const { data, error } = await publishedNewsQuery(supabase, true).eq('slug', normalized).maybeSingle();

    if (error) {
        console.error('Error fetching news article:', error.message);
        return { success: false, error };
    }

    if (data) {
        return { success: true, data: toNewsItem(data) };
    }

    // Legacy rows saved with stray whitespace/line breaks in the slug still
    // resolve from their final path segment.
    const tail = normalized.split('/').pop();
    if (!tail) {
        return { success: true, data: null };
    }

    const { data: loose, error: looseError } = await publishedNewsQuery(supabase)
        .like('slug', `%${tail}`)
        .limit(2);

    if (looseError) {
        console.error('Error fetching news article:', looseError.message);
        return { success: false, error: looseError };
    }

    const candidates = toNewsItems(loose);
    return { success: true, data: candidates.length === 1 ? candidates[0] : null };
}

/**
 * The sidebar list for a dispatch: same-desk entries first, then the latest
 * from the rest of the bulletin.
 */
export async function GetMoreDispatches({
    excludeId,
    contentTypeId,
    limit = 4,
}: {
    excludeId: string;
    contentTypeId?: string;
    limit?: number;
}): Promise<QueryResult<NewsItem[]>> {
    const supabase = await createClient();

    const { data, error } = await publishedNewsQuery(supabase)
        .neq('id', excludeId)
        .order('created_at', { ascending: false })
        .limit(limit * 2);

    if (error) {
        console.error('Error fetching more dispatches:', error.message);
        return { success: false, error };
    }

    const rows = toNewsItems(data);
    const preferred = contentTypeId
        ? rows.filter((row) => row.content_type_id === contentTypeId)
        : [];
    const preferredIds = new Set(preferred.map((row) => row.id));
    const rest = rows.filter((row) => !preferredIds.has(row.id));

    return { success: true, data: [...preferred, ...rest].slice(0, limit) };
}

export async function getBulletinListingPage(
    options: BulletinListingOptions = {},
): Promise<QueryResult<BulletinListingPage>> {
    const supabase = await createClient();
    const search = (options.search ?? '').trim().slice(0, 100);
    let matchingContentTypeIds: string[] = [];

    if (search) {
        const { data: contentTypes, error: contentTypesError } = await supabase
            .from('content_types')
            .select('id')
            .ilike('label', `%${search}%`);
        if (contentTypesError) {
            console.error('Error finding bulletin search categories:', contentTypesError.message);
            return { success: false, error: contentTypesError };
        }
        matchingContentTypeIds = (contentTypes as Array<{ id: string }>).map((row) => row.id);
    }

    const pageSize = LISTING_PAGE_SIZE;
    const requestedPage = parsePageNumber(String(options.page ?? 1));
    const queryPage = (page: number) => {
        let query = publishedNewsQuery(supabase, false, true);
        if (options.contentTypeId) query = query.eq('content_type_id', options.contentTypeId);

        if (search) {
            const clauses = ['title', 'description', 'content'].map((field) =>
                postgrestContains(field, search),
            );
            for (const id of matchingContentTypeIds) clauses.push(`content_type_id.eq.${id}`);
            query = query.or(postgrestOr(clauses));
        }

        query = options.sort === 'alphabetical'
            ? query.order('title', { ascending: true }).order('id', { ascending: true })
            : query
                .order('created_at', { ascending: options.sort === 'oldest' })
                .order('id', { ascending: true });
        return query.range((page - 1) * pageSize, page * pageSize - 1);
    };

    const initialPage = await queryPage(requestedPage);
    if (initialPage.error) {
        console.error('Error fetching bulletin listing page:', initialPage.error.message);
        return { success: false, error: initialPage.error };
    }
    if (initialPage.count === null) {
        return { success: false, error: { message: 'Bulletin listing count was not returned.' } };
    }

    const total = initialPage.count;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, pageCount);
    let data = initialPage.data;
    if (page !== requestedPage) {
        const clampedPage = await queryPage(page);
        if (clampedPage.error) {
            console.error('Error fetching clamped bulletin listing page:', clampedPage.error.message);
            return { success: false, error: clampedPage.error };
        }
        data = clampedPage.data;
    }

    return {
        success: true,
        data: { items: toNewsItems(data), total, page, pageCount },
    };
}

/** `newsLimit` caps the news list for callers that only show the latest few. */
export async function getBulletinPageData({ newsLimit }: { newsLimit?: number } = {}) {
    const [contentTypeResult, featuredNewsResult, newsResult] = await Promise.all([
        GetContentTypes(),
        GetFeaturedNews(),
        GetNews(newsLimit),
    ]);

    return {
        contentTypes: unwrapQueryResult(contentTypeResult),
        featuredNews: unwrapQueryResult(featuredNewsResult),
        news: unwrapQueryResult(newsResult),
    };
}
