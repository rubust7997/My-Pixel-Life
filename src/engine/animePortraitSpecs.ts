import { buildNpcPaperDollSpec, PaperDollHeadgear } from './paperDoll';
import type { CharacterGender, RaceId, WorldNPC } from '../types/game';
import type { NpcVoiceArchetype } from './npcProfiles';
import {
  NpcPortraitArchetype,
  NpcPortraitParams,
  PortraitBadgeKind,
  PortraitEyewear,
  PortraitFaceMark,
  resolveNpcPortraitArchetype,
} from './hdPortraits';

export type AnimePortraitBaseId =
  | 'hero_male'
  | 'guild_female'
  | 'elf_female'
  | 'craftsman_male'
  | 'dwarf_female'
  | 'ashborn_female'
  | 'ashborn_rogue_female'
  | 'goblin_rogue'
  | 'ashborn_male'
  | 'valkyrie_female'
  | 'elf_male'
  | 'knight_male'
  | 'aurelion_patron'
  | 'orc_warrior'
  | 'orc_female'
  | 'elder_sage'
  | 'scholar_mage'
  | 'merchant_innkeep'
  | 'maiden_artisan'
  | 'ranger_female'
  | 'mystic_female'
  | 'tavern_barmaid'
  | 'apothecary_female'
  | 'harvest_maiden'
  | 'woodwright_male'
  | 'butcher_artisan_male'
  | 'ranger_male';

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
  /** Exact normalized seed coordinates of known enclosed exterior background pockets (hair/horn gaps only) */
  enclosedBgSeeds?: ReadonlyArray<{ x: number; y: number }>;
  /** Kept for backwards-compatibility checks in tests */
  protectedWhiteBoxes: ReadonlyArray<{ xMin: number; xMax: number; yMin: number; yMax: number }>;
  /** True if character has a full beard covering the chin below the mouth */
  hasBeard?: boolean;
  /** True if character already has a wide open-teeth smile baked into base illustration */
  hasOpenTeethSmile?: boolean;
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
    leftEye: { x: 0.415, y: 0.324, rx: 0.036, ry: 0.014 },
    rightEye: { x: 0.585, y: 0.324, rx: 0.036, ry: 0.014 },
    leftCheek: { x: 0.400, y: 0.370 },
    rightCheek: { x: 0.600, y: 0.370 },
    mouth: { x: 0.500, y: 0.443, w: 0.068 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.21 },
    skinRgb: [226, 176, 149],
    headMarginTop: 0.02,
    frameScale: 1.13,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.35 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: [335, 22],
    outfitMinSat: 0.34,
  },
  guild_female: {
    leftEye: { x: 0.428, y: 0.296, rx: 0.039, ry: 0.017 },
    rightEye: { x: 0.575, y: 0.296, rx: 0.039, ry: 0.017 },
    leftCheek: { x: 0.404, y: 0.344 },
    rightCheek: { x: 0.596, y: 0.344 },
    mouth: { x: 0.500, y: 0.392, w: 0.044 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [252, 217, 207],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.239, y: 0.373 },
      { x: 0.763, y: 0.364 },
      { x: 0.196, y: 0.477 },
      { x: 0.800, y: 0.469 },
      { x: 0.088, y: 0.772 },
      { x: 0.914, y: 0.772 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.26, yMax: 0.34 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [200, 246],
    outfitMinSat: 0.25,
    hairHueRange: [326, 12],
    hairMinSat: 0.45,
    hairMaxY: 0.52,
  },
  elf_female: {
    leftEye: { x: 0.422, y: 0.326, rx: 0.041, ry: 0.019 },
    rightEye: { x: 0.578, y: 0.326, rx: 0.041, ry: 0.019 },
    leftCheek: { x: 0.398, y: 0.372 },
    rightCheek: { x: 0.602, y: 0.372 },
    mouth: { x: 0.500, y: 0.423, w: 0.042 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.66, y: 0.23 },
    skinRgb: [252, 222, 202],
    headMarginTop: 0.02,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.28, yMax: 0.37 },
      { xMin: 0.05, xMax: 0.95, yMin: 0.52, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.54,
    outfitHueRange: [252, 312],
    outfitMinSat: 0.26,
    hairGrayBand: { yMax: 0.50, lMin: 145, lMax: 238, satMax: 0.15 },
  },
  craftsman_male: {
    leftEye: { x: 0.432, y: 0.244, rx: 0.033, ry: 0.011 },
    rightEye: { x: 0.575, y: 0.244, rx: 0.033, ry: 0.011 },
    leftCheek: { x: 0.415, y: 0.296 },
    rightCheek: { x: 0.588, y: 0.296 },
    mouth: { x: 0.502, y: 0.358, w: 0.056 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.64, y: 0.17 },
    skinRgb: [239, 191, 156],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.65, yMin: 0.23, yMax: 0.30 }],
    outfitShiftMinY: 0.48,
    outfitHueRange: [10, 34],
    outfitMinSat: 0.26,
    hairHueRange: [4, 28],
    hairMinSat: 0.38,
    hairMaxY: 0.43,
  },
  dwarf_female: {
    leftEye: { x: 0.413, y: 0.376, rx: 0.042, ry: 0.019 },
    rightEye: { x: 0.587, y: 0.376, rx: 0.042, ry: 0.019 },
    leftCheek: { x: 0.396, y: 0.426 },
    rightCheek: { x: 0.604, y: 0.426 },
    mouth: { x: 0.500, y: 0.489, w: 0.062 },
    foreheadTopY: 0.28,
    templeMark: { x: 0.65, y: 0.26 },
    skinRgb: [246, 204, 186],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.66, yMin: 0.34, yMax: 0.42 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [332, 18],
    outfitMinSat: 0.34,
    hairHueRange: [350, 28],
    hairMinSat: 0.38,
    hairMaxY: 0.54,
  },
  ashborn_female: {
    leftEye: { x: 0.420, y: 0.415, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.580, y: 0.415, rx: 0.040, ry: 0.015 },
    leftCheek: { x: 0.398, y: 0.456 },
    rightCheek: { x: 0.602, y: 0.456 },
    mouth: { x: 0.500, y: 0.517, w: 0.048 },
    foreheadTopY: 0.32,
    templeMark: { x: 0.65, y: 0.31 },
    skinRgb: [204, 102, 106],
    headMarginTop: 0.03,
    frameScale: 1.13,
    enclosedBgSeeds: [
      { x: 0.193, y: 0.574 },
      { x: 0.813, y: 0.590 },
      { x: 0.073, y: 0.767 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.38, yMax: 0.45 }],
    outfitShiftMinY: 0.60,
    outfitHueRange: [336, 22],
    outfitMinSat: 0.42,
    hairHueRange: [345, 25],
    hairMinSat: 0.36,
    hairMaxY: 0.62,
  },
  ashborn_rogue_female: {
    leftEye: { x: 0.422, y: 0.334, rx: 0.039, ry: 0.015 },
    rightEye: { x: 0.578, y: 0.334, rx: 0.039, ry: 0.015 },
    leftCheek: { x: 0.404, y: 0.386 },
    rightCheek: { x: 0.596, y: 0.386 },
    mouth: { x: 0.500, y: 0.440, w: 0.048 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [190, 106, 84],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.30, yMax: 0.37 }],
    outfitShiftMinY: 0.55,
    outfitHueRange: [340, 18],
    outfitMinSat: 0.38,
    hairHueRange: [342, 22],
    hairMinSat: 0.40,
    hairMaxY: 0.52,
  },
  goblin_rogue: {
    leftEye: { x: 0.408, y: 0.354, rx: 0.046, ry: 0.023 },
    rightEye: { x: 0.596, y: 0.355, rx: 0.046, ry: 0.023 },
    leftCheek: { x: 0.378, y: 0.412 },
    rightCheek: { x: 0.622, y: 0.412 },
    mouth: { x: 0.500, y: 0.471, w: 0.056 },
    foreheadTopY: 0.28,
    templeMark: { x: 0.67, y: 0.27 },
    skinRgb: [149, 144, 92],
    headMarginTop: 0.02,
    frameScale: 1.14,
    protectedWhiteBoxes: [
      { xMin: 0.32, xMax: 0.68, yMin: 0.32, yMax: 0.41 },
      { xMin: 0.28, xMax: 0.72, yMin: 0.40, yMax: 0.65 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: [115, 172],
    outfitMinSat: 0.24,
  },
  ashborn_male: {
    leftEye: { x: 0.426, y: 0.356, rx: 0.036, ry: 0.011 },
    rightEye: { x: 0.574, y: 0.356, rx: 0.036, ry: 0.011 },
    leftCheek: { x: 0.408, y: 0.406 },
    rightCheek: { x: 0.592, y: 0.406 },
    mouth: { x: 0.500, y: 0.483, w: 0.062 },
    foreheadTopY: 0.27,
    templeMark: { x: 0.66, y: 0.26 },
    skinRgb: [194, 107, 88],
    headMarginTop: 0.02,
    frameScale: 1.13,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.32, yMax: 0.40 }],
    outfitShiftMinY: 0.65,
    outfitHueRange: [338, 8],
    outfitMinSat: 0.50,
  },
  valkyrie_female: {
    leftEye: { x: 0.416, y: 0.304, rx: 0.042, ry: 0.019 },
    rightEye: { x: 0.584, y: 0.304, rx: 0.042, ry: 0.019 },
    leftCheek: { x: 0.392, y: 0.355 },
    rightCheek: { x: 0.606, y: 0.355 },
    mouth: { x: 0.499, y: 0.422, w: 0.040 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.66, y: 0.22 },
    skinRgb: [252, 218, 192],
    headMarginTop: 0.03,
    frameScale: 1.16,
    enclosedBgSeeds: [
      { x: 0.213, y: 0.466 },
      { x: 0.801, y: 0.461 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.27, yMax: 0.35 },
      { xMin: 0.34, xMax: 0.66, yMin: 0.46, yMax: 0.64 },
    ],
    outfitShiftMinY: 0.56,
    outfitHueRange: [332, 16],
    outfitMinSat: 0.42,
    hairHueRange: [36, 52],
    hairMinSat: 0.40,
    hairMaxY: 0.44,
  },
  elf_male: {
    leftEye: { x: 0.414, y: 0.326, rx: 0.036, ry: 0.012 },
    rightEye: { x: 0.578, y: 0.326, rx: 0.036, ry: 0.012 },
    leftCheek: { x: 0.394, y: 0.376 },
    rightCheek: { x: 0.600, y: 0.376 },
    mouth: { x: 0.496, y: 0.444, w: 0.048 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [252, 218, 192],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [{ x: 0.702, y: 0.530 }],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.29, yMax: 0.36 }],
    outfitShiftMinY: 0.49,
    outfitHueRange: [115, 165],
    outfitMinSat: 0.28,
    hairGrayBand: { yMax: 0.46, lMin: 135, lMax: 235, satMax: 0.18 },
  },
  knight_male: {
    leftEye: { x: 0.418, y: 0.348, rx: 0.038, ry: 0.011 },
    rightEye: { x: 0.582, y: 0.348, rx: 0.038, ry: 0.011 },
    leftCheek: { x: 0.402, y: 0.398 },
    rightCheek: { x: 0.598, y: 0.398 },
    mouth: { x: 0.500, y: 0.481, w: 0.066 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [232, 186, 168],
    headMarginTop: 0.02,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.31, yMax: 0.38 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [334, 18],
    outfitMinSat: 0.34,
  },
  aurelion_patron: {
    leftEye: { x: 0.409, y: 0.286, rx: 0.035, ry: 0.015 },
    rightEye: { x: 0.552, y: 0.284, rx: 0.036, ry: 0.017 },
    leftCheek: { x: 0.396, y: 0.332 },
    rightCheek: { x: 0.576, y: 0.328 },
    mouth: { x: 0.472, y: 0.390, w: 0.046 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.64, y: 0.20 },
    skinRgb: [252, 220, 192],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.225, y: 0.483 },
      { x: 0.839, y: 0.450 },
      { x: 0.866, y: 0.714 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.33 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.50, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: null,
    outfitMinSat: 0.4,
  },
  orc_warrior: {
    leftEye: { x: 0.474, y: 0.286, rx: 0.026, ry: 0.012 },
    rightEye: { x: 0.568, y: 0.292, rx: 0.028, ry: 0.014 },
    leftCheek: { x: 0.455, y: 0.336 },
    rightCheek: { x: 0.585, y: 0.340 },
    mouth: { x: 0.552, y: 0.402, w: 0.064 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.64, y: 0.22 },
    skinRgb: [124, 146, 82],
    headMarginTop: 0.03,
    frameScale: 1.18,
    protectedWhiteBoxes: [
      { xMin: 0.42, xMax: 0.62, yMin: 0.26, yMax: 0.33 },
      { xMin: 0.46, xMax: 0.66, yMin: 0.36, yMax: 0.45 },
    ],
    outfitShiftMinY: 0.55,
    outfitHueRange: null,
    outfitMinSat: 0.3,
  },
  orc_female: {
    leftEye: { x: 0.436, y: 0.382, rx: 0.034, ry: 0.014 },
    rightEye: { x: 0.564, y: 0.382, rx: 0.034, ry: 0.014 },
    leftCheek: { x: 0.415, y: 0.428 },
    rightCheek: { x: 0.585, y: 0.428 },
    mouth: { x: 0.500, y: 0.486, w: 0.056 },
    foreheadTopY: 0.30,
    templeMark: { x: 0.65, y: 0.29 },
    skinRgb: [152, 148, 114],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.37, xMax: 0.63, yMin: 0.35, yMax: 0.42 },
      { xMin: 0.42, xMax: 0.58, yMin: 0.45, yMax: 0.53 },
    ],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
    outfitMinSat: 0.3,
  },
  elder_sage: {
    leftEye: { x: 0.434, y: 0.273, rx: 0.031, ry: 0.010 },
    rightEye: { x: 0.566, y: 0.273, rx: 0.031, ry: 0.010 },
    leftCheek: { x: 0.412, y: 0.318 },
    rightCheek: { x: 0.588, y: 0.318 },
    mouth: { x: 0.500, y: 0.372, w: 0.052 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.18 },
    skinRgb: [250, 209, 181],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    protectedWhiteBoxes: [
      { xMin: 0.36, xMax: 0.64, yMin: 0.23, yMax: 0.31 },
      { xMin: 0.39, xMax: 0.61, yMin: 0.33, yMax: 0.46 },
    ],
    outfitShiftMinY: 0.49,
    outfitHueRange: [338, 16],
    outfitMinSat: 0.40,
    hairGrayBand: { yMax: 0.44, lMin: 135, lMax: 240, satMax: 0.18 },
  },
  scholar_mage: {
    leftEye: { x: 0.419, y: 0.352, rx: 0.037, ry: 0.013 },
    rightEye: { x: 0.581, y: 0.352, rx: 0.037, ry: 0.013 },
    leftCheek: { x: 0.404, y: 0.400 },
    rightCheek: { x: 0.596, y: 0.400 },
    mouth: { x: 0.500, y: 0.474, w: 0.050 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [248, 224, 214],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.31, yMax: 0.38 },
      { xMin: 0.40, xMax: 0.60, yMin: 0.52, yMax: 0.72 },
    ],
    outfitShiftMinY: 0.56,
    outfitHueRange: [170, 240],
    outfitMinSat: 0.30,
    hairHueRange: [205, 250],
    hairMinSat: 0.28,
    hairMaxY: 0.46,
  },
  merchant_innkeep: {
    leftEye: { x: 0.427, y: 0.304, rx: 0.035, ry: 0.013 },
    rightEye: { x: 0.573, y: 0.304, rx: 0.035, ry: 0.013 },
    leftCheek: { x: 0.406, y: 0.346 },
    rightCheek: { x: 0.594, y: 0.346 },
    mouth: { x: 0.500, y: 0.395, w: 0.058 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.20 },
    skinRgb: [232, 182, 150],
    headMarginTop: 0.02,
    frameScale: 1.15,
    hasOpenTeethSmile: false,
    enclosedBgSeeds: [{ x: 0.789, y: 0.899 }],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.26, yMax: 0.33 },
      { xMin: 0.41, xMax: 0.59, yMin: 0.46, yMax: 0.72 },
    ],
    outfitShiftMinY: 0.54,
    outfitHueRange: [332, 18],
    outfitMinSat: 0.32,
    hairHueRange: [14, 42],
    hairMinSat: 0.40,
    hairMaxY: 0.36,
  },
  maiden_artisan: {
    leftEye: { x: 0.422, y: 0.355, rx: 0.039, ry: 0.018 },
    rightEye: { x: 0.578, y: 0.355, rx: 0.039, ry: 0.018 },
    leftCheek: { x: 0.400, y: 0.404 },
    rightCheek: { x: 0.600, y: 0.404 },
    mouth: { x: 0.500, y: 0.455, w: 0.048 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.64, y: 0.24 },
    skinRgb: [250, 198, 170],
    headMarginTop: 0.02,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.295, y: 0.485 },
      { x: 0.703, y: 0.485 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.32, yMax: 0.39 },
      { xMin: 0.34, xMax: 0.66, yMin: 0.66, yMax: 0.96 },
    ],
    outfitShiftMinY: 0.64,
    outfitHueRange: [108, 174],
    outfitMinSat: 0.26,
    hairHueRange: [12, 42],
    hairMinSat: 0.42,
    hairMaxY: 0.58,
  },
  ranger_female: {
    leftEye: { x: 0.426, y: 0.318, rx: 0.038, ry: 0.015 },
    rightEye: { x: 0.574, y: 0.318, rx: 0.038, ry: 0.015 },
    leftCheek: { x: 0.404, y: 0.366 },
    rightCheek: { x: 0.596, y: 0.366 },
    mouth: { x: 0.500, y: 0.423, w: 0.046 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [238, 200, 180],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.226, y: 0.423 },
      { x: 0.267, y: 0.229 },
      { x: 0.736, y: 0.438 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.52,
    outfitHueRange: [108, 176],
    outfitMinSat: 0.22,
    hairHueRange: [4, 30],
    hairMinSat: 0.44,
    hairMaxY: 0.45,
  },
  mystic_female: {
    leftEye: { x: 0.418, y: 0.285, rx: 0.039, ry: 0.016 },
    rightEye: { x: 0.576, y: 0.285, rx: 0.039, ry: 0.016 },
    leftCheek: { x: 0.396, y: 0.338 },
    rightCheek: { x: 0.604, y: 0.338 },
    mouth: { x: 0.500, y: 0.391, w: 0.042 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.20 },
    skinRgb: [248, 212, 194],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.239, y: 0.439 },
      { x: 0.771, y: 0.441 },
      { x: 0.294, y: 0.945 },
      { x: 0.714, y: 0.947 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.33 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [275, 338],
    outfitMinSat: 0.26,
    hairHueRange: [255, 295],
    hairMinSat: 0.24,
    hairMaxY: 0.54,
  },
  tavern_barmaid: {
    leftEye: { x: 0.431, y: 0.322, rx: 0.041, ry: 0.017 },
    rightEye: { x: 0.571, y: 0.322, rx: 0.041, ry: 0.017 },
    leftCheek: { x: 0.405, y: 0.356 },
    rightCheek: { x: 0.595, y: 0.356 },
    mouth: { x: 0.500, y: 0.400, w: 0.046 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [244, 178, 148],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.35 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.54, yMax: 0.98 },
    ],
    outfitShiftMinY: 0.62,
    outfitHueRange: [336, 6],
    outfitMinSat: 0.42,
    hairHueRange: [4, 34],
    hairMinSat: 0.42,
    hairMaxY: 0.52,
  },
  apothecary_female: {
    leftEye: { x: 0.428, y: 0.281, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.574, y: 0.281, rx: 0.040, ry: 0.015 },
    leftCheek: { x: 0.405, y: 0.326 },
    rightCheek: { x: 0.595, y: 0.326 },
    mouth: { x: 0.500, y: 0.369, w: 0.048 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [252, 210, 188],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.258, y: 0.249 },
      { x: 0.248, y: 0.367 },
      { x: 0.786, y: 0.371 },
      { x: 0.218, y: 0.492 },
      { x: 0.818, y: 0.480 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.32 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: [168, 236],
    outfitMinSat: 0.26,
    hairGrayBand: { yMax: 0.52, lMin: 145, lMax: 238, satMax: 0.24 },
  },
  harvest_maiden: {
    leftEye: { x: 0.422, y: 0.281, rx: 0.042, ry: 0.020 },
    rightEye: { x: 0.576, y: 0.281, rx: 0.042, ry: 0.020 },
    leftCheek: { x: 0.402, y: 0.336 },
    rightCheek: { x: 0.598, y: 0.336 },
    mouth: { x: 0.500, y: 0.362, w: 0.044 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.21 },
    skinRgb: [253, 219, 198],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.283, y: 0.269 },
      { x: 0.317, y: 0.353 },
      { x: 0.752, y: 0.350 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.27, yMax: 0.35 },
      { xMin: 0.12, xMax: 0.88, yMin: 0.52, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.70,
    outfitHueRange: [44, 102],
    outfitMinSat: 0.28,
    hairHueRange: [12, 46],
    hairMinSat: 0.38,
    hairMaxY: 0.54,
  },
  woodwright_male: {
    leftEye: { x: 0.419, y: 0.301, rx: 0.037, ry: 0.014 },
    rightEye: { x: 0.580, y: 0.301, rx: 0.037, ry: 0.014 },
    leftCheek: { x: 0.404, y: 0.342 },
    rightCheek: { x: 0.596, y: 0.342 },
    mouth: { x: 0.498, y: 0.410, w: 0.060 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [251, 199, 160],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.32 }],
    outfitShiftMinY: 0.55,
    outfitHueRange: [108, 168],
    outfitMinSat: 0.28,
    hairHueRange: [4, 34],
    hairMinSat: 0.36,
    hairMaxY: 0.42,
  },
  butcher_artisan_male: {
    leftEye: { x: 0.427, y: 0.280, rx: 0.035, ry: 0.012 },
    rightEye: { x: 0.573, y: 0.280, rx: 0.035, ry: 0.012 },
    leftCheek: { x: 0.406, y: 0.324 },
    rightCheek: { x: 0.594, y: 0.324 },
    mouth: { x: 0.500, y: 0.374, w: 0.062 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.64, y: 0.19 },
    skinRgb: [237, 185, 147],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.32 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
    outfitMinSat: 0.32,
    hairHueRange: [4, 30],
    hairMinSat: 0.24,
    hairMaxY: 0.40,
  },
  ranger_male: {
    leftEye: { x: 0.427, y: 0.282, rx: 0.036, ry: 0.012 },
    rightEye: { x: 0.573, y: 0.282, rx: 0.036, ry: 0.012 },
    leftCheek: { x: 0.405, y: 0.332 },
    rightCheek: { x: 0.595, y: 0.332 },
    mouth: { x: 0.500, y: 0.385, w: 0.060 },
    foreheadTopY: 0.20,
    templeMark: { x: 0.65, y: 0.20 },
    skinRgb: [245, 204, 175],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.891, y: 0.437 },
      { x: 0.928, y: 0.459 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.27, yMax: 0.34 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: [132, 182],
    outfitMinSat: 0.28,
  },
};

