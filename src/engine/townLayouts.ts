import { RegionId, TileType, TownInfo } from '../types/game';

export type TownBuildingKind =
  | 'hall'
  | 'smithy'
  | 'millhouse'
  | 'cottage'
  | 'sawmill'
  | 'tannery'
  | 'storehouse'
  | 'apothecary'
  | 'butchery'
  | 'fishery'
  | 'tavern'
  | 'brewery';

export type TownLayoutArchetype =
  | 'classic_citadel'
  | 'caravan_boulevard'
  | 'mill_hamlet'
  | 'shieldwall_bastion'
  | 'forge_terrace'
  | 'northern_wharf'
  | 'abbey_cloister'
  | 'reed_landing'
  | 'acropolis_citadel'
  | 'orchard_vale'
  | 'sunpier_crescent'
  | 'cinder_bastion'
  | 'vespera_redoubt';

export interface TownBuildingSpec {
  kind: Exclude<TownBuildingKind, 'fishery'>;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  doorFace: 'south' | 'north';
  wallStyle: 'stone' | 'civic' | 'cottage' | 'tavern';
  signTitle?: string;
  signProf?: string;
  facadeProps?: Array<{ offsetFromDoor: number; tile: TileType; hp?: number }>;
}

export interface TownYardRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  gateFace: 'north' | 'south';
}

export interface TownGardenPatch {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind: 'wildflower' | 'grove' | 'herb_cloister' | 'brazier_court';
}

export interface TownLayoutPlan {
  archetype: TownLayoutArchetype;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  chamfer: { nw: number; ne: number; sw: number; se: number };
  gates: {
    northX: number;
    southX: number;
    westY: number;
    eastY: number;
  };
  plaza: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    style: 'square' | 'boulevard' | 'cloister' | 'hearth_ring' | 'wharf' | 'terrace';
    focal: 'guild_board' | 'campfire' | 'well' | 'lantern_garden';
  };
  buildings: TownBuildingSpec[];
  farm: TownYardRect;
  pen: TownYardRect;
  stables: TownYardRect;
  apiary: TownYardRect;
  hunter: { x: number; y: number };
  gardens: TownGardenPatch[];
  extraLanes: Array<[number, number, number, number]>;
}

export interface StampedBuildingDoor {
  kind: TownBuildingKind;
  doorTx: number;
  doorTy: number;
  outsideTx: number;
  outsideTy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface TownFootprintMeta {
  townName: string;
  archetype: TownLayoutArchetype;
  cx: number;
  cy: number;
  minWx: number;
  maxWx: number;
  minWy: number;
  maxWy: number;
  chamfer: { nw: number; ne: number; sw: number; se: number };
  gates: {
    north: { tx: number; ty: number; padTx: number; padTy: number };
    south: { tx: number; ty: number; padTx: number; padTy: number };
    west: { tx: number; ty: number; padTx: number; padTy: number };
    east: { tx: number; ty: number; padTx: number; padTy: number };
  };
  gatePads: Array<[number, number]>;
  buildings: StampedBuildingDoor[];
  farmCenter: { tx: number; ty: number };
  farmBounds: { minTx: number; maxTx: number; minTy: number; maxTy: number };
  penCenter: { tx: number; ty: number };
  penBounds: { minTx: number; maxTx: number; minTy: number; maxTy: number };
  stablesSpot: { tx: number; ty: number };
  stablesPaddock: {
    minTx: number;
    maxTx: number;
    minTy: number;
    maxTy: number;
    slots: Array<{ tx: number; ty: number }>;
  };
  apiarySpot: { tx: number; ty: number };
  hunterSpot: { tx: number; ty: number };
  plazaSpots: Array<{ tx: number; ty: number }>;
  perimeterWallTile: TileType;
  wallSamples: Array<{ tx: number; ty: number }>;
}

export function isInsideTownMask(
  dx: number,
  dy: number,
  bounds: Pick<TownLayoutPlan, 'minX' | 'maxX' | 'minY' | 'maxY' | 'chamfer'>
): boolean {
  if (dx < bounds.minX || dx > bounds.maxX || dy < bounds.minY || dy > bounds.maxY) return false;
  const fromW = dx - bounds.minX;
  const fromE = bounds.maxX - dx;
  const fromN = dy - bounds.minY;
  const fromS = bounds.maxY - dy;
  if (fromW + fromN < bounds.chamfer.nw) return false;
  if (fromE + fromN < bounds.chamfer.ne) return false;
  if (fromW + fromS < bounds.chamfer.sw) return false;
  if (fromE + fromS < bounds.chamfer.se) return false;
  return true;
}

export function isTownPerimeterWall(
  dx: number,
  dy: number,
  bounds: Pick<TownLayoutPlan, 'minX' | 'maxX' | 'minY' | 'maxY' | 'chamfer'>
): boolean {
  if (!isInsideTownMask(dx, dy, bounds)) return false;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      if (ox === 0 && oy === 0) continue;
      if (!isInsideTownMask(dx + ox, dy + oy, bounds)) return true;
    }
  }
  return false;
}

