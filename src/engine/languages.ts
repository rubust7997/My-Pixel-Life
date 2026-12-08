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

/**
 * Practice gain when rehearsing a tongue directly with a native-speaking NPC.
 * Studying a book/phrasebook beforehand grants a Prepared Study charge (+50% fluency gain).
 */
export function getPracticeFluencyGain(currentFluency: number, hasStudyCharge: boolean): number {
  if (currentFluency >= 100) return 0;
  if (hasStudyCharge) {
    return currentFluency < 40 ? 18 : currentFluency < 75 ? 14 : 9;
  }
  if (currentFluency < 15) return 5;
  if (currentFluency < 40) return 10;
  if (currentFluency < 75) return 8;
  return 5;
}

export type LanguageBookTier = 'phrasebook' | 'primer' | 'tome';

export interface LanguageStudyItemMeta {
  id: string;
  languageId: LanguageId;
  tier: LanguageBookTier;
  tierLabel: string;
  name: string;
  description: string;
  fluencyGain: number;
  maxFluency: number;
  studyCharges: number;
  baseCopper: number;
  weight: number;
  whereToFind: string;
}

export const LANGUAGE_STUDY_ITEMS: Record<string, LanguageStudyItemMeta> = {
  // ---- TIER 1: POCKET PHRASEBOOKS & FLASHCARDS (Novice, up to 50%) ----
  phrasebook_common: {
    id: 'phrasebook_common',
    languageId: 'common',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Roadside Common Flashcards',
    description:
      'Charcoal-sketched trade cards for greetings, coins, bread, and road signs. Study for +12% Crown Common (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 260,
    weight: 0.25,
    whereToFind: 'All market stalls, merchants, tavernkeepers, bandit drops, or craft by hand',
  },
  phrasebook_elvish: {
    id: 'phrasebook_elvish',
    languageId: 'elvish',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Sylvan Leaf-Sign Pamphlet',
    description:
      'Pressed birch-bark notes illustrating grove greetings and herb names. Study for +12% Sylvan Elvish (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 280,
    weight: 0.25,
    whereToFind: 'Market stalls, apothecaries, tavernkeepers, merchants, or craft by hand',
  },
  phrasebook_dwarvish: {
    id: 'phrasebook_dwarvish',
    languageId: 'dwarvish',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Khazad Tally & Rune Cards',
    description:
      'Oiled-hide rubbings of miner hammer-signs, ore weights, and hearth oaths. Study for +12% Khazad Runetongue (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 280,
    weight: 0.3,
    whereToFind: 'Market stalls, blacksmiths, merchants, tavernkeepers, or craft by hand',
  },
  phrasebook_wildborn: {
    id: 'phrasebook_wildborn',
    languageId: 'wildborn',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Warren Glyph Scrapbook',
    description:
      'Folded charcoal sketches decoding goblin warning marks and orc truce calls. Study for +12% Warrenspeak (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 280,
    weight: 0.25,
    whereToFind: 'Market stalls, merchants, tavernkeepers, goblin/orc drops, or craft by hand',
  },
  phrasebook_ashen: {
    id: 'phrasebook_ashen',
    languageId: 'ashen',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Ember-Veil Pocket Chapbook',
    description:
      'Soot-edged traveler booklet translating Old-Flame sigils and patron idioms. Study for +12% Ashen Cant (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 300,
    weight: 0.25,
    whereToFind: 'Market stalls, scholars, emissaries, undead/necromancer drops, or craft by hand',
  },
  phrasebook_beast: {
    id: 'phrasebook_beast',
    languageId: 'beast',
    tier: 'phrasebook',
    tierLabel: 'Novice Phrasebook',
    name: 'Hunter Call & Ear-Sign Sketchbook',
    description:
      'Field drawings of wolf tails, crow cries, and stag posture across the wilds. Study for +12% Primal Beast-Speech (up to 50%) & +1 Prepared Practice.',
    fluencyGain: 12,
    maxFluency: 50,
    studyCharges: 1,
    baseCopper: 260,
    weight: 0.2,
    whereToFind: 'Market stalls, hunters, merchants, wild drops, or craft by hand',
  },

  // ---- TIER 2: ILLUSTRATED PRIMERS & LEXICONS (Intermediate, up to 85%) ----
  primer_common: {
    id: 'primer_common',
    languageId: 'common',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Crown Common Lexicon',
    description:
      'Illustrated frontier lexicon with guild contracts, idioms, and proper etiquette. Study for +22% Crown Common (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 720,
    weight: 0.5,
    whereToFind: 'Merchants, elders, scholars, market stalls & bandit elites',
  },
  primer_elvish: {
    id: 'primer_elvish',
    languageId: 'elvish',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Sylvan Elvish Leaf-Codex',
    description:
      'Pressed-bark grammar scroll detailing poetic cadence and druidical speech. Study for +22% Sylvan Elvish (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 780,
    weight: 0.5,
    whereToFind: 'Apothecaries, scholars, elders, merchants & agrarian/marsh markets',
  },
  primer_dwarvish: {
    id: 'primer_dwarvish',
    languageId: 'dwarvish',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Khazad Stone-Primer',
    description:
      'Chisel-marked rune slate explaining smith-guild syntax and clan titles. Study for +22% Khazad Runetongue (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 780,
    weight: 0.6,
    whereToFind: 'Blacksmiths, elders, merchants, scholars & mining forge markets',
  },
  primer_wildborn: {
    id: 'primer_wildborn',
    languageId: 'wildborn',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Warren Pictograph Scroll',
    description:
      'Stitched hide scroll mapping goblin barter jargon and orc war-cant. Study for +22% Warrenspeak (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 780,
    weight: 0.4,
    whereToFind: 'Merchants, emissaries, scholars, market stalls & orc/goblin elites',
  },
  primer_ashen: {
    id: 'primer_ashen',
    languageId: 'ashen',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Ashen Cant Grimoire',
    description:
      'Cinder-stitched treatise on Old-Flame idioms, arcane roots, and coven vows. Study for +22% Ashen Cant (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 860,
    weight: 0.5,
    whereToFind: 'Scholars, emissaries, marsh markets & necromancer drops',
  },
  primer_beast: {
    id: 'primer_beast',
    languageId: 'beast',
    tier: 'primer',
    tierLabel: 'Illustrated Primer',
    name: 'Beast-Track & Scent Notes',
    description:
      'Bound ranger folio decoding pack hierarchy, territorial calls, and omen birds. Study for +22% Primal Beast-Speech (up to 85%) & +2 Prepared Practice.',
    fluencyGain: 22,
    maxFluency: 85,
    studyCharges: 2,
    baseCopper: 740,
    weight: 0.4,
    whereToFind: 'Hunters, elders, merchants, scholars & frontier market stalls',
  },

  // ---- TIER 3: MASTER GRAMMAR TOMES (Mastery, all the way to 100%) ----
  tome_common: {
    id: 'tome_common',
    languageId: 'common',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Royal Rhetoric & Court Codex',
    description:
      'Gilded archive of Crown law, noble prose, and regional dialects. Study for +30% Crown Common (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1550,
    weight: 0.9,
    whereToFind: 'Town elders, scholars, trade-hub stalls & champion bosses',
  },
  tome_elvish: {
    id: 'tome_elvish',
    languageId: 'elvish',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Elder Canopy Verse-Chronicle',
    description:
      'Illuminated song-volume preserving high-elven diplomacy and ancient forest vows. Study for +30% Sylvan Elvish (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1680,
    weight: 0.85,
    whereToFind: 'Scholars, elders, agrarian/marsh hub stalls & ancient bosses',
  },
  tome_dwarvish: {
    id: 'tome_dwarvish',
    languageId: 'dwarvish',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Ironhammer Runic Monolith-Book',
    description:
      'Brass-hinged slate volume of deep-delve legal runes and masterwork inscriptions. Study for +30% Khazad Runetongue (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1680,
    weight: 1.1,
    whereToFind: 'Scholars, elders, mining forge hub stalls & subterranean bosses',
  },
  tome_wildborn: {
    id: 'tome_wildborn',
    languageId: 'wildborn',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Chronicle of the Free Warrens',
    description:
      'Thick bone-clasped saga recording every warren dialect from kobold chirp to orc epic. Study for +30% Warrenspeak (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1650,
    weight: 0.95,
    whereToFind: 'Emissaries, scholars, trade hubs & warlord/champion bosses',
  },
  tome_ashen: {
    id: 'tome_ashen',
    languageId: 'ashen',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Compendium of the First Flame',
    description:
      'Ash-bound master treatise decoding high-patron liturgy and abyssal cipher-script. Study for +30% Ashen Cant (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1850,
    weight: 0.95,
    whereToFind: 'Scholars, emissaries, marsh apothecary hubs & crypt/demon bosses',
  },
  tome_beast: {
    id: 'tome_beast',
    languageId: 'beast',
    tier: 'tome',
    tierLabel: 'Master Tome',
    name: 'Treatise of the Awakened Wilds',
    description:
      'Legendary warden manual on speaking directly with great beasts and spirit flocks. Study for +30% Primal Beast-Speech (up to 100%) & +3 Prepared Practice.',
    fluencyGain: 30,
    maxFluency: 100,
    studyCharges: 3,
    baseCopper: 1600,
    weight: 0.8,
    whereToFind: 'Scholars, elders, frontier markets & apex beast bosses',
  },
};