export interface AnimePortraitVariantSpec {
  baseId: AnimePortraitBaseId;
  landmarks: AnimeFacialLandmarks;
  gender: CharacterGender;
  race: RaceId;
  occupation?: WorldNPC['occupation'];
  voiceArchetype: NpcVoiceArchetype;
  badge: PortraitBadgeKind;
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
  guard: 30,
  hunter: 0,
  blacksmith: -90,
  miner: 25,
  merchant: -115,
  scholar: 105,
  doctor: 35,
  tavernkeeper: -100,
  brewer: -95,
  baker: -70,
  farmer: -20,
  miller: 25,
  carpenter: -55,
  tanner: -80,
  butcher: -115,
  elder: 95,
  stablemaster: -45,
  villager: 0,
};

const EYE_HUE_PALETTE = [145, 212, 38, 274, 352, 188];
const ASHBORN_EYE_HUES = [38, 28, 12, 145];
const HAIR_SHIFT_STEPS = [0, -24, 24, -148, 175];
const SILVER_HAIR_TINTS = [-1, 44, 214, 278, 344];

function mapHeadgearToOverlay(
  baseId: AnimePortraitBaseId,
  paperHeadgear: PaperDollHeadgear,
  occ: WorldNPC['occupation']
): AnimeHeadgearOverlay {
  // Never clash headgear over horned Tieflings, masked Goblins, Patron flame crown, hooded Rangers, braided Dwarves, or armored Orcs
  if (
    baseId === 'ashborn_male' ||
    baseId === 'ashborn_female' ||
    baseId === 'ashborn_rogue_female' ||
    baseId === 'goblin_rogue' ||
    baseId === 'aurelion_patron' ||
    baseId === 'orc_warrior' ||
    baseId === 'orc_female' ||
    baseId === 'dwarf_female' ||
    baseId === 'ranger_female'
  ) {
    return 'none';
  }
  if (paperHeadgear === 'elder_crown' || occ === 'elder') return 'elder_crown';
  if (paperHeadgear === 'merchant_beret' || occ === 'merchant') return 'merchant_beret';
  if (paperHeadgear === 'straw_hat' || occ === 'farmer' || occ === 'miller' || occ === 'beekeeper') {
    return baseId === 'elf_female' || baseId === 'harvest_maiden' ? 'none' : 'straw_hat';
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
    baseId = gender === 'female' ? 'orc_female' : 'orc_warrior';
  } else if (race === 'goblin' || race === 'kobold') {
    baseId = 'goblin_rogue';
  } else if (race === 'ashborn' || race === 'skeleton') {
    if (gender === 'female') {
      baseId =
        occ === 'scholar' ||
        occ === 'doctor' ||
        occ === 'elder' ||
        params.spriteKey === 'acolyte' ||
        ((!occ || occ === 'villager') &&
          (archetype.voiceArchetype === 'mystic_grim' || archetype.voiceArchetype === 'scholarly_sage'))
          ? 'ashborn_female'
          : 'ashborn_rogue_female';
    } else {
      baseId = 'ashborn_male';
    }
  } else if (race === 'dwarf' && gender === 'female') {
    baseId = 'dwarf_female';
  } else if (params.id === 'npc_kael' && gender === 'male') {
    baseId = 'knight_male';
  } else if (params.id === 'npc_lyra' && gender === 'female') {
    baseId = 'ranger_female';
  } else if (params.id === 'npc_oak_vill_2' && gender === 'female') {
    baseId = race === 'elf' ? 'elf_female' : 'guild_female';
  } else if (params.id === 'npc_grim_vill_1' && gender === 'male') {
    baseId = 'hero_male';
  } else if (gender === 'female') {
    if (occ === 'tavernkeeper' || occ === 'brewer' || occ === 'baker') {
      baseId = 'tavern_barmaid';
    } else if (occ === 'doctor') {
      baseId = 'apothecary_female';
    } else if (occ === 'scholar' || params.spriteKey === 'acolyte') {
      baseId = 'mystic_female';
    } else if (occ === 'farmer' || occ === 'beekeeper' || occ === 'miller') {
      baseId = 'harvest_maiden';
    } else if (occ === 'hunter' || params.spriteKey === 'ranger' || params.guardKind === 'archer') {
      baseId = 'ranger_female';
    } else if (occ === 'guard' || params.spriteKey === 'vanguard' || occ === 'blacksmith' || occ === 'miner') {
      baseId = 'valkyrie_female';
    } else if (occ === 'tanner' || occ === 'carpenter' || occ === 'stablemaster') {
      baseId = 'maiden_artisan';
    } else if (race === 'elf') {
      baseId = 'elf_female';
    } else if (occ === 'merchant' || occ === 'elder' || occ === 'villager') {
      baseId = (h & 1) === 0 ? 'guild_female' : 'maiden_artisan';
    } else {
      baseId = 'guild_female';
    }
  } else {
    if (params.isElder || occ === 'elder' || params.spriteKey === 'guildmaster') {
      baseId = 'elder_sage';
    } else if (occ === 'guard' || params.spriteKey === 'vanguard' || params.spriteKey === 'guard_spearman') {
      baseId = params.guardKind === 'archer' || params.spriteKey === 'guard_archer' ? 'ranger_male' : 'knight_male';
    } else if (occ === 'hunter' || params.spriteKey === 'ranger') {
      baseId = race === 'elf' ? 'elf_male' : 'ranger_male';
    } else if (occ === 'fisherman') {
      baseId = race === 'elf' ? 'elf_male' : 'woodwright_male';
    } else if (occ === 'scholar' || occ === 'doctor' || params.spriteKey === 'acolyte') {
      baseId = 'scholar_mage';
    } else if (occ === 'carpenter' || occ === 'lumberjack' || occ === 'farmer' || occ === 'miller') {
      baseId = 'woodwright_male';
    } else if (occ === 'butcher' || occ === 'brewer' || occ === 'baker' || occ === 'tanner') {
      baseId = 'butcher_artisan_male';
    } else if (occ === 'blacksmith' || occ === 'miner') {
      baseId = 'craftsman_male';
    } else if (occ === 'merchant' || occ === 'tavernkeeper') {
      baseId = 'merchant_innkeep';
    } else if (race === 'elf') {
      baseId = 'elf_male';
    } else if (occ === 'stablemaster' || occ === 'villager') {
      baseId = (h & 1) === 0 ? 'woodwright_male' : 'hero_male';
    } else {
      baseId = 'hero_male';
    }
  }

  const landmarks = ANIME_BASE_LANDMARKS[baseId];
  const occShift = occ ? OCCUPATION_OUTFIT_SHIFTS[occ] ?? 0 : 0;
  const idJitter = ((h % 5) - 2) * 18;
  let outfitHueShiftDeg = 0;

  if (landmarks.outfitHueRange) {
    if (
      params.id === 'npc_thorne' ||
      params.id === 'npc_kael' ||
      params.id === 'npc_lyra' ||
      params.id === 'npc_oak_tavernkeeper' ||
      params.id === 'npc_grim_tavernkeeper' ||
      params.id === 'npc_grim_doctor' ||
      params.id === 'npc_oak_hunter'
    ) {
      outfitHueShiftDeg = 0;
    } else if (params.id === 'npc_oak_beekeeper') {
      outfitHueShiftDeg = -35;
    } else if (params.id === 'npc_grim_beekeeper') {
      outfitHueShiftDeg = 18;
    } else if (params.id === 'npc_grim_farmer') {
      outfitHueShiftDeg = 35;
    } else if (params.id === 'npc_oak_miller') {
      outfitHueShiftDeg = 42;
    } else if (params.id === 'npc_oak_farmer') {
      outfitHueShiftDeg = -28;
    } else if (params.id === 'npc_oak_carpenter') {
      outfitHueShiftDeg = -55;
    } else if (params.id === 'npc_grim_carpenter') {
      outfitHueShiftDeg = 35;
    } else if (params.id === 'npc_hearth_lumberjack') {
      outfitHueShiftDeg = 15;
    } else if (params.id === 'npc_grim_tanner') {
      outfitHueShiftDeg = -95;
    } else if (params.id === 'npc_mara_stable') {
      outfitHueShiftDeg = -35;
    } else if (params.id === 'npc_oak_doctor') {
      outfitHueShiftDeg = -45;
    } else if (params.id === 'npc_grim_hunter') {
      outfitHueShiftDeg = 155;
    } else if (params.id === 'npc_grimford_elder') {
      outfitHueShiftDeg = 205;
    } else if (baseId === 'goblin_rogue') {
      outfitHueShiftDeg = gender === 'female' ? -105 : occShift;
    } else if (baseId === 'dwarf_female') {
      outfitHueShiftDeg = occ === 'merchant' ? 25 : occShift + idJitter;
    } else if (baseId === 'knight_male') {
      outfitHueShiftDeg = ((h % 5) - 2) * 35;
    } else if (baseId === 'valkyrie_female') {
      outfitHueShiftDeg = occ === 'guard' ? 0 : ((h % 4) - 1) * 40;
    } else if (
      baseId === 'ashborn_male' ||
      baseId === 'ashborn_female' ||
      baseId === 'ashborn_rogue_female'
    ) {
      outfitHueShiftDeg = params.id === 'npc_oak_tanner' ? 26 : params.id === 'npc_grim_merchant' ? 215 : occShift + idJitter;
    } else if (baseId === 'elder_sage') {
      outfitHueShiftDeg = ((h % 4) + 1) * 38;
    } else if (baseId === 'craftsman_male') {
      outfitHueShiftDeg = occ === 'blacksmith' ? (params.id === 'npc_oak_smith' ? 0 : 120) : occShift + idJitter;
    } else {
      outfitHueShiftDeg = params.id === 'npc_grim_vill_1' ? 0 : occShift + idJitter;
    }
  }

  let hairHueShiftDeg = 0;
  let hairTintHueDeg = -1;
  if (landmarks.hairHueRange) {
    hairHueShiftDeg =
      params.id === 'npc_lyra' ||
      params.id === 'npc_thorne' ||
      params.id === 'npc_oak_tavernkeeper' ||
      params.id === 'npc_grim_tavernkeeper' ||
      params.id === 'npc_oak_smith' ||
      params.id === 'npc_oak_butcher' ||
      params.id === 'npc_oak_carpenter'
        ? 0
        : params.id === 'npc_grim_hunter'
          ? 180
          : params.id === 'npc_grim_carpenter'
            ? -18
            : params.id === 'npc_hearth_lumberjack'
              ? 20
              : params.id === 'npc_oak_farmer'
                ? 24
                : params.id === 'npc_oak_miller'
                  ? 16
                  : params.id === 'npc_grim_butcher'
                    ? 18
                    : params.id === 'npc_oak_brewer'
                      ? -14
                      : params.id === 'npc_grim_brewer'
                        ? 22
                        : params.id === 'npc_grim_beekeeper'
                          ? -22
                          : params.id === 'npc_grim_farmer'
                            ? 14
                            : baseId === 'ashborn_female' || baseId === 'ashborn_rogue_female'
                              ? [0, -18, 22, 260][(h >>> 4) % 4]
                              : HAIR_SHIFT_STEPS[(h >>> 4) % HAIR_SHIFT_STEPS.length];
  } else if (landmarks.hairGrayBand) {
    hairTintHueDeg =
      params.id === 'npc_thorne' || params.id === 'npc_grim_doctor'
        ? -1
        : params.id === 'npc_oak_beekeeper' || params.id === 'npc_mara_stable'
          ? 44
          : params.id === 'npc_oak_farmer'
            ? 145
            : SILVER_HAIR_TINTS[(h >>> 5) % SILVER_HAIR_TINTS.length];
  }

  const eyeIrisHueDeg = isPatron
    ? -1
    : params.id === 'npc_kael'
      ? 205
      : params.id === 'npc_lyra' || params.id === 'npc_grim_doctor'
        ? 145
        : params.id === 'npc_vesper'
          ? 34
          : params.id === 'npc_oak_tanner'
            ? 145
            : params.id === 'npc_grim_merchant'
              ? 188
              : params.id === 'npc_grim_tavernkeeper'
                ? 36
                : race === 'ashborn'
                  ? ASHBORN_EYE_HUES[(h >>> 7) % ASHBORN_EYE_HUES.length]
                  : baseId === 'goblin_rogue' && gender === 'female'
                    ? 352
                    : EYE_HUE_PALETTE[(h >>> 7) % EYE_HUE_PALETTE.length];

  let auraKind: AnimeAuraKind = 'none';
  if (isPatron) auraKind = 'patron_solar';
  else if (occ === 'blacksmith' || occ === 'miner' || race === 'ashborn') auraKind = 'forge_ember';
  else if (race === 'elf' || occ === 'hunter' || occ === 'farmer' || occ === 'carpenter' || occ === 'lumberjack' || occ === 'beekeeper') auraKind = 'sylvan_petals';
  else if (occ === 'scholar' || occ === 'doctor' || params.id === 'npc_vesper') auraKind = 'arcane_rune';
  else if (occ === 'tavernkeeper' || occ === 'baker' || occ === 'brewer' || occ === 'elder' || occ === 'butcher') auraKind = 'hearth_warm';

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
    baseId === 'tavern_barmaid'
      ? 'Crimson-Laced Tavern Corset'
      : baseId === 'apothecary_female'
        ? 'Elixir-Bandolier Apothecary Robe'
        : baseId === 'harvest_maiden'
          ? occ === 'beekeeper'
            ? 'Honeycomb Pastoral Corset'
            : 'Sunlit Harvest Peasant Bodice'
          : baseId === 'woodwright_male'
            ? occ === 'miller'
              ? 'Dusted Miller Work Harness'
              : occ === 'farmer'
                ? 'Verdant Fieldman Tunic'
                : 'Master Woodwright Tool Harness'
            : baseId === 'butcher_artisan_male'
              ? occ === 'brewer'
                ? 'Copper-Vat Cooper Apron'
                : 'Oiled-Leather Master Butcher Apron'
              : baseId === 'ranger_male'
                ? 'Wolf-Fur Sylvan Hunting Jerkin'
                : baseId === 'knight_male'
                  ? 'Bastion Runed Plate'
                  : baseId === 'valkyrie_female'
                    ? 'Valkyrie Winged Plate'
                    : baseId === 'elder_sage'
                      ? 'Guildmaster Lion Mantle'
                      : baseId === 'scholar_mage'
                        ? 'Arcane Alchemist Coat'
                        : baseId === 'merchant_innkeep'
                          ? occ === 'tavernkeeper'
                            ? 'Velvet Barkeep Waistcoat'
                            : 'Velvet Noble Coat'
                          : baseId === 'maiden_artisan'
                            ? occ === 'tanner'
                              ? 'Tanned-Hide Artisan Corset'
                              : 'Emerald Silk Corset'
                            : baseId === 'ranger_female'
                              ? 'Moon-Clasp Ranger Cloak'
                              : baseId === 'mystic_female'
                                ? 'Coven Velvet Bodice'
                                : baseId === 'dwarf_female'
                                  ? 'Dwarven Rune Harness'
                                  : baseId === 'craftsman_male'
                                    ? 'Forgemaster Pauldron'
                                    : baseId === 'orc_warrior'
                                      ? 'Iron Fur Harness'
                                      : baseId === 'orc_female'
                                        ? 'Wolf-Fur Spiked Plate'
                                        : baseId === 'ashborn_rogue_female'
                                          ? 'Tiefling Frontier Brigandine'
                                          : baseId === 'ashborn_male' || baseId === 'ashborn_female'
                                            ? occ === 'tanner'
                                              ? 'Tiefling Cured-Hide Coat'
                                              : occ === 'merchant'
                                                ? 'Tiefling Guild Factor Coat'
                                                : 'Tiefling Ember Vestments'
                                            : baseId === 'elf_male'
                                              ? 'Sylvan Leather Guard'
                                              : baseId === 'elf_female'
                                                ? 'High-Elf Silk Mantle'
                                                : baseId === 'aurelion_patron'
                                                  ? 'Solar Hearth Raiment'
                                                  : baseId === 'goblin_rogue'
                                                    ? 'Shadow Scout Brigandine'
                                                    : baseId === 'guild_female'
                                                      ? 'Midnight Lace Corset'
                                                      : 'Obsidian Adventurer Coat';

  const quantizedShift = landmarks.outfitHueRange ? Math.round(outfitHueShiftDeg / 5) * 5 : 0;
  // Kael already features an engraved cheek scar in art; avoid painting duplicate scar over it
  const resolvedFaceMark =
    isPatron || (baseId === 'knight_male' && archetype.faceMark === 'cheek_scar') || baseId === 'dwarf_female' && archetype.faceMark === 'freckles'
      ? 'none'
      : archetype.faceMark;

  return {
    baseId,
    landmarks,
    gender,
    race,
    occupation: occ,
    voiceArchetype: archetype.voiceArchetype,
    badge: archetype.badge,
    outfitHueShiftDeg: quantizedShift,
    hairHueShiftDeg,
    hairTintHueDeg,
    eyeIrisHueDeg,
    rimColor,
    auraKind,
    eyewear: isPatron ? 'none' : archetype.eyewear,
    faceMark: resolvedFaceMark,
    headgearOverlay,
    propKind: isPatron ? 'none' : archetype.propKind,
    variantKey: `${baseId}:${quantizedShift}:${hairHueShiftDeg}:${hairTintHueDeg}:${eyeIrisHueDeg}`,
    isGoblinMasked: baseId === 'goblin_rogue',
    isTusked: baseId === 'orc_warrior' || baseId === 'orc_female',
    isPatron,
    attireLabel,
  };
}
