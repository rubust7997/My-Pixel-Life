import {
  buildNpcPaperDollSpec,
  PaperDollHairStyle,
  PaperDollSpec,
  shadeColor,
} from './paperDoll';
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
  | 'ranger_male'
  | 'stable_ostler_elf'
  | 'beekeeper_apiarist_elf'
  | 'brewer_cooper_dwarf'
  | 'quarry_miner_dwarf'
  | 'ashborn_scholar_lord'
  | 'miller_baker_hero'
  | 'dwarf_quartermaster_male'
  | 'elf_farmer_male'
  | 'dwarf_elder_female'
  | 'ashborn_factor_male'
  | 'dwarf_smith_rival_male'
  | 'elf_carpenter_female'
  | 'human_butcher_male'
  | 'elf_tracker_female'
  | 'human_tanner_female'
  | 'human_brewer_male'
  | 'human_stablemaster_male'
  | 'human_villager_wainwright'
  | 'slime_shaman'
  | 'kobold_smith'
  | 'goblin_merchant_female'
  | 'fisherman_angler'
  | 'miller_maiden_female'
  | 'ashen_warlock_male'
  | 'fisher_maiden_female'
  | 'dwarf_smith_female'
  | 'ostler_rider_female'
  | 'carpenter_maiden_female'
  | 'tanner_seamstress_female'
  | 'elf_steward_female'
  | 'farmer_harvester_male'
  | 'butcher_maiden_female'
  | 'brewmaster_male'
  | 'ashborn_lady_female'
  | 'dwarf_artisan_female'
  | 'veteran_farmer_man'
  | 'elegant_smith_lady'
  | 'intimidating_broker_male'
  | 'veteran_captain_female'
  | 'eccentric_herbalist_female'
  | 'modest_noble_lady';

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
  /** Optional minimum channel threshold (default 224) for exterior studio-white flood fill */
  bgFloodMinThresh?: number;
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
    mouth: { x: 0.500, y: 0.380, w: 0.046 },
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
    mouth: { x: 0.500, y: 0.411, w: 0.044 },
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
    mouth: { x: 0.502, y: 0.336, w: 0.058 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.64, y: 0.17 },
    skinRgb: [239, 191, 156],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    hasOpenTeethSmile: true,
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
    mouth: { x: 0.500, y: 0.484, w: 0.060 },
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
    mouth: { x: 0.500, y: 0.511, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.436, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.477, w: 0.062 },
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
    mouth: { x: 0.499, y: 0.400, w: 0.046 },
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
    mouth: { x: 0.496, y: 0.438, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.474, w: 0.062 },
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
    mouth: { x: 0.456, y: 0.383, w: 0.046 },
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
    mouth: { x: 0.500, y: 0.366, w: 0.054 },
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
    mouth: { x: 0.500, y: 0.470, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.390, w: 0.058 },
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
    mouth: { x: 0.500, y: 0.450, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.417, w: 0.046 },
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
    mouth: { x: 0.500, y: 0.380, w: 0.044 },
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
    mouth: { x: 0.500, y: 0.398, w: 0.048 },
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
    mouth: { x: 0.500, y: 0.366, w: 0.046 },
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
    mouth: { x: 0.500, y: 0.358, w: 0.046 },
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
    mouth: { x: 0.498, y: 0.407, w: 0.058 },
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
    mouth: { x: 0.500, y: 0.373, w: 0.062 },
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
    mouth: { x: 0.500, y: 0.382, w: 0.058 },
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
  stable_ostler_elf: {
    leftEye: { x: 0.386, y: 0.293, rx: 0.036, ry: 0.017 },
    rightEye: { x: 0.529, y: 0.289, rx: 0.038, ry: 0.018 },
    leftCheek: { x: 0.376, y: 0.340 },
    rightCheek: { x: 0.548, y: 0.336 },
    mouth: { x: 0.450, y: 0.375, w: 0.044 },
    foreheadTopY: 0.20,
    templeMark: { x: 0.58, y: 0.19 },
    skinRgb: [254, 215, 186],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.603, y: 0.428 },
      { x: 0.631, y: 0.459 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.60, yMin: 0.25, yMax: 0.33 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [50, 98],
    outfitMinSat: 0.30,
    hairHueRange: [32, 54],
    hairMinSat: 0.42,
    hairMaxY: 0.52,
  },
  beekeeper_apiarist_elf: {
    leftEye: { x: 0.410, y: 0.270, rx: 0.036, ry: 0.016 },
    rightEye: { x: 0.548, y: 0.265, rx: 0.038, ry: 0.016 },
    leftCheek: { x: 0.394, y: 0.315 },
    rightCheek: { x: 0.566, y: 0.312 },
    mouth: { x: 0.472, y: 0.352, w: 0.044 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.62, y: 0.18 },
    skinRgb: [253, 218, 193],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.62, yMin: 0.23, yMax: 0.30 }],
    outfitShiftMinY: 0.66,
    outfitHueRange: [26, 52],
    outfitMinSat: 0.42,
    hairHueRange: [12, 34],
    hairMinSat: 0.38,
    hairMaxY: 0.46,
  },
  brewer_cooper_dwarf: {
    leftEye: { x: 0.422, y: 0.279, rx: 0.032, ry: 0.011 },
    rightEye: { x: 0.573, y: 0.279, rx: 0.032, ry: 0.011 },
    leftCheek: { x: 0.402, y: 0.324 },
    rightCheek: { x: 0.594, y: 0.324 },
    mouth: { x: 0.499, y: 0.375, w: 0.056 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [241, 193, 155],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.25, yMax: 0.31 }],
    outfitShiftMinY: 0.64,
    outfitHueRange: [342, 16],
    outfitMinSat: 0.34,
    hairHueRange: [8, 30],
    hairMinSat: 0.40,
    hairMaxY: 0.38,
  },
  quarry_miner_dwarf: {
    leftEye: { x: 0.424, y: 0.282, rx: 0.029, ry: 0.010 },
    rightEye: { x: 0.575, y: 0.282, rx: 0.029, ry: 0.010 },
    leftCheek: { x: 0.404, y: 0.326 },
    rightCheek: { x: 0.596, y: 0.326 },
    mouth: { x: 0.499, y: 0.390, w: 0.056 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [223, 179, 151],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.25, yMax: 0.31 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
    outfitMinSat: 0.30,
    hairGrayBand: { yMax: 0.42, lMin: 110, lMax: 225, satMax: 0.16 },
  },
  ashborn_scholar_lord: {
    leftEye: { x: 0.420, y: 0.338, rx: 0.033, ry: 0.010 },
    rightEye: { x: 0.576, y: 0.335, rx: 0.033, ry: 0.010 },
    leftCheek: { x: 0.400, y: 0.384 },
    rightCheek: { x: 0.596, y: 0.384 },
    mouth: { x: 0.499, y: 0.443, w: 0.052 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [176, 56, 70],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.265, y: 0.196 },
      { x: 0.749, y: 0.196 },
      { x: 0.752, y: 0.270 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.31, yMax: 0.37 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [270, 338],
    outfitMinSat: 0.28,
  },
  miller_baker_hero: {
    leftEye: { x: 0.436, y: 0.254, rx: 0.032, ry: 0.011 },
    rightEye: { x: 0.574, y: 0.255, rx: 0.032, ry: 0.011 },
    leftCheek: { x: 0.415, y: 0.300 },
    rightCheek: { x: 0.592, y: 0.300 },
    mouth: { x: 0.506, y: 0.338, w: 0.062 },
    foreheadTopY: 0.16,
    templeMark: { x: 0.65, y: 0.17 },
    skinRgb: [244, 190, 152],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.23, yMax: 0.28 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [24, 46],
    outfitMinSat: 0.28,
    hairHueRange: [20, 44],
    hairMinSat: 0.28,
    hairMaxY: 0.34,
  },
  dwarf_quartermaster_male: {
    leftEye: { x: 0.434, y: 0.214, rx: 0.030, ry: 0.010 },
    rightEye: { x: 0.564, y: 0.214, rx: 0.030, ry: 0.010 },
    leftCheek: { x: 0.412, y: 0.252 },
    rightCheek: { x: 0.586, y: 0.252 },
    mouth: { x: 0.499, y: 0.295, w: 0.060 },
    foreheadTopY: 0.14,
    templeMark: { x: 0.64, y: 0.14 },
    skinRgb: [234, 184, 149],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    hasOpenTeethSmile: true,
    enclosedBgSeeds: [
      { x: 0.145, y: 0.791 },
      { x: 0.855, y: 0.782 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.37, xMax: 0.63, yMin: 0.19, yMax: 0.24 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: [342, 18],
    outfitMinSat: 0.34,
    hairHueRange: [12, 34],
    hairMinSat: 0.38,
    hairMaxY: 0.30,
  },
  elf_farmer_male: {
    leftEye: { x: 0.445, y: 0.231, rx: 0.030, ry: 0.011 },
    rightEye: { x: 0.563, y: 0.231, rx: 0.030, ry: 0.011 },
    leftCheek: { x: 0.422, y: 0.278 },
    rightCheek: { x: 0.584, y: 0.278 },
    mouth: { x: 0.502, y: 0.307, w: 0.052 },
    foreheadTopY: 0.15,
    templeMark: { x: 0.63, y: 0.15 },
    skinRgb: [250, 209, 179],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.341, y: 0.132 },
      { x: 0.700, y: 0.270 },
      { x: 0.347, y: 0.407 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.62, yMin: 0.20, yMax: 0.26 }],
    outfitShiftMinY: 0.45,
    outfitHueRange: [110, 165],
    outfitMinSat: 0.26,
    hairHueRange: [32, 54],
    hairMinSat: 0.42,
    hairMaxY: 0.38,
  },
  dwarf_elder_female: {
    leftEye: { x: 0.402, y: 0.352, rx: 0.037, ry: 0.015 },
    rightEye: { x: 0.598, y: 0.352, rx: 0.037, ry: 0.015 },
    leftCheek: { x: 0.386, y: 0.402 },
    rightCheek: { x: 0.614, y: 0.402 },
    mouth: { x: 0.500, y: 0.491, w: 0.056 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.66, y: 0.24 },
    skinRgb: [245, 202, 183],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.66, yMin: 0.32, yMax: 0.39 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [336, 16],
    outfitMinSat: 0.38,
    hairGrayBand: { yMax: 0.52, lMin: 140, lMax: 238, satMax: 0.16 },
  },
  ashborn_factor_male: {
    leftEye: { x: 0.409, y: 0.347, rx: 0.036, ry: 0.012 },
    rightEye: { x: 0.592, y: 0.347, rx: 0.036, ry: 0.012 },
    leftCheek: { x: 0.390, y: 0.396 },
    rightCheek: { x: 0.610, y: 0.396 },
    mouth: { x: 0.500, y: 0.474, w: 0.068 },
    foreheadTopY: 0.24,
    templeMark: { x: 0.65, y: 0.24 },
    skinRgb: [180, 59, 66],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.31, yMax: 0.38 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [200, 248],
    outfitMinSat: 0.32,
  },
  dwarf_smith_rival_male: {
    leftEye: { x: 0.442, y: 0.223, rx: 0.030, ry: 0.010 },
    rightEye: { x: 0.567, y: 0.223, rx: 0.030, ry: 0.010 },
    leftCheek: { x: 0.422, y: 0.264 },
    rightCheek: { x: 0.586, y: 0.264 },
    mouth: { x: 0.501, y: 0.296, w: 0.072 },
    foreheadTopY: 0.14,
    templeMark: { x: 0.64, y: 0.14 },
    skinRgb: [231, 184, 154],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasBeard: true,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.63, yMin: 0.19, yMax: 0.25 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.30,
    hairGrayBand: { yMax: 0.36, lMin: 110, lMax: 220, satMax: 0.14 },
  },
  elf_carpenter_female: {
    leftEye: { x: 0.417, y: 0.285, rx: 0.036, ry: 0.015 },
    rightEye: { x: 0.581, y: 0.284, rx: 0.036, ry: 0.015 },
    leftCheek: { x: 0.398, y: 0.332 },
    rightCheek: { x: 0.600, y: 0.332 },
    mouth: { x: 0.499, y: 0.370, w: 0.046 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.64, y: 0.19 },
    skinRgb: [249, 200, 183],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.307, y: 0.483 },
      { x: 0.360, y: 0.467 },
      { x: 0.391, y: 0.459 },
      { x: 0.719, y: 0.435 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.32 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [68, 128],
    outfitMinSat: 0.28,
    hairHueRange: [30, 52],
    hairMinSat: 0.38,
    hairMaxY: 0.52,
  },
  human_butcher_male: {
    leftEye: { x: 0.425, y: 0.270, rx: 0.041, ry: 0.012 },
    rightEye: { x: 0.578, y: 0.270, rx: 0.041, ry: 0.011 },
    leftCheek: { x: 0.402, y: 0.318 },
    rightCheek: { x: 0.598, y: 0.318 },
    mouth: { x: 0.502, y: 0.371, w: 0.068 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.64, y: 0.18 },
    skinRgb: [226, 183, 149],
    headMarginTop: 0.03,
    frameScale: 1.14,
    bgFloodMinThresh: 232,
    enclosedBgSeeds: [
      { x: 0.356, y: 0.402 },
      { x: 0.643, y: 0.400 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.24, yMax: 0.31 },
      { xMin: 0.04, xMax: 0.96, yMin: 0.45, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.48,
    outfitHueRange: null,
    outfitMinSat: 0.32,
  },
  elf_tracker_female: {
    leftEye: { x: 0.424, y: 0.272, rx: 0.043, ry: 0.017 },
    rightEye: { x: 0.585, y: 0.272, rx: 0.043, ry: 0.015 },
    leftCheek: { x: 0.402, y: 0.320 },
    rightCheek: { x: 0.600, y: 0.320 },
    mouth: { x: 0.500, y: 0.361, w: 0.050 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.64, y: 0.19 },
    skinRgb: [248, 212, 188],
    headMarginTop: 0.03,
    frameScale: 1.15,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.24, yMax: 0.31 }],
    outfitShiftMinY: 0.48,
    outfitHueRange: [120, 168],
    outfitMinSat: 0.24,
    hairHueRange: [215, 250],
    hairMinSat: 0.22,
    hairMaxY: 0.48,
  },
  human_tanner_female: {
    leftEye: { x: 0.431, y: 0.273, rx: 0.039, ry: 0.014 },
    rightEye: { x: 0.579, y: 0.274, rx: 0.039, ry: 0.013 },
    leftCheek: { x: 0.406, y: 0.316 },
    rightCheek: { x: 0.596, y: 0.316 },
    mouth: { x: 0.500, y: 0.356, w: 0.048 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.64, y: 0.19 },
    skinRgb: [249, 209, 174],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.727, y: 0.340 },
      { x: 0.723, y: 0.419 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.24, yMax: 0.31 },
      { xMin: 0.12, xMax: 0.88, yMin: 0.60, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.66,
    outfitHueRange: [4, 42],
    outfitMinSat: 0.32,
    hairHueRange: [4, 28],
    hairMinSat: 0.34,
    hairMaxY: 0.68,
  },
  human_brewer_male: {
    leftEye: { x: 0.417, y: 0.287, rx: 0.038, ry: 0.013 },
    rightEye: { x: 0.573, y: 0.286, rx: 0.038, ry: 0.013 },
    leftCheek: { x: 0.398, y: 0.336 },
    rightCheek: { x: 0.594, y: 0.336 },
    mouth: { x: 0.496, y: 0.390, w: 0.062 },
    foreheadTopY: 0.20,
    templeMark: { x: 0.64, y: 0.20 },
    skinRgb: [247, 203, 168],
    headMarginTop: 0.03,
    frameScale: 1.14,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.32 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [22, 54],
    outfitMinSat: 0.28,
    hairHueRange: [12, 42],
    hairMinSat: 0.38,
    hairMaxY: 0.40,
  },
  human_stablemaster_male: {
    leftEye: { x: 0.431, y: 0.300, rx: 0.035, ry: 0.010 },
    rightEye: { x: 0.570, y: 0.300, rx: 0.035, ry: 0.010 },
    leftCheek: { x: 0.408, y: 0.345 },
    rightCheek: { x: 0.592, y: 0.345 },
    mouth: { x: 0.500, y: 0.396, w: 0.064 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.64, y: 0.21 },
    skinRgb: [243, 192, 149],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.26, yMax: 0.33 }],
    outfitShiftMinY: 0.52,
    outfitHueRange: [8, 36],
    outfitMinSat: 0.28,
    hairHueRange: [8, 34],
    hairMinSat: 0.30,
    hairMaxY: 0.42,
  },
  human_villager_wainwright: {
    leftEye: { x: 0.417, y: 0.314, rx: 0.041, ry: 0.015 },
    rightEye: { x: 0.580, y: 0.314, rx: 0.041, ry: 0.015 },
    leftCheek: { x: 0.396, y: 0.364 },
    rightCheek: { x: 0.600, y: 0.364 },
    mouth: { x: 0.500, y: 0.422, w: 0.062 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.64, y: 0.22 },
    skinRgb: [252, 207, 174],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.27, yMax: 0.35 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [14, 44],
    outfitMinSat: 0.30,
    hairHueRange: [26, 52],
    hairMinSat: 0.24,
    hairMaxY: 0.42,
  },
  slime_shaman: {
    leftEye: { x: 0.355, y: 0.292, rx: 0.042, ry: 0.023 },
    rightEye: { x: 0.502, y: 0.294, rx: 0.048, ry: 0.024 },
    leftCheek: { x: 0.335, y: 0.352 },
    rightCheek: { x: 0.518, y: 0.356 },
    mouth: { x: 0.404, y: 0.365, w: 0.064 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.58, y: 0.23 },
    skinRgb: [131, 199, 200],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.803, y: 0.457 },
      { x: 0.321, y: 0.496 },
      { x: 0.717, y: 0.823 },
      { x: 0.288, y: 0.856 },
    ],
    bgFloodMinThresh: 226,
    protectedWhiteBoxes: [{ xMin: 0.29, xMax: 0.58, yMin: 0.25, yMax: 0.34 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [145, 210],
    outfitMinSat: 0.24,
    hairHueRange: [135, 195],
    hairMinSat: 0.28,
    hairMaxY: 0.46,
  },
  kobold_smith: {
    leftEye: { x: 0.402, y: 0.342, rx: 0.046, ry: 0.024 },
    rightEye: { x: 0.562, y: 0.342, rx: 0.050, ry: 0.024 },
    leftCheek: { x: 0.395, y: 0.398 },
    rightCheek: { x: 0.578, y: 0.398 },
    mouth: { x: 0.474, y: 0.400, w: 0.068 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.65, y: 0.25 },
    skinRgb: [232, 149, 114],
    headMarginTop: 0.02,
    frameScale: 1.12,
    enclosedBgSeeds: [{ x: 0.289, y: 0.878 }],
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.33, xMax: 0.64, yMin: 0.29, yMax: 0.38 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [12, 42],
    outfitMinSat: 0.28,
    hairGrayBand: { yMax: 0.46, lMin: 115, lMax: 225, satMax: 0.24 },
  },
  goblin_merchant_female: {
    leftEye: { x: 0.388, y: 0.392, rx: 0.045, ry: 0.024 },
    rightEye: { x: 0.548, y: 0.384, rx: 0.045, ry: 0.024 },
    leftCheek: { x: 0.382, y: 0.436 },
    rightCheek: { x: 0.564, y: 0.428 },
    mouth: { x: 0.468, y: 0.448, w: 0.068 },
    foreheadTopY: 0.28,
    templeMark: { x: 0.64, y: 0.29 },
    skinRgb: [148, 152, 94],
    headMarginTop: 0.04,
    frameScale: 1.16,
    enclosedBgSeeds: [
      { x: 0.714, y: 0.835 },
      { x: 0.301, y: 0.882 },
    ],
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.32, xMax: 0.62, yMin: 0.34, yMax: 0.43 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [325, 25],
    outfitMinSat: 0.28,
    hairHueRange: [305, 355],
    hairMinSat: 0.16,
    hairMaxY: 0.52,
  },
  fisherman_angler: {
    leftEye: { x: 0.400, y: 0.350, rx: 0.036, ry: 0.014 },
    rightEye: { x: 0.556, y: 0.350, rx: 0.036, ry: 0.014 },
    leftCheek: { x: 0.390, y: 0.395 },
    rightCheek: { x: 0.566, y: 0.395 },
    mouth: { x: 0.484, y: 0.437, w: 0.064 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.63, y: 0.25 },
    skinRgb: [227, 175, 131],
    headMarginTop: 0.04,
    frameScale: 1.16,
    bgFloodMinThresh: 228,
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.62, yMin: 0.31, yMax: 0.39 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [195, 242],
    outfitMinSat: 0.16,
    hairHueRange: [190, 238],
    hairMinSat: 0.22,
    hairMaxY: 0.44,
  },
  miller_maiden_female: {
    leftEye: { x: 0.426, y: 0.272, rx: 0.044, ry: 0.024 },
    rightEye: { x: 0.566, y: 0.272, rx: 0.044, ry: 0.024 },
    leftCheek: { x: 0.415, y: 0.336 },
    rightCheek: { x: 0.580, y: 0.336 },
    mouth: { x: 0.496, y: 0.354, w: 0.056 },
    foreheadTopY: 0.20,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [249, 217, 195],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.748, y: 0.357 },
      { x: 0.306, y: 0.381 },
      { x: 0.726, y: 0.440 },
      { x: 0.310, y: 0.444 },
      { x: 0.697, y: 0.802 },
    ],
    bgFloodMinThresh: 236,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.63, yMin: 0.22, yMax: 0.32 }],
    outfitShiftMinY: 0.50,
    outfitHueRange: [330, 20],
    outfitMinSat: 0.32,
    hairHueRange: [24, 48],
    hairMinSat: 0.26,
    hairMaxY: 0.48,
  },
  ashen_warlock_male: {
    leftEye: { x: 0.398, y: 0.396, rx: 0.036, ry: 0.013 },
    rightEye: { x: 0.572, y: 0.396, rx: 0.036, ry: 0.013 },
    leftCheek: { x: 0.392, y: 0.436 },
    rightCheek: { x: 0.582, y: 0.436 },
    mouth: { x: 0.486, y: 0.496, w: 0.068 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.65, y: 0.26 },
    skinRgb: [144, 51, 69],
    headMarginTop: 0.03,
    frameScale: 1.13,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.63, yMin: 0.36, yMax: 0.43 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: [325, 25],
    outfitMinSat: 0.24,
    hairHueRange: [215, 265],
    hairMinSat: 0.22,
    hairMaxY: 0.42,
  },
  fisher_maiden_female: {
    leftEye: { x: 0.422, y: 0.289, rx: 0.042, ry: 0.017 },
    rightEye: { x: 0.592, y: 0.289, rx: 0.042, ry: 0.017 },
    leftCheek: { x: 0.402, y: 0.340 },
    rightCheek: { x: 0.606, y: 0.340 },
    mouth: { x: 0.506, y: 0.380, w: 0.050 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.21 },
    skinRgb: [247, 199, 181],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.33 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [190, 240],
    outfitMinSat: 0.26,
    hairHueRange: [170, 210],
    hairMinSat: 0.26,
    hairMaxY: 0.50,
  },
  dwarf_smith_female: {
    leftEye: { x: 0.415, y: 0.318, rx: 0.042, ry: 0.017 },
    rightEye: { x: 0.587, y: 0.318, rx: 0.042, ry: 0.017 },
    leftCheek: { x: 0.396, y: 0.368 },
    rightCheek: { x: 0.604, y: 0.368 },
    mouth: { x: 0.500, y: 0.412, w: 0.050 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [246, 172, 145],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [335, 16],
    outfitMinSat: 0.36,
    hairHueRange: [4, 28],
    hairMinSat: 0.48,
    hairMaxY: 0.56,
  },
  ostler_rider_female: {
    leftEye: { x: 0.422, y: 0.372, rx: 0.042, ry: 0.017 },
    rightEye: { x: 0.578, y: 0.371, rx: 0.042, ry: 0.017 },
    leftCheek: { x: 0.402, y: 0.415 },
    rightCheek: { x: 0.598, y: 0.415 },
    mouth: { x: 0.504, y: 0.448, w: 0.048 },
    foreheadTopY: 0.28,
    templeMark: { x: 0.64, y: 0.27 },
    skinRgb: [249, 204, 180],
    headMarginTop: 0.03,
    frameScale: 1.14,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.33, yMax: 0.41 }],
    outfitShiftMinY: 0.60,
    outfitHueRange: [330, 32],
    outfitMinSat: 0.36,
    hairHueRange: [4, 28],
    hairMinSat: 0.42,
    hairMaxY: 0.56,
  },
  carpenter_maiden_female: {
    leftEye: { x: 0.418, y: 0.270, rx: 0.041, ry: 0.018 },
    rightEye: { x: 0.583, y: 0.268, rx: 0.041, ry: 0.018 },
    leftCheek: { x: 0.398, y: 0.316 },
    rightCheek: { x: 0.602, y: 0.316 },
    mouth: { x: 0.504, y: 0.354, w: 0.050 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.65, y: 0.18 },
    skinRgb: [239, 197, 165],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.23, yMax: 0.31 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: [52, 98],
    outfitMinSat: 0.26,
    hairHueRange: [22, 46],
    hairMinSat: 0.40,
    hairMaxY: 0.44,
  },
  tanner_seamstress_female: {
    leftEye: { x: 0.431, y: 0.268, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.583, y: 0.268, rx: 0.040, ry: 0.015 },
    leftCheek: { x: 0.408, y: 0.314 },
    rightCheek: { x: 0.600, y: 0.314 },
    mouth: { x: 0.499, y: 0.358, w: 0.050 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.65, y: 0.18 },
    skinRgb: [244, 175, 150],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.23, yMax: 0.31 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [332, 16],
    outfitMinSat: 0.36,
    hairHueRange: [270, 325],
    hairMinSat: 0.24,
    hairMaxY: 0.58,
  },
  elf_steward_female: {
    leftEye: { x: 0.420, y: 0.324, rx: 0.040, ry: 0.016 },
    rightEye: { x: 0.580, y: 0.324, rx: 0.040, ry: 0.016 },
    leftCheek: { x: 0.400, y: 0.372 },
    rightCheek: { x: 0.600, y: 0.372 },
    mouth: { x: 0.500, y: 0.417, w: 0.048 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [247, 215, 203],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.220, y: 0.458 },
      { x: 0.790, y: 0.459 },
    ],
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [205, 248],
    outfitMinSat: 0.34,
    hairHueRange: [345, 22],
    hairMinSat: 0.26,
    hairMaxY: 0.58,
  },
  farmer_harvester_male: {
    leftEye: { x: 0.415, y: 0.296, rx: 0.036, ry: 0.012 },
    rightEye: { x: 0.579, y: 0.294, rx: 0.036, ry: 0.012 },
    leftCheek: { x: 0.398, y: 0.344 },
    rightCheek: { x: 0.598, y: 0.344 },
    mouth: { x: 0.499, y: 0.400, w: 0.068 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.64, y: 0.20 },
    skinRgb: [253, 203, 151],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.33 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [50, 96],
    outfitMinSat: 0.26,
    hairHueRange: [12, 42],
    hairMinSat: 0.40,
    hairMaxY: 0.42,
  },
  butcher_maiden_female: {
    leftEye: { x: 0.419, y: 0.326, rx: 0.041, ry: 0.017 },
    rightEye: { x: 0.581, y: 0.326, rx: 0.041, ry: 0.017 },
    leftCheek: { x: 0.398, y: 0.376 },
    rightCheek: { x: 0.602, y: 0.376 },
    mouth: { x: 0.506, y: 0.442, w: 0.052 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [255, 220, 190],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: [336, 18],
    outfitMinSat: 0.28,
    hairHueRange: [338, 16],
    hairMinSat: 0.18,
    hairMaxY: 0.54,
  },
  brewmaster_male: {
    leftEye: { x: 0.420, y: 0.242, rx: 0.036, ry: 0.011 },
    rightEye: { x: 0.578, y: 0.242, rx: 0.036, ry: 0.011 },
    leftCheek: { x: 0.400, y: 0.292 },
    rightCheek: { x: 0.598, y: 0.292 },
    mouth: { x: 0.502, y: 0.382, w: 0.064 },
    foreheadTopY: 0.16,
    templeMark: { x: 0.64, y: 0.16 },
    skinRgb: [248, 198, 164],
    headMarginTop: 0.03,
    frameScale: 1.14,
    hasOpenTeethSmile: true,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.20, yMax: 0.28 }],
    outfitShiftMinY: 0.48,
    outfitHueRange: [328, 18],
    outfitMinSat: 0.36,
    hairHueRange: [215, 255],
    hairMinSat: 0.24,
    hairMaxY: 0.36,
  },
  ashborn_lady_female: {
    leftEye: { x: 0.415, y: 0.324, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.566, y: 0.324, rx: 0.040, ry: 0.015 },
    leftCheek: { x: 0.394, y: 0.376 },
    rightCheek: { x: 0.588, y: 0.376 },
    mouth: { x: 0.496, y: 0.424, w: 0.050 },
    foreheadTopY: 0.23,
    templeMark: { x: 0.63, y: 0.23 },
    skinRgb: [173, 50, 75],
    headMarginTop: 0.03,
    frameScale: 1.13,
    enclosedBgSeeds: [{ x: 0.275, y: 0.205 }],
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.64, yMin: 0.28, yMax: 0.36 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [290, 345],
    outfitMinSat: 0.36,
    hairGrayBand: { yMax: 0.58, lMin: 155, lMax: 242, satMax: 0.14 },
  },
  dwarf_artisan_female: {
    leftEye: { x: 0.412, y: 0.296, rx: 0.042, ry: 0.018 },
    rightEye: { x: 0.581, y: 0.296, rx: 0.042, ry: 0.018 },
    leftCheek: { x: 0.390, y: 0.352 },
    rightCheek: { x: 0.606, y: 0.352 },
    mouth: { x: 0.500, y: 0.392, w: 0.048 },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.21 },
    skinRgb: [255, 215, 194],
    headMarginTop: 0.03,
    frameScale: 1.15,
    bgFloodMinThresh: 224,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.25, yMax: 0.34 }],
    outfitShiftMinY: 0.62,
    outfitHueRange: [200, 244],
    outfitMinSat: 0.34,
    hairHueRange: [24, 48],
    hairMinSat: 0.38,
    hairMaxY: 0.58,
  },
  veteran_farmer_man: {
    leftEye: { x: 0.405, y: 0.290, rx: 0.032, ry: 0.011 },
    rightEye: { x: 0.562, y: 0.288, rx: 0.032, ry: 0.011 },
    leftCheek: { x: 0.388, y: 0.340 },
    rightCheek: { x: 0.578, y: 0.340 },
    mouth: { x: 0.481, y: 0.407, w: 0.062 },
    foreheadTopY: 0.18,
    templeMark: { x: 0.62, y: 0.19 },
    skinRgb: [209, 156, 122],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.721, y: 0.237 },
      { x: 0.287, y: 0.273 },
      { x: 0.705, y: 0.365 },
    ],
    bgFloodMinThresh: 232,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.64, yMin: 0.26, yMax: 0.32 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: null,
    outfitMinSat: 0.24,
  },
  elegant_smith_lady: {
    leftEye: { x: 0.523, y: 0.257, rx: 0.033, ry: 0.012 },
    rightEye: { x: 0.653, y: 0.265, rx: 0.028, ry: 0.011 },
    leftCheek: { x: 0.502, y: 0.305 },
    rightCheek: { x: 0.668, y: 0.308 },
    mouth: { x: 0.577, y: 0.350, w: 0.056 },
    foreheadTopY: 0.17,
    templeMark: { x: 0.68, y: 0.18 },
    skinRgb: [253, 224, 206],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.750, y: 0.276 },
      { x: 0.330, y: 0.887 },
    ],
    bgFloodMinThresh: 234,
    protectedWhiteBoxes: [
      { xMin: 0.46, xMax: 0.71, yMin: 0.23, yMax: 0.30 },
      { xMin: 0.14, xMax: 0.84, yMin: 0.42, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.50,
    outfitHueRange: null,
    outfitMinSat: 0.28,
  },
  intimidating_broker_male: {
    leftEye: { x: 0.401, y: 0.386, rx: 0.040, ry: 0.012 },
    rightEye: { x: 0.596, y: 0.382, rx: 0.042, ry: 0.013 },
    leftCheek: { x: 0.382, y: 0.432 },
    rightCheek: { x: 0.612, y: 0.432 },
    mouth: { x: 0.501, y: 0.482, w: 0.048 },
    foreheadTopY: 0.25,
    templeMark: { x: 0.64, y: 0.26 },
    skinRgb: [242, 223, 209],
    headMarginTop: 0.03,
    frameScale: 1.14,
    bgFloodMinThresh: 232,
    protectedWhiteBoxes: [{ xMin: 0.34, xMax: 0.66, yMin: 0.34, yMax: 0.42 }],
    outfitShiftMinY: 0.56,
    outfitHueRange: null,
    outfitMinSat: 0.28,
  },
  veteran_captain_female: {
    leftEye: { x: 0.430, y: 0.314, rx: 0.032, ry: 0.011 },
    rightEye: { x: 0.589, y: 0.311, rx: 0.032, ry: 0.011 },
    leftCheek: { x: 0.410, y: 0.364 },
    rightCheek: { x: 0.608, y: 0.364 },
    mouth: { x: 0.506, y: 0.421, w: 0.058 },
    foreheadTopY: 0.20,
    templeMark: { x: 0.65, y: 0.21 },
    skinRgb: [216, 162, 128],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.270, y: 0.240 },
      { x: 0.741, y: 0.248 },
      { x: 0.651, y: 0.434 },
      { x: 0.371, y: 0.439 },
    ],
    bgFloodMinThresh: 232,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.65, yMin: 0.28, yMax: 0.35 }],
    outfitShiftMinY: 0.52,
    outfitHueRange: null,
    outfitMinSat: 0.26,
  },
  eccentric_herbalist_female: {
    leftEye: { x: 0.413, y: 0.335, rx: 0.038, ry: 0.019 },
    rightEye: { x: 0.586, y: 0.336, rx: 0.040, ry: 0.017 },
    leftCheek: { x: 0.394, y: 0.382 },
    rightCheek: { x: 0.606, y: 0.382 },
    mouth: { x: 0.497, y: 0.416, w: 0.060 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.64, y: 0.22 },
    skinRgb: [249, 212, 189],
    headMarginTop: 0.03,
    frameScale: 1.15,
    hasOpenTeethSmile: true,
    bgFloodMinThresh: 236,
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.66, yMin: 0.29, yMax: 0.37 },
      { xMin: 0.06, xMax: 0.94, yMin: 0.55, yMax: 0.95 },
    ],
    outfitShiftMinY: 0.56,
    outfitHueRange: null,
    outfitMinSat: 0.26,
  },
  modest_noble_lady: {
    leftEye: { x: 0.423, y: 0.281, rx: 0.034, ry: 0.016 },
    rightEye: { x: 0.578, y: 0.280, rx: 0.034, ry: 0.017 },
    leftCheek: { x: 0.402, y: 0.334 },
    rightCheek: { x: 0.598, y: 0.334 },
    mouth: { x: 0.500, y: 0.377, w: 0.056 },
    foreheadTopY: 0.19,
    templeMark: { x: 0.64, y: 0.20 },
    skinRgb: [252, 230, 217],
    headMarginTop: 0.03,
    frameScale: 1.15,
    enclosedBgSeeds: [
      { x: 0.721, y: 0.907 },
      { x: 0.282, y: 0.907 },
    ],
    bgFloodMinThresh: 238,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.24, yMax: 0.32 },
      { xMin: 0.14, xMax: 0.86, yMin: 0.04, yMax: 0.66 },
    ],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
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

