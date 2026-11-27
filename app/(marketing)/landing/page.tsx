import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/constants";

const CAPABILITIES = [
  {
    index: "01.",
    title: "Conversational Storyboarding",
    description:
      "Outline hooks, pacing, and scene transitions in plain language inside a persistent thread.",
  },
  {
    index: "02.",
    title: "Template-Driven Motion",
    description:
      "Structured layouts for social shorts, launch announcements, and crisp product explainers.",
  },
  {
    index: "03.",
    title: "Live Stage Inspection",
    description:
      "Review frame ratios and scene beats alongside your thread as compositions take shape.",
  },
];

export default function MarketingLandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 border-b border-[var(--border-hairline)] px-6 py-4">
        <Link
          href="/landing"
          className="whitespace-nowrap shrink-0 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          {APP_NAME}
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--text-secondary)] md:flex">
          <a
            href="#workflow"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)]"
          >
            Workflow
          </a>
          <Link
            href="/login"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)]"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)]"
          >
            Create account
          </Link>
        </nav>

        <div className="shrink-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-[10px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-6 py-20">
        <section className="max-w-[740px]">
          <h1 className="text-[clamp(2.25rem,4vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[var(--text-primary)] [text-wrap:balance]">
            Direct short motion graphics through conversation.
          </h1>
          <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)]">
            {APP_DESCRIPTION} Plan scenes on the left, review frames on the right, and iterate without wrestling a traditional keyframe timeline.
          </p>
          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-[10px] bg-[var(--accent-primary)] px-5 text-sm font-medium text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Start a New Thread</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section
          id="workflow"
          className="mt-24 grid gap-6 border-t border-[var(--border-hairline)] pt-12 md:grid-cols-3"
        >
          {CAPABILITIES.map((cap) => (
            <div
              key={cap.index}
              className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
            >
              <p className="font-mono text-xs tabular-nums text-[var(--accent-primary)]">
                {cap.index}
              </p>
              <h2 className="mt-3 text-base font-semibold tracking-tight text-[var(--text-primary)]">
                {cap.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {cap.description}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1160px] items-center justify-between border-t border-[var(--border-hairline)] px-6 py-8 text-xs text-[var(--text-muted)]">
        <span>{APP_NAME}</span>
        <span>Chat-first motion creation</span>
      </footer>
    </div>
  );
}
