import {
  FactionId,
  RegionId,
  SettlementCrimeType,
  SettlementLawRecord,
  SettlementLawRuleId,
  SettlementOffenseEntry,
} from '../types/game';

export type LawStrictness = 'lenient' | 'moderate' | 'strict' | 'martial';

export interface LawStatuteDef {
  id: SettlementLawRuleId;
  title: string;
  shortTag: string;
  summary: string;
  /** Rep standing at which citizens earn an exemption (if applicable). */
  exemptRep?: number;
  baseFineCopper: number;
  baseRepLoss: number;
}

export interface SettlementLawCharter {
  townName: string;
  regionId: RegionId;
  factionId: FactionId;
  isMonsterSettlement?: boolean;
  magistrateTitle: string;
  motto: string;
  strictness: LawStrictness;
  /** Multiplier applied to all base crime fines in this settlement. */
  fineMultiplier: number;
  /** Default days of exile when banished by trial. */
  banishDays: number;
  /** Standard jurisdiction radius in tiles from settlement center. */
  jurisdictionRadius: number;
  /** Base merchant surcharge % applied to outsiders (0 if none; waived at >= 20 Rep). */
  outsiderTariffPct: number;
  /** Extra merchant price penalty % while carrying an unpaid bounty. */
  wantedMarkupPct: number;
  /** Whether defendants can clear non-murder charges in the stockade/labor pit. */
  allowsStockade: boolean;
  /** Whether Trial by Combat is recognized as valid absolution. */
  allowsTrialByCombat: boolean;
  /** Standing required before guards look past non-violent charter exemptions. */
  citizenRepThreshold: number;
  /** Flavor paragraph describing the local legal tradition. */
  customsNote: string;
  /** Active special statutes enforced in this settlement (in addition to assault/murder/theft/vandalism). */
  rules: SettlementLawRuleId[];
}

export const LAW_STATUTE_DEFS: Record<SettlementLawRuleId, LawStatuteDef> = {
  no_unauthorized_building: {
    id: 'no_unauthorized_building',
    title: 'Chartered Building Permit',
    shortTag: 'No Unpermitted Build',
    summary: 'Erecting walls, traps, or benches within town bounds is forbidden unless holding Friendly standing (Rep ≥ 20).',
    exemptRep: 20,
    baseFineCopper: 350,
    baseRepLoss: 6,
  },
  no_open_magic: {
    id: 'no_open_magic',
    title: 'Arcane Restraint Edict',
    shortTag: 'No Plaza Magic',
    summary: 'Weaving offensive spells inside settlement walls alarmingly disturbs the peace and draws magistrate fines.',
    baseFineCopper: 450,
    baseRepLoss: 8,
  },
  night_curfew: {
    id: 'night_curfew',
    title: 'Lantern Watch Curfew',
    shortTag: 'Night Curfew',
    summary: 'Unstealthed strangers roaming the streets at night (Rep < 25) are challenged and fined by patrol guards.',
    exemptRep: 25,
    baseFineCopper: 250,
    baseRepLoss: 5,
  },
  no_logging_mining: {
    id: 'no_logging_mining',
    title: 'Protected Timber & Ore Charter',
    shortTag: 'No Town Logging/Mining',
    summary: 'Felling trees or quarrying stone/ore inside settlement borders without guild trust (Rep ≥ 30) is fined as poaching.',
    exemptRep: 30,
    baseFineCopper: 300,
    baseRepLoss: 7,
  },
  crop_protection: {
    id: 'crop_protection',
    title: 'Harvest Tithe Protection',
    shortTag: 'Protected Crops',
    summary: 'Harvesting village-tended grain, herbs, or garden beds while witnessed carries heavy agrarian restitution.',
    exemptRep: 40,
    baseFineCopper: 400,
    baseRepLoss: 10,
  },
  sacred_flora_fauna: {
    id: 'sacred_flora_fauna',
    title: 'Sanctuary of Beasts & Groves',
    shortTag: 'Sacred Beasts',
    summary: 'Harming penned town livestock or stripping sacred village groves triggers doubled penalties and fierce condemnation.',
    baseFineCopper: 600,
    baseRepLoss: 15,
  },
  open_blade_ban: {
    id: 'open_blade_ban',
    title: 'Peace-Bonded Plaza Act',
    shortTag: 'Peace-Bonded',
    summary: 'Swinging melee or ranged weapons near unarmed townsfolk inside the square draws an immediate disturbance fine.',
    baseFineCopper: 300,
    baseRepLoss: 6,
  },
  guild_tariff: {
    id: 'guild_tariff',
    title: 'Highroad Customs Tariff',
    shortTag: 'Trade Tariff',
    summary: 'Non-citizens pay an extra customs levy at local stalls; reach Friendly standing (Rep ≥ 20) to waive the tax.',
    exemptRep: 20,
    baseFineCopper: 200,
    baseRepLoss: 4,
  },
  strict_contraband: {
    id: 'strict_contraband',
    title: 'Zero-Tolerance Larceny Code',
    shortTag: 'Harsh Theft Fine',
    summary: 'Opening owned town chests or strongboxes carries steeply multiplied fines and immediate wanted status.',
    baseFineCopper: 750,
    baseRepLoss: 18,
  },
  might_makes_right: {
    id: 'might_makes_right',
    title: 'Law of Fang & Steel',
    shortTag: 'Trial by Steel',
    summary: 'Brawls and drawn blades are lightly fined compared to human towns; honor duels and Trial by Combat settle disputes.',
    baseFineCopper: 180,
    baseRepLoss: 4,
  },
  blood_wergild: {
    id: 'blood_wergild',
    title: 'Ancient Blood-Wergild',
    shortTag: 'Blood-Wergild',
    summary: 'All serious offenses may be compensated in heavy silver coin paid to the victim’s kin and town treasury.',
    baseFineCopper: 650,
    baseRepLoss: 12,
  },
  no_vandalism: {
    id: 'no_vandalism',
    title: 'Masonry & Rampart Decree',
    shortTag: 'No Vandalism',
    summary: 'Damaging or tearing down town-owned walls, fences, benches, or lanterns is prosecuted as sabotage.',
    baseFineCopper: 550,
    baseRepLoss: 14,
  },
};