function mapHeadgearToOverlay(): AnimeHeadgearOverlay {
  return 'none';
}

/**
 * Individual, non-stereotypical portrait assignments for the hand-authored Heartlands cast.
 * Ensures 59/59 1-of-1 uniqueness while deliberately breaking occupation uniformity
 * (e.g., scarred ex-mercenary tending crops, highborn court armorer smith, cold noble broker).
 */
export const INDIVIDUAL_NPC_BASE_BY_ID: Readonly<Record<string, AnimePortraitBaseId>> = {
  npc_aurelion: 'aurelion_patron',
  npc_bram: 'dwarf_quartermaster_male',
  npc_thorne: 'elder_sage',
  npc_oak_smith: 'craftsman_male',
  npc_oak_miller: 'miller_baker_hero',
  npc_oak_farmer: 'elf_farmer_male',
  npc_oak_carpenter: 'woodwright_male',
  npc_oak_tanner: 'ashborn_male',
  npc_oak_merchant: 'dwarf_female',
  npc_oak_doctor: 'scholar_mage',
  npc_oak_butcher: 'butcher_artisan_male',
  npc_oak_hunter: 'elf_male',
  npc_kael: 'knight_male',
  npc_lyra: 'ranger_female',
  npc_vesper: 'ashborn_scholar_lord',
  npc_bran_stable: 'human_stablemaster_male',
  npc_mara_stable: 'stable_ostler_elf',
  npc_grimford_elder: 'dwarf_elder_female',
  npc_grim_smith: 'dwarf_smith_rival_male',
  npc_grim_farmer: 'maiden_artisan',
  npc_grim_carpenter: 'elf_carpenter_female',
  npc_grim_tanner: 'human_tanner_female',
  npc_grim_merchant: 'ashborn_factor_male',
  npc_grim_doctor: 'apothecary_female',
  npc_grim_butcher: 'human_butcher_male',
  npc_grim_hunter: 'elf_tracker_female',
  npc_oak_vill_2: 'elf_female',
  npc_grim_vill_1: 'human_villager_wainwright',
  npc_hearth_lumberjack: 'ranger_male',
  npc_hearth_quarry: 'quarry_miner_dwarf',
  npc_oak_tavernkeeper: 'merchant_innkeep',
  npc_oak_brewer: 'brewer_cooper_dwarf',
  npc_oak_beekeeper: 'beekeeper_apiarist_elf',
  npc_grim_tavernkeeper: 'tavern_barmaid',
  npc_grim_brewer: 'human_brewer_male',
  npc_grim_beekeeper: 'harvest_maiden',
  npc_v_fisher_12_20: 'fisherman_angler',
  npc_ashen_emissary_cinderbarrow: 'ashen_warlock_male',
  npc_ashen_acolyte_cinderbarrow: 'ashborn_female',
  npc_v_fisher_104_84: 'fisher_maiden_female',
  npc_v_fisher_52_136: 'ashborn_rogue_female',
  npc_reg_trade_heartlands_2: 'elf_steward_female',
  npc_reg_smith_heartlands_2: 'elegant_smith_lady',
  npc_reg_miller_heartlands_2: 'miller_maiden_female',
  npc_reg_farmer_heartlands_2: 'veteran_farmer_man',
  npc_reg_rec_heartlands_2: 'veteran_captain_female',
  npc_reg_stable_heartlands_2: 'ostler_rider_female',
  npc_reg_carpenter_heartlands_2: 'carpenter_maiden_female',
  npc_reg_tanner_heartlands_2: 'modest_noble_lady',
  npc_reg_merch_heartlands_2: 'intimidating_broker_male',
  npc_reg_doctor_heartlands_2: 'eccentric_herbalist_female',
  npc_reg_butcher_heartlands_2: 'butcher_maiden_female',
  npc_reg_tavern_heartlands_2: 'ashborn_lady_female',
  npc_reg_brewer_heartlands_2: 'brewmaster_male',
  npc_horde_heartlands_chief: 'goblin_rogue',
  npc_horde_heartlands_peddler: 'goblin_merchant_female',
  npc_horde_heartlands_smith: 'kobold_smith',
  npc_horde_heartlands_shaman: 'slime_shaman',
  npc_horde_heartlands_guard: 'orc_warrior',
};

