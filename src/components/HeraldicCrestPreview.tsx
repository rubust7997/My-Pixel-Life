import { useId } from 'react';
import { BannerCrest } from '../types/game';
import { createDefaultBannerCrest } from '../engine/strongholdFactions';

interface HeraldicCrestPreviewProps {
  crest?: BannerCrest | null;
  size?: number;
  className?: string;
}

export function HeraldicCrestPreview({
  crest,
  size = 56,
  className = '',
}: HeraldicCrestPreviewProps) {
  const clipId = useId().replace(/:/g, '_');
  const c = crest ?? createDefaultBannerCrest();

  const shapePath =
    c.shape === 'heater'
      ? 'M 10 8 L 54 8 L 54 34 Q 54 50 32 58 Q 10 50 10 34 Z'
      : c.shape === 'pennant'
        ? 'M 10 8 L 54 24 L 38 32 L 54 40 L 10 56 Z'
        : c.shape === 'gonfalon'
          ? 'M 11 8 L 53 8 L 53 49 L 44 58 L 38 49 L 32 58 L 26 49 L 20 58 L 11 49 Z'
          : 'M 11 8 L 53 8 L 53 58 L 32 45 L 11 58 Z';

  const sigilCenterY = c.shape === 'pennant' ? 32 : 29;
  const sigilCenterX = c.shape === 'pennant' ? 24 : 32;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`Heraldic ${c.shape} crest`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={shapePath} />
        </clipPath>
      </defs>

      {/* Brass hanging bar & pole finials */}
      <rect x="6" y="4" width="52" height="4" rx="1" fill="#8b6935" stroke="#22170c" strokeWidth="1.2" />
      <circle cx="7" cy="6" r="2.6" fill="#d9b25f" stroke="#22170c" strokeWidth="1" />
      <circle cx="57" cy="6" r="2.6" fill="#d9b25f" stroke="#22170c" strokeWidth="1" />

      {/* Clipped cloth pattern */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={c.primaryColor} />
        {c.pattern === 'halved' && (
          <rect x="32" y="0" width="32" height="64" fill={c.secondaryColor} />
        )}
        {c.pattern === 'quartered' && (
          <>
            <rect x="32" y="0" width="32" height="32" fill={c.secondaryColor} />
            <rect x="0" y="32" width="32" height="32" fill={c.secondaryColor} />
          </>
        )}
        {c.pattern === 'chevron' && (
          <polygon points="0,36 32,16 64,36 64,47 32,27 0,47" fill={c.secondaryColor} />
        )}
        {c.pattern === 'cross' && (
          <>
            <rect x="27" y="0" width="10" height="64" fill={c.secondaryColor} />
            <rect x="0" y="24" width="64" height="10" fill={c.secondaryColor} />
          </>
        )}

        {/* Subtle cloth weave shade */}
        <rect x="0" y="8" width="64" height="4" fill="rgba(0,0,0,0.22)" />
        <rect x="46" y="8" width="18" height="56" fill="rgba(0,0,0,0.12)" />
      </g>

      {/* Border trim */}
      <path d={shapePath} fill="none" stroke={c.secondaryColor} strokeWidth="2.2" opacity="0.7" />
      <path d={shapePath} fill="none" stroke="#1b130a" strokeWidth="1.5" />

      {/* Heraldic Sigil */}
      <g transform={`translate(${sigilCenterX}, ${sigilCenterY})`} fill={c.sigilColor} stroke="#1c140c" strokeWidth="1">
        {c.sigil === 'crown' && (
          <path d="M -10 6 L -12 -5 L -5 0 L 0 -8 L 5 0 L 12 -5 L 10 6 Z M -10 8 L 10 8 L 10 10 L -10 10 Z" />
        )}
        {c.sigil === 'flame' && (
          <path d="M 0 -11 C 5 -6, 9 -2, 8 4 C 7 9, 3 11, 0 11 C -5 11, -9 7, -8 2 C -7 -2, -3 -5, 0 -11 Z M 0 0 C -2 3, -2 7, 0 8 C 2 7, 3 4, 0 0 Z" />
        )}
        {c.sigil === 'sword' && (
          <path d="M 0 -12 L 2.5 -7 L 2.5 3 L 7 3 L 7 5.5 L 2 5.5 L 2 10 L 4 12 L -4 12 L -2 10 L -2 5.5 L -7 5.5 L -7 3 L -2.5 3 L -2.5 -7 Z" />
        )}
        {c.sigil === 'anchor' && (
          <path d="M 0 -10 A 2.5 2.5 0 1 1 0 -5 A 2.5 2.5 0 1 1 0 -10 M -1.5 -5 L 1.5 -5 L 1.5 -2 L 6 -2 L 6 0.5 L 1.5 0.5 L 1.5 7 C 4.5 7, 7 5, 8 2.5 L 10 4 C 8 9, 4 11, 0 11 C -4 11, -8 9, -10 4 L -8 2.5 C -7 5, -4.5 7, -1.5 7 L -1.5 0.5 L -6 0.5 L -6 -2 L -1.5 -2 Z" />
        )}
        {c.sigil === 'oak' && (
          <path d="M 0 -11 C 4 -10, 6 -7, 4 -4 C 8 -4, 9 0, 6 2 C 8 5, 5 8, 2 7 L 2 11 L -2 11 L -2 7 C -5 8, -8 5, -6 2 C -9 0, -8 -4, -4 -4 C -6 -7, -4 -10, 0 -11 Z" />
        )}
        {c.sigil === 'wolf' && (
          <path d="M -8 -10 L -3 -4 L 3 -4 L 8 -10 L 10 0 L 6 6 L 0 11 L -6 6 L -10 0 Z M -4 0 L -2 2 L -2 -1 Z M 4 0 L 2 2 L 2 -1 Z" />
        )}
        {c.sigil === 'sun' && (
          <>
            <circle cx="0" cy="0" r="5.5" />
            <path d="M 0 -12 L 1.8 -7.5 L -1.8 -7.5 Z M 0 12 L 1.8 7.5 L -1.8 7.5 Z M -12 0 L -7.5 1.8 L -7.5 -1.8 Z M 12 0 L 7.5 1.8 L 7.5 -1.8 Z M -8.5 -8.5 L -4.2 -6 L -6 -4.2 Z M 8.5 -8.5 L 6 -4.2 L 4.2 -6 Z M -8.5 8.5 L -6 4.2 L -4.2 6 Z M 8.5 8.5 L 4.2 6 L 6 4.2 Z" />
          </>
        )}
        {c.sigil === 'star' && (
          <polygon points="0,-11 3,-3.5 11,-3.5 4.5,1.5 7,9.5 0,4.5 -7,9.5 -4.5,1.5 -11,-3.5 -3,-3.5" />
        )}
      </g>
    </svg>
  );
}
