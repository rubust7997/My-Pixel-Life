import { useEffect, useRef } from 'react';
import { PixelGrid16, WeatherType } from '../types/game';
import { parseSprite16 } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';

/**
 * Hand-crafted 16x16 pixel-art medieval icons for the Diablo x Dungeon Siege HUD & Tome.
 */
export type PixelHudIconName =
  | 'equip'
  | 'guild'
  | 'raven'
  | 'mount'
  | 'craft'
  | 'garrison'
  | 'journal'
  | 'bestiary'
  | 'music'
  | 'sound_on'
  | 'sound_off'
  | 'menu'
  | 'quill'
  | 'save'
  | 'exit'
  | 'chest'
  | 'flame'
  | 'atlas'
  | 'remedy'
  | 'forage'
  | 'scroll';

const HUD_ICON_SPRITES: Record<PixelHudIconName, PixelGrid16> = {
  equip: parseSprite16(
    [
      '.......oo.......',
      '......oSSo......',
      '.....oSwwSo.....',
      '.....oSwwSo.....',
      '....ooGGGGoo....',
      '...oGGbbbbGGo...',
      '..oGbbRbbRbbGo..',
      '..oGbRRRRRRbGo..',
      '..oGbbRRRRbbGo..',
      '...oGbbRRbbGo...',
      '...oGGbbbbGGo...',
      '....oGbbbbGo....',
      '.....oGbbGo.....',
      '......oGGo......',
      '.......oo.......',
      '................',
    ],
    { o: '#0d0907', S: '#9da5b2', w: '#dde3ec', G: '#c99f4f', b: '#4a3d33', R: '#9c2422' }
  ),
  guild: parseSprite16(
    [
      '................',
      '..oooooooooooo..',
      '.oGGGGGGGGGGGGo.',
      '.oGyyGGGGGGyyGo.',
      '..oGGRRRRRRGGo..',
      '..oGRRyyyyRRGo..',
      '..oGRyGGGGyRGo..',
      '..oGRRyyyyRRGo..',
      '..oGGRRRRRRGGo..',
      '...oGRRRRRRGo...',
      '....oGRRRRGo....',
      '....oGRyyRGo....',
      '.....oGRRGo.....',
      '......oGGo......',
      '.......oo.......',
      '................',
    ],
    { o: '#0d0907', G: '#b88b3d', y: '#f0cf7b', R: '#8f1f1d' }
  ),
  raven: parseSprite16(
    [
      '................',
      '.........ooo....',
      '........oBBBo...',
      '.......oBByBBo..',
      '......oBBBBGGo..',
      '.....oBBBbooo...',
      '...ooBBBBbo.....',
      '..oBBbBBBbo.....',
      '.oBbbBBBBbo.....',
      '.oBBBBbbBbo.....',
      '..ooBBbBBbo.....',
      '....oBbbbo......',
      '...oGGooGGo.....',
      '..oo....oo......',
      '................',
      '................',
    ],
    { o: '#0a0808', B: '#2c3242', b: '#525d78', y: '#f0cf7b', G: '#a68246' }
  ),
  mount: parseSprite16(
    [
      '................',
      '.......oo.oo....',
      '......oBBoBBo...',
      '.....oBBBBmmo...',
      '....oBByBBmmo...',
      '...oBBBBBBmmo...',
      '..oBBBBbbbBmo...',
      '..obBo.oBBBmo...',
      '...oo..oBBBBmo..',
      '......oBGGGBmo..',
      '.....oBBBBBBmo..',
      '.....oBBbBBBbo..',
      '....oBBbo.oBbo..',
      '....oooo..oooo..',
      '................',
      '................',
    ],
    { o: '#0d0907', B: '#8a5934', b: '#b87c4b', m: '#3b2414', y: '#1c140e', G: '#d4ac58' }
  ),
  craft: parseSprite16(
    [
      '................',
      '....oooooo......',
      '...oSSSSSSoo....',
      '..oSwwSSSSSSo...',
      '..oSSSSSSGGSo...',
      '...ooSSooGGoo...',
      '....oBBo........',
      '....oBbo........',
      '....oBBo........',
      '....oBbo........',
      '...ooBBo........',
      '..oSSSSSSooo....',
      '.oSwwSSSSSSSo...',
      '..ooSSSSSSoo....',
      '..oSSSSSSSSo....',
      '..oooooooooo....',
    ],
    { o: '#0d0907', S: '#7b808a', w: '#cfd5df', G: '#c99f4f', B: '#6e4524', b: '#9e683a' }
  ),
  garrison: parseSprite16(
    [
      '................',
      '.oo..oo..oo..oo.',
      '.oSooSSooSSooSo.',
      '.oSwwSSwwSSwwSo.',
      '..oSSSSSSSSSSo..',
      '..oSSssSSssSSo..',
      '..oSSSSSSSSSSo..',
      '..oSSsGooGsSSo..',
      '..oSSsBWWBsSSo..',
      '..oSSsBbbBsSSo..',
      '..oSSsBbbBsSSo..',
      '.oSSSSBbbBSSSSo.',
      '.oSsSSBbbBSSsSo.',
      '.oooooooooooooo.',
      '................',
      '................',
    ],
    { o: '#0d0907', S: '#7c7872', s: '#524e4a', w: '#b5afa6', G: '#c99f4f', B: '#5e3b1e', b: '#3d2511', W: '#e8c46a' }
  ),
  journal: parseSprite16(
    [
      '................',
      '..oooooooooooo..',
      '.oLLGGGGGGGGLLo.',
      '.oLPPPPPpPPPPPo.',
      '.oLPiiiPpPiiPPo.',
      '.oLPPPPPpPPPPPo.',
      '.oLPiiiiPpPiiPo.',
      '.oLPPPPPpPRRPPo.',
      '.oLPiiiPpPRyRPo.',
      '.oLPPPPPpPRRPPo.',
      '.oLPiiiiPpPPiPo.',
      '.oLPPPPPpPRPPPo.',
      '.oLLGGGGGGPRLLo.',
      '..oooooooooRooo.',
      '..........oo....',
      '................',
    ],
    { o: '#0d0907', L: '#522c19', G: '#c99f4f', P: '#e8d7b2', p: '#a88c5e', i: '#4a3520', R: '#a3221f', y: '#f2cf78' }
  ),
  bestiary: parseSprite16(
    [
      '................',
      '....oooooooo....',
      '...oWWWWWWWWo...',
      '..oWWwwwwwwWWo..',
      '..oWWwwwwwwWWo..',
      '..oWoooWWoooWo..',
      '..oWoRoWWoRoWo..',
      '..oWWooWWooWWo..',
      '...oWWWooWWWo...',
      '...oWWwwwwWWo...',
      '....oWoWoWoWo...',
      '....oWoWoWoWo...',
      '.....ooooooo....',
      '................',
      '................',
      '................',
    ],
    { o: '#0d0907', W: '#cfc6b4', w: '#f0e8d8', R: '#c9332b' }
  ),
  music: parseSprite16(
    [
      '................',
      '......oooooooo..',
      '......oGGGGGGoo.',
      '......oGyyyyGGo.',
      '......oGoooGGGo.',
      '......oGo..oGGo.',
      '......oGo..oGGo.',
      '......oGo..oGGo.',
      '....oooGo..oGGo.',
      '...oGyyGo.ooGGo.',
      '..oGyyyGooGyyGo.',
      '..oGGGGGoGyyyGo.',
      '...ooooo.oGGGGo.',
      '..........oooo..',
      '................',
      '................',
    ],
    { o: '#0d0907', G: '#b88b3d', y: '#f0cf7b' }
  ),
  sound_on: parseSprite16(
    [
      '................',
      '.......oo.......',
      '......oGGo..oo..',
      '.....oGyyGo..oo.',
      '..oooGyyyGo.o.oo',
      '.oGGgGyyyGoo...o',
      '.oGyyGyyyGoo.o.o',
      '.oGyyGyyyGoo.o.o',
      '.oGGgGyyyGoo...o',
      '..oooGyyyGo.o.oo',
      '.....oGyyGo..oo.',
      '......oGGo..oo..',
      '.......oo.......',
      '................',
      '................',
      '................',
    ],
    { o: '#0d0907', G: '#9e7a40', g: '#6b5128', y: '#e8c97e' }
  ),
  sound_off: parseSprite16(
    [
      '................',
      '.......oo.......',
      '......oSSo......',
      '.....oSssSo.o..o',
      '..oooSsssSooRooR',
      '.oSSsSsssSo.oRRo',
      '.oSssSsssSo..oo.',
      '.oSssSsssSo.oRRo',
      '.oSSsSsssSooRooR',
      '..oooSsssSo.o..o',
      '.....oSssSo.....',
      '......oSSo......',
      '.......oo.......',
      '................',
      '................',
      '................',
    ],
    { o: '#0d0907', S: '#6d655c', s: '#8f8579', R: '#b8322a' }
  ),
  menu: parseSprite16(
    [
      '................',
      '................',
      '..oooooooooooo..',
      '.oGGGGGGGGGGGGo.',
      '.oGyyyyyyyyyyGo.',
      '..oooooooooooo..',
      '..oooooooooooo..',
      '.oGGGGGGGGGGGGo.',
      '.oGyyyyyyyyyyGo.',
      '..oooooooooooo..',
      '..oooooooooooo..',
      '.oGGGGGGGGGGGGo.',
      '.oGyyyyyyyyyyGo.',
      '..oooooooooooo..',
      '................',
      '................',
    ],
    { o: '#0d0907', G: '#9c783d', y: '#e8c77b' }
  ),
  quill: parseSprite16(
    [
      '............ooo.',
      '..........ooWWo.',
      '.........oWWwwWo',
      '........oWWwWWo.',
      '.......oWWwWWo..',
      '......oWWwWWo...',
      '.....oWWwGGo....',
      '....oWWwGo......',
      '...oWWGGo.......',
      '...oGGo.........',
      '..oGGo..........',
      '.oGGo...........',
      '.oio............',
      '..oo.ooooooo....',
      '................',
      '................',
    ],
    { o: '#1c120a', W: '#d9ccb2', w: '#f7f0e0', G: '#b88b3d', i: '#3b2412' }
  ),
  save: parseSprite16(
    [
      '................',
      '..ooooooooooo...',
      '.oGGGGGGGGGGGo..',
      '.oGRRRRRRRRRGGo.',
      '.oGRyPPPPPyRRGo.',
      '.oGRyPiiiPyRRGo.',
      '.oGRyPPPPPyRRGo.',
      '.oGRRRRRRRRRRGo.',
      '.oGRRGGGGGGRRGo.',
      '.oGRGyyyyyGRRGo.',
      '.oGRGyGGGyGRRGo.',
      '.oGRGyyyyyGRRGo.',
      '.oGRRGGGGGGRRGo.',
      '.oGGGGGGGGGGGGo.',
      '..oooooooooooo..',
      '................',
    ],
    { o: '#0d0907', G: '#b88b3d', y: '#f0cf7b', R: '#7a1f1c', P: '#e8d7b2', i: '#3b2514' }
  ),
  exit: parseSprite16(
    [
      '................',
      '..ooooooo.......',
      '.oBBBBBBBo......',
      '.oBbbbbbBo.oo...',
      '.oBbbbbbBooRRo..',
      '.oBbbGbbBoRRRRo.',
      '.oBbbbbbBoRRRRRo',
      '.oBbbbbbBoRRRRo.',
      '.oBbbbbbBooRRo..',
      '.oBbbbbbBo.oo...',
      '.oBbbbbbBo......',
      '.oBBBBBBBo......',
      '..ooooooo.......',
      '................',
      '................',
      '................',
    ],
    { o: '#0d0907', B: '#5e3c20', b: '#875832', G: '#f0cf7b', R: '#c94038' }
  ),
  chest: parseSprite16(
    [
      '................',
      '................',
      '..oooooooooooo..',
      '.oGBBBBBBBBBBGGo',
      '.oGBbBBBBBBbBGo.',
      '.oGGGGGGGGGGGGo.',
      '.oGBBBGyyGBBBGo.',
      '.oGBBBGooGBBBGo.',
      '.oGBBBBBBBBBBGo.',
      '.oGBbBBBBBBbBGo.',
      '.oGBBBBBBBBBBGo.',
      '.oGGGGGGGGGGGGo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
    ],
    { o: '#0d0907', G: '#c29648', y: '#f5d988', B: '#693f1f', b: '#945d32' }
  ),
  flame: parseSprite16(
    [
      '.......oo.......',
      '......oRRo......',
      '.....oRooro.....',
      '.....oRRrRo.....',
      '....oRRooRRo....',
      '...oRRrOOrRRo...',
      '...oRrOYYOrRo...',
      '..oRRrOYYOrRRo..',
      '..oRrOYwwYOrRo..',
      '..oRrOYwwYOrRo..',
      '..oRROYYYYORRo..',
      '...oRROOOORRo...',
      '....oRRRRRRo....',
      '.....oooooo.....',
      '................',
      '................',
    ],
    { o: '#140806', R: '#8c1d18', r: '#c43a24', O: '#e37e2b', Y: '#f5c754', w: '#fff3c4' }
  ),
  atlas: parseSprite16(
    [
      '......oooo......',
      '.....oGyyGo.....',
      '....ooGGGGoo....',
      '..ooGBBBBBBGoo..',
      '.oGBBBoRRooBBGo.',
      '.oGBBoRRyyoBBGo.',
      'oGBBBooRyyooBBGo',
      'oGBBByyGGccBBBGo',
      'oGBBBooGGccBBBGo',
      '.oGBBBoSSooBBGo.',
      '.oGBBBoSSooBBGo.',
      '..ooGBBBBBBGoo..',
      '....ooGGGGoo....',
      '......oooo......',
      '................',
      '................',
    ],
    { o: '#0d0907', G: '#b88b3d', y: '#f5d988', B: '#192a3d', R: '#c93a2b', c: '#7cd4e8', S: '#b5ada1' }
  ),
  remedy: parseSprite16(
    [
      '......oooo......',
      '......oBBo......',
      '.....ooGGoo.....',
      '.....oGwwGo.....',
      '......oGGo......',
      '....ooGGGgoo....',
      '...oGggggggGo...',
      '..oGgRRrrRRgGo..',
      '..oGgRhhrrrRGo..',
      '..oGgRrrRRRRGo..',
      '..oGgRRRRRRRGo..',
      '...oGgRRRRgGo...',
      '....ooGGGgoo....',
      '......oooo......',
      '................',
      '................',
    ],
    { o: '#0d0907', B: '#7a4b26', G: '#8ca1b8', g: '#4b5b6e', w: '#dbe8f5', R: '#9c1f21', r: '#de4537', h: '#ffb5a8' }
  ),
  forage: parseSprite16(
    [
      '..........ooo...',
      '.........oLLLo..',
      '........oLllLLo.',
      '....ooo.oLllLLo.',
      '...oLLLo.oLLLo..',
      '..oLllLLooLo....',
      '..oLllLLoLo.ooo.',
      '...oLLLoLo.oRrrO',
      '.....ooLoo.oRrrO',
      '....oooLo..oRRRO',
      '...oRRRoLo..ooo.',
      '..oRrrRoLo......',
      '..oRRRRoo.......',
      '...ooo.o........',
      '................',
      '................',
    ],
    { o: '#0d0907', L: '#366e32', l: '#7bc257', R: '#9e2121', r: '#eb5546', O: '#0d0907' }
  ),
  scroll: parseSprite16(
    [
      '....oooooooooo..',
      '...oPPpPPPPPPPo.',
      '..oPppPPPPiiiPo.',
      '..oPPPPPPPPPPPo.',
      '...ooPPPPiiiPPo.',
      '....oPPPPPPPPPo.',
      '....oPPiiiiPPPo.',
      '....oPPRRRPPPPo.',
      '....oPPRyRPPPPo.',
      '....oPPRRRiiiPo.',
      '....oPPPPPPPPPo.',
      '...oPPpPPPPPppo.',
      '..oPppPPPPPoo...',
      '..ooooooooo.....',
      '................',
      '................',
    ],
    { o: '#0d0907', P: '#e8d7b2', p: '#a88c5e', i: '#4a3520', R: '#9c2422', y: '#f5d472' }
  ),
};

