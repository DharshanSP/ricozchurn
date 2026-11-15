"use client";

import * as React from "react";
import { Download, FileSpreadsheet, FileText, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { toasts } from "@/lib/toast";
import type { Permission } from "@/types/user";

function escapeCsv(value: unknown): string {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function ExportButton({
  filename,
  columns,
  rows,
  permission,
  label = "Export",
  size = "sm",
  variant = "outline",
  className,
}: {
  filename: string;
  columns: { header: string; key: string }[];
  rows: Record<string, string | number>[];
  permission?: Permission;
  label?: string;
  size?: "sm" | "default";
  variant?: "outline" | "ghost" | "default";
  className?: string;
}) {
  const { can } = useAuth();
  const allowed = permission ? can(permission) : true;

  function downloadCsv() {
    if (!allowed) {
      toasts.error("Export permission required", "Your role cannot export this data.");
      return;
    }
    const header = columns.map((column) => escapeCsv(column.header)).join(",");
    const body = rows
      .map((row) =>
        columns.map((column) => escapeCsv(row[column.key])).join(",")
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toasts.exportStarted(`${rows.length} rows exported as CSV.`);
  }

  function downloadPdf() {
    if (!allowed) {
      toasts.error("Export permission required", "Your role cannot export this data.");
      return;
    }
    toasts.notConnected("PDF export");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          {allowed ? <Download className="size-3.5" /> : <Lock className="size-3.5" />}
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Export options</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={downloadCsv}>
          <FileSpreadsheet className="size-4" />
          Download CSV
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={downloadPdf}>
          <FileText className="size-4" />
          Export PDF
        </DropdownMenuItem>
        {!allowed ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            Your role has read-only access.
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
