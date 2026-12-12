import { memo, useEffect, useRef } from 'react';
import { AnimalKind, CharacterGender, CharacterSave, Enemy, EnemyKind, PaperDollView, PixelGrid16, RaceId, WeaponKind, WorldAnimal } from '../types/game';
import {
  DEFAULT_HERO_SPRITE,
  isValidSpriteGrid,
  NAMED_SPRITES,
  SPRITE_ASHBORN_HERO,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
} from '../engine/pixelArt';
import { isTwoHandedWeapon } from '../engine/catalog';
import {
  drawAnimalPaperDoll,
  drawEnemyPaperDoll,
  drawPaperDoll,
} from '../engine/paperDoll';
import {
  buildPortraitAlignedHeroPaperDollSpec,
  buildPortraitAlignedNpcPaperDollSpec,
} from '../engine/animePortraitSpecs';

export type PaperDollPose = 'idle' | 'walk' | 'swing' | 'block';

interface PixelCanvasIconProps {
  grid: PixelGrid16;
  size?: number;
  className?: string;
}

export const PixelCanvasIcon = memo(function PixelCanvasIcon({ grid, size = 32, className = '' }: PixelCanvasIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const dim = grid.length === 1024 ? 32 : 16;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, dim, dim);
    const len = dim * dim;
    let minX = dim;
    let minY = dim;
    let maxX = -1;
    let maxY = -1;
    for (let i = 0; i < len; i++) {
      if (!grid[i]) continue;
      const x = i % dim;
      const y = Math.floor(i / dim);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (maxX < minX) return;
    const dx = Math.floor((dim - (maxX - minX + 1)) / 2) - minX;
    const dy = Math.floor((dim - (maxY - minY + 1)) / 2) - minY;
    for (let i = 0; i < len; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect((i % dim) + dx, Math.floor(i / dim) + dy, 1, 1);
    }
  }, [grid, dim]);

  return (
    <canvas
      ref={ref}
      width={dim}
      height={dim}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
});

interface LayeredHeroIconProps {
  character: CharacterSave;
  size?: number;
  className?: string;
  overrideHeroGrid?: PixelGrid16;
  overrideWeaponSprite?: PixelGrid16 | null;
  overrideWeaponKind?: WeaponKind;
  overrideWeaponTwoHanded?: boolean;
  overrideOffhandWeaponSprite?: PixelGrid16 | null;
  overrideOffhandWeaponKind?: WeaponKind;
  overrideShieldSprite?: PixelGrid16 | null;
  overrideArmorSprites?: {
    helm?: PixelGrid16 | null;
    chest?: PixelGrid16 | null;
    legs?: PixelGrid16 | null;
    boots?: PixelGrid16 | null;
    belt?: PixelGrid16 | null;
  };
  overridePaperDollViews?: CharacterSave['paperDollViews'];
  overrideGender?: CharacterGender;
  hideArmorOverlays?: boolean;
  view?: PaperDollView;
  pose?: PaperDollPose;
  animTime?: number;
}

