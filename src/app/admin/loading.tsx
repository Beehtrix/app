import { Skeleton } from "@/components/ui/skeleton";

function QueueRowSkeleton() {
  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <Skeleton className="size-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-44" />
        <Skeleton className="h-3 w-56" />
      </div>
      <Skeleton className="size-4 shrink-0" />
    </li>
  );
}

function CampaignRowSkeleton() {
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="hidden h-3 w-16 sm:block" />
      </div>
    </li>
  );
}

function BalanceChartSkeleton() {
  return (
    <div className="flex flex-1 flex-col rounded-lg border p-4">
      <div className="flex h-56 gap-3">
        <div className="flex w-10 flex-col justify-between pt-5 pb-8">
          <Skeleton className="h-2.5 w-6" />
          <Skeleton className="h-2.5 w-6" />
          <Skeleton className="h-2.5 w-6" />
          <Skeleton className="h-2.5 w-6" />
        </div>
        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 items-end justify-around border-b pt-5">
            <Skeleton className="h-4/5 w-14 rounded-t" />
            <Skeleton className="h-3/5 w-14 rounded-t" />
          </div>
          <div className="flex justify-around pt-3">
            <Skeleton className="h-3 w-8" />
            <Skeleton className="h-3 w-8" />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-4 pt-3">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-14" />
      </div>
    </div>
  );
}

function SectionHeader({
  titleWidth,
  withAction,
}: {
  titleWidth: string;
  withAction?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <Skeleton className={`h-3 ${titleWidth}`} />
      {withAction && <Skeleton className="h-3 w-16" />}
    </div>
  );
}

export default function Loading() {
  return (
    <div className="container mx-auto space-y-6">
      <div className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-3.5 w-56" />
        </div>
      </div>

      <section className="space-y-3">
        <SectionHeader titleWidth="w-24" />
        <ul className="divide-y rounded-lg border">
          <QueueRowSkeleton />
          <QueueRowSkeleton />
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col space-y-3">
          <SectionHeader titleWidth="w-16" withAction />
          <BalanceChartSkeleton />
        </section>
        <section className="flex flex-col space-y-3">
          <SectionHeader titleWidth="w-32" withAction />
          <ul className="flex-1 divide-y rounded-lg border">
            <CampaignRowSkeleton />
            <CampaignRowSkeleton />
            <CampaignRowSkeleton />
          </ul>
        </section>
      </div>
    </div>
  );
}