function createCaravanBoulevard(): TownLayoutPlan {
  // Wide east-west trading crossing with central caravan boulevard
  return {
    archetype: 'caravan_boulevard',
    minX: -22,
    maxX: 22,
    minY: -17,
    maxY: 18,
    chamfer: { nw: 5, ne: 4, sw: 4, se: 6 },
    gates: { northX: -3, southX: 4, westY: -1, eastY: 1 },
    plaza: { x0: -5, y0: -2, x1: 5, y1: 2, style: 'boulevard', focal: 'well' },
    buildings: [
      {
        kind: 'smithy',
        x0: -17,
        y0: -8,
        x1: -11,
        y1: -4,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Crossing Forge',
        signProf: 'Blacksmith',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'mason_bench', hp: 130 },
        ],
      },
      {
        kind: 'hall',
        x0: -8,
        y0: -9,
        x1: -2,
        y1: -5,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'tavern',
        x0: 1,
        y0: -9,
        x1: 7,
        y1: -5,
        doorFace: 'south',
        wallStyle: 'tavern',
        signTitle: 'Wayfarer Tavern',
        signProf: 'Tavernkeeper',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'oak_bench', hp: 70 },
        ],
      },
      {
        kind: 'brewery',
        x0: 10,
        y0: -8,
        x1: 15,
        y1: -4,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Roadside Brewery',
        signProf: 'Brewer',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      { kind: 'cottage', x0: -14, y0: -14, x1: -10, y1: -11, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: -1, y0: -14, x1: 3, y1: -11, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'storehouse',
        x0: -9,
        y0: 4,
        x1: -4,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Caravan Storehouse',
        signProf: 'Merchant',
        facadeProps: [{ offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 }],
      },
      {
        kind: 'apothecary',
        x0: -1,
        y0: 4,
        x1: 3,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Herbalist Infirmary',
        signProf: 'Apothecary',
        facadeProps: [{ offsetFromDoor: 1, tile: 'torch_post', hp: 55 }],
      },
      {
        kind: 'millhouse',
        x0: 6,
        y0: 4,
        x1: 11,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Mill & Bakery',
        signProf: 'Miller',
        facadeProps: [
          { offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 },
          { offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 },
        ],
      },
      {
        kind: 'sawmill',
        x0: 14,
        y0: 4,
        x1: 18,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Timber Sawmill',
        signProf: 'Carpenter',
      },
      {
        kind: 'tannery',
        x0: -16,
        y0: 11,
        x1: -12,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Hide Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'butchery',
        x0: -9,
        y0: 11,
        x1: -5,
        y1: 14,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Village Butchery',
        signProf: 'Butcher',
        facadeProps: [{ offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 }],
      },
      { kind: 'cottage', x0: -2, y0: 11, x1: 2, y1: 14, doorFace: 'north', wallStyle: 'cottage' },
    ],
    stables: { x0: -18, y0: 4, x1: -12, y1: 8, gateFace: 'north' },
    apiary: { x0: 8, y0: -14, x1: 12, y1: -11, gateFace: 'south' },
    farm: { x0: 6, y0: 11, x1: 11, y1: 15, gateFace: 'north' },
    pen: { x0: 14, y0: 10, x1: 18, y1: 13, gateFace: 'north' },
    hunter: { x: 17, y: -6 },
    gardens: [
      { x0: -9, y0: -14, x1: -5, y1: -11, kind: 'wildflower' },
      { x0: 14, y0: -14, x1: 18, y1: -11, kind: 'grove' },
    ],
    extraLanes: [
      [-18, 0, 18, 0],
      [-16, -2, 16, -2],
      [-14, 10, 14, 10],
    ],
  };
}

