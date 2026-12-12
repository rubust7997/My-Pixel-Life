import {
  buildHeroPaperDollSpec,
  buildNpcPaperDollSpec,
  HeroPortraitOverride,
  PaperDollBodyStyle,
  PaperDollHairStyle,
  PaperDollHeadgear,
  PaperDollSpec,
  shadeColor,
} from './paperDoll';
import type { CharacterGender, PixelGrid16, RaceId, WorldNPC } from '../types/game';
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
  | 'modest_noble_lady'
  | 'frost_ashborn_miller_female'
  | 'frost_human_miller_male'
  | 'frost_ashborn_acolyte_female'
  | 'frost_human_angler_male'
  | 'skeleton_shaman_female'
  | 'suncrest_elf_butcher_female'
  | 'oak_guard_halberdier_m'
  | 'oak_guard_watchman_m'
  | 'oak_guard_pikeman_m'
  | 'oak_guard_bowyer_f'
  | 'oak_guard_fletcher_m'
  | 'oak_guard_watcher_f';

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
  leftEye: { x: number; y: number; rx: number; ry: number; angle?: number };
  rightEye: { x: number; y: number; rx: number; ry: number; angle?: number };
  leftCheek: { x: number; y: number };
  rightCheek: { x: number; y: number };
  mouth: {
    x: number;
    y: number;
    w: number;
    angle?: number;
    /** Normalized cutout-H offset from main mouth parting line down to short lower-lip line */
    lowerLipDy?: number;
    /** Normalized cutout-W span of the short lower-lip line */
    lowerLipW?: number;
    /** Normalized cutout-H thickness of painted/contoured upper lip above main mouth line */
    upperLipDy?: number;
    /** True when portrait renders a contoured or painted upper lip above the mouth line */
    hasTopLip?: boolean;
  };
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
    leftEye: { x: 0.418, y: 0.322, rx: 0.036, ry: 0.017 },
    rightEye: { x: 0.582, y: 0.322, rx: 0.036, ry: 0.017 },
    leftCheek: { x: 0.400, y: 0.370 },
    rightCheek: { x: 0.600, y: 0.370 },
    mouth: { x: 0.500, y: 0.440, w: 0.066, lowerLipDy: 0.019, lowerLipW: 0.030, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.430, y: 0.292, rx: 0.041, ry: 0.020 },
    rightEye: { x: 0.578, y: 0.292, rx: 0.041, ry: 0.020 },
    leftCheek: { x: 0.404, y: 0.344 },
    rightCheek: { x: 0.596, y: 0.344 },
    mouth: { x: 0.500, y: 0.381, w: 0.046, lowerLipDy: 0.012, lowerLipW: 0.022, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.321, rx: 0.043, ry: 0.020 },
    rightEye: { x: 0.578, y: 0.321, rx: 0.043, ry: 0.020 },
    leftCheek: { x: 0.398, y: 0.372 },
    rightCheek: { x: 0.602, y: 0.372 },
    mouth: { x: 0.500, y: 0.410, w: 0.044, lowerLipDy: 0.012, lowerLipW: 0.018 },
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
    leftEye: { x: 0.432, y: 0.241, rx: 0.033, ry: 0.013 },
    rightEye: { x: 0.572, y: 0.241, rx: 0.033, ry: 0.013 },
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
    leftEye: { x: 0.402, y: 0.369, rx: 0.045, ry: 0.020 },
    rightEye: { x: 0.597, y: 0.369, rx: 0.045, ry: 0.020 },
    leftCheek: { x: 0.396, y: 0.426 },
    rightCheek: { x: 0.604, y: 0.426 },
    mouth: { x: 0.500, y: 0.484, w: 0.060, lowerLipDy: 0.012, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.420, y: 0.412, rx: 0.045, ry: 0.019 },
    rightEye: { x: 0.580, y: 0.412, rx: 0.045, ry: 0.019 },
    leftCheek: { x: 0.398, y: 0.456 },
    rightCheek: { x: 0.602, y: 0.456 },
    mouth: { x: 0.500, y: 0.511, w: 0.048, lowerLipDy: 0.016, lowerLipW: 0.023, upperLipDy: 0.008, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.330, rx: 0.043, ry: 0.018 },
    rightEye: { x: 0.578, y: 0.330, rx: 0.043, ry: 0.018 },
    leftCheek: { x: 0.404, y: 0.386 },
    rightCheek: { x: 0.596, y: 0.386 },
    mouth: { x: 0.500, y: 0.437, w: 0.048, lowerLipDy: 0.015, lowerLipW: 0.024, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.404, y: 0.351, rx: 0.046, ry: 0.023 },
    rightEye: { x: 0.600, y: 0.353, rx: 0.046, ry: 0.023 },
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
    leftEye: { x: 0.426, y: 0.353, rx: 0.036, ry: 0.015 },
    rightEye: { x: 0.574, y: 0.353, rx: 0.036, ry: 0.016 },
    leftCheek: { x: 0.408, y: 0.406 },
    rightCheek: { x: 0.592, y: 0.406 },
    mouth: { x: 0.500, y: 0.476, w: 0.062, lowerLipDy: 0.016, lowerLipW: 0.026, upperLipDy: 0.008, hasTopLip: true },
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
    leftEye: { x: 0.416, y: 0.301, rx: 0.044, ry: 0.022 },
    rightEye: { x: 0.588, y: 0.301, rx: 0.044, ry: 0.022 },
    leftCheek: { x: 0.392, y: 0.355 },
    rightCheek: { x: 0.606, y: 0.355 },
    mouth: { x: 0.499, y: 0.400, w: 0.046, lowerLipDy: 0.013, lowerLipW: 0.024, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.410, y: 0.324, rx: 0.045, ry: 0.015 },
    rightEye: { x: 0.586, y: 0.323, rx: 0.045, ry: 0.015 },
    leftCheek: { x: 0.394, y: 0.376 },
    rightCheek: { x: 0.600, y: 0.376 },
    mouth: { x: 0.496, y: 0.438, w: 0.048, lowerLipDy: 0.015, lowerLipW: 0.022, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.417, y: 0.346, rx: 0.038, ry: 0.015 },
    rightEye: { x: 0.583, y: 0.345, rx: 0.038, ry: 0.015 },
    leftCheek: { x: 0.402, y: 0.398 },
    rightCheek: { x: 0.598, y: 0.398 },
    mouth: { x: 0.500, y: 0.474, w: 0.062, lowerLipDy: 0.016, lowerLipW: 0.030, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.380, y: 0.280, rx: 0.044, ry: 0.017, angle: -0.06 },
    rightEye: { x: 0.540, y: 0.278, rx: 0.044, ry: 0.016, angle: -0.04 },
    leftCheek: { x: 0.396, y: 0.332 },
    rightCheek: { x: 0.576, y: 0.328 },
    mouth: { x: 0.460, y: 0.380, w: 0.060, angle: -0.05, lowerLipDy: 0.017, lowerLipW: 0.028 },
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
    leftEye: { x: 0.515, y: 0.290, rx: 0.032, ry: 0.013, angle: 0.05 },
    rightEye: { x: 0.628, y: 0.292, rx: 0.032, ry: 0.014, angle: 0.04 },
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
    leftEye: { x: 0.434, y: 0.378, rx: 0.036, ry: 0.017 },
    rightEye: { x: 0.566, y: 0.378, rx: 0.036, ry: 0.017 },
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
    leftEye: { x: 0.435, y: 0.271, rx: 0.039, ry: 0.012 },
    rightEye: { x: 0.563, y: 0.271, rx: 0.039, ry: 0.012 },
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
    leftEye: { x: 0.414, y: 0.346, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.587, y: 0.348, rx: 0.040, ry: 0.015 },
    leftCheek: { x: 0.404, y: 0.400 },
    rightCheek: { x: 0.596, y: 0.400 },
    mouth: { x: 0.500, y: 0.470, w: 0.048, lowerLipDy: 0.014, lowerLipW: 0.022, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.427, y: 0.299, rx: 0.035, ry: 0.015 },
    rightEye: { x: 0.573, y: 0.299, rx: 0.035, ry: 0.015 },
    leftCheek: { x: 0.406, y: 0.346 },
    rightCheek: { x: 0.594, y: 0.346 },
    mouth: { x: 0.500, y: 0.391, w: 0.058, lowerLipDy: 0.016, lowerLipW: 0.030 },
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
    leftEye: { x: 0.418, y: 0.351, rx: 0.039, ry: 0.020 },
    rightEye: { x: 0.582, y: 0.352, rx: 0.039, ry: 0.020 },
    leftCheek: { x: 0.400, y: 0.404 },
    rightCheek: { x: 0.600, y: 0.404 },
    mouth: { x: 0.500, y: 0.450, w: 0.048, lowerLipDy: 0.015, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.426, y: 0.313, rx: 0.041, ry: 0.018 },
    rightEye: { x: 0.574, y: 0.313, rx: 0.041, ry: 0.018 },
    leftCheek: { x: 0.404, y: 0.366 },
    rightCheek: { x: 0.596, y: 0.366 },
    mouth: { x: 0.500, y: 0.417, w: 0.046, lowerLipDy: 0.017, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.425, y: 0.281, rx: 0.041, ry: 0.018 },
    rightEye: { x: 0.582, y: 0.282, rx: 0.041, ry: 0.018 },
    leftCheek: { x: 0.396, y: 0.338 },
    rightCheek: { x: 0.604, y: 0.338 },
    mouth: { x: 0.500, y: 0.379, w: 0.044, lowerLipDy: 0.014, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.425, y: 0.317, rx: 0.043, ry: 0.018 },
    rightEye: { x: 0.575, y: 0.316, rx: 0.043, ry: 0.018 },
    leftCheek: { x: 0.405, y: 0.356 },
    rightCheek: { x: 0.595, y: 0.356 },
    mouth: { x: 0.500, y: 0.398, w: 0.048, lowerLipDy: 0.015, lowerLipW: 0.025, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.428, y: 0.279, rx: 0.040, ry: 0.018 },
    rightEye: { x: 0.574, y: 0.276, rx: 0.040, ry: 0.017 },
    leftCheek: { x: 0.405, y: 0.326 },
    rightCheek: { x: 0.595, y: 0.326 },
    mouth: { x: 0.500, y: 0.366, w: 0.046, lowerLipDy: 0.014, lowerLipW: 0.023, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.420, y: 0.278, rx: 0.044, ry: 0.022 },
    rightEye: { x: 0.579, y: 0.278, rx: 0.044, ry: 0.022 },
    leftCheek: { x: 0.402, y: 0.336 },
    rightCheek: { x: 0.598, y: 0.336 },
    mouth: { x: 0.500, y: 0.361, w: 0.046, lowerLipDy: 0.014, lowerLipW: 0.020, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.418, y: 0.294, rx: 0.037, ry: 0.016 },
    rightEye: { x: 0.580, y: 0.294, rx: 0.037, ry: 0.015 },
    leftCheek: { x: 0.404, y: 0.342 },
    rightCheek: { x: 0.596, y: 0.342 },
    mouth: { x: 0.498, y: 0.407, w: 0.058, lowerLipDy: 0.022, lowerLipW: 0.037, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.431, y: 0.275, rx: 0.037, ry: 0.016 },
    rightEye: { x: 0.577, y: 0.274, rx: 0.037, ry: 0.016 },
    leftCheek: { x: 0.406, y: 0.324 },
    rightCheek: { x: 0.594, y: 0.324 },
    mouth: { x: 0.498, y: 0.375, w: 0.068 },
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
    leftEye: { x: 0.427, y: 0.278, rx: 0.036, ry: 0.016 },
    rightEye: { x: 0.573, y: 0.278, rx: 0.036, ry: 0.016 },
    leftCheek: { x: 0.405, y: 0.332 },
    rightCheek: { x: 0.595, y: 0.332 },
    mouth: { x: 0.500, y: 0.382, w: 0.058, lowerLipDy: 0.021, lowerLipW: 0.033, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.382, y: 0.290, rx: 0.039, ry: 0.020, angle: -0.04 },
    rightEye: { x: 0.529, y: 0.285, rx: 0.040, ry: 0.020, angle: -0.04 },
    leftCheek: { x: 0.376, y: 0.340 },
    rightCheek: { x: 0.548, y: 0.336 },
    mouth: { x: 0.450, y: 0.375, w: 0.044, angle: -0.04, lowerLipDy: 0.014, lowerLipW: 0.026, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.404, y: 0.268, rx: 0.039, ry: 0.018, angle: -0.04 },
    rightEye: { x: 0.553, y: 0.263, rx: 0.040, ry: 0.018, angle: -0.04 },
    leftCheek: { x: 0.394, y: 0.315 },
    rightCheek: { x: 0.566, y: 0.312 },
    mouth: { x: 0.472, y: 0.352, w: 0.044, angle: -0.04, lowerLipDy: 0.014, lowerLipW: 0.022, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.275, rx: 0.032, ry: 0.014 },
    rightEye: { x: 0.573, y: 0.274, rx: 0.032, ry: 0.014 },
    leftCheek: { x: 0.402, y: 0.324 },
    rightCheek: { x: 0.594, y: 0.324 },
    mouth: { x: 0.505, y: 0.375, w: 0.068, angle: -0.06 },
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
    leftEye: { x: 0.422, y: 0.280, rx: 0.029, ry: 0.016 },
    rightEye: { x: 0.578, y: 0.279, rx: 0.029, ry: 0.016 },
    leftCheek: { x: 0.404, y: 0.326 },
    rightCheek: { x: 0.596, y: 0.326 },
    mouth: { x: 0.499, y: 0.388, w: 0.056 },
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
    leftEye: { x: 0.420, y: 0.335, rx: 0.033, ry: 0.013 },
    rightEye: { x: 0.576, y: 0.332, rx: 0.033, ry: 0.013 },
    leftCheek: { x: 0.400, y: 0.384 },
    rightCheek: { x: 0.596, y: 0.384 },
    mouth: { x: 0.499, y: 0.443, w: 0.052, lowerLipDy: 0.016, lowerLipW: 0.028, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.438, y: 0.251, rx: 0.032, ry: 0.012 },
    rightEye: { x: 0.574, y: 0.249, rx: 0.032, ry: 0.012 },
    leftCheek: { x: 0.415, y: 0.300 },
    rightCheek: { x: 0.592, y: 0.300 },
    mouth: { x: 0.506, y: 0.340, w: 0.062, lowerLipDy: 0.021, lowerLipW: 0.040 },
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
    leftEye: { x: 0.438, y: 0.212, rx: 0.032, ry: 0.016 },
    rightEye: { x: 0.562, y: 0.212, rx: 0.032, ry: 0.016 },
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
    leftEye: { x: 0.446, y: 0.227, rx: 0.030, ry: 0.012 },
    rightEye: { x: 0.566, y: 0.225, rx: 0.030, ry: 0.012 },
    leftCheek: { x: 0.422, y: 0.278 },
    rightCheek: { x: 0.584, y: 0.278 },
    mouth: { x: 0.502, y: 0.307, w: 0.052, lowerLipDy: 0.012, lowerLipW: 0.032, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.401, y: 0.348, rx: 0.041, ry: 0.018 },
    rightEye: { x: 0.597, y: 0.348, rx: 0.041, ry: 0.018 },
    leftCheek: { x: 0.386, y: 0.402 },
    rightCheek: { x: 0.614, y: 0.402 },
    mouth: { x: 0.500, y: 0.479, w: 0.068, lowerLipDy: 0.013, lowerLipW: 0.037, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.409, y: 0.346, rx: 0.038, ry: 0.018 },
    rightEye: { x: 0.592, y: 0.345, rx: 0.038, ry: 0.018 },
    leftCheek: { x: 0.390, y: 0.396 },
    rightCheek: { x: 0.610, y: 0.396 },
    mouth: { x: 0.500, y: 0.476, w: 0.068, angle: -0.05, lowerLipDy: 0.016, lowerLipW: 0.032, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.446, y: 0.218, rx: 0.030, ry: 0.013 },
    rightEye: { x: 0.563, y: 0.220, rx: 0.030, ry: 0.014 },
    leftCheek: { x: 0.422, y: 0.264 },
    rightCheek: { x: 0.586, y: 0.264 },
    mouth: { x: 0.501, y: 0.294, w: 0.062 },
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
    leftEye: { x: 0.417, y: 0.281, rx: 0.040, ry: 0.017 },
    rightEye: { x: 0.581, y: 0.280, rx: 0.040, ry: 0.017 },
    leftCheek: { x: 0.398, y: 0.332 },
    rightCheek: { x: 0.600, y: 0.332 },
    mouth: { x: 0.499, y: 0.370, w: 0.046, lowerLipDy: 0.014, lowerLipW: 0.023, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.425, y: 0.268, rx: 0.041, ry: 0.015 },
    rightEye: { x: 0.578, y: 0.268, rx: 0.041, ry: 0.015 },
    leftCheek: { x: 0.402, y: 0.318 },
    rightCheek: { x: 0.598, y: 0.318 },
    mouth: { x: 0.502, y: 0.371, w: 0.066, lowerLipDy: 0.015, lowerLipW: 0.034, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.418, y: 0.267, rx: 0.046, ry: 0.020 },
    rightEye: { x: 0.583, y: 0.267, rx: 0.045, ry: 0.019 },
    leftCheek: { x: 0.402, y: 0.320 },
    rightCheek: { x: 0.600, y: 0.320 },
    mouth: { x: 0.500, y: 0.361, w: 0.050, lowerLipDy: 0.014, lowerLipW: 0.030, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.426, y: 0.269, rx: 0.042, ry: 0.018 },
    rightEye: { x: 0.582, y: 0.270, rx: 0.042, ry: 0.017 },
    leftCheek: { x: 0.406, y: 0.316 },
    rightCheek: { x: 0.596, y: 0.316 },
    mouth: { x: 0.500, y: 0.356, w: 0.048, lowerLipDy: 0.014, lowerLipW: 0.030, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.284, rx: 0.038, ry: 0.014 },
    rightEye: { x: 0.568, y: 0.284, rx: 0.038, ry: 0.015 },
    leftCheek: { x: 0.398, y: 0.336 },
    rightCheek: { x: 0.594, y: 0.336 },
    mouth: { x: 0.496, y: 0.390, w: 0.062, lowerLipDy: 0.022, lowerLipW: 0.032 },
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
    leftEye: { x: 0.431, y: 0.298, rx: 0.035, ry: 0.014 },
    rightEye: { x: 0.570, y: 0.297, rx: 0.035, ry: 0.015 },
    leftCheek: { x: 0.408, y: 0.345 },
    rightCheek: { x: 0.592, y: 0.345 },
    mouth: { x: 0.500, y: 0.396, w: 0.064, lowerLipDy: 0.012, lowerLipW: 0.018, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.419, y: 0.310, rx: 0.041, ry: 0.019 },
    rightEye: { x: 0.578, y: 0.311, rx: 0.041, ry: 0.017 },
    leftCheek: { x: 0.396, y: 0.364 },
    rightCheek: { x: 0.600, y: 0.364 },
    mouth: { x: 0.500, y: 0.422, w: 0.062, lowerLipDy: 0.011, lowerLipW: 0.042 },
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
    leftEye: { x: 0.340, y: 0.304, rx: 0.041, ry: 0.026, angle: -0.05 },
    rightEye: { x: 0.495, y: 0.301, rx: 0.049, ry: 0.026, angle: -0.05 },
    leftCheek: { x: 0.335, y: 0.352 },
    rightCheek: { x: 0.518, y: 0.356 },
    mouth: { x: 0.424, y: 0.391, w: 0.058, angle: -0.06, lowerLipDy: 0.014, lowerLipW: 0.020 },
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
    leftEye: { x: 0.385, y: 0.331, rx: 0.046, ry: 0.025, angle: 0.10 },
    rightEye: { x: 0.548, y: 0.329, rx: 0.050, ry: 0.026, angle: -0.12 },
    leftCheek: { x: 0.395, y: 0.398 },
    rightCheek: { x: 0.578, y: 0.398 },
    mouth: { x: 0.477, y: 0.406, w: 0.060, angle: -0.04, lowerLipDy: 0.012, lowerLipW: 0.024 },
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
    leftEye: { x: 0.391, y: 0.388, rx: 0.044, ry: 0.026, angle: 0.04 },
    rightEye: { x: 0.556, y: 0.380, rx: 0.051, ry: 0.026, angle: -0.08 },
    leftCheek: { x: 0.382, y: 0.436 },
    rightCheek: { x: 0.564, y: 0.428 },
    mouth: { x: 0.483, y: 0.461, w: 0.070, angle: -0.07, lowerLipDy: 0.016, lowerLipW: 0.022 },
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
    leftEye: { x: 0.422, y: 0.346, rx: 0.040, ry: 0.015 },
    rightEye: { x: 0.562, y: 0.345, rx: 0.042, ry: 0.015 },
    leftCheek: { x: 0.390, y: 0.395 },
    rightCheek: { x: 0.566, y: 0.395 },
    mouth: { x: 0.484, y: 0.434, w: 0.064, lowerLipDy: 0.020, lowerLipW: 0.022 },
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
    leftEye: { x: 0.429, y: 0.274, rx: 0.044, ry: 0.024 },
    rightEye: { x: 0.567, y: 0.272, rx: 0.044, ry: 0.024 },
    leftCheek: { x: 0.415, y: 0.336 },
    rightCheek: { x: 0.580, y: 0.336 },
    mouth: { x: 0.496, y: 0.349, w: 0.056, lowerLipDy: 0.010, lowerLipW: 0.022, upperLipDy: 0.006, hasTopLip: true },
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
    leftEye: { x: 0.414, y: 0.388, rx: 0.041, ry: 0.017, angle: 0.04 },
    rightEye: { x: 0.568, y: 0.388, rx: 0.041, ry: 0.017, angle: -0.04 },
    leftCheek: { x: 0.392, y: 0.436 },
    rightCheek: { x: 0.582, y: 0.436 },
    mouth: { x: 0.498, y: 0.495, w: 0.066, lowerLipDy: 0.020, lowerLipW: 0.034, upperLipDy: 0.008, hasTopLip: true },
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
    leftEye: { x: 0.425, y: 0.285, rx: 0.044, ry: 0.021 },
    rightEye: { x: 0.592, y: 0.285, rx: 0.044, ry: 0.021 },
    leftCheek: { x: 0.402, y: 0.340 },
    rightCheek: { x: 0.606, y: 0.340 },
    mouth: { x: 0.506, y: 0.380, w: 0.050, lowerLipDy: 0.016, lowerLipW: 0.028, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.411, y: 0.316, rx: 0.044, ry: 0.021 },
    rightEye: { x: 0.589, y: 0.316, rx: 0.044, ry: 0.021 },
    leftCheek: { x: 0.396, y: 0.368 },
    rightCheek: { x: 0.604, y: 0.368 },
    mouth: { x: 0.500, y: 0.412, w: 0.050, lowerLipDy: 0.016, lowerLipW: 0.028, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.368, rx: 0.044, ry: 0.021 },
    rightEye: { x: 0.576, y: 0.365, rx: 0.044, ry: 0.019 },
    leftCheek: { x: 0.402, y: 0.415 },
    rightCheek: { x: 0.598, y: 0.415 },
    mouth: { x: 0.504, y: 0.448, w: 0.048, lowerLipDy: 0.012, lowerLipW: 0.025, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.416, y: 0.266, rx: 0.041, ry: 0.022 },
    rightEye: { x: 0.587, y: 0.264, rx: 0.042, ry: 0.022 },
    leftCheek: { x: 0.398, y: 0.316 },
    rightCheek: { x: 0.602, y: 0.316 },
    mouth: { x: 0.504, y: 0.354, w: 0.050, lowerLipDy: 0.016, lowerLipW: 0.032 },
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
    leftEye: { x: 0.436, y: 0.262, rx: 0.042, ry: 0.019 },
    rightEye: { x: 0.585, y: 0.262, rx: 0.042, ry: 0.019 },
    leftCheek: { x: 0.408, y: 0.314 },
    rightCheek: { x: 0.600, y: 0.314 },
    mouth: { x: 0.511, y: 0.348, w: 0.064, angle: -0.07, lowerLipDy: 0.017, lowerLipW: 0.020, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.422, y: 0.323, rx: 0.043, ry: 0.019 },
    rightEye: { x: 0.577, y: 0.324, rx: 0.043, ry: 0.018 },
    leftCheek: { x: 0.400, y: 0.372 },
    rightCheek: { x: 0.600, y: 0.372 },
    mouth: { x: 0.500, y: 0.417, w: 0.048, lowerLipDy: 0.015, lowerLipW: 0.028, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.418, y: 0.292, rx: 0.038, ry: 0.016 },
    rightEye: { x: 0.579, y: 0.286, rx: 0.037, ry: 0.014 },
    leftCheek: { x: 0.398, y: 0.344 },
    rightCheek: { x: 0.598, y: 0.344 },
    mouth: { x: 0.508, y: 0.397, w: 0.072, lowerLipDy: 0.019, lowerLipW: 0.043 },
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
    leftEye: { x: 0.409, y: 0.322, rx: 0.044, ry: 0.023, angle: -0.06 },
    rightEye: { x: 0.570, y: 0.310, rx: 0.045, ry: 0.023, angle: -0.08 },
    leftCheek: { x: 0.398, y: 0.376 },
    rightCheek: { x: 0.602, y: 0.376 },
    mouth: { x: 0.501, y: 0.395, w: 0.056, angle: -0.08, lowerLipDy: 0.011, lowerLipW: 0.020 },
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
    leftEye: { x: 0.445, y: 0.240, rx: 0.041, ry: 0.013 },
    rightEye: { x: 0.556, y: 0.238, rx: 0.041, ry: 0.013 },
    leftCheek: { x: 0.400, y: 0.292 },
    rightCheek: { x: 0.598, y: 0.292 },
    mouth: { x: 0.503, y: 0.322, w: 0.072, angle: -0.05, lowerLipDy: 0.016, lowerLipW: 0.034 },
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
    leftEye: { x: 0.408, y: 0.320, rx: 0.045, ry: 0.017, angle: -0.06 },
    rightEye: { x: 0.562, y: 0.312, rx: 0.045, ry: 0.017, angle: -0.06 },
    leftCheek: { x: 0.394, y: 0.376 },
    rightCheek: { x: 0.588, y: 0.376 },
    mouth: { x: 0.501, y: 0.409, w: 0.058, angle: -0.05, lowerLipDy: 0.012, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.402, y: 0.294, rx: 0.047, ry: 0.024 },
    rightEye: { x: 0.606, y: 0.292, rx: 0.049, ry: 0.024 },
    leftCheek: { x: 0.390, y: 0.352 },
    rightCheek: { x: 0.606, y: 0.352 },
    mouth: { x: 0.497, y: 0.389, w: 0.068, lowerLipDy: 0.015, lowerLipW: 0.030 },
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
    leftEye: { x: 0.408, y: 0.286, rx: 0.035, ry: 0.014 },
    rightEye: { x: 0.570, y: 0.284, rx: 0.036, ry: 0.014 },
    leftCheek: { x: 0.388, y: 0.340 },
    rightCheek: { x: 0.578, y: 0.340 },
    mouth: { x: 0.484, y: 0.405, w: 0.062, lowerLipDy: 0.015, lowerLipW: 0.024, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.524, y: 0.249, rx: 0.039, ry: 0.016, angle: 0.08 },
    rightEye: { x: 0.656, y: 0.259, rx: 0.036, ry: 0.015, angle: 0.08 },
    leftCheek: { x: 0.502, y: 0.305 },
    rightCheek: { x: 0.668, y: 0.308 },
    mouth: { x: 0.578, y: 0.350, w: 0.060, angle: 0.05, lowerLipDy: 0.015, lowerLipW: 0.024, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.402, y: 0.377, rx: 0.048, ry: 0.014 },
    rightEye: { x: 0.599, y: 0.376, rx: 0.049, ry: 0.014 },
    leftCheek: { x: 0.382, y: 0.432 },
    rightCheek: { x: 0.612, y: 0.432 },
    mouth: { x: 0.500, y: 0.516, w: 0.064, lowerLipDy: 0.017, lowerLipW: 0.034 },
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
    leftEye: { x: 0.430, y: 0.308, rx: 0.036, ry: 0.014 },
    rightEye: { x: 0.587, y: 0.307, rx: 0.036, ry: 0.014 },
    leftCheek: { x: 0.410, y: 0.364 },
    rightCheek: { x: 0.608, y: 0.364 },
    mouth: { x: 0.510, y: 0.418, w: 0.058, lowerLipDy: 0.015, lowerLipW: 0.030, upperLipDy: 0.007, hasTopLip: true },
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
    leftEye: { x: 0.411, y: 0.330, rx: 0.044, ry: 0.021 },
    rightEye: { x: 0.587, y: 0.330, rx: 0.043, ry: 0.021 },
    leftCheek: { x: 0.394, y: 0.382 },
    rightCheek: { x: 0.606, y: 0.382 },
    mouth: { x: 0.498, y: 0.414, w: 0.068, lowerLipDy: 0.014, lowerLipW: 0.032 },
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
    leftEye: { x: 0.422, y: 0.277, rx: 0.038, ry: 0.019 },
    rightEye: { x: 0.578, y: 0.277, rx: 0.038, ry: 0.019 },
    leftCheek: { x: 0.402, y: 0.334 },
    rightCheek: { x: 0.598, y: 0.334 },
    mouth: { x: 0.500, y: 0.373, w: 0.056, lowerLipDy: 0.014, lowerLipW: 0.028, upperLipDy: 0.007, hasTopLip: true },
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
  frost_ashborn_miller_female: {
    leftEye: { x: 0.422, y: 0.341, rx: 0.040, ry: 0.016 },
    rightEye: { x: 0.577, y: 0.341, rx: 0.040, ry: 0.016 },
    leftCheek: { x: 0.398, y: 0.395 },
    rightCheek: { x: 0.602, y: 0.395 },
    mouth: { x: 0.500, y: 0.454, w: 0.058, lowerLipDy: 0.017, lowerLipW: 0.026, upperLipDy: 0.008, hasTopLip: true },
    foreheadTopY: 0.23,
    templeMark: { x: 0.65, y: 0.22 },
    skinRgb: [189, 86, 79],
    headMarginTop: 0.03,
    frameScale: 1.13,
    enclosedBgSeeds: [{ x: 0.347, y: 0.474 }],
    bgFloodMinThresh: 238,
    protectedWhiteBoxes: [{ xMin: 0.36, xMax: 0.64, yMin: 0.14, yMax: 0.38 }],
    outfitShiftMinY: 0.54,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  frost_human_miller_male: {
    leftEye: { x: 0.419, y: 0.367, rx: 0.036, ry: 0.017 },
    rightEye: { x: 0.579, y: 0.366, rx: 0.036, ry: 0.016 },
    leftCheek: { x: 0.402, y: 0.415 },
    rightCheek: { x: 0.598, y: 0.415 },
    mouth: { x: 0.500, y: 0.492, w: 0.064 },
    foreheadTopY: 0.26,
    templeMark: { x: 0.64, y: 0.25 },
    skinRgb: [240, 199, 168],
    headMarginTop: 0.03,
    frameScale: 1.13,
    hasBeard: true,
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.33, yMax: 0.41 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  frost_ashborn_acolyte_female: {
    leftEye: { x: 0.420, y: 0.367, rx: 0.045, ry: 0.016 },
    rightEye: { x: 0.579, y: 0.367, rx: 0.045, ry: 0.016 },
    leftCheek: { x: 0.404, y: 0.418 },
    rightCheek: { x: 0.596, y: 0.418 },
    mouth: { x: 0.500, y: 0.460, w: 0.052, lowerLipDy: 0.015, lowerLipW: 0.026, upperLipDy: 0.007, hasTopLip: true },
    foreheadTopY: 0.27,
    templeMark: { x: 0.65, y: 0.26 },
    skinRgb: [204, 77, 104],
    headMarginTop: 0.03,
    frameScale: 1.14,
    enclosedBgSeeds: [
      { x: 0.244, y: 0.583 },
      { x: 0.755, y: 0.583 },
      { x: 0.496, y: 0.616 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.35, xMax: 0.65, yMin: 0.34, yMax: 0.41 }],
    outfitShiftMinY: 0.55,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  frost_human_angler_male: {
    leftEye: { x: 0.431, y: 0.313, rx: 0.034, ry: 0.017 },
    rightEye: { x: 0.579, y: 0.313, rx: 0.034, ry: 0.017 },
    leftCheek: { x: 0.404, y: 0.362 },
    rightCheek: { x: 0.596, y: 0.362 },
    mouth: { x: 0.500, y: 0.417, w: 0.068, lowerLipDy: 0.017, lowerLipW: 0.020, upperLipDy: 0.007, hasTopLip: true },
    foreheadTopY: 0.20,
    templeMark: { x: 0.65, y: 0.19 },
    skinRgb: [237, 188, 155],
    headMarginTop: 0.03,
    frameScale: 1.13,
    hasOpenTeethSmile: true,
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.36 },
      { xMin: 0.40, xMax: 0.60, yMin: 0.39, yMax: 0.45 },
    ],
    outfitShiftMinY: 0.54,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  skeleton_shaman_female: {
    leftEye: { x: 0.413, y: 0.340, rx: 0.036, ry: 0.024 },
    rightEye: { x: 0.603, y: 0.340, rx: 0.036, ry: 0.024 },
    leftCheek: { x: 0.388, y: 0.402 },
    rightCheek: { x: 0.612, y: 0.402 },
    mouth: { x: 0.500, y: 0.494, w: 0.064 },
    foreheadTopY: 0.22,
    templeMark: { x: 0.66, y: 0.21 },
    skinRgb: [237, 230, 202],
    headMarginTop: 0.02,
    frameScale: 1.13,
    enclosedBgSeeds: [
      { x: 0.223, y: 0.598 },
      { x: 0.362, y: 0.573 },
      { x: 0.615, y: 0.540 },
      { x: 0.695, y: 0.568 },
      { x: 0.799, y: 0.593 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.31, xMax: 0.69, yMin: 0.18, yMax: 0.54 }],
    outfitShiftMinY: 0.58,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  suncrest_elf_butcher_female: {
    leftEye: { x: 0.421, y: 0.303, rx: 0.043, ry: 0.016 },
    rightEye: { x: 0.581, y: 0.303, rx: 0.043, ry: 0.015 },
    leftCheek: { x: 0.398, y: 0.358 },
    rightCheek: { x: 0.602, y: 0.358 },
    mouth: { x: 0.500, y: 0.402, w: 0.058, lowerLipDy: 0.014, lowerLipW: 0.035, upperLipDy: 0.007, hasTopLip: true },
    foreheadTopY: 0.21,
    templeMark: { x: 0.65, y: 0.20 },
    skinRgb: [215, 151, 107],
    headMarginTop: 0.02,
    frameScale: 1.13,
    hasOpenTeethSmile: true,
    enclosedBgSeeds: [{ x: 0.745, y: 0.252 }],
    protectedWhiteBoxes: [
      { xMin: 0.35, xMax: 0.65, yMin: 0.28, yMax: 0.34 },
      { xMin: 0.43, xMax: 0.57, yMin: 0.39, yMax: 0.43 },
    ],
    outfitShiftMinY: 0.52,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_halberdier_m: {
    leftEye: { x: 0.454, y: 0.200, rx: 0.030, ry: 0.011 },
    rightEye: { x: 0.548, y: 0.199, rx: 0.030, ry: 0.011 },
    leftCheek: { x: 0.440, y: 0.238 },
    rightCheek: { x: 0.568, y: 0.238 },
    mouth: { x: 0.508, y: 0.265, w: 0.056, lowerLipDy: 0.011, lowerLipW: 0.024 },
    foreheadTopY: 0.14,
    templeMark: { x: 0.62, y: 0.16 },
    skinRgb: [243, 195, 161],
    headMarginTop: 0.02,
    frameScale: 1.13,
    enclosedBgSeeds: [{ x: 0.753, y: 0.695 }],
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.62, yMin: 0.17, yMax: 0.25 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_watchman_m: {
    leftEye: { x: 0.453, y: 0.185, rx: 0.030, ry: 0.014 },
    rightEye: { x: 0.543, y: 0.185, rx: 0.030, ry: 0.014 },
    leftCheek: { x: 0.434, y: 0.214 },
    rightCheek: { x: 0.560, y: 0.214 },
    mouth: { x: 0.499, y: 0.241, w: 0.056 },
    foreheadTopY: 0.12,
    templeMark: { x: 0.61, y: 0.14 },
    skinRgb: [244, 194, 162],
    hasBeard: true,
    headMarginTop: 0.02,
    frameScale: 1.13,
    enclosedBgSeeds: [
      { x: 0.760, y: 0.635 },
      { x: 0.260, y: 0.625 },
    ],
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.62, yMin: 0.15, yMax: 0.22 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_pikeman_m: {
    leftEye: { x: 0.457, y: 0.183, rx: 0.035, ry: 0.012 },
    rightEye: { x: 0.551, y: 0.184, rx: 0.036, ry: 0.012 },
    leftCheek: { x: 0.440, y: 0.228 },
    rightCheek: { x: 0.560, y: 0.228 },
    mouth: { x: 0.500, y: 0.251, w: 0.050, lowerLipDy: 0.011, lowerLipW: 0.022 },
    foreheadTopY: 0.11,
    templeMark: { x: 0.61, y: 0.14 },
    skinRgb: [238, 214, 197],
    headMarginTop: 0.02,
    frameScale: 1.13,
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.62, yMin: 0.15, yMax: 0.23 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_bowyer_f: {
    leftEye: { x: 0.397, y: 0.270, rx: 0.036, ry: 0.019, angle: -0.09 },
    rightEye: { x: 0.501, y: 0.255, rx: 0.039, ry: 0.018, angle: -0.09 },
    leftCheek: { x: 0.388, y: 0.308 },
    rightCheek: { x: 0.512, y: 0.306 },
    mouth: { x: 0.456, y: 0.334, w: 0.049, angle: -0.09, lowerLipDy: 0.011, lowerLipW: 0.022, upperLipDy: 0.006, hasTopLip: true },
    foreheadTopY: 0.19,
    templeMark: { x: 0.57, y: 0.21 },
    skinRgb: [252, 215, 194],
    hasOpenTeethSmile: true,
    headMarginTop: 0.02,
    frameScale: 1.13,
    enclosedBgSeeds: [
      { x: 0.633, y: 0.338 },
      { x: 0.787, y: 0.352 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.34, xMax: 0.58, yMin: 0.23, yMax: 0.31 },
      { xMin: 0.20, xMax: 0.80, yMin: 0.36, yMax: 0.99 },
    ],
    outfitShiftMinY: 0.48,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_fletcher_m: {
    leftEye: { x: 0.450, y: 0.244, rx: 0.031, ry: 0.013 },
    rightEye: { x: 0.550, y: 0.244, rx: 0.031, ry: 0.013 },
    leftCheek: { x: 0.436, y: 0.285 },
    rightCheek: { x: 0.562, y: 0.285 },
    mouth: { x: 0.498, y: 0.317, w: 0.056, lowerLipDy: 0.014, lowerLipW: 0.028, upperLipDy: 0.006, hasTopLip: true },
    foreheadTopY: 0.17,
    templeMark: { x: 0.62, y: 0.19 },
    skinRgb: [165, 55, 62],
    headMarginTop: 0.02,
    frameScale: 1.14,
    enclosedBgSeeds: [{ x: 0.770, y: 0.310 }],
    protectedWhiteBoxes: [{ xMin: 0.38, xMax: 0.62, yMin: 0.21, yMax: 0.29 }],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.25,
  },
  oak_guard_watcher_f: {
    leftEye: { x: 0.427, y: 0.216, rx: 0.035, ry: 0.018, angle: -0.09 },
    rightEye: { x: 0.528, y: 0.204, rx: 0.037, ry: 0.018, angle: -0.09 },
    leftCheek: { x: 0.412, y: 0.258 },
    rightCheek: { x: 0.544, y: 0.254 },
    mouth: { x: 0.489, y: 0.277, w: 0.056, angle: -0.10, lowerLipDy: 0.016, lowerLipW: 0.028, upperLipDy: 0.006, hasTopLip: true },
    foreheadTopY: 0.13,
    templeMark: { x: 0.60, y: 0.16 },
    skinRgb: [248, 198, 173],
    hasOpenTeethSmile: true,
    headMarginTop: 0.02,
    frameScale: 1.13,
    enclosedBgSeeds: [
      { x: 0.677, y: 0.688 },
      { x: 0.893, y: 0.752 },
      { x: 0.760, y: 0.868 },
    ],
    protectedWhiteBoxes: [
      { xMin: 0.36, xMax: 0.60, yMin: 0.18, yMax: 0.26 },
      { xMin: 0.20, xMax: 0.78, yMin: 0.38, yMax: 0.94 },
    ],
    outfitShiftMinY: 0.46,
    outfitHueRange: null,
    outfitMinSat: 0.25,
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
  // Outer-region permanent 1-to-1 registry entries (14 locked: 8 existing non-Heartlands + 6 Batch-1 prioritized)
  npc_reg_merch_frostfang_reach_0: 'mystic_female',
  npc_reg_tanner_frostfang_reach_1: 'dwarf_smith_female',
  npc_reg_butcher_frostfang_reach_1: 'farmer_harvester_male',
  npc_reg_tavern_frostfang_reach_1: 'guild_female',
  npc_reg_miller_frostfang_reach_2: 'valkyrie_female',
  npc_reg_butcher_frostfang_reach_2: 'dwarf_artisan_female',
  npc_horde_frostfang_reach_guard: 'orc_female',
  npc_reg_farmer_thornmire_fen_0: 'tanner_seamstress_female',
  npc_reg_miller_frostfang_reach_0: 'frost_ashborn_miller_female',
  npc_reg_miller_frostfang_reach_1: 'frost_human_miller_male',
  npc_ashen_acolyte_frostfang_reach_keep_2: 'frost_ashborn_acolyte_female',
  npc_v_fisher_288_148: 'frost_human_angler_male',
  npc_horde_ashen_marches_shaman: 'skeleton_shaman_female',
  npc_reg_butcher_suncrest_highlands_0: 'suncrest_elf_butcher_female',
  // Oakhaven Guildhall settlement guards locked 1-to-1
  guard_oakhaven_guildhall_spear_0: 'oak_guard_halberdier_m',
  guard_oakhaven_guildhall_spear_1: 'oak_guard_watchman_m',
  guard_oakhaven_guildhall_spear_2: 'oak_guard_pikeman_m',
  guard_oakhaven_guildhall_archer_0: 'oak_guard_bowyer_f',
  guard_oakhaven_guildhall_archer_1: 'oak_guard_fletcher_m',
  guard_oakhaven_guildhall_archer_2: 'oak_guard_watcher_f',
};

export const PERMANENT_NPC_PORTRAIT_REGISTRY: Readonly<Record<string, AnimePortraitBaseId>> =
  INDIVIDUAL_NPC_BASE_BY_ID;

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
      'frost_human_miller_male',
      'frost_human_angler_male',
      'oak_guard_halberdier_m',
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
      'oak_guard_watcher_f',
    ],
  },
  elf: {
    male: ['elf_male', 'elf_farmer_male', 'woodwright_male', 'ranger_male', 'fisherman_angler', 'oak_guard_pikeman_m'],
    female: [
      'elf_female',
      'ranger_female',
      'stable_ostler_elf',
      'beekeeper_apiarist_elf',
      'elf_carpenter_female',
      'elf_tracker_female',
      'elf_steward_female',
      'apothecary_female',
      'suncrest_elf_butcher_female',
      'oak_guard_bowyer_f',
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
      'oak_guard_watchman_m',
    ],
    female: ['dwarf_female', 'dwarf_elder_female', 'dwarf_smith_female', 'dwarf_artisan_female'],
  },
  ashborn: {
    male: ['ashborn_male', 'ashborn_scholar_lord', 'ashborn_factor_male', 'ashen_warlock_male', 'oak_guard_fletcher_m'],
    female: [
      'ashborn_female',
      'ashborn_rogue_female',
      'ashborn_lady_female',
      'frost_ashborn_miller_female',
      'frost_ashborn_acolyte_female',
    ],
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
    female: ['skeleton_shaman_female'],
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
  } else if (params.isPlayerHero && race === 'human' && gender === 'male') {
    baseId = 'hero_male';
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
    baseId === 'oak_guard_halberdier_m'
      ? 'Oakhaven Steel-Pauldron Surcoat & Halberdier Mail'
      : baseId === 'oak_guard_watchman_m'
        ? 'Studded Leather Watch-Brigandine & Dwarven Pauldrons'
        : baseId === 'oak_guard_pikeman_m'
          ? 'Emerald-Gold Sylvan Citadel Cloak & Pikeman Cuirass'
          : baseId === 'oak_guard_bowyer_f'
            ? 'Forest-Laced Linen Warden Corset & Leather Quiver'
            : baseId === 'oak_guard_fletcher_m'
              ? 'Chartered Ashborn Mantle & Reinforced Wall Jerkin'
              : baseId === 'oak_guard_watcher_f'
                ? 'Navy Citadel Cloak, Steel Brigandine & Bowyer Bodice'
                : baseId === 'frost_ashborn_miller_female'
      ? 'Fur-Trimmed Northern Wool Tunic & Laced Linen Shirt'
      : baseId === 'frost_human_miller_male'
        ? 'Oiled-Slate Quilted Coat & Brass Buckles'
        : baseId === 'frost_ashborn_acolyte_female'
          ? 'Silver-Filigree Midnight Velvet Cloak & Plum Bodice'
          : baseId === 'frost_human_angler_male'
            ? 'Shearling-Collared Sea-Teal Coastal Parka'
            : baseId === 'skeleton_shaman_female'
              ? 'Runed Bone-and-Brass Teal Shaman Vestments'
              : baseId === 'suncrest_elf_butcher_female'
                ? 'Fitted Burgundy Linen Tunic & Leather Shoulder Strap'
                : baseId === 'veteran_farmer_man'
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
  chestTrim?: string;
  bodyStyle?: PaperDollBodyStyle;
  sleeveMain?: string;
  sleeveHi?: string;
  forearmColor?: string;
  forearmHi?: string;
  gloveColor?: string;
  pantsMain?: string;
  pantsHi?: string;
  hairStyle?: PaperDollHairStyle;
  hairRibbon?: string;
  headgear?: PaperDollHeadgear;
  headgearMain?: string;
  headgearHi?: string;
  headgearTrim?: string;
  cloakColor?: string | null;
  cloakHi?: string | null;
  pauldrons?: { main: string; hi: string } | null;
  quiver?: boolean;
  horns?: boolean;
  elfEars?: boolean;
  skirtHem?: boolean;
  humanoidForm?: boolean;
}

export const PORTRAIT_PAPERDOLL_PROFILES: Record<AnimePortraitBaseId, PortraitPaperDollProfile> = {
  hero_male: {
    hair: '#1c1716',
    hairHi: '#3d3533',
    eye: '#d9982c',
    chestMain: '#262426',
    chestHi: '#464246',
    chestTrim: '#9e262c',
    bodyStyle: 'doublet',
    sleeveMain: '#262426',
    forearmColor: 'skin',
    gloveColor: '#262124',
    hairStyle: 'short',
    headgear: 'none',
    cloakColor: '#6e1a1e',
    cloakHi: '#9e262c',
    pauldrons: { main: '#5a5659', hi: '#8e888d' },
  },
  guild_female: {
    hair: '#a8223e',
    hairHi: '#d44866',
    eye: '#183878',
    chestMain: '#192242',
    chestHi: '#2f3d6b',
    chestTrim: '#e8dec8',
    bodyStyle: 'doublet',
    sleeveMain: '#ebe4d6',
    sleeveHi: '#faf6ed',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'none',
  },
  elf_female: {
    hair: '#dcdce2',
    hairHi: '#f4f4f8',
    eye: '#77442a',
    chestMain: '#7d699e',
    chestHi: '#a997c7',
    chestTrim: '#f2e8f7',
    bodyStyle: 'robe',
    sleeveMain: '#dcd5eb',
    sleeveHi: '#f2edfa',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'elf_circlet',
    headgearMain: '#8ec46a',
    headgearHi: '#d48ee0',
    headgearTrim: '#8ec46a',
    elfEars: true,
  },
  craftsman_male: {
    hair: '#85462a',
    hairHi: '#b86842',
    eye: '#5a3b28',
    chestMain: '#4f352b',
    chestHi: '#785343',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#5a5d66',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
    pauldrons: { main: '#5b4c46', hi: '#8a766e' },
  },
  dwarf_female: {
    hair: '#7a2f1e',
    hairHi: '#b34b32',
    eye: '#4f99cc',
    chestMain: '#63242b',
    chestHi: '#943c46',
    chestTrim: '#e8dec8',
    bodyStyle: 'leather',
    sleeveMain: '#ebe2d0',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
    pauldrons: { main: '#69666e', hi: '#a8a3ad' },
  },
  ashborn_female: {
    hair: '#342c33',
    hairHi: '#594b57',
    eye: '#c48329',
    chestMain: '#8c1f29',
    chestHi: '#bf3642',
    chestTrim: '#f7d66d',
    bodyStyle: 'robe',
    sleeveMain: '#61141c',
    forearmColor: 'skin',
    gloveColor: '#36161d',
    hairStyle: 'long',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
  },
  ashborn_rogue_female: {
    hair: '#983c33',
    hairHi: '#c4584c',
    eye: '#ebe788',
    chestMain: '#3d151d',
    chestHi: '#6b2533',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#3d151d',
    forearmColor: 'skin',
    gloveColor: '#2e1a1b',
    hairStyle: 'braid',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: '#4f352b',
    cloakHi: '#755143',
  },
  goblin_rogue: {
    hair: '#1d2229',
    hairHi: '#3a424f',
    eye: '#d49419',
    chestMain: '#473b34',
    chestHi: '#6e5c51',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#38302a',
    forearmColor: 'skin',
    gloveColor: '#2e251e',
    hairStyle: 'short',
    headgear: 'ranger_hood',
    headgearMain: '#5e5954',
    headgearHi: '#857f78',
    headgearTrim: '#cfa16b',
    cloakColor: '#25452e',
    cloakHi: '#396946',
    pauldrons: { main: '#4f3e34', hi: '#785e50' },
  },
  ashborn_male: {
    hair: '#33343a',
    hairHi: '#565863',
    eye: '#f2b85e',
    chestMain: '#2b272c',
    chestHi: '#4a434d',
    chestTrim: '#a8222e',
    bodyStyle: 'leather',
    sleeveMain: '#2b272c',
    forearmColor: 'skin',
    gloveColor: '#262124',
    hairStyle: 'short',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    pauldrons: { main: '#634330', hi: '#8f654b' },
  },
  valkyrie_female: {
    hair: '#e8bf68',
    hairHi: '#fae19c',
    eye: '#1d4a9e',
    chestMain: '#c4cad9',
    chestHi: '#eef2fc',
    chestTrim: '#f7d66d',
    bodyStyle: 'plate',
    sleeveMain: '#8f1f32',
    forearmColor: '#c4cad9',
    forearmHi: '#eef2fc',
    gloveColor: '#8f1f32',
    hairStyle: 'long',
    headgear: 'elf_circlet',
    headgearMain: '#bcc2d4',
    headgearHi: '#ffffff',
    headgearTrim: '#dce2f0',
    cloakColor: '#8f1f32',
    cloakHi: '#bd2b44',
    pauldrons: { main: '#c4cad9', hi: '#ffffff' },
  },
  elf_male: {
    hair: '#d3ccbc',
    hairHi: '#efeae0',
    eye: '#2a7a43',
    chestMain: '#1d7843',
    chestHi: '#37a363',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#1d7843',
    forearmColor: 'skin',
    gloveColor: '#4a3121',
    hairStyle: 'long',
    headgear: 'none',
    cloakColor: null,
    cloakHi: null,
    pauldrons: { main: '#69442a', hi: '#94613d' },
    quiver: true,
    elfEars: true,
  },
  knight_male: {
    hair: '#282c34',
    hairHi: '#4a5261',
    eye: '#4b7fa3',
    chestMain: '#485161',
    chestHi: '#748196',
    chestTrim: '#9c1f24',
    bodyStyle: 'plate',
    sleeveMain: '#485161',
    forearmColor: '#485161',
    gloveColor: '#363d4a',
    hairStyle: 'short',
    headgear: 'none',
    pauldrons: { main: '#646d7d', hi: '#9aa5ba' },
    cloakColor: null,
    cloakHi: null,
  },
  aurelion_patron: {
    hair: '#fdd78b',
    hairHi: '#fff0bd',
    eye: '#ffffff',
    chestMain: '#8c2214',
    chestHi: '#c43e1b',
    hairStyle: 'short',
    headgear: 'aurelion_flame',
    cloakColor: '#691911',
    cloakHi: '#a32c1b',
  },
  orc_warrior: {
    hair: '#26282d',
    hairHi: '#454952',
    eye: '#d14334',
    chestMain: '#7c9252',
    chestHi: '#9eb56e',
    chestTrim: '#5c402c',
    bodyStyle: 'leather',
    sleeveMain: '#7c9252',
    forearmColor: '#7c9252',
    gloveColor: '#3d2b1f',
    hairStyle: 'ponytail',
    headgear: 'none',
    pauldrons: { main: '#4f5452', hi: '#7c827f' },
  },
  orc_female: {
    hair: '#262529',
    hairHi: '#47454d',
    eye: '#c9382c',
    chestMain: '#484743',
    chestHi: '#6e6c66',
    chestTrim: '#cfa16b',
    bodyStyle: 'plate',
    sleeveMain: 'skin',
    forearmColor: 'skin',
    gloveColor: '#3b3733',
    hairStyle: 'braid',
    headgear: 'none',
    pauldrons: { main: '#575552', hi: '#85827d' },
  },
  elder_sage: {
    hair: '#cfd3d6',
    hairHi: '#f2f4f5',
    eye: '#453828',
    chestMain: '#242224',
    chestHi: '#423e42',
    chestTrim: '#f7d66d',
    bodyStyle: 'doublet',
    sleeveMain: '#242224',
    forearmColor: 'skin',
    gloveColor: '#2b2420',
    hairStyle: 'short',
    headgear: 'none',
    cloakColor: '#801920',
    cloakHi: '#b3242e',
    pauldrons: null,
  },
  scholar_mage: {
    hair: '#353958',
    hairHi: '#585e8c',
    eye: '#5d3ca6',
    chestMain: '#2e3457',
    chestHi: '#4b5587',
    chestTrim: '#1f5963',
    bodyStyle: 'robe',
    sleeveMain: '#2e3457',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  merchant_innkeep: {
    hair: '#bc8446',
    hairHi: '#dba565',
    eye: '#59331f',
    chestMain: '#731c29',
    chestHi: '#a32c3e',
    chestTrim: '#ebe4d6',
    bodyStyle: 'doublet',
    sleeveMain: '#731c29',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  maiden_artisan: {
    hair: '#d99956',
    hairHi: '#f2bc79',
    eye: '#2b6e4a',
    chestMain: '#3e7348',
    chestHi: '#5e9e6a',
    chestTrim: '#ece4d2',
    bodyStyle: 'apron',
    sleeveMain: '#ece4d2',
    sleeveHi: '#faf5ea',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  ranger_female: {
    hair: '#ca7546',
    hairHi: '#e89866',
    eye: '#38a878',
    chestMain: '#2e573e',
    chestHi: '#49825f',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#2e573e',
    forearmColor: 'skin',
    gloveColor: '#3d2a1d',
    hairStyle: 'long',
    headgear: 'none',
    cloakColor: '#25292b',
    cloakHi: '#42484d',
    quiver: true,
  },
  mystic_female: {
    hair: '#3b3149',
    hairHi: '#5f4f75',
    eye: '#e0b858',
    chestMain: '#6d2b56',
    chestHi: '#9c437d',
    chestTrim: '#f7d66d',
    bodyStyle: 'robe',
    sleeveMain: '#6d2b56',
    forearmColor: 'skin',
    gloveColor: '#361a3b',
    hairStyle: 'long',
    headgear: 'none',
    cloakColor: '#2d1236',
    cloakHi: '#4f205e',
  },
  tavern_barmaid: {
    hair: '#c86d3e',
    hairHi: '#e6905e',
    eye: '#4c8f58',
    chestMain: '#6e1f23',
    chestHi: '#a33339',
    chestTrim: '#ebe2d0',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2d0',
    sleeveHi: '#faf5ea',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'none',
  },
  apothecary_female: {
    hair: '#e4e7ed',
    hairHi: '#fafcff',
    eye: '#226b42',
    chestMain: '#1a5459',
    chestHi: '#2d7d85',
    chestTrim: '#cfa16b',
    bodyStyle: 'robe',
    sleeveMain: '#d9d4cb',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'none',
  },
  harvest_maiden: {
    hair: '#ecbb78',
    hairHi: '#fae0a5',
    eye: '#396487',
    chestMain: '#5c6b32',
    chestHi: '#7e9147',
    chestTrim: '#e8e0cf',
    bodyStyle: 'apron',
    sleeveMain: '#e8e0cf',
    sleeveHi: '#faf4e8',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  woodwright_male: {
    hair: '#a86439',
    hairHi: '#cc8554',
    eye: '#3d8f44',
    chestMain: '#2e5938',
    chestHi: '#488255',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#2e5938',
    forearmColor: 'skin',
    gloveColor: '#5c3c24',
    hairStyle: 'short',
    headgear: 'none',
    pauldrons: { main: '#966b43', hi: '#c79665' },
  },
  butcher_artisan_male: {
    hair: '#3d332d',
    hairHi: '#63534a',
    eye: '#5a3b28',
    chestMain: '#593d2b',
    chestHi: '#805940',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#2e2a27',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  ranger_male: {
    hair: '#44525c',
    hairHi: '#667a87',
    eye: '#21c48b',
    chestMain: '#1d593e',
    chestHi: '#31805b',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#1d593e',
    forearmColor: 'skin',
    gloveColor: '#4d3221',
    hairStyle: 'short',
    headgear: 'none',
    cloakColor: null,
    cloakHi: null,
    pauldrons: { main: '#69462d', hi: '#946340' },
    quiver: true,
  },
  stable_ostler_elf: {
    hair: '#f2c84b',
    hairHi: '#fae182',
    eye: '#227035',
    chestMain: '#456b22',
    chestHi: '#649635',
    chestTrim: '#ebe2cf',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'ponytail',
    headgear: 'none',
    elfEars: true,
  },
  beekeeper_apiarist_elf: {
    hair: '#e8a878',
    hairHi: '#fac9a2',
    eye: '#4d8cd4',
    chestMain: '#96581b',
    chestHi: '#c4792d',
    chestTrim: '#ebe2cf',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'ponytail',
    headgear: 'none',
    elfEars: true,
  },
  brewer_cooper_dwarf: {
    hair: '#aa572e',
    hairHi: '#cf7546',
    eye: '#59331d',
    chestMain: '#6d322c',
    chestHi: '#9c4c44',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#e5ddd0',
    sleeveHi: '#f7f1e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  quarry_miner_dwarf: {
    hair: '#8d9194',
    hairHi: '#bfc4c7',
    eye: '#5e88a6',
    chestMain: '#505961',
    chestHi: '#74808a',
    chestTrim: '#6e492c',
    bodyStyle: 'leather',
    sleeveMain: '#505961',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  ashborn_scholar_lord: {
    hair: '#31243d',
    hairHi: '#564169',
    eye: '#c44b2b',
    chestMain: '#541e3c',
    chestHi: '#82315e',
    chestTrim: '#cfa16b',
    bodyStyle: 'robe',
    sleeveMain: '#3b152a',
    forearmColor: 'skin',
    gloveColor: '#291522',
    hairStyle: 'short',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: '#3b152a',
    cloakHi: '#612547',
  },
  miller_baker_hero: {
    hair: '#ba966a',
    hairHi: '#dbb98c',
    eye: '#7c5634',
    chestMain: '#9c7d56',
    chestHi: '#c2a076',
    chestTrim: '#ebe2cf',
    bodyStyle: 'tunic',
    sleeveMain: '#ebe2cf',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  dwarf_quartermaster_male: {
    hair: '#38251c',
    hairHi: '#614132',
    eye: '#543a2a',
    chestMain: '#6e2824',
    chestHi: '#9e3e38',
    chestTrim: '#cfa16b',
    bodyStyle: 'doublet',
    sleeveMain: '#6e2824',
    forearmColor: 'skin',
    gloveColor: '#3d251b',
    hairStyle: 'short',
    headgear: 'none',
    cloakColor: '#4f1b18',
    cloakHi: '#7a2b27',
  },
  elf_farmer_male: {
    hair: '#ddb775',
    hairHi: '#f5d69a',
    eye: '#4a7038',
    chestMain: '#627d47',
    chestHi: '#85a664',
    chestTrim: '#ebe2cf',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'none',
    elfEars: true,
  },
  dwarf_elder_female: {
    hair: '#dcdfe3',
    hairHi: '#f7f9fc',
    eye: '#d6a438',
    chestMain: '#2b2429',
    chestHi: '#4a3e46',
    chestTrim: '#f7d66d',
    bodyStyle: 'robe',
    sleeveMain: '#2b2429',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
    cloakColor: '#731420',
    cloakHi: '#a61f30',
  },
  ashborn_factor_male: {
    hair: '#1e2128',
    hairHi: '#3d424f',
    eye: '#4ac7c2',
    chestMain: '#1b2e59',
    chestHi: '#2f4d8c',
    chestTrim: '#a8222e',
    bodyStyle: 'doublet',
    sleeveMain: '#1b2e59',
    forearmColor: 'skin',
    gloveColor: '#262129',
    hairStyle: 'short',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: null,
    cloakHi: null,
  },
  dwarf_smith_rival_male: {
    hair: '#c7cdd6',
    hairHi: '#f0f3f7',
    eye: '#784822',
    chestMain: '#483b34',
    chestHi: '#6e5c52',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#292629',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  elf_carpenter_female: {
    hair: '#edc178',
    hairHi: '#fce09f',
    eye: '#59a6d4',
    chestMain: '#5f703d',
    chestHi: '#839958',
    chestTrim: '#eae2cf',
    bodyStyle: 'apron',
    sleeveMain: '#eae2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
    elfEars: true,
  },
  human_butcher_male: {
    hair: '#242529',
    hairHi: '#4a4d54',
    eye: '#4f433b',
    chestMain: '#383d42',
    chestHi: '#575f66',
    chestTrim: '#dcd9d4',
    bodyStyle: 'apron',
    sleeveMain: '#dcd9d4',
    sleeveHi: '#f5f2ed',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  elf_tracker_female: {
    hair: '#34385c',
    hairHi: '#545a8c',
    eye: '#45a368',
    chestMain: '#176243',
    chestHi: '#278f64',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#176243',
    forearmColor: 'skin',
    gloveColor: '#2c221a',
    hairStyle: 'bob',
    headgear: 'none',
    cloakColor: null,
    cloakHi: null,
    quiver: true,
    elfEars: true,
  },
  human_tanner_female: {
    hair: '#774432',
    hairHi: '#a16049',
    eye: '#b57b33',
    chestMain: '#7d5233',
    chestHi: '#ab744b',
    chestTrim: '#ebe3d0',
    bodyStyle: 'apron',
    sleeveMain: '#ebe3d0',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  human_brewer_male: {
    hair: '#d8934d',
    hairHi: '#f2b56d',
    eye: '#61411d',
    chestMain: '#786c48',
    chestHi: '#9e8f61',
    chestTrim: '#ebe4d5',
    bodyStyle: 'apron',
    sleeveMain: '#ebe4d5',
    sleeveHi: '#faf5ea',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  human_stablemaster_male: {
    hair: '#49372d',
    hairHi: '#705547',
    eye: '#5e6266',
    chestMain: '#7d502d',
    chestHi: '#a66d40',
    chestTrim: '#2b2522',
    bodyStyle: 'leather',
    sleeveMain: '#7d502d',
    forearmColor: 'skin',
    gloveColor: '#3d281a',
    hairStyle: 'short',
    headgear: 'none',
  },
  human_villager_wainwright: {
    hair: '#b3a486',
    hairHi: '#d6c7a9',
    eye: '#4385c4',
    chestMain: '#8c5928',
    chestHi: '#b8783b',
    chestTrim: '#dbd3c2',
    bodyStyle: 'leather',
    sleeveMain: '#dbd3c2',
    sleeveHi: '#f2ece0',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  slime_shaman: {
    hair: '#35d794',
    hairHi: '#75f0bc',
    eye: '#d99c2b',
    chestMain: '#364f47',
    chestHi: '#6e513e',
    chestTrim: '#8ec46a',
    bodyStyle: 'leather',
    sleeveMain: 'skin',
    forearmColor: 'skin',
    gloveColor: '#5c4034',
    hairStyle: 'long',
    headgear: 'none',
    humanoidForm: true,
    elfEars: false,
  },
  kobold_smith: {
    hair: '#c9bdb7',
    hairHi: '#ede5e1',
    eye: '#c44a1f',
    chestMain: '#654236',
    chestHi: '#8f6050',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#ede4d5',
    sleeveHi: '#ffffff',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'bob',
    headgear: 'ashborn_horns',
    headgearMain: '#3a302b',
    headgearHi: '#69584f',
    horns: true,
  },
  goblin_merchant_female: {
    hair: '#573241',
    hairHi: '#824c62',
    eye: '#d48d1c',
    chestMain: '#59162e',
    chestHi: '#872447',
    chestTrim: '#f0e6d2',
    bodyStyle: 'apron',
    sleeveMain: '#f0e6d2',
    sleeveHi: '#fcf5e8',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'bob',
    headgear: 'none',
  },
  fisherman_angler: {
    hair: '#2a4b69',
    hairHi: '#427099',
    eye: '#3a6e94',
    chestMain: '#694735',
    chestHi: '#91634b',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#506078',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  miller_maiden_female: {
    hair: '#dda259',
    hairHi: '#f5c27a',
    eye: '#295480',
    chestMain: '#a3242e',
    chestHi: '#d13844',
    chestTrim: '#ede3cf',
    bodyStyle: 'apron',
    sleeveMain: '#ede3cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  ashen_warlock_male: {
    hair: '#25294a',
    hairHi: '#42497d',
    eye: '#e6a535',
    chestMain: '#471928',
    chestHi: '#702940',
    chestTrim: '#cfa16b',
    bodyStyle: 'robe',
    sleeveMain: '#282635',
    forearmColor: 'skin',
    gloveColor: '#262129',
    hairStyle: 'short',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: '#1f1b2b',
    cloakHi: '#3d3452',
  },
  fisher_maiden_female: {
    hair: '#528a92',
    hairHi: '#75b5bd',
    eye: '#215487',
    chestMain: '#2b4766',
    chestHi: '#426b96',
    chestTrim: '#ebe6dc',
    bodyStyle: 'apron',
    sleeveMain: '#ebe6dc',
    sleeveHi: '#faf7f0',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  dwarf_smith_female: {
    hair: '#ca5825',
    hairHi: '#e87943',
    eye: '#703d1f',
    chestMain: '#4a3235',
    chestHi: '#754e53',
    chestTrim: '#cfa16b',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'goggles',
    headgearMain: '#4a3022',
    headgearHi: '#8ac7db',
    headgearTrim: '#cfa16b',
    pauldrons: { main: '#69666e', hi: '#a39fa8' },
  },
  ostler_rider_female: {
    hair: '#6c4233',
    hairHi: '#965e4b',
    eye: '#5ca33e',
    chestMain: '#8f5938',
    chestHi: '#ba784e',
    chestTrim: '#ebe2cf',
    bodyStyle: 'apron',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'ponytail',
    headgear: 'none',
  },
  carpenter_maiden_female: {
    hair: '#dcaa65',
    hairHi: '#f5cb89',
    eye: '#694127',
    chestMain: '#4a5c2c',
    chestHi: '#6b8541',
    chestTrim: '#f0eadb',
    bodyStyle: 'apron',
    sleeveMain: '#f0eadb',
    sleeveHi: '#fcf7eb',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'bob',
    headgear: 'none',
  },
  tanner_seamstress_female: {
    hair: '#462e49',
    hairHi: '#6b4970',
    eye: '#71389e',
    chestMain: '#5e1f2c',
    chestHi: '#8a3244',
    chestTrim: '#ece4d4',
    bodyStyle: 'apron',
    sleeveMain: '#ece4d4',
    sleeveHi: '#faf5ea',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'none',
  },
  elf_steward_female: {
    hair: '#e8bf9e',
    hairHi: '#fae0c8',
    eye: '#377d87',
    chestMain: '#193b8a',
    chestHi: '#2c5bb8',
    chestTrim: '#cfa14b',
    bodyStyle: 'robe',
    sleeveMain: '#193b8a',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'elf_circlet',
    headgearMain: '#cfa14b',
    headgearHi: '#fff4d6',
    headgearTrim: '#f5d47a',
    elfEars: true,
  },
  farmer_harvester_male: {
    hair: '#c57a3c',
    hairHi: '#e69b57',
    eye: '#2b6b32',
    chestMain: '#5e6b38',
    chestHi: '#819150',
    chestTrim: '#e6dfd0',
    bodyStyle: 'overalls',
    sleeveMain: '#e6dfd0',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  butcher_maiden_female: {
    hair: '#e092a6',
    hairHi: '#f5b8c7',
    eye: '#8f2431',
    chestMain: '#4a2b36',
    chestHi: '#734454',
    chestTrim: '#f2ece4',
    bodyStyle: 'apron',
    sleeveMain: '#f2ece4',
    sleeveHi: '#ffffff',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'ponytail',
    headgear: 'none',
  },
  brewmaster_male: {
    hair: '#1d1e36',
    hairHi: '#393b63',
    eye: '#4f3528',
    chestMain: '#521520',
    chestHi: '#7d2434',
    chestTrim: '#ebe4d5',
    bodyStyle: 'doublet',
    sleeveMain: '#ebe4d5',
    sleeveHi: '#faf5ea',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
  },
  ashborn_lady_female: {
    hair: '#dcd4e0',
    hairHi: '#f7f2fa',
    eye: '#e3cc54',
    chestMain: '#5c1946',
    chestHi: '#8a296a',
    chestTrim: '#f7d66d',
    bodyStyle: 'robe',
    sleeveMain: '#ece6f0',
    sleeveHi: '#faf7fc',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
  },
  dwarf_artisan_female: {
    hair: '#dda962',
    hairHi: '#f7ca83',
    eye: '#2c786e',
    chestMain: '#1d447d',
    chestHi: '#3266b3',
    chestTrim: '#ece4d3',
    bodyStyle: 'apron',
    sleeveMain: '#ece4d3',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'braid',
    headgear: 'none',
  },
  veteran_farmer_man: {
    hair: '#463d36',
    hairHi: '#786e66',
    eye: '#c88a3e',
    chestMain: '#6e6e4e',
    chestHi: '#929269',
    chestTrim: '#593b24',
    bodyStyle: 'tunic',
    sleeveMain: '#6e6e4e',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'ponytail',
    headgear: 'none',
  },
  elegant_smith_lady: {
    hair: '#212026',
    hairHi: '#42404d',
    eye: '#9268b2',
    chestMain: '#3d152b',
    chestHi: '#632547',
    chestTrim: '#f7d66d',
    bodyStyle: 'doublet',
    sleeveMain: '#f0eadb',
    sleeveHi: '#fcf7eb',
    forearmColor: '#4f3a2e',
    forearmHi: '#735645',
    gloveColor: '#3d2c22',
    hairStyle: 'braid',
    headgear: 'none',
  },
  intimidating_broker_male: {
    hair: '#282b32',
    hairHi: '#484e5c',
    eye: '#af4c4f',
    chestMain: '#242529',
    chestHi: '#43454d',
    chestTrim: '#8c1d28',
    bodyStyle: 'doublet',
    sleeveMain: '#242529',
    forearmColor: 'skin',
    gloveColor: '#242529',
    hairStyle: 'short',
    headgear: 'none',
    cloakColor: '#1f2024',
    cloakHi: '#3b3d45',
  },
  veteran_captain_female: {
    hair: '#9298a4',
    hairHi: '#c0c7d4',
    eye: '#708fa6',
    chestMain: '#363d5c',
    chestHi: '#535e8c',
    chestTrim: '#cfa16b',
    bodyStyle: 'plate',
    sleeveMain: '#363d5c',
    forearmColor: '#555b69',
    forearmHi: '#8e97ab',
    gloveColor: '#2e3342',
    hairStyle: 'bob',
    headgear: 'none',
    pauldrons: { main: '#555b69', hi: '#8e97ab' },
    cloakColor: '#252b42',
    cloakHi: '#3e476b',
  },
  eccentric_herbalist_female: {
    hair: '#6aa38f',
    hairHi: '#93ccb7',
    eye: '#53b76f',
    chestMain: '#3d6934',
    chestHi: '#5c964f',
    chestTrim: '#b87628',
    bodyStyle: 'leather',
    sleeveMain: '#efe7d4',
    sleeveHi: '#fcf6e8',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'bob',
    headgear: 'none',
  },
  modest_noble_lady: {
    hair: '#c6915f',
    hairHi: '#e6b17e',
    eye: '#a68249',
    chestMain: '#68222d',
    chestHi: '#963746',
    chestTrim: '#d9cfc2',
    bodyStyle: 'robe',
    sleeveMain: '#68222d',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'traveler_hood',
    headgearMain: '#d9cfc2',
    headgearHi: '#f0ebe1',
    headgearTrim: '#b39a7d',
  },
  frost_ashborn_miller_female: {
    hair: '#e4e5eb',
    hairHi: '#ffffff',
    eye: '#d99826',
    chestMain: '#d4c3b0',
    chestHi: '#ede1d2',
    chestTrim: '#8a6b52',
    bodyStyle: 'leather',
    sleeveMain: '#d4c3b0',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'bob',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
  },
  frost_human_miller_male: {
    hair: '#736862',
    hairHi: '#b2a7a1',
    eye: '#8194a2',
    chestMain: '#526066',
    chestHi: '#73858c',
    chestTrim: '#cfa16b',
    bodyStyle: 'leather',
    sleeveMain: '#526066',
    forearmColor: 'skin',
    gloveColor: '#3d3028',
    hairStyle: 'short',
    headgear: 'none',
  },
  frost_ashborn_acolyte_female: {
    hair: '#534873',
    hairHi: '#7c6da6',
    eye: '#d9beeb',
    chestMain: '#381e3d',
    chestHi: '#5c3363',
    chestTrim: '#dcdce8',
    bodyStyle: 'robe',
    sleeveMain: '#381e3d',
    forearmColor: 'skin',
    gloveColor: '#281833',
    hairStyle: 'braid',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: '#1a1636',
    cloakHi: '#332b63',
  },
  frost_human_angler_male: {
    hair: '#c6a57c',
    hairHi: '#e6c69c',
    eye: '#b08f5a',
    chestMain: '#2b4a4d',
    chestHi: '#436e73',
    chestTrim: '#e0d6c2',
    bodyStyle: 'leather',
    sleeveMain: '#2b4a4d',
    forearmColor: 'skin',
    gloveColor: '#3b2b20',
    hairStyle: 'short',
    headgear: 'none',
  },
  skeleton_shaman_female: {
    hair: '#304a4d',
    hairHi: '#4f767a',
    eye: '#22fcae',
    chestMain: '#1f4d4d',
    chestHi: '#347373',
    chestTrim: '#e6dfd1',
    bodyStyle: 'robe',
    sleeveMain: '#1f4d4d',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'long',
    headgear: 'acolyte_hood',
    headgearMain: '#2b6769',
    headgearHi: '#4b8f91',
    headgearTrim: '#22fcae',
  },
  suncrest_elf_butcher_female: {
    hair: '#d0723c',
    hairHi: '#eb9460',
    eye: '#31b464',
    chestMain: '#651c2f',
    chestHi: '#942e48',
    chestTrim: '#e8dec8',
    bodyStyle: 'tunic',
    sleeveMain: '#651c2f',
    forearmColor: 'skin',
    gloveColor: 'skin',
    hairStyle: 'short',
    headgear: 'none',
    elfEars: true,
  },
  oak_guard_halberdier_m: {
    hair: '#ac5b37',
    hairHi: '#d47c52',
    eye: '#a86e24',
    chestMain: '#2c2a39',
    chestHi: '#4a4761',
    chestTrim: '#cfa16b',
    bodyStyle: 'tabard',
    sleeveMain: '#5a606b',
    forearmColor: '#828b96',
    gloveColor: '#3d3633',
    hairStyle: 'short',
    headgear: 'none',
    pauldrons: { main: '#828b96', hi: '#c2cbd6' },
  },
  oak_guard_watchman_m: {
    hair: '#c26c37',
    hairHi: '#e38d54',
    eye: '#cf8b28',
    chestMain: '#5c4636',
    chestHi: '#856650',
    chestTrim: '#cfa16b',
    bodyStyle: 'plate',
    sleeveMain: '#5e1f23',
    forearmColor: '#5c4636',
    gloveColor: '#3d2b20',
    hairStyle: 'short',
    headgear: 'none',
    pauldrons: { main: '#7a6148', hi: '#a88968' },
  },
  oak_guard_pikeman_m: {
    hair: '#96adb8',
    hairHi: '#c8dbe3',
    eye: '#2d9c93',
    chestMain: '#246648',
    chestHi: '#3d946c',
    chestTrim: '#dce2eb',
    bodyStyle: 'plate',
    sleeveMain: '#246648',
    forearmColor: '#8c969e',
    gloveColor: '#2c3d35',
    hairStyle: 'long',
    headgear: 'none',
    cloakColor: '#194732',
    cloakHi: '#2d7052',
    pauldrons: { main: '#8c969e', hi: '#c7d2db' },
    elfEars: true,
  },
  oak_guard_bowyer_f: {
    hair: '#313651',
    hairHi: '#4a527d',
    eye: '#1cad56',
    chestMain: '#30482c',
    chestHi: '#4c8546',
    chestTrim: '#ebe2cf',
    bodyStyle: 'leather',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: '#3b2b1e',
    hairStyle: 'ponytail',
    headgear: 'none',
    quiver: true,
    elfEars: true,
  },
  oak_guard_fletcher_m: {
    hair: '#28292d',
    hairHi: '#424754',
    eye: '#f2b138',
    chestMain: '#282529',
    chestHi: '#47424a',
    chestTrim: '#a83333',
    bodyStyle: 'leather',
    sleeveMain: '#282529',
    forearmColor: 'skin',
    gloveColor: '#262129',
    hairStyle: 'short',
    headgear: 'ashborn_horns',
    headgearMain: '#262129',
    headgearHi: '#574e63',
    horns: true,
    cloakColor: '#1d1c24',
    cloakHi: '#393745',
    quiver: true,
  },
  oak_guard_watcher_f: {
    hair: '#7c483b',
    hairHi: '#a36152',
    eye: '#bf9834',
    chestMain: '#1b243b',
    chestHi: '#33446e',
    chestTrim: '#ebe2cf',
    bodyStyle: 'leather',
    sleeveMain: '#ebe2cf',
    sleeveHi: '#faf4e6',
    forearmColor: 'skin',
    gloveColor: '#382a1e',
    hairStyle: 'braid',
    headgear: 'none',
    cloakColor: '#244794',
    cloakHi: '#3d6cc9',
    quiver: true,
  },
};

function rgbToHex(rgb: readonly [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function resolveColorRef(color: string | undefined, skinHex: string, fallback: string): string {
  if (!color) return fallback;
  return color === 'skin' ? skinHex : color;
}

/**
 * Builds an NPC paper doll whose hair, skin tone, eyes, hairstyle, beard, headgear,
 * sleeves, forearms, and torso attire harmonize directly with the character's unique anime portrait illustration.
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
  const skinHi = shadeColor(skinHex, 16);
  const hairStyle = profile.hairStyle ?? baseSpec.hairStyle;
  const hasBeard = baseSpec.gender !== 'female' && Boolean(portrait.landmarks.hasBeard);
  const chestMain = profile.chestMain;
  const chestHi = profile.chestHi;
  const sleeveMain = resolveColorRef(profile.sleeveMain, skinHex, shadeColor(chestMain, -10));
  const sleeveHi = profile.sleeveHi ?? shadeColor(sleeveMain, 16);
  const forearmColor = resolveColorRef(profile.forearmColor, skinHex, baseSpec.forearmColor);
  const forearmHi = profile.forearmColor === 'skin' ? skinHi : (profile.forearmHi ?? shadeColor(forearmColor, 16));
  const gloveColor = resolveColorRef(profile.gloveColor, skinHex, baseSpec.gloveColor);

  return {
    ...baseSpec,
    creatureForm: profile.humanoidForm ? undefined : baseSpec.creatureForm,
    skin: skinHex,
    skinShadow: shadeColor(skinHex, -26),
    skinHi,
    hair: profile.hair,
    hairHi: profile.hairHi,
    eye: profile.eye,
    hairStyle,
    hairRibbon: profile.hairRibbon ?? baseSpec.hairRibbon,
    headgear: profile.headgear ?? 'none',
    headgearMain: profile.headgearMain ?? baseSpec.headgearMain,
    headgearHi: profile.headgearHi ?? baseSpec.headgearHi,
    headgearTrim: profile.headgearTrim ?? baseSpec.headgearTrim,
    horns: profile.horns ?? baseSpec.horns,
    elfEars: profile.elfEars ?? baseSpec.elfEars,
    quiver: profile.quiver ?? baseSpec.quiver,
    beard: hasBeard ? profile.hair : undefined,
    beardHi: hasBeard ? profile.hairHi : undefined,
    cloakColor: profile.cloakColor === null ? undefined : profile.cloakColor,
    cloakHi: profile.cloakHi === null ? undefined : (profile.cloakHi ?? undefined),
    pauldrons: profile.pauldrons === null ? undefined : profile.pauldrons,
    bodyStyle: profile.bodyStyle ?? baseSpec.bodyStyle,
    chestMain,
    chestHi,
    chestShadow: shadeColor(chestMain, -28),
    chestTrim: profile.chestTrim ?? baseSpec.chestTrim,
    sleeveMain,
    sleeveHi,
    forearmColor,
    forearmHi,
    gloveColor,
    pantsMain: profile.pantsMain ?? baseSpec.pantsMain,
    pantsHi: profile.pantsHi ?? baseSpec.pantsHi,
    skirtHem: profile.skirtHem ?? baseSpec.skirtHem,
  };
}

/**
 * Builds the hero's pixel paper doll synchronized with their exact anime portrait base
 * (for HUD/Equip/Title/Overworld/Co-op), while preserving Pixel Studio customizations and equipped armor.
 */
export function buildPortraitAlignedHeroPaperDollSpec(params: {
  id?: string;
  name?: string;
  heroGrid: PixelGrid16;
  race?: RaceId;
  gender?: CharacterGender;
  portraitBaseId?: AnimePortraitBaseId;
  armorSprites?: Parameters<typeof buildHeroPaperDollSpec>[0]['armorSprites'];
  armorDefs?: Parameters<typeof buildHeroPaperDollSpec>[0]['armorDefs'];
}): PaperDollSpec {
  const race: RaceId = params.race ?? 'human';
  const gender: CharacterGender = params.gender ?? 'male';

  if (race === 'wolf' || race === 'bear' || race === 'deer' || race === 'crow') {
    return buildHeroPaperDollSpec({
      heroGrid: params.heroGrid,
      race,
      gender,
      armorSprites: params.armorSprites,
      armorDefs: params.armorDefs,
    });
  }

  let baseId: AnimePortraitBaseId;
  if (params.portraitBaseId) {
    baseId = params.portraitBaseId;
  } else if (params.id !== undefined) {
    baseId = resolveAnimePortraitSpec({
      id: params.id,
      name: params.name || 'Hero',
      spriteKey: 'hero',
      race,
      gender,
      isPlayerHero: true,
    }).baseId;
  } else if (race === 'human' && gender === 'male') {
    baseId = 'hero_male';
  } else {
    const pool = getPortraitPoolForNpcTraits(race, gender);
    baseId = pool[0] ?? 'hero_male';
  }

  const profile = PORTRAIT_PAPERDOLL_PROFILES[baseId];
  const landmarks = ANIME_BASE_LANDMARKS[baseId];
  if (!profile || !landmarks) {
    return buildHeroPaperDollSpec(params);
  }

  const skinHex = rgbToHex(landmarks.skinRgb);
  const skinHi = shadeColor(skinHex, 16);
  const chestMain = profile.chestMain;
  const sleeveMain = resolveColorRef(profile.sleeveMain, skinHex, shadeColor(chestMain, -10));
  const forearmColor = resolveColorRef(profile.forearmColor, skinHex, skinHex);

  const portraitOverride: HeroPortraitOverride = {
    skin: skinHex,
    eye: profile.eye,
    hair: profile.hair,
    hairHi: profile.hairHi,
    hairStyle: profile.hairStyle,
    hairRibbon: profile.hairRibbon,
    headgear: profile.headgear ?? 'none',
    headgearMain: profile.headgearMain,
    headgearHi: profile.headgearHi,
    headgearTrim: profile.headgearTrim,
    bodyStyle: profile.bodyStyle,
    chestMain,
    chestHi: profile.chestHi,
    chestTrim: profile.chestTrim,
    sleeveMain,
    sleeveHi: profile.sleeveHi ?? shadeColor(sleeveMain, 16),
    forearmColor,
    forearmHi: profile.forearmColor === 'skin' ? skinHi : (profile.forearmHi ?? shadeColor(forearmColor, 16)),
    gloveColor: profile.gloveColor ? resolveColorRef(profile.gloveColor, skinHex, '#2b2420') : undefined,
    pantsMain: profile.pantsMain,
    pantsHi: profile.pantsHi,
    cloakColor: profile.cloakColor === undefined ? null : profile.cloakColor,
    cloakHi: profile.cloakHi === undefined ? null : profile.cloakHi,
    pauldrons: profile.pauldrons === undefined ? null : profile.pauldrons,
    horns: profile.horns,
    elfEars: profile.elfEars,
    beard: gender !== 'female' ? Boolean(landmarks.hasBeard) : false,
    quiver: profile.quiver,
    skirtHem: profile.skirtHem,
    humanoidForm: profile.humanoidForm,
  };

  return buildHeroPaperDollSpec({
    heroGrid: params.heroGrid,
    race,
    gender,
    portraitOverride,
    armorSprites: params.armorSprites,
    armorDefs: params.armorDefs,
  });
}
