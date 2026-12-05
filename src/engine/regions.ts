import { RegionId } from '../types/game';

export type RegionClimate = 'temperate' | 'frigid' | 'humid' | 'highland' | 'volcanic';

export interface RegionBounds {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
}

export interface RegionSettlementSpec {
  name: string;
  tx: number;
  ty: number;
  kind: 'guild_citadel' | 'outpost' | 'marsh_haven';
  waterfront?: boolean;
  subtitle: string;
}

export interface RegionLandmarkSpec {
  name: string;
  tx: number;
  ty: number;
  kind: 'quarry' | 'keep' | 'crypt' | 'lumber_camp' | 'coven' | 'hearth';
}

export interface RegionGateDef {
  id: string;
  tx: number;
  ty: number;
  targetRegionId: RegionId;
  targetGateId: string;
  label: string;
  cardinal: 'N' | 'S' | 'E' | 'W';
}

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  climate: RegionClimate;
  dangerTier: number;
  baseTempOffset: number;
  snowAffinity: number; // 0 = rare outside Frost Gale, 1 = evergreen alpine snowpack
  bounds: RegionBounds;
  defaultSpawn: { tx: number; ty: number };
  mapCoords: { x: number; y: number }; // percentage coords on the World Atlas (0..100)
  bannerAccent: string;
  lore: string;
  highlights: string[];
  signatureTrees: string[];
  signatureFlora: string[];
  settlements: RegionSettlementSpec[];
  landmarks: RegionLandmarkSpec[];
  gates: RegionGateDef[];
}

export const REGION_ORDER: RegionId[] = [
  'heartlands',
  'frostfang_reach',
  'thornmire_fen',
  'suncrest_highlands',
  'ashen_marches',
];

