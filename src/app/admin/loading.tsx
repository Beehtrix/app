import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  const sections = [
    { key: "queue", rows: 2, withAction: false },
    { key: "notifications", rows: 3, withAction: true },
    { key: "recent", rows: 3, withAction: true },
  ];

  return (
    <div className="container mx-auto space-y-10">
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-6 w-56" />
        </div>
        <Skeleton className="h-3.5 w-36" />
      </header>

      {sections.map((section) => (
        <section key={section.key} className="space-y-3">
          <div className="flex items-baseline justify-between">
            <Skeleton className="h-3 w-24" />
            {section.withAction && <Skeleton className="h-3 w-16" />}
          </div>
          <ul className="divide-y rounded-lg border">
            {Array.from({ length: section.rows }, (_, i) => i).map((row) => (
              <li
                key={`${section.key}-${row}`}
                className="flex items-center gap-4 px-4 py-3.5"
              >
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-44" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="size-4" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
