import { getCurrentUserProfile } from '@/lib/supabase/current-user';
import { createClient } from '@/lib/supabase/server';
import { unwrapQueryResult, type QueryResult } from '@/types/action';
import type { Designation, EducationEntry, Personnel, Rank, SocialMedia } from '../types';

type Client = Awaited<ReturnType<typeof createClient>>;
type Relation<T> = T | T[] | null;
type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

interface PersonnelRow {
    id: string;
    first_name: string;
    last_name: string;
    office: string;
    employee_id: string;
    contact_number: string;
    social_media: Json;
    education: Json;
    profile_picture_url: string | null;
    rank_id: string;
    designation_id: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    ranks: Relation<Rank>;
    designations: Relation<Designation>;
}

function firstRelation<T>(value: Relation<T>): T | null {
    return Array.isArray(value) ? value[0] ?? null : value;
}

const PERSONNEL_SELECT = `
    *,
    ranks ( id, name ),
    designations ( id, name )
`;

function personnelQuery(supabase: Client) {
    return supabase.from('personnel').select(PERSONNEL_SELECT);
}

function asJsonObject(value: Json): { [key: string]: Json | undefined } | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : null;
}

function mapEducation(value: Json): EducationEntry[] {
    if (!Array.isArray(value)) throw new Error('Stored personnel education data is invalid.');

    return value.map((entry) => {
        const row = asJsonObject(entry);
        if (
            !row ||
            typeof row.degree !== 'string' ||
            typeof row.institution !== 'string' ||
            typeof row.onGoing !== 'boolean'
        ) {
            throw new Error('Stored personnel education data is invalid.');
        }

        if (row.major !== undefined && typeof row.major !== 'string') {
            throw new Error('Stored personnel education data is invalid.');
        }
        if (row.yearGraduated !== undefined && typeof row.yearGraduated !== 'string') {
            throw new Error('Stored personnel education data is invalid.');
        }

        return {
            degree: row.degree,
            institution: row.institution,
            onGoing: row.onGoing,
            ...(typeof row.major === 'string' ? { major: row.major } : {}),
            ...(typeof row.yearGraduated === 'string' ? { yearGraduated: row.yearGraduated } : {}),
        };
    });
}

function mapSocialMedia(value: Json): SocialMedia {
    const row = asJsonObject(value);
    if (!row) throw new Error('Stored personnel social media data is invalid.');

    const read = (key: keyof SocialMedia) => {
        const item = row[key];
        if (item !== undefined && item !== null && typeof item !== 'string') {
            throw new Error('Stored personnel social media data is invalid.');
        }
        return item;
    };

    return {
        facebook: read('facebook'),
        twitter: read('twitter'),
        instagram: read('instagram'),
        linkedin: read('linkedin'),
    };
}

function toPersonnel(row: PersonnelRow): Personnel {
    return {
        id: row.id,
        first_name: row.first_name,
        last_name: row.last_name,
        office: row.office,
        employee_id: row.employee_id,
        contact_number: row.contact_number,
        social_media: mapSocialMedia(row.social_media),
        profile_picture_url: row.profile_picture_url,
        rank_id: row.rank_id,
        designation_id: row.designation_id,
        ranks: firstRelation(row.ranks),
        designations: firstRelation(row.designations),
        education: mapEducation(row.education),
        is_active: row.is_active,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

async function getRanks(): Promise<QueryResult<Rank[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase.from('ranks').select('id, name').order('name', { ascending: true });

    if (error) {
        console.error('Error fetching ranks:', error.message);
        return { success: false, error };
    }

    const ranks: Rank[] = data;
    return { success: true, data: ranks };
}

async function getDesignations(): Promise<QueryResult<Designation[]>> {
    const supabase = await createClient();

    const { data, error } = await supabase.from('designations').select('id, name').order('name', { ascending: true });

    if (error) {
        console.error('Error fetching designations:', error.message);
        return { success: false, error };
    }

    const designations: Designation[] = data;
    return { success: true, data: designations };
}

export async function getPersonnelPageData() {
    const [ranksResult, designationsResult] = await Promise.all([getRanks(), getDesignations()]);

    return {
        ranks: unwrapQueryResult(ranksResult),
        designations: unwrapQueryResult(designationsResult),
    };
}

export async function getCurrentUserPersonnel(): Promise<QueryResult<Personnel | null>> {
    const current = await getCurrentUserProfile();
    const user = current?.user;

    if (!user) return { success: false, error: { message: 'No authenticated user.' } };

    const supabase = await createClient();

    const { data, error } = await personnelQuery(supabase)
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        console.error('Error fetching current user personnel:', error.message);
        return { success: false, error };
    }

    return { success: true, data: data ? toPersonnel(data) : null };
}

export async function getPersonnel(): Promise<QueryResult<Personnel[]>> {
    const supabase = await createClient();

    // Fetches the personnel rows while joining the associated rank and designation records
    const { data, error } = await personnelQuery(supabase)
        .order('created_at', { ascending: true });

    if (error) {
        console.error('Error fetching personnel:', error.message);
        return { success: false, error };
    }

    const rows: PersonnelRow[] = data;
    return { success: true, data: rows.map(toPersonnel) };
}

export async function getPersonnelById(id: string): Promise<QueryResult<Personnel | null>> {
    const supabase = await createClient();

    const { data, error } = await personnelQuery(supabase)
        .eq('id', id)
        .maybeSingle();

    if (error) {
        console.error('Error fetching personnel by id:', error.message);
        return { success: false, error };
    }

    return { success: true, data: data ? toPersonnel(data) : null };
}
