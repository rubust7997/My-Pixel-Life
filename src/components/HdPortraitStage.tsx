import { useEffect, useRef } from 'react';
import { CharacterGender, RaceId, WeatherType, WorldNPC } from '../types/game';
import {
  drawHdNpcPortrait,
  drawHdSceneBackdrop,
  parsePortraitMood,
  PortraitMood,
  resolveSceneBackdropKind,
  SceneBackdropKind,
} from '../engine/hdPortraits';

interface SceneTopBarProps {
  day: number;
  season?: string;
  locationName: string;
  phase: string;
  weather: WeatherType | string;
}

function getWeatherShortLabel(weather: WeatherType | string): string {
  switch (weather) {
    case 'rain':
      return 'Rain';
    case 'frost_gale':
      return 'Frost Gale';
    case 'blood_moon':
      return 'Blood Moon';
    default:
      return 'Clear';
  }
}

export function SceneTopBar({ day, season, locationName, phase, weather }: SceneTopBarProps) {
  return (
    <div className="rpg-header-band flex items-center justify-between gap-3 px-4 py-2 text-xs select-none shrink-0">
      <div className="flex items-center gap-2 font-mono-tabular text-[#f0cf7b] font-semibold tracking-wide shrink-0">
        <span>DAY {day}</span>
        {season && (
          <>
            <span className="text-[#6f5737]" aria-hidden="true">/</span>
            <span className="text-[#ccb896] font-normal">{season}</span>
          </>
        )}
      </div>

      <div className="font-display text-sm sm:text-base font-bold text-[#f6ecd7] tracking-wide truncate text-center">
        {locationName}
      </div>

      <div className="flex items-center gap-2 font-mono-tabular text-[#d9c7a4] shrink-0">
        <span>{phase}</span>
        <span className="text-[#6f5737]" aria-hidden="true">·</span>
        <span className={weather === 'blood_moon' ? 'text-[#ee8a7e] font-semibold' : 'text-[#bfa989]'}>
          {getWeatherShortLabel(weather)}
        </span>
      </div>
    </div>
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
  moodText?: string | null;
  speaking?: boolean;
  sceneOverride?: SceneBackdropKind;
  phase: string;
  weather: WeatherType | string;
  biome?: string;
  heightClassName?: string;
  nameplateRight?: React.ReactNode;
  children?: React.ReactNode;
}

export function HdPortraitStage({
  npc,
  moodText,
  speaking = false,
  sceneOverride,
  phase,
  weather,
  biome,
  heightClassName = 'h-[230px] sm:h-[270px]',
  nameplateRight,
  children,
}: HdPortraitStageProps) {
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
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

  useEffect(() => {
    let rafId = 0;
    let mounted = true;
    const startMs = performance.now();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (nowMs: number) => {
      if (!mounted) return;
      const t = prefersReduced ? 0 : (nowMs - startMs) / 1000;

      // Natural blinking cycle (~every 3.8s)
      const blinkMod = t % 3.8;
      let blinkAmount = 0;
      if (!prefersReduced && blinkMod > 3.62) {
        const p = (blinkMod - 3.62) / 0.18;
        blinkAmount = p < 0.5 ? p * 2 : (1 - p) * 2;
      }

      const bgCanvas = backdropRef.current;
      if (bgCanvas) {
        const bgCtx = bgCanvas.getContext('2d');
        if (bgCtx) {
          drawHdSceneBackdrop(bgCtx, bgCanvas.width, bgCanvas.height, {
            scene,
            phase,
            weather,
            timeSec: t,
          });
        }
      }

      const pCanvas = portraitRef.current;
      if (pCanvas) {
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          drawHdNpcPortrait(pCtx, pCanvas.width, pCanvas.height, npc, mood, blinkAmount, t, speaking);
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
  }, [npc, mood, speaking, scene, phase, weather]);

  return (
    <div className={`relative w-full overflow-hidden border-b-2 border-[#6b502d] bg-[#0b0908] ${heightClassName}`}>
      <canvas
        ref={backdropRef}
        width={760}
        height={300}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Centered HD Bust-Up NPC Portrait */}
      <div className="relative z-10 w-full h-full flex items-end justify-center pointer-events-none">
        <canvas
          ref={portraitRef}
          width={340}
          height={330}
          className="h-[96%] w-auto max-w-[340px] object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* Bottom dark vignette for clean nameplate contrast */}
      <div
        className="absolute inset-x-0 bottom-0 h-14 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(10,8,6,0) 0%, rgba(10,8,6,0.88) 100%)' }}
      />

      {/* Speaker nameplate & optional slot */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-base sm:text-lg font-bold text-[#f7ecd6] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] truncate">
            {npc.name}
          </div>
          {npc.roleTitle && (
            <div className="text-[11px] text-[#d5bf96] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] truncate">
              {npc.roleTitle}
            </div>
          )}
        </div>
        {nameplateRight && <div className="shrink-0">{nameplateRight}</div>}
      </div>

      {children}
    </div>
  );
}
