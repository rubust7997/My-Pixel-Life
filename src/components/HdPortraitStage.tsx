import { useEffect, useMemo, useRef, useState } from 'react';
import { CharacterGender, RaceId, WeatherType, WorldNPC } from '../types/game';
import {
  drawHdSceneBackdrop,
  parsePortraitMood,
  PortraitMood,
  resolveSceneBackdropKind,
  SceneBackdropKind,
} from '../engine/hdPortraits';
import { resolveAnimePortraitSpec } from '../engine/animePortraitSpecs';
import { loadAnimePortraitImage, preloadAllAnimePortraits } from './animePortraitAssets';
import {
  buildCutoutCanvas,
  CachedAnimeCutout,
  PortraitPoseHint,
  renderAnimePortraitFrame,
} from './animePortraitRenderer';

interface CelestialEmblemProps {
  phase: string;
  weather: WeatherType | string;
}

function CelestialWeatherEmblem({ phase, weather }: CelestialEmblemProps) {
  const p = (phase ?? 'Day').toLowerCase();
  const w = (weather ?? 'clear').toLowerCase();

  if (w === 'blood_moon') {
    return (
      <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label="Blood Moon">
        <circle cx="20" cy="14" r="8.5" fill="#d9382e" stroke="#ff9d8f" strokeWidth="1.4" />
        <circle cx="17" cy="13" r="6" fill="#4f0d12" />
        <circle cx="8" cy="8" r="1.3" fill="#ffb8ad" />
        <circle cx="11" cy="21" r="1.1" fill="#ffb8ad" />
      </svg>
    );
  }

  if (w === 'rain') {
    return (
      <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label="Rain">
        <path
          d="M11 16h15a5 5 0 0 0 .5-10 6.5 6.5 0 0 0-12.4-1.5A4.5 4.5 0 0 0 11 16Z"
          fill="#c4d6ef"
          stroke="#5c769c"
          strokeWidth="1.2"
        />
        <line x1="12" y1="19" x2="10" y2="25" stroke="#85c4ff" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="19" y1="19" x2="17" y2="25" stroke="#85c4ff" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="25" y1="19" x2="23" y2="25" stroke="#85c4ff" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (w === 'frost_gale') {
    return (
      <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label="Frost Gale">
        <g stroke="#d2eeff" strokeWidth="1.6" strokeLinecap="round">
          <line x1="18" y1="4" x2="18" y2="24" />
          <line x1="9" y1="9" x2="27" y2="19" />
          <line x1="27" y1="9" x2="9" y2="19" />
        </g>
        <circle cx="18" cy="14" r="2.2" fill="#ffffff" />
      </svg>
    );
  }

  if (p.includes('night') || p.includes('midnight')) {
    return (
      <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label="Night">
        {/* Crescent moon + twinkling stars inspired by handheld VN evening plaque */}
        <path
          d="M23.5 5.5a8.5 8.5 0 1 0 7 13.3 7 7 0 0 1-7-13.3Z"
          fill="#f2f6ff"
          stroke="#86a4d4"
          strokeWidth="1"
        />
        <path d="M10 7l.9 2.1L13 10l-2.1.9L10 13l-.9-2.1L7 10l2.1-.9Z" fill="#dbe9ff" />
        <path d="M13.5 16.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6Z" fill="#c7dcff" />
      </svg>
    );
  }

  if (p.includes('dusk') || p.includes('evening')) {
    return (
      <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label="Dusk">
        <circle cx="18" cy="15" r="6.8" fill="#ffb35c" stroke="#ffe09e" strokeWidth="1.2" />
        <line x1="5" y1="21.5" x2="31" y2="21.5" stroke="#9ab2d4" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 28" className="w-8 h-6" aria-label={phase}>
      <circle cx="18" cy="14" r="6" fill="#ffe175" stroke="#fff3be" strokeWidth="1.2" />
      <g stroke="#ffdf70" strokeWidth="1.5" strokeLinecap="round">
        <line x1="18" y1="3.5" x2="18" y2="6" />
        <line x1="18" y1="22" x2="18" y2="24.5" />
        <line x1="7.5" y1="14" x2="10" y2="14" />
        <line x1="26" y1="14" x2="28.5" y2="14" />
        <line x1="10.6" y1="6.6" x2="12.4" y2="8.4" />
        <line x1="23.6" y1="19.6" x2="25.4" y2="21.4" />
        <line x1="25.4" y1="6.6" x2="23.6" y2="8.4" />
        <line x1="12.4" y1="19.6" x2="10.6" y2="21.4" />
      </g>
    </svg>
  );
}

interface HdPortraitStageProps {
  npc: {
    id: string;
    name: string;
    spriteKey: string;
    occupation?: WorldNPC['occupation'];
    faction?: WorldNPC['faction'];
    factionId?: WorldNPC['factionId'];
    race?: RaceId;
    gender?: CharacterGender;
    guardKind?: 'spearman' | 'archer';
    isElder?: boolean;
    roleTitle?: string;
  };
  day?: number;
  season?: string;
  locationName?: string;
  moodText?: string | null;
  speaking?: boolean;
  sceneOverride?: SceneBackdropKind;
  phase: string;
  weather: WeatherType | string;
  biome?: string;
  crimsonTint?: boolean;
  poseHint?: PortraitPoseHint;
  relationship?: {
    status?: string;
    affinity?: number;
    romance?: number;
    married?: boolean;
  };
  npcState?: {
    introduced?: boolean;
    fluencyPct?: number;
    hpPct?: number;
  };
  heightClassName?: string;
  children?: React.ReactNode;
}

export function HdPortraitStage({
  npc,
  day = 1,
  season,
  locationName,
  moodText,
  speaking = false,
  sceneOverride,
  phase,
  weather,
  biome,
  crimsonTint = false,
  poseHint = 'idle',
  relationship,
  npcState,
  heightClassName = 'h-[280px] sm:h-[345px]',
  children,
}: HdPortraitStageProps) {
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutRef = useRef<CachedAnimeCutout | null>(null);
  const [portraitReady, setPortraitReady] = useState(false);

  const mood: PortraitMood = parsePortraitMood(moodText);
  const scene: SceneBackdropKind =
    sceneOverride ??
    resolveSceneBackdropKind({
      occupation: npc.occupation,
      faction: npc.faction,
      factionId: npc.factionId,
      spriteKey: npc.spriteKey,
      isElder: npc.isElder,
      biome,
    });

  const animeSpec = useMemo(
    () =>
      resolveAnimePortraitSpec({
        id: npc.id,
        name: npc.name,
        spriteKey: npc.spriteKey,
        occupation: npc.occupation,
        faction: npc.faction,
        factionId: npc.factionId,
        race: npc.race,
        gender: npc.gender,
        guardKind: npc.guardKind,
        isElder: npc.isElder,
        roleTitle: npc.roleTitle,
      }),
    [
      npc.id,
      npc.name,
      npc.spriteKey,
      npc.occupation,
      npc.faction,
      npc.factionId,
      npc.race,
      npc.gender,
      npc.guardKind,
      npc.isElder,
      npc.roleTitle,
    ]
  );

  useEffect(() => {
    preloadAllAnimePortraits();
  }, []);

  useEffect(() => {
    let active = true;
    setPortraitReady(false);
    loadAnimePortraitImage(animeSpec.baseId)
      .then((img) => {
        if (!active) return;
        cutoutRef.current = buildCutoutCanvas(img, animeSpec);
        setPortraitReady(true);
      })
      .catch(() => {
        if (!active) return;
        cutoutRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [animeSpec]);

  const startMsRef = useRef<number | null>(null);
  const latestRef = useRef({
    mood,
    speaking,
    scene,
    phase,
    weather,
    animeSpec,
    crimsonTint,
    poseHint,
    relationship,
    npcState,
  });
  latestRef.current = {
    mood,
    speaking,
    scene,
    phase,
    weather,
    animeSpec,
    crimsonTint,
    poseHint,
    relationship,
    npcState,
  };

  useEffect(() => {
    let rafId = 0;
    let mounted = true;
    if (startMsRef.current === null) {
      startMsRef.current = performance.now();
    }
    let lastDrawMs = -1000;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (nowMs: number) => {
      if (!mounted) return;
      if (prefersReduced || nowMs - lastDrawMs >= 42) {
        lastDrawMs = nowMs;
        const t = prefersReduced ? 0 : (nowMs - (startMsRef.current ?? nowMs)) / 1000;
        const cur = latestRef.current;

        // Natural smooth blinking cycle (~every 3.6s, 0.24s eased lid sweep)
        const blinkMod = t % 3.6;
        let blinkAmount = 0;
        if (!prefersReduced && blinkMod > 3.36) {
          const p = (blinkMod - 3.36) / 0.24;
          blinkAmount = Math.pow(Math.sin(p * Math.PI), 0.85);
        }

        const bgCanvas = backdropRef.current;
        if (bgCanvas) {
          const bgCtx = bgCanvas.getContext('2d');
          if (bgCtx) {
            bgCtx.imageSmoothingEnabled = false;
            drawHdSceneBackdrop(bgCtx, bgCanvas.width, bgCanvas.height, {
              scene: cur.scene,
              phase: cur.phase,
              weather: cur.weather,
              timeSec: t,
            });
          }
        }

        const pCanvas = portraitRef.current;
        const cutout = cutoutRef.current;
        if (pCanvas && cutout) {
          const pCtx = pCanvas.getContext('2d');
          if (pCtx) {
            pCtx.imageSmoothingEnabled = true;
            pCtx.imageSmoothingQuality = 'high';
            renderAnimePortraitFrame(pCtx, pCanvas.width, pCanvas.height, {
              cutout,
              spec: cur.animeSpec,
              mood: cur.mood,
              blinkAmount,
              timeSec: t,
              speaking: cur.speaking,
              crimsonTint: cur.crimsonTint,
              poseHint: cur.poseHint,
              relationship: cur.relationship,
              npcState: cur.npcState,
              scene: cur.scene,
              phase: cur.phase,
              weather: cur.weather,
            });
          }
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
    };
  }, [portraitReady]);

  const dayCode = `DAY ${day}`;
  const weatherTooltip = `${season ? `${season} · ` : ''}${phase} · ${weather.replace(/_/g, ' ')}`;

  return (
    <div className={`relative w-full overflow-hidden bg-[#080d17] select-none shrink-0 ${heightClassName}`}>
      {/* Atmospheric Animated Scene Backdrop */}
      <canvas
        ref={backdropRef}
        width={576}
        height={270}
        className="absolute inset-0 w-full h-full object-cover pixelated opacity-80"
      />

      {/* Subtle central focus vignette so crisp anime character illustration pops off the background */}
      <div
        className="absolute inset-0 z-[3] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(8, 12, 24, 0.14) 0%, rgba(7, 10, 20, 0.56) 85%)',
        }}
      />

      {crimsonTint && (
        <div
          className="absolute inset-0 z-[5] pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(165, 22, 22, 0.12) 0%, rgba(120, 12, 16, 0.52) 100%)',
          }}
        />
      )}

      {/* High-Resolution Cel-Shaded Anime Bust + Live Expression Rig */}
      <div className="relative z-10 w-full h-full flex items-end justify-center pointer-events-none">
        <canvas
          ref={portraitRef}
          width={540}
          height={540}
          className={`h-full w-auto max-w-full object-contain transition-opacity duration-150 ${
            portraitReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* GX-Style Corner Plaques + Floating Location Title directly over sky art */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between pointer-events-none">
        <div
          className="ds-corner-plaque px-3 py-1.5 rounded-br-md font-mono-tabular font-extrabold text-sm sm:text-base tracking-wider text-[#f4f8ff]"
          title={weatherTooltip}
        >
          {dayCode}
        </div>

        {locationName && (
          <div className="ds-location-title px-3 pt-1.5 font-display text-base sm:text-xl font-bold tracking-wide text-center truncate max-w-[62%]">
            {locationName}
          </div>
        )}

        <div
          className="ds-corner-plaque px-2.5 py-1 rounded-bl-md flex items-center justify-center"
          title={weatherTooltip}
        >
          <CelestialWeatherEmblem phase={phase} weather={weather} />
        </div>
      </div>

      {children}
    </div>
  );
}