export function PixelHudIcon({
  name,
  size = 16,
  className = '',
}: {
  name: PixelHudIconName;
  size?: number;
  className?: string;
}) {
  return <PixelCanvasIcon grid={HUD_ICON_SPRITES[name]} size={size} className={className} />;
}

/**
 * Stepped pixel-art bronze corner brackets & brass rivets for Diablo/Dungeon Siege panels.
 */
export function PixelCornerRivets({
  size = 12,
  tone = 'gold',
}: {
  size?: number;
  tone?: 'gold' | 'iron' | 'crimson';
}) {
  const outer = tone === 'crimson' ? '#9e322a' : tone === 'iron' ? '#63574a' : '#c9a156';
  const hi = tone === 'crimson' ? '#e06c60' : tone === 'iron' ? '#968776' : '#f2d896';
  const dark = '#120c08';

  const corner = (cls: string, transform?: string) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 6 6"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 ${cls}`}
      style={transform ? { transform } : undefined}
    >
      <rect x="0" y="0" width="6" height="2" fill={outer} />
      <rect x="0" y="0" width="2" height="6" fill={outer} />
      <rect x="0" y="0" width="4" height="1" fill={hi} />
      <rect x="0" y="0" width="1" height="4" fill={hi} />
      <rect x="2" y="2" width="2" height="2" fill={dark} />
      <rect x="2" y="2" width="1" height="1" fill={hi} />
    </svg>
  );

  return (
    <>
      {corner('-top-[2px] -left-[2px]')}
      {corner('-top-[2px] -right-[2px]', 'scaleX(-1)')}
      {corner('-bottom-[2px] -left-[2px]', 'scaleY(-1)')}
      {corner('-bottom-[2px] -right-[2px]', 'scale(-1,-1)')}
    </>
  );
}

