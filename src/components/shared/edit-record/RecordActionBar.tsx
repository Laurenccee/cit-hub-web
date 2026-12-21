'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface RecordActionBarProps {
    /** Id of the form the Save button submits. */
    formId: string;
    isPending: boolean;
    onCancel: () => void;
    /**
     * Usually a `DeleteConfirmDialog` with `trigger={recordDeleteTrigger(…)}`.
     * Rendered on the left of the bar.
     */
    deleteControl?: ReactNode;
    saveLabel?: string;
    cancelLabel?: string;
}

/**
 * Footer for the shared edit records: destructive action on the left,
 * Cancel / Save on the right. Rendered inside `EditRecordShell`'s footer.
 */
export function RecordActionBar({
    formId,
    isPending,
    onCancel,
    deleteControl,
    saveLabel = 'Save Changes',
    cancelLabel = 'Cancel',
}: RecordActionBarProps) {
    return (
        <>
            {deleteControl}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
                    {cancelLabel}
                </Button>
                <Button type="submit" form={formId} disabled={isPending}>
                    {isPending ? <Spinner /> : saveLabel}
                </Button>
            </div>
        </>
    );
}
