import { useId } from 'react';

export type IllustrationVariant = 'search' | 'filter' | 'watchlist' | 'error';

export function EmptyIllustration({ variant }: { variant: IllustrationVariant }) {
  const reactId = useId();
  const gradId = `cm-ill-${variant}-${reactId.replace(/:/g, '')}`;

  return (
    <svg
      width="112"
      height="88"
      viewBox="0 0 112 88"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="112" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF4F17" />
          <stop offset="55%" stopColor="#00E5A3" />
          <stop offset="100%" stopColor="#FFB800" />
        </linearGradient>
      </defs>
      <rect
        x="14"
        y="14"
        width="84"
        height="60"
        rx="16"
        fill={`url(#${gradId})`}
        fillOpacity="0.14"
        stroke={`url(#${gradId})`}
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      {variant === 'search' && (
        <>
          <circle cx="52" cy="42" r="14" stroke={`url(#${gradId})`} strokeWidth="2.5" />
          <path d="M62.5 52.5L71 61" stroke={`url(#${gradId})`} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {variant === 'filter' && (
        <>
          <path d="M36 32H76M42 44H70M49 56H63" stroke={`url(#${gradId})`} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="62" cy="32" r="3.5" fill="#00E5A3" />
          <circle cx="48" cy="44" r="3.5" fill="#FFB800" />
        </>
      )}
      {variant === 'watchlist' && (
        <path
          d="M56 60C56 60 35 47.6 35 35.5C35 29.7 39.7 25 45.5 25C49.4 25 52.8 27.1 56 30.8C59.2 27.1 62.6 25 66.5 25C72.3 25 77 29.7 77 35.5C77 47.6 56 60 56 60Z"
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {variant === 'error' && (
        <>
          <path d="M56 29V47" stroke={`url(#${gradId})`} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="56" cy="56" r="2.2" fill="#FFB800" />
        </>
      )}
    </svg>
  );
}
