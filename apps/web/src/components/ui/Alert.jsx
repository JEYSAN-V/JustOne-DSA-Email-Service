import { AlertCircleIcon, CheckCircleIcon } from "./Icons";

const STYLES = {
  error: {
    container: "bg-red-50 border-red-200 text-red-900",
    icon: "text-red-600",
    Icon: AlertCircleIcon,
  },
  success: {
    container: "bg-emerald-50 border-emerald-200 text-emerald-900",
    icon: "text-emerald-600",
    Icon: CheckCircleIcon,
  },
  info: {
    container: "bg-accent-soft border-blue-200 text-blue-950",
    icon: "text-accent",
    Icon: CheckCircleIcon,
  },
};

const Alert = ({ variant = "error", children, className = "" }) => {
  const { container, icon, Icon } = STYLES[variant] || STYLES.error;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${container} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${icon}`} />
      <span className="leading-snug">{children}</span>
    </div>
  );
};

export default Alert;