/**
 * Ornate horizontal pixel-art filigree rule with centered diamond clasp.
 */
export function PixelFiligreeRule({
  tone = 'iron',
  className = '',
}: {
  tone?: 'iron' | 'parchment';
  className?: string;
}) {
  const lineColor = tone === 'parchment' ? 'bg-[#7d5a32]/55' : 'bg-[#7a5d35]/75';
  const hiColor = tone === 'parchment' ? '#8c2820' : '#d8b468';
  const rimColor = tone === 'parchment' ? '#4a3118' : '#3a2915';

  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden="true">
      <div className={`h-[2px] flex-1 ${lineColor}`} />
      <svg width="26" height="10" viewBox="0 0 13 5" shapeRendering="crispEdges" className="shrink-0">
        <rect x="0" y="2" width="3" height="1" fill={hiColor} />
        <rect x="10" y="2" width="3" height="1" fill={hiColor} />
        <rect x="5" y="0" width="3" height="5" fill={rimColor} />
        <rect x="4" y="1" width="5" height="3" fill={rimColor} />
        <rect x="6" y="1" width="1" height="3" fill={hiColor} />
        <rect x="5" y="2" width="3" height="1" fill={hiColor} />
      </svg>
      <div className={`h-[2px] flex-1 ${lineColor}`} />
    </div>
  );
}

