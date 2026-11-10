import { Skeleton } from '@/components/ui/skeleton';

export default function NewsCardSkeleton() {
  return (
    <div className="border-2 border-foreground bg-card flex flex-col press-shadow">
      {/* Date slug banner skeleton */}
      <div className="bg-foreground/80 h-8 border-b-2 border-foreground" />

      {/* Image skeleton */}
      <div className="relative h-44 border-b-2 border-foreground bg-secondary/60">
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>

      {/* Body skeleton */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-6 w-3/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="border-t border-b border-foreground py-2 space-y-1 bg-secondary/40 px-2 -mx-4">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>

      {/* CTA skeleton */}
      <div className="p-4 pt-3">
        <Skeleton className="h-9 w-full rounded-none" />
      </div>
    </div>
  );
}
