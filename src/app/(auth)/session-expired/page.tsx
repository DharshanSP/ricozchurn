import Link from "next/link";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SessionExpiredPage() {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
        <Clock className="size-6" />
      </span>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Session expired
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">
          Your session timed out
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          For security, inactive demo sessions expire. Sign in again to return
          to your customer success workspace.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        <Button asChild className="w-full">
          <Link href="/login">Sign in again</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">Continue as demo user</Link>
        </Button>
      </div>
    </div>
  );
}
