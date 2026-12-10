import { buildNpcPaperDollSpec, PaperDollHeadgear } from './paperDoll';
import type { CharacterGender, RaceId, WorldNPC } from '../types/game';
import {
  NpcPortraitArchetype,
  NpcPortraitParams,
  PortraitEyewear,
  PortraitFaceMark,
  resolveNpcPortraitArchetype,
} from './hdPortraits';

export type AnimePortraitBaseId =
  | 'hero_male'
  | 'guild_female'
  | 'elf_female'
  | 'craftsman_male'
  | 'ashborn_female'
  | 'goblin_rogue'
  | 'ashborn_male'
  | 'valkyrie_female'
  | 'elf_male'
  | 'knight_male'
  | 'aurelion_patron'
  | 'orc_warrior'
  | 'elder_sage'
  | 'scholar_mage'
  | 'merchant_innkeep'
  | 'maiden_artisan'
  | 'ranger_female'
  | 'mystic_female';

export type AnimeAuraKind = 'none' | 'patron_solar' | 'forge_ember' | 'sylvan_petals' | 'arcane_rune' | 'hearth_warm';

export type AnimeHeadgearOverlay =
  | 'none'
  | 'elder_crown'
  | 'merchant_beret'
  | 'straw_hat'
  | 'smith_goggles'
  | 'miner_lantern'
  | 'elf_circlet';

export interface AnimeFacialLandmarks {
  leftEye: { x: number; y: number; rx: number; ry: number };
  rightEye: { x: number; y: number; rx: number; ry: number };
  leftCheek: { x: number; y: number };
  rightCheek: { x: number; y: number };
  mouth: { x: number; y: number; w: number };
  foreheadTopY: number;
  templeMark: { x: number; y: number };
  skinRgb: readonly [number, number, number];
  /** Vertical alignment bias: 0..0.04 keeps full crown/horns inside stage */
  headMarginTop: number;
  /** Framing scale multiplier relative to canvas height */
  frameScale: number;
  /** Normalized protected interior rectangles that keep white clothing/eye whites intact */
  protectedWhiteBoxes: ReadonlyArray<{ xMin: number; xMax: number; yMin: number; yMax: number }>;
  /** Minimum normalized Y below which outfit hue shifting is allowed (keeps eyes/hair untouched) */
  outfitShiftMinY: number;
  /** Hue bucket [minDeg, maxDeg] that can safely be tinted for outfit variety */
  outfitHueRange: readonly [number, number] | null;
  outfitMinSat: number;
  /** Saturated hair hue range above hairMaxY that can be shifted cleanly per NPC */
  hairHueRange?: readonly [number, number] | null;
  hairMinSat?: number;
  hairMaxY?: number;
  /** Silver/white/grey hair tinting band above yMax (strictly outside face oval & eye boxes) */
  hairGrayBand?: { yMax: number; lMin: number; lMax: number; satMax: number };
}

