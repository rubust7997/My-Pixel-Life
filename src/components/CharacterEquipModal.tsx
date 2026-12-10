import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Shield,
  Sword,
  Lock,
  Plus,
  Award,
  Backpack,
  Scale,
  Wand2,
  AlertTriangle,
  Thermometer,
  Activity,
  Heart,
  Zap,
  Sparkles,
  Flame,
  Footprints,
  EyeOff,
} from 'lucide-react';
import { CoinAmount } from './CoinAmount';
import {
  AnimalSkillId,
  ArmorClassTier,
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterSave,
  ClassSkillId,
  DetectedClass,
  HotbarSlot,
  LanguageId,
  PlayerStats,
  ProfessionSkillKey,
  ShieldDef,
  SpellDef,
  WeaponDef,
} from '../types/game';
import {
  ANIMAL_SKILLS,
  BACKPACK_DEFS,
  detectFightingStyle,
  FACTION_META,
  getAnimalSkillsForRace,
  getArmorWeight,
  getBackpackDef,
  getCarryCapacity,
  getForgingPixelBudget,
  getProfessionLevel,
  getRaceDietProfile,
  getShieldWeight,
  getTotalCarriedWeight,
  getWeaponWeight,
  isArmorEquipped,
  isTwoHandedWeapon,
  LEVEL10_SPECIALIZATIONS,
  MOUNTS,
  PROFESSION_META,
  RACES,
  solveBackpackLayout,
} from '../engine/catalog';
import {
  ARMOR_CLASS_META,
  computeEquippedArmorProfile,
  inferArmorPieceClass,
} from '../engine/modularForge';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { getAnimalFactionStanding, isAnimalRace } from '../engine/isekaiSaga';
import {
  ALL_LANGUAGE_IDS,
  getComprehensionTier,
  LANGUAGE_META,
  normalizeLanguageMap,
} from '../engine/languages';
import { LayeredHeroIcon, PixelCanvasIcon } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelFiligreeRule } from './MedievalChrome';
import { ClassSkillTreePanel } from './ClassSkillTreePanel';
import { AnimeArmorShowcase } from './AnimeArmorShowcase';
import { getAvailableTalentPoints } from '../engine/classSkillTrees';

type InspectedTarget =
  | { type: 'weapon'; weapon: WeaponDef; equipped: boolean; equippedOffhand: boolean }
  | { type: 'shield'; shield: ShieldDef; equipped: boolean }
  | { type: 'armor'; armor: ArmorDef; equipped: boolean; equippedRingSlot: 'ring' | 'ring2' | null }
  | { type: 'spell'; spell: SpellDef; equipped: boolean };

interface CharacterEquipModalProps {
  character: CharacterSave;
  effectiveStats: {
    maxHp: number;
    defense: number;
    arcana: number;
    stealth: number;
    mountSpeed: number;
    might?: number;
    agility?: number;
    speedBonus?: number;
    carryBonus?: number;
    warmthBonus?: number;
    twoHanded?: boolean;
    dualWielding?: boolean;
  };
  heroTitle?: string;
  bagsOpen?: boolean;
  onOpenBags?: () => void;
  onAllocateSkill: (
    stat: keyof Pick<PlayerStats, 'might' | 'agility' | 'arcana' | 'stealth' | 'defense' | 'forging' | 'gathering'>
  ) => void;
  onChooseSpecialization: (specTitle: string, chosenClass: DetectedClass) => void;
  onEquipWeapon: (id: string) => void;
  onEquipShield: (id: string | null) => void;
  onEquipOffhandWeapon?: (id: string | null) => void;
  onEquipArmor: (slot: ArmorSlot | 'ring2', id: string | null) => void;
  onEquipSpell: (id: string) => void;
  onEquipBackpack?: (backpackId: BackpackId) => void;
  onAssignHotbar: (slotIdx: number, slot: HotbarSlot) => void;
  initialTab?: 'sheet' | 'skills' | 'talents';
  onLearnClassTalent?: (skillId: ClassSkillId) => { ok: boolean; reason?: string; newRank?: number };
  onRespecClassTalents?: () => { ok: boolean; reason?: string; cost?: number; refunded?: number };
  classSkillCooldowns?: Record<string, number>;
  onUpgradeAnimalSkill?: (skillId: AnimalSkillId) => void;
  onClose: () => void;
}

const ARMOR_CLASS_ORDER: ArmorClassTier[] = ['cloth', 'light', 'medium', 'heavy', 'plate'];

const GUILD_RANKS = [
  { min: 0, title: 'Initiate' },
  { min: 40, title: 'Wayfarer' },
  { min: 100, title: 'Ironhand' },
  { min: 180, title: 'Vanguard' },
  { min: 280, title: 'Warden' },
  { min: 420, title: 'Grandmaster' },
];

function getGuildRankTitle(points: number): string {
  let title = GUILD_RANKS[0].title;
  for (const r of GUILD_RANKS) {
    if (points >= r.min) title = r.title;
  }
  return title;
}

