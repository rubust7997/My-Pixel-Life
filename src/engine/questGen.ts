import {
  CharacterGender,
  FactionId,
  PlayableOriginKind,
  Quest,
  QuestCategory,
  RaceId,
  WorldBalance,
} from '../types/game';
import { getOriginKindForRace } from './catalog';
import { FACTION_DETAILS } from './isekaiSaga';
import {
  buildQuestResolutionChoices,
  getHeroAddressTokens,
  getQuestTierForLevel,
  getWorldBalanceSummary,
} from './questConsequences';

export interface QuestHeroContext {
  playerRace?: RaceId;
  playerGender?: CharacterGender;
  playerName?: string;
  factions?: Partial<Record<FactionId, number>>;
  allegianceFaction?: FactionId | null;
  worldBalance?: WorldBalance;
  bountyCopper?: number;
  townName?: string;
}

interface QuestTemplate {
  title: string;
  giverName: string;
  description: string;
  category: QuestCategory;
  hintText?: string;
  objectiveType: Quest['objectiveType'];
  targetKey: string;
  baseCount: number;
  baseGold: number;
  baseXp: number;
  faction: FactionId;
  repAmount: number;
  minLevel?: number;
  minRep?: number;
  soulShards?: number;
  noScaleCount?: boolean;
  allowedOrigins?: PlayableOriginKind[];
  excludedOrigins?: PlayableOriginKind[];
  allowedRaces?: RaceId[];
}