function createMillHamlet(): TownLayoutPlan {
  // Organic valley hamlet anchored around its grand Millhouse & terraced fields
  return {
    archetype: 'mill_hamlet',
    minX: -21,
    maxX: 21,
    minY: -19,
    maxY: 19,
    chamfer: { nw: 7, ne: 7, sw: 6, se: 7 },
    gates: { northX: 3, southX: -4, westY: 2, eastY: -3 },
    plaza: { x0: -3, y0: -2, x1: 3, y1: 2, style: 'square', focal: 'well' },
    buildings: [
      {
        kind: 'millhouse',
        x0: -3,
        y0: -8,
        x1: 2,
        y1: -4,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Valley Millhouse',
        signProf: 'Miller',
        facadeProps: [
          { offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 },
          { offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 },
        ],
      },
      {
        kind: 'hall',
        x0: -12,
        y0: -12,
        x1: -6,
        y1: -8,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'smithy',
        x0: -18,
        y0: -4,
        x1: -12,
        y1: 0,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Brookside Forge',
        signProf: 'Blacksmith',
        facadeProps: [{ offsetFromDoor: 2, tile: 'mason_bench', hp: 130 }],
      },
      { kind: 'cottage', x0: -10, y0: -5, x1: -6, y1: -2, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: -4, y0: -15, x1: 0, y1: -12, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: 4, y0: -15, x1: 8, y1: -12, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'tavern',
        x0: -2,
        y0: 5,
        x1: 4,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'tavern',
        signTitle: 'Greenbough Inn',
        signProf: 'Tavernkeeper',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'oak_bench', hp: 70 },
        ],
      },
      {
        kind: 'brewery',
        x0: -10,
        y0: 5,
        x1: -5,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Cider Brewery',
        signProf: 'Brewer',
        facadeProps: [{ offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 }],
      },
      {
        kind: 'tannery',
        x0: -17,
        y0: 5,
        x1: -13,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Loom & Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'sawmill',
        x0: -15,
        y0: 12,
        x1: -11,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Brook Sawmill',
        signProf: 'Carpenter',
      },
      {
        kind: 'butchery',
        x0: -8,
        y0: 12,
        x1: -4,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Smokehouse Butchery',
        signProf: 'Butcher',
      },
      {
        kind: 'storehouse',
        x0: 4,
        y0: 12,
        x1: 9,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Grain Storehouse',
        signProf: 'Merchant',
        facadeProps: [{ offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 }],
      },
      {
        kind: 'apothecary',
        x0: 13,
        y0: 5,
        x1: 17,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Meadow Apothecary',
        signProf: 'Apothecary',
      },
    ],
    farm: { x0: 6, y0: -9, x1: 12, y1: -4, gateFace: 'south' },
    apiary: { x0: 14, y0: -9, x1: 18, y1: -6, gateFace: 'south' },
    pen: { x0: 6, y0: -1, x1: 12, y1: 2, gateFace: 'north' },
    stables: { x0: 6, y0: 5, x1: 11, y1: 9, gateFace: 'north' },
    hunter: { x: 13, y: 12 },
    gardens: [
      { x0: -15, y0: -10, x1: -13, y1: -6, kind: 'grove' },
      { x0: -1, y0: 12, x1: 2, y1: 15, kind: 'wildflower' },
      { x0: 14, y0: -1, x1: 17, y1: 2, kind: 'wildflower' },
    ],
    extraLanes: [
      [-12, 3, 14, 3],
      [-12, -2, 4, -2],
    ],
  };
}

