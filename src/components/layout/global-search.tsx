"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCustomerOptions } from "@/hooks/use-customers";
import { ALL_NAV_ITEMS } from "@/constants/navigation";
import { RISK_CONFIG } from "@/constants/risk";

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const customersQuery = useCustomerOptions();

  React.useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const term = query.trim().toLowerCase();
  const pages = ALL_NAV_ITEMS.filter(
    (item) =>
      !term ||
      item.title.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term)
  ).slice(0, 5);
  const customers = (customersQuery.data ?? []).filter(
    (customer) =>
      term &&
      (customer.name.toLowerCase().includes(term) ||
        customer.id.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term))
  ).slice(0, 6);

  function go(href: string) {
    onOpenChange(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Global search</DialogTitle>
          <DialogDescription>
            Search pages and customers across the admin panel.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages, customers, IDs…"
            className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
            ESC
          </kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {pages.length > 0 ? (
            <div className="mb-2">
              <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Pages
              </p>
              {pages.map((page) => {
                const Icon = page.icon;
                return (
                  <button
                    key={page.href}
                    type="button"
                    onClick={() => go(page.href)}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="flex-1 truncate">{page.title}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground/60" />
                  </button>
                );
              })}
            </div>
          ) : null}

          {customers.length > 0 ? (
            <div>
              <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Customers
              </p>
              {customers.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => go(`/customers/${customer.id}`)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <Users className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{customer.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {customer.id} · {customer.segment}
                    </span>
                  </span>
                  <Badge
                    variant="outline"
                    className={RISK_CONFIG[customer.riskLevel].badgeClass}
                  >
                    {RISK_CONFIG[customer.riskLevel].shortLabel}
                  </Badge>
                </button>
              ))}
            </div>
          ) : null}

          {pages.length === 0 && customers.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              {customersQuery.isError
                ? `Customer search failed: ${customersQuery.error.message}`
                : `No results for “${query}”. Try a different term.`}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