const OFFLINE_TEMPLATES: QuestTemplate[] = [
  // ---- ADVENTURERS' GUILD (Bounties & Road Security) ----
  {
    title: 'Clear the Road Dead',
    giverName: 'Guildmaster Thorne',
    description: 'Slay shambling corpses prowling outside Oakhaven and the Hearth.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'corpse',
    baseCount: 5,
    baseGold: 45,
    baseXp: 95,
    faction: 'guild',
    repAmount: 18,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Goblin Road-Tax Sweep',
    giverName: 'Guildmaster Thorne',
    description: 'Rogue Goblin Raiders have been ambushing peddlers along the dirt roads. Drive them back.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'goblin_raider',
    baseCount: 4,
    baseGold: 56,
    baseXp: 120,
    faction: 'guild',
    repAmount: 22,
    allowedOrigins: ['humanoid'],
  },
  {
    title: 'Silencing the Bone Bowmen',
    giverName: 'Guildmaster Thorne',
    description: 'Hunt down Bone Archers harassing travelers along the forest edge.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'bone_archer',
    baseCount: 3,
    baseGold: 65,
    baseXp: 130,
    faction: 'guild',
    repAmount: 24,
  },
  {
    title: 'Highwaymen Bounty',
    giverName: 'Guildmaster Thorne',
    description: 'Track down scarlet-hooded Highway Bandits preying on unguarded caravan routes.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'bandit_raider',
    baseCount: 3,
    baseGold: 72,
    baseXp: 145,
    faction: 'guild',
    repAmount: 25,
  },
  {
    title: 'Stalkers in the Miasma',
    giverName: 'Lyra Briarbow',
    description: 'Eliminate Fog Stalkers lurking in the mist before an ambush.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'fog_stalker',
    baseCount: 3,
    baseGold: 70,
    baseXp: 140,
    faction: 'guild',
    repAmount: 26,
  },
  {
    title: 'Endure the Long Night',
    giverName: 'Guildmaster Thorne',
    description: 'Survive through another full night cycle without falling.',
    category: 'side',
    objectiveType: 'survive_night',
    targetKey: 'night',
    baseCount: 1,
    baseGold: 80,
    baseXp: 160,
    faction: 'guild',
    repAmount: 28,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Frontier Courier Check-In',
    giverName: 'Guildmaster Thorne',
    description: 'Check in with local villagers or merchants across the frontier to gather road intelligence.',
    category: 'faction',
    hintText: 'Speak with any 3 NPCs using E.',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    baseCount: 3,
    baseGold: 52,
    baseXp: 110,
    faction: 'guild',
    repAmount: 22,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },

  // ---- THE HEARTHWARDENS (Defense, Timber, Homesteads) ----
  {
    title: 'Cull the Blight Hounds',
    giverName: 'Lyra Briarbow',
    description: 'Track down rabid Blight Hounds hunting outside the palisades.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'blight_hound',
    baseCount: 4,
    baseGold: 65,
    baseXp: 125,
    faction: 'hearthwardens',
    repAmount: 22,
  },
  {
    title: 'Timber for the Bastion',
    giverName: 'Hearthwarden Steward',
    description: 'Fell trees and gather fresh Timber Logs to mend village roofs and gate beams.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'wood',
    baseCount: 14,
    baseGold: 38,
    baseXp: 78,
    faction: 'hearthwardens',
    repAmount: 18,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Riverbank Clay & Bricks',
    giverName: 'Elder Rowan',
    description: 'Dig Riverbank Clay from marsh shores to fire durable village chimney bricks.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'river_clay',
    baseCount: 6,
    baseGold: 48,
    baseXp: 95,
    faction: 'hearthwardens',
    repAmount: 18,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Sharpen the Perimeter',
    giverName: 'Hearthwarden Steward',
    description: 'Set upright Wooden Palisades around camp to keep raiders and beasts at bay.',
    category: 'faction',
    objectiveType: 'build',
    targetKey: 'wood_palisade',
    baseCount: 6,
    baseGold: 46,
    baseXp: 92,
    faction: 'hearthwardens',
    repAmount: 20,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Fortify with Stone',
    giverName: 'Kael the Shieldbearer',
    description: 'Construct Bastion Stone Walls to withstand heavy orc and siege assaults.',
    category: 'faction',
    objectiveType: 'build',
    targetKey: 'stone_wall',
    baseCount: 4,
    baseGold: 62,
    baseXp: 120,
    faction: 'hearthwardens',
    repAmount: 24,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Light Against the Fog',
    giverName: 'Aurelion, Ember Patron',
    description: 'Place Brazier Torches to push back the creeping darkness and warm night patrols.',
    category: 'side',
    objectiveType: 'build',
    targetKey: 'torch_post',
    baseCount: 3,
    baseGold: 44,
    baseXp: 90,
    faction: 'hearthwardens',
    repAmount: 18,
    excludedOrigins: ['animal'],
  },

  // ---- ORDER OF THE DAWNBLADE (Paladin Hunts & Boss Purges) ----
  {
    title: 'Shatter the Crypt Knights',
    giverName: 'Justiciar Aldric',
    description: 'Destroy armored Crypt Knights marching from the Blighted Ruins in the Dawn’s name.',
    category: 'faction',
    objectiveType: 'kill',
    targetKey: 'crypt_knight',
    baseCount: 2,
    baseGold: 98,
    baseXp: 195,
    faction: 'dawnblade',
    repAmount: 30,
  },
  {
    title: 'Banish the Barrow Wraiths',
    giverName: 'Justiciar Aldric',
    description: 'Put restless Barrow Wraiths to sacred rest beneath the misty crags and crypts.',
    category: 'faction',
    objectiveType: 'kill',
    targetKey: 'wraith',
    baseCount: 3,
    baseGold: 92,
    baseXp: 180,
    faction: 'dawnblade',
    repAmount: 28,
  },
  {
    title: 'Smite an Abyssal Lieutenant',
    giverName: 'High Paladin Seraphina',
    description: 'Intercept one of Demon King Malgorth’s horned generals during a Rift Tear or Eclipse.',
    category: 'faction',
    hintText: 'Seek a Crimson Rift or Blood Eclipse world event via Journal → Events.',
    objectiveType: 'slay_boss',
    targetKey: 'demon_general',
    baseCount: 1,
    baseGold: 165,
    baseXp: 360,
    soulShards: 6,
    faction: 'dawnblade',
    repAmount: 42,
    noScaleCount: true,
  },
  {
    title: 'Quell a Frontier Omen',
    giverName: 'High Paladin Seraphina',
    description: 'Respond to any active World Event threatening the provinces and see it resolved.',
    category: 'event',
    objectiveType: 'event',
    targetKey: 'any_event',
    baseCount: 1,
    baseGold: 110,
    baseXp: 230,
    soulShards: 3,
    faction: 'dawnblade',
    repAmount: 32,
    noScaleCount: true,
  },

  // ---- IRONHAMMER SYNDICATE (Mining, Forging, Dwarf Specialties) ----
  {
    title: 'Crag Iron Shipment',
    giverName: 'Master Smith Halvar',
    description: 'Mine Raw Iron Ore in the Shattered Crags to supply frontier armorers.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'iron_ore',
    baseCount: 6,
    baseGold: 64,
    baseXp: 120,
    faction: 'iron_syndicate',
    repAmount: 24,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Kraghammer Deep-Vein Rite',
    giverName: 'Master Smith Halvar',
    description: 'A true dwarf tastes good iron in the dust! Haul Raw Iron Ore and earn Syndicate acclaim.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'iron_ore',
    baseCount: 8,
    baseGold: 74,
    baseXp: 145,
    faction: 'iron_syndicate',
    repAmount: 28,
    allowedRaces: ['dwarf', 'kobold'],
  },
  {
    title: 'Copper Seams & Kiln Fuel',
    giverName: 'Master Smith Halvar',
    description: 'Prospect Raw Copper Ore from meadows and crag veins for syndicate tools.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'copper_ore',
    baseCount: 6,
    baseGold: 52,
    baseXp: 102,
    faction: 'iron_syndicate',
    repAmount: 20,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Break the Orc Raiders',
    giverName: 'Foreman Dain',
    description: 'Heavy Orc Brutes have seized surface ore outcrops. Drive them off with steel.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'orc_brute',
    baseCount: 2,
    baseGold: 95,
    baseXp: 190,
    faction: 'iron_syndicate',
    repAmount: 28,
    allowedOrigins: ['humanoid'],
  },
  {
    title: 'Artisan Commission',
    giverName: 'Smith Orin',
    description: 'Craft or cook 3 items at any workstation to earn the Syndicate’s hallmark.',
    category: 'faction',
    objectiveType: 'craft',
    targetKey: 'any_craft',
    baseCount: 3,
    baseGold: 68,
    baseXp: 135,
    faction: 'iron_syndicate',
    repAmount: 24,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Topple an Ossuary Colossus',
    giverName: 'Foreman Dain',
    description: 'Shatter a towering Bone Golem blocking the deep mine vaults.',
    category: 'bounty',
    objectiveType: 'slay_boss',
    targetKey: 'bone_golem',
    baseCount: 1,
    baseGold: 145,
    baseXp: 300,
    soulShards: 4,
    faction: 'iron_syndicate',
    repAmount: 36,
    noScaleCount: true,
  },

  // ---- THE VERDANT CIRCLE (Herbs, Mythical Wilds, Elf & Animal Trials) ----
  {
    title: 'Sunleaf Harvest',
    giverName: 'Druidess Elowen',
    description: 'Gather fresh Sunleaf Herbs from sunlit meadows for poultices and healing teas.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'sunleaf_herb',
    baseCount: 5,
    baseGold: 50,
    baseXp: 105,
    faction: 'verdant_circle',
    repAmount: 22,
  },
  {
    title: 'Sylvan Song of the Canopy',
    giverName: 'Thornspeaker Sylvar',
    description: 'Gather Sunleaf Herbs & soothe troubled woodland spirits to keep the ancient groves humming.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'sunleaf_herb',
    baseCount: 6,
    baseGold: 60,
    baseXp: 130,
    faction: 'verdant_circle',
    repAmount: 26,
    allowedRaces: ['elf', 'deer'],
  },
  {
    title: 'Wild Berry Foraging',
    giverName: 'Druidess Elowen',
    description: 'Forage Wild Berries from woodland thickets before frost sets in.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'berries',
    baseCount: 6,
    baseGold: 42,
    baseXp: 88,
    faction: 'verdant_circle',
    repAmount: 18,
  },
  {
    title: 'Calm the Mire Basilisks',
    giverName: 'Thornspeaker Sylvar',
    description: 'Venomous Fen Basilisks have upset the Thornmire balance. Cull them swiftly.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'mire_basilisk',
    baseCount: 2,
    baseGold: 112,
    baseXp: 225,
    faction: 'verdant_circle',
    repAmount: 30,
  },
  {
    title: 'Pilgrimage of the Wilds',
    giverName: 'Thornspeaker Sylvar',
    description: 'Cross a provincial Waystone Gate to survey how the seasons turn beyond the Heartlands.',
    category: 'faction',
    hintText: 'Pass through any N/S/E/W Waystone Gate on the province border.',
    objectiveType: 'explore',
    targetKey: 'any_outer_region',
    baseCount: 1,
    baseGold: 95,
    baseXp: 210,
    faction: 'verdant_circle',
    repAmount: 32,
    noScaleCount: true,
  },

  // ---- ARCANE COLLEGIUM & ASHBORN EMBER ----
  {
    title: 'Runestones for the Collegium',
    giverName: 'Archivist Vesper',
    description: 'Harvest Runestone Shards to reinforce dimensional wards against Demon King Malgorth.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'runestone',
    baseCount: 3,
    baseGold: 88,
    baseXp: 165,
    soulShards: 2,
    faction: 'arcane_collegium',
    repAmount: 28,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Aether Slime Samples',
    giverName: 'Magister Caelum',
    description: 'Collect Mana Gel from Azure Mana Slimes condensing near ley-springs.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'mana_gel',
    baseCount: 3,
    baseGold: 74,
    baseXp: 150,
    faction: 'arcane_collegium',
    repAmount: 24,
  },
  {
    title: 'Cinders of the Ashborn Hearth',
    giverName: 'Magister Caelum',
    description: 'Mine Black Coal Seams to stoke volcanic alloys and warded ember-braziers.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'coal_ore',
    baseCount: 5,
    baseGold: 66,
    baseXp: 135,
    faction: 'arcane_collegium',
    repAmount: 26,
    allowedRaces: ['ashborn', 'dwarf'],
  },
  {
    title: 'Study the Solar Phoenix',
    giverName: 'Magister Caelum',
    description: 'Test your might against the legendary Ashen Phoenix and record its ember cycle.',
    category: 'bounty',
    objectiveType: 'slay_boss',
    targetKey: 'ember_phoenix',
    baseCount: 1,
    baseGold: 185,
    baseXp: 400,
    soulShards: 6,
    faction: 'arcane_collegium',
    repAmount: 44,
    noScaleCount: true,
  },
  {
    title: 'Frostwing Ley Survey',
    giverName: 'Magister Caelum',
    description: 'Defeat a Frostfang Wyvern to study highland storm-aether.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'frost_wyvern',
    baseCount: 1,
    baseGold: 120,
    baseXp: 240,
    faction: 'arcane_collegium',
    repAmount: 30,
  },

  // ---- THE SHADOW VEIL ----
  {
    title: 'Crack the Fanged Chests',
    giverName: 'Broker Nyx',
    description: 'Treasure Mimics have infested smuggling stashes! Pry them open—permanently.',
    category: 'faction',
    objectiveType: 'kill',
    targetKey: 'mimic_chest',
    baseCount: 2,
    baseGold: 115,
    baseXp: 215,
    faction: 'shadow_veil',
    repAmount: 30,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Silk of the Crypt Weavers',
    giverName: 'Broker Nyx',
    description: 'Clear Crypt Weavers lurking in back-tunnels and marshes blocking our night-runners.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'ash_spider',
    baseCount: 4,
    baseGold: 66,
    baseXp: 135,
    faction: 'shadow_veil',
    repAmount: 24,
  },
  {
    title: 'Whisper Network',
    giverName: 'Broker Nyx',
    description: 'Pass coded greetings to 4 unsuspecting townsfolk across any market or tavern.',
    category: 'faction',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    baseCount: 4,
    baseGold: 70,
    baseXp: 130,
    faction: 'shadow_veil',
    repAmount: 26,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Moonless Dead-Drop',
    giverName: 'Broker Nyx',
    description: 'Stay unseen and endure an entire night cycle guarding a smuggler dead-drop along the back roads.',
    category: 'faction',
    objectiveType: 'survive_night',
    targetKey: 'night',
    baseCount: 1,
    baseGold: 98,
    baseXp: 195,
    faction: 'shadow_veil',
    repAmount: 30,
    minLevel: 4,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Cross-Border Contraband Run',
    giverName: 'Broker Nyx',
    description: 'Slip through any provincial Waystone Gate to verify patrol timings for our night-runners.',
    category: 'faction',
    hintText: 'Pass through any N/S/E/W Waystone Gate on the province border.',
    objectiveType: 'explore',
    targetKey: 'any_outer_region',
    baseCount: 1,
    baseGold: 112,
    baseXp: 230,
    faction: 'shadow_veil',
    repAmount: 34,
    minLevel: 6,
    noScaleCount: true,
  },

  // ---- THE ASHEN ORDER (Glowcaps, Rival Mages, Skeleton Rites) ----
  {
    title: 'Glowcaps of the Mire',
    giverName: 'Brother Vesper',
    description: 'Harvest bioluminescent Glowcap Shrooms from the marshes for coven elixirs.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'glowcap_mushroom',
    baseCount: 4,
    baseGold: 72,
    baseXp: 140,
    faction: 'ashen_order',
    repAmount: 24,
  },
  {
    title: 'Tithe of Barrow Bones',
    giverName: 'Brother Vesper',
    description: 'Bring Bleached Bone Shards to reinforce the ancient barrow wards and osseous frames.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'bone_shard',
    baseCount: 6,
    baseGold: 64,
    baseXp: 125,
    faction: 'ashen_order',
    repAmount: 24,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Sovereign Marrow Rite',
    giverName: 'Brother Vesper',
    description: 'Collect Night-Moss Herbs to sustain unliving bones without bowing to necromancers.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'shadow_herb',
    baseCount: 5,
    baseGold: 68,
    baseXp: 145,
    faction: 'ashen_order',
    repAmount: 28,
    allowedRaces: ['skeleton', 'slime'],
  },
  {
    title: 'Lanterns of the Mire',
    giverName: 'Brother Vesper',
    description: 'Gather Night-Moss Herbs from mist-bound hollows so the Coven may rekindle the ward braziers.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'shadow_herb',
    baseCount: 4,
    baseGold: 62,
    baseXp: 120,
    faction: 'ashen_order',
    repAmount: 22,
    minLevel: 2,
  },
  {
    title: 'Sever Rogue Necromancers',
    giverName: 'Brother Vesper',
    description: 'Destroy renegade Necromancers breaking the Coven’s pact during the long nights.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'necromancer',
    baseCount: 1,
    baseGold: 115,
    baseXp: 220,
    soulShards: 3,
    faction: 'ashen_order',
    repAmount: 35,
  },

  // ---- THE IRONFANG HORDE (Monster Lineage & Warren Quests) ----
  {
    title: 'Meat for Grotfang Feast',
    giverName: 'Warchief Skritch',
    description: 'Hunt wild game and gather Raw Meat for the free warren’s bonfire feast!',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'raw_meat',
    baseCount: 5,
    baseGold: 60,
    baseXp: 120,
    faction: 'monster_horde',
    repAmount: 26,
  },
  {
    title: 'Stags for the Warchief’s Spit',
    giverName: 'Chieftain Grokk Ironjaw',
    description: 'Bring whole Stag Carcasses straight to the Ironfang war-fire—true warriors share fresh game!',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'deer_carcass',
    baseCount: 2,
    baseGold: 84,
    baseXp: 165,
    faction: 'monster_horde',
    repAmount: 30,
    allowedRaces: ['orc', 'goblin', 'wolf', 'bear'],
  },
  {
    title: 'Crush the Pale Bone-Rattlers',
    giverName: 'Chieftain Grokk Ironjaw',
    description: 'Malgorth’s undead creep near our warrens! Smash shambling corpses to guard the free dens.',
    category: 'faction',
    objectiveType: 'kill',
    targetKey: 'corpse',
    baseCount: 5,
    baseGold: 68,
    baseXp: 140,
    faction: 'monster_horde',
    repAmount: 28,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Shiny Scrap & Stones',
    giverName: 'Tinker-Boss Zikkit',
    description: 'Haul Stone blocks to bolster the kobold workshops at the Monster Settlements.',
    category: 'faction',
    objectiveType: 'gather',
    targetKey: 'stone',
    baseCount: 12,
    baseGold: 55,
    baseXp: 110,
    faction: 'monster_horde',
    repAmount: 24,
    excludedOrigins: ['animal'],
  },
  {
    title: 'Warren Gel Condensed',
    giverName: 'Elder Bloop the Azure',
    description: 'Absorb and gather Azure Mana Gel for Slimebrook’s luminous ley-pool.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'mana_gel',
    baseCount: 4,
    baseGold: 72,
    baseXp: 145,
    faction: 'monster_horde',
    repAmount: 28,
    allowedRaces: ['slime'],
  },
  {
    title: 'Defy the Demon General',
    giverName: 'Warlord Vrag Ashhorn',
    description: 'The Ironfang Horde bows to NO Demon King! Strike down one of Malgorth’s bosses.',
    category: 'faction',
    objectiveType: 'slay_boss',
    targetKey: 'any_boss',
    baseCount: 1,
    baseGold: 155,
    baseXp: 340,
    soulShards: 5,
    faction: 'monster_horde',
    repAmount: 42,
    noScaleCount: true,
  },
  {
    title: 'Parley in the Warrens',
    giverName: 'Elder Bloop the Azure',
    description: 'Chat with 2 folks—warren-kin or wanderers alike—to spread word that the Horde seeks free trade.',
    category: 'side',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    baseCount: 2,
    baseGold: 48,
    baseXp: 98,
    faction: 'monster_horde',
    repAmount: 22,
    noScaleCount: true,
    excludedOrigins: ['animal'],
  },

  // ---- WILD ANIMAL INSTINCT QUESTS (Path C Species-Authentic) ----
  {
    title: 'Wolf Pack Hunt: Venison & Marrow',
    giverName: 'Instinct of the Pack',
    description: 'Follow the forest wind to claim Raw Cuts of fresh prey for your winter strength.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'raw_meat',
    baseCount: 4,
    baseGold: 0,
    baseXp: 135,
    soulShards: 2,
    faction: 'verdant_circle',
    repAmount: 26,
    allowedRaces: ['wolf'],
  },
  {
    title: 'Bear’s Honeycomb & River Feast',
    giverName: 'Call of the Pine Den',
    description: 'Forage Wild Berries or wild forest spoils so thick winter fur holds warm through any gale.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'berries',
    baseCount: 6,
    baseGold: 0,
    baseXp: 125,
    soulShards: 2,
    faction: 'verdant_circle',
    repAmount: 24,
    allowedRaces: ['bear'],
  },
  {
    title: 'Stag’s Sacred Grove Grazing',
    giverName: 'Spirit of the Antler',
    description: 'Seek sunlit meadow Sunleaf Herbs far from blight and clear paths for wandering herds.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'sunleaf_herb',
    baseCount: 5,
    baseGold: 0,
    baseXp: 130,
    soulShards: 2,
    faction: 'verdant_circle',
    repAmount: 28,
    allowedRaces: ['deer'],
  },
  {
    title: 'Corvid Glint & Sky-Omen',
    giverName: 'Echo of the Canopy',
    description: 'Collect fallen Runestone Shards glittering among ruins and watch where ambushers creep.',
    category: 'side',
    objectiveType: 'gather',
    targetKey: 'runestone',
    baseCount: 2,
    baseGold: 0,
    baseXp: 145,
    soulShards: 3,
    faction: 'verdant_circle',
    repAmount: 28,
    allowedRaces: ['crow'],
  },
  {
    title: 'Territorial Vigil Under Stars',
    giverName: 'Voice of the Living Forest',
    description: 'Endure a full night cycle patrolling your wild territory under moon and canopy.',
    category: 'side',
    objectiveType: 'survive_night',
    targetKey: 'night',
    baseCount: 1,
    baseGold: 0,
    baseXp: 165,
    soulShards: 2,
    faction: 'verdant_circle',
    repAmount: 28,
    noScaleCount: true,
    allowedOrigins: ['animal'],
  },
  {
    title: 'Save the Displaced Glades',
    giverName: 'Voice of the Living Forest',
    description: 'Step into an active Frontier Event (like The Burning Forest) to shelter wild creatures from chaos.',
    category: 'event',
    objectiveType: 'event',
    targetKey: 'any_event',
    baseCount: 1,
    baseGold: 0,
    baseXp: 240,
    soulShards: 4,
    faction: 'verdant_circle',
    repAmount: 36,
    noScaleCount: true,
    allowedOrigins: ['animal'],
  },
];