function createShieldwallBastion(): TownLayoutPlan {
  // Tall north-south octagonal mountain hold with upper keep & blazing hearth plaza
  return {
    archetype: 'shieldwall_bastion',
    minX: -19,
    maxX: 19,
    minY: -22,
    maxY: 22,
    chamfer: { nw: 6, ne: 6, sw: 6, se: 6 },
    gates: { northX: 0, southX: 0, westY: -2, eastY: 2 },
    plaza: { x0: -3, y0: -3, x1: 3, y1: 3, style: 'hearth_ring', focal: 'campfire' },
    buildings: [
      {
        kind: 'hall',
        x0: -3,
        y0: -11,
        x1: 3,
        y1: -7,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'smithy',
        x0: -12,
        y0: -10,
        x1: -6,
        y1: -6,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Bastion Armory',
        signProf: 'Blacksmith',
        facadeProps: [{ offsetFromDoor: 2, tile: 'mason_bench', hp: 130 }],
      },
      {
        kind: 'storehouse',
        x0: 6,
        y0: -10,
        x1: 12,
        y1: -6,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Garrison Depot',
        signProf: 'Merchant',
      },
      {
        kind: 'tavern',
        x0: -12,
        y0: -17,
        x1: -6,
        y1: -13,
        doorFace: 'south',
        wallStyle: 'tavern',
        signTitle: 'Hearthhorn Mead Hall',
        signProf: 'Tavernkeeper',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'oak_bench', hp: 70 },
        ],
      },
      {
        kind: 'brewery',
        x0: 6,
        y0: -17,
        x1: 11,
        y1: -13,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Highland Brewery',
        signProf: 'Brewer',
      },
      { kind: 'cottage', x0: -3, y0: -17, x1: 1, y1: -14, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'tannery',
        x0: -15,
        y0: -3,
        x1: -11,
        y1: 1,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Furrier & Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'millhouse',
        x0: 9,
        y0: -3,
        x1: 14,
        y1: 1,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Hold Bakery & Mill',
        signProf: 'Miller',
        facadeProps: [{ offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 }],
      },
      {
        kind: 'apothecary',
        x0: -15,
        y0: 5,
        x1: -11,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Watch Infirmary',
        signProf: 'Apothecary',
      },
      {
        kind: 'butchery',
        x0: 10,
        y0: 5,
        x1: 14,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Salting Butchery',
        signProf: 'Butcher',
      },
      { kind: 'cottage', x0: -8, y0: 5, x1: -4, y1: 8, doorFace: 'north', wallStyle: 'cottage' },
      { kind: 'cottage', x0: 3, y0: 5, x1: 7, y1: 8, doorFace: 'north', wallStyle: 'cottage' },
      {
        kind: 'sawmill',
        x0: -14,
        y0: 12,
        x1: -10,
        y1: 16,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Timber Yard',
        signProf: 'Carpenter',
      },
    ],
    stables: { x0: -8, y0: 11, x1: -2, y1: 14, gateFace: 'north' },
    apiary: { x0: -8, y0: 16, x1: -4, y1: 19, gateFace: 'north' },
    farm: { x0: 2, y0: 12, x1: 7, y1: 17, gateFace: 'north' },
    pen: { x0: 10, y0: 12, x1: 14, y1: 16, gateFace: 'north' },
    hunter: { x: 10, y: 18 },
    gardens: [
      { x0: -9, y0: -3, x1: -6, y1: 1, kind: 'brazier_court' },
      { x0: 5, y0: -3, x1: 7, y1: 1, kind: 'brazier_court' },
    ],
    extraLanes: [
      [-12, -5, 12, -5],
      [-12, 3, 12, 3],
      [-11, 10, 11, 10],
    ],
  };
}

function createAbbeyCloister(): TownLayoutPlan {
  // Tranquil walled abbey cloister encircling a central lantern & herb courtyard
  return {
    archetype: 'abbey_cloister',
    minX: -21,
    maxX: 21,
    minY: -20,
    maxY: 20,
    chamfer: { nw: 5, ne: 5, sw: 5, se: 5 },
    gates: { northX: -2, southX: 2, westY: -3, eastY: 3 },
    plaza: { x0: -4, y0: -4, x1: 4, y1: 4, style: 'cloister', focal: 'lantern_garden' },
    buildings: [
      {
        kind: 'apothecary',
        x0: -3,
        y0: -10,
        x1: 2,
        y1: -6,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Abbey Infirmary',
        signProf: 'Apothecary',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'hall',
        x0: 7,
        y0: -4,
        x1: 13,
        y1: 0,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'tavern',
        x0: -14,
        y0: -5,
        x1: -8,
        y1: -1,
        doorFace: 'south',
        wallStyle: 'tavern',
        signTitle: "Pilgrim's Rest Inn",
        signProf: 'Tavernkeeper',
        facadeProps: [{ offsetFromDoor: 2, tile: 'oak_bench', hp: 70 }],
      },
      {
        kind: 'storehouse',
        x0: -3,
        y0: 7,
        x1: 2,
        y1: 11,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Abbey Almonry',
        signProf: 'Merchant',
        facadeProps: [{ offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 }],
      },
      {
        kind: 'brewery',
        x0: -15,
        y0: -13,
        x1: -10,
        y1: -9,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Cloister Brewery',
        signProf: 'Brewer',
        facadeProps: [{ offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 }],
      },
      { kind: 'cottage', x0: -8, y0: -16, x1: -4, y1: -13, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: 3, y0: -16, x1: 7, y1: -13, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'millhouse',
        x0: 6,
        y0: -11,
        x1: 11,
        y1: -7,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Abbey Bakehouse',
        signProf: 'Miller',
        facadeProps: [{ offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 }],
      },
      {
        kind: 'smithy',
        x0: 12,
        y0: 4,
        x1: 18,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'stone',
        signTitle: 'Bellfounder Forge',
        signProf: 'Blacksmith',
        facadeProps: [{ offsetFromDoor: -2, tile: 'mason_bench', hp: 130 }],
      },
      {
        kind: 'sawmill',
        x0: -18,
        y0: 3,
        x1: -14,
        y1: 7,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Marsh Sawmill',
        signProf: 'Carpenter',
      },
      { kind: 'cottage', x0: -11, y0: 3, x1: -7, y1: 6, doorFace: 'north', wallStyle: 'cottage' },
      {
        kind: 'tannery',
        x0: -17,
        y0: 11,
        x1: -13,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Parchment & Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'butchery',
        x0: -10,
        y0: 11,
        x1: -6,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Abbey Larder',
        signProf: 'Butcher',
      },
    ],
    apiary: { x0: 13, y0: -11, x1: 17, y1: -8, gateFace: 'south' },
    stables: { x0: 5, y0: 10, x1: 10, y1: 14, gateFace: 'north' },
    farm: { x0: -4, y0: 13, x1: 1, y1: 17, gateFace: 'north' },
    pen: { x0: 12, y0: 11, x1: 17, y1: 15, gateFace: 'north' },
    hunter: { x: 15, y: -3 },
    gardens: [
      { x0: -8, y0: -10, x1: -5, y1: -7, kind: 'herb_cloister' },
      { x0: 5, y0: 4, x1: 9, y1: 7, kind: 'herb_cloister' },
    ],
    extraLanes: [
      [-5, -5, 5, -5],
      [-5, 5, 5, 5],
      [-5, -5, -5, 5],
      [5, -5, 5, 5],
    ],
  };
}

