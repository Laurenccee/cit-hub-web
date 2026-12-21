import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod/mini';

const mocks = vi.hoisted(() => ({
    createClient: vi.fn(),
    revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
    createClient: mocks.createClient,
}));

vi.mock('next/cache', () => ({
    revalidatePath: mocks.revalidatePath,
}));

import { runMutation } from './mutation';

const schema = z.object({ name: z.string() });

describe('runMutation result contract', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.createClient.mockResolvedValue({});
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('returns a successful result with extra data and revalidates paths', async () => {
        const result = await runMutation({
            values: { name: 'CIT Hub' },
            schema,
            authorize: async () => ({ user: { id: 'user-1' } }),
            execute: async () => ({ error: null, extra: { recordId: 'record-1' } }),
            revalidate: ['/events'],
            successMessage: 'Saved.',
        });

        expect(result).toEqual({
            success: true,
            message: 'Saved.',
            recordId: 'record-1',
        });
        expect(mocks.revalidatePath).toHaveBeenCalledWith('/events');
    });

    it('returns a failure result when the database write fails', async () => {
        const databaseError: PostgrestError = {
            code: 'XX000',
            details: '',
            hint: '',
            message: 'Database write failed.',
            name: 'PostgrestError',
        };
        const result = await runMutation({
            values: { name: 'CIT Hub' },
            schema,
            authorize: async () => ({ user: { id: 'user-1' } }),
            execute: async () => ({ error: databaseError }),
            failureMessage: 'Could not save.',
        });

        expect(result).toEqual({ success: false, message: 'Database write failed.' });
        expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });
});
