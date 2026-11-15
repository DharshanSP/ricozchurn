"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, ScrollText, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/constants/roles";
import { toasts } from "@/lib/toast";

export function UserMenu() {
  const { user, can, signOut } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    try {
      await signOut();
      queryClient.clear();
      toasts.info("Signed out", "Your database session has ended.");
      router.push("/login");
    } catch (error) {
      toasts.error(
        "Could not sign out",
        error instanceof Error ? error.message : "The request failed."
      );
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-8 gap-2 px-1.5 sm:pr-2"
          aria-label="Account menu"
        >
          <Avatar className="size-6">
            <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate text-xs font-medium sm:inline">
            {user.name}
          </span>
          <ChevronDown className="hidden size-3 text-muted-foreground sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center gap-2.5 py-1">
            <Avatar className="size-8">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">
              {ROLE_LABELS[user.role]}
            </Badge>
            <span className="text-[10px] text-muted-foreground">
              {user.team}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {can("settings.manage") ? (
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <Settings className="size-4" />
              Settings
            </Link>
          </DropdownMenuItem>
        ) : null}
        {can("audit.view") ? (
          <DropdownMenuItem asChild>
            <Link href="/audit-logs">
              <ScrollText className="size-4" />
              Audit logs
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <div className="px-2 py-1.5 text-[11px] text-muted-foreground">
          Authenticated database session.
        </div>
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