function createHarborCrescent(): TownLayoutPlan {
  // Asymmetric port settlement with widened wharf apron & inn above the east dock gate
  return {
    archetype: 'northern_wharf',
    minX: -20,
    maxX: 20,
    minY: -19,
    maxY: 19,
    chamfer: { nw: 8, ne: 4, sw: 6, se: 4 },
    gates: { northX: 3, southX: 3, westY: 0, eastY: -1 },
    plaza: { x0: -1, y0: -3, x1: 6, y1: 3, style: 'wharf', focal: 'campfire' },
    buildings: [
      {
        kind: 'tavern',
        x0: 8,
        y0: -9,
        x1: 14,
        y1: -5,
        doorFace: 'south',
        wallStyle: 'tavern',
        signTitle: "Seafarer's Tavern",
        signProf: 'Tavernkeeper',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'oak_bench', hp: 70 },
        ],
      },
      {
        kind: 'brewery',
        x0: 0,
        y0: -9,
        x1: 5,
        y1: -5,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Wharfside Brewery',
        signProf: 'Brewer',
      },
      {
        kind: 'hall',
        x0: -9,
        y0: -8,
        x1: -3,
        y1: -4,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 1, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'smithy',
        x0: -17,
        y0: -6,
        x1: -11,
        y1: -2,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Anchor Smithy',
        signProf: 'Blacksmith',
        facadeProps: [{ offsetFromDoor: 2, tile: 'mason_bench', hp: 130 }],
      },
      { kind: 'cottage', x0: -11, y0: -14, x1: -7, y1: -11, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: -4, y0: -15, x1: 0, y1: -12, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'storehouse',
        x0: 8,
        y0: 4,
        x1: 14,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Wharf Warehouse',
        signProf: 'Merchant',
        facadeProps: [{ offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 }],
      },
      {
        kind: 'sawmill',
        x0: 10,
        y0: 11,
        x1: 15,
        y1: 15,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Shipwright Mill',
        signProf: 'Carpenter',
      },
      {
        kind: 'tannery',
        x0: -16,
        y0: 3,
        x1: -12,
        y1: 7,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Sailcloth & Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'millhouse',
        x0: -9,
        y0: 3,
        x1: -4,
        y1: 7,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Harbor Mill & Oven',
        signProf: 'Miller',
        facadeProps: [{ offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 }],
      },
      {
        kind: 'apothecary',
        x0: -2,
        y0: 5,
        x1: 2,
        y1: 9,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Port Apothecary',
        signProf: 'Apothecary',
      },
      {
        kind: 'butchery',
        x0: -10,
        y0: 11,
        x1: -6,
        y1: 14,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Salt Smokehouse',
        signProf: 'Butcher',
        facadeProps: [{ offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 }],
      },
      { kind: 'cottage', x0: -3, y0: 12, x1: 1, y1: 15, doorFace: 'north', wallStyle: 'cottage' },
    ],
    farm: { x0: 5, y0: -16, x1: 10, y1: -12, gateFace: 'south' },
    apiary: { x0: 13, y0: -15, x1: 17, y1: -12, gateFace: 'south' },
    stables: { x0: 3, y0: 11, x1: 8, y1: 15, gateFace: 'north' },
    pen: { x0: -16, y0: 9, x1: -12, y1: 12, gateFace: 'north' },
    hunter: { x: 15, y: 2 },
    gardens: [
      { x0: -15, y0: -10, x1: -12, y1: -8, kind: 'grove' },
      { x0: 4, y0: 5, x1: 6, y1: 9, kind: 'wildflower' },
    ],
    extraLanes: [
      [-15, 0, 17, 0],
      [7, -10, 7, 10],
    ],
  };
}