/**
 * Biological-trait character pools (never profession templates):
 * Characters who share an occupation still span varied ages, fashions, temperaments, and builds.
 * Player's `hero_male` illustration is strictly excluded.
 */
const INDIVIDUAL_TRAIT_POOLS: Partial<
  Record<RaceId, { male: readonly AnimePortraitBaseId[]; female: readonly AnimePortraitBaseId[] }>
> = {
  human: {
    male: [
      'veteran_farmer_man',
      'intimidating_broker_male',
      'knight_male',
      'elder_sage',
      'scholar_mage',
      'merchant_innkeep',
      'woodwright_male',
      'ranger_male',
      'miller_baker_hero',
      'human_butcher_male',
      'human_brewer_male',
      'human_stablemaster_male',
      'human_villager_wainwright',
      'fisherman_angler',
      'farmer_harvester_male',
      'brewmaster_male',
      'craftsman_male',
    ],
    female: [
      'elegant_smith_lady',
      'veteran_captain_female',
      'eccentric_herbalist_female',
      'modest_noble_lady',
      'guild_female',
      'valkyrie_female',
      'mystic_female',
      'tavern_barmaid',
      'apothecary_female',
      'harvest_maiden',
      'maiden_artisan',
      'miller_maiden_female',
      'fisher_maiden_female',
      'ostler_rider_female',
      'carpenter_maiden_female',
      'tanner_seamstress_female',
      'butcher_maiden_female',
    ],
  },
  elf: {
    male: ['elf_male', 'elf_farmer_male', 'woodwright_male', 'ranger_male', 'fisherman_angler'],
    female: [
      'elf_female',
      'ranger_female',
      'stable_ostler_elf',
      'beekeeper_apiarist_elf',
      'elf_carpenter_female',
      'elf_tracker_female',
      'elf_steward_female',
      'apothecary_female',
    ],
  },
  dwarf: {
    male: [
      'craftsman_male',
      'brewer_cooper_dwarf',
      'quarry_miner_dwarf',
      'dwarf_quartermaster_male',
      'dwarf_smith_rival_male',
      'butcher_artisan_male',
    ],
    female: ['dwarf_female', 'dwarf_elder_female', 'dwarf_smith_female', 'dwarf_artisan_female'],
  },
  ashborn: {
    male: ['ashborn_male', 'ashborn_scholar_lord', 'ashborn_factor_male', 'ashen_warlock_male'],
    female: ['ashborn_female', 'ashborn_rogue_female', 'ashborn_lady_female'],
  },
  orc: {
    male: ['orc_warrior'],
    female: ['orc_female'],
  },
  goblin: {
    male: ['goblin_rogue'],
    female: ['goblin_merchant_female'],
  },
  kobold: {
    male: ['kobold_smith'],
    female: ['kobold_smith'],
  },
  slime: {
    male: ['slime_shaman'],
    female: ['slime_shaman'],
  },
  skeleton: {
    male: ['ashen_warlock_male'],
    female: ['ashborn_female'],
  },
};

