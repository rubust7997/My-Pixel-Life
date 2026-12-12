import { useEffect, useMemo, useRef, useState } from 'react';
import { ArmorClassTier, ArmorDef, CharacterSave, ShieldDef, WeaponDef } from '../types/game';
import { resolveAnimePortraitSpec } from '../engine/animePortraitSpecs';
import { loadAnimePortraitImage, preloadAllAnimePortraits } from './animePortraitAssets';
import {
  buildCutoutCanvas,
  CachedAnimeCutout,
  renderAnimeHeroArmorShowcase,
} from './animePortraitRenderer';

interface AnimeArmorShowcaseProps {
  character: CharacterSave;
  armorClass: ArmorClassTier | 'unarmored';
  equippedChest: ArmorDef | null;
  equippedHelm: ArmorDef | null;
  equippedWeapon: WeaponDef | null;
  equippedOffhandWeapon?: WeaponDef | null;
  equippedShield: ShieldDef | null;
  totalDefense: number;
  classLabel?: string;
}

export function AnimeArmorShowcase({
  character,
  armorClass,
  equippedChest,
  equippedHelm,
  equippedWeapon,
  equippedOffhandWeapon = null,
  equippedShield,
  totalDefense,
  classLabel,
}: AnimeArmorShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutRef = useRef<CachedAnimeCutout | null>(null);
  const [ready, setReady] = useState(false);

  // Route player hero's equipped armor weight & race/gender into the matching anime archetype
  const heroSpec = useMemo(() => {
    const isHeavy = armorClass === 'plate' || armorClass === 'heavy';
    const occHint = isHeavy
      ? 'guard'
      : armorClass === 'cloth'
        ? 'scholar'
        : armorClass === 'medium' || armorClass === 'light'
          ? 'hunter'
          : 'villager';
    return resolveAnimePortraitSpec({
      id: character.id,
      name: character.name,
      spriteKey: isHeavy ? 'vanguard' : occHint,
      occupation: occHint,
      race: character.race,
      gender: character.gender,
      isPlayerHero: true,
    });
  }, [character.id, character.name, character.race, character.gender, armorClass]);

  useEffect(() => {
    preloadAllAnimePortraits();
  }, []);

  useEffect(() => {
    let active = true;
    setReady(false);
    loadAnimePortraitImage(heroSpec.baseId)
      .then((img) => {
        if (!active) return;
        cutoutRef.current = buildCutoutCanvas(img, heroSpec);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        cutoutRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [heroSpec]);

  const latestRef = useRef({
    heroSpec,
    armorClass,
    equippedChest,
    equippedHelm,
    equippedWeapon,
    equippedOffhandWeapon,
    equippedShield,
  });
  latestRef.current = {
    heroSpec,
    armorClass,
    equippedChest,
    equippedHelm,
    equippedWeapon,
    equippedOffhandWeapon,
    equippedShield,
  };

  useEffect(() => {
    let rafId = 0;
    let mounted = true;
    const startMs = performance.now();
    let lastDraw = -1000;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const tick = (nowMs: number) => {
      if (!mounted) return;
      if (prefersReduced || nowMs - lastDraw >= 45) {
        lastDraw = nowMs;
        const t = prefersReduced ? 0 : (nowMs - startMs) / 1000;
        const blinkMod = t % 3.8;
        let blinkAmount = 0;
        if (!prefersReduced && blinkMod > 3.56) {
          const p = (blinkMod - 3.56) / 0.24;
          blinkAmount = Math.pow(Math.sin(p * Math.PI), 0.85);
        }
        const c = canvasRef.current;
        const cutout = cutoutRef.current;
        if (c && cutout) {
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            const cur = latestRef.current;
            renderAnimeHeroArmorShowcase(ctx, c.width, c.height, {
              cutout,
              spec: cur.heroSpec,
              armorClass: cur.armorClass,
              equippedChest: cur.equippedChest,
              equippedHelm: cur.equippedHelm,
              equippedWeapon: cur.equippedWeapon,
              equippedOffhandWeapon: cur.equippedOffhandWeapon,
              equippedShield: cur.equippedShield,
              timeSec: t,
              blinkAmount,
            });
          }
        }
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
    };
  }, [ready]);

  const tierTitle =
    equippedChest?.name ??
    (armorClass === 'plate' || armorClass === 'heavy'
      ? 'Heavy Plate Attire'
      : armorClass === 'cloth'
        ? 'Arcane Vestments'
        : armorClass === 'medium' || armorClass === 'light'
          ? 'Reinforced Brigandine'
          : 'Frontier Tunic');

  return (
    <div className="relative w-full h-48 bg-[#0b101d] border border-[#5e472d] overflow-hidden flex items-end justify-center">
      <div
        className="absolute inset-0 pointer-events-none opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at 50% 38%, rgba(44, 64, 108, 0.42) 0%, rgba(10, 13, 22, 0.94) 85%)',
        }}
      />
      <canvas
        ref={canvasRef}
        width={420}
        height={380}
        className={`relative z-10 h-full w-auto max-w-full object-contain transition-opacity duration-150 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-x-0 bottom-0 z-20 px-2.5 py-1.5 bg-gradient-to-t from-[#080b14] via-[#080b14]/88 to-transparent flex items-center justify-between gap-2 text-[10px]">
        <span className="font-display font-bold text-[#f4dfb1] truncate">
          {tierTitle}
        </span>
        <span className="font-mono-tabular font-semibold text-[#9fd2ff] shrink-0">
          {classLabel ? `${classLabel} · ` : ''}{totalDefense} DEF
        </span>
      </div>
    </div>
  );
}