export const BASE_CRIME_PENALTIES: Record<
  SettlementCrimeType,
  { label: string; fineCopper: number; repLoss: number; severe?: boolean }
> = {
  assault: { label: 'Assaulting a Resident', fineCopper: 650, repLoss: 18 },
  murder: { label: 'Murder of a Resident', fineCopper: 5500, repLoss: 55, severe: true },
  theft: { label: 'Theft from Owned Chest', fineCopper: 600, repLoss: 18 },
  vandalism: { label: 'Destruction of Town Property', fineCopper: 520, repLoss: 15 },
  livestock_poaching: { label: 'Poaching Town Livestock', fineCopper: 480, repLoss: 12 },
  crop_theft: { label: 'Pilfering Village Crops', fineCopper: 360, repLoss: 10 },
  illegal_logging_mining: { label: 'Unlicensed Logging / Mining', fineCopper: 280, repLoss: 7 },
  unauthorized_building: { label: 'Unpermitted Construction', fineCopper: 320, repLoss: 6 },
  open_magic: { label: 'Forbidden Plaza Sorcery', fineCopper: 420, repLoss: 8 },
  curfew_violation: { label: 'Breaking Night Curfew', fineCopper: 240, repLoss: 5 },
  open_blade: { label: 'Breach of Peace-Bond', fineCopper: 280, repLoss: 6 },
  exile_trespass: { label: 'Defying Banishment Order', fineCopper: 900, repLoss: 15, severe: true },
};

export const WANTED_THRESHOLD_COPPER = 1200;
export const OUTLAW_THRESHOLD_COPPER = 4200;