/**
 * Stamped medieval pixel-art wax seal for the illuminated Journal tome.
 */
export function PixelWaxSeal({
  variant = 'crimson',
  size = 28,
  title,
}: {
  variant?: 'crimson' | 'emerald' | 'gold';
  size?: number;
  title?: string;
}) {
  const palettes = {
    crimson: { rim: '#3b0b0a', mid: '#8a1c19', hi: '#c93a32', stamp: '#f0b89e' },
    emerald: { rim: '#0d2916', mid: '#226138', hi: '#3a9157', stamp: '#c7f0cf' },
    gold: { rim: '#38250a', mid: '#9c7126', hi: '#d6a94b', stamp: '#fff0be' },
  };
  const p = palettes[variant];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="shrink-0 pixelated"
      aria-label={title}
    >
      {title && <title>{title}</title>}
      <rect x="3" y="0" width="6" height="12" fill={p.rim} />
      <rect x="1" y="2" width="10" height="8" fill={p.rim} />
      <rect x="0" y="4" width="12" height="4" fill={p.rim} />
      <rect x="3" y="1" width="6" height="10" fill={p.mid} />
      <rect x="2" y="2" width="8" height="8" fill={p.mid} />
      <rect x="1" y="4" width="10" height="4" fill={p.mid} />
      <rect x="3" y="2" width="5" height="2" fill={p.hi} />
      <rect x="2" y="3" width="2" height="4" fill={p.hi} />
      <rect x="4" y="4" width="4" height="4" fill={p.rim} opacity="0.45" />
      {variant === 'emerald' ? (
        <>
          <rect x="3" y="6" width="1" height="1" fill={p.stamp} />
          <rect x="4" y="7" width="1" height="1" fill={p.stamp} />
          <rect x="5" y="6" width="1" height="1" fill={p.stamp} />
          <rect x="6" y="5" width="1" height="1" fill={p.stamp} />
          <rect x="7" y="4" width="1" height="1" fill={p.stamp} />
          <rect x="8" y="3" width="1" height="1" fill={p.stamp} />
        </>
      ) : (
        <>
          <rect x="5" y="3" width="2" height="6" fill={p.stamp} />
          <rect x="3" y="5" width="6" height="2" fill={p.stamp} />
        </>
      )}
    </svg>
  );
}

