import { createClient } from '@/lib/supabase/server';
import type { QueryResult } from '@/types/action';
import { ContentType, NewsItem } from '../types';

function publishedNewsQuery(supabase: Awaited<ReturnType<typeof createClient>>) {
    return supabase
        .from('news')
        .select('*, content_type:content_types(label)')
        .eq('is_archived', false)
        .eq('is_published', true);
}

async function GetContentTypes(): Promise<QueryResult<ContentType[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase.from('content_types').select('*').order('label', { ascending: true });

    if (error) {
        console.error('Error fetching content types:', error.message);
        return { success: false, data: [] };
    }

    return { success: true, data: (data ?? []) as ContentType[] };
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
        return { success: false, data: [] };
    }

    const results = data ? [data] : [];
    return { success: true, data: results as NewsItem[] };
}

async function GetNews(limit?: number): Promise<QueryResult<NewsItem[]>> {
    const supabase = await createClient();

    let query = publishedNewsQuery(supabase).order('created_at', { ascending: false });
    if (limit) query = query.limit(limit);
    const { data, error } = await query;

    if (error) {
        console.error('Error fetching news:', error.message);
        return { success: false, data: [] };
    }

    return { success: true, data: (data ?? []) as NewsItem[] };
}

/** A single published dispatch, used by the full-detail page. */
export async function GetNewsBySlug(slug: string): Promise<QueryResult<NewsItem | null>> {
    const supabase = await createClient();
    const normalized = slug
        .split('/')
        .map((segment) => segment.trim())
        .filter(Boolean)
        .join('/');

    const { data, error } = await publishedNewsQuery(supabase).eq('slug', normalized).maybeSingle();

    if (error) {
        console.error('Error fetching news article:', error.message);
        return { success: false, data: null };
    }

    if (data) {
        return { success: true, data: data as NewsItem };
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
        return { success: false, data: null };
    }

    return {
        success: true,
        data: loose && loose.length === 1 ? (loose[0] as NewsItem) : null,
    };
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
        return { success: false, data: [] };
    }

    const rows = (data ?? []) as NewsItem[];
    const preferred = contentTypeId
        ? rows.filter((row) => row.content_type_id === contentTypeId)
        : [];
    const preferredIds = new Set(preferred.map((row) => row.id));
    const rest = rows.filter((row) => !preferredIds.has(row.id));

    return { success: true, data: [...preferred, ...rest].slice(0, limit) };
}

/** `newsLimit` caps the news list for callers that only show the latest few. */
export async function getBulletinPageData({ newsLimit }: { newsLimit?: number } = {}) {
    const [contentTypeResult, featuredNewsResult, newsResult] = await Promise.all([
        GetContentTypes(),
        GetFeaturedNews(),
        GetNews(newsLimit),
    ]);

    return {
        contentTypes: contentTypeResult.success ? contentTypeResult.data : [],
        featuredNews: featuredNewsResult.success ? featuredNewsResult.data : [],
        news: newsResult.success ? newsResult.data : [],
    };
}