export const SETTLEMENT_LAW_CHARTERS: Record<string, SettlementLawCharter> = {
  // ═══ ASHEN HEARTLANDS ═══
  'Oakhaven Guildhall': {
    townName: 'Oakhaven Guildhall',
    regionId: 'heartlands',
    factionId: 'guild',
    magistrateTitle: 'Guildmaster & High Reeve',
    motto: 'By Charter, Scale, and Sword.',
    strictness: 'strict',
    fineMultiplier: 1.15,
    banishDays: 4,
    jurisdictionRadius: 23,
    outsiderTariffPct: 10,
    wantedMarkupPct: 30,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 20,
    customsNote:
      'Seat of the Adventurers Guild. Unauthorized structures cluttering the chartered square and pilfering guild strongboxes are swiftly prosecuted by the Watch.',
    rules: ['no_unauthorized_building', 'strict_contraband', 'guild_tariff', 'no_vandalism'],
  },
  'Grimford Crossing': {
    townName: 'Grimford Crossing',
    regionId: 'heartlands',
    factionId: 'hearthwardens',
    magistrateTitle: 'Ford-Warden',
    motto: 'Keep the bridge standing and your blade sheathed.',
    strictness: 'moderate',
    fineMultiplier: 0.95,
    banishDays: 3,
    jurisdictionRadius: 20,
    outsiderTariffPct: 0,
    wantedMarkupPct: 25,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'A practical frontier river crossing. Guards tolerate honest travelers, but night curfew keeps raiders away from the ford and timber bridges.',
    rules: ['night_curfew', 'open_blade_ban', 'no_vandalism'],
  },
  'Briarbrook Mill': {
    townName: 'Briarbrook Mill',
    regionId: 'heartlands',
    factionId: 'hearthwardens',
    magistrateTitle: 'Mill-Reeve',
    motto: 'Touch not the sheaf you did not sow.',
    strictness: 'moderate',
    fineMultiplier: 1.0,
    banishDays: 3,
    jurisdictionRadius: 21,
    outsiderTariffPct: 0,
    wantedMarkupPct: 25,
    allowsStockade: true,
    allowsTrialByCombat: false,
    citizenRepThreshold: 20,
    customsNote:
      'Quiet agrarian hamlet feeding the Heartlands. Villagers refuse blood-sport duels and guard their wheat fields, sheep pens, and groves fiercely.',
    rules: ['crop_protection', 'sacred_flora_fauna', 'no_logging_mining'],
  },

  // ═══ FROSTFANG REACH ═══
  'Frostwatch Bastion': {
    townName: 'Frostwatch Bastion',
    regionId: 'frostfang_reach',
    factionId: 'guild',
    magistrateTitle: 'Shield-Commander',
    motto: 'Cold stone, colder discipline.',
    strictness: 'martial',
    fineMultiplier: 1.3,
    banishDays: 5,
    jurisdictionRadius: 23,
    outsiderTariffPct: 8,
    wantedMarkupPct: 35,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 25,
    customsNote:
      'Fortified alpine garrison on constant alert. Unpermitted fires or barricades, loose fire magic, and unannounced night wanderers face iron discipline.',
    rules: ['night_curfew', 'no_open_magic', 'no_unauthorized_building', 'no_vandalism'],
  },
  'Kraghammer Hold': {
    townName: 'Kraghammer Hold',
    regionId: 'frostfang_reach',
    factionId: 'hearthwardens',
    magistrateTitle: 'Thane of the Assay',
    motto: 'Every vein weighed, every debt paid in silver.',
    strictness: 'strict',
    fineMultiplier: 1.25,
    banishDays: 4,
    jurisdictionRadius: 21,
    outsiderTariffPct: 12,
    wantedMarkupPct: 35,
    allowsStockade: false,
    allowsTrialByCombat: true,
    citizenRepThreshold: 25,
    customsNote:
      'Smelter hold governed by ancient dwarf-influenced assay law. Claim-jumping ore veins and stealing bullion carry brutal blood-wergild fines—no soft jail cells.',
    rules: ['no_logging_mining', 'strict_contraband', 'blood_wergild', 'guild_tariff'],
  },
  "Skald's Haven": {
    townName: "Skald's Haven",
    regionId: 'frostfang_reach',
    factionId: 'hearthwardens',
    magistrateTitle: 'Law-Speaker',
    motto: 'Salt the catch, honor the hearth, settle feuds at dawn.',
    strictness: 'lenient',
    fineMultiplier: 0.85,
    banishDays: 2,
    jurisdictionRadius: 20,
    outsiderTariffPct: 0,
    wantedMarkupPct: 20,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'An ice-water pier where skalds recite old common law. Fines are modest, though drawing steel inside the mead-square breaks sacred guest-right.',
    rules: ['open_blade_ban', 'blood_wergild', 'no_vandalism'],
  },

  // ═══ THORNMIRE FEN ═══
  'Mirewatch Abbey': {
    townName: 'Mirewatch Abbey',
    regionId: 'thornmire_fen',
    factionId: 'ashen_order',
    magistrateTitle: 'Abbot-Inquisitor',
    motto: 'Silence after vespers; purity before flame.',
    strictness: 'strict',
    fineMultiplier: 1.2,
    banishDays: 4,
    jurisdictionRadius: 22,
    outsiderTariffPct: 5,
    wantedMarkupPct: 30,
    allowsStockade: true,
    allowsTrialByCombat: false,
    citizenRepThreshold: 25,
    customsNote:
      'Monastic fen sanctuary. Arcane incantations inside the cloister, breaking vespers curfew, and harming medicinal gardens are punished by penance or exile.',
    rules: ['no_open_magic', 'night_curfew', 'sacred_flora_fauna', 'crop_protection'],
  },
  'Reedport Landing': {
    townName: 'Reedport Landing',
    regionId: 'thornmire_fen',
    factionId: 'hearthwardens',
    magistrateTitle: 'Harbor-Bailiff',
    motto: 'Pay the pierman and mind your own crate.',
    strictness: 'lenient',
    fineMultiplier: 0.8,
    banishDays: 2,
    jurisdictionRadius: 20,
    outsiderTariffPct: 10,
    wantedMarkupPct: 20,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'Loose-tongued bayou trade docks. Harbor watch cares little for brawls or magic, so long as customs tolls are paid and dock crates stay shut.',
    rules: ['guild_tariff', 'strict_contraband', 'no_vandalism'],
  },

  // ═══ SUNCREST HIGHLANDS ═══
  'Highcrown Citadel': {
    townName: 'Highcrown Citadel',
    regionId: 'suncrest_highlands',
    factionId: 'guild',
    magistrateTitle: 'Lord Justiciar',
    motto: 'Beneath the golden crest, law bends to none.',
    strictness: 'martial',
    fineMultiplier: 1.45,
    banishDays: 5,
    jurisdictionRadius: 24,
    outsiderTariffPct: 15,
    wantedMarkupPct: 40,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 30,
    customsNote:
      'The wealthiest highland capital. Royal decree imposes strict peace-bonding, building permits, highroad tariffs, and the steepest fines across all five provinces.',
    rules: ['no_unauthorized_building', 'open_blade_ban', 'guild_tariff', 'strict_contraband'],
  },
  'Ambervale Orchards': {
    townName: 'Ambervale Orchards',
    regionId: 'suncrest_highlands',
    factionId: 'hearthwardens',
    magistrateTitle: 'Orchard-Warden',
    motto: 'Spare the blossom, share the cider.',
    strictness: 'moderate',
    fineMultiplier: 1.0,
    banishDays: 3,
    jurisdictionRadius: 21,
    outsiderTariffPct: 0,
    wantedMarkupPct: 25,
    allowsStockade: true,
    allowsTrialByCombat: false,
    citizenRepThreshold: 20,
    customsNote:
      'Sunlit terraced orchards famous for autumn tarts and honey. Cutting heritage fruit trees, raiding tilled plots, or casting fire spells risks heavy restitution.',
    rules: ['crop_protection', 'no_logging_mining', 'no_open_magic'],
  },
  'Sunpier Ferry': {
    townName: 'Sunpier Ferry',
    regionId: 'suncrest_highlands',
    factionId: 'hearthwardens',
    magistrateTitle: 'Ferry-Master',
    motto: 'Fair passage for peaceful oars.',
    strictness: 'lenient',
    fineMultiplier: 0.9,
    banishDays: 2,
    jurisdictionRadius: 20,
    outsiderTariffPct: 6,
    wantedMarkupPct: 20,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'Breezy limestone ferry landing linking highland roads. Peace-bonding protects waiting passengers, while unauthorized walls blocking the dockway are fined.',
    rules: ['open_blade_ban', 'no_unauthorized_building', 'guild_tariff'],
  },

  // ═══ THE ASHEN MARCHES ═══
  'Cinderkeep Sanctuary': {
    townName: 'Cinderkeep Sanctuary',
    regionId: 'ashen_marches',
    factionId: 'ashen_order',
    magistrateTitle: 'Arch-Templar',
    motto: 'Ash tests iron; decree guards the remnant.',
    strictness: 'martial',
    fineMultiplier: 1.35,
    banishDays: 5,
    jurisdictionRadius: 23,
    outsiderTariffPct: 10,
    wantedMarkupPct: 35,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 25,
    customsNote:
      'Last bastion before the obsidian wastes. War-law bans unpermitted fortifications, reckless sorcery, night prowling, and any damage to the sanctuary ramparts.',
    rules: ['night_curfew', 'no_open_magic', 'no_unauthorized_building', 'no_vandalism'],
  },
  'Vespera Redoubt': {
    townName: 'Vespera Redoubt',
    regionId: 'ashen_marches',
    factionId: 'hearthwardens',
    magistrateTitle: 'Castellan of the Watch',
    motto: 'Hold the ridge or yield your boots.',
    strictness: 'strict',
    fineMultiplier: 1.15,
    banishDays: 4,
    jurisdictionRadius: 21,
    outsiderTariffPct: 5,
    wantedMarkupPct: 30,
    allowsStockade: false,
    allowsTrialByCombat: true,
    citizenRepThreshold: 20,
    customsNote:
      'Scorched volcanic outpost with no jailhouse to spare. Saboteurs and hoarders pay wergild in hard coin or answer steel in the ash ring.',
    rules: ['strict_contraband', 'blood_wergild', 'no_vandalism'],
  },

  // ═══ MONSTER SETTLEMENTS (ONE PER PROVINCE) ═══
  'Grotfang Warren': {
    townName: 'Grotfang Warren',
    regionId: 'heartlands',
    factionId: 'monster_horde',
    isMonsterSettlement: true,
    magistrateTitle: 'Warchief Skritch',
    motto: 'Steal from outsides good. Steal from warren? Lose fingers!',
    strictness: 'lenient',
    fineMultiplier: 0.75,
    banishDays: 2,
    jurisdictionRadius: 14,
    outsiderTariffPct: 12,
    wantedMarkupPct: 30,
    allowsStockade: false,
    allowsTrialByCombat: true,
    citizenRepThreshold: 10,
    customsNote:
      'Free goblin-kobold trading warren. Scuffles and flashy magic barely turn heads, but touching stash chests earns brutal double-fines or a pit fight.',
    rules: ['might_makes_right', 'strict_contraband', 'guild_tariff'],
  },
  'Bloodtusk Hold': {
    townName: 'Bloodtusk Hold',
    regionId: 'frostfang_reach',
    factionId: 'monster_horde',
    isMonsterSettlement: true,
    magistrateTitle: 'Chieftain Grokk Ironjaw',
    motto: 'Strong tusk keeps the hearth; weak thief feeds the snow.',
    strictness: 'martial',
    fineMultiplier: 0.9,
    banishDays: 3,
    jurisdictionRadius: 14,
    outsiderTariffPct: 0,
    wantedMarkupPct: 35,
    allowsStockade: false,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'Snow-peak orc warhold. Brawls are settled with steel, cowardly plaza sorcery is despised, and poaching hold ore veins violates clan blood-right.',
    rules: ['might_makes_right', 'no_open_magic', 'no_logging_mining'],
  },
  'Slimebrook Den': {
    townName: 'Slimebrook Den',
    regionId: 'thornmire_fen',
    factionId: 'monster_horde',
    isMonsterSettlement: true,
    magistrateTitle: 'Elder Bloop the Azure',
    motto: 'Bubble softly; harm no bog-kin or glowcap.',
    strictness: 'moderate',
    fineMultiplier: 0.85,
    banishDays: 3,
    jurisdictionRadius: 14,
    outsiderTariffPct: 0,
    wantedMarkupPct: 25,
    allowsStockade: true,
    allowsTrialByCombat: false,
    citizenRepThreshold: 15,
    customsNote:
      'Peaceful sentient-slime sanctuary. Violence and blade-waving disturb the tranquil pools; all creatures and bog-flora within the den are fiercely shielded.',
    rules: ['sacred_flora_fauna', 'open_blade_ban', 'no_vandalism'],
  },
  'Scalepeak Roost': {
    townName: 'Scalepeak Roost',
    regionId: 'suncrest_highlands',
    factionId: 'monster_horde',
    isMonsterSettlement: true,
    magistrateTitle: 'Tinker-Boss Zikkit',
    motto: 'Shiny stay counted. No poking contraptions!',
    strictness: 'strict',
    fineMultiplier: 1.2,
    banishDays: 3,
    jurisdictionRadius: 14,
    outsiderTariffPct: 15,
    wantedMarkupPct: 35,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 20,
    customsNote:
      'Kobold cliffside bazaar obsessed with ledgers and ore piles. Unlicensed mining, unpermitted construction, and sticky fingers invoke fierce shiny-fines.',
    rules: ['strict_contraband', 'no_logging_mining', 'no_unauthorized_building', 'guild_tariff'],
  },
  'Cindermaw Kraal': {
    townName: 'Cindermaw Kraal',
    regionId: 'ashen_marches',
    factionId: 'monster_horde',
    isMonsterSettlement: true,
    magistrateTitle: 'Warlord Vrag Ashhorn',
    motto: 'No cages. Pay blood-coin or step into the ring.',
    strictness: 'martial',
    fineMultiplier: 1.0,
    banishDays: 4,
    jurisdictionRadius: 14,
    outsiderTariffPct: 5,
    wantedMarkupPct: 30,
    allowsStockade: false,
    allowsTrialByCombat: true,
    citizenRepThreshold: 15,
    customsNote:
      'Renegade horde war-camp defying the Demon Sovereign. No jail cells exist here—wrecking palisades or betraying clan-kin means heavy blood-wergild or trial combat.',
    rules: ['might_makes_right', 'blood_wergild', 'no_vandalism'],
  },
};