export function CharacterEquipModal({
  character,
  effectiveStats,
  heroTitle,
  bagsOpen = false,
  onOpenBags,
  onAllocateSkill,
  onChooseSpecialization,
  onEquipWeapon,
  onEquipShield,
  onEquipOffhandWeapon,
  onEquipArmor,
  onEquipSpell,
  onEquipBackpack,
  onAssignHotbar,
  initialTab = 'sheet',
  onLearnClassTalent,
  onRespecClassTalents,
  classSkillCooldowns,
  onUpgradeAnimalSkill,
  onClose,
}: CharacterEquipModalProps) {
  const [activeTab, setActiveTab] = useState<'sheet' | 'skills' | 'talents'>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [inspectedKey, setInspectedKey] = useState<string | null>(
    character.equippedWeaponId
      ? `weapon:${character.equippedWeaponId}`
      : character.equippedArmor.chest
        ? `armor:${character.equippedArmor.chest}`
        : null
  );

  const race = RACES[character.race] || RACES.human;
  const dietProfile = getRaceDietProfile(character.race);
  const isAnimal = isAnimalRace(character.race);
  const availableTalentPoints = useMemo(
    () => (isAnimal ? 0 : getAvailableTalentPoints(character)),
    [isAnimal, character.stats.level, character.specializedClass, character.classTalents]
  );
  const animalSkills = useMemo(
    () => (isAnimal ? getAnimalSkillsForRace(character.race) : []),
    [isAnimal, character.race]
  );
  const animalDual = useMemo(
    () => (isAnimal ? getAnimalFactionStanding(character.factions, character.animalDualFavor) : null),
    [isAnimal, character.factions, character.animalDualFavor]
  );
  const playerLanguages = useMemo(() => {
    const normalized = normalizeLanguageMap(character.race, character.languages);
    return ALL_LANGUAGE_IDS.map((id: LanguageId) => {
      const fluency = normalized[id] ?? 0;
      return {
        id,
        meta: LANGUAGE_META[id],
        fluency,
        tier: getComprehensionTier(fluency),
      };
    });
  }, [character.race, character.languages]);

  const detectedClass = isAnimal ? 'Wild Instinct' : detectFightingStyle(character.combatStyle);
  const canSpecialize = !isAnimal && character.stats.level >= 10 && !character.specializedClass;
  const pixelBudget = getForgingPixelBudget(character.stats.forging);

  const equippedWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId) ?? null;
  const mainIsTwoHanded = isTwoHandedWeapon(equippedWeapon);
  const equippedOffhandWeapon =
    !mainIsTwoHanded && !character.equippedShieldId && character.equippedOffhandWeaponId
      ? character.weapons.find((w) => w.id === character.equippedOffhandWeaponId) ?? null
      : null;
  const equippedShield = !mainIsTwoHanded
    ? character.shields.find((s) => s.id === character.equippedShieldId) ?? null
    : null;
  const equippedHelm = character.armors.find((a) => a.id === character.equippedArmor.helm) ?? null;
  const equippedChest = character.armors.find((a) => a.id === character.equippedArmor.chest) ?? null;
  const equippedLegs = character.armors.find((a) => a.id === character.equippedArmor.legs) ?? null;
  const equippedBoots = character.armors.find((a) => a.id === character.equippedArmor.boots) ?? null;
  const equippedBelt = character.armors.find((a) => a.id === character.equippedArmor.belt) ?? null;
  const equippedRing1 = character.armors.find((a) => a.id === character.equippedArmor.ring) ?? null;
  const equippedRing2 = character.armors.find((a) => a.id === character.equippedArmor.ring2) ?? null;
  const equippedSpell = character.spells.find((sp) => sp.id === character.equippedSpellId) ?? null;

  const equippedArmors = useMemo(
    () =>
      [
        equippedHelm,
        equippedChest,
        equippedLegs,
        equippedBoots,
        equippedBelt,
        equippedRing1,
        equippedRing2,
      ].filter((a): a is ArmorDef => Boolean(a)),
    [equippedHelm, equippedChest, equippedLegs, equippedBoots, equippedBelt, equippedRing1, equippedRing2]
  );

  const armorProfile = useMemo(() => computeEquippedArmorProfile(equippedArmors), [equippedArmors]);

  const activePack = getBackpackDef(character.equippedBackpackId);
  const ownedPacks =
    character.ownedBackpacks && character.ownedBackpacks.length > 0
      ? character.ownedBackpacks
      : (['satchel'] as BackpackId[]);

  const totalWeight = useMemo(
    () => getTotalCarriedWeight(character),
    [character.inventory, character.weapons, character.shields, character.armors]
  );
  const effMight = effectiveStats.might ?? character.stats.might;
  const effAgility = effectiveStats.agility ?? character.stats.agility;
  const carryCapacity = getCarryCapacity(
    effMight,
    character.equippedBackpackId,
    effectiveStats.carryBonus ?? 0
  );
  const overEncumbered = totalWeight > carryCapacity;
  const weightPct = Math.min(100, Math.round((totalWeight / Math.max(1, carryCapacity)) * 100));

  // Kill counts split by hostile threats vs wildlife
  const { threatsSlain, wildlifeHunted } = useMemo(() => {
    let threats = 0;
    let wildlife = 0;
    for (const entry of Object.values(character.bestiary ?? {})) {
      threats += entry?.kills ?? 0;
    }
    for (const entry of Object.values(character.wildlifeBestiary ?? {})) {
      wildlife += entry?.kills ?? 0;
    }
    return { threatsSlain: threats, wildlifeHunted: wildlife };
  }, [character.bestiary, character.wildlifeBestiary]);

  // Derived combat estimates
  const mightDamageBonus = Math.round(effMight * 1.4);
  const effectiveWeaponDmg = equippedWeapon ? equippedWeapon.damage + mightDamageBonus : 5 + mightDamageBonus;
  const dualWieldSpeedMult = equippedOffhandWeapon ? 1.25 : 1.0;
  const effectiveAttackSpeed = equippedWeapon
    ? Number((equippedWeapon.speed * (1 + Math.max(0, effAgility - 2) * 0.02) * dualWieldSpeedMult).toFixed(2))
    : 1.6;
  const offhandContrib = equippedOffhandWeapon ? Math.round((equippedOffhandWeapon.damage + mightDamageBonus * 0.5) * 0.45) : 0;
  const estDps = Number(((effectiveWeaponDmg + offhandContrib) * effectiveAttackSpeed).toFixed(1));
  const estMitigationPct = Math.min(75, Math.round((effectiveStats.defense / (effectiveStats.defense + 42)) * 100));

  const inspectedTarget = useMemo<InspectedTarget | null>(() => {
    if (!inspectedKey) return null;
    if (inspectedKey.startsWith('weapon:')) {
      const id = inspectedKey.slice(7);
      const w = character.weapons.find((x) => x.id === id);
      if (w) {
        return {
          type: 'weapon',
          weapon: w,
          equipped: character.equippedWeaponId === w.id,
          equippedOffhand: character.equippedOffhandWeaponId === w.id,
        };
      }
    }
    if (inspectedKey.startsWith('shield:')) {
      const id = inspectedKey.slice(7);
      const s = character.shields.find((x) => x.id === id);
      if (s) return { type: 'shield', shield: s, equipped: character.equippedShieldId === s.id };
    }
    if (inspectedKey.startsWith('armor:')) {
      const id = inspectedKey.slice(6);
      const a = character.armors.find((x) => x.id === id);
      if (a) {
        const ringSlot =
          character.equippedArmor.ring === a.id
            ? 'ring'
            : character.equippedArmor.ring2 === a.id
              ? 'ring2'
              : null;
        return {
          type: 'armor',
          armor: a,
          equipped: isArmorEquipped(character, a.id),
          equippedRingSlot: ringSlot,
        };
      }
    }
    if (inspectedKey.startsWith('spell:')) {
      const id = inspectedKey.slice(6);
      const sp = character.spells.find((x) => x.id === id);
      if (sp) return { type: 'spell', spell: sp, equipped: character.equippedSpellId === sp.id };
    }
    return null;
  }, [inspectedKey, character]);

  const handleClickPaperDollSlot = (slotType: 'weapon' | 'offhand' | ArmorSlot | 'ring2') => {
    if (slotType === 'weapon' && equippedWeapon) setInspectedKey(`weapon:${equippedWeapon.id}`);
    else if (slotType === 'offhand') {
      if (equippedShield) setInspectedKey(`shield:${equippedShield.id}`);
      else if (equippedOffhandWeapon) setInspectedKey(`weapon:${equippedOffhandWeapon.id}`);
    } else if (slotType === 'helm' && equippedHelm) setInspectedKey(`armor:${equippedHelm.id}`);
    else if (slotType === 'chest' && equippedChest) setInspectedKey(`armor:${equippedChest.id}`);
    else if (slotType === 'legs' && equippedLegs) setInspectedKey(`armor:${equippedLegs.id}`);
    else if (slotType === 'boots' && equippedBoots) setInspectedKey(`armor:${equippedBoots.id}`);
    else if (slotType === 'belt' && equippedBelt) setInspectedKey(`armor:${equippedBelt.id}`);
    else if (slotType === 'ring' && equippedRing1) setInspectedKey(`armor:${equippedRing1.id}`);
    else if (slotType === 'ring2' && equippedRing2) setInspectedKey(`armor:${equippedRing2.id}`);
  };

  const renderPaperSlot = (
    label: string,
    slotType: 'weapon' | 'offhand' | ArmorSlot | 'ring2',
    sprite: string[] | null,
    itemName: string | null,
    subtext: string,
    sizeClass = 'w-16 h-16',
    lockedReason?: string | null
  ) => {
    const isInspected =
      (slotType === 'weapon' && equippedWeapon && inspectedKey === `weapon:${equippedWeapon.id}`) ||
      (slotType === 'offhand' &&
        ((equippedShield && inspectedKey === `shield:${equippedShield.id}`) ||
          (equippedOffhandWeapon && inspectedKey === `weapon:${equippedOffhandWeapon.id}`))) ||
      (slotType === 'helm' && equippedHelm && inspectedKey === `armor:${equippedHelm.id}`) ||
      (slotType === 'chest' && equippedChest && inspectedKey === `armor:${equippedChest.id}`) ||
      (slotType === 'legs' && equippedLegs && inspectedKey === `armor:${equippedLegs.id}`) ||
      (slotType === 'boots' && equippedBoots && inspectedKey === `armor:${equippedBoots.id}`) ||
      (slotType === 'belt' && equippedBelt && inspectedKey === `armor:${equippedBelt.id}`) ||
      (slotType === 'ring' && equippedRing1 && inspectedKey === `armor:${equippedRing1.id}`) ||
      (slotType === 'ring2' && equippedRing2 && inspectedKey === `armor:${equippedRing2.id}`);

    return (
      <button
        type="button"
        onClick={() => handleClickPaperDollSlot(slotType)}
        title={lockedReason || (itemName ? `${itemName} (${subtext})` : `${label} — Empty`)}
        className={`relative flex flex-col items-center justify-center p-1 transition-colors cursor-pointer ${sizeClass} ${
          lockedReason
            ? 'bg-[#0b0806] border border-[#5e4624]/50 opacity-75'
            : isInspected
              ? 'rpg-slot-active'
              : 'rpg-slot hover:border-[#c99e56]'
        }`}
      >
        <span className="absolute -top-2 left-1 px-1 bg-[#140f0b] border border-[#3a2c1d] text-[8px] uppercase tracking-wider text-[#bda580] whitespace-nowrap font-display">
          {label}
        </span>
        {lockedReason ? (
          <div className="flex flex-col items-center gap-0.5 text-center">
            <Lock className="w-3.5 h-3.5 text-[#d6ab5e]/80" />
            <span className="text-[9px] text-[#e6c989] leading-tight">2H Grip</span>
          </div>
        ) : sprite ? (
          <PixelCanvasIcon grid={sprite} size={32} />
        ) : (
          <span className="text-[9px] text-[#5e4d39]">Empty</span>
        )}
      </button>
    );
  };

  const attributeBreakdown = useMemo(() => {
    const all: {
      key: keyof Pick<PlayerStats, 'might' | 'agility' | 'arcana' | 'stealth' | 'defense' | 'forging' | 'gathering'>;
      label: string;
      base: number;
      effective: number;
      desc: string;
    }[] = [
      {
        key: 'might',
        label: 'Might',
        base: character.stats.might,
        effective: effMight,
        desc: isAnimal ? 'Natural strike DMG · +5 lbs Carry Cap' : 'Melee & bow DMG · +5 lbs Carry Cap',
      },
      {
        key: 'agility',
        label: 'Agility',
        base: character.stats.agility,
        effective: effAgility,
        desc: 'Swing speed & swift stride',
      },
      {
        key: 'arcana',
        label: 'Arcana',
        base: character.stats.arcana,
        effective: effectiveStats.arcana,
        desc: 'Spell power & mana regen',
      },
      {
        key: 'stealth',
        label: 'Stealth',
        base: character.stats.stealth,
        effective: effectiveStats.stealth,
        desc: 'Ambush crit & lower detection',
      },
      {
        key: 'defense',
        label: 'Defense',
        base: character.stats.defense,
        effective: effectiveStats.defense,
        desc: 'Damage mitigation & poise',
      },
      {
        key: 'forging',
        label: 'Forging',
        base: character.stats.forging,
        effective: character.stats.forging,
        desc: `Template quality & ${pixelBudget}px studio`,
      },
      {
        key: 'gathering',
        label: 'Gathering',
        base: character.stats.gathering ?? 2,
        effective: character.stats.gathering ?? 2,
        desc: isAnimal ? 'Foraging yields & scent tracking' : 'Harvest speed & bonus yields',
      },
    ];
    return isAnimal ? all.filter((row) => row.key !== 'arcana' && row.key !== 'forging') : all;
  }, [
    character.stats.might,
    character.stats.agility,
    character.stats.arcana,
    character.stats.stealth,
    character.stats.defense,
    character.stats.forging,
    character.stats.gathering,
    effMight,
    effAgility,
    effectiveStats.arcana,
    effectiveStats.stealth,
    effectiveStats.defense,
    pixelBudget,
    isAnimal,
  ]);

  const hotbarBindSpec = useMemo<HotbarSlot | null>(() => {
    if (!inspectedTarget) return null;
    if (inspectedTarget.type === 'weapon') return { kind: 'weapon', refId: inspectedTarget.weapon.id };
    if (inspectedTarget.type === 'shield') return { kind: 'shield', refId: inspectedTarget.shield.id };
    if (inspectedTarget.type === 'spell') return { kind: 'spell', refId: inspectedTarget.spell.id };
    return null;
  }, [inspectedTarget]);

  const allegianceName = character.allegianceFaction
    ? FACTION_META[character.allegianceFaction]?.name ?? character.allegianceFaction
    : 'Independent';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 md:p-4">
      <div
        className={`rpg-panel max-w-5xl w-full max-h-[91vh] flex flex-col overflow-hidden transition-all ${
          bagsOpen ? 'xl:mr-80' : ''
        }`}
      >
        <PixelCornerRivets size={14} tone="gold" />

        {/* Ornate Header */}
        <div className="rpg-header-band px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rpg-slot w-11 h-11 flex items-center justify-center shrink-0">
              <LayeredHeroIcon character={character} size={36} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5e7c6] truncate">
                {character.name}{' '}
                <span className="text-[#a89275] font-normal">
                  · {race.name} · {character.gender === 'female' ? 'Female' : 'Male'}
                </span>
              </h2>
              <div className="text-xs text-[#cbb692] font-mono-tabular flex flex-wrap items-center gap-x-2">
                <span>
                  Lv.{character.stats.level} {character.specializedClass || detectedClass}
                </span>
                {heroTitle && (
                  <>
                    <span className="text-[#634f38]">·</span>
                    <span className="text-[#e6c478]">{heroTitle}</span>
                  </>
                )}
                <span className="text-[#634f38]">·</span>
                <span className="text-[#f2cf78]">
                  {isAnimal
                    ? 'Wild Instincts (No Mana / No Forged Gear)'
                    : armorProfile.overallClass === 'unarmored'
                      ? 'Unarmored'
                      : `${ARMOR_CLASS_META[armorProfile.overallClass].label} Armor`}
                </span>
                <span className="text-[#634f38]">·</span>
                <CoinAmount copper={character.gold} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('sheet')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 border ${
                activeTab === 'sheet'
                  ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f]'
                  : 'bg-[#17120e] border-[#3a2d1e] text-[#a89275] hover:text-[#f2e6cf]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Character &amp; Stats
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('skills')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 border ${
                activeTab === 'skills'
                  ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f]'
                  : 'bg-[#17120e] border-[#3a2d1e] text-[#a89275] hover:text-[#f2e6cf]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Skills &amp; Class
              {character.stats.skillPoints > 0 && (
                <span className="font-mono-tabular text-[#94e8a4]">+{character.stats.skillPoints}</span>
              )}
            </button>
            {!isAnimal && (
              <button
                type="button"
                onClick={() => setActiveTab('talents')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 border ${
                  activeTab === 'talents'
                    ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f]'
                    : 'bg-[#17120e] border-[#3a2d1e] text-[#a89275] hover:text-[#f2e6cf]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Talents (T)
                {availableTalentPoints > 0 && (
                  <span className="font-mono-tabular text-[#94e8a4]">+{availableTalentPoints}</span>
                )}
                {canSpecialize && availableTalentPoints === 0 && (
                  <span className="font-mono-tabular text-[#f2cf78]">!</span>
                )}
              </button>
            )}

            {onOpenBags && (
              <button
                type="button"
                onClick={onOpenBags}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  bagsOpen ? 'rpg-btn-gold' : 'rpg-btn text-[#e6d5b8]'
                }`}
              >
                <Backpack className="w-3.5 h-3.5" />
                {bagsOpen ? 'Hide Bags (B)' : 'Open Bags (B)'}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Character Sheet"
              className="rpg-btn w-8 h-8 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1 bg-[#140f0b]">
          {activeTab === 'sheet' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT (4 cols): Equipped Paper Doll + Active Bag + Spell/Mount */}
              <div className="lg:col-span-4 space-y-3">
                <div className="rpg-inset p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-display font-semibold text-[#e6c989] uppercase tracking-wider">
                      Equipped Gear
                    </span>
                    <span className="text-[10px] text-[#9d8868]">Click slot to inspect</span>
                  </div>

                  {isAnimal ? (
                    <>
                      <div className="bg-[#23180e] border border-[#8c622d] px-2.5 py-2 text-[11px] leading-snug text-[#f0c78b]">
                        <span className="font-display font-bold text-[#ffe0a6]">Wild Beast Form:</span>{' '}
                        You fight with scaling natural attacks &amp; species Instinct Skills (No Mana), and live off the land using{' '}
                        <span className="font-mono-tabular font-semibold text-[#a3e072]">Forage (Z)</span>.
                        Forged humanoid weapons, shields, armor, and tools cannot be equipped.
                      </div>

                      <div className="bg-[#0c0907] border border-[#3a2c1d] p-3.5 flex items-center justify-center gap-4">
                        <div
                          title="Wild Form Preview"
                          className="w-20 h-20 bg-[#140f0b] border border-[#5e472d] flex items-center justify-center"
                        >
                          <LayeredHeroIcon character={character} size={64} />
                        </div>
                        {renderPaperSlot(
                          'Natural Attack',
                          'weapon',
                          equippedWeapon?.sprite ?? null,
                          equippedWeapon?.name ?? race.naturalAttackName ?? 'Natural Strike',
                          equippedWeapon ? `${equippedWeapon.damage} DMG` : 'Natural',
                          'w-20 h-20'
                        )}
                      </div>
                    </>
                  ) : (
                    /* Armored Paper-Doll Silhouette */
                    <div className="bg-[#0c0907] border border-[#3a2c1d] p-3.5 flex flex-col items-center gap-3">
                      <AnimeArmorShowcase
                        character={character}
                        armorClass={armorProfile.overallClass}
                        equippedChest={equippedChest}
                        equippedHelm={equippedHelm}
                        equippedWeapon={equippedWeapon}
                        equippedOffhandWeapon={equippedOffhandWeapon}
                        equippedShield={equippedShield}
                        totalDefense={effectiveStats.defense}
                        classLabel={character.specializedClass ?? detectedClass}
                      />
                      <div className="flex items-center justify-center gap-3">
                        {renderPaperSlot(
                          'Helm',
                          'helm',
                          equippedHelm?.sprite ?? null,
                          equippedHelm?.name ?? null,
                          equippedHelm ? `+${equippedHelm.defense} Def` : 'None',
                          'w-14 h-14'
                        )}
                        <div
                          title="Live Equipped Sprite Preview"
                          className="w-14 h-14 bg-[#140f0b] border border-[#5e472d] flex items-center justify-center"
                        >
                          <LayeredHeroIcon character={character} size={44} />
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-2.5">
                        {renderPaperSlot(
                          'Main Hand',
                          'weapon',
                          equippedWeapon?.sprite ?? null,
                          equippedWeapon?.name ?? null,
                          equippedWeapon ? `${equippedWeapon.damage} DMG${mainIsTwoHanded ? ' · 2H' : ''}` : 'None',
                          'w-16 h-16'
                        )}
                        {renderPaperSlot(
                          'Chest',
                          'chest',
                          equippedChest?.sprite ?? null,
                          equippedChest?.name ?? null,
                          equippedChest ? `+${equippedChest.defense} Def` : 'None',
                          'w-16 h-16'
                        )}
                        {renderPaperSlot(
                          equippedOffhandWeapon ? 'Dual Hand' : 'Offhand',
                          'offhand',
                          equippedShield?.sprite ?? equippedOffhandWeapon?.sprite ?? null,
                          equippedShield?.name ?? equippedOffhandWeapon?.name ?? null,
                          equippedShield
                            ? `${Math.round(equippedShield.blockMitigation * 100)}% Block`
                            : equippedOffhandWeapon
                              ? `${equippedOffhandWeapon.damage} DMG Dual`
                              : 'Shield / 1H Weapon',
                          'w-16 h-16',
                          mainIsTwoHanded ? 'Blocked: 2-Handed weapon equipped' : null
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-2.5">
                        {renderPaperSlot(
                          'Ring I',
                          'ring',
                          equippedRing1?.sprite ?? null,
                          equippedRing1?.name ?? null,
                          equippedRing1 ? `+${equippedRing1.defense} Def` : 'None',
                          'w-14 h-12'
                        )}
                        {renderPaperSlot(
                          'Belt',
                          'belt',
                          equippedBelt?.sprite ?? null,
                          equippedBelt?.name ?? null,
                          equippedBelt ? `+${equippedBelt.carryBonus ?? 0} lbs` : 'None',
                          'w-16 h-12'
                        )}
                        {renderPaperSlot(
                          'Ring II',
                          'ring2',
                          equippedRing2?.sprite ?? null,
                          equippedRing2?.name ?? null,
                          equippedRing2 ? `+${equippedRing2.defense} Def` : 'None',
                          'w-14 h-12'
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-2.5">
                        {renderPaperSlot(
                          'Greaves',
                          'legs',
                          equippedLegs?.sprite ?? null,
                          equippedLegs?.name ?? null,
                          equippedLegs ? `+${equippedLegs.defense} Def` : 'None',
                          'w-16 h-14'
                        )}
                        {renderPaperSlot(
                          'Boots',
                          'boots',
                          equippedBoots?.sprite ?? null,
                          equippedBoots?.name ?? null,
                          equippedBoots ? `+${equippedBoots.speedBonus ?? 0} Spd` : 'None',
                          'w-16 h-14'
                        )}
                      </div>

                      {(equippedOffhandWeapon || mainIsTwoHanded) && (
                        <div className="text-[10px] font-mono-tabular text-[#f2cf78] text-center">
                          {equippedOffhandWeapon
                            ? 'Dual Wield: +25% Speed · +45% Offhand Hit'
                            : 'Two-Handed Grip (Offhand locked)'}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Equipped Primary Bag Switcher */}
                  <div className="pt-2 border-t border-[#3a2c1d] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#e6d5b8] inline-flex items-center gap-1.5">
                        <Backpack className="w-3.5 h-3.5 text-[#f0cf7b]" />
                        {activePack.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#bfa989]">
                        +{activePack.carryBonus} lbs cap
                      </span>
                    </div>
                    {ownedPacks.length > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {ownedPacks.map((bpId) => {
                          const def = BACKPACK_DEFS[bpId];
                          if (!def) return null;
                          const isEquipped = activePack.id === bpId;
                          const fits =
                            isEquipped ||
                            solveBackpackLayout({ ...character, equippedBackpackId: bpId }).overflow.length === 0;
                          return (
                            <button
                              key={bpId}
                              type="button"
                              disabled={isEquipped || !fits || !onEquipBackpack}
                              onClick={() => onEquipBackpack?.(bpId)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[10px] ${
                                isEquipped
                                  ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f] font-semibold'
                                  : fits
                                    ? 'bg-[#17120e] border-[#3a2c1d] text-[#d6c8b0] hover:border-[#b89152] cursor-pointer'
                                    : 'bg-[#0e0b08] border-[#261d14] text-[#5e503d] cursor-not-allowed'
                              }`}
                            >
                              <PixelCanvasIcon grid={ITEM_SPRITES[bpId] || ITEM_SPRITES.satchel} size={13} />
                              <span>{def.name.split(' ')[0]}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <p className="text-[10px] text-[#9d8868]">
                      Open your bottom-right <strong className="text-[#e6c989]">Bag Bar (B)</strong> and right-click gear to equip straight onto your hero.
                    </p>
                  </div>
                </div>

                {/* Attuned Spell & Steed — OR Natural Instinct Skills for Animals */}
                {isAnimal ? (
                  <div className="rpg-inset p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-display font-semibold text-[#e6c989] inline-flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#7be0a5]" />
                        Natural Instinct Skills (Stamina)
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#86e09c]">
                        {character.stats.skillPoints} SP
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {animalSkills.map((sk) => {
                        const rank = Math.max(1, Math.min(5, character.animalSkillLevels?.[sk.id] ?? 1));
                        const boundIdx = character.hotbar.findIndex(
                          (sl) => sl?.kind === 'animal_skill' && sl.skillId === sk.id
                        );
                        return (
                          <div key={sk.id} className="bg-[#0d0a07] border border-[#2e2317] p-2 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#f5ead4] truncate">
                                {sk.name}{' '}
                                <span className="font-mono-tabular text-[#f2cf78]">Lv.{rank}/5</span>
                              </span>
                              <span className="text-[10px] font-mono-tabular text-[#86e09c] shrink-0">
                                {sk.staminaCost} ST · {sk.cooldownSec}s
                              </span>
                            </div>
                            <p className="text-[10px] text-[#a89275] leading-snug">{sk.summary}</p>
                            <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
                              {onUpgradeAnimalSkill && (
                                <button
                                  type="button"
                                  disabled={rank >= 5 || character.stats.skillPoints <= 0}
                                  onClick={() => onUpgradeAnimalSkill(sk.id)}
                                  className={`px-2 py-0.5 text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                                    rank < 5 && character.stats.skillPoints > 0
                                      ? 'bg-[#2a2112] border-[#c99e56] text-[#f5d88f] hover:bg-[#3d2f18] cursor-pointer'
                                      : 'bg-[#14100c] border-[#292016] text-[#5e4d39] cursor-not-allowed'
                                  }`}
                                >
                                  {rank >= 5 ? 'Max Lv.5' : '+ Upgrade (1 SP)'}
                                </button>
                              )}
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4].map((slotNum) => {
                                  const slotIdx = slotNum;
                                  const isHere = boundIdx === slotIdx;
                                  return (
                                    <button
                                      key={slotNum}
                                      type="button"
                                      onClick={() => onAssignHotbar(slotIdx, { kind: 'animal_skill', skillId: sk.id })}
                                      title={`Bind ${sk.name} to Hotbar ${slotIdx + 1}`}
                                      className={`px-1.5 py-0.5 text-[10px] font-mono-tabular border cursor-pointer ${
                                        isHere
                                          ? 'bg-[#16291c] border-[#5ec47a] text-[#9ae6b4] font-bold'
                                          : 'bg-[#14100c] border-[#3a2c1d] text-[#cbb692] hover:border-[#c99e56]'
                                      }`}
                                    >
                                      {slotIdx + 1}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rpg-inset p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-display font-semibold text-[#e6c989] inline-flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5 text-[#c99df2]" />
                        Attuned Spell (R)
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#cfa6ff]">
                        {equippedSpell ? `${equippedSpell.damage} DMG` : 'None'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {character.spells.map((sp) => {
                        const active = sp.id === character.equippedSpellId;
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              onEquipSpell(sp.id);
                              setInspectedKey(`spell:${sp.id}`);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2 py-1 border text-[11px] cursor-pointer ${
                              active
                                ? 'bg-[#2a1d3d] border-[#a875e6] text-[#f0e0ff]'
                                : 'bg-[#14100c] border-[#3a2c1d] text-[#cbb692] hover:border-[#8e63bf]'
                            }`}
                          >
                            <PixelCanvasIcon grid={sp.sprite} size={16} />
                            <span className="truncate max-w-[105px]">{sp.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-2 border-t border-[#3a2c1d] flex items-center justify-between text-[11px]">
                      <span className="text-[#a89275]">Active Mount (V)</span>
                      <span className="text-[#f2cf78] font-semibold">
                        {MOUNTS[character.activeMount]?.name ?? 'On Foot'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* CENTER (5 cols): Full Diablo × Dungeon Siege Character Stats Sheet */}
              <div className="lg:col-span-5 space-y-3">
                {/* Armor Class & Weight Profile — OR Dual Faction Standing for Animals */}
                {isAnimal && animalDual ? (
                  <div className="rpg-inset p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-display font-semibold text-[#e6c989] uppercase tracking-wider">
                        The Wilds · Dual Faction Standing
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#9d8868]">0 – 100 Scale</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono-tabular">
                          <span className="text-[#f2cf78] font-semibold">Kingdom Standing</span>
                          <span className="text-[#f5ead4]">
                            {animalDual.kingdomRep}/100 · {animalDual.kingdomTier}
                          </span>
                        </div>
                        <div className="h-2 bg-[#0b0806] border border-[#3a2c1d] overflow-hidden">
                          <div
                            className="h-full bg-[#e0b85c]"
                            style={{ width: `${animalDual.kingdomRep}%` }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono-tabular">
                          <span className="text-[#a3d95b] font-semibold">Wildborn Standing</span>
                          <span className="text-[#f5ead4]">
                            {animalDual.monsterRep}/100 · {animalDual.monsterTier}
                          </span>
                        </div>
                        <div className="h-2 bg-[#0b0806] border border-[#3a2c1d] overflow-hidden">
                          <div
                            className="h-full bg-[#7be0a5]"
                            style={{ width: `${animalDual.monsterRep}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-[#a89275] leading-snug">
                      Build trust with settlements and monster warrens alike without permanent lock-in. Open Factions (J) for threshold perks.
                    </p>
                  </div>
                ) : (
                  <div className="rpg-inset p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-display font-semibold text-[#e6c989] uppercase tracking-wider">
                        Armor Class Profile
                      </span>
                      <span
                        className={`font-display text-sm font-bold uppercase tracking-wide ${
                          armorProfile.overallClass === 'unarmored'
                            ? 'text-[#a89275]'
                            : ARMOR_CLASS_META[armorProfile.overallClass].color
                        }`}
                      >
                        {armorProfile.overallClass === 'unarmored'
                          ? 'Unarmored'
                          : ARMOR_CLASS_META[armorProfile.overallClass].label}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {ARMOR_CLASS_ORDER.map((tier) => {
                        const active = armorProfile.overallClass === tier;
                        return (
                          <div
                            key={tier}
                            className={`text-center py-1 text-[10px] font-mono-tabular uppercase border ${
                              active
                                ? 'bg-[#362617] border-[#d6ab5e] text-[#f5e7c6] font-bold'
                                : 'bg-[#0c0907] border-[#2e2317] text-[#6d5d48]'
                            }`}
                          >
                            {tier}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#cbb692]">
                      <span>Armor Def: <strong className="text-[#f5ead4]">+{armorProfile.totalArmorDef}</strong> ({estMitigationPct}% red.)</span>
                      <span>Harness Wt: <strong className="text-[#f5ead4]">{armorProfile.totalArmorWeight} lbs</strong></span>
                    </div>
                    <p className="text-[10px] text-[#a89275] leading-snug">
                      {armorProfile.overallClass === 'unarmored'
                        ? 'Wearing no body armor. Equip forged leather, cloth, mail, or plate to set your Armor Class.'
                        : ARMOR_CLASS_META[armorProfile.overallClass].summary}
                    </p>
                  </div>
                )}

                {/* Core Attributes Table (Base + Gear Bonus) */}
                <div className="rpg-inset p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-display font-semibold text-[#e6c989] uppercase tracking-wider">
                      Core Attributes
                    </span>
                    {character.stats.skillPoints > 0 ? (
                      <span className="text-[11px] font-mono-tabular text-[#94e8a4] font-semibold">
                        +{character.stats.skillPoints} SP Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono-tabular text-[#9d8868]">Base / Gear / Total</span>
                    )}
                  </div>
                  <div className="divide-y divide-[#2e2317]">
                    {attributeBreakdown.map((row) => {
                      const bonus = row.effective - row.base;
                      return (
                        <div
                          key={row.key}
                          title={row.desc}
                          className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#f2e6cf]">{row.label}</span>
                            <span className="hidden sm:inline text-[10px] text-[#8f7c60] ml-2">
                              {row.desc}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono-tabular shrink-0">
                            <span className="text-[11px] text-[#a89275]">{row.base}</span>
                            <span
                              className={`text-[10px] w-8 text-right ${
                                bonus > 0
                                  ? 'text-[#86e09c]'
                                  : bonus < 0
                                    ? 'text-[#f09d51]'
                                    : 'text-[#5e4d39]'
                              }`}
                            >
                              {bonus > 0 ? `+${bonus}` : bonus < 0 ? `${bonus}` : '—'}
                            </span>
                            <span className="text-xs font-bold text-[#f5d88f] w-7 text-right">
                              {row.effective}
                            </span>
                            {character.stats.skillPoints > 0 && (
                              <button
                                type="button"
                                onClick={() => onAllocateSkill(row.key)}
                                title={`Spend 1 Skill Point on ${row.label}`}
                                className="w-5 h-5 flex items-center justify-center bg-[#362617] border border-[#c99e56] text-[#f5d88f] hover:bg-[#c99e56] hover:text-[#120d08] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Combat & Survival Readout Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Combat Metrics */}
                  <div className="rpg-inset p-3 space-y-1.5 text-xs font-mono-tabular">
                    <div className="text-[10px] font-display font-semibold text-[#e6c989] uppercase tracking-wider pb-1 border-b border-[#2e2317] flex items-center gap-1.5">
                      <Sword className="w-3 h-3 text-[#f0cf7b]" /> Combat
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Strike DMG</span>
                      <span className="text-[#f5ead4] font-semibold">
                        {effectiveWeaponDmg}
                        {offhandContrib > 0 ? ` (+${offhandContrib})` : ''}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Est. DPS</span>
                      <span className="text-[#f2cf78] font-semibold">{estDps}/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Attack Speed</span>
                      <span className="text-[#dfd3bc]">{effectiveAttackSpeed}/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Stealth Crit</span>
                      <span className="text-[#f2cf78]">
                        {equippedWeapon ? `${equippedWeapon.critMultiplier}x` : '1.5x'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Reach</span>
                      <span className="text-[#dfd3bc]">{equippedWeapon ? `${equippedWeapon.range}px` : '34px'}</span>
                    </div>
                    {!isAnimal && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#a89275]">Block / Parry</span>
                          <span className="text-[#dfd3bc]">
                            {equippedShield
                              ? `${Math.round(equippedShield.blockMitigation * 100)}% · ${equippedShield.parryWindow}s`
                              : 'No Shield'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#a89275]">Spell Power</span>
                          <span className="text-[#cfa6ff]">
                            {equippedSpell ? `${equippedSpell.damage + Math.round(effectiveStats.arcana * 1.6)} DMG` : '—'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Vitals & Survival */}
                  <div className="rpg-inset p-3 space-y-1.5 text-xs font-mono-tabular">
                    <div className="text-[10px] font-display font-semibold text-[#e6c989] uppercase tracking-wider pb-1 border-b border-[#2e2317] flex items-center gap-1.5">
                      <Heart className="w-3 h-3 text-[#e05c50]" /> Vitals &amp; Survival
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <Heart className="w-2.5 h-2.5 text-[#e05c50]" /> Max Life
                      </span>
                      <span className="text-[#f59c95] font-semibold">{effectiveStats.maxHp}</span>
                    </div>
                    {!isAnimal && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275] inline-flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-[#6eb5ff]" /> Max Mana
                        </span>
                        <span className="text-[#89cff0] font-semibold">{character.stats.maxMana}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <Zap className="w-2.5 h-2.5 text-[#86e09c]" /> Max Stamina
                      </span>
                      <span className="text-[#9ae6b4] font-semibold">{character.stats.maxStamina}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <Thermometer className="w-2.5 h-2.5 text-[#89cff0]" /> Cold Resist
                      </span>
                      <span className="text-[#89cff0]">+{effectiveStats.warmthBonus ?? 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <Footprints className="w-2.5 h-2.5 text-[#f2cf78]" /> Move Mod
                      </span>
                      <span
                        className={
                          (effectiveStats.speedBonus ?? 0) >= 0 ? 'text-[#86e09c]' : 'text-[#f09d51]'
                        }
                      >
                        {(effectiveStats.speedBonus ?? 0) >= 0
                          ? `+${effectiveStats.speedBonus ?? 0}`
                          : effectiveStats.speedBonus}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <EyeOff className="w-2.5 h-2.5 text-[#78d4c8]" /> Stealth
                      </span>
                      <span className="text-[#78d4c8]">{effectiveStats.stealth}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275] inline-flex items-center gap-1">
                        <Flame className="w-2.5 h-2.5 text-[#f09d51]" /> XP Progress
                      </span>
                      <span className="text-[#e6c989]">
                        {character.stats.xp}/{character.stats.xpToNext}
                      </span>
                    </div>
                    <div className="pt-1.5 mt-1 border-t border-[#2e2317] font-sans">
                      <div className="text-[10px] font-semibold text-[#e6c989]">
                        Diet: {dietProfile.label}
                      </div>
                      <p className="text-[10px] text-[#9d8868] leading-snug mt-0.5">
                        {dietProfile.summary}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Carry Weight & Adventure Record */}
                <div className="rpg-inset p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className="inline-flex items-center gap-1.5 text-[#cbb692]">
                      <Scale className="w-3.5 h-3.5 text-[#f0cf7b]" />
                      Total Carry Weight
                    </span>
                    <span className={overEncumbered ? 'text-[#f07167] font-semibold' : 'text-[#f5ead4]'}>
                      {totalWeight} / {carryCapacity} lbs ({weightPct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#0b0806] border border-[#3a2c1d] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${weightPct}%`,
                        backgroundColor: overEncumbered
                          ? '#d94841'
                          : weightPct > 80
                            ? '#d69d3a'
                            : '#4fa367',
                      }}
                    />
                  </div>
                  {overEncumbered && (
                    <div className="flex items-start gap-1.5 bg-[#2b1414] border border-[#8f302c] px-2.5 py-1.5 text-[11px] text-[#f5a9a2]">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>Overencumbered — slowed movement &amp; dash disabled.</span>
                    </div>
                  )}

                  <PixelFiligreeRule tone="iron" />

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono-tabular">
                    <div className="bg-[#0d0a07] border border-[#2e2317] p-1.5">
                      <div className="text-[9px] uppercase text-[#9d8868]">Allegiance</div>
                      <div className="text-[11px] text-[#f2cf78] font-semibold truncate">{allegianceName}</div>
                    </div>
                    <div className="bg-[#0d0a07] border border-[#2e2317] p-1.5">
                      <div className="text-[9px] uppercase text-[#9d8868]">Guild Rank</div>
                      <div className="text-[11px] text-[#f5ead4] font-semibold truncate">
                        {getGuildRankTitle(character.guildPoints)}
                      </div>
                    </div>
                    <div className="bg-[#0d0a07] border border-[#2e2317] p-1.5">
                      <div className="text-[9px] uppercase text-[#9d8868]">Foes Slain</div>
                      <div className="text-[11px] text-[#f08b82] font-semibold">{threatsSlain}</div>
                    </div>
                    <div className="bg-[#0d0a07] border border-[#2e2317] p-1.5">
                      <div className="text-[9px] uppercase text-[#9d8868]">Game Hunted</div>
                      <div className="text-[11px] text-[#86e09c] font-semibold">{wildlifeHunted}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT (3 cols): Equipped Gear & Forged Component Inspector */}
              <div className="lg:col-span-3 rpg-inset p-3.5 space-y-3">
                <div className="text-[11px] font-display font-semibold text-[#e6c989] uppercase tracking-wider">
                  Gear Inspector
                </div>

                {!inspectedTarget ? (
                  <div className="text-xs text-[#8f7c60] py-8 text-center">
                    Click any equipped slot on your paper doll to inspect stats, Armor Class, and forged materials.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#3a2c1d]">
                      <div className="w-12 h-12 rpg-slot flex items-center justify-center shrink-0">
                        {inspectedTarget.type === 'weapon' && (
                          <PixelCanvasIcon grid={inspectedTarget.weapon.sprite} size={36} />
                        )}
                        {inspectedTarget.type === 'shield' && (
                          <PixelCanvasIcon grid={inspectedTarget.shield.sprite} size={36} />
                        )}
                        {inspectedTarget.type === 'armor' && (
                          <PixelCanvasIcon grid={inspectedTarget.armor.sprite} size={36} />
                        )}
                        {inspectedTarget.type === 'spell' && (
                          <PixelCanvasIcon grid={inspectedTarget.spell.sprite} size={36} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#f5e7c6] leading-snug">
                          {inspectedTarget.type === 'weapon' && inspectedTarget.weapon.name}
                          {inspectedTarget.type === 'shield' && inspectedTarget.shield.name}
                          {inspectedTarget.type === 'armor' && inspectedTarget.armor.name}
                          {inspectedTarget.type === 'spell' && inspectedTarget.spell.name}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#f2cf78] mt-0.5 capitalize">
                          {inspectedTarget.type === 'weapon' &&
                            `${inspectedTarget.weapon.templateName ?? inspectedTarget.weapon.kind} · ${
                              isTwoHandedWeapon(inspectedTarget.weapon) ? '2H' : '1H'
                            }${inspectedTarget.equippedOffhand ? ' (Offhand)' : ''}${
                              (inspectedTarget.weapon.temperLevel ?? 0) > 0
                                ? ` · +${inspectedTarget.weapon.temperLevel}`
                                : ''
                            }`}
                          {inspectedTarget.type === 'shield' &&
                            `${inspectedTarget.shield.templateName ?? 'Shield'}${
                              (inspectedTarget.shield.temperLevel ?? 0) > 0
                                ? ` · +${inspectedTarget.shield.temperLevel}`
                                : ''
                            }`}
                          {inspectedTarget.type === 'armor' && (() => {
                            const cls = inferArmorPieceClass(inspectedTarget.armor);
                            return (
                              <>
                                {inspectedTarget.armor.slot} ·{' '}
                                <span className={ARMOR_CLASS_META[cls].color}>
                                  {ARMOR_CLASS_META[cls].label}
                                </span>
                                {(inspectedTarget.armor.temperLevel ?? 0) > 0
                                  ? ` · +${inspectedTarget.armor.temperLevel}`
                                  : ''}
                              </>
                            );
                          })()}
                          {inspectedTarget.type === 'spell' &&
                            `${inspectedTarget.spell.element} · ${inspectedTarget.spell.delivery}`}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0d0a07] border border-[#2e2317] p-2.5 text-xs font-mono-tabular space-y-1.5">
                      {inspectedTarget.type === 'weapon' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Base Damage</span>
                            <span className="text-[#f5ead4]">{inspectedTarget.weapon.damage}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Speed · Reach</span>
                            <span className="text-[#f5ead4]">
                              {inspectedTarget.weapon.speed}/s · {inspectedTarget.weapon.range}px
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Stealth Crit</span>
                            <span className="text-[#f2cf78]">{inspectedTarget.weapon.critMultiplier}x</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Weight</span>
                            <span className="text-[#dfd3bc]">{getWeaponWeight(inspectedTarget.weapon)} lbs</span>
                          </div>
                          {inspectedTarget.weapon.maxDurability && (
                            <div className="flex justify-between">
                              <span className="text-[#a89275]">Durability</span>
                              <span className="text-[#dfd3bc]">
                                {inspectedTarget.weapon.durability ?? inspectedTarget.weapon.maxDurability}/
                                {inspectedTarget.weapon.maxDurability}
                              </span>
                            </div>
                          )}
                        </>
                      )}

                      {inspectedTarget.type === 'shield' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Block</span>
                            <span className="text-[#f5ead4]">
                              {Math.round(inspectedTarget.shield.blockMitigation * 100)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Armor Bonus</span>
                            <span className="text-[#86e09c]">+{inspectedTarget.shield.armorBonus} Def</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Parry Window</span>
                            <span className="text-[#f2cf78]">{inspectedTarget.shield.parryWindow}s</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Weight</span>
                            <span className="text-[#dfd3bc]">{getShieldWeight(inspectedTarget.shield)} lbs</span>
                          </div>
                          {inspectedTarget.shield.maxDurability && (
                            <div className="flex justify-between">
                              <span className="text-[#a89275]">Durability</span>
                              <span className="text-[#dfd3bc]">
                                {inspectedTarget.shield.durability ?? inspectedTarget.shield.maxDurability}/
                                {inspectedTarget.shield.maxDurability}
                              </span>
                            </div>
                          )}
                        </>
                      )}

                      {inspectedTarget.type === 'armor' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Defense</span>
                            <span className="text-[#f5ead4]">+{inspectedTarget.armor.defense}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Max HP</span>
                            <span className="text-[#86e09c]">+{inspectedTarget.armor.hpBonus}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Weight</span>
                            <span className="text-[#dfd3bc]">{getArmorWeight(inspectedTarget.armor)} lbs</span>
                          </div>
                          {inspectedTarget.armor.maxDurability && (
                            <div className="flex justify-between">
                              <span className="text-[#a89275]">Durability</span>
                              <span className="text-[#dfd3bc]">
                                {inspectedTarget.armor.durability ?? inspectedTarget.armor.maxDurability}/
                                {inspectedTarget.armor.maxDurability}
                              </span>
                            </div>
                          )}
                          {((inspectedTarget.armor.warmthBonus ?? 0) > 0 ||
                            (inspectedTarget.armor.carryBonus ?? 0) > 0 ||
                            (inspectedTarget.armor.speedBonus ?? 0) !== 0 ||
                            inspectedTarget.armor.arcanaBonus > 0 ||
                            inspectedTarget.armor.stealthBonus !== 0) && (
                            <div className="pt-1 border-t border-[#2e2317] text-[10px] text-[#f2cf78]">
                              {[
                                (inspectedTarget.armor.warmthBonus ?? 0) > 0
                                  ? `+${inspectedTarget.armor.warmthBonus} Cold`
                                  : '',
                                (inspectedTarget.armor.carryBonus ?? 0) > 0
                                  ? `+${inspectedTarget.armor.carryBonus} lbs`
                                  : '',
                                (inspectedTarget.armor.speedBonus ?? 0) !== 0
                                  ? `${(inspectedTarget.armor.speedBonus ?? 0) > 0 ? '+' : ''}${inspectedTarget.armor.speedBonus} Spd`
                                  : '',
                                inspectedTarget.armor.arcanaBonus > 0
                                  ? `+${inspectedTarget.armor.arcanaBonus} Arc`
                                  : '',
                                inspectedTarget.armor.stealthBonus !== 0
                                  ? `${inspectedTarget.armor.stealthBonus > 0 ? '+' : ''}${inspectedTarget.armor.stealthBonus} Stl`
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                        </>
                      )}

                      {inspectedTarget.type === 'spell' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Power · Mana</span>
                            <span className="text-[#cfa6ff]">
                              {inspectedTarget.spell.damage} DMG · {inspectedTarget.spell.manaCost} MP
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a89275]">Modifiers</span>
                            <span className="text-[#f5ead4]">
                              {inspectedTarget.spell.modifiers.join(', ') || 'None'}
                            </span>
                          </div>
                        </>
                      )}

                      {/* Forged Material Slot Breakdown */}
                      {(() => {
                        const comps =
                          inspectedTarget.type === 'weapon'
                            ? inspectedTarget.weapon.components
                            : inspectedTarget.type === 'shield'
                              ? inspectedTarget.shield.components
                              : inspectedTarget.type === 'armor'
                                ? inspectedTarget.armor.components
                                : undefined;
                        if (!comps || comps.length === 0) return null;
                        return (
                          <div className="pt-1.5 mt-1 border-t border-[#2e2317] space-y-0.5 text-[10px]">
                            <div className="text-[#9d8868] uppercase tracking-wider font-display">
                              Forged Components
                            </div>
                            {comps.map((c) => (
                              <div key={c.slotId} className="flex justify-between gap-1.5">
                                <span className="text-[#a89275] truncate">{c.slotLabel}</span>
                                <span className="text-[#e6d5b8] shrink-0">
                                  {c.materialName.replace(' Ingot', '')} ×{c.count}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Provenance */}
                      {(() => {
                        const hist =
                          inspectedTarget.type === 'weapon'
                            ? inspectedTarget.weapon.craftHistory
                            : inspectedTarget.type === 'shield'
                              ? inspectedTarget.shield.craftHistory
                              : inspectedTarget.type === 'armor'
                                ? inspectedTarget.armor.craftHistory
                                : undefined;
                        if (!hist) return null;
                        return (
                          <div className="pt-1 border-t border-[#2e2317] text-[10px] font-sans text-[#9d8868]">
                            Forged by {hist.craftedBy} (Lv.{hist.crafterLevel}) · {hist.qualityLabel}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Unequip / Swap Actions */}
                    {inspectedTarget.type === 'weapon' && inspectedTarget.equippedOffhand && onEquipOffhandWeapon && (
                      <button
                        type="button"
                        onClick={() => onEquipOffhandWeapon(null)}
                        className="rpg-btn w-full py-1.5 text-xs text-[#e6d5b8] cursor-pointer"
                      >
                        Unequip Offhand to Bags
                      </button>
                    )}
                    {inspectedTarget.type === 'weapon' && !inspectedTarget.equipped && (
                      <button
                        type="button"
                        onClick={() => onEquipWeapon(inspectedTarget.weapon.id)}
                        className="rpg-btn-gold w-full py-1.5 text-xs cursor-pointer"
                      >
                        Equip Main Hand
                      </button>
                    )}
                    {inspectedTarget.type === 'shield' && inspectedTarget.equipped && (
                      <button
                        type="button"
                        onClick={() => onEquipShield(null)}
                        className="rpg-btn w-full py-1.5 text-xs text-[#e6d5b8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" /> Unequip to Bags
                      </button>
                    )}
                    {inspectedTarget.type === 'armor' && inspectedTarget.equipped && (
                      <button
                        type="button"
                        onClick={() =>
                          onEquipArmor(
                            inspectedTarget.equippedRingSlot ?? inspectedTarget.armor.slot,
                            null
                          )
                        }
                        className="rpg-btn w-full py-1.5 text-xs text-[#e6d5b8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" /> Unequip to Bags
                      </button>
                    )}

                    {/* Quick Hotbar 1-9 Binding */}
                    {hotbarBindSpec && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] text-[#a89275]">Bind to Hotbar (1–9)</div>
                        <div className="grid grid-cols-9 gap-1">
                          {Array.from({ length: 9 }).map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => onAssignHotbar(idx, hotbarBindSpec)}
                              className="rpg-btn py-1 text-[10px] font-mono-tabular text-[#f2d896] cursor-pointer"
                            >
                              {idx + 1}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {(inspectedTarget.type === 'weapon' ||
                      inspectedTarget.type === 'shield' ||
                      inspectedTarget.type === 'armor') && (
                      <div className="text-[10px] text-[#9d8868] flex items-center gap-1.5">
                        {inspectedTarget.type === 'weapon' && inspectedTarget.weapon.isUnique ? (
                          <>
                            <Lock className="w-3 h-3 text-[#f0cf7b] shrink-0" />
                            <span>Unique relic cannot be reshaped or hardened.</span>
                          </>
                        ) : (
                          <span>
                            Use a <span className="text-[#f2cf78]">Runic Anvil</span> to harden up to +5, or a{' '}
                            <span className="text-[#f2cf78]">Bastion Forge</span> to craft modular gear.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'talents' && !isAnimal ? (
            <ClassSkillTreePanel
              character={character}
              detectedClass={detectedClass === 'Wild Instinct' ? 'Traveler' : detectedClass}
              canSpecialize={canSpecialize}
              onLearnTalent={onLearnClassTalent}
              onRespecTalents={onRespecClassTalents}
              onAssignHotbar={onAssignHotbar}
              onChooseSpecialization={onChooseSpecialization}
              classSkillCooldowns={classSkillCooldowns}
            />
          ) : (
            /* TAB 2: Skill Points, Trade Mastery & Level 10 Specialization */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 rpg-inset p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#f5e7c6]">Skill Points</span>
                  <span className="text-xs font-mono-tabular text-[#94e8a4] font-semibold">
                    {character.stats.skillPoints} Available
                  </span>
                </div>
                <div className="space-y-1.5">
                  {attributeBreakdown.map((sk) => (
                    <div
                      key={sk.key}
                      className="flex items-center justify-between gap-2 bg-[#0d0a07] border border-[#33271a] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f2e6cf]">{sk.label}</div>
                        <div className="text-[11px] text-[#9d8868] truncate">{sk.desc}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-mono-tabular font-bold text-[#f2cf78] w-7 text-right">
                          {sk.effective}
                        </span>
                        <button
                          type="button"
                          disabled={character.stats.skillPoints <= 0}
                          onClick={() => onAllocateSkill(sk.key)}
                          className={`p-1 border ${
                            character.stats.skillPoints > 0
                              ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f] hover:bg-[#c99e56] hover:text-[#120d08] cursor-pointer'
                              : 'bg-[#14100c] border-[#292016] text-[#524535] cursor-not-allowed'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {isAnimal ? (
                  <div className="pt-3 border-t border-[#3a2c1d] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#f5e7c6]">
                        Natural Instinct Skills
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[#86e09c]">
                        Stamina Powered · Max Lv.5
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {animalSkills.map((sk) => {
                        const rank = Math.max(1, Math.min(5, character.animalSkillLevels?.[sk.id] ?? 1));
                        return (
                          <div
                            key={sk.id}
                            className="flex items-center justify-between gap-2 bg-[#0d0a07] border border-[#33271a] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#f2e6cf]">
                                {sk.name} · <span className="font-mono-tabular text-[#f2cf78]">Lv.{rank}/5</span>
                              </div>
                              <div className="text-[10px] text-[#9d8868] truncate">{sk.summary}</div>
                            </div>
                            {onUpgradeAnimalSkill && (
                              <button
                                type="button"
                                disabled={rank >= 5 || character.stats.skillPoints <= 0}
                                onClick={() => onUpgradeAnimalSkill(sk.id)}
                                className={`px-2 py-1 border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                  rank < 5 && character.stats.skillPoints > 0
                                    ? 'bg-[#362617] border-[#c99e56] text-[#f5d88f] hover:bg-[#c99e56] hover:text-[#120d08] cursor-pointer'
                                    : 'bg-[#14100c] border-[#292016] text-[#524535] cursor-not-allowed'
                                }`}
                              >
                                {rank >= 5 ? 'Max' : '+1 SP'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[#3a2c1d] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#f5e7c6]">
                        Trade &amp; Craft Mastery
                      </span>
                      <span className="text-[11px] font-mono-tabular text-[#a89275]">
                        {(character.discoveredRecipes ?? []).length} recipes known
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(Object.keys(PROFESSION_META) as ProfessionSkillKey[]).map((key) => {
                        const lvl = getProfessionLevel(character, key);
                        const xp = character.professionXp?.[key] ?? 0;
                        const pct = Math.min(100, ((xp % 50) / 50) * 100);
                        return (
                          <div
                            key={key}
                            title={PROFESSION_META[key].desc}
                            className="bg-[#0d0a07] border border-[#33271a] px-2.5 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#e6d5b8] truncate">
                                {PROFESSION_META[key].label}
                              </span>
                              <span className="font-mono-tabular text-[#f2cf78] font-bold shrink-0">
                                Lv.{lvl}
                              </span>
                            </div>
                            <div className="h-1 bg-[#1f1811] overflow-hidden">
                              <div className="h-full bg-[#5ec47a]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 space-y-4">
                {!isAnimal && (
                  <div className="rpg-inset p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#f5e7c6] inline-flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-[#f0cf7b]" />
                        Class &amp; Lv.10 Specialization
                      </span>
                      <span className="text-xs text-[#86e09c] font-medium">Detected: {detectedClass}</span>
                    </div>
                    <p className="text-xs text-[#bfa989] leading-relaxed">
                      Combat style tracks sword hits ({character.combatStyle.bladeHits}), stealth daggers (
                      {character.combatStyle.daggerStealthHits}), bow shots ({character.combatStyle.bowShots}), spells (
                      {character.combatStyle.spellCasts}), and shield blocks ({character.combatStyle.shieldBlocks}).
                    </p>

                    {character.specializedClass ? (
                      <div className="bg-[#241a10] border border-[#c99e56] p-3 text-xs space-y-2.5">
                        <div>
                          <div className="font-display text-[#f5d88f] font-bold flex items-center justify-between gap-2">
                            <span>Ascended: {character.specializedClass}</span>
                            {availableTalentPoints > 0 && (
                              <span className="font-mono-tabular text-[11px] text-[#94e8a4]">
                                +{availableTalentPoints} TP
                              </span>
                            )}
                          </div>
                          <div className="text-[#cbb692] mt-1">
                            {
                              Object.values(LEVEL10_SPECIALIZATIONS).find(
                                (s) => s.title === character.specializedClass
                              )?.bonusDesc
                            }
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('talents')}
                          className="rpg-btn-gold w-full py-1.5 text-xs font-display font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Open Class Skill Tree →
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="text-xs text-[#d6c8b0]">
                          {canSpecialize
                            ? `Level ${character.stats.level} reached! Choose your specialization:`
                            : `Reach Level 10 (currently Lv.${character.stats.level}) to specialize. Recommended: ${detectedClass === 'Wild Instinct' ? 'Wild Stalker' : LEVEL10_SPECIALIZATIONS[detectedClass].title}`}
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {(Object.keys(LEVEL10_SPECIALIZATIONS) as DetectedClass[]).map((cls) => {
                            const spec = LEVEL10_SPECIALIZATIONS[cls];
                            const isDetected = cls === detectedClass;
                            return (
                              <button
                                key={cls}
                                type="button"
                                disabled={!canSpecialize}
                                onClick={() => onChooseSpecialization(spec.title, cls)}
                                className={`text-left px-3 py-2 border text-xs transition-colors ${
                                  canSpecialize
                                    ? isDetected
                                      ? 'bg-[#362617] border-[#d6ab5e] text-[#f5ead4] hover:bg-[#47321e] cursor-pointer'
                                      : 'bg-[#14100c] border-[#3a2c1d] text-[#d6c8b0] hover:border-[#c99e56] cursor-pointer'
                                    : 'bg-[#0e0b08] border-[#261d14] text-[#6d5d48] cursor-not-allowed'
                                }`}
                              >
                                <div className="font-semibold flex items-center justify-between">
                                  <span>{spec.title}</span>
                                  <span className="text-[11px] text-[#f2cf78]">
                                    {isDetected ? 'Matches Style' : cls}
                                  </span>
                                </div>
                                <div className="text-[11px] opacity-80">{spec.bonusDesc}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Known Tongues (6 Realms) — Universal Language Barrier Progress */}
                <div className="rpg-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#f5e7c6]">
                      Known Tongues (6 Realms)
                    </span>
                    <span className="text-[11px] text-[#9d8868]">Universal Proficiency</span>
                  </div>
                  <p className="text-[11px] text-[#bfa989] leading-snug">
                    Converse with foreign speakers, practice phrases in dialogue, or read Language Primers to master every tongue to 100%.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {playerLanguages.map(({ id, meta, fluency, tier }) => (
                      <div key={id} className="bg-[#0d0a07] border border-[#33271a] px-2.5 py-2 space-y-1">
                        <div className="flex items-center justify-between gap-1.5 text-xs">
                          <span className="font-semibold text-[#f2e6cf] truncate">{meta.name}</span>
                          <span className="font-mono-tabular font-bold shrink-0" style={{ color: tier.color }}>
                            {fluency}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#1b1510] overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${fluency}%`, backgroundColor: meta.accentColor }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-[#9d8868]">
                          <span style={{ color: tier.color }}>{tier.label}</span>
                          <span className="truncate">{meta.primerName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
