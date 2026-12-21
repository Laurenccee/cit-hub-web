'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface ConfirmOptions {
    title: string;
    description: ReactNode;
    confirmLabel?: string;
}

interface PendingConfirm extends ConfirmOptions {
    resolve: (confirmed: boolean) => void;
}

/**
 * Promise-based replacement for `window.confirm`, rendered with the shared
 * press dialog. Render the returned `dialog` once in the component tree:
 *
 *   const { confirm, dialog } = useConfirmDialog();
 *   if (!(await confirm({ title, description }))) return;
 */
export function useConfirmDialog() {
    const [pending, setPending] = useState<PendingConfirm | null>(null);

    const confirm = useCallback(
        (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
        [],
    );

    const settle = (confirmed: boolean) => {
        pending?.resolve(confirmed);
        setPending(null);
    };

    const dialog = (
        <Dialog open={pending !== null} onOpenChange={(open) => !open && settle(false)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{pending?.title}</DialogTitle>
                    <DialogDescription>{pending?.description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => settle(false)}>
                        Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={() => settle(true)}>
                        {pending?.confirmLabel ?? 'Delete'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );

    return { confirm, dialog };
}
