import { BackpackId, DMDialogueResponse, FactionId, Quest, WorldNPC } from '../types/game';
import { BACKPACK_DEFS } from './catalog';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function chance(p: number): boolean {
  return Math.random() < p;
}

function clampInt(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export interface DialogueContext {
  npcName: string;
  npcRole: string;
  npcPersona: string;
  occupation?: WorldNPC['occupation'];
  faction: string;
  factionName: string;
  factionStanding: string;
  factionRep: number;
  canTrade: boolean;
  canRecruit: boolean;
  playerName: string;
  playerLevel: number;
  playerMessage: string;
  worldContext: {
    day: number;
    phase: string;
    weather: string;
    biome: string;
    structures: number;
    colonists: number;
    kills: number;
  };
}

const KILL_TARGETS = ['corpse', 'bone_archer', 'fog_stalker', 'blight_hound', 'crypt_knight', 'necromancer'];
const KILL_LABELS: Record<string, string> = {
  corpse: 'Shambling Corpses',
  bone_archer: 'Bone Archers',
  fog_stalker: 'Fog Stalkers',
  blight_hound: 'Blight Hounds',
  crypt_knight: 'Crypt Knights',
  necromancer: 'Necromancers',
};
const GATHER_TARGETS: Record<string, string> = {
  wood: 'Timber Logs',
  stone: 'Granite Blocks',
  iron_ore: 'Raw Iron Ore',
  runestone: 'Runestone Shards',
  berries: 'Wild Berries',
  shadow_herb: 'Night-Moss Herbs',
  bone_shard: 'Bleached Bone Shards',
};
const BUILD_TARGETS: Record<string, string> = {
  wood_wall: 'Timber Palisade walls',
  stone_wall: 'Bastion Stone walls',
  torch_post: 'Brazier Torches',
  watchtower: 'Watchtowers',
  cobble_path: 'Cobblestone paths',
  wood_bridge: 'Timber Bridges',
};

export interface ProfessionTradeItem {
  id: string;
  label: string;
  baseCost: number;
  defaultCount: number;
  maxCount: number;
  kind?: 'item' | 'backpack';
  backpackId?: BackpackId;
  summary?: string;
}

export function getProfessionTradeCatalog(npc: {
  occupation?: WorldNPC['occupation'];
  faction?: string;
  roleTitle?: string;
  canTrade?: boolean;
}): ProfessionTradeItem[] {
  if (npc.faction === 'patron') return [];
  const occ = npc.occupation;
  const role = (npc.roleTitle ?? '').toLowerCase();

  if (occ === 'blacksmith' || role.includes('blacksmith') || role.includes('smith')) {
    return [
      { id: 'iron_ore', label: 'Raw Iron Ore', baseCost: 8, defaultCount: 3, maxCount: 6, summary: 'Smelting ore' },
      { id: 'iron_ingot', label: 'Iron Ingot', baseCost: 16, defaultCount: 2, maxCount: 4, summary: 'Forged iron bar' },
      { id: 'runesteel_ingot', label: 'Runesteel Ingot', baseCost: 42, defaultCount: 1, maxCount: 2, summary: 'High-tier alloy' },
      { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 4, defaultCount: 8, maxCount: 12, summary: 'Bow ammunition' },
      { id: 'bolt_bundle', label: 'Steel Bolts', baseCost: 5, defaultCount: 6, maxCount: 10, summary: 'Crossbow bolts' },
      { id: 'pickaxe', label: 'Iron Pickaxe', baseCost: 22, defaultCount: 1, maxCount: 1, summary: 'Ore mining tool' },
      { id: 'axe', label: "Woodcutter's Axe", baseCost: 20, defaultCount: 1, maxCount: 1, summary: 'Logging tool' },
      { id: 'repair_hammer', label: 'Mason Hammer', baseCost: 18, defaultCount: 1, maxCount: 1, summary: 'Repairs walls' },
    ];
  }

  if (occ === 'farmer' || role.includes('farmer') || role.includes('field tender')) {
    return [
      { id: 'wheat_seed', label: 'Wheat Seeds', baseCost: 4, defaultCount: 4, maxCount: 8, summary: 'Tilled soil crop' },
      { id: 'sunroot_seed', label: 'Sunroot Spores', baseCost: 6, defaultCount: 3, maxCount: 6, summary: 'Healing crop seed' },
      { id: 'nightshade_seed', label: 'Nightshade Seeds', baseCost: 8, defaultCount: 2, maxCount: 5, summary: 'Alchemy herb seed' },
      { id: 'berries', label: 'Wild Berries', baseCost: 4, defaultCount: 4, maxCount: 8, summary: 'Fresh rations' },
      { id: 'bread', label: 'Hearth Rations', baseCost: 9, defaultCount: 2, maxCount: 5, summary: 'Restores Food & HP' },
      { id: 'hoe', label: 'Farmer Hoe', baseCost: 14, defaultCount: 1, maxCount: 1, summary: 'Tills & tends crops' },
      { id: 'shovel', label: 'Iron Spade', baseCost: 16, defaultCount: 1, maxCount: 1, summary: 'Digs trenches' },
    ];
  }

  if (occ === 'miller' || role.includes('miller')) {
    return [
      { id: 'fine_flour', label: 'Fine Flour', baseCost: 7, defaultCount: 3, maxCount: 6, summary: 'Stone-milled grain' },
      { id: 'bread', label: 'Loaf of Bread', baseCost: 8, defaultCount: 3, maxCount: 6, summary: 'Baked hearth loaf' },
      { id: 'wheat_seed', label: 'Wheat Seeds', baseCost: 4, defaultCount: 4, maxCount: 8, summary: 'Planting seed' },
    ];
  }

  if (occ === 'scholar' || role.includes('scholar') || role.includes('hermit') || role.includes('archivist')) {
    return [
      { id: 'runestone', label: 'Runestone Shard', baseCost: 24, defaultCount: 1, maxCount: 3, summary: 'Arcane catalyst' },
      { id: 'arcane_powder', label: 'Arcane Powder', baseCost: 18, defaultCount: 2, maxCount: 4, summary: 'Spell reagent' },
      { id: 'shadow_herb', label: 'Night-Moss Herb', baseCost: 11, defaultCount: 2, maxCount: 5, summary: 'Alchemical herb' },
      { id: 'mana_vial', label: 'Aether Vial', baseCost: 18, defaultCount: 2, maxCount: 4, summary: 'Restores +55 Mana' },
    ];
  }

  if (occ === 'elder' || role.includes('elder') || role.includes('commander')) {
    return [
      { id: 'stronghold_banner', label: 'Stronghold Banner', baseCost: 34, defaultCount: 1, maxCount: 1, summary: 'Claims stronghold zone' },
      { id: 'deed_sign', label: 'Property Deed Sign', baseCost: 22, defaultCount: 1, maxCount: 2, summary: 'Sell/rent built homes' },
      { id: 'stone_wall', label: 'Bastion Stone Wall', baseCost: 9, defaultCount: 4, maxCount: 8, summary: 'Heavy fortification' },
      { id: 'torch_post', label: 'Brazier Torch', baseCost: 7, defaultCount: 3, maxCount: 6, summary: 'Lights night fog' },
      {
        id: 'leather_pack',
        label: BACKPACK_DEFS.leather_pack.name,
        baseCost: BACKPACK_DEFS.leather_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'leather_pack',
        summary: `${BACKPACK_DEFS.leather_pack.cols}x${BACKPACK_DEFS.leather_pack.rows} grid · +${BACKPACK_DEFS.leather_pack.carryBonus} lbs`,
      },
    ];
  }

  if (occ === 'merchant' || npc.faction === 'merchant' || role.includes('quartermaster') || role.includes('merchant')) {
    return [
      {
        id: 'leather_pack',
        label: BACKPACK_DEFS.leather_pack.name,
        baseCost: BACKPACK_DEFS.leather_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'leather_pack',
        summary: `${BACKPACK_DEFS.leather_pack.cols}x${BACKPACK_DEFS.leather_pack.rows} grid · +${BACKPACK_DEFS.leather_pack.carryBonus} lbs`,
      },
      {
        id: 'traveler_rucksack',
        label: BACKPACK_DEFS.traveler_rucksack.name,
        baseCost: BACKPACK_DEFS.traveler_rucksack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'traveler_rucksack',
        summary: `${BACKPACK_DEFS.traveler_rucksack.cols}x${BACKPACK_DEFS.traveler_rucksack.rows} grid · +${BACKPACK_DEFS.traveler_rucksack.carryBonus} lbs`,
      },
      {
        id: 'ironbound_pack',
        label: BACKPACK_DEFS.ironbound_pack.name,
        baseCost: BACKPACK_DEFS.ironbound_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'ironbound_pack',
        summary: `${BACKPACK_DEFS.ironbound_pack.cols}x${BACKPACK_DEFS.ironbound_pack.rows} grid · +${BACKPACK_DEFS.ironbound_pack.carryBonus} lbs`,
      },
      { id: 'stronghold_banner', label: 'Stronghold Banner', baseCost: 34, defaultCount: 1, maxCount: 1, summary: 'Claims stronghold zone' },
      { id: 'healing_salve', label: 'Sunroot Salve', baseCost: 18, defaultCount: 1, maxCount: 3, summary: 'Restores +48 HP' },
      { id: 'mana_vial', label: 'Aether Vial', baseCost: 16, defaultCount: 1, maxCount: 3, summary: 'Restores +55 MP' },
      { id: 'bread', label: 'Hearth Rations', baseCost: 10, defaultCount: 2, maxCount: 4, summary: 'Travel food' },
      { id: 'torch_post', label: 'Brazier Torch', baseCost: 7, defaultCount: 2, maxCount: 5, summary: 'Night illumination' },
      { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 5, defaultCount: 6, maxCount: 10, summary: 'Bow ammo' },
    ];
  }

  if (occ === 'stablemaster' || npc.faction === 'stablemaster') {
    return [
      { id: 'wood_bridge', label: 'Timber Bridge', baseCost: 14, defaultCount: 2, maxCount: 4, summary: 'Stream crossing' },
      { id: 'cobble_path', label: 'Cobble Road', baseCost: 7, defaultCount: 4, maxCount: 8, summary: '+20% travel speed' },
      { id: 'bread', label: 'Travel Rations', baseCost: 10, defaultCount: 2, maxCount: 4, summary: 'Rider provisions' },
    ];
  }

  return [];
}

const MOODS = [
  'Weary', 'Watchful', 'Guarded', 'Hopeful', 'Bitter', 'Resolved',
  'Grave', 'Wary', 'Grim', 'Stern', 'Relieved', 'Anxious',
];

function standingTier(rep: number): 'hostile' | 'neutral' | 'friendly' | 'honored' | 'exalted' {
  if (rep < 0) return 'hostile';
  if (rep >= 150) return 'exalted';
  if (rep >= 80) return 'honored';
  if (rep >= 30) return 'friendly';
  return 'neutral';
}

const OPENERS: Record<string, string[]> = {
  hostile: [
    'Your kind is not welcome here,',
    'I have nothing to say to the likes of you,',
    'Cross not my threshold again,',
    'Keep your coin and your lies,',
  ],
  neutral: [
    'Hm. You wear the look of one who has seen things,',
    'Step closer to the fire,',
    'The fog parts for you, it seems,',
    'A traveler of the Ember God, are you?',
    'Speak plainly,',
  ],
  friendly: [
    'Good to see a friendly face,',
    'The Hearth burns brighter with you near,',
    'Ah, a true friend of the order,',
    'Your deeds carry weight here,',
  ],
  honored: [
    'You honor us with your presence,',
    'The bards already sing of you,',
    'We are in your debt, as always,',
    'Stand proud, champion — you have earned it,',
  ],
  exalted: [
    'Legend walks among us! Welcome,',
    'By the Ember, it is an honor to address you,',
    'Your name is etched in the very walls of this place,',
  ],
};

const QUEST_LEADS: string[] = [
  'There is something that needs doing, if you have the stomach for it.',
  'I would ask a boon of you — dangerous work, but the coin is fair.',
  'A matter has been pressing on my mind. Will you aid us?',
  'The roads grow darker by the hour. I have a task that suits your blade.',
  'If you seek purpose, I can provide it — for the right price.',
];

const TRADE_LEADS: string[] = [
  'I have supplies to spare, if your purse is heavy enough.',
  'Goods for sale — fair prices, no haggling.',
  'Take a look at my stores. Everything has a cost.',
];

const RECRUIT_LEADS: string[] = [
  'If your stronghold needs hands, I could be persuaded to join.',
  'I have skills that would serve a bastion well. Ask, and I will come.',
  'A place by a warm hearth... I would not refuse such an offer.',
];

const REFUSE_TRADE: string[] = [
  'I trade with friends, not strangers. Improve your standing and return.',
  'No goods for those the order distrusts.',
  'Come back when your name carries less ill weight.',
];

const REFUSE_RECRUIT: string[] = [
  'Follow you? I think not. Not until your reputation improves.',
  'I do not pledge myself to the unproven.',
];

const GENERIC_REPLIES: string[] = [
  'The nights grow longer. Each dusk brings more of the dead.',
  'Keep your blade sharp and your braziers lit. That is the only advice I have.',
  'I have seen things in the fog that would freeze your blood.',
  'Aurelion\'s ember fades. We must hold what we can for as long as we can.',
  'The land does not forgive the careless. Tend your crops, mend your walls.',
  'I heard screams from the ruins last night. None who went to look returned.',
  'Every soul out here is one bad night from the grave. Act accordingly.',
  'Stone and iron and fire — that is what stands between us and the dark.',
];

const WEATHER_REPLIES: Record<string, string[]> = {
  rain: [
    'The rain washes the blood from the paths, but it also hides the stalkers.',
    'A cold drizzle. At least the dead move slower in the muck.',
  ],
  fog: [
    'The fog thickens. I do not like what it brings.',
    'Stay close to the torchlight when the mist rolls in. Things hunt in it.',
  ],
  frost_gale: [
    'The gale cuts to the bone. Light more fires or you will not see morning.',
    'A killing frost. Your colonists will need warmth tonight.',
  ],
  blood_moon: [
    'The Blood Moon rises! Bar your gates and pray to whatever still listens.',
    'Red skies mean the necromancers walk openly. Be ready for anything.',
  ],
  clear: [
    'A rare clear sky. Make the most of it before the dark returns.',
    'The horizon is clean today. Gather what you can while it lasts.',
  ],
};

const PHASE_REPLIES: Record<string, string[]> = {
  Day: [
    'Daylight is precious. Use it to gather and build, not to linger.',
    'While the sun holds, venture out for resources. Night is not forgiving.',
  ],
  Dusk: [
    'Dusk comes. Light your braziers and shutter your gates.',
    'The shadows lengthen. If you are not behind walls soon, you may never be.',
  ],
  Night: [
    'You should not be out at this hour. The dead do not rest.',
    'Night is when they come. Keep your weapons ready and your allies close.',
  ],
  Dawn: [
    'You survived the night. Count yourself fortunate.',
    'Dawn breaks. Tend your wounded and repair what the dark has broken.',
  ],
};

const PLAYER_KEYWORDS: { match: RegExp; replies: string[] }[] = [
  {
    match: /\b(quest|task|job|work|contract|bounty)\b/i,
    replies: QUEST_LEADS,
  },
  {
    match: /\b(trade|buy|sell|shop|goods|supplies|merchant|wares?)\b/i,
    replies: TRADE_LEADS,
  },
  {
    match: /\b(join|recruit|follow|come with|stronghold|garrison|settlement)\b/i,
    replies: RECRUIT_LEADS,
  },
  {
    match: /\b(hello|greetings|hail|hi|who are you|your name)\b/i,
    replies: [
      'I am who you see before you. What matters is what you need.',
      'Names are cheap in these times. Actions are the only currency that counts.',
      'You know my face and my faction. That is enough.',
    ],
  },
  {
    match: /\b(weather|fog|rain|storm|moon|sky)\b/i,
    replies: [
      'The skies here are never kind. Read them well or perish.',
      'I have stopped trusting clear skies. They never last.',
    ],
  },
  {
    match: /\b(danger|threat|enemy|undead|corpse|monster|beast|necromancer)\b/i,
    replies: [
      'The dead do not care about courage. Only steel and fire turn them.',
      'If you seek a fight, the night will find you soon enough.',
      'Every creature out there has a weakness. Learn it or die.',
    ],
  },
  {
    match: /\b(build|wall|fortif|tower|gate|barricade|palisade)\b/i,
    replies: [
      'Walls save lives. I have seen too many die for lack of timber.',
      'Fortify what you can. The dead test every weakness.',
    ],
  },
  {
    match: /\b(help|aid|assist|save|protect|defend)\b/i,
    replies: [
      'Help is earned, not given. Prove yourself and the order stands with you.',
      'We all need aid in these times. What can you offer in return?',
    ],
  },
  {
    match: /\b(thank|appreciate|grateful)\b/i,
    replies: [
      'Save your thanks. Survive the night — that is gratitude enough.',
      'Words cost nothing. Deeds are what I remember.',
    ],
  },
  {
    match: /\b(die|death|doom|end|hopeless|lost|give up)\b/i,
    replies: [
      'Despair is a luxury the living cannot afford. Get up and fight.',
      'We all feel it. The difference is who keeps standing.',
    ],
  },
];

function generateQuest(ctx: DialogueContext): NonNullable<DMDialogueResponse['questOffer']> {
  const scale = 1 + Math.floor((ctx.worldContext.day + ctx.playerLevel) / 4) * 0.25;
  const role = `${ctx.npcRole} ${ctx.faction}`.toLowerCase();
  const biomeLabel = ctx.worldContext.biome.replace('_', ' ');

  // 1. Stablemasters & Ostlers -> road clearing, predator culling, paddock timber & bridges
  if (role.includes('stable') || role.includes('ostler') || role.includes('mount')) {
    const r = Math.random();
    if (r < 0.45) {
      const target = Math.random() < 0.6 ? 'blight_hound' : 'dire_bat';
      const count = clampInt(3 * scale, 2, 10);
      return {
        title: `Clear the Bridle Roads`,
        description: `My steeds refuse to bolt near ${KILL_LABELS[target].toLowerCase()}. Cull ${count} of them around the ${biomeLabel} approaches.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(55 * scale, 25, 210),
        rewardXp: clampInt(95 * scale, 45, 380),
      };
    }
    if (r < 0.75) {
      const count = clampInt(4 * scale, 2, 12);
      return {
        title: `Repair Rider Roads`,
        description: `Lay ${count} Cobblestone paths or Timber Bridges so mounts can gallop cleanly across the frontier.`,
        objectiveType: 'build',
        targetKey: Math.random() < 0.65 ? 'cobble_path' : 'wood_bridge',
        targetCount: count,
        rewardGold: clampInt(48 * scale, 20, 175),
        rewardXp: clampInt(85 * scale, 35, 320),
      };
    }
    const count = clampInt(8 * scale, 4, 22);
    return {
      title: `Paddock Timber & Fodder`,
      description: `Bring ${count} Timber Logs so I can shore up the stable stalls before nightfall.`,
      objectiveType: 'gather',
      targetKey: 'wood',
      targetCount: count,
      rewardGold: clampInt(40 * scale, 18, 150),
      rewardXp: clampInt(75 * scale, 30, 280),
    };
  }

  // 2. Merchants, Quartermasters & Millhands -> ore/berries/wood supply runs & bridge logistics
  if (role.includes('merchant') || role.includes('quartermaster') || role.includes('mill')) {
    const r = Math.random();
    if (r < 0.7) {
      const choices: Array<[string, string]> = [
        ['iron_ore', 'Raw Iron Ore'],
        ['wood', 'Timber Logs'],
        ['berries', 'Wild Berries'],
        ['stone', 'Granite Blocks'],
      ];
      const [key, label] = pick(choices);
      const count = clampInt((key === 'iron_ore' ? 5 : 8) * scale, 3, 20);
      return {
        title: `Caravan Ledger: ${label}`,
        description: `Trade stockpiles are running thin. Supply ${count} ${label.toLowerCase()} for the village stores.`,
        objectiveType: 'gather',
        targetKey: key,
        targetCount: count,
        rewardGold: clampInt(52 * scale, 22, 190),
        rewardXp: clampInt(80 * scale, 35, 310),
      };
    }
    const count = clampInt(3 * scale, 2, 8);
    return {
      title: `Open the Trade Crossing`,
      description: `Build ${count} Timber Bridges or stone paths so supply wagons can cross safely.`,
      objectiveType: 'build',
      targetKey: 'wood_bridge',
      targetCount: count,
      rewardGold: clampInt(50 * scale, 20, 180),
      rewardXp: clampInt(85 * scale, 35, 320),
    };
  }

  // 3. Scholars, Hermits, Archivists & Acolytes -> runestones, shadow_herb, necromancers & wraiths
  if (role.includes('scholar') || role.includes('hermit') || role.includes('archivist') || role.includes('acolyte') || role.includes('patron')) {
    const r = Math.random();
    if (r < 0.5) {
      const target = Math.random() < 0.45 ? 'wraith' : Math.random() < 0.5 ? 'necromancer' : 'fog_stalker';
      const count = target === 'necromancer' ? clampInt(1 * scale, 1, 3) : clampInt(3 * scale, 2, 8);
      return {
        title: `Purge the Unholy Tether`,
        description: `The wards shudder. Banish ${count} ${KILL_LABELS[target]?.toLowerCase() ?? target.replace('_', ' ')} feeding on the ${biomeLabel}.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(75 * scale, 30, 260),
        rewardXp: clampInt(135 * scale, 55, 450),
      };
    }
    const useRune = Math.random() < 0.55;
    const key = useRune ? 'runestone' : 'shadow_herb';
    const count = clampInt((useRune ? 3 : 5) * scale, 2, 14);
    return {
      title: useRune ? `Resonating Runestones` : `Miasma Reagent Harvest`,
      description: `Collect ${count} ${GATHER_TARGETS[key].toLowerCase()} so our wards hold against the Blood Moon.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(62 * scale, 25, 220),
      rewardXp: clampInt(110 * scale, 45, 390),
    };
  }

  // 4. Guild Commanders, Militiamen, Scouts & Rangers -> high-value combat bounties & watchtowers
  if (
    role.includes('guild') ||
    role.includes('commander') ||
    role.includes('knight') ||
    role.includes('militia') ||
    role.includes('scout') ||
    role.includes('tracker') ||
    role.includes('herbalist')
  ) {
    const r = Math.random();
    if (r < 0.65) {
      const martialPool = role.includes('scout') || role.includes('tracker')
        ? ['bone_archer', 'fog_stalker', 'blight_hound']
        : ['crypt_knight', 'bone_archer', 'corpse', 'fog_stalker'];
      const target = pick(martialPool);
      const count = clampInt((target === 'crypt_knight' ? 2 : 4) * scale, 1, 12);
      return {
        title: `Bounty: ${KILL_LABELS[target] ?? target}`,
        description: `Eliminate ${count} ${(KILL_LABELS[target] ?? target).toLowerCase()} menacing the ${biomeLabel} patrol routes.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(65 * scale, 28, 240),
        rewardXp: clampInt(120 * scale, 50, 420),
      };
    }
    if (r < 0.85) {
      const count = clampInt(2 * scale, 1, 5);
      return {
        title: `Raise Perimeter Sentries`,
        description: `Erect ${count} Sentry Brazier Watchtowers to bolster frontier fire lines.`,
        objectiveType: 'build',
        targetKey: 'watchtower',
        targetCount: count,
        rewardGold: clampInt(70 * scale, 30, 230),
        rewardXp: clampInt(115 * scale, 45, 380),
      };
    }
    return {
      title: 'Hold the Night Watch',
      description: 'Stand unbroken through a full night cycle and report back at dawn.',
      objectiveType: 'survive_night',
      targetKey: 'night',
      targetCount: 1,
      rewardGold: clampInt(80 * scale, 35, 260),
      rewardXp: clampInt(155 * scale, 65, 500),
    };
  }

  // 5. Village Elders, Stewards & Townfolk -> housing, walls, torches, stone & local defense
  const roll = Math.random();
  if (roll < 0.45) {
    const buildChoices: Array<[string, string]> = [
      ['wood_wall', 'Timber Palisade walls'],
      ['stone_wall', 'Bastion Stone walls'],
      ['torch_post', 'Brazier Torches'],
      ['door', 'Timber Doors'],
    ];
    const [key, label] = pick(buildChoices);
    const count = clampInt((key === 'door' ? 2 : 4) * scale, 1, 10);
    return {
      title: `Village Upkeep: ${label}`,
      description: `Help our settlement endure by raising ${count} ${label} around town or your stronghold.`,
      objectiveType: 'build',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(48 * scale, 20, 185),
      rewardXp: clampInt(90 * scale, 35, 340),
    };
  }
  if (roll < 0.78) {
    const target = pick(['corpse', 'blight_hound', 'bone_archer']);
    const count = clampInt(4 * scale, 2, 10);
    return {
      title: `Defend the Village Outskirts`,
      description: `Drive off ${count} ${KILL_LABELS[target].toLowerCase()} prowling outside our gates.`,
      objectiveType: 'kill',
      targetKey: target,
      targetCount: count,
      rewardGold: clampInt(50 * scale, 22, 195),
      rewardXp: clampInt(95 * scale, 40, 360),
    };
  }
  const [gKey, gLabel] = pick(Object.entries(GATHER_TARGETS));
  const count = clampInt(6 * scale, 2, 18);
  return {
    title: `Town Requisition: ${gLabel}`,
    description: `Gather ${count} ${gLabel.toLowerCase()} to aid the village households.`,
    objectiveType: 'gather',
    targetKey: gKey,
    targetCount: count,
    rewardGold: clampInt(42 * scale, 18, 165),
    rewardXp: clampInt(80 * scale, 30, 300),
  };
}

