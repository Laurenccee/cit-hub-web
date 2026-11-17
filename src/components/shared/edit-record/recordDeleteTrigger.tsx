import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * The label + trash trigger shared by both edit records. Pass the result to
 * `DeleteConfirmDialog`'s `trigger` so the destructive action matches everywhere.
 */
export function recordDeleteTrigger(label: string) {
    return (
        <Button
            type="button"
            variant="outline"
            className="gap-1.5 text-destructive hover:border-destructive hover:bg-destructive hover:text-white"
        >
            <Trash2 size={14} />
            {label}
        </Button>
    );
}