export const ALL_SETTLEMENT_LAW_NAMES: string[] = Object.keys(SETTLEMENT_LAW_CHARTERS);

export function getSettlementLawCharter(
  townName: string,
  fallback?: { regionId?: RegionId; factionId?: FactionId; isMonster?: boolean }
): SettlementLawCharter {
  const exact = SETTLEMENT_LAW_CHARTERS[townName];
  if (exact) return exact;
  return {
    townName,
    regionId: fallback?.regionId ?? 'heartlands',
    factionId: fallback?.factionId ?? (fallback?.isMonster ? 'monster_horde' : 'hearthwardens'),
    isMonsterSettlement: fallback?.isMonster,
    magistrateTitle: fallback?.isMonster ? 'Clan Chief' : 'Village Reeve',
    motto: 'Respect hearth, kin, and neighbor.',
    strictness: 'moderate',
    fineMultiplier: 1.0,
    banishDays: 3,
    jurisdictionRadius: fallback?.isMonster ? 14 : 21,
    outsiderTariffPct: 0,
    wantedMarkupPct: 25,
    allowsStockade: true,
    allowsTrialByCombat: true,
    citizenRepThreshold: 20,
    customsNote: 'Standard frontier common law protecting life, coin, livestock, and structures.',
    rules: ['no_vandalism', 'crop_protection'],
  };
}