function inferTemplateMinLevel(tpl: QuestTemplate): number {
  if (tpl.minLevel !== undefined) return tpl.minLevel;
  if (tpl.objectiveType === 'slay_boss') return 10;
  if (tpl.objectiveType === 'event' || tpl.objectiveType === 'explore') return 4;
  if (
    tpl.targetKey === 'frost_wyvern' ||
    tpl.targetKey === 'mire_basilisk' ||
    tpl.targetKey === 'necromancer' ||
    tpl.targetKey === 'mimic_chest'
  ) {
    return 7;
  }
  if (
    tpl.targetKey === 'crypt_knight' ||
    tpl.targetKey === 'wraith' ||
    tpl.targetKey === 'orc_brute' ||
    tpl.targetKey === 'runestone'
  ) {
    return 4;
  }
  return 1;
}

function buildTailoredDescription(
  tpl: QuestTemplate,
  playerLevel: number,
  ctx?: QuestHeroContext
): { description: string; contextNote: string } {
  const race = ctx?.playerRace ?? 'human';
  const gender = ctx?.playerGender ?? 'male';
  const addr = getHeroAddressTokens(race, gender);
  const fDetail = FACTION_DETAILS[tpl.faction];
  const fRep = ctx?.factions?.[tpl.faction] ?? 0;
  const rivalRep = fDetail?.rival ? ctx?.factions?.[fDetail.rival] ?? 0 : 0;
  const isPledged = ctx?.allegianceFaction === tpl.faction;
  const tier = getQuestTierForLevel(playerLevel);
  const balSummary = getWorldBalanceSummary(ctx?.worldBalance);

  let lead = '';
  if (ctx?.playerRace) {
    if (fRep < 0 && tpl.faction !== 'shadow_veil') {
      lead = `Though ${fDetail?.shortName ?? tpl.faction} views you with distrust (${fRep} Rep), ${addr.casual}, completing this may mend your name. `;
    } else if (isPledged) {
      lead = `Sworn ${addr.kin} of ${fDetail?.shortName ?? tpl.faction}: `;
    } else if (fRep >= 80) {
      lead = `By request for an honored ${addr.raceLabel}, ${addr.honorific}: `;
    } else if (addr.isMonster && tpl.faction !== 'monster_horde' && tpl.faction !== 'shadow_veil' && tpl.faction !== 'ashen_order') {
      lead = `Even a ${addr.raceLabel} can earn ${fDetail?.shortName ?? tpl.faction} coin by steady deeds. `;
    } else if (rivalRep >= 60 && fDetail?.rival) {
      lead = `We know you've aided ${FACTION_DETAILS[fDetail.rival].shortName}, ${addr.casual}—prove where your loyalties lie. `;
    } else if (tpl.allowedRaces?.includes(race)) {
      lead = `Tailored for a ${addr.raceFlavorPrefix}: `;
    }
  }

  let balanceTail = '';
  if (ctx?.worldBalance) {
    const b = ctx.worldBalance;
    if (b.orderChaos <= -30 && (tpl.faction === 'guild' || tpl.faction === 'hearthwardens' || tpl.faction === 'dawnblade')) {
      balanceTail = ' (Urgent: rising frontier chaos raises the stakes.)';
    } else if (b.mortalWildborn <= -30 && tpl.faction === 'monster_horde') {
      balanceTail = ' (The free warrens rally behind our growing strength!)';
    } else if (b.mercyRuthless <= -30 && tpl.faction === 'shadow_veil') {
      balanceTail = ' (Feared blades draw premium shadow pay.)';
    }
  }

  const tags: string[] = [`${tier.label} · Lv.${Math.max(1, inferTemplateMinLevel(tpl))}+`];
  if (ctx?.playerRace) {
    tags.push(`${addr.raceLabel} (${gender === 'female' ? 'F' : 'M'})`);
  }
  if (ctx?.factions) {
    tags.push(`${fDetail?.shortName ?? tpl.faction} ${fRep >= 0 ? `+${fRep}` : fRep} Rep`);
  }
  if (fDetail?.rival) {
    tags.push(`Rival: ${FACTION_DETAILS[fDetail.rival].shortName}`);
  }
  if (balSummary.eraTag !== 'Fragile Equilibrium') {
    tags.push(balSummary.eraTag);
  }

  return {
    description: `${lead}${tpl.description}${balanceTail}`,
    contextNote: tags.join(' · '),
  };
}

