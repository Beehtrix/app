import LogoDark from "@/components/shared/brand/logo_dark.svg";
import LogoLight from "@/components/shared/brand/logo_light.svg";
import { cn } from "@/lib/utils";

export default function Brand(props: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 w-32 h-auto group-data-[collapsible=icon]:hidden",
        props.className,
      )}
    >
      <LogoDark className="hidden dark:block w-full h-auto" />
      <LogoLight className="block dark:hidden w-full h-auto" />
    </div>
  );
}