export function createEmptyLawRecord(townName: string): SettlementLawRecord {
  return {
    townName,
    bountyCopper: 0,
    totalOffenses: 0,
    banishedUntilDay: 0,
    lastCrimeDay: 0,
    offenses: [],
  };
}

export function computeCrimePenalty(
  charter: SettlementLawCharter,
  crime: SettlementCrimeType
): { fineCopper: number; repLoss: number; statuteTitle: string } {
  const base = BASE_CRIME_PENALTIES[crime];
  let fine = base.fineCopper * charter.fineMultiplier;
  let rep = base.repLoss;
  let statuteTitle = base.label;

  if (crime === 'theft' && charter.rules.includes('strict_contraband')) {
    fine *= 1.5;
    rep = Math.round(rep * 1.35);
    statuteTitle = LAW_STATUTE_DEFS.strict_contraband.title;
  } else if (crime === 'livestock_poaching' && charter.rules.includes('sacred_flora_fauna')) {
    fine *= 1.65;
    rep = Math.round(rep * 1.5);
    statuteTitle = LAW_STATUTE_DEFS.sacred_flora_fauna.title;
  } else if (crime === 'crop_theft' && charter.rules.includes('crop_protection')) {
    fine *= 1.4;
    statuteTitle = LAW_STATUTE_DEFS.crop_protection.title;
  } else if (crime === 'assault' && charter.rules.includes('might_makes_right')) {
    fine *= 0.55;
    rep = Math.max(4, Math.round(rep * 0.6));
    statuteTitle = LAW_STATUTE_DEFS.might_makes_right.title;
  } else if (crime === 'murder' && charter.rules.includes('blood_wergild')) {
    fine *= 1.25;
    statuteTitle = LAW_STATUTE_DEFS.blood_wergild.title;
  } else if (crime === 'vandalism' && charter.rules.includes('no_vandalism')) {
    fine *= 1.25;
    statuteTitle = LAW_STATUTE_DEFS.no_vandalism.title;
  } else if (crime === 'unauthorized_building') {
    statuteTitle = LAW_STATUTE_DEFS.no_unauthorized_building.title;
  } else if (crime === 'open_magic') {
    statuteTitle = LAW_STATUTE_DEFS.no_open_magic.title;
  } else if (crime === 'curfew_violation') {
    statuteTitle = LAW_STATUTE_DEFS.night_curfew.title;
  } else if (crime === 'illegal_logging_mining') {
    statuteTitle = LAW_STATUTE_DEFS.no_logging_mining.title;
  } else if (crime === 'open_blade') {
    statuteTitle = LAW_STATUTE_DEFS.open_blade_ban.title;
  }

  return {
    fineCopper: Math.max(50, Math.round(fine / 10) * 10),
    repLoss: Math.max(2, rep),
    statuteTitle,
  };
}

