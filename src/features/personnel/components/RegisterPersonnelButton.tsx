'use client';

import dynamic from 'next/dynamic';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useState } from 'react';

const RegisterPersonnelBody = dynamic(() => import('./RegisterPersonnelBody'), {
    ssr: false,
    loading: () => (
        <div className="h-24 w-full animate-pulse border-2 border-foreground bg-background" />
    ),
});

export default function RegisterPersonnelButton() {
    const { isAdmin } = useAuth();
    const [open, setOpen] = useState(false);

    if (!isAdmin) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="gap-1.5">
                    <Plus className="h-3.5 w-3.5" />
                    Add New Personnel
                </Button>
            </DialogTrigger>
            <DialogContent className="lg:max-w-md flex flex-col">
                <DialogHeader>
                    <DialogTitle className="font-grotesque text-base font-bold uppercase leading-none tracking-wide text-primary">
                        Add New Personnel
                    </DialogTitle>
                    <DialogDescription className="font-teletype text-xs italic leading-relaxed text-muted-foreground">
                        Fill in the details below to add a new personnel member to the registry.
                    </DialogDescription>
                </DialogHeader>

                <RegisterPersonnelBody onSuccess={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}
