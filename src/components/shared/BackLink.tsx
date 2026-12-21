import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface BackLinkProps {
    href: string;
    children: React.ReactNode;
}

/** "Back to the … desk" link shown above detail pages. */
export function BackLink({ href, children }: BackLinkProps) {
    return (
        <Button asChild variant="outline" size="sm" className="self-start">
            <Link href={href}>
                <ChevronLeft />
                {children}
            </Link>
        </Button>
    );
}
