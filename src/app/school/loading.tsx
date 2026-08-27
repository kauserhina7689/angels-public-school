import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <div className="shrink-0 pb-3 border-b border-border-subtle flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3.5 w-72" />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 sm:space-y-4 pr-0.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 sm:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-2 sm:p-2.5 space-y-1 bg-card border-border-subtle shadow-2xs">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-12" />
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <Card className="p-4 space-y-3 border-border-subtle bg-card">
            <Skeleton className="h-5 w-36" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </Card>
          <Card className="p-4 space-y-3 border-border-subtle bg-card">
            <Skeleton className="h-5 w-36" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
