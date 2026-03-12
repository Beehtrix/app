import type { PropsWithChildren } from "react";
import { AuthNavbar } from "@/components/navigation/auth-navbar";

function Layout({ children }: PropsWithChildren) {
  return (
    <div className="w-full">
      <AuthNavbar />
      {children}
    </div>
  );
}

export default Layout;