export function getPortraitPoolForNpcTraits(
  race: RaceId = 'human',
  gender: CharacterGender = 'male'
): readonly AnimePortraitBaseId[] {
  const bucket = INDIVIDUAL_TRAIT_POOLS[race] ?? INDIVIDUAL_TRAIT_POOLS.human!;
  return gender === 'female' ? bucket.female : bucket.male;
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

  let baseId: AnimePortraitBaseId;
  const curated = INDIVIDUAL_NPC_BASE_BY_ID[params.id];
  if (isPatron) {
    baseId = 'aurelion_patron';
  } else if (curated) {
    baseId = curated;
  } else {
    // Individuality-first routing: hash the character's identity across all illustrations
    // matching their biological race + gender rather than recycling occupation stereotypes.
    const pool = getPortraitPoolForNpcTraits(race, gender);
    baseId = pool[h % pool.length];
  }

  const landmarks = ANIME_BASE_LANDMARKS[baseId];
  // Authentic character artwork only: never recolor, tint hair, or dye eyes to fake uniqueness
  const outfitHueShiftDeg = 0;
  const hairHueShiftDeg = 0;
  const hairTintHueDeg = -1;
  const eyeIrisHueDeg = -1;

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

  const headgearOverlay = mapHeadgearToOverlay();

  const attireLabel =
    baseId === 'veteran_farmer_man'
      ? 'Olive Linen Tunic & Worn Leather Bandolier'
      : baseId === 'elegant_smith_lady'
        ? 'Plum-Velvet Filigree Corset, Ivory Silk & Bracers'
        : baseId === 'intimidating_broker_male'
          ? 'Wolf-Fur Charcoal High-Collar Coat & Crimson Cravat'
          : baseId === 'veteran_captain_female'
            ? 'Scarred Gunmetal Pauldrons & Navy Fur-Trimmed Cloak'
            : baseId === 'eccentric_herbalist_female'
              ? 'Moss-Amber Alchemist Vest & Glass Vial Charm Cord'
              : baseId === 'modest_noble_lady'
                ? 'Unornamented Cream Linen Shawl & Burgundy Kirtle'
                : baseId === 'farmer_harvester_male'
      ? 'Sunlit Harvest Suspenders & Open Linen Shirt'
      : baseId === 'butcher_maiden_female'
        ? 'Crimson-Slate Laced Butcher Bodice'
        : baseId === 'brewmaster_male'
          ? 'Burgundy Cooper Waistcoat & Brass Harness'
          : baseId === 'ashborn_lady_female'
            ? 'Tiefling Plum-Silk Gold-Laced Corset'
            : baseId === 'dwarf_artisan_female'
              ? 'Dwarven Sapphire Fur-Trimmed Corset'
              : baseId === 'fisher_maiden_female'
      ? 'Sea-Laced Linen Angler Corset'
      : baseId === 'dwarf_smith_female'
        ? 'Ember-Buckled Dwarven Forge Bodice'
        : baseId === 'ostler_rider_female'
          ? 'Tanned-Leather Equestrian Riding Corset'
          : baseId === 'carpenter_maiden_female'
            ? 'Timberwright Tool-Belted Linen Bodice'
            : baseId === 'tanner_seamstress_female'
              ? 'Crimson-Laced Hide-Stitcher Bodice'
              : baseId === 'elf_steward_female'
                ? 'High-Elven Azure Guild Steward Gown'
                : baseId === 'slime_shaman'
      ? 'Iridescent Bog-Alchemist Vial Corset'
      : baseId === 'kobold_smith'
        ? 'Scale-Forged Scrap-Smith Harness'
        : baseId === 'goblin_merchant_female'
          ? 'Gilded Coin-Pinned Silk Merchant Corset'
          : baseId === 'fisherman_angler'
            ? 'Salt-Weathered Harbor Angler Vest'
            : baseId === 'miller_maiden_female'
              ? 'Wheat-Embroidered Crimson Miller Bodice'
              : baseId === 'ashen_warlock_male'
                ? 'Crescent-Clasped Obsidian Warlock Vestments'
                : baseId === 'human_butcher_male'
      ? 'Oiled-Slate Master Butcher Apron'
      : baseId === 'elf_tracker_female'
        ? 'Obsidian-Emerald Sylvan Stalker Corset'
        : baseId === 'human_tanner_female'
          ? 'Walnut-Leather Artisan Tanner Bodice'
          : baseId === 'human_brewer_male'
            ? 'Barley-Pinned Maltster Canvas Apron'
            : baseId === 'human_stablemaster_male'
              ? 'Fur-Trimmed Bridle Riding Coat'
              : baseId === 'human_villager_wainwright'
                ? 'Wheel-Clasped Ochre Wright Vest'
                : baseId === 'dwarf_quartermaster_male'
      ? 'Fur-Trimmed Oxblood Caravan Mantle'
      : baseId === 'elf_farmer_male'
        ? 'Sylvan Flaxen Field-Tender Apron'
        : baseId === 'dwarf_elder_female'
          ? 'Gilded Crimson Steward Mantle'
          : baseId === 'ashborn_factor_male'
            ? 'Sapphire Velvet Caravan Factor Coat'
            : baseId === 'dwarf_smith_rival_male'
              ? 'Ember-Runed Sooted Forge Harness'
              : baseId === 'elf_carpenter_female'
                ? 'Moss-Leather Woodwright Bodice'
                : baseId === 'stable_ostler_elf'
      ? 'Emerald Velvet Equestrian Vest'
      : baseId === 'beekeeper_apiarist_elf'
        ? 'Honeycomb-Laced Apiarist Bodice'
        : baseId === 'brewer_cooper_dwarf'
          ? 'Oxblood Cooper Brass-Buckled Apron'
          : baseId === 'quarry_miner_dwarf'
            ? 'Hearthstone Studded Miner Harness'
            : baseId === 'ashborn_scholar_lord'
              ? 'Plum-Velvet Arcane Covenant Mantle'
              : baseId === 'miller_baker_hero'
                ? 'Wheat-Crested Linen Mill Tunic'
                : baseId === 'tavern_barmaid'
                  ? 'Crimson-Laced Tavern Corset'
                  : baseId === 'apothecary_female'
                    ? 'Elixir-Bandolier Apothecary Robe'
                    : baseId === 'harvest_maiden'
                      ? occ === 'beekeeper'
                        ? 'Honeycomb Pastoral Corset'
                        : 'Sunlit Harvest Peasant Bodice'
                      : baseId === 'woodwright_male'
                        ? occ === 'farmer'
                          ? 'Verdant Fieldman Tunic'
                          : 'Master Woodwright Tool Harness'
                        : baseId === 'butcher_artisan_male'
                          ? 'Oiled-Leather Master Butcher Apron'
                          : baseId === 'ranger_male'
                            ? occ === 'lumberjack'
                              ? 'Fur-Lined Timberwright Coat'
                              : 'Wolf-Fur Sylvan Hunting Jerkin'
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
                                          : 'Sunlit Orchard Pastoral Bodice'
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
    eyewear: 'none',
    faceMark: 'none',
    headgearOverlay,
    propKind: 'none',
    variantKey: `${baseId}:${quantizedShift}:${hairHueShiftDeg}:${hairTintHueDeg}:${eyeIrisHueDeg}`,
    isGoblinMasked: baseId === 'goblin_rogue',
    isTusked: baseId === 'orc_warrior' || baseId === 'orc_female',
    isPatron,
    attireLabel,
  };
}

