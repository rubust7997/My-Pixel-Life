import { FactionId, LanguageId, RaceId, WorldNPC } from '../types/game';

export const ALL_LANGUAGE_IDS: LanguageId[] = [
  'common',
  'elvish',
  'dwarvish',
  'wildborn',
  'ashen',
  'beast',
];

export interface LanguageMeta {
  id: LanguageId;
  name: string;
  shortName: string;
  speakers: string;
  primerItemId: string;
  primerName: string;
  syllables: string[];
  gestures: string[];
  accentColor: string;
}

export const LANGUAGE_META: Record<LanguageId, LanguageMeta> = {
  common: {
    id: 'common',
    name: 'Crown Common',
    shortName: 'Common',
    speakers: 'Settlement folk, Guildwardens, Hearthwardens & traveling merchants',
    primerItemId: 'primer_common',
    primerName: 'Crown Common Lexicon',
    syllables: ['har', 'ven', 'stead', 'mor', 'al', 'bret', 'cor', 'thane', 'ward', 'sel'],
    gestures: [
      'taps the flat of a palm against their breastplate',
      'tilts their chin toward the hearth-smoke',
      'holds up three fingers in a guild tally sign',
      'gestures calmly along the cobbled road',
    ],
    accentColor: '#f2cf78',
  },
  elvish: {
    id: 'elvish',
    name: 'Sylvan Elvish',
    shortName: 'Elvish',
    speakers: 'Elves, Verdant Circle druids & canopy rangers',
    primerItemId: 'primer_elvish',
    primerName: 'Sylvan Elvish Leaf-Codex',
    syllables: ['ael', 'syl', 'lira', 'thae', 'vael', 'nor', 'iel', 'faen', 'myr', 'sula'],
    gestures: [
      'presses two fingers gently over their heartwood clasp',
      'traces a slow spiral in the air like falling leaves',
      'inclines their head toward the nearest living tree',
      'parts their hands softly in a grove greeting',
    ],
    accentColor: '#7be0a5',
  },
  dwarvish: {
    id: 'dwarvish',
    name: 'Khazad Runetongue',
    shortName: 'Dwarvish',
    speakers: 'Dwarves, Ironhammer Syndicate miners & runic smiths',
    primerItemId: 'primer_dwarvish',
    primerName: 'Khazad Stone-Primer',
    syllables: ['khaz', 'dorn', 'bruk', 'grum', 'krag', 'thok', 'baraz', 'zorn', 'kulk', 'drak'],
    gestures: [
      'strikes a closed fist once against their sternum',
      'runs a thumb firmly over a carved hammer badge',
      'squints steadily while weighing iron in one palm',
      'stamps a heavy boot in rhythmic stone-count',
    ],
    accentColor: '#e8a86b',
  },
  wildborn: {
    id: 'wildborn',
    name: 'Warrenspeak',
    shortName: 'Wildborn',
    speakers: 'Goblins, Orcs, Kobolds, Slimes & the Ironfang Horde',
    primerItemId: 'primer_wildborn',
    primerName: 'Warren Pictograph Scroll',
    syllables: ['grak', 'zog', 'krik', 'snag', 'blor', 'tusk', 'skrit', 'mok', 'vuk', 'gash'],
    gestures: [
      'bares teeth sharply while slapping a jagged fang-charm',
      'thumps their chest twice and points toward the warren ditch',
      'sniffs the wind and crouches defensively',
      'scratches three clan marks across the dirt',
    ],
    accentColor: '#a3d95b',
  },
  ashen: {
    id: 'ashen',
    name: 'Ashen Cant',
    shortName: 'Ashen',
    speakers: 'Ashborn, Undead Scribes, Ashen Order, Collegium & Ember Patron',
    primerItemId: 'primer_ashen',
    primerName: 'Ashen Cant Grimoire',
    syllables: ['ash', 'cinder', 'vorn', 'nyx', 'sol', 'umbra', 'keth', 'pyre', 'orim', 'ves'],
    gestures: [
      'draws an ember sigil slowly between thumb and forefinger',
      'bows slightly as pale ash drifts from their sleeve',
      'clasps both wrists in the First Flame ward',
      'points toward the horizon where dusk meets cinder',
    ],
    accentColor: '#c99df2',
  },
  beast: {
    id: 'beast',
    name: 'Primal Beast-Speech',
    shortName: 'Beast-Speech',
    speakers: 'Wolves, Bears, Deer, Crows & awakened spirits of the Wilds',
    primerItemId: 'primer_beast',
    primerName: 'Beast-Track & Scent Notes',
    syllables: ['grr', 'ruff', 'caw', 'huff', 'snarl', 'chirr', 'low-growl', 'pant', 'hoot', 'yip'],
    gestures: [
      'lowers their ears and watches your posture intently',
      'scratches the ground twice with slow deliberation',
      'tilts their head sideways, listening to the wind',
      'chuffs softly and steps back a measured pace',
    ],
    accentColor: '#8cd4e8',
  },
};

