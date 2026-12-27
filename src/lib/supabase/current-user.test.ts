import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createClient: vi.fn(),
    getUser: vi.fn(),
    single: vi.fn(),
}));

vi.mock('react', () => ({
    cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
}));

vi.mock('./server', () => ({
    createClient: mocks.createClient,
}));

import { getCurrentUserProfile } from './current-user';

describe('getCurrentUserProfile', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        const eq = vi.fn().mockReturnValue({ single: mocks.single });
        const select = vi.fn().mockReturnValue({ eq });
        const from = vi.fn().mockReturnValue({ select });

        mocks.createClient.mockResolvedValue({
            auth: { getUser: mocks.getUser },
            from,
        });
    });

    it('returns null when no user is signed in', async () => {
        mocks.getUser.mockResolvedValue({ data: { user: null } });

        await expect(getCurrentUserProfile()).resolves.toBeNull();
    });

    it('returns user, profile, and null profileError when the profile lookup succeeds', async () => {
        const user = { id: 'user-1' };
        const profile = { role_id: 1 };
        mocks.getUser.mockResolvedValue({ data: { user } });
        mocks.single.mockResolvedValue({ data: profile, error: null });

        const result = await getCurrentUserProfile();

        expect(result).toEqual({ user, profile, profileError: null });
    });

    it('logs and returns profileError when the profiles query fails', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const user = { id: 'user-1' };
        const profileError = { message: 'permission denied for table profiles', code: '42501' };

        mocks.getUser.mockResolvedValue({ data: { user } });
        mocks.single.mockResolvedValue({ data: null, error: profileError });

        const result = await getCurrentUserProfile();

        expect(result).toEqual({ user, profile: null, profileError });
        expect(consoleSpy).toHaveBeenCalledWith(
            'Error fetching current user profile:',
            'permission denied for table profiles',
            { userId: 'user-1', code: '42501' },
        );
        consoleSpy.mockRestore();
    });
});
