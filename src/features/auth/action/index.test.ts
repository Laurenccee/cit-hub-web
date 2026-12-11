import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createClient: vi.fn(),
    createAdminClient: vi.fn(),
    revalidatePath: vi.fn(),
    updateUser: vi.fn(),
    adminFrom: vi.fn(),
    profileUpdate: vi.fn(),
    profileEq: vi.fn(),
    profileSelect: vi.fn(),
    profileMaybeSingle: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
    createClient: mocks.createClient,
}));

vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: mocks.createAdminClient,
}));

vi.mock('next/cache', () => ({
    revalidatePath: mocks.revalidatePath,
}));

import { resetPasswordAction } from './index';

describe('resetPasswordAction', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    beforeEach(() => {
        vi.clearAllMocks();

        mocks.createClient.mockResolvedValue({
            auth: { updateUser: mocks.updateUser },
        });
        mocks.createAdminClient.mockReturnValue({
            from: mocks.adminFrom,
        });
        mocks.adminFrom.mockReturnValue({
            update: mocks.profileUpdate,
        });
        mocks.profileUpdate.mockReturnValue({
            eq: mocks.profileEq,
        });
        mocks.profileEq.mockReturnValue({
            select: mocks.profileSelect,
        });
        mocks.profileSelect.mockReturnValue({
            maybeSingle: mocks.profileMaybeSingle,
        });
    });

    it('clears the profile flag through the admin client after Supabase updates the password', async () => {
        mocks.updateUser.mockResolvedValue({
            data: { user: { id: 'user-123' } },
            error: null,
        });
        mocks.profileMaybeSingle.mockResolvedValue({
            data: { id: 'user-123' },
            error: null,
        });

        const result = await resetPasswordAction({ password: 'StrongPass9' });

        expect(result).toEqual({ success: true });
        expect(mocks.adminFrom).toHaveBeenCalledWith('profiles');
        expect(mocks.profileUpdate).toHaveBeenCalledWith({ change_password: false });
        expect(mocks.profileEq).toHaveBeenCalledWith('id', 'user-123');
        expect(mocks.revalidatePath).toHaveBeenCalledWith('/home');
    });

    it('does not clear the profile flag when Supabase rejects the password change', async () => {
        mocks.updateUser.mockResolvedValue({
            data: { user: null },
            error: { message: 'Password update rejected.' },
        });

        const result = await resetPasswordAction({ password: 'StrongPass9' });

        expect(result.success).toBe(false);
        expect(mocks.createAdminClient).not.toHaveBeenCalled();
    });

    it('reports a profile-flag failure instead of claiming setup completed', async () => {
        mocks.updateUser.mockResolvedValue({
            data: { user: { id: 'user-123' } },
            error: null,
        });
        mocks.profileMaybeSingle.mockResolvedValue({
            data: null,
            error: { message: 'Database unavailable.' },
        });
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const result = await resetPasswordAction({ password: 'StrongPass9' });

        expect(result).toEqual({
            success: false,
            message: 'Password updated, but account setup could not be completed. Please try again.',
        });
        expect(mocks.revalidatePath).not.toHaveBeenCalled();
    });

    it('does not clear the flag if Supabase returns no updated user', async () => {
        mocks.updateUser.mockResolvedValue({
            data: { user: null },
            error: null,
        });

        const result = await resetPasswordAction({ password: 'StrongPass9' });

        expect(result).toEqual({
            success: false,
            message: 'Unable to verify password update. Please try again.',
        });
        expect(mocks.createAdminClient).not.toHaveBeenCalled();
    });
});