function templateMatchesRace(tpl: QuestTemplate, playerRace?: RaceId): boolean {
  if (!playerRace) {
    // Preserve default full pool when no race filter provided
    return !tpl.allowedOrigins?.includes('animal') && !tpl.allowedRaces;
  }
  const origin = getOriginKindForRace(playerRace);
  if (tpl.allowedRaces && !tpl.allowedRaces.includes(playerRace)) return false;
  if (tpl.allowedOrigins && !tpl.allowedOrigins.includes(origin)) return false;
  if (tpl.excludedOrigins && tpl.excludedOrigins.includes(origin)) return false;
  return true;
}

function materializeTemplate(
  tpl: QuestTemplate,
  day: number,
  playerLevel: number,
  salt: number,
  playerRace?: RaceId,
  ctx?: QuestHeroContext
): Quest {
  const effectiveRace = ctx?.playerRace ?? playerRace;
  const effectiveGender = ctx?.playerGender ?? 'male';
  const mergedCtx: QuestHeroContext | undefined =
    ctx || effectiveRace
      ? {
          ...ctx,
          playerRace: effectiveRace,
          playerGender: effectiveGender,
        }
      : undefined;

  const scale = 1 + Math.floor((day + playerLevel) / 4) * 0.25;
  const targetCount = tpl.noScaleCount
    ? tpl.baseCount
    : Math.max(1, Math.round(tpl.baseCount * (tpl.objectiveType === 'survive_night' ? 1 : scale)));
  const isAnimal = effectiveRace ? getOriginKindForRace(effectiveRace) === 'animal' : false;
  const balSummary = getWorldBalanceSummary(mergedCtx?.worldBalance);
  const fRep = mergedCtx?.factions?.[tpl.faction] ?? 0;
  const standingBonus = fRep >= 150 ? 1.2 : fRep >= 80 ? 1.12 : fRep >= 30 ? 1.05 : 1.0;
  const minLv = inferTemplateMinLevel(tpl);
  const tier = getQuestTierForLevel(Math.max(playerLevel, minLv));
  const { description, contextNote } = buildTailoredDescription(tpl, playerLevel, mergedCtx);
  const repAmount = Math.round(
    tpl.repAmount * (mergedCtx?.allegianceFaction === tpl.faction ? 1.15 : 1)
  );

  const choices = buildQuestResolutionChoices({
    factionId: tpl.faction,
    objectiveType: tpl.objectiveType,
    title: tpl.title,
    giverName: tpl.giverName,
    townName: mergedCtx?.townName ?? FACTION_DETAILS[tpl.faction]?.seat.split('&')[0].trim(),
    baseRep: repAmount,
    playerRace: effectiveRace ?? 'human',
    playerGender: effectiveGender,
    isNpcPersonal: false,
  });

  return {
    id: `q_off_${Date.now().toString(36)}_${salt}_${Math.random().toString(36).slice(2, 5)}`,
    title: tpl.title,
    giverName: tpl.giverName,
    giverTownName: mergedCtx?.townName,
    description,
    category: tpl.category,
    factionId: tpl.faction,
    minLevel: minLv,
    minRep: tpl.minRep,
    tierLabel: tier.label,
    contextNote,
    hintText: tpl.hintText ?? 'Complete the objective, then choose how to resolve it in your Journal (M) to shape World Balance.',
    objectiveType: tpl.objectiveType,
    targetKey: tpl.targetKey,
    targetCount,
    progress: 0,
    rewardGold:
      isAnimal || tpl.baseGold === 0
        ? 0
        : Math.max(1000, Math.round(tpl.baseGold * 48 * scale * standingBonus * balSummary.bountyGoldMult)),
    rewardXp: Math.round(tpl.baseXp * scale * (isAnimal ? 1.18 : 1)),
    rewardSoulShards: tpl.soulShards ?? (isAnimal ? 1 : undefined),
    rewardRep: { faction: tpl.faction, amount: repAmount },
    choices,
    completed: false,
    claimed: false,
  };
}

