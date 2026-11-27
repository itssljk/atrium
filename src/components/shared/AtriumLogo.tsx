import { useId } from "react";

interface AtriumLogoProps {
    className?: string;
    decorative?: boolean;
}

export default function AtriumLogo({ className = "w-7 h-7", decorative = false }: AtriumLogoProps) {
    const gradId = useId();

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden={decorative ? "true" : undefined}
        aria-label={decorative ? undefined : "Atrium"}
        role={decorative ? undefined : "img"}
        className={className}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b0e19" />
            <stop offset="1" stopColor="#04050a" />
          </linearGradient>
        </defs>
        <rect
          width="64"
          height="64"
          rx="16"
          fill={`url(#${gradId})`}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="1.5"
        />
        <path
          d="M12 36V20c0-4.42 3.58-8 8-8h16c2.21 0 4 1.79 4 4s-1.79 4-4 4H22c-1.1 0-2 .9-2 2v14c0 2.21-1.79 4-4 4s-4-1.79-4-4Z"
          fill="#eef2f8"
        />
        <path
          d="M52 28v16c0 4.42-3.58 8-8 8H28c-2.21 0-4-1.79-4-4s1.79-4 4-4h14c1.1 0 2-.9 2-2V28c0-2.21 1.79-4 4-4s4 1.79 4 4Z"
          fill="var(--accent)"
        />
      </svg>
    );
}