export type SettlementLegalTier = 'lawful' | 'fined' | 'wanted' | 'outlaw' | 'exiled';

export function getSettlementLegalTier(
  record: SettlementLawRecord | undefined,
  currentDay: number
): SettlementLegalTier {
  if (!record) return 'lawful';
  if (record.banishedUntilDay > currentDay) return 'exiled';
  if (record.bountyCopper >= OUTLAW_THRESHOLD_COPPER) return 'outlaw';
  if (record.bountyCopper >= WANTED_THRESHOLD_COPPER) return 'wanted';
  if (record.bountyCopper > 0) return 'fined';
  return 'lawful';
}

export function getSettlementPriceMultiplier(
  charter: SettlementLawCharter,
  record: SettlementLawRecord | undefined,
  rep: number,
  currentDay: number
): { multiplier: number; refused: boolean; reason?: string } {
  const tier = getSettlementLegalTier(record, currentDay);
  if (tier === 'exiled') {
    const left = Math.max(1, Math.ceil((record?.banishedUntilDay ?? currentDay) - currentDay));
    return {
      multiplier: 2,
      refused: true,
      reason: `Exiled from ${charter.townName} for ${left} more day(s). Pay restitution in the Laws Codex [L].`,
    };
  }
  if (tier === 'outlaw') {
    return {
      multiplier: 1.75,
      refused: true,
      reason: `Outlawed in ${charter.townName}! Clear your bounty via Laws [L] or a magistrate to trade.`,
    };
  }
  let mult = 1;
  if (charter.outsiderTariffPct > 0 && rep < charter.citizenRepThreshold) {
    mult += charter.outsiderTariffPct / 100;
  }
  if (tier === 'wanted') {
    mult += charter.wantedMarkupPct / 100;
  } else if (tier === 'fined') {
    mult += Math.round(charter.wantedMarkupPct * 0.5) / 100;
  }
  return { multiplier: Number(mult.toFixed(2)), refused: false };
}

