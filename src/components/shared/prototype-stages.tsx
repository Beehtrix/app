"use client";

import { cn } from "@/lib/utils";

interface PrototypeStage<T extends string> {
  id: T;
  label: string;
}

interface PrototypeStagesProps<T extends string> {
  stages: PrototypeStage<T>[];
  active: T;
  onSelect: (stage: T) => void;
}

export function PrototypeStages<T extends string>({
  stages,
  active,
  onSelect,
}: PrototypeStagesProps<T>) {
  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="flex items-center gap-1 rounded-full bg-foreground px-1.5 py-1 text-background shadow-lg ring-1 ring-black/10">
        <span className="px-2 text-[10px] uppercase tracking-wider text-background/60">
          Stage
        </span>
        {stages.map((stage) => (
          <button
            key={stage.id}
            type="button"
            onClick={() => onSelect(stage.id)}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs transition-colors",
              active === stage.id
                ? "bg-background text-foreground"
                : "text-background/80 hover:bg-background/15 hover:text-background",
            )}
          >
            {stage.label}
          </button>
        ))}
      </div>
    </div>
  );
}
