interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogoSvg({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="13"
        stroke="#CCFBF1"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M16 21C16 18.7909 17.7909 17 20 17H30.5V46.5C27 44.3 22 44 18.5 45.2C17.05 45.7 16 44.6 16 43V21Z"
        fill="#F8FAFC"
      />
      <path
        d="M48 21C48 18.7909 46.2091 17 44 17H33.5V46.5C37 44.3 42 44 45.5 45.2C46.95 45.7 48 44.6 48 43V21Z"
        fill="#CCFBF1"
      />
      <path
        d="M32 15.5V47.5"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M38 17V27.5L41 25.2L44 27.5V17H38Z" fill="#D97706" />
      <path
        d="M20.5 24H26.5M20.5 30H26.5M20.5 36H24.5"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M37.5 32.5H43.5M37.5 38H41.5"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandMark({ size = "md", className = "" }: BrandMarkProps) {
  const dim =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-14 w-14"
      : "h-9 w-9";

  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${className}`}>
      <BrandLogoSvg className={`${dim} shadow-xs`} />
    </span>
  );
}

/**
 * Seamless, logo-only loading figure that traces and breathes around the classic app logo.
 */
export function LogoLoader({
  size = "md",
  label = "Loading Student Guide Desk",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}) {
  const boxDim =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
      ? "h-20 w-20"
      : "h-12 w-12";
  const logoSize =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
      ? "h-14 w-14"
      : "h-9 w-9";

  return (
    <span
      role="status"
      aria-label={label}
      className={`relative inline-flex ${boxDim} shrink-0 items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="18"
          fill="none"
          stroke="var(--accent)"
          strokeOpacity="0.14"
          strokeWidth="2.5"
        />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="18"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeDasharray="60 164"
          className="sgd-logo-stroke"
        />
      </svg>
      <span className="sgd-logo-breathe inline-flex items-center justify-center">
        <BrandLogoSvg className={logoSize} />
      </span>
    </span>
  );
}

export function LogoLoadingScreen() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <LogoLoader size="lg" />
    </div>
  );
}