export function appendOffenseRecord(
  existing: SettlementLawRecord | undefined,
  townName: string,
  entry: Omit<SettlementOffenseEntry, 'id'>
): SettlementLawRecord {
  const rec: SettlementLawRecord = existing
    ? {
        ...existing,
        offenses: [...existing.offenses],
      }
    : createEmptyLawRecord(townName);
  rec.bountyCopper = Math.max(0, rec.bountyCopper + entry.fineCopper);
  rec.totalOffenses += 1;
  rec.lastCrimeDay = entry.day;
  rec.offenses.unshift({
    ...entry,
    id: `off_${entry.day}_${rec.totalOffenses}_${Math.random().toString(36).slice(2, 6)}`,
  });
  if (rec.offenses.length > 14) {
    rec.offenses.length = 14;
  }
  return rec;
}

export function hasLawRule(charter: SettlementLawCharter, rule: SettlementLawRuleId): boolean {
  return charter.rules.includes(rule);
}

export function getStrictnessBadgeMeta(strictness: LawStrictness): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (strictness) {
    case 'lenient':
      return { label: 'Lenient', color: '#8de0a0', bg: '#132418', border: '#3c7a4e' };
    case 'moderate':
      return { label: 'Moderate', color: '#f0cf7b', bg: '#241c10', border: '#7d6230' };
    case 'strict':
      return { label: 'Strict', color: '#f09b63', bg: '#2b180e', border: '#94512b' };
    case 'martial':
      return { label: 'Martial Law', color: '#f27970', bg: '#2e1211', border: '#9e3834' };
  }
}
