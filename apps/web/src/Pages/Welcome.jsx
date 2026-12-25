import { Link, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { ArrowRightIcon, ArrowUpRightIcon } from "../components/ui/Icons";
import Logo from "../components/ui/Logo";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-canvas/85 backdrop-blur-md border-b border-line/70">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Logo to="/" size="md" />
          <nav className="flex items-center gap-4 sm:gap-6" aria-label="Primary">
            <Link
              to="/login"
              className="text-sm font-medium text-ink-secondary hover:text-ink transition-colors duration-150"
            >
              Log in
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate("/signup")}
            >
              Get started
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(29,78,216,0.09),transparent_72%)]"
            aria-hidden="true"
          />
          <div className="relative max-w-5xl mx-auto px-6 sm:px-8 pt-16 pb-16 sm:pt-24 sm:pb-20 text-center">
            <h1 className="animate-fade-in-up font-display font-extrabold tracking-[-0.04em] leading-[1.03] text-ink text-[clamp(2.5rem,6vw,4.75rem)] max-w-[18ch] mx-auto text-balance">
              One coding problem. Every morning.
            </h1>
            <p className="animate-fade-in-up animate-delay-1 mt-6 text-base text-ink-secondary leading-relaxed max-w-[54ch] mx-auto text-balance">
              JustOne emails you the daily LeetCode and GeeksforGeeks problems
              at 6:30 AM IST so you can practice steadily without noise.
            </p>
            <div className="animate-fade-in-up animate-delay-2 mt-8 flex justify-center">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate("/signup")}
              >
                Start free morning emails
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>

            {/* Wide Email Digest Stage */}
            <div className="animate-fade-in-up animate-delay-2 mt-14 sm:mt-16 max-w-4xl mx-auto text-left">
              <div className="rounded-2xl bg-surface border border-line shadow-[0_24px_60px_-28px_rgba(15,23,42,0.2)] overflow-hidden">
                {/* Digest Header */}
                <div className="px-6 py-4 bg-surface-subtle/60 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="text-sm font-medium text-ink">
                    Your Daily Coding Problems
                  </div>
                  <div className="text-sm text-ink-secondary tabular-nums">
                    Delivered daily at 6:30 AM IST
                  </div>
                </div>

                {/* Digest Rows */}
                <div className="divide-y divide-line">
                  <div className="px-6 py-6 sm:px-8 grid sm:grid-cols-12 gap-3 sm:gap-6 items-center">
                    <div className="sm:col-span-3">
                      <p className="text-sm font-semibold text-ink">LeetCode</p>
                      <p className="text-sm text-ink-muted">Medium</p>
                    </div>
                    <div className="sm:col-span-7 space-y-1">
                      <p className="text-base font-medium text-ink">
                        Longest Substring Without Repeating Characters
                      </p>
                      <p className="text-sm text-ink-secondary">
                        Full statement, sanitized examples, and constraints
                        straight in your inbox.
                      </p>
                    </div>
                    <div className="sm:col-span-2 sm:text-right">
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
                        Open
                        <ArrowUpRightIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </div>

                  <div className="px-6 py-6 sm:px-8 grid sm:grid-cols-12 gap-3 sm:gap-6 items-center">
                    <div className="sm:col-span-3">
                      <p className="text-sm font-semibold text-ink">
                        GeeksforGeeks
                      </p>
                      <p className="text-sm text-ink-muted">Medium</p>
                    </div>
                    <div className="sm:col-span-7 space-y-1">
                      <p className="text-base font-medium text-ink">
                        Minimum Platforms
                      </p>
                      <p className="text-sm text-ink-secondary">
                        Expected time and auxiliary space complexity included
                        with the direct problem link.
                      </p>
                    </div>
                    <div className="sm:col-span-2 sm:text-right">
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
                        Open
                        <ArrowUpRightIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works - calm hairline-ruled editorial rhythm */}
        <section className="border-t border-line bg-surface">
          <div className="max-w-5xl mx-auto px-6 sm:px-8 py-16 sm:py-24">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-ink">
              Built for consistency, not streaks
            </h2>
            <p className="mt-3 text-base text-ink-secondary max-w-[58ch]">
              No leaderboards, no browser tabs, and no guilt when you take a
              break.
            </p>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-line pt-10">
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-ink">
                  Predictable morning delivery
                </h3>
                <p className="text-base text-ink-secondary leading-relaxed">
                  Both daily problems arrive together at 6:30 AM IST, ready when
                  you open your inbox.
                </p>
              </div>
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-ink">
                  Clean, readable problem HTML
                </h3>
                <p className="text-base text-ink-secondary leading-relaxed">
                  Read the prompt, constraints, and expected complexities right
                  from your email client before jumping in.
                </p>
              </div>
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-ink">
                  Pause whenever you need
                </h3>
                <p className="text-base text-ink-secondary leading-relaxed">
                  Toggle reminders off during exams or travel from your
                  dashboard and resume with one click.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-secondary">
          <p>JustOne sends steady daily coding practice without pressure.</p>
          <div className="flex items-center gap-6">
            <Link
              to="/login"
              className="hover:text-ink transition-colors duration-150"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="hover:text-ink transition-colors duration-150"
            >
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Welcome;
