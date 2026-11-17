'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight, Loading02Icon, LockPasswordIcon } from '@hugeicons/core-free-icons';

import { Button } from '@/components/ui/button';
import { ResetPasswordData, ResetPasswordSchema } from '../schema/auth';
import InputField from '@/components/shared/forms/InputField';
import PasswordRulesCard from '@/components/shared/forms/PasswordRuleCard';
import { resetPasswordAction } from '../action';

export default function ResetPasswordForm() {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const { control, handleSubmit, reset } = useForm<ResetPasswordData>({
        resolver: zodResolver(ResetPasswordSchema),
        defaultValues: {
            password: '',
        },
    });

    const passwordValue = useWatch({ control, name: 'password' }) || '';

    const handlePasswordReset: SubmitHandler<ResetPasswordData> = (data) => {
        startTransition(async () => {
            try {
                const result = await resetPasswordAction(data);

                if (result.success) {
                    toast.success('Password updated successfully!');
                    reset();
                    router.replace('/');
                } else {
                    toast.error(result.message);
                }
            } catch (error) {
                toast.error('An unexpected error occurred. Please try again.');
                console.error('Form Submission Error:', error);
            }
        });
    };

    return (
        <form onSubmit={handleSubmit(handlePasswordReset)} id="reset-password-form" className="flex flex-col gap-4">
            <InputField
                name="password"
                label="New Password"
                control={control}
                isPending={isPending}
                type="password"
                placeholder="Enter new password"
                leadingIcon={<HugeiconsIcon icon={LockPasswordIcon} color="currentColor" strokeWidth={1.5} />}
            />
            <PasswordRulesCard password={passwordValue} />

            <Button
                type="submit"
                form="reset-password-form"
                disabled={isPending}
                size="xl"
                className="w-full"
            >
                {isPending ? 'Updating...' : 'Reset Password'}
                <HugeiconsIcon icon={isPending ? Loading02Icon : ArrowRight} className={isPending ? 'animate-spin' : ''} />
            </Button>
        </form>
    );
}

