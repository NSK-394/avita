import type { CSSProperties } from 'react';

export interface AvitaLogoProps {
  size?: number;
  variant?: 'default' | 'knockout';
  verifyAnim?: boolean;
  className?: string;
}

/**
 * AVITA shield mark.
 * Automatically switches to the 24px optical geometry when size <= 28.
 * Never uses gradients, filters, or raster data.
 */
export function AvitaLogo({
  size = 56,
  variant = 'default',
  verifyAnim = false,
  className = '',
}: AvitaLogoProps) {
  const width = Math.round(size * (48 / 56));
  const isOptical24 = size <= 28 && !verifyAnim;

  if (variant === 'knockout') {
    return (
      <svg
        width={width}
        height={size}
        viewBox="0 0 48 56"
        role="img"
        aria-label="AVITA"
        className={className}
      >
        <defs>
          <mask id="av-logo-knockout-mask">
            <rect width="48" height="56" fill="rgb(var(--c-white))" />
            <path
              d="M14 22 24 18 34 22"
              stroke="black"
              strokeWidth="1.1"
              fill="none"
            />
            <g fill="black">
              <circle cx="14" cy="22" r="3" />
              <circle cx="34" cy="22" r="3" />
              <circle cx="24" cy="18" r="3.6" />
            </g>
            <g stroke="black" strokeWidth="2.1" fill="none" strokeLinecap="round">
              <path d="M9 35c0-7 10-7 10 0" />
              <path d="M29 35c0-7 10-7 10 0" />
              <path d="M18 36c0-9 12-9 12 0" />
            </g>
            <path
              d="m18.5 44 4 4 7.5-8"
              stroke="black"
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </mask>
        </defs>
        <path
          d="M24 2 44 9v19c0 12-9 21-20 26C13 49 4 40 4 28V9Z"
          fill="currentColor"
          mask="url(#av-logo-knockout-mask)"
        />
      </svg>
    );
  }

  if (isOptical24) {
    return (
      <svg
        width={width}
        height={size}
        viewBox="0 0 24 28"
        role="img"
        aria-label="AVITA"
        className={className}
      >
        <path
          d="M12 1 22 4.5V14c0 6-4.5 10.5-10 13C6.5 24.5 2 20 2 14V4.5Z"
          fill="rgb(var(--c-navy))"
          stroke="rgb(var(--c-gold))"
          strokeWidth="1.1"
        />
        <g fill="rgb(var(--c-white))">
          <circle cx="7" cy="10.5" r="1.75" />
          <circle cx="17" cy="10.5" r="1.75" />
          <circle cx="12" cy="8.5" r="2.1" />
        </g>
        <g stroke="rgb(var(--c-white))" fill="none" strokeLinecap="round">
          <path d="M4.5 17.5c0-3.2 5-3.2 5 0" strokeWidth="1.45" />
          <path d="M14.5 17.5c0-3.2 5-3.2 5 0" strokeWidth="1.45" />
          <path d="M8.8 18c0-4 6.4-4 6.4 0" strokeWidth="1.55" />
        </g>
        <path
          d="m8.8 22 2.3 2.2 4.3-4.4"
          stroke="rgb(var(--c-gold))"
          strokeWidth="1.7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const lineStyle: CSSProperties | undefined = verifyAnim
    ? { strokeDasharray: 24, strokeDashoffset: 24 }
    : undefined;

  return (
    <svg
      width={width}
      height={size}
      viewBox="0 0 48 56"
      role="img"
      aria-label="AVITA"
      className={`${verifyAnim ? 'av-logo-verify ' : ''}${className}`.trim()}
    >
      <path
        d="M24 2 44 9v19c0 12-9 21-20 26C13 49 4 40 4 28V9Z"
        fill="rgb(var(--c-navy))"
        stroke="rgb(var(--c-gold))"
        strokeWidth="1.6"
      />
      <g className="av-logo-lines" stroke="rgb(var(--c-gold))" strokeWidth="1.05" fill="none" style={lineStyle}>
        <path d="M14 22 24 18" />
        <path d="M34 22 24 18" />
        <path d="M14 22 34 22" opacity="0.55" />
      </g>
      <g fill="rgb(var(--c-white))">
        <circle cx="14" cy="22" r="3" />
        <circle cx="34" cy="22" r="3" />
        <circle className="av-logo-center" cx="24" cy="18" r="3.6" />
      </g>
      <g stroke="rgb(var(--c-white))" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M9 35c0-7 10-7 10 0" />
        <path d="M29 35c0-7 10-7 10 0" />
        <path d="M18 36c0-9 12-9 12 0" />
      </g>
      <path
        className="av-logo-check"
        d="m18.5 44 4 4 7.5-8"
        stroke="rgb(var(--c-gold))"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