export function getInitialLanguageProficiencies(race: RaceId | undefined): Record<LanguageId, number> {
  const base: Record<LanguageId, number> = {
    common: 0,
    elvish: 0,
    dwarvish: 0,
    wildborn: 0,
    ashen: 0,
    beast: 0,
  };
  switch (race) {
    case 'human':
      return { ...base, common: 100, elvish: 8, dwarvish: 12, ashen: 5, beast: 5 };
    case 'elf':
      return { ...base, elvish: 100, common: 24, beast: 18, ashen: 10 };
    case 'dwarf':
      return { ...base, dwarvish: 100, common: 24, ashen: 5 };
    case 'ashborn':
      return { ...base, ashen: 100, common: 28, elvish: 10, wildborn: 8 };
    case 'goblin':
    case 'orc':
    case 'slime':
      return { ...base, wildborn: 100, beast: 15, common: 5 };
    case 'kobold':
      return { ...base, wildborn: 100, dwarvish: 16, beast: 12 };
    case 'skeleton':
      return { ...base, ashen: 100, wildborn: 18, common: 14 };
    case 'crow':
      return { ...base, beast: 100, common: 14, wildborn: 8 };
    case 'wolf':
    case 'bear':
    case 'deer':
      return { ...base, beast: 100 };
    default:
      return { ...base, common: 100 };
  }
}

export function normalizeLanguageMap(
  race: RaceId | undefined,
  existing?: Partial<Record<LanguageId, number>>
): Record<LanguageId, number> {
  const init = getInitialLanguageProficiencies(race);
  const out = { ...init };
  if (existing) {
    for (const id of ALL_LANGUAGE_IDS) {
      const val = existing[id];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        out[id] = Math.max(init[id] === 100 ? 100 : 0, Math.min(100, Math.round(val)));
      }
    }
  }
  return out;
}

export function getNpcSpokenLanguage(npc: {
  race?: RaceId;
  faction?: string;
  factionId?: FactionId;
  occupation?: WorldNPC['occupation'];
  roleTitle?: string;
  name?: string;
}): LanguageId {
  if (npc.faction === 'patron') return 'ashen';
  if (npc.race === 'wolf' || npc.race === 'bear' || npc.race === 'deer' || npc.race === 'crow') {
    return 'beast';
  }
  if (
    npc.factionId === 'monster_horde' ||
    npc.race === 'goblin' ||
    npc.race === 'orc' ||
    npc.race === 'kobold' ||
    npc.race === 'slime'
  ) {
    return 'wildborn';
  }
  if (npc.race === 'elf' || npc.factionId === 'verdant_circle') return 'elvish';
  if (npc.race === 'dwarf' || npc.factionId === 'iron_syndicate') return 'dwarvish';
  if (
    npc.race === 'ashborn' ||
    npc.race === 'skeleton' ||
    npc.factionId === 'ashen_order' ||
    npc.factionId === 'arcane_collegium'
  ) {
    return 'ashen';
  }
  const role = (npc.roleTitle ?? '').toLowerCase();
  if (role.includes('druid') || role.includes('verdant')) return 'elvish';
  if (role.includes('coven') || role.includes('emissary') || role.includes('scholar')) return 'ashen';
  if (role.includes('warren') || role.includes('warchief') || role.includes('goblin') || role.includes('orc')) {
    return 'wildborn';
  }
  return 'common';
}

