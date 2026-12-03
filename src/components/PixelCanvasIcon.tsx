import { useEffect, useRef } from 'react';
import { CharacterSave, PaperDollView, PixelGrid16, RaceId, WeaponKind } from '../types/game';
import {
  DEFAULT_HERO_SPRITE,
  isValidSpriteGrid,
  NAMED_SPRITES,
  SPRITE_ASHBORN_HERO,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
} from '../engine/pixelArt';
import { isTwoHandedWeapon } from '../engine/catalog';
import { buildHeroPaperDollSpec, buildNpcPaperDollSpec, drawPaperDoll } from '../engine/paperDoll';

export type PaperDollPose = 'idle' | 'walk' | 'swing' | 'block';

interface PixelCanvasIconProps {
  grid: PixelGrid16;
  size?: number;
  className?: string;
}

export function PixelCanvasIcon({ grid, size = 32, className = '' }: PixelCanvasIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const dim = grid.length === 1024 ? 32 : 16;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dim, dim);
    const len = dim * dim;
    for (let i = 0; i < len; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(i % dim, Math.floor(i / dim), 1, 1);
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
}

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
  hideArmorOverlays?: boolean;
  view?: PaperDollView;
  pose?: PaperDollPose;
  animTime?: number;
}

export function LayeredHeroIcon({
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
    const spec = buildHeroPaperDollSpec({
      heroGrid: base,
      race: character.race,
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
    character.race,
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
}

interface PaperDollPortraitProps {
  id: string;
  name: string;
  spriteKey: string;
  occupation?: string;
  race?: RaceId;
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
    const spec = buildNpcPaperDollSpec({
      id,
      name,
      spriteKey,
      occupation,
      race,
      guardKind,
      isElder,
    });
    ctx.save();
    ctx.translate(17, 30);
    drawPaperDoll(ctx, spec, {});
    ctx.restore();
  }, [id, name, spriteKey, occupation, race, guardKind, isElder]);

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
  view?: PaperDollView;
  size?: number;
  className?: string;
}

export function RacePaperDollPreview({ race, view = 'center', size = 44, className = '' }: RacePaperDollPreviewProps) {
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
    const spec = buildHeroPaperDollSpec({
      heroGrid,
      race,
    });
    ctx.save();
    ctx.translate(18, 31);
    drawPaperDoll(ctx, spec, { view });
    ctx.restore();
  }, [race, view]);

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
