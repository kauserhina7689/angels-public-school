import { Suspense } from "react";
import CollectFeePage from "@/components/school/pages/fees/CollectFee.page";
import { Skeleton } from "@/components/ui/skeleton";

export default function CollectFeeRoute() {
  return (
    <Suspense fallback={<div className="p-4"><Skeleton className="h-96 w-full" /></div>}>
      <CollectFeePage />
    </Suspense>
  );
}