function createAcropolisCitadel(): TownLayoutPlan {
  // Sweeping highland citadel with grand hall terrace & dual craft wings
  return {
    archetype: 'acropolis_citadel',
    minX: -22,
    maxX: 22,
    minY: -20,
    maxY: 20,
    chamfer: { nw: 7, ne: 7, sw: 7, se: 7 },
    gates: { northX: 0, southX: 0, westY: 0, eastY: 0 },
    plaza: { x0: -4, y0: -3, x1: 4, y1: 3, style: 'terrace', focal: 'guild_board' },
    buildings: [
      {
        kind: 'hall',
        x0: -3,
        y0: -12,
        x1: 3,
        y1: -8,
        doorFace: 'south',
        wallStyle: 'stone',
        facadeProps: [
          { offsetFromDoor: -2, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'torch_post', hp: 55 },
        ],
      },
      {
        kind: 'apothecary',
        x0: -11,
        y0: -11,
        x1: -6,
        y1: -7,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Citadel Apothecary',
        signProf: 'Apothecary',
      },
      {
        kind: 'storehouse',
        x0: 6,
        y0: -11,
        x1: 11,
        y1: -7,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Grand Storehouse',
        signProf: 'Merchant',
        facadeProps: [{ offsetFromDoor: -2, tile: 'grain_sacks', hp: 70 }],
      },
      {
        kind: 'millhouse',
        x0: -18,
        y0: -10,
        x1: -13,
        y1: -6,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Terrace Millhouse',
        signProf: 'Miller',
        facadeProps: [{ offsetFromDoor: 2, tile: 'bakery_oven', hp: 170 }],
      },
      {
        kind: 'brewery',
        x0: 13,
        y0: -10,
        x1: 18,
        y1: -6,
        doorFace: 'south',
        wallStyle: 'civic',
        signTitle: 'Suncrest Vintner',
        signProf: 'Brewer',
        facadeProps: [{ offsetFromDoor: -1, tile: 'salting_barrel', hp: 90 }],
      },
      {
        kind: 'smithy',
        x0: -18,
        y0: -4,
        x1: -12,
        y1: 0,
        doorFace: 'south',
        wallStyle: 'stone',
        signTitle: 'Citadel Foundry',
        signProf: 'Blacksmith',
        facadeProps: [{ offsetFromDoor: 2, tile: 'mason_bench', hp: 130 }],
      },
      {
        kind: 'tavern',
        x0: 11,
        y0: -4,
        x1: 17,
        y1: 0,
        doorFace: 'south',
        wallStyle: 'tavern',
        signTitle: 'Golden Crown Tavern',
        signProf: 'Tavernkeeper',
        facadeProps: [
          { offsetFromDoor: -1, tile: 'torch_post', hp: 55 },
          { offsetFromDoor: 2, tile: 'oak_bench', hp: 70 },
        ],
      },
      { kind: 'cottage', x0: -10, y0: -17, x1: -6, y1: -14, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: -2, y0: -17, x1: 2, y1: -14, doorFace: 'south', wallStyle: 'cottage' },
      { kind: 'cottage', x0: 6, y0: -17, x1: 10, y1: -14, doorFace: 'south', wallStyle: 'cottage' },
      {
        kind: 'sawmill',
        x0: -18,
        y0: 4,
        x1: -14,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Citadel Sawmill',
        signProf: 'Carpenter',
      },
      {
        kind: 'tannery',
        x0: -11,
        y0: 4,
        x1: -7,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Guild Tannery',
        signProf: 'Tanner',
      },
      {
        kind: 'butchery',
        x0: 7,
        y0: 4,
        x1: 11,
        y1: 8,
        doorFace: 'north',
        wallStyle: 'civic',
        signTitle: 'Market Butchery',
        signProf: 'Butcher',
      },
    ],
    stables: { x0: 13, y0: 4, x1: 18, y1: 8, gateFace: 'north' },
    farm: { x0: -14, y0: 11, x1: -8, y1: 16, gateFace: 'north' },
    pen: { x0: -4, y0: 11, x1: 1, y1: 15, gateFace: 'north' },
    apiary: { x0: 6, y0: 11, x1: 10, y1: 14, gateFace: 'north' },
    hunter: { x: 14, y: 12 },
    gardens: [
      { x0: -9, y0: -4, x1: -6, y1: -1, kind: 'wildflower' },
      { x0: 6, y0: -4, x1: 9, y1: -1, kind: 'wildflower' },
      { x0: -4, y0: 5, x1: -1, y1: 8, kind: 'herb_cloister' },
      { x0: 2, y0: 5, x1: 5, y1: 8, kind: 'herb_cloister' },
    ],
    extraLanes: [
      [-15, 2, 15, 2],
      [-14, -5, 14, -5],
      [-14, 10, 14, 10],
    ],
  };
}