export function generateOfflineQuests(
  day: number,
  playerLevel: number,
  count = 3,
  playerRace?: RaceId,
  ctx?: QuestHeroContext
): Quest[] {
  const effectiveRace = ctx?.playerRace ?? playerRace;
  const matching = OFFLINE_TEMPLATES.filter(
    (t) => templateMatchesRace(t, effectiveRace) && inferTemplateMinLevel(t) <= playerLevel + 3
  );
  const baseMatching =
    matching.length >= count ? matching : OFFLINE_TEMPLATES.filter((t) => templateMatchesRace(t, effectiveRace));

  const raceSpecials = effectiveRace
    ? baseMatching.filter(
        (t) =>
          t.allowedRaces?.includes(effectiveRace) ||
          t.allowedOrigins?.includes(getOriginKindForRace(effectiveRace))
      )
    : [];
  const generalPool = baseMatching.filter((t) => !raceSpecials.includes(t));

  const out: Quest[] = [];
  const workingSpecials = [...raceSpecials];
  const workingGeneral = [...generalPool];

  // Ensure at least one species/origin-tailored quest surfaces when available!
  if (workingSpecials.length > 0 && count > 0) {
    const idx = Math.floor(Math.random() * workingSpecials.length);
    const tpl = workingSpecials.splice(idx, 1)[0];
    out.push(materializeTemplate(tpl, day, playerLevel, 0, effectiveRace, ctx));
  }

  const combined = [...workingSpecials, ...workingGeneral];
  for (let i = out.length; i < count && combined.length > 0; i++) {
    const idx = Math.floor(Math.random() * combined.length);
    const tpl = combined.splice(idx, 1)[0];
    out.push(materializeTemplate(tpl, day, playerLevel, i, effectiveRace, ctx));
  }
  return out;
}

