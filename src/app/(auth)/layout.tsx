import Link from "next/link";
import { ArrowLeft, BrainCircuit, Radar, ShieldCheck, Target } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { APP_FULL_NAME } from "@/constants/app";

const FEATURES = [
  {
    icon: BrainCircuit,
    title: "Predict churn early",
    description:
      "Surface at-risk accounts with model-backed probabilities and plain-language explanations.",
  },
  {
    icon: Target,
    title: "Coordinate interventions",
    description:
      "Assign owners, track renewal saves and measure the outcome of every retention play.",
  },
  {
    icon: Radar,
    title: "Monitor model health",
    description:
      "Watch accuracy, drift and data quality so the predictions stay trustworthy over time.",
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(480px,44%)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl"
        />
        <div className="relative">
          <Brand />
          <div className="mt-16 max-w-md">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-sidebar-foreground/50">
              {APP_FULL_NAME}
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white">
              Protect revenue before customers walk away.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-sidebar-foreground/70">
              One workspace for churn prediction, risk triage and retention
              operations across your customer base.
            </p>
          </div>

          <ul className="mt-10 flex max-w-md flex-col gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-sidebar-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {feature.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-sidebar-foreground/60">
                      {feature.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mt-10 flex items-center gap-2 text-[11px] text-sidebar-foreground/50">
          <ShieldCheck className="size-3.5" />
          Demo environment · sample data only · no production database
        </div>
      </aside>

      <main className="relative flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            href="/dashboard"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to dashboard
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-6">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