export const REGION_DEFS: Record<RegionId, RegionDef> = {
  heartlands: {
    id: 'heartlands',
    name: 'Ashen Heartlands',
    subtitle: 'Old Crown Shire & Hearth Sanctuary',
    climate: 'temperate',
    dangerTier: 1,
    baseTempOffset: 0,
    snowAffinity: 0.25,
    bounds: { minTx: -32, maxTx: 191, minTy: -32, maxTy: 191 },
    defaultSpawn: { tx: 48, ty: 51 },
    mapCoords: { x: 50, y: 50 },
    bannerAccent: '#d49a45',
    lore:
      'Once the granary of the Crown before the Pale Sundering, the Heartlands remain a patchwork of wildflower pastures, timbered glades, and stone causeways guarded by Hearthwardens.',
    highlights: [
      'Oakhaven Guildhall',
      'Grimford Crossing',
      'Briarbrook Mill',
      'Hearth Sanctuary',
      'Ashcrag Quarry',
      'Sunken Crypt',
    ],
    signatureTrees: ['Oak', 'Silver Birch', 'Wild Apple', 'Gloom Pine'],
    signatureFlora: ['Sunleaf', 'Wild Berries', 'Shadow Herb', 'Chamomile'],
    settlements: [
      {
        name: 'Oakhaven Guildhall',
        tx: 12,
        ty: 20,
        kind: 'guild_citadel',
        waterfront: true,
        subtitle: 'Royal Charter Citadel & River Wharf',
      },
      {
        name: 'Grimford Crossing',
        tx: 104,
        ty: 84,
        kind: 'outpost',
        subtitle: 'Eastern Caravan Toll & Timber Market',
      },
      {
        name: 'Briarbrook Mill',
        tx: 52,
        ty: 136,
        kind: 'outpost',
        subtitle: 'Southern Grain Mill & Orchard Ward',
      },
    ],
    landmarks: [
      { name: 'Hearth Sanctuary', tx: 48, ty: 48, kind: 'hearth' },
      { name: 'Hearthwood Camp', tx: 41, ty: 60, kind: 'lumber_camp' },
      { name: 'Ashcrag Quarry', tx: 66, ty: 33, kind: 'quarry' },
      { name: 'Sunken Crypt', tx: 28, ty: 66, kind: 'crypt' },
      { name: 'Cinderbarrow Keep', tx: 84, ty: 18, kind: 'keep' },
    ],
    gates: [
      {
        id: 'heart_north_gate',
        tx: 48,
        ty: -20,
        targetRegionId: 'frostfang_reach',
        targetGateId: 'frost_south_gate',
        label: 'Frostfang Pass (North)',
        cardinal: 'N',
      },
      {
        id: 'heart_south_gate',
        tx: 48,
        ty: 180,
        targetRegionId: 'thornmire_fen',
        targetGateId: 'fen_north_gate',
        label: 'Thornmire Causeway (South)',
        cardinal: 'S',
      },
      {
        id: 'heart_east_gate',
        tx: 180,
        ty: 48,
        targetRegionId: 'suncrest_highlands',
        targetGateId: 'sun_west_gate',
        label: 'Suncrest Way (East)',
        cardinal: 'E',
      },
      {
        id: 'heart_west_gate',
        tx: -20,
        ty: 48,
        targetRegionId: 'ashen_marches',
        targetGateId: 'ash_east_gate',
        label: 'Ashgate Breach (West)',
        cardinal: 'W',
      },
    ],
  },

  frostfang_reach: {
    id: 'frostfang_reach',
    name: 'Frostfang Reach',
    subtitle: 'Glacial Peaks & Iron-Dwarf Holds',
    climate: 'frigid',
    dangerTier: 3,
    baseTempOffset: -14,
    snowAffinity: 0.92,
    bounds: { minTx: 0, maxTx: 207, minTy: 0, maxTy: 207 },
    defaultSpawn: { tx: 104, ty: 176 },
    mapCoords: { x: 50, y: 16 },
    bannerAccent: '#78b8de',
    lore:
      'High beneath howling glaciers, silver-veined crags and ancient frost cedars shelter fortified stone holds. Deep snowdrifts blanket the passes until roaring forges or spring thaws reclaim the slate.',
    highlights: [
      'Frostwatch Bastion',
      'Kraghammer Hold',
      "Skald's Haven",
      'Wyrmfrost Mine',
      'Glacier Ossuary',
    ],
    signatureTrees: ['Frost Cedar', 'Gloom Pine', 'Silver Birch'],
    signatureFlora: ['Frostbloom', 'Juniper Berry', 'Glowcap Mushroom'],
    settlements: [
      {
        name: 'Frostwatch Bastion',
        tx: 104,
        ty: 124,
        kind: 'guild_citadel',
        subtitle: 'Northern Shield-Wall Citadel',
      },
      {
        name: 'Kraghammer Hold',
        tx: 48,
        ty: 68,
        kind: 'outpost',
        subtitle: 'Smelter Forge & Silver Assay',
      },
      {
        name: "Skald's Haven",
        tx: 158,
        ty: 96,
        kind: 'marsh_haven',
        waterfront: true,
        subtitle: 'Ice-Water Pier & Salted Provisions',
      },
    ],
    landmarks: [
      { name: 'Wyrmfrost Mine', tx: 66, ty: 142, kind: 'quarry' },
      { name: 'Glacier Ossuary', tx: 146, ty: 44, kind: 'crypt' },
      { name: 'Rimestone Keep', tx: 36, ty: 156, kind: 'keep' },
      { name: 'Rimewood Yard', tx: 124, ty: 148, kind: 'lumber_camp' },
    ],
    gates: [
      {
        id: 'frost_south_gate',
        tx: 104,
        ty: 196,
        targetRegionId: 'heartlands',
        targetGateId: 'heart_north_gate',
        label: 'Ashen Heartlands (South)',
        cardinal: 'S',
      },
      {
        id: 'frost_east_gate',
        tx: 196,
        ty: 104,
        targetRegionId: 'suncrest_highlands',
        targetGateId: 'sun_north_gate',
        label: 'Suncrest Highroad (East)',
        cardinal: 'E',
      },
    ],
  },

  thornmire_fen: {
    id: 'thornmire_fen',
    name: 'Thornmire Fen',
    subtitle: 'Drowned Abbeys & Cypress Bayous',
    climate: 'humid',
    dangerTier: 2,
    baseTempOffset: 2,
    snowAffinity: 0.14,
    bounds: { minTx: 0, maxTx: 207, minTy: 0, maxTy: 207 },
    defaultSpawn: { tx: 104, ty: 28 },
    mapCoords: { x: 50, y: 84 },
    bannerAccent: '#63b888',
    lore:
      'Root-knotted cypresses and weeping willows brood over lantern-lit causeways. Monastic apothecaries distill rare lotus elixirs here while bog-iron prospectors dredge sunken peat beds.',
    highlights: [
      'Mirewatch Abbey',
      'Reedport Landing',
      'Bogiron Dredge',
      'Sunken Reliquary',
      'Duskwatch Coven',
    ],
    signatureTrees: ['Fen Cypress', 'Marsh Willow', 'Ironwood'],
    signatureFlora: ['Bog Lotus', 'Mire Mushroom', 'Shadow Herb'],
    settlements: [
      {
        name: 'Mirewatch Abbey',
        tx: 104,
        ty: 76,
        kind: 'marsh_haven',
        waterfront: true,
        subtitle: 'Cloistered Apothecary & Herb Wharf',
      },
      {
        name: 'Reedport Landing',
        tx: 156,
        ty: 138,
        kind: 'outpost',
        waterfront: true,
        subtitle: 'Ferry Pier & Reed-Thatch Market',
      },
    ],
    landmarks: [
      { name: 'Bogiron Dredge', tx: 46, ty: 108, kind: 'quarry' },
      { name: 'Sunken Reliquary', tx: 62, ty: 162, kind: 'crypt' },
      { name: 'Duskwatch Coven', tx: 148, ty: 54, kind: 'coven' },
      { name: 'Cypress Dockyard', tx: 88, ty: 148, kind: 'lumber_camp' },
    ],
    gates: [
      {
        id: 'fen_north_gate',
        tx: 104,
        ty: 12,
        targetRegionId: 'heartlands',
        targetGateId: 'heart_south_gate',
        label: 'Ashen Heartlands (North)',
        cardinal: 'N',
      },
      {
        id: 'fen_west_gate',
        tx: 12,
        ty: 104,
        targetRegionId: 'ashen_marches',
        targetGateId: 'ash_south_gate',
        label: 'Ashen Marches (West)',
        cardinal: 'W',
      },
    ],
  },

  suncrest_highlands: {
    id: 'suncrest_highlands',
    name: 'Suncrest Highlands',
    subtitle: 'Limestone Terraces & Autumn Orchards',
    climate: 'highland',
    dangerTier: 2,
    baseTempOffset: 4,
    snowAffinity: 0.3,
    bounds: { minTx: 0, maxTx: 207, minTy: 0, maxTy: 207 },
    defaultSpawn: { tx: 28, ty: 104 },
    mapCoords: { x: 84, y: 50 },
    bannerAccent: '#e2a84b',
    lore:
      'Sun-warmed limestone ridges rise above copper maple groves and wild apple orchards. Royal saffron traders converge along terraced caravan roads between Highcrown Citadel and Sunpier.',
    highlights: [
      'Highcrown Citadel',
      'Ambervale Orchards',
      'Sunpier Ferry',
      'Goldvein Quarry',
      'Sunspire Vault',
    ],
    signatureTrees: ['Red Maple', 'Wild Apple', 'Silver Birch', 'Oak'],
    signatureFlora: ['Saffron Crocus', 'Sunleaf', 'Wild Berries'],
    settlements: [
      {
        name: 'Highcrown Citadel',
        tx: 112,
        ty: 92,
        kind: 'guild_citadel',
        subtitle: 'Limestone Acropolis & Guild Treasury',
      },
      {
        name: 'Ambervale Orchards',
        tx: 58,
        ty: 148,
        kind: 'outpost',
        subtitle: 'Cider Press & Bakery Hamlet',
      },
      {
        name: 'Sunpier Ferry',
        tx: 162,
        ty: 146,
        kind: 'marsh_haven',
        waterfront: true,
        subtitle: 'Terrace Riverport & Saffron Customs',
      },
    ],
    landmarks: [
      { name: 'Goldvein Quarry', tx: 148, ty: 48, kind: 'quarry' },
      { name: 'Sunspire Vault', tx: 66, ty: 52, kind: 'crypt' },
      { name: 'Crestwatch Keep', tx: 168, ty: 88, kind: 'keep' },
      { name: 'Maplewright Yard', tx: 88, ty: 164, kind: 'lumber_camp' },
    ],
    gates: [
      {
        id: 'sun_west_gate',
        tx: 12,
        ty: 104,
        targetRegionId: 'heartlands',
        targetGateId: 'heart_east_gate',
        label: 'Ashen Heartlands (West)',
        cardinal: 'W',
      },
      {
        id: 'sun_north_gate',
        tx: 104,
        ty: 12,
        targetRegionId: 'frostfang_reach',
        targetGateId: 'frost_east_gate',
        label: 'Frostfang Reach (North)',
        cardinal: 'N',
      },
    ],
  },

  ashen_marches: {
    id: 'ashen_marches',
    name: 'The Ashen Marches',
    subtitle: 'Basalt Wastes & Cinder Sanctuaries',
    climate: 'volcanic',
    dangerTier: 4,
    baseTempOffset: 6,
    snowAffinity: 0.05,
    bounds: { minTx: 0, maxTx: 207, minTy: 0, maxTy: 207 },
    defaultSpawn: { tx: 178, ty: 104 },
    mapCoords: { x: 16, y: 50 },
    bannerAccent: '#d96243',
    lore:
      'Scarred by the Sundering, basalt columns and charred ironwood thickets shelter vast runestone seams. Only seasoned knights and ember-alchemists brave these wastes beyond Cinderkeep.',
    highlights: [
      'Cinderkeep Sanctuary',
      'Vespera Redoubt',
      'Obsidian Rift',
      'Nocturne Spire',
      'Emberhold Keep',
    ],
    signatureTrees: ['Charred Oak', 'Ironwood', 'Gloom Pine'],
    signatureFlora: ['Ember Fern', 'Blood Thistle', 'Glowcap Mushroom'],
    settlements: [
      {
        name: 'Cinderkeep Sanctuary',
        tx: 126,
        ty: 104,
        kind: 'guild_citadel',
        subtitle: 'Basalt Bulwark & Runesteel Foundry',
      },
      {
        name: 'Vespera Redoubt',
        tx: 56,
        ty: 146,
        kind: 'outpost',
        subtitle: 'Western Vigil & Alchemical Outpost',
      },
    ],
    landmarks: [
      { name: 'Obsidian Rift', tx: 46, ty: 56, kind: 'quarry' },
      { name: 'Nocturne Spire', tx: 96, ty: 44, kind: 'crypt' },
      { name: 'Emberhold Keep', tx: 148, ty: 162, kind: 'keep' },
      { name: 'Ashcoven Altar', tx: 38, ty: 104, kind: 'coven' },
    ],
    gates: [
      {
        id: 'ash_east_gate',
        tx: 196,
        ty: 104,
        targetRegionId: 'heartlands',
        targetGateId: 'heart_west_gate',
        label: 'Ashen Heartlands (East)',
        cardinal: 'E',
      },
      {
        id: 'ash_south_gate',
        tx: 104,
        ty: 196,
        targetRegionId: 'thornmire_fen',
        targetGateId: 'fen_west_gate',
        label: 'Thornmire Fen (South)',
        cardinal: 'S',
      },
    ],
  },
};

export function getRegionDef(regionId?: RegionId): RegionDef {
  if (regionId && REGION_DEFS[regionId]) {
    return REGION_DEFS[regionId];
  }
  return REGION_DEFS.heartlands;
}

export function getRegionBounds(regionId?: RegionId): RegionBounds {
  return getRegionDef(regionId).bounds;
}

export function isInsideRegionBounds(tx: number, ty: number, regionId?: RegionId, margin = 0): boolean {
  const b = getRegionBounds(regionId);
  return (
    tx >= b.minTx + margin &&
    tx <= b.maxTx - margin &&
    ty >= b.minTy + margin &&
    ty <= b.maxTy - margin
  );
}

export function clampToRegionBounds(tx: number, ty: number, regionId?: RegionId, margin = 2): { tx: number; ty: number } {
  const b = getRegionBounds(regionId);
  return {
    tx: Math.max(b.minTx + margin, Math.min(b.maxTx - margin, tx)),
    ty: Math.max(b.minTy + margin, Math.min(b.maxTy - margin, ty)),
  };
}