export const ANIME_BASE_LANDMARKS: Record<AnimePortraitBaseId, AnimeFacialLandmarks> = {
  hero_male: {
    leftEye: { x: 0.416, y: 0.313, rx: 0.044, ry: 0.021 },
    rightEye: { x: 0.584, y: 0.313, rx: 0.044, ry: 0.021 },
    leftCheek: { x: 0.39, y: 0.354 },
    rightCheek: { x: 0.602, y: 0.354 },
    mouth: { x: 0.496, y: 0.413, w: 0.056 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.67, y: 0.23 },
    skinRgb: [242, 202, 168],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.32, xMax: 0.68, yMin: 0.27, yMax: 0.36 },
      { xMin: 0.28, xMax: 0.72, yMin: 0.46, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.44,
    outfitHueRange: [95, 178],
    outfitMinSat: 0.24,
  },
  guild_female: {
    leftEye: { x: 0.422, y: 0.355, rx: 0.045, ry: 0.026 },
    rightEye: { x: 0.578, y: 0.355, rx: 0.045, ry: 0.026 },
    leftCheek: { x: 0.39, y: 0.402 },
    rightCheek: { x: 0.61, y: 0.402 },
    mouth: { x: 0.5, y: 0.456, w: 0.05 },
    foreheadTopY: 0.28,
    templeMark: { x: 0.67, y: 0.27 },
    skinRgb: [252, 224, 210],
    headMarginTop: 0.02,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.31, yMax: 0.4 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.49, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.52,
    outfitHueRange: [195, 250],
    outfitMinSat: 0.28,
    hairHueRange: [328, 22],
    hairMinSat: 0.46,
    hairMaxY: 0.5,
  },
  elf_female: {
    leftEye: { x: 0.42, y: 0.35, rx: 0.044, ry: 0.023 },
    rightEye: { x: 0.582, y: 0.35, rx: 0.044, ry: 0.023 },
    leftCheek: { x: 0.39, y: 0.392 },
    rightCheek: { x: 0.61, y: 0.392 },
    mouth: { x: 0.5, y: 0.451, w: 0.048 },
    foreheadTopY: 0.27,
    templeMark: { x: 0.66, y: 0.26 },
    skinRgb: [249, 223, 210],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.31, yMax: 0.39 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.59, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.54,
    outfitHueRange: [252, 315],
    outfitMinSat: 0.24,
    hairGrayBand: { yMax: 0.52, lMin: 135, lMax: 236, satMax: 0.17 },
  },
  craftsman_male: {
    leftEye: { x: 0.432, y: 0.279, rx: 0.038, ry: 0.014 },
    rightEye: { x: 0.578, y: 0.279, rx: 0.038, ry: 0.014 },
    leftCheek: { x: 0.405, y: 0.318 },
    rightCheek: { x: 0.6, y: 0.318 },
    mouth: { x: 0.503, y: 0.371, w: 0.05 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.2 },
    skinRgb: [232, 184, 150],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.65, yMin: 0.25, yMax: 0.31 }],
    outfitShiftMinY: 0.45,
    outfitHueRange: null,
    outfitMinSat: 0.3,
  },
  ashborn_female: {
    leftEye: { x: 0.425, y: 0.372, rx: 0.042, ry: 0.02 },
    rightEye: { x: 0.58, y: 0.372, rx: 0.042, ry: 0.02 },
    leftCheek: { x: 0.395, y: 0.416 },
    rightCheek: { x: 0.605, y: 0.416 },
    mouth: { x: 0.5, y: 0.473, w: 0.048 },
    foreheadTopY: 0.3,
    templeMark: { x: 0.66, y: 0.29 },
    skinRgb: [245, 222, 221],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.33, yMax: 0.41 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [340, 28],
    outfitMinSat: 0.48,
    hairHueRange: [332, 16],
    hairMinSat: 0.45,
    hairMaxY: 0.52,
  },
  goblin_rogue: {
    leftEye: { x: 0.41, y: 0.375, rx: 0.05, ry: 0.026 },
    rightEye: { x: 0.592, y: 0.375, rx: 0.05, ry: 0.026 },
    leftCheek: { x: 0.375, y: 0.412 },
    rightCheek: { x: 0.625, y: 0.412 },
    mouth: { x: 0.5, y: 0.468, w: 0.056 },
    foreheadTopY: 0.29,
    templeMark: { x: 0.67, y: 0.28 },
    skinRgb: [144, 158, 85],
    headMarginTop: 0.02,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.32, xMax: 0.68, yMin: 0.33, yMax: 0.42 },
      { xMin: 0.28, xMax: 0.72, yMin: 0.4, yMax: 0.65 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: [115, 172],
    outfitMinSat: 0.22,
  },
  ashborn_male: {
    leftEye: { x: 0.44, y: 0.355, rx: 0.04, ry: 0.015 },
    rightEye: { x: 0.588, y: 0.352, rx: 0.04, ry: 0.015 },
    leftCheek: { x: 0.405, y: 0.398 },
    rightCheek: { x: 0.595, y: 0.396 },
    mouth: { x: 0.515, y: 0.454, w: 0.054 },
    foreheadTopY: 0.29,
    templeMark: { x: 0.67, y: 0.28 },
    skinRgb: [226, 114, 90],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.66, yMin: 0.32, yMax: 0.39 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: [338, 22],
    outfitMinSat: 0.42,
  },
  valkyrie_female: {
    leftEye: { x: 0.415, y: 0.338, rx: 0.044, ry: 0.023 },
    rightEye: { x: 0.578, y: 0.338, rx: 0.044, ry: 0.023 },
    leftCheek: { x: 0.388, y: 0.384 },
    rightCheek: { x: 0.606, y: 0.384 },
    mouth: { x: 0.498, y: 0.442, w: 0.048 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.67, y: 0.25 },
    skinRgb: [250, 218, 198],
    headMarginTop: 0.03,
    frameScale: 1.18,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.3, yMax: 0.38 },
      { xMin: 0.38, xMax: 0.62, yMin: 0.48, yMax: 0.62 },
    ],
    outfitShiftMinY: 0.5,
    outfitHueRange: [330, 15],
    outfitMinSat: 0.38,
    hairHueRange: [34, 54],
    hairMinSat: 0.36,
    hairMaxY: 0.52,
  },
  elf_male: {
    leftEye: { x: 0.418, y: 0.336, rx: 0.04, ry: 0.015 },
    rightEye: { x: 0.576, y: 0.336, rx: 0.04, ry: 0.015 },
    leftCheek: { x: 0.392, y: 0.378 },
    rightCheek: { x: 0.602, y: 0.378 },
    mouth: { x: 0.496, y: 0.442, w: 0.05 },
    foreheadTopY: 0.27,
    templeMark: { x: 0.65, y: 0.26 },
    skinRgb: [246, 212, 192],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.3, yMax: 0.37 }],
    outfitShiftMinY: 0.49,
    outfitHueRange: [110, 168],
    outfitMinSat: 0.28,
    hairGrayBand: { yMax: 0.46, lMin: 120, lMax: 235, satMax: 0.18 },
  },
  knight_male: {
    leftEye: { x: 0.422, y: 0.33, rx: 0.038, ry: 0.013 },
    rightEye: { x: 0.576, y: 0.33, rx: 0.038, ry: 0.013 },
    leftCheek: { x: 0.398, y: 0.372 },
    rightCheek: { x: 0.602, y: 0.372 },
    mouth: { x: 0.498, y: 0.44, w: 0.05 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.64, y: 0.25 },
    skinRgb: [244, 206, 182],
    headMarginTop: 0.03,
    frameScale: 1.16,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.3, yMax: 0.36 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [200, 248],
    outfitMinSat: 0.38,
  },
  aurelion_patron: {
    leftEye: { x: 0.426, y: 0.338, rx: 0.04, ry: 0.015 },
    rightEye: { x: 0.572, y: 0.338, rx: 0.04, ry: 0.015 },
    leftCheek: { x: 0.398, y: 0.382 },
    rightCheek: { x: 0.594, y: 0.382 },
    mouth: { x: 0.495, y: 0.44, w: 0.048 },
    foreheadTopY: 0.27,
    templeMark: { x: 0.65, y: 0.26 },
    skinRgb: [250, 218, 198],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.31, yMax: 0.37 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.5, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: null,
    outfitMinSat: 0.4,
  },
  orc_warrior: {
    leftEye: { x: 0.474, y: 0.304, rx: 0.028, ry: 0.014 },
    rightEye: { x: 0.574, y: 0.312, rx: 0.03, ry: 0.014 },
    leftCheek: { x: 0.455, y: 0.348 },
    rightCheek: { x: 0.585, y: 0.354 },
    mouth: { x: 0.555, y: 0.415, w: 0.064 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.64, y: 0.25 },
    skinRgb: [128, 152, 78],
    headMarginTop: 0.03,
    frameScale: 1.18,
    protectedWhiteBoxes: [
      { xMin: 0.42, xMax: 0.62, yMin: 0.27, yMax: 0.35 },
      { xMin: 0.46, xMax: 0.66, yMin: 0.36, yMax: 0.46 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: null,
    outfitMinSat: 0.3,
  },
  elder_sage: {
    leftEye: { x: 0.432, y: 0.258, rx: 0.036, ry: 0.013 },
    rightEye: { x: 0.568, y: 0.258, rx: 0.036, ry: 0.013 },
    leftCheek: { x: 0.405, y: 0.304 },
    rightCheek: { x: 0.595, y: 0.304 },
    mouth: { x: 0.5, y: 0.368, w: 0.05 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.66, y: 0.18 },
    skinRgb: [238, 202, 174],
    headMarginTop: 0.03,
    frameScale: 1.16,
    protectedWhiteBoxes: [
      { xMin: 0.36, xMax: 0.64, yMin: 0.22, yMax: 0.3 },
      { xMin: 0.39, xMax: 0.61, yMin: 0.33, yMax: 0.45 },
    ],
    outfitShiftMinY: 0.48,
    outfitHueRange: [335, 20],
    outfitMinSat: 0.38,
    hairGrayBand: { yMax: 0.44, lMin: 120, lMax: 240, satMax: 0.22 },
  },
  scholar_mage: {
    leftEye: { x: 0.422, y: 0.312, rx: 0.04, ry: 0.014 },
    rightEye: { x: 0.578, y: 0.312, rx: 0.04, ry: 0.014 },
    leftCheek: { x: 0.396, y: 0.354 },
    rightCheek: { x: 0.604, y: 0.354 },
    mouth: { x: 0.5, y: 0.415, w: 0.048 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.66, y: 0.23 },
    skinRgb: [246, 214, 190],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.28, yMax: 0.35 },
      { xMin: 0.42, xMax: 0.58, yMin: 0.46, yMax: 0.62 },
    ],
    outfitShiftMinY: 0.48,
    outfitHueRange: [125, 255],
    outfitMinSat: 0.24,
    hairHueRange: [200, 248],
    hairMinSat: 0.26,
    hairMaxY: 0.45,
  },
  merchant_innkeep: {
    leftEye: { x: 0.424, y: 0.334, rx: 0.04, ry: 0.016 },
    rightEye: { x: 0.576, y: 0.334, rx: 0.04, ry: 0.016 },
    leftCheek: { x: 0.398, y: 0.376 },
    rightCheek: { x: 0.602, y: 0.376 },
    mouth: { x: 0.5, y: 0.426, w: 0.056 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.66, y: 0.24 },
    skinRgb: [244, 206, 174],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.3, yMax: 0.37 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.5, yMax: 0.9 },
    ],
    outfitShiftMinY: 0.54,
    outfitHueRange: [325, 22],
    outfitMinSat: 0.36,
    hairHueRange: [28, 48],
    hairMinSat: 0.44,
    hairMaxY: 0.48,
  },
  maiden_artisan: {
    leftEye: { x: 0.422, y: 0.354, rx: 0.044, ry: 0.024 },
    rightEye: { x: 0.578, y: 0.354, rx: 0.044, ry: 0.024 },
    leftCheek: { x: 0.39, y: 0.398 },
    rightCheek: { x: 0.61, y: 0.398 },
    mouth: { x: 0.5, y: 0.44, w: 0.044 },
    foreheadTopY: 0.27,
    templeMark: { x: 0.67, y: 0.26 },
    skinRgb: [252, 224, 206],
    headMarginTop: 0.02,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.31, yMax: 0.39 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.58, yMax: 0.84 },
    ],
    outfitShiftMinY: 0.62,
    outfitHueRange: [75, 165],
    outfitMinSat: 0.22,
    hairHueRange: [26, 48],
    hairMinSat: 0.42,
    hairMaxY: 0.68,
  },
  ranger_female: {
    leftEye: { x: 0.428, y: 0.342, rx: 0.04, ry: 0.017 },
    rightEye: { x: 0.576, y: 0.342, rx: 0.04, ry: 0.017 },
    leftCheek: { x: 0.398, y: 0.386 },
    rightCheek: { x: 0.604, y: 0.386 },
    mouth: { x: 0.502, y: 0.432, w: 0.048 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.66, y: 0.25 },
    skinRgb: [248, 214, 194],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.3, yMax: 0.38 }],
    outfitShiftMinY: 0.48,
    outfitHueRange: [95, 175],
    outfitMinSat: 0.22,
    hairHueRange: [8, 28],
    hairMinSat: 0.48,
    hairMaxY: 0.54,
  },
  mystic_female: {
    leftEye: { x: 0.42, y: 0.324, rx: 0.04, ry: 0.016 },
    rightEye: { x: 0.58, y: 0.324, rx: 0.04, ry: 0.016 },
    leftCheek: { x: 0.392, y: 0.368 },
    rightCheek: { x: 0.608, y: 0.368 },
    mouth: { x: 0.5, y: 0.415, w: 0.046 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.66, y: 0.23 },
    skinRgb: [250, 224, 210],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [270, 345],
    outfitMinSat: 0.24,
    hairHueRange: [248, 305],
    hairMinSat: 0.22,
    hairMaxY: 0.56,
  },
};