export function generateFactionQuest(
  factionId: FactionId,
  day: number,
  playerLevel: number,
  excludeTitles: string[] = [],
  playerRace?: RaceId,
  ctx?: QuestHeroContext,
  preferredTitle?: string
): Quest {
  const effectiveRace = ctx?.playerRace ?? playerRace;
  const matching = OFFLINE_TEMPLATES.filter(
    (t) => t.faction === factionId && templateMatchesRace(t, effectiveRace)
  );
  const fallbackFaction = OFFLINE_TEMPLATES.filter((t) => t.faction === factionId);
  const basePool = matching.length > 0 ? matching : fallbackFaction;

  if (preferredTitle) {
    const exact = basePool.find((t) => t.title === preferredTitle);
    if (exact) {
      return {
        ...materializeTemplate(exact, day, playerLevel, Math.floor(Math.random() * 999), effectiveRace, ctx),
        category: 'faction',
        factionId,
      };
    }
  }

  const levelFit = basePool.filter((t) => inferTemplateMinLevel(t) <= playerLevel + 2);
  const sizedPool = levelFit.length > 0 ? levelFit : basePool;
  const fresh = sizedPool.filter((t) => !excludeTitles.includes(t.title));
  const pool = fresh.length > 0 ? fresh : sizedPool.length > 0 ? sizedPool : OFFLINE_TEMPLATES;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...materializeTemplate(tpl, day, playerLevel, Math.floor(Math.random() * 999), effectiveRace, ctx),
    category: 'faction',
    factionId,
  };
}

