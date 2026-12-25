import { Link } from "react-router-dom";
import Logo from "../ui/Logo";

const AuthLayout = ({
  title,
  subtitle,
  panelTitle = "A calm start to daily problem solving.",
  panelSubtitle = "One LeetCode and one GeeksforGeeks problem delivered every morning at 6:30 AM IST. Pause anytime.",
  children,
  footerText,
  footerLinkText,
  footerLinkTo,
}) => {
  return (
    <div className="min-h-dvh bg-canvas flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl grid md:grid-cols-12 rounded-3xl overflow-hidden bg-surface border border-line shadow-[0_18px_50px_-24px_rgba(15,23,42,0.22)]">
        {/* Left panel - Image & branding (desktop) */}
        <aside className="hidden md:flex md:col-span-5 flex-col justify-between p-10 bg-ink text-white relative overflow-hidden">
          <img
            src="/authIMG.jpg"
            alt="Minimal coding workspace with laptop and coffee"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/65 to-slate-950/45"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <Logo to="/" tone="light" size="lg" />
          </div>

          <div className="relative z-10 space-y-6 my-10">
            <div className="space-y-3">
              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] leading-[1.15] text-white">
                {panelTitle}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed max-w-[34ch]">
                {panelSubtitle}
              </p>
            </div>

            {/* Quiet morning digest preview */}
            <div className="rounded-2xl bg-slate-950/55 backdrop-blur-md border border-white/15 p-5 space-y-4">
              <div className="flex items-center justify-between text-sm text-slate-200 tabular-nums">
                <span className="font-medium text-white">Morning digest</span>
                <span>06:30 IST</span>
              </div>
              <div className="border-t border-white/15 pt-4 space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-white">
                    LeetCode
                  </span>
                  <span className="text-sm text-slate-200">
                    Longest Substring
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-white">
                    GeeksforGeeks
                  </span>
                  <span className="text-sm text-slate-200">
                    Minimum Platforms
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-slate-300">
            Built for steady daily progress.
          </p>
        </aside>

        {/* Right panel - Auth form */}
        <main className="md:col-span-7 min-w-0 flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-12 bg-surface">
          <div className="w-full max-w-sm mx-auto min-w-0">
            <div className="mb-8">
              <div className="mb-6 md:hidden">
                <Logo to="/" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-ink">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            {footerText && (
              <p className="mt-7 text-center text-sm text-ink-secondary">
                {footerText}{" "}
                {footerLinkTo && (
                  <Link
                    to={footerLinkTo}
                    className="font-medium text-accent hover:text-accent-hover transition-colors duration-150"
                  >
                    {footerLinkText}
                  </Link>
                )}
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthLayout;