export interface AnimePortraitVariantSpec {
  baseId: AnimePortraitBaseId;
  landmarks: AnimeFacialLandmarks;
  gender: CharacterGender;
  race: RaceId;
  outfitHueShiftDeg: number;
  hairHueShiftDeg: number;
  /** Hue in [0..359] used to gently tint silver/white hair bases, or -1 if unshifted */
  hairTintHueDeg: number;
  /** Target iris hue [0..359] applied strictly inside calibrated eye irises, or -1 to keep default */
  eyeIrisHueDeg: number;
  rimColor: string;
  auraKind: AnimeAuraKind;
  eyewear: PortraitEyewear;
  faceMark: PortraitFaceMark;
  headgearOverlay: AnimeHeadgearOverlay;
  propKind: NpcPortraitArchetype['propKind'];
  variantKey: string;
  isGoblinMasked: boolean;
  isTusked: boolean;
  isPatron: boolean;
  attireLabel: string;
}

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const OCCUPATION_OUTFIT_SHIFTS: Partial<Record<NonNullable<WorldNPC['occupation']>, number>> = {
  guard: 45,
  hunter: 0,
  blacksmith: -120,
  miner: 30,
  merchant: -145,
  scholar: 135,
  doctor: 40,
  tavernkeeper: -135,
  brewer: -120,
  baker: -90,
  farmer: -25,
  miller: 30,
  carpenter: -75,
  tanner: -105,
  butcher: -150,
  elder: 120,
  stablemaster: -60,
  villager: 0,
};