export interface FactionBoardEntry {
  quest: Quest;
  locked: boolean;
  lockReason?: string;
  alreadyActive: boolean;
  isRedemption?: boolean;
}

/**
 * Returns the full browsable quest slate tailored for a specific faction,
 * taking into account the hero's level, race, gender, standing, allegiance, and world balance.
 */
export function getFactionQuestBoard(
  factionId: FactionId,
  day: number,
  playerLevel: number,
  ctx?: QuestHeroContext,
  activeTitles: string[] = []
): FactionBoardEntry[] {
  const effectiveRace = ctx?.playerRace;
  const fRep = ctx?.factions?.[factionId] ?? 0;
  const matching = OFFLINE_TEMPLATES.filter(
    (t) => t.faction === factionId && templateMatchesRace(t, effectiveRace)
  );
  const fallback = OFFLINE_TEMPLATES.filter((t) => t.faction === factionId);
  const pool = matching.length > 0 ? matching : fallback;

  const sorted = [...pool].sort((a, b) => inferTemplateMinLevel(a) - inferTemplateMinLevel(b));

  const entries: FactionBoardEntry[] = sorted.map((tpl, idx) => {
    const minLv = inferTemplateMinLevel(tpl);
    const isApex = tpl.objectiveType === 'slay_boss';
    const requiredRep = tpl.minRep ?? (isApex ? 30 : 0);
    const alreadyActive = activeTitles.includes(tpl.title);
    const isRedemption = fRep < 0 && minLv <= 4 && !isApex;

    let locked = false;
    let lockReason: string | undefined;
    if (playerLevel < minLv) {
      locked = true;
      lockReason = `Requires Lv.${minLv}`;
    } else if (fRep < 0 && !isRedemption && factionId !== 'shadow_veil') {
      locked = true;
      lockReason = `Hostile (${fRep} Rep) — complete a low-tier redemption task first`;
    } else if (requiredRep > 0 && fRep < requiredRep) {
      locked = true;
      lockReason = `Requires Friendly (${requiredRep}+ Rep)`;
    }

    const q = {
      ...materializeTemplate(tpl, day, playerLevel, idx, effectiveRace, ctx),
      id: `preview_${factionId}_${idx}_${tpl.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      category: 'faction' as QuestCategory,
      factionId,
      minLevel: minLv,
      minRep: requiredRep,
    };

    return {
      quest: q,
      locked,
      lockReason,
      alreadyActive,
      isRedemption,
    };
  });

  // Always guarantee at least 1 unlocked redemption contract if hostile
  if (fRep < 0 && entries.length > 0 && entries.every((e) => e.locked)) {
    entries[0].locked = false;
    entries[0].lockReason = undefined;
    entries[0].isRedemption = true;
  }

  return entries;
}

export function getQuestTemplateCount(): number {
  return OFFLINE_TEMPLATES.length;
}

