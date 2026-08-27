import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentsLoading() {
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

      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-4 w-36 flex-1" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
