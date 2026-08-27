import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ClassesLoading() {
  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <div className="shrink-0 pb-3 border-b border-border-subtle flex justify-between items-center">
        <div className="space-y-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2 shrink-0">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-2 sm:p-2.5 space-y-1 bg-card border-border-subtle shadow-2xs">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-12" />
          </Card>
        ))}
      </div>

      <div className="h-10 bg-surface rounded-xl border border-border-subtle shrink-0 flex items-center px-3">
        <Skeleton className="h-5 w-48" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-4 space-y-3 border-border-subtle bg-card">
              <div className="flex justify-between items-center pb-1">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-16" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