const EYE_HUE_PALETTE = [142, 212, 38, 276, 352, 185];
const HAIR_SHIFT_STEPS = [0, -145, 165, 95, -55, 220];
const SILVER_HAIR_TINTS = [-1, 44, 212, 282, 165, 342];

function mapHeadgearToOverlay(
  baseId: AnimePortraitBaseId,
  paperHeadgear: PaperDollHeadgear,
  occ: WorldNPC['occupation']
): AnimeHeadgearOverlay {
  // Never clash headgear over horned Ashborn, masked Goblins, Patron flame crown, or hooded Rangers
  if (
    baseId === 'ashborn_male' ||
    baseId === 'ashborn_female' ||
    baseId === 'goblin_rogue' ||
    baseId === 'aurelion_patron' ||
    baseId === 'orc_warrior' ||
    baseId === 'ranger_female'
  ) {
    return 'none';
  }
  if (paperHeadgear === 'elder_crown' || occ === 'elder') return 'elder_crown';
  if (paperHeadgear === 'merchant_beret' || occ === 'merchant') return 'merchant_beret';
  if (paperHeadgear === 'straw_hat' || occ === 'farmer' || occ === 'miller' || occ === 'beekeeper') {
    return baseId === 'elf_female' ? 'elf_circlet' : 'straw_hat';
  }
  if (paperHeadgear === 'smith_cap' || occ === 'blacksmith') return 'smith_goggles';
  if (paperHeadgear === 'miner_helm' || occ === 'miner') return 'miner_lantern';
  if (baseId === 'elf_female' || baseId === 'elf_male' || paperHeadgear === 'elf_circlet') return 'elf_circlet';
  return 'none';
}

