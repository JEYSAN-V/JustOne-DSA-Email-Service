const TONES = {
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  paused: "bg-amber-50 text-amber-800 border-amber-200",
  neutral: "bg-surface-subtle text-ink-secondary border-line",
};

const DOT_COLORS = {
  active: "bg-emerald-500",
  paused: "bg-amber-500",
};

const StatusPill = ({ tone = "neutral", showDot = false, children, className = "" }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium ${TONES[tone] || TONES.neutral} ${className}`}
  >
    {showDot && DOT_COLORS[tone] && (
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[tone]}`} aria-hidden="true" />
    )}
    {children}
  </span>
);

export default StatusPill;