export const ALL_LANGUAGE_STUDY_ITEM_IDS = Object.keys(LANGUAGE_STUDY_ITEMS);

export function getLanguageStudyItemMeta(itemId: string): LanguageStudyItemMeta | null {
  return LANGUAGE_STUDY_ITEMS[itemId] ?? null;
}

export function isLanguageStudyItem(itemId: string): boolean {
  return Boolean(LANGUAGE_STUDY_ITEMS[itemId]);
}

export function getStudyItemsForLanguage(langId: LanguageId): LanguageStudyItemMeta[] {
  return [
    LANGUAGE_STUDY_ITEMS[`phrasebook_${langId}`],
    LANGUAGE_STUDY_ITEMS[`primer_${langId}`],
    LANGUAGE_STUDY_ITEMS[`tome_${langId}`],
  ].filter(Boolean);
}

/**
 * Starter pocket phrasebook for newly transported non-animal characters so players
 * can experience studying a foreign tongue before their first big conversation.
 */
export function getStarterPhrasebookForRace(race: RaceId): string | null {
  if (race === 'wolf' || race === 'bear' || race === 'deer' || race === 'crow') return null;
  if (race === 'human') return 'phrasebook_ashen'; // Helps study Aurelion's Ashen Cant!
  return 'phrasebook_common'; // Helps non-human races study Crown Common before visiting towns!
}