function transformTownPlan(
  base: TownLayoutPlan,
  opts: {
    archetype: TownLayoutArchetype;
    flipX?: boolean;
    flipY?: boolean;
    chamfer?: { nw: number; ne: number; sw: number; se: number };
    gates?: { northX: number; southX: number; westY: number; eastY: number };
    focal?: TownLayoutPlan['plaza']['focal'];
    gardenKind?: TownGardenPatch['kind'];
    renameSigns?: Partial<Record<TownBuildingKind, string>>;
  }
): TownLayoutPlan {
  const fx = Boolean(opts.flipX);
  const fy = Boolean(opts.flipY);

  const txRect = <T extends { x0: number; y0: number; x1: number; y1: number }>(r: T): T => ({
    ...r,
    x0: fx ? -r.x1 : r.x0,
    x1: fx ? -r.x0 : r.x1,
    y0: fy ? -r.y1 : r.y0,
    y1: fy ? -r.y0 : r.y1,
  });

  const flipFace = (face: 'north' | 'south'): 'north' | 'south' =>
    fy ? (face === 'north' ? 'south' : 'north') : face;

  const minX = fx ? -base.maxX : base.minX;
  const maxX = fx ? -base.minX : base.maxX;
  const minY = fy ? -base.maxY : base.minY;
  const maxY = fy ? -base.minY : base.maxY;

  const nw0 = base.chamfer.nw;
  const ne0 = base.chamfer.ne;
  const sw0 = base.chamfer.sw;
  const se0 = base.chamfer.se;
  const flippedChamfer = {
    nw: fy ? (fx ? se0 : sw0) : fx ? ne0 : nw0,
    ne: fy ? (fx ? sw0 : se0) : fx ? nw0 : ne0,
    sw: fy ? (fx ? ne0 : nw0) : fx ? se0 : sw0,
    se: fy ? (fx ? nw0 : ne0) : fx ? sw0 : se0,
  };

  return {
    archetype: opts.archetype,
    minX,
    maxX,
    minY,
    maxY,
    chamfer: opts.chamfer ?? flippedChamfer,
    gates: opts.gates ?? {
      northX: fx ? -base.gates.northX : fy ? base.gates.southX : base.gates.northX,
      southX: fx ? -base.gates.southX : fy ? base.gates.northX : base.gates.southX,
      westY: fy ? -base.gates.westY : fx ? base.gates.eastY : base.gates.westY,
      eastY: fy ? -base.gates.eastY : fx ? base.gates.westY : base.gates.eastY,
    },
    plaza: {
      ...txRect(base.plaza),
      style: base.plaza.style,
      focal: opts.focal ?? base.plaza.focal,
    },
    buildings: base.buildings.map((b) => ({
      ...txRect(b),
      doorFace: flipFace(b.doorFace),
      signTitle: opts.renameSigns?.[b.kind] ?? b.signTitle,
      facadeProps: b.facadeProps?.map((p) => ({
        ...p,
        offsetFromDoor: fx ? -p.offsetFromDoor : p.offsetFromDoor,
      })),
    })),
    farm: { ...txRect(base.farm), gateFace: flipFace(base.farm.gateFace) },
    pen: { ...txRect(base.pen), gateFace: flipFace(base.pen.gateFace) },
    stables: { ...txRect(base.stables), gateFace: flipFace(base.stables.gateFace) },
    apiary: { ...txRect(base.apiary), gateFace: flipFace(base.apiary.gateFace) },
    hunter: { x: fx ? -base.hunter.x : base.hunter.x, y: fy ? -base.hunter.y : base.hunter.y },
    gardens: base.gardens.map((g) => ({
      ...txRect(g),
      kind: opts.gardenKind ?? g.kind,
    })),
    extraLanes: base.extraLanes.map(([x0, y0, x1, y1]) => [
      fx ? -x0 : x0,
      fy ? -y0 : y0,
      fx ? -x1 : x1,
      fy ? -y1 : y1,
    ]),
  };
}

/**
 * Returns a unique, non-overlapping layout plan for every curated settlement across all 5 provinces.
 * Returns `null` for `Oakhaven Guildhall` so it preserves its classic canonical guild-citadel geometry.
 */
