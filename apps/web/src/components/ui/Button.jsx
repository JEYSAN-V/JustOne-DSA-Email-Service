import { SpinnerIcon } from "./Icons";

const Button = ({
  children,
  variant = "primary",
  size = "md",
  onClick,
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer whitespace-nowrap";

  const sizes = {
    sm: "px-3.5 py-2 text-sm",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  const variants = {
    primary:
      "bg-accent text-white hover:bg-accent-hover shadow-[0_1px_2px_rgba(15,23,42,0.12)]",
    secondary:
      "bg-white text-ink border border-line-strong hover:bg-surface-subtle hover:border-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
    ghost:
      "bg-transparent text-ink-secondary hover:text-ink hover:bg-surface-subtle",
    dark: "bg-ink text-white hover:bg-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.16)]",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <SpinnerIcon className="h-4 w-4 shrink-0" />}
      {children}
    </button>
  );
};

export default Button;