export interface LanguagePhraseEntry {
  phrase: string;
  pronunciation: string;
  meaning: string;
  gesture: string;
  unlockFluency: number;
}

export const LANGUAGE_PHRASEBOOK_ENTRIES: Record<LanguageId, LanguagePhraseEntry[]> = {
  common: [
    { phrase: 'Har-ven, stead.', pronunciation: 'HAR-ven sted', meaning: 'Peace to your hearth / Hello.', gesture: 'Open palm over chest', unlockFluency: 0 },
    { phrase: 'Bret-cor?', pronunciation: 'BRET-kor', meaning: 'Bread and trade? / How much?', gesture: 'Show two coins flat in palm', unlockFluency: 0 },
    { phrase: 'Al-ward sel.', pronunciation: 'AL-ward sel', meaning: 'I mean no harm; ally on the road.', gesture: 'Lower weapon point to earth', unlockFluency: 25 },
    { phrase: 'Thane mor-stead.', pronunciation: 'THAYN mor-sted', meaning: 'Bring me to the elder or steward.', gesture: 'Beckon toward the town hall', unlockFluency: 50 },
    { phrase: 'Ven-al cor-thane, ward-mor.', pronunciation: 'VEN-al kor-THAYN', meaning: 'By hearth and oath, I pledge my blade.', gesture: 'Fist pressed over breastplate', unlockFluency: 85 },
  ],
  elvish: [
    { phrase: 'Ael-sula.', pronunciation: 'AYL-soo-lah', meaning: 'Green dawn / Gentle greeting.', gesture: 'Two fingers to heartwood clasp', unlockFluency: 0 },
    { phrase: 'Syl-faen?', pronunciation: 'SIL-fayn', meaning: 'May we share / exchange gifts?', gesture: 'Cupped hands tilted upward', unlockFluency: 0 },
    { phrase: 'Lira-nor iel.', pronunciation: 'LEE-rah-nor eel', meaning: 'My step honors the living root.', gesture: 'Slight bow to the nearest tree', unlockFluency: 25 },
    { phrase: 'Thae-myr vael.', pronunciation: 'THAY-meer vayl', meaning: 'A blight stirs beyond the canopy.', gesture: 'Trace a broken leaf-spiral', unlockFluency: 50 },
    { phrase: 'Vael-sula ael-iel, syl-nor.', pronunciation: 'VAYL-soo-lah ayl-EEL', meaning: 'Let leaf and wind witness our bond.', gesture: 'Touch brow, heart, and ground', unlockFluency: 85 },
  ],
  dwarvish: [
    { phrase: 'Khaz-dorn.', pronunciation: 'KAHZ-dorn', meaning: 'Firm stone / Well met.', gesture: 'Single fist strike to sternum', unlockFluency: 0 },
    { phrase: 'Bruk-baraz?', pronunciation: 'BROOK bah-RAHZ', meaning: 'Fair weight / What is your price?', gesture: 'Weigh an invisible ingot', unlockFluency: 0 },
    { phrase: 'Thok-grum krag.', pronunciation: 'THOK-groom krahg', meaning: 'Good steel, honest craft.', gesture: 'Thumb brushed across hammer mark', unlockFluency: 25 },
    { phrase: 'Zorn-kulk drak.', pronunciation: 'ZORN-koolk drahk', meaning: 'Hold the gate — danger below!', gesture: 'Stamp heavy boot twice', unlockFluency: 50 },
    { phrase: 'Baraz-khaz dorn-thok.', pronunciation: 'bah-RAHZ kahz DORN', meaning: 'My word is chiseled in iron.', gesture: 'Clasp forearms firmly', unlockFluency: 85 },
  ],
  wildborn: [
    { phrase: 'Grak-mok!', pronunciation: 'GRAHK-mok', meaning: 'No fight! / I come talking.', gesture: 'Show empty palms wide', unlockFluency: 0 },
    { phrase: 'Snag-krik?', pronunciation: 'SNAHG-krik', meaning: 'Swap shiny / Trade scraps?', gesture: 'Clink metal or hold rations out', unlockFluency: 0 },
    { phrase: 'Zog-tusk vuk.', pronunciation: 'ZOG-toosk vook', meaning: 'Strong warrior, free warren.', gesture: 'Thump chest twice with fist', unlockFluency: 25 },
    { phrase: 'Skrit-blor gash!', pronunciation: 'SKRIT-blor gahsh', meaning: 'Hunters or raiders on the ridge!', gesture: 'Point blade low toward treeline', unlockFluency: 50 },
    { phrase: 'Tusk-mok grak-zog, vuk-vuk!', pronunciation: 'TOOSK-mok GRAHK-zog', meaning: 'Blood-kin of the bone-fire, sworn true.', gesture: 'Touch chin then slap fang-charm', unlockFluency: 85 },
  ],
  ashen: [
    { phrase: 'Ash-ves.', pronunciation: 'AHSH-ves', meaning: 'May your ember endure.', gesture: 'Trace small ember sign in air', unlockFluency: 0 },
    { phrase: 'Orim-keth?', pronunciation: 'OR-im keth', meaning: 'What price does the veil ask?', gesture: 'Turn left palm skyward', unlockFluency: 0 },
    { phrase: 'Sol-umbra nyx.', pronunciation: 'SOL-oom-brah niks', meaning: 'Between light and ash, I walk awake.', gesture: 'Clasp both wrists in ward', unlockFluency: 25 },
    { phrase: 'Pyre-vorn cinder.', pronunciation: 'PYRE-vorn SIN-der', meaning: 'A rift weakens before nightfall.', gesture: 'Touch ash to forefinger', unlockFluency: 50 },
    { phrase: 'Keth-sol orim-ash, vorn-ves.', pronunciation: 'KETH-sol OR-im ahsh', meaning: 'By the First Flame, bind this pact.', gesture: 'Bow head as palms meet', unlockFluency: 85 },
  ],
  beast: [
    { phrase: 'Chirr-huff.', pronunciation: 'CHEER-huhf', meaning: 'Calm air / I am no threat.', gesture: 'Lower posture and blink slowly', unlockFluency: 0 },
    { phrase: 'Yip-pant.', pronunciation: 'YIP-pahnt', meaning: 'Food shared / truce scent.', gesture: 'Place offering on the dirt and step back', unlockFluency: 0 },
    { phrase: 'Low-growl, ruff.', pronunciation: 'low growl + short bark', meaning: 'Respect my trail; stay wary.', gesture: 'Scratch earth twice deliberately', unlockFluency: 25 },
    { phrase: 'Caw-hoot! Snarl!', pronunciation: 'sharp cry + low rumble', meaning: 'Predator upwind — scatter or rally!', gesture: 'Turn chin sharply into the breeze', unlockFluency: 50 },
    { phrase: 'Ruff-chirr-huff.', pronunciation: 'deep breath + steady whine', meaning: 'Pack-sworn under moon and root.', gesture: 'Bow head level with eyes soft', unlockFluency: 85 },
  ],
};

