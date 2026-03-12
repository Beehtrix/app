import { useTheme } from "next-themes";
import LogoDark from "@/components/brand/logo_dark.svg";
import LogoLight from "@/components/brand/logo_light.svg";

export default function Brand() {
  const { theme } = useTheme();
  return (
    <div className="flex items-center gap-2 w-32 h-auto">
      {theme === "dark" ? <LogoDark /> : <LogoLight />}
    </div>
  );
}
