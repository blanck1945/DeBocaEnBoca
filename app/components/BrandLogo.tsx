import type { CSSProperties } from "react";

/**
 * Logo inline (sin fetch a /public): en vinext dev el handler RSC a veces no deja servir
 * estáticos antes que la app; el SVG embebido siempre se ve.
 */
export function BrandLogo({
  variant = "header",
  className,
  style,
  "aria-hidden": ariaHidden = true,
}: {
  variant?: "header" | "footer";
  className?: string;
  style?: CSSProperties;
  "aria-hidden"?: boolean;
}) {
  const isFooter = variant === "footer";
  const bubble1 = isFooter ? "#e2e8f0" : "#1e40af";
  const bubble2 = isFooter ? "#cbd5e1" : "#2563eb";
  const textFill = isFooter ? "#ffffff" : "#1e40af";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 40"
      fill="none"
      className={className}
      style={style}
      aria-hidden={ariaHidden}
      width={200}
      height={40}
    >
      <g transform="translate(4 4)">
        <path
          fill={bubble1}
          d="M14 4C8.48 4 4 8.03 4 13.2c0 2.8 1.52 5.28 3.88 6.88L4 28l8.4-4.2c.52.08 1.06.12 1.6.12 5.52 0 10-4.03 10-9.2S23.52 4 14 4Z"
        />
        <path
          fill={bubble2}
          d="M30 0c-6.08 0-11 4.48-11 10 0 3.1 1.68 5.86 4.3 7.64L18 32l9.24-4.62c.57.1 1.16.14 1.76.14 6.08 0 11-4.48 11-10S36.08 0 30 0Z"
        />
      </g>
      <text
        x={48}
        y={27}
        fill={textFill}
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize={18}
        fontWeight={700}
        letterSpacing="-0.02em"
      >
        De boca a boca
      </text>
    </svg>
  );
}