export function getFactionLanguage(factionId: FactionId): LanguageId {
  switch (factionId) {
    case 'verdant_circle':
      return 'elvish';
    case 'iron_syndicate':
      return 'dwarvish';
    case 'monster_horde':
      return 'wildborn';
    case 'ashen_order':
    case 'arcane_collegium':
      return 'ashen';
    case 'guild':
    case 'hearthwardens':
    case 'dawnblade':
    case 'shadow_veil':
    default:
      return 'common';
  }
}

export function getSettlementLanguage(town: {
  name?: string;
  kind?: string;
  factionId?: FactionId;
  isMonsterSettlement?: boolean;
}): LanguageId {
  if (town.isMonsterSettlement || town.kind === 'monster_warren') return 'wildborn';
  if (town.factionId) return getFactionLanguage(town.factionId);
  if (town.kind === 'marsh_haven') return 'ashen';
  const n = (town.name ?? '').toLowerCase();
  if (n.includes('warren') || n.includes('grotfang') || n.includes('tuskgor') || n.includes('mirefang') || n.includes('ashfang') || n.includes('kobold')) {
    return 'wildborn';
  }
  if (n.includes('crag') || n.includes('anvil') || n.includes('iron') || n.includes('forge') || n.includes('khaz')) {
    return 'dwarvish';
  }
  if (n.includes('glade') || n.includes('sylvan') || n.includes('bough') || n.includes('leaf') || n.includes('grove')) {
    return 'elvish';
  }
  if (n.includes('fen') || n.includes('mire') || n.includes('cinder') || n.includes('vesper') || n.includes('ashen')) {
    return 'ashen';
  }
  return 'common';
}