/**
 * Diablo II-inspired detailed pixel-art glass Life / Mana Orb drawn on a crisp 42x42 logical canvas.
 */
export function PixelVitalOrb({
  variant,
  value,
  max,
  label,
  size = 84,
}: {
  variant: 'hp' | 'mp';
  value: number;
  max: number;
  label: string;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const isLowHp = variant === 'hp' && ratio > 0 && ratio <= 0.28;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const G = 42;
    const cx = 20.5;
    const cy = 20.5;
    const outerR = 19.6;
    const bezelR = 17.4;
    const glassR = 15.2;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      // Update pixel liquid shimmer at a crisp retro ~10 fps to save CPU
      if (now - lastDraw < 95 && lastDraw !== 0) {
        if (!reducedMotion) rafId = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const t = reducedMotion ? 0 : now * 0.0028;

      ctx.clearRect(0, 0, G, G);

      // Liquid palette (Crimson blood vs Arcane sapphire)
      const pal =
        variant === 'hp'
          ? {
              deep: '#330708',
              dark: '#630e10',
              mid: '#9e1c1b',
              bright: '#cf342b',
              glow: '#eb5e49',
              foam: '#ffaa8a',
            }
          : {
              deep: '#07142b',
              dark: '#0f2b5c',
              mid: '#1b4b94',
              bright: '#2d72cc',
              glow: '#549eed',
              foam: '#b0dcff',
            };

      const liquidBaseY = cy + glassR - ratio * (glassR * 2);

      for (let y = 0; y < G; y++) {
        for (let x = 0; x < G; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.hypot(dx, dy);

          if (dist > outerR) continue;

          // 1) Outer wrought-iron dark outline & forged rim
          if (dist > bezelR) {
            if (dist > outerR - 1.1) {
              ctx.fillStyle = '#080605';
            } else {
              // Beveled tarnished bronze/iron ring
              const light = (-dx - dy) / outerR;
              ctx.fillStyle =
                light > 0.35
                  ? '#b89152'
                  : light > -0.05
                    ? '#755832'
                    : light > -0.45
                      ? '#3f2e1c'
                      : '#211810';
            }
            ctx.fillRect(x, y, 1, 1);
            continue;
          }

          // 2) Inner iron bevel collar
          if (dist > glassR) {
            const light = (dx + dy) / bezelR;
            ctx.fillStyle =
              dist > glassR + 1.2
                ? '#140f0b'
                : light > 0.25
                  ? '#8a683a'
                  : '#2e2217';
            ctx.fillRect(x, y, 1, 1);
            continue;
          }

          // 3) Interior smoked glass sphere + pixel-dithered fluid
          const wave =
            ratio > 0.02 && ratio < 0.98
              ? Math.sin(x * 0.42 + t) * 0.9 + Math.cos(x * 0.23 - t * 1.4) * 0.45
              : 0;
          const surfY = liquidBaseY + wave;
          const bayer = ((x & 1) << 1) | (y & 1); // 0..3 ordered pixel dither

          if (y >= surfY && ratio > 0) {
            const distFromSurf = y - surfY;
            const sphereShade = Math.hypot((dx + 4.2) / glassR, (dy + 3.6) / glassR);
            const swirl =
              Math.sin(dx * 0.32 + dy * 0.24 + t * 0.9) * 0.14 +
              Math.cos(dx * 0.2 - dy * 0.36 - t * 0.7) * 0.1;

            if (distFromSurf < 1.15 && ratio < 0.98) {
              ctx.fillStyle = distFromSurf < 0.55 && bayer < 2 ? pal.foam : pal.glow;
            } else {
              const v = sphereShade + swirl + (bayer - 1.5) * 0.075;
              if (v < 0.34) ctx.fillStyle = pal.glow;
              else if (v < 0.58) ctx.fillStyle = pal.bright;
              else if (v < 0.84) ctx.fillStyle = pal.mid;
              else if (v < 1.08) ctx.fillStyle = pal.dark;
              else ctx.fillStyle = pal.deep;
            }
          } else {
            // Empty smoked-glass cavern inside the globe
            const shade = dist / glassR;
            ctx.fillStyle = shade > 0.82 ? '#090707' : shade > 0.52 ? '#120e0d' : '#1b1514';
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // 4) Crisp pixel-art glass specular highlight arc (top-left)
      const glint: Array<[number, number, string]> = [
        [12, 10, 'rgba(255,248,232,0.58)'],
        [13, 9, 'rgba(255,248,232,0.72)'],
        [14, 9, 'rgba(255,248,232,0.72)'],
        [15, 8, 'rgba(255,248,232,0.55)'],
        [16, 8, 'rgba(255,248,232,0.42)'],
        [11, 11, 'rgba(255,248,232,0.48)'],
        [10, 12, 'rgba(255,248,232,0.38)'],
        [10, 13, 'rgba(255,248,232,0.30)'],
        [12, 11, 'rgba(255,248,232,0.32)'],
        [13, 10, 'rgba(255,248,232,0.35)'],
        [9, 15, 'rgba(255,248,232,0.28)'],
      ];
      for (const [gx, gy, col] of glint) {
        ctx.fillStyle = col;
        ctx.fillRect(gx, gy, 1, 1);
      }

      // 5) Forged brass cardinal claws & rivets cradling the orb
      const rivets: Array<[number, number]> = [
        [20, 1],
        [20, 39],
        [1, 20],
        [39, 20],
        [7, 7],
        [33, 7],
        [7, 33],
        [33, 33],
      ];
      for (const [rx, ry] of rivets) {
        ctx.fillStyle = '#0a0705';
        ctx.fillRect(rx - 1, ry - 1, 4, 4);
        ctx.fillStyle = '#9c783d';
        ctx.fillRect(rx, ry, 2, 2);
        ctx.fillStyle = '#f2d896';
        ctx.fillRect(rx, ry, 1, 1);
      }

      // Gothic side & base cradle clasps
      ctx.fillStyle = '#5c4324';
      ctx.fillRect(16, 36, 10, 4);
      ctx.fillStyle = '#c9a156';
      ctx.fillRect(17, 36, 8, 2);
      ctx.fillStyle = '#f2d896';
      ctx.fillRect(19, 36, 4, 1);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [variant, ratio]);

  return (
    <div
      className={`relative flex flex-col items-center shrink-0 select-none ${isLowHp ? 'rpg-low-hp-pulse' : ''}`}
      title={`${label}: ${value} / ${max}`}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <canvas
          ref={canvasRef}
          width={42}
          height={42}
          style={{ width: size, height: size }}
          className="pixelated block drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]"
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span
            className="text-[12px] font-bold font-mono-tabular text-[#fff7e6]"
            style={{ textShadow: '0 1px 0 #000, 0 -1px 0 #000, 1px 0 0 #000, -1px 0 0 #000, 0 2px 4px #000' }}
          >
            {value}
          </span>
          <span
            className="text-[9px] font-mono-tabular text-[#e3d2b3]/90 mt-0.5"
            style={{ textShadow: '0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000' }}
          >
            /{max}
          </span>
        </div>
      </div>
      <div className="-mt-2 z-10 px-2 py-[1px] bg-[#16110d] border border-[#8a683a] text-[10px] font-display font-semibold text-[#ecd399] shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
        {label}
      </div>
    </div>
  );
}

/**
 * Pixel-art brass astrolabe medallion reflecting day/dusk/night and current weather.
 */
export function PixelAstrolabe({
  phaseLabel,
  weather,
  size = 38,
}: {
  phaseLabel: string;
  weather: WeatherType;
  size?: number;
}) {
  const isBlood = weather === 'blood_moon';
  const isNight = phaseLabel === 'Night';
  const isDusk = phaseLabel === 'Dusk';

  const sky = isBlood
    ? '#3b0b0c'
    : isNight
      ? '#0d152b'
      : isDusk
        ? '#45231b'
        : weather === 'rain' || weather === 'fog'
          ? '#242c38'
          : '#233d63';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="pixelated shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
      aria-hidden="true"
    >
      {/* Octagonal brass bezel */}
      <rect x="4" y="0" width="8" height="16" fill="#090706" />
      <rect x="2" y="1" width="12" height="14" fill="#090706" />
      <rect x="1" y="2" width="14" height="12" fill="#090706" />
      <rect x="0" y="4" width="16" height="8" fill="#090706" />

      <rect x="4" y="1" width="8" height="14" fill="#8f6c3a" />
      <rect x="2" y="2" width="12" height="12" fill="#8f6c3a" />
      <rect x="1" y="4" width="14" height="8" fill="#8f6c3a" />
      <rect x="4" y="1" width="6" height="1" fill="#e6c478" />
      <rect x="2" y="2" width="2" height="2" fill="#e6c478" />
      <rect x="1" y="4" width="1" height="4" fill="#c9a156" />

      {/* Inner sky disc */}
      <rect x="4" y="2" width="8" height="12" fill={sky} />
      <rect x="3" y="3" width="10" height="10" fill={sky} />
      <rect x="2" y="4" width="12" height="8" fill={sky} />

      {/* Celestial body */}
      {isBlood ? (
        <>
          <rect x="6" y="4" width="4" height="6" fill="#c42822" />
          <rect x="5" y="5" width="6" height="4" fill="#c42822" />
          <rect x="6" y="5" width="2" height="2" fill="#ff7362" />
          <rect x="9" y="8" width="1" height="1" fill="#6b0f0c" />
        </>
      ) : isNight ? (
        <>
          {/* Crescent moon + stars */}
          <rect x="6" y="4" width="4" height="6" fill="#e3e8f2" />
          <rect x="5" y="5" width="4" height="4" fill="#e3e8f2" />
          <rect x="8" y="5" width="3" height="4" fill={sky} />
          <rect x="4" y="4" width="1" height="1" fill="#f7e4a1" />
          <rect x="11" y="4" width="1" height="1" fill="#cfd9eb" />
          <rect x="11" y="9" width="1" height="1" fill="#f7e4a1" />
        </>
      ) : (
        <>
          {/* Golden day sun / amber dusk sun */}
          <rect x="6" y="5" width="4" height="4" fill={isDusk ? '#e07a34' : '#f5cf64'} />
          <rect x="7" y="6" width="2" height="2" fill={isDusk ? '#ffbd69' : '#fff5c4'} />
          <rect x="7" y="3" width="2" height="1" fill={isDusk ? '#d16228' : '#f2bd46'} />
          <rect x="7" y="10" width="2" height="1" fill={isDusk ? '#d16228' : '#f2bd46'} />
          <rect x="4" y="6" width="1" height="2" fill={isDusk ? '#d16228' : '#f2bd46'} />
          <rect x="11" y="6" width="1" height="2" fill={isDusk ? '#d16228' : '#f2bd46'} />
        </>
      )}

      {/* Weather overlay accents */}
      {weather === 'rain' && (
        <>
          <rect x="4" y="10" width="1" height="2" fill="#82b4e8" />
          <rect x="7" y="11" width="1" height="2" fill="#82b4e8" />
          <rect x="10" y="10" width="1" height="2" fill="#82b4e8" />
        </>
      )}
      {weather === 'frost_gale' && (
        <>
          <rect x="4" y="9" width="1" height="1" fill="#d4f1ff" />
          <rect x="7" y="11" width="2" height="1" fill="#d4f1ff" />
          <rect x="11" y="10" width="1" height="1" fill="#d4f1ff" />
        </>
      )}
      {weather === 'fog' && (
        <>
          <rect x="3" y="10" width="10" height="1" fill="#9fb0ad" opacity="0.7" />
          <rect x="4" y="12" width="8" height="1" fill="#7c8f8c" opacity="0.7" />
        </>
      )}

      {/* Cardinal brass pips */}
      <rect x="7" y="1" width="2" height="1" fill="#fff0b8" />
      <rect x="7" y="14" width="2" height="1" fill="#523a1d" />
      <rect x="1" y="7" width="1" height="2" fill="#f0cf7b" />
      <rect x="14" y="7" width="1" height="2" fill="#523a1d" />
    </svg>
  );
}
