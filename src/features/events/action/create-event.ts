'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getAuthorizedAdmin } from '@/actions';
import { runMutation } from '@/actions/mutation';
import { deleteStorageFileAction } from '@/actions/image';
import { GetEventCategories } from './queries';
import { ROUTES } from '@/utils/constants/routes';
import { getErrorMessage } from '@/utils/errors';
import { EventSchema, type EventFormData } from '../schema/event';
import type { CreateEventResult, EventCategory } from '../types';
import type { ActionResult, QueryResult } from '@/types/action';

/** Maps the camelCase form fields onto their snake_case `events` columns. */
function toEventPayload(data: EventFormData, imageUrl: string | null | undefined) {
  return {
    title: data.title,
    slug: data.slug,
    description: data.description || '',
    location: data.location,
    start_date: data.startDate ? new Date(data.startDate).toISOString() : data.startDate,
    end_date: data.endDate ? new Date(data.endDate).toISOString() : null,
    category_id: data.categoryId || null,
    image_url: imageUrl ?? null,
    image_alt: data.imageAlt || null,
    is_published: data.isPublished,
    is_featured: data.isFeatured,
    is_archived: false,
  };
}

type EventUpdatePayload = Omit<ReturnType<typeof toEventPayload>, 'image_url'> & {
  image_url?: string | null;
  updated_by: string;
};

/**
 * Create a new event. Accepts a validated, typed EventFormData object —
 * the caller (useEventForm) owns form validation via zodResolver and uploads
 * the cover image through `uploadEventImageAction` before submitting.
 * Form keys use camelCase; this action maps them to snake_case DB columns.
 */
export async function createEventAction(
  values: EventFormData,
  imageUrl?: string | null,
): Promise<CreateEventResult> {
  return runMutation({
    values,
    schema: EventSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.EVENTS, { path: `${ROUTES.EVENTS}/[slug]`, type: 'page' }],
    unauthorizedMessage: 'Forbidden: Admin only',
    invalidMessage: 'Validation failed',
    failureMessage: 'Failed to create event',
    conflictMessage: 'An event with this slug already exists',
    execute: async (data, { supabase, userId }) => {
      const { data: event, error } = await supabase
        .from('events')
        .insert({ ...toEventPayload(data, imageUrl), created_by: userId, updated_by: userId })
        .select('id')
        .single();
      return { error, extra: { eventId: event?.id } };
    },
  });
}

/**
 * Update an existing event.
 */
export async function updateEventAction(
  eventId: string,
  values: EventFormData,
  imageUrl?: string | null,
): Promise<CreateEventResult> {
  return runMutation({
    values,
    schema: EventSchema,
    authorize: getAuthorizedAdmin,
    revalidate: [ROUTES.EVENTS, { path: `${ROUTES.EVENTS}/[slug]`, type: 'page' }],
    unauthorizedMessage: 'Forbidden: Admin only',
    invalidMessage: 'Validation failed',
    failureMessage: 'Failed to update event',
    conflictMessage: 'An event with this slug already exists',
    execute: async (data, { supabase, userId }) => {
      const payload: EventUpdatePayload = {
        ...toEventPayload(data, imageUrl),
        updated_by: userId,
      };
      // Keep existing image if no new one was provided
      if (imageUrl === undefined) {
        delete payload.image_url;
      }
      const { data: event, error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', eventId)
        .select('id')
        .single();
      return { error, extra: { eventId: event?.id } };
    },
  });
}

/**
 * Fetch categories for event dialogs.
 */
export async function getEventCategoriesAction(): Promise<QueryResult<EventCategory[]>> {
  return GetEventCategories();
}

/**
 * Delete an event.
 */
export async function deleteEventAction(eventId: string): Promise<ActionResult> {
  const authorized = await getAuthorizedAdmin();
  if (!authorized) return { success: false as const, message: 'Forbidden: Admin only' };

  const supabase = await createClient();
  try {
    const { data: eventRow, error: eventError } = await supabase
      .from('events')
      .select('image_url')
      .eq('id', eventId)
      .maybeSingle();
    if (eventError) throw eventError;
    if (eventRow?.image_url) {
      await deleteStorageFileAction(eventRow.image_url, 'event-images');
    }
    const { error } = await supabase.from('events').delete().eq('id', eventId);
    if (error) throw error;

    revalidatePath(ROUTES.EVENTS);
    return { success: true as const, message: 'Event successfully deleted.' };
  } catch (error) {
    return { success: false as const, message: getErrorMessage(error, 'An unexpected error occurred.') };
  }
}