function generateTrade(ctx: DialogueContext): DMDialogueResponse['tradeOffer'] {
  const catalog = getProfessionTradeCatalog({
    occupation: ctx.occupation,
    faction: ctx.faction,
    roleTitle: ctx.npcRole,
    canTrade: ctx.canTrade,
  }).filter((it) => it.kind !== 'backpack');
  if (catalog.length === 0) return null;
  const item = pick(catalog);
  const count = 1 + Math.floor(Math.random() * item.maxCount);
  const cost = clampInt(item.baseCost * count * (0.9 + Math.random() * 0.25), 1, 260);
  return {
    giveItemId: item.id,
    giveCount: count,
    costGold: cost,
    label: item.label,
  };
}

export function generateDialogue(ctx: DialogueContext): DMDialogueResponse {
  const tier = standingTier(ctx.factionRep);
  const msg = ctx.playerMessage.toLowerCase().trim();
  const hostile = tier === 'hostile';

  let replyText: string;
  let mood = pick(MOODS);

  if (hostile) {
    if (/\b(trade|buy|sell|shop|goods|wares?)\b/i.test(msg)) {
      replyText = pick(REFUSE_TRADE);
      mood = 'Cold';
    } else if (/\b(join|recruit|follow|come with)\b/i.test(msg)) {
      replyText = pick(REFUSE_RECRUIT);
      mood = 'Cold';
    } else {
      replyText = `${pick(OPENERS.hostile)} ${pick(GENERIC_REPLIES)}`;
      mood = 'Cold';
    }

    return {
      reply: replyText,
      mood,
      willingToJoin: false,
      questOffer: null,
      tradeOffer: null,
    };
  }

  const opener = pick(OPENERS[tier]);
  let body = pick(GENERIC_REPLIES);
  let shouldOfferQuest = false;
  let shouldOfferTrade = false;
  let willingToJoin = false;

  const matched = PLAYER_KEYWORDS.find((k) => k.match.test(msg));
  if (matched) {
    body = pick(matched.replies);
    if (matched === PLAYER_KEYWORDS[0]) shouldOfferQuest = true;
    if (matched === PLAYER_KEYWORDS[1] && ctx.canTrade) shouldOfferTrade = true;
    if (matched === PLAYER_KEYWORDS[2] && ctx.canRecruit) willingToJoin = true;
  } else {
    const weatherKey = Object.keys(WEATHER_REPLIES).find((w) => msg.includes(w));
    if (weatherKey && WEATHER_REPLIES[weatherKey]) {
      body = pick(WEATHER_REPLIES[weatherKey]);
    }

    const phaseKey = Object.keys(PHASE_REPLIES).find((p) => msg.includes(p.toLowerCase()));
    if (phaseKey && PHASE_REPLIES[phaseKey]) {
      body = pick(PHASE_REPLIES[phaseKey]);
    }
  }

  if (chance(0.12)) shouldOfferQuest = true;
  if (ctx.canTrade && chance(0.1)) shouldOfferTrade = true;
  if (ctx.canRecruit && chance(0.08)) willingToJoin = true;

  if (tier === 'friendly' || tier === 'honored' || tier === 'exalted') {
    if (chance(0.15)) willingToJoin = ctx.canRecruit ? true : willingToJoin;
  }

  const questLead = shouldOfferQuest ? ' ' + pick(QUEST_LEADS) : '';
  const tradeLead = shouldOfferTrade ? ' ' + pick(TRADE_LEADS) : '';

  replyText = `${opener} ${body}${questLead}${tradeLead}`;

  if (replyText.length > 280) {
    replyText = replyText.slice(0, 277) + '...';
  }

  return {
    reply: replyText,
    mood,
    willingToJoin,
    questOffer: shouldOfferQuest ? generateQuest(ctx) : null,
    tradeOffer: shouldOfferTrade ? generateTrade(ctx) : null,
  };
}