export interface PortraitPaperDollProfile {
  hair: string;
  hairHi: string;
  eye: string;
  chestMain: string;
  chestHi: string;
  hairStyle?: PaperDollHairStyle;
}

export const PORTRAIT_PAPERDOLL_PROFILES: Record<AnimePortraitBaseId, PortraitPaperDollProfile> = {
  hero_male: { hair: '#1c1716', hairHi: '#3d3533', eye: '#3b251e', chestMain: '#292727', chestHi: '#4a4646', hairStyle: 'short' },
  guild_female: { hair: '#a8223e', hairHi: '#d44866', eye: '#183878', chestMain: '#192242', chestHi: '#2f3d6b', hairStyle: 'long' },
  elf_female: { hair: '#dcdce2', hairHi: '#f4f4f8', eye: '#77442a', chestMain: '#7d699e', chestHi: '#a997c7', hairStyle: 'long' },
  craftsman_male: { hair: '#85462a', hairHi: '#b86842', eye: '#5a3b28', chestMain: '#4f352b', chestHi: '#785343', hairStyle: 'short' },
  dwarf_female: { hair: '#7a2f1e', hairHi: '#b34b32', eye: '#4f99cc', chestMain: '#63242b', chestHi: '#943c46', hairStyle: 'braid' },
  ashborn_female: { hair: '#342c33', hairHi: '#594b57', eye: '#c48329', chestMain: '#8c1f29', chestHi: '#bf3642', hairStyle: 'long' },
  ashborn_rogue_female: { hair: '#983c33', hairHi: '#c4584c', eye: '#ebe788', chestMain: '#3d151d', chestHi: '#6b2533', hairStyle: 'ponytail' },
  goblin_rogue: { hair: '#1d2229', hairHi: '#3a424f', eye: '#d49419', chestMain: '#473b34', chestHi: '#6e5c51', hairStyle: 'short' },
  ashborn_male: { hair: '#33343a', hairHi: '#565863', eye: '#f2b85e', chestMain: '#382a32', chestHi: '#594350', hairStyle: 'short' },
  valkyrie_female: { hair: '#e8bf68', hairHi: '#fae19c', eye: '#1d4a9e', chestMain: '#777b91', chestHi: '#a8adc4', hairStyle: 'ponytail' },
  elf_male: { hair: '#d3ccbc', hairHi: '#efeae0', eye: '#2a7a43', chestMain: '#368347', chestHi: '#53ab67', hairStyle: 'short' },
  knight_male: { hair: '#282c34', hairHi: '#4a5261', eye: '#4b7fa3', chestMain: '#485161', chestHi: '#748196', hairStyle: 'short' },
  aurelion_patron: { hair: '#fdd78b', hairHi: '#fff0bd', eye: '#ffffff', chestMain: '#8c2214', chestHi: '#c43e1b', hairStyle: 'short' },
  orc_warrior: { hair: '#26282d', hairHi: '#454952', eye: '#d14334', chestMain: '#384c39', chestHi: '#577358', hairStyle: 'short' },
  orc_female: { hair: '#262529', hairHi: '#47454d', eye: '#c9382c', chestMain: '#484743', chestHi: '#6e6c66', hairStyle: 'ponytail' },
  elder_sage: { hair: '#cfd3d6', hairHi: '#f2f4f5', eye: '#453828', chestMain: '#632424', chestHi: '#943a3a', hairStyle: 'short' },
  scholar_mage: { hair: '#353958', hairHi: '#585e8c', eye: '#5d3ca6', chestMain: '#2e3457', chestHi: '#4b5587', hairStyle: 'short' },
  merchant_innkeep: { hair: '#bc8446', hairHi: '#dba565', eye: '#59331f', chestMain: '#5c2f2a', chestHi: '#8a4840', hairStyle: 'short' },
  maiden_artisan: { hair: '#d99956', hairHi: '#f2bc79', eye: '#2b6e4a', chestMain: '#3e7348', chestHi: '#5e9e6a', hairStyle: 'braid' },
  ranger_female: { hair: '#ca7546', hairHi: '#e89866', eye: '#38a878', chestMain: '#2e573e', chestHi: '#49825f', hairStyle: 'ponytail' },
  mystic_female: { hair: '#3b3149', hairHi: '#5f4f75', eye: '#e0b858', chestMain: '#6d2b56', chestHi: '#9c437d', hairStyle: 'long' },
  tavern_barmaid: { hair: '#c86d3e', hairHi: '#e6905e', eye: '#4c8f58', chestMain: '#6e1f23', chestHi: '#a33339', hairStyle: 'ponytail' },
  apothecary_female: { hair: '#e4e7ed', hairHi: '#fafcff', eye: '#226b42', chestMain: '#243a54', chestHi: '#3d5e85', hairStyle: 'long' },
  harvest_maiden: { hair: '#ecbb78', hairHi: '#fae0a5', eye: '#396487', chestMain: '#868546', chestHi: '#aba963', hairStyle: 'braid' },
  woodwright_male: { hair: '#a86439', hairHi: '#cc8554', eye: '#3d8f44', chestMain: '#436646', chestHi: '#628f66', hairStyle: 'short' },
  butcher_artisan_male: { hair: '#3d332d', hairHi: '#63534a', eye: '#5a3b28', chestMain: '#573a2a', chestHi: '#805740', hairStyle: 'short' },
  ranger_male: { hair: '#44525c', hairHi: '#667a87', eye: '#2c696b', chestMain: '#384d3b', chestHi: '#557359', hairStyle: 'short' },
  stable_ostler_elf: { hair: '#f2c84b', hairHi: '#fae182', eye: '#227035', chestMain: '#456b22', chestHi: '#649635', hairStyle: 'ponytail' },
  beekeeper_apiarist_elf: { hair: '#e8a878', hairHi: '#fac9a2', eye: '#4d8cd4', chestMain: '#96581b', chestHi: '#c4792d', hairStyle: 'braid' },
  brewer_cooper_dwarf: { hair: '#aa572e', hairHi: '#cf7546', eye: '#59331d', chestMain: '#6d322c', chestHi: '#9c4c44', hairStyle: 'short' },
  quarry_miner_dwarf: { hair: '#8d9194', hairHi: '#bfc4c7', eye: '#5e88a6', chestMain: '#505961', chestHi: '#74808a', hairStyle: 'short' },
  ashborn_scholar_lord: { hair: '#31243d', hairHi: '#564169', eye: '#c44b2b', chestMain: '#541e3c', chestHi: '#82315e', hairStyle: 'short' },
  miller_baker_hero: { hair: '#ba966a', hairHi: '#dbb98c', eye: '#7c5634', chestMain: '#9c7d56', chestHi: '#c2a076', hairStyle: 'short' },
  dwarf_quartermaster_male: { hair: '#38251c', hairHi: '#614132', eye: '#543a2a', chestMain: '#6e2824', chestHi: '#9e3e38', hairStyle: 'short' },
  elf_farmer_male: { hair: '#ddb775', hairHi: '#f5d69a', eye: '#4a7038', chestMain: '#627d47', chestHi: '#85a664', hairStyle: 'short' },
  dwarf_elder_female: { hair: '#dcdfe3', hairHi: '#f7f9fc', eye: '#d6a438', chestMain: '#691522', chestHi: '#9c2537', hairStyle: 'braid' },
  ashborn_factor_male: { hair: '#1e2128', hairHi: '#3d424f', eye: '#4ac7c2', chestMain: '#2e4878', chestHi: '#496da8', hairStyle: 'short' },
  dwarf_smith_rival_male: { hair: '#c7cdd6', hairHi: '#f0f3f7', eye: '#784822', chestMain: '#483b34', chestHi: '#6e5c52', hairStyle: 'short' },
  elf_carpenter_female: { hair: '#edc178', hairHi: '#fce09f', eye: '#59a6d4', chestMain: '#5f703d', chestHi: '#839958', hairStyle: 'ponytail' },
  human_butcher_male: { hair: '#484e54', hairHi: '#6c747d', eye: '#4f433b', chestMain: '#3b444a', chestHi: '#5b6870', hairStyle: 'short' },
  elf_tracker_female: { hair: '#34385c', hairHi: '#545a8c', eye: '#45a368', chestMain: '#176243', chestHi: '#278f64', hairStyle: 'ponytail' },
  human_tanner_female: { hair: '#774432', hairHi: '#a16049', eye: '#b57b33', chestMain: '#7d5233', chestHi: '#ab744b', hairStyle: 'bob' },
  human_brewer_male: { hair: '#d8934d', hairHi: '#f2b56d', eye: '#61411d', chestMain: '#8a6c48', chestHi: '#b59063', hairStyle: 'short' },
  human_stablemaster_male: { hair: '#49372d', hairHi: '#705547', eye: '#5e6266', chestMain: '#4d3a2c', chestHi: '#735743', hairStyle: 'short' },
  human_villager_wainwright: { hair: '#b3a486', hairHi: '#d6c7a9', eye: '#4385c4', chestMain: '#946128', chestHi: '#bf823d', hairStyle: 'short' },
  slime_shaman: { hair: '#35d794', hairHi: '#75f0bc', eye: '#5c4034', chestMain: '#6e513e', chestHi: '#967159', hairStyle: 'long' },
  kobold_smith: { hair: '#c9bdb7', hairHi: '#ede5e1', eye: '#c44a1f', chestMain: '#654236', chestHi: '#8f6050', hairStyle: 'bob' },
  goblin_merchant_female: { hair: '#573241', hairHi: '#824c62', eye: '#d48d1c', chestMain: '#59162e', chestHi: '#872447', hairStyle: 'bob' },
  fisherman_angler: { hair: '#2a4b69', hairHi: '#427099', eye: '#3a6e94', chestMain: '#41526e', chestHi: '#607699', hairStyle: 'short' },
  miller_maiden_female: { hair: '#dda259', hairHi: '#f5c27a', eye: '#295480', chestMain: '#a3242e', chestHi: '#d13844', hairStyle: 'braid' },
  ashen_warlock_male: { hair: '#25294a', hairHi: '#42497d', eye: '#e6a535', chestMain: '#282635', chestHi: '#48445e', hairStyle: 'short' },
  fisher_maiden_female: { hair: '#528a92', hairHi: '#75b5bd', eye: '#215487', chestMain: '#2b5575', chestHi: '#437da8', hairStyle: 'ponytail' },
  dwarf_smith_female: { hair: '#ca5825', hairHi: '#e87943', eye: '#703d1f', chestMain: '#9e2b27', chestHi: '#c93e38', hairStyle: 'braid' },
  ostler_rider_female: { hair: '#6c4233', hairHi: '#965e4b', eye: '#5ca33e', chestMain: '#8f5938', chestHi: '#ba784e', hairStyle: 'ponytail' },
  carpenter_maiden_female: { hair: '#dcaa65', hairHi: '#f5cb89', eye: '#694127', chestMain: '#78623d', chestHi: '#a18556', hairStyle: 'ponytail' },
  tanner_seamstress_female: { hair: '#462e49', hairHi: '#6b4970', eye: '#71389e', chestMain: '#5e1f2c', chestHi: '#8a3244', hairStyle: 'long' },
  elf_steward_female: { hair: '#e8bf9e', hairHi: '#fae0c8', eye: '#377d87', chestMain: '#193b8a', chestHi: '#2c5bb8', hairStyle: 'long' },
  farmer_harvester_male: { hair: '#c57a3c', hairHi: '#e69b57', eye: '#2b6b32', chestMain: '#636e3b', chestHi: '#899654', hairStyle: 'short' },
  butcher_maiden_female: { hair: '#e092a6', hairHi: '#f5b8c7', eye: '#8f2431', chestMain: '#3e3645', chestHi: '#61556b', hairStyle: 'bob' },
  brewmaster_male: { hair: '#1d1e36', hairHi: '#393b63', eye: '#4f3528', chestMain: '#521520', chestHi: '#7d2434', hairStyle: 'short' },
  ashborn_lady_female: { hair: '#dcd4e0', hairHi: '#f7f2fa', eye: '#e3cc54', chestMain: '#4f153e', chestHi: '#7a2561', hairStyle: 'long' },
  dwarf_artisan_female: { hair: '#dda962', hairHi: '#f7ca83', eye: '#2c786e', chestMain: '#234c88', chestHi: '#396eb8', hairStyle: 'braid' },
  veteran_farmer_man: { hair: '#463d36', hairHi: '#786e66', eye: '#c88a3e', chestMain: '#6e6e4e', chestHi: '#929269', hairStyle: 'ponytail' },
  elegant_smith_lady: { hair: '#212026', hairHi: '#42404d', eye: '#9268b2', chestMain: '#381529', chestHi: '#5c2645', hairStyle: 'braid' },
  intimidating_broker_male: { hair: '#282b32', hairHi: '#484e5c', eye: '#af4c4f', chestMain: '#242529', chestHi: '#43454d', hairStyle: 'short' },
  veteran_captain_female: { hair: '#9298a4', hairHi: '#c0c7d4', eye: '#708fa6', chestMain: '#363d5c', chestHi: '#535e8c', hairStyle: 'bob' },
  eccentric_herbalist_female: { hair: '#6aa38f', hairHi: '#93ccb7', eye: '#53b76f', chestMain: '#4e7a3f', chestHi: '#73ab60', hairStyle: 'bob' },
  modest_noble_lady: { hair: '#c6915f', hairHi: '#e6b17e', eye: '#a68249', chestMain: '#68222d', chestHi: '#963746', hairStyle: 'long' },
};

