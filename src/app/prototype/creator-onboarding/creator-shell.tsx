"use client";

import { BanknoteArrowDown, Home, Settings, Workflow } from "lucide-react";
import Brand from "@/components/shared/navigation/brand";
import { ModeToggle } from "@/components/shared/navigation/mode-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { getInitials } from "@/lib/utils";
import { CREATOR_EMAIL } from "./fake-data";

const NAV = [
  { title: "Home", icon: Home, active: true },
  { title: "Campaigns", icon: Workflow, active: false },
  { title: "Payouts", icon: BanknoteArrowDown, active: false },
  { title: "Settings", icon: Settings, active: false },
];

interface CreatorShellProps {
  creatorName: string;
  children: React.ReactNode;
}

export function CreatorShell({ creatorName, children }: CreatorShellProps) {
  const displayName = creatorName.trim() || "New creator";
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 border-b border-sidebar-border px-4 py-2 flex flex-row items-center">
          <Brand className="w-32 h-auto" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    isActive={item.active}
                    className="data-active:before:bg-primary relative before:absolute before:left-0 before:top-1/2 before:h-4 before:w-[2px] before:-translate-y-1/2 before:rounded-r-full before:bg-transparent group-data-[collapsible=icon]:before:hidden"
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="mt-auto">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg">
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary text-primary-foreground">
                    {getInitials(displayName)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{displayName}</span>
                  <span className="truncate text-xs">{CREATOR_EMAIL}</span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/80 backdrop-blur-sm px-4">
          <SidebarTrigger />
          <span className="text-sm font-medium">Home</span>
          <div className="ml-auto flex items-center gap-2">
            <ModeToggle />
          </div>
        </header>
        <div className="p-6 max-w-[1100px] mx-auto w-full pb-32">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
