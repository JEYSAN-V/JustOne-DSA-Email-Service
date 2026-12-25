import { Link } from "react-router-dom";

const Logo = ({ to = "/", tone = "dark", size = "md" }) => {
  const markSize = size === "lg" ? "h-9 w-9" : "h-8 w-8";
  const textSize = size === "lg" ? "text-xl" : "text-[1.15rem]";
  const isLight = tone === "light";

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className={`${markSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={isLight ? "#ffffff" : "#0f172a"}
        />
        <path
          d="M12.5 11.25L17.2 8.5V23.5"
          stroke={isLight ? "#0f172a" : "#ffffff"}
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 23.5H21.25"
          stroke={isLight ? "#0f172a" : "#ffffff"}
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <circle cx="23.5" cy="9.5" r="2.5" fill="#3b82f6" />
      </svg>
      <span
        className={`font-display ${textSize} font-bold tracking-[-0.03em] ${
          isLight ? "text-white" : "text-ink"
        }`}
      >
        Just<span className={isLight ? "text-blue-300" : "text-accent"}>One</span>
      </span>
    </span>
  );

  if (!to) {
    return content;
  }

  return (
    <Link
      to={to}
      className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
      aria-label="JustOne home"
    >
      {content}
    </Link>
  );
};

export default Logo;
