import { DMDialogueResponse, FactionId, Quest } from '../types/game';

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

const TRADE_ITEMS: { id: string; label: string; baseCost: number; maxCount: number }[] = [
  { id: 'iron_ore', label: 'Raw Iron Ore', baseCost: 8, maxCount: 6 },
  { id: 'runestone', label: 'Runestone Shard', baseCost: 22, maxCount: 3 },
  { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 5, maxCount: 5 },
  { id: 'bolt_bundle', label: 'Steel Crossbow Bolts', baseCost: 7, maxCount: 4 },
  { id: 'bread', label: 'Hearth Rations', baseCost: 10, maxCount: 4 },
  { id: 'healing_salve', label: 'Sunroot Salve', baseCost: 18, maxCount: 3 },
  { id: 'mana_vial', label: 'Aether Vial', baseCost: 16, maxCount: 3 },
  { id: 'wheat_seed', label: 'Wheat Seeds', baseCost: 4, maxCount: 5 },
  { id: 'sunroot_seed', label: 'Sunroot Spores', baseCost: 5, maxCount: 5 },
  { id: 'nightshade_seed', label: 'Nightshade Seeds', baseCost: 6, maxCount: 5 },
  { id: 'shovel', label: 'Iron Spade', baseCost: 12, maxCount: 1 },
];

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
  const roll = Math.random();

  if (roll < 0.4) {
    const target = pick(KILL_TARGETS);
    const count = clampInt(3 * scale, 1, 12);
    return {
      title: `${KILL_LABELS[target]} on the March`,
      description: `Slay ${count} ${KILL_LABELS[target].toLowerCase()} threatening the ${ctx.worldContext.biome.replace('_', ' ')} region.`,
      objectiveType: 'kill',
      targetKey: target,
      targetCount: count,
      rewardGold: clampInt(50 * scale, 20, 200),
      rewardXp: clampInt(100 * scale, 40, 400),
    };
  }

  if (roll < 0.7) {
    const entries = Object.entries(GATHER_TARGETS);
    const [key, label] = pick(entries);
    const count = clampInt(6 * scale, 1, 20);
    return {
      title: `Requisition: ${label}`,
      description: `Gather ${count} ${label.toLowerCase()} from the wilds and bring proof of your haul.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(40 * scale, 15, 160),
      rewardXp: clampInt(75 * scale, 30, 300),
    };
  }

  if (roll < 0.9) {
    const entries = Object.entries(BUILD_TARGETS);
    const [key, label] = pick(entries);
    const count = clampInt(4 * scale, 1, 10);
    return {
      title: `Raise ${label}`,
      description: `Construct ${count} ${label} to fortify the bastion perimeter.`,
      objectiveType: 'build',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(45 * scale, 20, 180),
      rewardXp: clampInt(85 * scale, 35, 340),
    };
  }

  return {
    title: 'Endure the Long Night',
    description: 'Survive through a full night cycle without falling to the undead.',
    objectiveType: 'survive_night',
    targetKey: 'night',
    targetCount: 1,
    rewardGold: clampInt(75 * scale, 30, 250),
    rewardXp: clampInt(150 * scale, 60, 500),
  };
}

function generateTrade(ctx: DialogueContext): NonNullable<DMDialogueResponse['tradeOffer']> {
  const item = pick(TRADE_ITEMS);
  const count = 1 + Math.floor(Math.random() * item.maxCount);
  const cost = clampInt(item.baseCost * count * (0.9 + Math.random() * 0.3), 1, 200);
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