function rgbToHex(rgb: readonly [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Builds an NPC paper doll whose hair, skin tone, eyes, hairstyle, and torso attire
 * harmonize directly with the character's unique anime portrait illustration.
 */
export function buildPortraitAlignedNpcPaperDollSpec(params: {
  id: string;
  name: string;
  spriteKey: string;
  occupation?: string;
  race?: RaceId;
  gender?: CharacterGender;
  guardKind?: 'spearman' | 'archer';
  isElder?: boolean;
}): PaperDollSpec {
  const baseSpec = buildNpcPaperDollSpec(params);
  if (params.id === 'npc_aurelion' || params.spriteKey === 'aurelion') {
    return baseSpec;
  }

  const portrait = resolveAnimePortraitSpec({
    ...params,
    occupation: params.occupation as WorldNPC['occupation'],
  });
  const profile = PORTRAIT_PAPERDOLL_PROFILES[portrait.baseId];
  if (!profile) return baseSpec;

  const skinHex = rgbToHex(portrait.landmarks.skinRgb);
  const hairStyle =
    baseSpec.gender === 'female' && profile.hairStyle
      ? profile.hairStyle
      : baseSpec.hairStyle;

  return {
    ...baseSpec,
    skin: skinHex,
    skinShadow: shadeColor(skinHex, -26),
    skinHi: shadeColor(skinHex, 16),
    hair: profile.hair,
    hairHi: profile.hairHi,
    eye: profile.eye,
    hairStyle,
    beard: baseSpec.beard ? profile.hair : undefined,
    beardHi: baseSpec.beard ? profile.hairHi : undefined,
    chestMain: profile.chestMain,
    chestHi: profile.chestHi,
    chestShadow: shadeColor(profile.chestMain, -28),
    sleeveMain: shadeColor(profile.chestMain, -10),
    sleeveHi: shadeColor(profile.chestHi, -6),
  };
}
