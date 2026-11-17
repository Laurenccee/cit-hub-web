import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/** Loading state for the faculty registry grid — mirrors `PersonnelCard`. */
export default function PersonnelCardSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="flex flex-col justify-between gap-0 py-0 press-shadow">
                    <div>
                        {/* Slug banner */}
                        <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-3 w-28 bg-background/20" />
                        </div>

                        {/* Portrait */}
                        <div className="relative h-44 w-full border-b-2 border-foreground bg-foreground">
                            <Skeleton className="absolute inset-0 h-full w-full" />
                        </div>

                        <div className="p-4">
                            <Skeleton className="mb-1 h-3 w-40" />
                            <Skeleton className="mb-2 h-6 w-3/4" />
                            <Skeleton className="mb-2 h-3 w-32" />
                            <Skeleton className="mb-1 h-4 w-full" />
                            <Skeleton className="mb-3 h-4 w-2/3" />

                            <div className="space-y-1 border-y border-foreground bg-background px-2 py-2">
                                <Skeleton className="h-3 w-full" />
                                <Skeleton className="h-3 w-2/3" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto p-4 pt-0">
                        <Skeleton className="h-9 w-full" />
                    </div>
                </Card>
            ))}
        </div>
    );
}