const CHRONICLE_TEMPLATES: Record<string, string[]> = {
  dawn: [
    'Day {day} breaks grey and cold over the {biome}. The dead retreat into shadow.',
    'Pale light touches the {biome}. You have survived another night, {name}.',
    'The Ember flickers — day {day} begins. The fog does not fully recede.',
  ],
  dusk: [
    'The sun bleeds into the horizon. Shadows crawl longer across the {biome}.',
    'Dusk bells echo. Whatever you have not built, it is too late now.',
    'The light dies. Light your braziers, {name}. The dead are stirring.',
  ],
  night: [
    'Night falls on the {biome}. The fog breathes with hunger.',
    'Darkness swallows the land. You hear shuffling beyond the walls.',
    'The long night begins. Hold fast, {name} — dawn is far away.',
  ],
  weather: [
    'The sky shifts. {weather} settles over the {biome} like a shroud.',
    'A change in the air — {weather} now grips the {biome}.',
    'The elements turn. {weather} will test your preparations, {name}.',
  ],
  level: [
    '{name} grows stronger. The Ember God watches with fading pride.',
    'Power flows through your veins. Day {day}, and you endure still.',
  ],
  death: [
    'The Hearth pulls you back from the void. Rise, {name} — your work is unfinished.',
    'Death releases its grip. Aurelion\'s ember burns low to save you once more.',
  ],
  fallback: [
    'The world turns. Day {day}, {weather}, and the dead wait patiently.',
    'A moment of stillness in the {biome}. Use it well, {name}.',
    'The Ember pulses. {structures} structures stand. {colonists} souls depend on you.',
  ],
};

