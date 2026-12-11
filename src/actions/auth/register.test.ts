import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    createAdminClient: vi.fn(),
    getAuthorizedUser: vi.fn(),
    revalidatePath: vi.fn(),
    createUser: vi.fn(),
    resend: vi.fn(),
    from: vi.fn(),
    insert: vi.fn(),
}));

vi.mock('@/lib/supabase/admin', () => ({
    createAdminClient: mocks.createAdminClient,
}));

vi.mock('@/actions', () => ({
    getAuthorizedUser: mocks.getAuthorizedUser,
}));

vi.mock('next/cache', () => ({
    revalidatePath: mocks.revalidatePath,
}));

import { registerUserWithRole } from './register';
import { ROLES } from '@/utils/constants/roles';

describe('registerUserWithRole', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        mocks.createAdminClient.mockReturnValue({
            auth: {
                admin: { createUser: mocks.createUser },
                resend: mocks.resend,
            },
            from: mocks.from,
        });
        mocks.createUser.mockResolvedValue({
            data: { user: { id: 'created-user' } },
            error: null,
        });
        mocks.resend.mockResolvedValue({ error: null });
        mocks.from.mockReturnValue({ insert: mocks.insert });
        mocks.insert.mockResolvedValue({ error: null });
        mocks.getAuthorizedUser.mockResolvedValue({
            user: { id: 'operator' },
            roleId: ROLES.ADMIN,
        });
    });

    it('requires an authorized student manager before using service-role account creation', async () => {
        const result = await registerUserWithRole({
            email: 'student@example.test',
            roleId: ROLES.STUDENT,
        });

        expect(result).toEqual({ success: true });
        expect(mocks.getAuthorizedUser).toHaveBeenCalledWith([
            ROLES.ADMIN,
            ROLES.PIONEER,
        ]);
        expect(mocks.insert).toHaveBeenCalledWith(
            expect.objectContaining({ role_id: ROLES.STUDENT }),
        );
    });

    it('requires an authorized personnel manager before registering faculty', async () => {
        const result = await registerUserWithRole({
            email: 'faculty@example.test',
            roleId: ROLES.FACULTY,
        });

        expect(result).toEqual({ success: true });
        expect(mocks.getAuthorizedUser).toHaveBeenCalledWith([
            ROLES.ADMIN,
            ROLES.FACULTY,
        ]);
        expect(mocks.insert).toHaveBeenCalledWith(
            expect.objectContaining({ role_id: ROLES.FACULTY }),
        );
    });

    it('rejects unauthorized callers before using the service-role client', async () => {
        mocks.getAuthorizedUser.mockResolvedValue(null);

        const result = await registerUserWithRole({
            email: 'student@example.test',
            roleId: ROLES.STUDENT,
        });

        expect(result).toEqual({ success: false, message: 'Unauthorized.' });
        expect(mocks.createAdminClient).not.toHaveBeenCalled();
    });

    it('rejects unsupported roles, including direct Admin registration', async () => {
        const result = await registerUserWithRole({
            email: 'admin@example.test',
            roleId: ROLES.ADMIN,
        });

        expect(result).toEqual({ success: false, message: 'Unauthorized.' });
        expect(mocks.getAuthorizedUser).not.toHaveBeenCalled();
        expect(mocks.createAdminClient).not.toHaveBeenCalled();
    });
});
