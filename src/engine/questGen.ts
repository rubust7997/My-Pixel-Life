import { FactionId, Quest } from '../types/game';

interface QuestTemplate {
  title: string;
  giverName: string;
  description: string;
  objectiveType: Quest['objectiveType'];
  targetKey: string;
  baseCount: number;
  baseGold: number;
  baseXp: number;
  faction: FactionId;
  repAmount: number;
}

const OFFLINE_TEMPLATES: QuestTemplate[] = [
  {
    title: 'Clear the Road Dead',
    giverName: 'Guildmaster Thorne',
    description: 'Slay shambling corpses prowling outside Oakhaven and the Hearth.',
    objectiveType: 'kill',
    targetKey: 'corpse',
    baseCount: 5,
    baseGold: 45,
    baseXp: 90,
    faction: 'guild',
    repAmount: 18,
  },
  {
    title: 'Silencing the Bone Bowmen',
    giverName: 'Guildmaster Thorne',
    description: 'Hunt down Bone Archers harassing travelers along the forest edge.',
    objectiveType: 'kill',
    targetKey: 'bone_archer',
    baseCount: 3,
    baseGold: 65,
    baseXp: 130,
    faction: 'guild',
    repAmount: 24,
  },
  {
    title: 'Stalkers in the Miasma',
    giverName: 'Lyra Briarbow',
    description: 'Eliminate Fog Stalkers lurking in the mist before an ambush.',
    objectiveType: 'kill',
    targetKey: 'fog_stalker',
    baseCount: 3,
    baseGold: 70,
    baseXp: 140,
    faction: 'guild',
    repAmount: 26,
  },
  {
    title: 'Cull the Blight Hounds',
    giverName: 'Lyra Briarbow',
    description: 'Track down rabid Blight Hounds hunting outside the palisades.',
    objectiveType: 'kill',
    targetKey: 'blight_hound',
    baseCount: 4,
    baseGold: 65,
    baseXp: 125,
    faction: 'hearthwardens',
    repAmount: 22,
  },
  {
    title: 'Shatter the Crypt Knights',
    giverName: 'Guildmaster Thorne',
    description: 'Destroy armored Crypt Knights marching from the Blighted Ruins.',
    objectiveType: 'kill',
    targetKey: 'crypt_knight',
    baseCount: 2,
    baseGold: 95,
    baseXp: 185,
    faction: 'guild',
    repAmount: 30,
  },
  {
    title: 'Sever the Necromancer Coven',
    giverName: 'Brother Vesper',
    description: 'Destroy Necromancers raising the dead during the long nights.',
    objectiveType: 'kill',
    targetKey: 'necromancer',
    baseCount: 1,
    baseGold: 110,
    baseXp: 210,
    faction: 'ashen_order',
    repAmount: 35,
  },
  {
    title: 'Timber for the Bastion',
    giverName: 'Hearthwarden Steward',
    description: 'Fell trees with your Woodcutter Axe and gather fresh Timber Logs.',
    objectiveType: 'gather',
    targetKey: 'wood',
    baseCount: 14,
    baseGold: 35,
    baseXp: 70,
    faction: 'hearthwardens',
    repAmount: 15,
  },
  {
    title: 'Crag Iron Shipment',
    giverName: 'Oakhaven Blacksmith',
    description: 'Mine Raw Iron Ore in the Shattered Crags using an Iron Pickaxe.',
    objectiveType: 'gather',
    targetKey: 'iron_ore',
    baseCount: 6,
    baseGold: 60,
    baseXp: 110,
    faction: 'hearthwardens',
    repAmount: 22,
  },
  {
    title: 'Copper Seams & Kiln Fuel',
    giverName: 'Master Smith Halvar',
    description: 'Prospect Raw Copper Ore from meadows and crag veins for smithy tools.',
    objectiveType: 'gather',
    targetKey: 'copper_ore',
    baseCount: 6,
    baseGold: 48,
    baseXp: 95,
    faction: 'hearthwardens',
    repAmount: 18,
  },
  {
    title: 'Riverbank Clay & Bricks',
    giverName: 'Elder Rowan',
    description: 'Dig Riverbank Clay from marsh shores to fire durable village bricks.',
    objectiveType: 'gather',
    targetKey: 'river_clay',
    baseCount: 6,
    baseGold: 45,
    baseXp: 90,
    faction: 'hearthwardens',
    repAmount: 16,
  },
  {
    title: 'Glowcaps of the Mire',
    giverName: 'Brother Vesper',
    description: 'Harvest bioluminescent Glowcap Shrooms from the marshes for arcane elixirs.',
    objectiveType: 'gather',
    targetKey: 'glowcap_mushroom',
    baseCount: 4,
    baseGold: 72,
    baseXp: 135,
    faction: 'ashen_order',
    repAmount: 24,
  },
  {
    title: 'Runestones for the Order',
    giverName: 'Ashen Order Archivist',
    description: 'Harvest Runestone Shards to reinforce town wards against the Blood Moon.',
    objectiveType: 'gather',
    targetKey: 'runestone',
    baseCount: 3,
    baseGold: 85,
    baseXp: 150,
    faction: 'ashen_order',
    repAmount: 28,
  },
  {
    title: 'Sharpen the Perimeter',
    giverName: 'Hearthwarden Steward',
    description: 'Set upright Wooden Palisades around the camp to keep raiders and beasts at bay.',
    objectiveType: 'build',
    targetKey: 'wood_palisade',
    baseCount: 6,
    baseGold: 42,
    baseXp: 85,
    faction: 'hearthwardens',
    repAmount: 18,
  },
  {
    title: 'Fortify the Perimeter',
    giverName: 'Kael the Shieldbearer',
    description: 'Construct Bastion Stone Walls around your settlement.',
    objectiveType: 'build',
    targetKey: 'stone_wall',
    baseCount: 4,
    baseGold: 55,
    baseXp: 105,
    faction: 'hearthwardens',
    repAmount: 20,
  },
  {
    title: 'Light Against the Fog',
    giverName: 'Aurelion, Ember Patron',
    description: 'Place Brazier Torches to push back the creeping darkness.',
    objectiveType: 'build',
    targetKey: 'torch_post',
    baseCount: 3,
    baseGold: 40,
    baseXp: 85,
    faction: 'hearthwardens',
    repAmount: 16,
  },
  {
    title: 'Endure the Long Night',
    giverName: 'Guildmaster Thorne',
    description: 'Survive through another full night cycle without falling.',
    objectiveType: 'survive_night',
    targetKey: 'night',
    baseCount: 1,
    baseGold: 80,
    baseXp: 160,
    faction: 'guild',
    repAmount: 30,
  },
];

export function generateOfflineQuests(day: number, playerLevel: number, count = 3): Quest[] {
  const pool = [...OFFLINE_TEMPLATES];
  const out: Quest[] = [];
  const scale = 1 + Math.floor((day + playerLevel) / 4) * 0.25;

  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const tpl = pool.splice(idx, 1)[0];
    const targetCount = Math.max(1, Math.round(tpl.baseCount * (tpl.objectiveType === 'survive_night' ? 1 : scale)));
    out.push({
      id: `q_off_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      title: tpl.title,
      giverName: tpl.giverName,
      description: tpl.description,
      objectiveType: tpl.objectiveType,
      targetKey: tpl.targetKey,
      targetCount,
      progress: 0,
      rewardGold: Math.max(1000, Math.round(tpl.baseGold * 48 * scale)),
      rewardXp: Math.round(tpl.baseXp * scale),
      rewardRep: { faction: tpl.faction, amount: tpl.repAmount },
      completed: false,
      claimed: false,
    });
  }

  return out;
}