export interface LanguageTradeModifier {
  allowed: boolean;
  priceMult: number;
  surchargePct: number;
  isStudyBypass: boolean;
  tierLabel: string;
  note: string | null;
}

/**
 * Evaluates how language fluency impacts buying/selling with a vendor or stall.
 * Language study books are ALWAYS purchasable at normal price even at 0% fluency
 * (you can point at the illustrated cover and place coins on the counter!).
 */
export function getLanguageTradeModifier(
  fluency: number,
  options?: { isStudyItem?: boolean; isBasicSurvival?: boolean; languageName?: string }
): LanguageTradeModifier {
  const clamped = Math.max(0, Math.min(100, Math.round(fluency)));
  const tier = getComprehensionTier(clamped);
  const langLabel = options?.languageName ?? 'this tongue';

  if (options?.isStudyItem) {
    return {
      allowed: true,
      priceMult: 1.0,
      surchargePct: 0,
      isStudyBypass: clamped < 25,
      tierLabel: tier.label,
      note: clamped < 25 ? 'Illustrated book — buy by pointing & coin (no fluency required)' : null,
    };
  }
  if (clamped >= 50) {
    return {
      allowed: true,
      priceMult: 1.0,
      surchargePct: 0,
      isStudyBypass: false,
      tierLabel: tier.label,
      note: null,
    };
  }
  if (clamped >= 25) {
    return {
      allowed: true,
      priceMult: 1.08,
      surchargePct: 8,
      isStudyBypass: false,
      tierLabel: tier.label,
      note: `Halting ${langLabel} (${clamped}%): +8% misunderstanding fee`,
    };
  }
  if (options?.isBasicSurvival) {
    return {
      allowed: true,
      priceMult: 1.18,
      surchargePct: 18,
      isStudyBypass: false,
      tierLabel: tier.label,
      note: `Foreign ${langLabel} (${clamped}%): +18% gesture-barter fee on rations`,
    };
  }
  return {
    allowed: false,
    priceMult: 1.18,
    surchargePct: 18,
    isStudyBypass: false,
    tierLabel: tier.label,
    note: `Requires 25% ${langLabel} (${clamped}% now) — buy & study a Phrasebook first!`,
  };
}