export function resolveAnimePortraitSpec(params: NpcPortraitParams): AnimePortraitVariantSpec {
  const dollSpec = buildNpcPaperDollSpec({
    id: params.id,
    name: params.name,
    spriteKey: params.spriteKey,
    occupation: params.occupation,
    race: params.race,
    gender: params.gender,
    guardKind: params.guardKind,
    isElder: params.isElder,
  });
  const archetype = resolveNpcPortraitArchetype(params, dollSpec);

  const race: RaceId = params.race ?? 'human';
  const gender: CharacterGender = dollSpec.gender ?? 'male';
  const occ = params.occupation;
  const h = hashId(`${params.id}:${params.name}`);
  const isPatron =
    params.faction === 'patron' ||
    dollSpec.headgear === 'aurelion_flame' ||
    params.id === 'npc_aurelion';

  let baseId: AnimePortraitBaseId = 'hero_male';

  if (isPatron) {
    baseId = 'aurelion_patron';
  } else if (race === 'orc') {
    baseId = 'orc_warrior';
  } else if (race === 'goblin' || race === 'kobold') {
    baseId = 'goblin_rogue';
  } else if (race === 'ashborn' || race === 'skeleton') {
    baseId = gender === 'female' ? 'ashborn_female' : 'ashborn_male';
  } else if (gender === 'female') {
    if (race === 'elf') {
      baseId = occ === 'hunter' || occ === 'guard' || params.spriteKey === 'ranger' ? 'ranger_female' : 'elf_female';
    } else if (occ === 'guard' || params.spriteKey === 'vanguard') {
      baseId = 'valkyrie_female';
    } else if (occ === 'doctor' || occ === 'scholar' || params.spriteKey === 'acolyte') {
      baseId = 'mystic_female';
    } else if (occ === 'hunter' || params.spriteKey === 'ranger') {
      baseId = 'ranger_female';
    } else if (
      occ === 'farmer' ||
      occ === 'baker' ||
      occ === 'beekeeper' ||
      occ === 'tavernkeeper' ||
      occ === 'brewer' ||
      occ === 'stablemaster'
    ) {
      baseId = 'maiden_artisan';
    } else if (occ === 'blacksmith' || occ === 'miner' || occ === 'butcher' || race === 'dwarf' || occ === 'elder') {
      baseId = occ === 'elder' ? 'mystic_female' : 'valkyrie_female';
    } else {
      baseId = (h & 1) === 0 ? 'guild_female' : 'maiden_artisan';
    }
  } else {
    // Male humans, elves, dwarves across distinct anime bases
    if (race === 'elf') {
      baseId = 'elf_male';
    } else if (params.isElder || occ === 'elder' || params.spriteKey === 'guildmaster') {
      baseId = 'elder_sage';
    } else if (occ === 'guard' || params.spriteKey === 'vanguard' || params.spriteKey === 'guard_spearman') {
      baseId = 'knight_male';
    } else if (occ === 'scholar' || occ === 'doctor' || params.spriteKey === 'acolyte') {
      baseId = 'scholar_mage';
    } else if (
      race === 'dwarf' ||
      occ === 'blacksmith' ||
      occ === 'miner' ||
      occ === 'butcher'
    ) {
      baseId = 'craftsman_male';
    } else if (
      occ === 'merchant' ||
      occ === 'tavernkeeper' ||
      occ === 'brewer' ||
      occ === 'baker' ||
      occ === 'miller'
    ) {
      baseId = 'merchant_innkeep';
    } else if (occ === 'carpenter' || occ === 'farmer' || occ === 'stablemaster' || occ === 'villager') {
      baseId = (h % 3) === 0 ? 'merchant_innkeep' : 'hero_male';
    } else {
      baseId = 'hero_male';
    }
  }

  const landmarks = ANIME_BASE_LANDMARKS[baseId];
  const occShift = occ ? OCCUPATION_OUTFIT_SHIFTS[occ] ?? 0 : 0;
  const idJitter = ((h % 7) - 3) * 20;
  let outfitHueShiftDeg = 0;

  if (landmarks.outfitHueRange) {
    if (baseId === 'knight_male') {
      outfitHueShiftDeg = ((h % 5) - 2) * 40;
    } else if (baseId === 'valkyrie_female') {
      outfitHueShiftDeg = occ === 'guard' ? 0 : ((h % 5) - 1) * 45;
    } else if (baseId === 'ashborn_male' || baseId === 'ashborn_female') {
      outfitHueShiftDeg = occ === 'scholar' ? -80 : ((h % 4) - 1) * 45;
    } else if (baseId === 'elder_sage') {
      outfitHueShiftDeg = params.id === 'npc_thorne' ? 0 : ((h % 4) + 1) * 45;
    } else {
      outfitHueShiftDeg = params.id === 'npc_grim_vill_1' ? 0 : occShift + idJitter;
    }
  }

  // Per-NPC hair variation on bases whose hair band is safely isolated from skin
  let hairHueShiftDeg = 0;
  let hairTintHueDeg = -1;
  if (landmarks.hairHueRange) {
    hairHueShiftDeg =
      params.id === 'npc_lyra' || params.id === 'npc_thorne'
        ? 0
        : HAIR_SHIFT_STEPS[(h >>> 4) % HAIR_SHIFT_STEPS.length];
  } else if (landmarks.hairGrayBand) {
    hairTintHueDeg =
      params.id === 'npc_thorne'
        ? -1
        : SILVER_HAIR_TINTS[(h >>> 5) % SILVER_HAIR_TINTS.length];
  }

  const eyeIrisHueDeg = isPatron
    ? -1
    : EYE_HUE_PALETTE[(h >>> 7) % EYE_HUE_PALETTE.length];

  let auraKind: AnimeAuraKind = 'none';
  if (isPatron) auraKind = 'patron_solar';
  else if (occ === 'blacksmith' || occ === 'miner' || race === 'ashborn') auraKind = 'forge_ember';
  else if (race === 'elf' || occ === 'hunter' || occ === 'farmer') auraKind = 'sylvan_petals';
  else if (occ === 'scholar' || occ === 'doctor' || params.id === 'npc_vesper') auraKind = 'arcane_rune';
  else if (occ === 'tavernkeeper' || occ === 'baker' || occ === 'brewer' || occ === 'elder') auraKind = 'hearth_warm';

  const rimColor = isPatron
    ? '#ffb33b'
    : auraKind === 'forge_ember'
      ? '#ff823d'
      : auraKind === 'sylvan_petals'
        ? '#88e09d'
        : auraKind === 'arcane_rune'
          ? '#a87dff'
          : '#ffe3a8';

  const headgearOverlay = mapHeadgearToOverlay(baseId, dollSpec.headgear, occ);

  const attireLabel =
    baseId === 'knight_male'
      ? 'Plate Vanguard Cuirass'
      : baseId === 'valkyrie_female'
        ? 'Valkyrie Runed Plate'
        : baseId === 'elder_sage'
          ? 'Guildmaster Mantle'
          : baseId === 'scholar_mage'
            ? 'Arcane Scholar Coat'
            : baseId === 'merchant_innkeep'
              ? 'Tavern & Guild Waistcoat'
              : baseId === 'maiden_artisan'
                ? 'Hearthside Bodice'
                : baseId === 'ranger_female'
                  ? 'Sylvan Ranger Cloak'
                  : baseId === 'mystic_female'
                    ? 'Apothecary Velvet Gown'
                    : baseId === 'craftsman_male'
                      ? 'Forgemaster Pauldron'
                      : baseId === 'orc_warrior'
                        ? 'Iron Fur Harness'
                        : baseId === 'ashborn_male' || baseId === 'ashborn_female'
                          ? 'Obsidian Ember Vestments'
                          : baseId === 'elf_male'
                            ? 'Sylvan Leather Guard'
                            : baseId === 'elf_female'
                              ? 'High-Elf Silk Mantle'
                              : baseId === 'aurelion_patron'
                                ? 'Solar Hearth Raiment'
                                : baseId === 'goblin_rogue'
                                  ? 'Shadow Scout Brigandine'
                                  : baseId === 'guild_female'
                                    ? 'Guild Corset & Blouse'
                                    : 'Frontier Ranger Coat';

  const quantizedShift = landmarks.outfitHueRange ? Math.round(outfitHueShiftDeg / 5) * 5 : 0;
  return {
    baseId,
    landmarks,
    gender,
    race,
    outfitHueShiftDeg: quantizedShift,
    hairHueShiftDeg,
    hairTintHueDeg,
    eyeIrisHueDeg,
    rimColor,
    auraKind,
    eyewear: isPatron ? 'none' : archetype.eyewear,
    faceMark: isPatron ? 'none' : archetype.faceMark,
    headgearOverlay,
    propKind: isPatron ? 'none' : archetype.propKind,
    variantKey: `${baseId}:${quantizedShift}:${hairHueShiftDeg}:${hairTintHueDeg}:${eyeIrisHueDeg}`,
    isGoblinMasked: baseId === 'goblin_rogue',
    isTusked: baseId === 'orc_warrior',
    isPatron,
    attireLabel,
  };
}