export function getTownLayoutPlan(
  townName: string | undefined,
  townKind: TownInfo['kind'],
  regionId: RegionId,
  cx: number,
  cy: number
): TownLayoutPlan | null {
  if (townName === 'Oakhaven Guildhall' || (regionId === 'heartlands' && cx === 12 && cy === 20)) {
    return null;
  }

  switch (townName) {
    case 'Grimford Crossing':
      return createCaravanBoulevard();
    case 'Briarbrook Mill':
      return createMillHamlet();
    case 'Frostwatch Bastion':
      return createShieldwallBastion();
    case 'Kraghammer Hold':
      return transformTownPlan(createCaravanBoulevard(), {
        archetype: 'forge_terrace',
        flipX: true,
        flipY: true,
        chamfer: { nw: 4, ne: 7, sw: 6, se: 4 },
        gates: { northX: 5, southX: -5, westY: 2, eastY: -2 },
        focal: 'campfire',
        gardenKind: 'brazier_court',
        renameSigns: {
          smithy: 'Kraghammer Foundry',
          tavern: 'Anvil & Ale Inn',
          brewery: 'Deepstone Brewery',
        },
      });
    case "Skald's Haven":
      return createHarborCrescent();
    case 'Mirewatch Abbey':
      return createAbbeyCloister();
    case 'Reedport Landing':
      return transformTownPlan(createHarborCrescent(), {
        archetype: 'reed_landing',
        flipX: true,
        chamfer: { nw: 4, ne: 7, sw: 4, se: 6 },
        gates: { northX: -4, southX: 2, westY: 2, eastY: -2 },
        focal: 'lantern_garden',
        gardenKind: 'herb_cloister',
        renameSigns: {
          tavern: 'Lantern & Reed Inn',
          storehouse: 'Boatman Depot',
          sawmill: 'Barge Timberworks',
        },
      });
    case 'Highcrown Citadel':
      return createAcropolisCitadel();
    case 'Ambervale Orchards':
      return transformTownPlan(createMillHamlet(), {
        archetype: 'orchard_vale',
        flipX: true,
        flipY: true,
        chamfer: { nw: 7, ne: 5, sw: 5, se: 7 },
        gates: { northX: -4, southX: 4, westY: -2, eastY: 3 },
        focal: 'well',
        gardenKind: 'wildflower',
        renameSigns: {
          tavern: 'Golden Cider Inn',
          brewery: 'Ambervale Cider Press',
          millhouse: 'Sunwheat Mill',
        },
      });
    case 'Sunpier Ferry':
      return transformTownPlan(createHarborCrescent(), {
        archetype: 'sunpier_crescent',
        flipY: true,
        chamfer: { nw: 5, ne: 4, sw: 7, se: 4 },
        gates: { northX: -2, southX: 5, westY: -2, eastY: 1 },
        focal: 'well',
        gardenKind: 'wildflower',
        renameSigns: {
          tavern: 'Sunpier Ferry Inn',
          storehouse: 'Tollhouse Depot',
        },
      });
    case 'Cinderkeep Sanctuary':
      return transformTownPlan(createAcropolisCitadel(), {
        archetype: 'cinder_bastion',
        flipY: true,
        chamfer: { nw: 7, ne: 5, sw: 5, se: 7 },
        gates: { northX: 3, southX: -3, westY: -2, eastY: 2 },
        focal: 'campfire',
        gardenKind: 'brazier_court',
        renameSigns: {
          smithy: 'Ashforged Armory',
          tavern: 'Emberveil Tavern',
          apothecary: 'Ashward Infirmary',
          brewery: 'Cindermalt Brewery',
        },
      });
    case 'Vespera Redoubt':
      return transformTownPlan(createShieldwallBastion(), {
        archetype: 'vespera_redoubt',
        flipX: true,
        flipY: true,
        chamfer: { nw: 5, ne: 7, sw: 7, se: 5 },
        gates: { northX: -3, southX: 3, westY: 3, eastY: -3 },
        focal: 'campfire',
        gardenKind: 'brazier_court',
        renameSigns: {
          tavern: 'Last Watch Tavern',
          smithy: 'Redoubt Forge',
          storehouse: 'Basalt Supply Vault',
        },
      });
    default: {
      // Deterministic fallback for any unnamed outpost
      const hash = Math.abs(cx * 31 + cy * 17);
      if (townKind === 'marsh_haven') return createAbbeyCloister();
      if (townKind === 'guild_citadel') return createAcropolisCitadel();
      return hash % 2 === 0 ? createCaravanBoulevard() : createMillHamlet();
    }
  }
}