export function getComprehensionTier(fluency: number): {
  label: string;
  color: string;
  canTradeFluently: boolean;
  canAcceptDeepLore: boolean;
  canCourtFluently: boolean;
} {
  if (fluency >= 85) {
    return {
      label: 'Fluent',
      color: '#87d699',
      canTradeFluently: true,
      canAcceptDeepLore: true,
      canCourtFluently: true,
    };
  }
  if (fluency >= 50) {
    return {
      label: 'Conversational',
      color: '#f2cf78',
      canTradeFluently: true,
      canAcceptDeepLore: true,
      canCourtFluently: false,
    };
  }
  if (fluency >= 25) {
    return {
      label: 'Halting',
      color: '#e8a86b',
      canTradeFluently: true,
      canAcceptDeepLore: false,
      canCourtFluently: false,
    };
  }
  return {
    label: 'Foreign',
    color: '#ef8a7e',
    canTradeFluently: false,
    canAcceptDeepLore: false,
    canCourtFluently: false,
  };
}

function hashWord(word: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface TranslatedSpeechResult {
  text: string;
  languageId: LanguageId;
  languageName: string;
  fluency: number;
  obscured: boolean;
  comprehensionLabel: string;
}

/**
 * Transforms an NPC line through the active universal language barrier based on
 * the speaker's native tongue and the player's current fluency (0..100).
 * Every race (humanoid, monster, animal) follows the exact same rule and can
 * learn all tongues toward 100% fluency.
 */
export function translateTextForLanguageFluency(
  rawText: string,
  languageId: LanguageId,
  fluency: number,
  options?: { isPatron?: boolean; speakerName?: string }
): TranslatedSpeechResult {
  const clamped = Math.max(0, Math.min(100, Math.round(fluency)));
  const meta = LANGUAGE_META[languageId];
  const tier = getComprehensionTier(clamped);

  if (clamped >= 85 || !rawText.trim()) {
    return {
      text: rawText,
      languageId,
      languageName: meta.name,
      fluency: clamped,
      obscured: false,
      comprehensionLabel: tier.label,
    };
  }

  // How much of each word passes through clearly
  const passChance = clamped >= 50 ? 0.68 : clamped >= 25 ? 0.35 : 0.08;
  const tokens = rawText.split(/(\s+)/);
  let wordIndex = 0;

  const transformed = tokens
    .map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const match = /^([^A-Za-z0-9]*)([A-Za-z0-9'-]+)([^A-Za-z0-9]*)$/.exec(tok);
      if (!match) return tok;
      const [, prefix, core, suffix] = match;
      const idx = wordIndex++;
      const h = hashWord(core.toLowerCase(), idx * 17 + languageId.length);
      const roll = (h % 100) / 100;

      // Always keep numbers or ultra-short glue words at higher fluency
      if (/^\d+$/.test(core)) return tok;
      if (clamped >= 25 && core.length <= 2) return tok;

      if (roll < passChance) {
        return tok;
      }

      const syl1 = meta.syllables[h % meta.syllables.length];
      const syl2 = meta.syllables[(h >> 5) % meta.syllables.length];
      let foreignWord = core.length > 6 ? `${syl1}-${syl2}` : syl1;
      if (core[0] === core[0].toUpperCase() && core[0] !== core[0].toLowerCase()) {
        foreignWord = foreignWord.charAt(0).toUpperCase() + foreignWord.slice(1);
      }
      return `${prefix}${foreignWord}${suffix}`;
    })
    .join('');

  const gesture = meta.gestures[hashWord(rawText.slice(0, 24), clamped) % meta.gestures.length];
  let finalText = `${transformed} *(${gesture})*`;

  // Aurelion's Soul-Spark carries faint translated meaning so the player is never soft-locked on quests
  if (options?.isPatron && clamped < 50) {
    const cleanGist = rawText.length > 120 ? `${rawText.slice(0, 117).trim()}...` : rawText;
    finalText = `${transformed} *(${gesture})*\n[Soul-Spark Echo: "${cleanGist}"]`;
  }

  return {
    text: finalText,
    languageId,
    languageName: meta.name,
    fluency: clamped,
    obscured: true,
    comprehensionLabel: tier.label,
  };
}

export function getFluencyGainForInteraction(currentFluency: number, mode: 'chat' | 'practice' | 'primer'): number {
  if (currentFluency >= 100) return 0;
  if (mode === 'primer') {
    return currentFluency < 50 ? 20 : 14;
  }
  if (mode === 'practice') {
    return currentFluency < 40 ? 12 : currentFluency < 75 ? 9 : 6;
  }
  return currentFluency < 35 ? 5 : currentFluency < 70 ? 4 : 3;
}
