"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toasts } from "@/lib/toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    setLoading(false);
    setSubmitted(true);
    toasts.info(
      "Reset link generated (demo)",
      "No email is actually sent in this demonstration environment."
    );
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
          <MailCheck className="size-5" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Check your inbox</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            If an account exists for{" "}
            <span className="font-medium text-foreground">{email}</span>, a
            password reset link has been prepared.
          </p>
        </div>
        <div className="w-full rounded-lg border bg-muted/40 p-3 text-left text-xs leading-relaxed text-muted-foreground">
          Demo mode: email delivery is not connected. Continue to the reset
          screen to preview the flow.
        </div>
        <Button asChild className="w-full">
          <Link href="/reset-password">Open reset password screen</Link>
        </Button>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
        <KeyRound className="size-5" />
      </span>
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Reset your password
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Enter the work email associated with your account and we&apos;ll send
          a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(error)}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : null}
          {loading ? "Sending…" : "Send reset link"}
        </Button>
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </Link>
      </form>
    </div>
  );
}