/**
 * Compact translation variant for overworld speech bubbles, quest boards, and law charters
 * where appending a full narrative gesture line would clutter tight UI surfaces.
 */
export function translateCompactSpeech(
  rawText: string,
  languageId: LanguageId,
  fluency: number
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
  const passChance = clamped >= 50 ? 0.72 : clamped >= 25 ? 0.42 : 0.12;
  const tokens = rawText.split(/(\s+)/);
  let wordIndex = 0;
  const transformed = tokens
    .map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const match = /^([^A-Za-z0-9]*)([A-Za-z0-9'-]+)([^A-Za-z0-9]*)$/.exec(tok);
      if (!match) return tok;
      const [, prefix, core, suffix] = match;
      const idx = wordIndex++;
      if (/^\d+$/.test(core)) return tok;
      if (clamped >= 25 && core.length <= 2) return tok;
      const h = hashWord(core.toLowerCase(), idx * 17 + languageId.length);
      if ((h % 100) / 100 < passChance) return tok;
      const syl1 = meta.syllables[h % meta.syllables.length];
      const syl2 = meta.syllables[(h >> 5) % meta.syllables.length];
      let foreignWord = core.length > 6 ? `${syl1}-${syl2}` : syl1;
      if (core[0] === core[0].toUpperCase() && core[0] !== core[0].toLowerCase()) {
        foreignWord = foreignWord.charAt(0).toUpperCase() + foreignWord.slice(1);
      }
      return `${prefix}${foreignWord}${suffix}`;
    })
    .join('');

  return {
    text: transformed,
    languageId,
    languageName: meta.name,
    fluency: clamped,
    obscured: true,
    comprehensionLabel: tier.label,
  };
}

