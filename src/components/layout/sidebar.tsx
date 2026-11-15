"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NAV_SECTIONS } from "@/constants/navigation";
import { Brand } from "./brand";

export const SIDEBAR_WIDTH = 256;
export const SIDEBAR_COLLAPSED_WIDTH = 76;

function NavLinks({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-4 px-2 py-2">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label} className="flex flex-col gap-0.5">
          {collapsed ? (
            <div className="mx-2 my-1.5 border-t border-sidebar-border/60 first:hidden" />
          ) : (
            <p className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-sidebar-foreground/50">
              {section.label}
            </p>
          )}
          {section.items.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            const link = (
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center rounded-md text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/60",
                  collapsed
                    ? "mx-auto size-10 justify-center"
                    : "gap-2.5 px-2.5 py-2",
                  active
                    ? "bg-white/10 text-white"
                    : "text-sidebar-foreground/75 hover:bg-white/5 hover:text-white"
                )}
              >
                {active && !collapsed ? (
                  <span className="absolute inset-y-2 left-0 w-0.5 rounded-r-full bg-primary" />
                ) : null}
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-white" : "text-sidebar-foreground/60"
                  )}
                  strokeWidth={2}
                />
                {!collapsed ? (
                  <span className="truncate">{item.title}</span>
                ) : (
                  <span className="sr-only">{item.title}</span>
                )}
              </Link>
            );

            if (!collapsed) {
              return <React.Fragment key={item.href}>{link}</React.Fragment>;
            }

            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={10}>
                  {item.title}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="flex justify-center border-t border-sidebar-border/60 p-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-accent text-sidebar-foreground/70">
              <Info className="size-4" />
            </span>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={10} className="max-w-60">
            Demo environment with sample data. No production database is
            connected.
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="border-t border-sidebar-border/60 p-3">
      <div className="rounded-lg border border-sidebar-border/60 bg-white/[0.03] p-2.5">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-sidebar-foreground">
          <Info className="size-3.5" />
          Demo environment
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-sidebar-foreground/55">
          Sample data only. Changes are stored in memory and reset on refresh.
        </p>
      </div>
    </div>
  );
}

function SidebarBody({
  collapsed,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-sidebar-border/60",
          collapsed ? "justify-center px-2" : "justify-between pl-4 pr-2"
        )}
      >
        <Brand collapsed={collapsed} />
        {onCloseMobile ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCloseMobile}
            className="text-sidebar-foreground/70 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation"
          >
            <X />
          </Button>
        ) : null}
        {onToggleCollapse ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            className="text-sidebar-foreground/60 hover:bg-white/10 hover:text-white"
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {collapsed ? <ChevronsRight /> : <ChevronsLeft />}
          </Button>
        ) : null}
      </div>

      <ScrollArea className="flex-1">
        <NavLinks collapsed={collapsed} onNavigate={onNavigate} />
      </ScrollArea>

      <SidebarFooter collapsed={collapsed} />
    </div>
  );
}

export function Sidebar({
  collapsed,
  onCollapsedChange,
  mobileOpen,
  onMobileOpenChange,
}: {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}) {
  return (
    <>
      <aside
        style={{
          width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
        }}
        className="fixed inset-y-0 left-0 z-40 hidden shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex lg:flex-col"
      >
        <SidebarBody
          collapsed={collapsed}
          onToggleCollapse={() => onCollapsedChange(!collapsed)}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 border-r-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Main navigation</SheetTitle>
          <SidebarBody
            collapsed={false}
            onNavigate={() => onMobileOpenChange(false)}
            onCloseMobile={() => onMobileOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