export const LayeredHeroIcon = memo(function LayeredHeroIcon({
  character,
  size = 36,
  className = '',
  overrideHeroGrid,
  overrideWeaponSprite,
  overrideWeaponKind,
  overrideWeaponTwoHanded,
  overrideOffhandWeaponSprite,
  overrideOffhandWeaponKind,
  overrideShieldSprite,
  overrideArmorSprites,
  overridePaperDollViews,
  overrideGender,
  hideArmorOverlays = false,
  view = 'center',
  pose = 'idle',
  animTime = 0,
}: LayeredHeroIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  const helmDef = character.armors.find((a) => a.id === character.equippedArmor.helm);
  const chestDef = character.armors.find((a) => a.id === character.equippedArmor.chest);
  const legsDef = character.armors.find((a) => a.id === character.equippedArmor.legs);
  const bootsDef = character.armors.find((a) => a.id === character.equippedArmor.boots);
  const beltDef = character.armors.find((a) => a.id === character.equippedArmor.belt);
  const weaponDef = character.weapons.find((w) => w.id === character.equippedWeaponId);
  const twoHanded =
    overrideWeaponTwoHanded !== undefined
      ? overrideWeaponTwoHanded
      : overrideWeaponKind
        ? overrideWeaponSprite === null
          ? false
          : isTwoHandedWeapon({ kind: overrideWeaponKind, twoHanded: weaponDef?.kind === overrideWeaponKind ? weaponDef?.twoHanded : undefined })
        : isTwoHandedWeapon(weaponDef);
  const offhandWeaponDef =
    !twoHanded && !character.equippedShieldId && character.equippedOffhandWeaponId
      ? character.weapons.find((w) => w.id === character.equippedOffhandWeaponId)
      : undefined;
  const shieldDef = !twoHanded ? character.shields.find((s) => s.id === character.equippedShieldId) : undefined;
  const base =
    overrideHeroGrid && isValidSpriteGrid(overrideHeroGrid)
      ? overrideHeroGrid
      : isValidSpriteGrid(character.sprite)
        ? character.sprite
        : NAMED_SPRITES.hero;

  const finalWeaponSprite =
    overrideWeaponSprite !== undefined ? overrideWeaponSprite : weaponDef?.sprite ?? null;
  const finalWeaponKind = overrideWeaponKind ?? weaponDef?.kind;
  const finalOffhandSprite =
    overrideOffhandWeaponSprite !== undefined
      ? overrideOffhandWeaponSprite
      : offhandWeaponDef?.sprite ?? null;
  const finalOffhandKind = overrideOffhandWeaponKind ?? offhandWeaponDef?.kind;
  const finalShieldSprite =
    overrideShieldSprite !== undefined ? overrideShieldSprite : shieldDef?.sprite ?? null;

  const finalHelmSprite =
    overrideArmorSprites?.helm !== undefined ? overrideArmorSprites.helm : helmDef?.sprite;
  const finalChestSprite =
    overrideArmorSprites?.chest !== undefined ? overrideArmorSprites.chest : chestDef?.sprite;
  const finalLegsSprite =
    overrideArmorSprites?.legs !== undefined ? overrideArmorSprites.legs : legsDef?.sprite;
  const finalBootsSprite =
    overrideArmorSprites?.boots !== undefined ? overrideArmorSprites.boots : bootsDef?.sprite;
  const finalBeltSprite =
    overrideArmorSprites?.belt !== undefined ? overrideArmorSprites.belt : beltDef?.sprite;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 42, 48);
    const activeViews = overridePaperDollViews ?? character.paperDollViews;
    const armorSpritesObj = hideArmorOverlays
      ? undefined
      : {
          helm: finalHelmSprite,
          chest: finalChestSprite,
          legs: finalLegsSprite,
          boots: finalBootsSprite,
          belt: finalBeltSprite,
        };
    const armorDefsObj = hideArmorOverlays
      ? undefined
      : {
          helm: helmDef,
          chest: chestDef,
          legs: legsDef,
          boots: bootsDef,
          belt: beltDef,
        };
    const spec = buildPortraitAlignedHeroPaperDollSpec({
      id: character.id,
      name: character.name,
      heroGrid: base,
      race: character.race,
      gender: overrideGender ?? character.gender ?? 'male',
      armorSprites: armorSpritesObj,
      armorDefs: armorDefsObj,
    });
    const isWalk = pose === 'walk';
    const isSwing = pose === 'swing';
    const isBlock = pose === 'block';
    const swingDuration = 0.28;
    const swingTimer = isSwing ? (animTime % 0.65 < 0.28 ? 0.28 - (animTime % 0.65) : 0) : 0;

    ctx.save();
    ctx.translate(21, 32);
    drawPaperDoll(ctx, spec, {
      view,
      baseViewGrids: activeViews,
      hideArmorOverlays,
      armorSprites: armorSpritesObj,
      armorDefs: armorDefsObj,
      walkPhase: isWalk ? animTime * 0.65 : 0,
      isMoving: isWalk,
      swingTimer,
      swingDuration,
      blocking: isBlock,
      showWeaponsInSwing: true,
      weaponSprite: hideArmorOverlays ? null : finalWeaponSprite,
      weaponKind: finalWeaponKind,
      offhandWeaponSprite: hideArmorOverlays ? null : finalOffhandSprite,
      offhandWeaponKind: finalOffhandKind,
      shieldSprite: hideArmorOverlays ? null : finalShieldSprite,
    });
    ctx.restore();
  }, [
    base,
    character.id,
    character.name,
    character.race,
    character.gender,
    overrideGender,
    character.paperDollViews,
    overridePaperDollViews,
    hideArmorOverlays,
    view,
    helmDef,
    chestDef,
    legsDef,
    bootsDef,
    beltDef,
    finalHelmSprite,
    finalChestSprite,
    finalLegsSprite,
    finalBootsSprite,
    finalBeltSprite,
    finalWeaponSprite,
    finalWeaponKind,
    finalOffhandSprite,
    finalOffhandKind,
    finalShieldSprite,
    pose,
    animTime,
  ]);

  const width = Math.round((size * 42) / 48);
  return (
    <canvas
      ref={ref}
      width={42}
      height={48}
      style={{ width, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
});

interface PaperDollPortraitProps {
  id: string;
  name: string;
  spriteKey: string;
  occupation?: string;
  race?: RaceId;
  gender?: CharacterGender;
  guardKind?: 'spearman' | 'archer';
  isElder?: boolean;
  size?: number;
  className?: string;
}

export function PaperDollPortrait({
  id,
  name,
  spriteKey,
  occupation,
  race,
  gender,
  guardKind,
  isElder,
  size = 38,
  className = '',
}: PaperDollPortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 34, 44);
    const spec = buildPortraitAlignedNpcPaperDollSpec({
      id,
      name,
      spriteKey,
      occupation,
      race,
      gender,
      guardKind,
      isElder,
    });
    ctx.save();
    ctx.translate(17, 30);
    drawPaperDoll(ctx, spec, {});
    ctx.restore();
  }, [id, name, spriteKey, occupation, race, gender, guardKind, isElder]);

  const width = Math.round((size * 34) / 44);
  return (
    <canvas
      ref={ref}
      width={34}
      height={44}
      style={{ width, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}

interface RacePaperDollPreviewProps {
  race: RaceId;
  gender?: CharacterGender;
  view?: PaperDollView;
  size?: number;
  className?: string;
}

export function RacePaperDollPreview({
  race,
  gender = 'male',
  view = 'center',
  size = 44,
  className = '',
}: RacePaperDollPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 36, 46);
    const heroGrid =
      race === 'elf'
        ? SPRITE_ELF_HERO
        : race === 'dwarf'
          ? SPRITE_DWARF_HERO
          : race === 'ashborn'
            ? SPRITE_ASHBORN_HERO
            : DEFAULT_HERO_SPRITE;
    const spec = buildPortraitAlignedHeroPaperDollSpec({
      heroGrid,
      race,
      gender,
    });
    ctx.save();
    ctx.translate(18, 31);
    drawPaperDoll(ctx, spec, { view });
    ctx.restore();
  }, [race, gender, view]);

  const width = Math.round((size * 36) / 46);
  return (
    <canvas
      ref={ref}
      width={36}
      height={46}
      style={{ width, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}

interface EnemyPaperDollPortraitProps {
  kind: EnemyKind;
  size?: number;
  animate?: boolean;
  silhouette?: boolean;
  aura?: 'none' | 'boss' | 'elite' | 'summon';
  className?: string;
}

export function EnemyPaperDollPortrait({
  kind,
  size = 56,
  animate = false,
  silhouette = false,
  aura = 'none',
  className = '',
}: EnemyPaperDollPortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = animate && !prefersReduced;

    const drawFrame = (t: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);

      if (aura !== 'none' && !silhouette) {
        const pulse = shouldAnimate ? 0.55 + Math.sin(t * 4.2) * 0.2 : 0.65;
        ctx.save();
        if (aura === 'boss') {
          ctx.fillStyle = `rgba(176, 92, 232, ${pulse * 0.34})`;
          ctx.beginPath();
          ctx.ellipse(24, 39, 16, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(218, 166, 255, ${pulse * 0.85})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (aura === 'elite') {
          ctx.fillStyle = `rgba(214, 58, 48, ${pulse * 0.36})`;
          ctx.beginPath();
          ctx.ellipse(24, 39, 15, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(245, 184, 92, ${pulse * 0.85})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (aura === 'summon') {
          ctx.fillStyle = `rgba(74, 198, 152, ${pulse * 0.3})`;
          ctx.beginPath();
          ctx.ellipse(24, 39, 14, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(128, 238, 196, ${pulse * 0.8})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }

      const mockEnemy: Enemy = {
        id: `portrait_${kind}`,
        kind,
        name: kind,
        level: 1,
        x: 0,
        y: 0,
        vx: shouldAnimate ? 10 : 0,
        vy: 0,
        facing: 1,
        hp: 100,
        maxHp: 100,
        speed: 60,
        damage: 10,
        range: 32,
        attackCooldown: 0,
        windupTimer: 0,
        staggerTimer: 0,
        hitFlash: 0,
        isBoss: aura === 'boss',
        isElite: aura === 'elite',
      };
      ctx.save();
      if (kind === 'plague_rider') {
        ctx.translate(24, 37);
        ctx.scale(0.84, 0.84);
      } else if (kind === 'bone_golem') {
        ctx.translate(25, 39);
        ctx.scale(0.86, 0.86);
      } else if (kind === 'dire_bat') {
        ctx.translate(24, 28);
        ctx.scale(1.15, 1.15);
      } else if (kind === 'ash_spider') {
        ctx.translate(24, 29);
        ctx.scale(1.3, 1.3);
      } else if (kind === 'blight_hound') {
        ctx.translate(24, 33);
        ctx.scale(1.22, 1.22);
      } else if (kind === 'wraith') {
        ctx.translate(24, 34);
        ctx.scale(1.02, 1.02);
      } else {
        ctx.translate(24, 36);
        ctx.scale(1.04, 1.04);
      }
      drawEnemyPaperDoll(ctx, mockEnemy, { time: t, walkPhase: shouldAnimate ? t * 3.2 : 0.25 });
      ctx.restore();

      if (aura === 'boss' && !silhouette) {
        // Tiny golden pixel crown pip above boss portrait
        ctx.fillStyle = '#f2cf78';
        ctx.fillRect(20, 4, 8, 2);
        ctx.fillRect(20, 2, 2, 2);
        ctx.fillRect(23, 1, 2, 3);
        ctx.fillRect(26, 2, 2, 2);
        ctx.fillStyle = '#c45be6';
        ctx.fillRect(23, 4, 2, 1);
      } else if (aura === 'elite' && !silhouette) {
        // Subtle crimson ember motes rising around Dread elites
        const y1 = 10 + Math.round(((t * 14) % 24));
        const y2 = 34 - Math.round(((t * 11 + 8) % 22));
        ctx.fillStyle = '#f06a54';
        ctx.fillRect(10, 42 - y1, 2, 2);
        ctx.fillStyle = '#f7cf72';
        ctx.fillRect(36, y2, 2, 2);
      }
    };

    drawFrame(0.6);
    if (!shouldAnimate) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last >= 90) {
        last = now;
        drawFrame((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, animate, aura, silhouette]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${silhouette ? 'brightness-0 opacity-45' : ''} ${className}`}
    />
  );
}

interface AnimalPaperDollPortraitProps {
  kind: AnimalKind;
  size?: number;
  animate?: boolean;
  sex?: 'male' | 'female';
  ageStage?: 'young' | 'adult';
  className?: string;
}

export function AnimalPaperDollPortrait({
  kind,
  size = 56,
  animate = false,
  sex = 'male',
  ageStage = 'adult',
  className = '',
}: AnimalPaperDollPortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = animate && !prefersReduced;

    const drawFrame = (t: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);
      const mockAnimal: WorldAnimal = {
        id: `portrait_${kind}`,
        kind,
        name: kind,
        x: 0,
        y: 0,
        vx: shouldAnimate ? 8 : 0,
        vy: 0,
        facing: 1,
        hp: 40,
        maxHp: 40,
        hitFlash: 0,
        homeTx: 0,
        homeTy: 0,
        sex,
        ageStage,
        behaviorState: 'roam',
        wanderTimer: 0,
        walkPhase: shouldAnimate ? t * 3.1 : 0.2,
      };
      ctx.save();
      if (kind === 'bear' || kind === 'cow') {
        ctx.translate(23, 33);
        ctx.scale(1.12, 1.12);
      } else if (kind === 'deer') {
        ctx.translate(23, 35);
        ctx.scale(1.08, 1.08);
      } else if (kind === 'mire_croc') {
        ctx.translate(23, 31);
        ctx.scale(1.08, 1.08);
      } else if (kind === 'bird' || kind === 'crow' || kind === 'chicken') {
        ctx.translate(24, 32);
        ctx.scale(1.55, 1.55);
      } else if (kind === 'rabbit' || kind === 'rat' || kind === 'cat') {
        ctx.translate(24, 33);
        ctx.scale(1.55, 1.55);
      } else {
        ctx.translate(24, 33);
        ctx.scale(1.28, 1.28);
      }
      drawAnimalPaperDoll(ctx, mockAnimal, { time: t });
      ctx.restore();
    };

    drawFrame(0.5);
    if (!shouldAnimate) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last >= 90) {
        last = now;
        drawFrame((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, animate, sex, ageStage]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}

export type FaunaPortraitKind =
  | 'ashwood_steed'
  | 'warhorse'
  | 'shadow_worg'
  | 'messenger_raven'
  | 'carrier_pigeon'
  | 'honeybee_swarm';

interface FaunaCanvasPortraitProps {
  kind: FaunaPortraitKind;
  overrideGrid?: PixelGrid16;
  size?: number;
  animate?: boolean;
  className?: string;
}

export function FaunaCanvasPortrait({
  kind,
  overrideGrid,
  size = 56,
  animate = false,
  className = '',
}: FaunaCanvasPortraitProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = animate && !prefersReduced;

    const drawGrid = (grid: PixelGrid16, ox: number, oy: number, scale: number) => {
      const dim = grid.length === 1024 ? 32 : 16;
      const cell = scale / dim;
      for (let i = 0; i < dim * dim; i++) {
        const col = grid[i];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.floor(ox + (i % dim) * cell),
          Math.floor(oy + Math.floor(i / dim) * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    };

    const drawFrame = (t: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);

      if (kind === 'ashwood_steed' || kind === 'warhorse' || kind === 'shadow_worg') {
        const sprite =
          overrideGrid && isValidSpriteGrid(overrideGrid)
            ? overrideGrid
            : NAMED_SPRITES[kind] ?? NAMED_SPRITES.ashwood_steed;
        const bob = shouldAnimate ? Math.round(Math.abs(Math.sin(t * 5.2)) * 2.4) : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(24, 40, 15, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        const dim = sprite.length === 1024 ? 32 : 16;
        let minX = dim;
        let maxX = -1;
        let maxY = -1;
        for (let i = 0; i < dim * dim; i++) {
          if (!sprite[i]) continue;
          const x = i % dim;
          const y = Math.floor(i / dim);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        const scale = 36;
        const cell = scale / dim;
        const ox = maxX >= minX ? Math.round(24 - ((minX + maxX + 1) / 2) * cell) : 6;
        const oy = maxY >= 0 ? Math.round(40 - (maxY + 1) * cell) - bob : 6 - bob;
        drawGrid(sprite, ox, oy, scale);
        return;
      }

      if (kind === 'messenger_raven' || kind === 'carrier_pigeon') {
        const isRaven = kind === 'messenger_raven';
        const flap = shouldAnimate ? Math.sin(t * 10) * 6.5 : -2.5;
        const hover = shouldAnimate ? Math.sin(t * 4.5) * 2 : 0;
        const cy = Math.round(23 + hover);

        // Soft ground shadow far below
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(24, 41, 11, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Far wing
        ctx.fillStyle = isRaven ? '#1c202c' : '#b8c3d1';
        ctx.beginPath();
        ctx.moveTo(22, cy - 1);
        ctx.lineTo(13, cy - 8 - flap * 0.7);
        ctx.lineTo(28, cy - 6 - flap * 0.55);
        ctx.closePath();
        ctx.fill();

        // Tail feathers
        ctx.fillStyle = isRaven ? '#11131b' : '#cad3df';
        ctx.fillRect(8, cy - 1, 7, 4);
        ctx.fillRect(6, cy + 1, 5, 3);

        // Body & breast
        ctx.fillStyle = isRaven ? '#191c28' : '#f1ede4';
        ctx.fillRect(14, cy - 3, 16, 8);
        ctx.fillStyle = isRaven ? '#2b3145' : '#ffffff';
        ctx.fillRect(17, cy - 2, 11, 3);

        // Head & eye
        ctx.fillStyle = isRaven ? '#151822' : '#f5f2ea';
        ctx.fillRect(28, cy - 7, 8, 7);
        ctx.fillStyle = isRaven ? '#737c94' : '#e08b38';
        ctx.fillRect(36, cy - 5, 5, 3);
        ctx.fillStyle = isRaven ? '#dce6ff' : '#2a221c';
        ctx.fillRect(32, cy - 5, 2, 2);

        // Near wing (flapping arc matching renderer.ts courier silhouettes)
        ctx.fillStyle = isRaven ? '#2d3347' : '#dfe6ef';
        ctx.beginPath();
        ctx.moveTo(16, cy);
        ctx.lineTo(8, cy - 7 + flap);
        ctx.lineTo(22, cy - 10 + flap * 0.9);
        ctx.lineTo(27, cy + 1);
        ctx.closePath();
        ctx.fill();

        // Clutched wax-sealed scroll
        ctx.fillStyle = '#e7d5ad';
        ctx.fillRect(21, cy + 6, 9, 4);
        ctx.fillStyle = '#b52f28';
        ctx.fillRect(25, cy + 7, 2, 2);
        return;
      }

      // honeybee_swarm — coiled woven straw apiary skep + orbiting golden bees
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(24, 41, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden stand
      ctx.fillStyle = '#5c381f';
      ctx.fillRect(12, 35, 24, 5);
      ctx.fillStyle = '#3b2212';
      ctx.fillRect(14, 39, 4, 2);
      ctx.fillRect(30, 39, 4, 2);

      // Domed woven straw skep coils
      ctx.fillStyle = '#876326';
      ctx.fillRect(12, 23, 24, 12);
      ctx.fillRect(15, 16, 18, 8);
      ctx.fillRect(18, 12, 12, 5);
      ctx.fillStyle = '#d9a845';
      ctx.fillRect(13, 24, 22, 3);
      ctx.fillRect(13, 30, 22, 3);
      ctx.fillRect(16, 18, 16, 3);
      ctx.fillRect(19, 13, 10, 2);
      // Entrance notch
      ctx.fillStyle = '#24170a';
      ctx.fillRect(21, 30, 6, 5);

      // Orbiting golden pixel bees with buzzing wings
      const bees = [
        { ang: t * 2.6, rx: 14, ry: 7, cy: 15 },
        { ang: t * 3.1 + 2.1, rx: 16, ry: 8, cy: 24 },
        { ang: -t * 2.8 + 4.2, rx: 11, ry: 6, cy: 11 },
      ];
      for (const b of bees) {
        const bx = Math.round(24 + Math.cos(b.ang) * b.rx);
        const by = Math.round(b.cy + Math.sin(b.ang) * b.ry);
        // Translucent wings
        ctx.fillStyle = 'rgba(235, 246, 255, 0.85)';
        ctx.fillRect(bx - 1, by - 2 + (shouldAnimate ? Math.round(Math.sin(t * 24)) : 0), 2, 2);
        ctx.fillRect(bx + 1, by - 2, 2, 1);
        // Striped golden body
        ctx.fillStyle = '#f7d66d';
        ctx.fillRect(bx - 2, by, 5, 3);
        ctx.fillStyle = '#2b1e10';
        ctx.fillRect(bx, by, 1, 3);
        ctx.fillRect(bx + 2, by, 1, 3);
      }
    };

    drawFrame(0.6);
    if (!shouldAnimate) return;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last >= 80) {
        last = now;
        drawFrame((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, overrideGrid, animate]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}
