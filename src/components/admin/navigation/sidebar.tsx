"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import {
  Building2,
  LayoutDashboard,
  Search,
  Settings2,
  Workflow,
} from "lucide-react";
import type * as React from "react";
import { Brand } from "./brand";
import { NavMain } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/admin",
      icon: LayoutDashboard,
      items: [],
    },
    {
      title: "Organizations",
      url: "/admin/organizations",
      icon: Building2,
      items: [
        {
          title: "Brands",
          url: "/admin/organizations?type=brand",
        },
        {
          title: "Creators",
          url: "/admin/organizations?type=creator",
        },
      ],
    },

    {
      title: "Campaigns",
      url: "/admin/campaigns",
      icon: Workflow,
      items: [
        {
          title: "All",
          url: "/admin/campaigns?type=all",
        },
        {
          title: "Draft",
          url: "/admin/campaigns?type=draft",
        },
        {
          title: "Active",
          url: "/admin/campaigns?type=active",
        },
        {
          title: "Completed",
          url: "/admin/campaigns?type=completed",
        },
      ],
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "/admin/settings",
      icon: Settings2,
    },
    {
      title: "Search",
      url: "/admin/search",
      icon: Search,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = authClient.useSession();

  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image || "",
      }
    : undefined;

  if (!user) {
    return <SidebarSkeleton />;
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <Brand />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

const SidebarSkeleton = () => {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Brand />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <Skeleton className="h-12 w-full rounded-md" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};
