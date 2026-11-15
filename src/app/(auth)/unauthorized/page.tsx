import Link from "next/link";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
        <ShieldX className="size-6" />
      </span>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          403 · Access denied
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">
          You don&apos;t have access to this module
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Your current role doesn&apos;t include permission for this page. Sign
          in with a different role or ask an administrator for access.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        <Button asChild className="w-full">
          <Link href="/login">Sign in with another role</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">Return to overview</Link>
        </Button>
      </div>
    </div>
  );
}