export function generateChronicle(params: {
  eventType: string;
  day: number;
  weather: string;
  biome: string;
  colonists: number;
  kills: number;
  playerHpPct?: number;
  playerName?: string;
  structures?: number;
}): string {
  const { eventType, day, weather, biome, colonists, kills, playerHpPct, playerName, structures } = params;
  const key = eventType.toLowerCase().includes('dawn') || eventType === 'dawn'
    ? 'dawn'
    : eventType.toLowerCase().includes('dusk')
      ? 'dusk'
      : eventType.toLowerCase().includes('night')
        ? 'night'
        : eventType.toLowerCase().includes('weather')
          ? 'weather'
          : eventType.toLowerCase().includes('level')
            ? 'level'
            : eventType.toLowerCase().includes('death') || eventType.toLowerCase().includes('respawn')
              ? 'death'
              : 'fallback';

  const templates = CHRONICLE_TEMPLATES[key] || CHRONICLE_TEMPLATES.fallback;
  let text = pick(templates);

  text = text
    .replace(/\{day\}/g, String(day))
    .replace(/\{weather\}/g, weather.replace(/_/g, ' '))
    .replace(/\{biome\}/g, biome.replace(/_/g, ' '))
    .replace(/\{colonists\}/g, String(colonists))
    .replace(/\{kills\}/g, String(kills))
    .replace(/\{structures\}/g, String(structures ?? 0))
    .replace(/\{hp\}/g, String(playerHpPct ?? 100))
    .replace(/\{name\}/g, playerName ?? 'Traveler');

  if (playerHpPct !== undefined && playerHpPct < 30 && key === 'fallback') {
    text += ' Your wounds are grievous — seek healing or the Hearth.';
  }

  return text;
}

export function generateNpcGreeting(ctx: DialogueContext): { text: string; mood: string } {
  const tier = standingTier(ctx.factionRep);
  if (tier === 'hostile') {
    return {
      text: `Keep your distance, outsider. Your standing with ${ctx.factionName} is poor — earn our trust or offer tribute before asking favors.`,
      mood: 'Guarded',
    };
  }
  if (ctx.faction === 'patron') {
    return { text: 'The ember flickers, child of another world. What burdens your spirit before the dark closes in?', mood: 'Watchful' };
  }
  if (ctx.faction === 'merchant' || ctx.faction === 'guild') {
    return { text: `Well met under ${ctx.factionName} banners. Looking to trade, take a contract, or hear news of the roads?`, mood: 'Cordial' };
  }
  return { text: 'Keep your lantern low. What brings you out past the palisades?', mood: 'Watchful' };
}
