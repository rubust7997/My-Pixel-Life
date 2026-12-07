import { useMemo, useState } from 'react';
import {
  X,
  ShieldAlert,
  PawPrint,
  Search,
  Heart,
  Sword,
  Wind,
  MapPin,
  Crown,
  Fish,
  Feather,
  Shield,
  EyeOff,
  Coins,
  Utensils,
  Clock,
} from 'lucide-react';
import { AnimalKind, CharacterSave, EnemyKind } from '../types/game';
import {
  BESTIARY_DEFS,
  CHAMPION_BESTIARY_DEFS,
  ChampionBestiaryId,
  FAUNA_BESTIARY_DEFS,
  FaunaBestiaryId,
  FISH_BESTIARY_DEFS,
  FISH_SPECIES,
  FishSpeciesId,
  ITEM_CATALOG,
  WILDLIFE_BESTIARY_DEFS,
} from '../engine/catalog';
import { formatCurrency } from '../engine/currency';
import { ITEM_SPRITES } from '../engine/pixelArt';
import {
  AnimalPaperDollPortrait,
  EnemyPaperDollPortrait,
  FaunaCanvasPortrait,
  PixelCanvasIcon,
} from './PixelCanvasIcon';
import { PixelCornerRivets, PixelFiligreeRule, PixelHudIcon } from './MedievalChrome';

interface BestiaryModalProps {
  character: CharacterSave;
  onClose: () => void;
}

const ENEMY_ORDER: EnemyKind[] = [
  'corpse',
  'bone_archer',
  'bandit_raider',
  'ash_spider',
  'blight_hound',
  'dire_bat',
  'mana_slime',
  'forest_dryad',
  'fog_stalker',
  'wraith',
  'crypt_knight',
  'mire_basilisk',
  'sun_griffin',
  'frost_wyvern',
  'necromancer',
  'plague_rider',
  'bone_golem',
  'ember_phoenix',
  'goblin_raider',
  'orc_brute',
  'kobold_scout',
  'mimic_chest',
  'demon_general',
  'demon_king',
];

const CHAMPION_ORDER: ChampionBestiaryId[] = [
  'demon_king_malgorth',
  'crypt_warden_malakor',
  'ossuary_overseer',
  'trial_warden',
  'dread_elite',
  'risen_thrall',
];

const WILDLIFE_ORDER: AnimalKind[] = [
  'deer',
  'rabbit',
  'boar',
  'wolf',
  'bear',
  'goat',
  'mire_croc',
  'crow',
  'bird',
  'cow',
  'sheep',
  'pig',
  'chicken',
  'cat',
  'rat',
];

const FAUNA_ORDER: FaunaBestiaryId[] = [
  'ashwood_steed',
  'warhorse',
  'shadow_worg',
  'messenger_raven',
  'carrier_pigeon',
  'honeybee_swarm',
];

const FISH_ORDER: FishSpeciesId[] = [...FISH_SPECIES];

type BestiaryTab = 'threats' | 'champions' | 'wildlife' | 'fauna' | 'fish';
type ThreatFilter = 'all' | 'Low' | 'Moderate' | 'High' | 'Boss';
type ChampFilter = 'all' | 'World Boss' | 'Dungeon Boss' | 'Trial Boss' | 'Elite Variant' | 'Summoned';
type WildFilter = 'all' | 'Passive' | 'Skittish' | 'Territorial' | 'Predator';
type FaunaFilter = 'all' | 'Mount' | 'Courier Bird' | 'Apiary Fauna';

export function BestiaryModal({ character, onClose }: BestiaryModalProps) {
  const [tab, setTab] = useState<BestiaryTab>('threats');
  const [threatFilter, setThreatFilter] = useState<ThreatFilter>('all');
  const [champFilter, setChampFilter] = useState<ChampFilter>('all');
  const [wildFilter, setWildFilter] = useState<WildFilter>('all');
  const [faunaFilter, setFaunaFilter] = useState<FaunaFilter>('all');
  const [search, setSearch] = useState('');

  const [selectedThreat, setSelectedThreat] = useState<EnemyKind>('corpse');
  const [selectedChampion, setSelectedChampion] = useState<ChampionBestiaryId>('crypt_warden_malakor');
  const [selectedWildlife, setSelectedWildlife] = useState<AnimalKind>('deer');
  const [wildVariant, setWildVariant] = useState<'male' | 'female' | 'young'>('male');
  const [selectedFauna, setSelectedFauna] = useState<FaunaBestiaryId>('ashwood_steed');
  const [selectedFish, setSelectedFish] = useState<FishSpeciesId>('raw_fish');

  const bestiary = character.bestiary ?? {};
  const championBestiary = character.championBestiary ?? {};
  const wildlifeBestiary = character.wildlifeBestiary ?? {};
  const fishBestiary = character.fishBestiary ?? {};

  const totalEntries =
    ENEMY_ORDER.length +
    CHAMPION_ORDER.length +
    WILDLIFE_ORDER.length +
    FAUNA_ORDER.length +
    FISH_ORDER.length;

  const totalDiscovered = ENEMY_ORDER.filter((k) => (bestiary[k]?.kills ?? 0) > 0).length;
  const champsDefeated = CHAMPION_ORDER.filter((k) => (championBestiary[k]?.kills ?? 0) > 0).length;
  const totalSlain = ENEMY_ORDER.reduce((acc, k) => acc + (bestiary[k]?.kills ?? 0), 0);
  const wildlifeDiscovered = WILDLIFE_ORDER.filter((k) => (wildlifeBestiary[k]?.kills ?? 0) > 0).length;
  const fishCaughtKinds = FISH_ORDER.filter(
    (id) => (fishBestiary[id]?.kills ?? 0) > 0 || character.inventory.some((it) => it.id === id && it.count > 0)
  ).length;

  const q = search.trim().toLowerCase();

  const visibleEnemies = useMemo(() => {
    return ENEMY_ORDER.filter((kind) => {
      const def = BESTIARY_DEFS[kind];
      if (threatFilter !== 'all' && def.threat !== threatFilter) return false;
      if (!q) return true;
      const discovered = (bestiary[kind]?.kills ?? 0) > 0;
      const variantsText = discovered ? (def.variants ?? []).join(' ') : '';
      const hay = `${discovered ? def.name : 'uncharted'} ${variantsText} ${def.threat} ${def.category ?? ''} ${def.habitat ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [threatFilter, q, bestiary]);

  const visibleChampions = useMemo(() => {
    return CHAMPION_ORDER.filter((id) => {
      const def = CHAMPION_BESTIARY_DEFS[id];
      if (champFilter !== 'all' && def.rank !== champFilter) return false;
      if (!q) return true;
      return `${def.name} ${def.title} ${def.rank} ${def.habitat} ${(def.variants ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [champFilter, q]);

  const visibleWildlife = useMemo(() => {
    return WILDLIFE_ORDER.filter((kind) => {
      const def = WILDLIFE_BESTIARY_DEFS[kind];
      if (wildFilter !== 'all' && def.temperament !== wildFilter) return false;
      if (!q) return true;
      return `${def.name} ${def.habitat} ${def.temperament} ${(def.variants ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [wildFilter, q]);

  const visibleFauna = useMemo(() => {
    return FAUNA_ORDER.filter((id) => {
      const def = FAUNA_BESTIARY_DEFS[id];
      if (faunaFilter !== 'all' && def.role !== faunaFilter) return false;
      if (!q) return true;
      return `${def.name} ${def.role} ${def.habitat} ${(def.variants ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [faunaFilter, q]);

  const visibleFish = useMemo(() => {
    return FISH_ORDER.filter((id) => {
      const def = FISH_BESTIARY_DEFS[id];
      if (!q) return true;
      return `${def.name} ${def.rarity} ${def.habitat} ${def.lore}`.toLowerCase().includes(q);
    });
  }, [q]);

  const activeEnemyDef = BESTIARY_DEFS[selectedThreat];
  const activeEnemyEntry = bestiary[selectedThreat];
  const activeEnemyDiscovered = (activeEnemyEntry?.kills ?? 0) > 0;

  const activeChampDef = CHAMPION_BESTIARY_DEFS[selectedChampion];
  const activeChampEntry = championBestiary[selectedChampion];
  const activeChampKills = activeChampEntry?.kills ?? 0;

  const activeWildDef = WILDLIFE_BESTIARY_DEFS[selectedWildlife];
  const activeWildEntry = wildlifeBestiary[selectedWildlife];

  const activeFaunaDef = FAUNA_BESTIARY_DEFS[selectedFauna];
  const activeFaunaOwned = activeFaunaDef.mountId
    ? character.unlockedMounts.includes(activeFaunaDef.mountId)
    : false;
  const activeFaunaMounted = activeFaunaDef.mountId
    ? character.activeMount === activeFaunaDef.mountId
    : false;

  const activeFishDef = FISH_BESTIARY_DEFS[selectedFish];
  const activeFishEntry = fishBestiary[selectedFish];
  const activeFishInPack = character.inventory
    .filter((it) => it.id === selectedFish)
    .reduce((sum, it) => sum + it.count, 0);

  const threatColor = (t: string) =>
    t === 'Boss'
      ? 'text-[#d4a5ff]'
      : t === 'High'
        ? 'text-[#f07668]'
        : t === 'Moderate'
          ? 'text-[#f2cf78]'
          : 'text-[#bfa989]';

  const rankColor = (r: string) =>
    r === 'World Boss'
      ? 'text-[#ff7b6b]'
      : r === 'Dungeon Boss'
        ? 'text-[#d4a5ff]'
        : r === 'Trial Boss'
          ? 'text-[#f5cf76]'
          : r === 'Elite Variant'
            ? 'text-[#f07668]'
            : 'text-[#7fe0be]';

  const tempColor = (t: string) =>
    t === 'Predator'
      ? 'text-[#f07668]'
      : t === 'Territorial'
        ? 'text-[#f2cf78]'
        : t === 'Skittish'
          ? 'text-[#89cff0]'
          : 'text-[#87d699]';

  const roleColor = (r: string) =>
    r === 'Mount' ? 'text-[#f2cf78]' : r === 'Courier Bird' ? 'text-[#a8c8f0]' : 'text-[#f5d565]';

  const renderHeaderIcon = () => {
    if (tab === 'threats') return <PixelHudIcon name="bestiary" size={24} />;
    if (tab === 'champions') return <Crown className="w-5 h-5 text-[#d4a5ff]" />;
    if (tab === 'wildlife') return <PawPrint className="w-5 h-5 text-[#8fd49c]" />;
    if (tab === 'fauna') return <Feather className="w-5 h-5 text-[#f2cf78]" />;
    return <Fish className="w-5 h-5 text-[#7cc4e8]" />;
  };

  const renderDropChips = (ids: string[], heading: string, headingClass = 'text-[#e6c478]') => {
    if (ids.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <div className={`text-xs font-display font-semibold ${headingClass}`}>{heading}</div>
        <div className="flex flex-wrap gap-1.5">
          {ids.map((dropId) => {
            const icon = ITEM_SPRITES[dropId];
            const label =
              dropId === 'gold_coin'
                ? 'Coins'
                : dropId === 'soul_shard'
                  ? 'Soul Shard'
                  : ITEM_CATALOG[dropId]?.name ?? dropId;
            return (
              <div
                key={dropId}
                className="rpg-inset inline-flex items-center gap-1.5 px-2 py-1 text-[11px] text-[#e8dcc5]"
              >
                {icon && <PixelCanvasIcon grid={icon} size={15} />}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderVariantChips = (variants?: string[]) => {
    if (!variants || variants.length <= 1) return null;
    return (
      <div className="space-y-1.5">
        <div className="text-[11px] font-display font-semibold text-[#cbb692]">
          Known In-World Variants ({variants.length})
        </div>
        <div className="flex flex-wrap gap-1">
          {variants.map((v) => (
            <span
              key={v}
              className="px-2 py-0.5 text-[10px] font-mono-tabular bg-[#16110d] border border-[#443423] text-[#d9ccb2]"
            >
              {v}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const searchPlaceholder =
    tab === 'threats'
      ? 'Search threats, variants, biome...'
      : tab === 'champions'
        ? 'Search bosses, elites, dungeon...'
        : tab === 'wildlife'
          ? 'Search wildlife, variants, habitat...'
          : tab === 'fauna'
            ? 'Search steeds, couriers, bees...'
            : 'Search freshwater species...';

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="crimson" />

        {/* Header Band */}
        <div className="rpg-header-band px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              {renderHeaderIcon()}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f5e7c6] truncate">
                Bestiary &amp; Field Ledger
              </h2>
              <p className="text-xs text-[#bfa989] font-mono-tabular truncate">
                {totalEntries} Catalogued · Threats {totalDiscovered}/{ENEMY_ORDER.length} · Bosses {champsDefeated}/{CHAMPION_ORDER.length} · Wildlife {wildlifeDiscovered}/{WILDLIFE_ORDER.length} · Fish {fishCaughtKinds}/{FISH_ORDER.length} · Slain {totalSlain}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close bestiary"
            className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tab Strip */}
        <div className="px-5 py-2 bg-[#16100c] border-b border-[#4a3925] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(
            [
              {
                id: 'threats',
                label: `Hostile Mobs (${ENEMY_ORDER.length})`,
                active: 'bg-[#6e1a17] text-[#fae6e0] border-[#b5453b]',
              },
              {
                id: 'champions',
                label: `Bosses & Elites (${CHAMPION_ORDER.length})`,
                active: 'bg-[#3d1c52] text-[#f2e2ff] border-[#9d63c9]',
              },
              {
                id: 'wildlife',
                label: `Wildlife (${WILDLIFE_ORDER.length})`,
                active: 'bg-[#1f4d2d] text-[#e6f7ea] border-[#4f9964]',
              },
              {
                id: 'fauna',
                label: `Steeds & Fauna (${FAUNA_ORDER.length})`,
                active: 'bg-[#4d3716] text-[#fdf1d4] border-[#c79a48]',
              },
              {
                id: 'fish',
                label: `Waters & Fish (${FISH_ORDER.length})`,
                active: 'bg-[#163a4d] text-[#dcf2fc] border-[#4a9cc2]',
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-display font-semibold cursor-pointer whitespace-nowrap shrink-0 border transition-colors ${
                tab === item.id
                  ? item.active
                  : 'bg-[#1d1611] text-[#bfa989] border-[#3a2d1e] hover:text-[#f5ead4] hover:border-[#6e5636]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Filter & Search Bar */}
        <div className="px-5 py-2 rpg-tex-stone border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1">
            {tab === 'threats' &&
              (['all', 'Low', 'Moderate', 'High', 'Boss'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setThreatFilter(tier)}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    threatFilter === tier
                      ? 'bg-[#3d211c] text-[#f5d88f] border border-[#b55a4a]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf]'
                  }`}
                >
                  {tier === 'all' ? 'All Tiers' : tier}
                </button>
              ))}

            {tab === 'champions' &&
              (['all', 'World Boss', 'Dungeon Boss', 'Trial Boss', 'Elite Variant', 'Summoned'] as const).map((rank) => (
                <button
                  key={rank}
                  type="button"
                  onClick={() => setChampFilter(rank)}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    champFilter === rank
                      ? 'bg-[#2e1940] text-[#e6c8ff] border border-[#9d63c9]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf]'
                  }`}
                >
                  {rank === 'all' ? 'All Ranks' : rank}
                </button>
              ))}

            {tab === 'wildlife' &&
              (['all', 'Passive', 'Skittish', 'Territorial', 'Predator'] as const).map((temp) => (
                <button
                  key={temp}
                  type="button"
                  onClick={() => setWildFilter(temp)}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    wildFilter === temp
                      ? 'bg-[#1d3825] text-[#c7f2d0] border border-[#4f9964]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf]'
                  }`}
                >
                  {temp === 'all' ? 'All Wildlife' : temp}
                </button>
              ))}

            {tab === 'fauna' &&
              (['all', 'Mount', 'Courier Bird', 'Apiary Fauna'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setFaunaFilter(role)}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    faunaFilter === role
                      ? 'bg-[#3b2a13] text-[#f7dca0] border border-[#c79a48]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf]'
                  }`}
                >
                  {role === 'all' ? 'All Companion Fauna' : role}
                </button>
              ))}

            {tab === 'fish' && (
              <span className="text-[11px] font-mono-tabular text-[#9ec9e0] px-1">
                Freshwater angling catches · Rain widens the strike zone
              </span>
            )}
          </div>

          <div className="relative min-w-[180px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#8c765a] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rpg-inset pl-8 pr-2.5 py-1 text-xs text-[#f5ead4] placeholder:text-[#7c6a52]"
            />
          </div>
        </div>

        {/* Main Master-Detail Layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left: Creature Grid with Live Pixel Portraits */}
          <div className="lg:col-span-7 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start border-b lg:border-b-0 lg:border-r border-[#4a3925]">
            {tab === 'threats' &&
              (visibleEnemies.length === 0 ? (
                <div className="sm:col-span-2 rpg-inset p-5 text-xs text-[#a89275] text-center">
                  No matching creatures recorded in this tier.
                </div>
              ) : (
                visibleEnemies.map((kind) => {
                  const def = BESTIARY_DEFS[kind];
                  const entry = bestiary[kind];
                  const kills = entry?.kills ?? 0;
                  const discovered = kills > 0;
                  const selected = selectedThreat === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setSelectedThreat(kind)}
                      className={`text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2a1d17] border-2 border-[#cfa15a]'
                          : 'rpg-inset hover:border-[#785e3a]'
                      }`}
                    >
                      <div className="w-14 h-14 rpg-slot flex items-center justify-center shrink-0 overflow-hidden">
                        <EnemyPaperDollPortrait
                          kind={kind}
                          size={50}
                          animate={selected}
                          silhouette={!discovered}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[#f5e7c6] truncate">
                          {discovered ? def.name : 'Uncharted Threat'}
                        </div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className={threatColor(def.threat)}>{def.threat}</span>
                          {def.category && (
                            <>
                              <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                              <span className="text-[#bfa989]">{def.category}</span>
                            </>
                          )}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#8f7b5f] mt-0.5 truncate">
                          {discovered
                            ? `Slain ${kills} · Max Lv.${entry?.highestLevel ?? 1}`
                            : 'Undiscovered — defeat to study'}
                        </div>
                      </div>
                    </button>
                  );
                })
              ))}

            {tab === 'champions' &&
              (visibleChampions.length === 0 ? (
                <div className="sm:col-span-2 rpg-inset p-5 text-xs text-[#a89275] text-center">
                  No matching bosses or elite variants.
                </div>
              ) : (
                visibleChampions.map((id) => {
                  const def = CHAMPION_BESTIARY_DEFS[id];
                  const entry = championBestiary[id];
                  const kills = entry?.kills ?? 0;
                  const selected = selectedChampion === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedChampion(id)}
                      className={`text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#281933] border-2 border-[#b785e0]'
                          : 'rpg-inset hover:border-[#7d589c]'
                      }`}
                    >
                      <div className="w-14 h-14 rpg-slot flex items-center justify-center shrink-0 overflow-hidden">
                        <EnemyPaperDollPortrait
                          kind={def.baseKind}
                          size={50}
                          animate={selected}
                          aura={def.aura}
                          className={kills > 0 ? '' : 'opacity-80'}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[#f5e7c6] truncate">
                          {def.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className={rankColor(def.rank)}>{def.rank}</span>
                          <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                          <span className="text-[#bfa989]">{def.baseHp} HP</span>
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#8f7b5f] mt-0.5 truncate">
                          {kills > 0
                            ? `Defeated ${kills} · Max Lv.${entry?.highestLevel ?? 1}`
                            : 'Active bounty — 0 defeated'}
                        </div>
                      </div>
                    </button>
                  );
                })
              ))}

            {tab === 'wildlife' &&
              (visibleWildlife.length === 0 ? (
                <div className="sm:col-span-2 rpg-inset p-5 text-xs text-[#a89275] text-center">
                  No matching fauna in this habitat filter.
                </div>
              ) : (
                visibleWildlife.map((kind) => {
                  const def = WILDLIFE_BESTIARY_DEFS[kind];
                  const entry = wildlifeBestiary[kind];
                  const tracked = entry?.kills ?? 0;
                  const selected = selectedWildlife === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setSelectedWildlife(kind)}
                      className={`text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#1a291f] border-2 border-[#6ab07c]'
                          : 'rpg-inset hover:border-[#6e5636]'
                      }`}
                    >
                      <div className="w-14 h-14 rpg-slot flex items-center justify-center shrink-0 overflow-hidden">
                        <AnimalPaperDollPortrait kind={kind} size={50} animate={selected} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[#f5e7c6] truncate">{def.name}</div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                          <span className={tempColor(def.temperament)}>{def.temperament}</span>
                          <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                          <span className="text-[#a89275] truncate">{def.habitat.split('&')[0].trim()}</span>
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#8f7b5f] mt-0.5 truncate">
                          {tracked > 0 ? `Hunted ${tracked} · Day ${entry?.firstSeenDay ?? 1}` : 'Observed in the wild'}
                        </div>
                      </div>
                    </button>
                  );
                })
              ))}

            {tab === 'fauna' &&
              (visibleFauna.length === 0 ? (
                <div className="sm:col-span-2 rpg-inset p-5 text-xs text-[#a89275] text-center">
                  No matching steeds or working fauna.
                </div>
              ) : (
                visibleFauna.map((id) => {
                  const def = FAUNA_BESTIARY_DEFS[id];
                  const owned = def.mountId ? character.unlockedMounts.includes(def.mountId) : false;
                  const mounted = def.mountId ? character.activeMount === def.mountId : false;
                  const selected = selectedFauna === id;
                  const customSprite = def.mountId ? character.mountSprites?.[def.mountId] : undefined;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedFauna(id)}
                      className={`text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2e2212] border-2 border-[#d4a654]'
                          : 'rpg-inset hover:border-[#7a613a]'
                      }`}
                    >
                      <div className="w-14 h-14 rpg-slot flex items-center justify-center shrink-0 overflow-hidden">
                        <FaunaCanvasPortrait
                          kind={id}
                          overrideGrid={customSprite}
                          size={50}
                          animate={selected}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[#f5e7c6] truncate">{def.name}</div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                          <span className={roleColor(def.role)}>{def.role}</span>
                          {def.speedBonus !== undefined && (
                            <>
                              <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                              <span className="text-[#cbb692]">+{def.speedBonus} SPD</span>
                            </>
                          )}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#8f7b5f] mt-0.5 truncate">
                          {def.mountId
                            ? mounted
                              ? 'Currently ridden'
                              : owned
                                ? 'Stabled & unlocked'
                                : `Stable price ${formatCurrency(def.costGold ?? 0)}`
                            : def.role === 'Courier Bird'
                              ? 'Dispatched via Raven Coops'
                              : 'Kept in Apiary skeps'}
                        </div>
                      </div>
                    </button>
                  );
                })
              ))}

            {tab === 'fish' &&
              (visibleFish.length === 0 ? (
                <div className="sm:col-span-2 rpg-inset p-5 text-xs text-[#a89275] text-center">
                  No matching freshwater species.
                </div>
              ) : (
                visibleFish.map((id) => {
                  const def = FISH_BESTIARY_DEFS[id];
                  const caughtCount = fishBestiary[id]?.kills ?? 0;
                  const inPack = character.inventory
                    .filter((it) => it.id === id)
                    .reduce((sum, it) => sum + it.count, 0);
                  const selected = selectedFish === id;
                  const sprite = ITEM_SPRITES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedFish(id)}
                      className={`text-left p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#132936] border-2 border-[#5aaed4]'
                          : 'rpg-inset hover:border-[#49758c]'
                      }`}
                    >
                      <div className="w-14 h-14 rpg-slot flex items-center justify-center shrink-0 overflow-hidden bg-[#0e1a22]">
                        {sprite && <PixelCanvasIcon grid={sprite} size={42} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-bold text-[#f5e7c6] truncate">{def.name}</div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                          <span className={def.rarity === 'Uncommon' ? 'text-[#7cc4e8]' : 'text-[#a8d8e6]'}>
                            {def.rarity}
                          </span>
                          <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                          <span className="text-[#a89275]">+{def.rawFood} Food</span>
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#8f7b5f] mt-0.5 truncate">
                          {caughtCount > 0
                            ? `Caught ${caughtCount}${inPack > 0 ? ` · ${inPack} in pack` : ''}`
                            : inPack > 0
                              ? `${inPack} in pack`
                              : 'Not yet landed on line'}
                        </div>
                      </div>
                    </button>
                  );
                })
              ))}
          </div>

          {/* Right: Detailed Illuminated Study Folio */}
          <div className="lg:col-span-5 overflow-y-auto p-4 md:p-5 rpg-tex-stone space-y-4">
            {tab === 'threats' && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-28 h-28 rpg-slot flex items-center justify-center relative bg-[#120d0a]">
                    <EnemyPaperDollPortrait
                      kind={selectedThreat}
                      size={98}
                      animate
                      silhouette={!activeEnemyDiscovered}
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f6ecd7]">
                      {activeEnemyDiscovered ? activeEnemyDef.name : 'Uncharted Threat'}
                    </h3>
                    <p className="text-xs font-mono-tabular mt-0.5">
                      <span className={threatColor(activeEnemyDef.threat)}>{activeEnemyDef.threat} Threat</span>
                      {activeEnemyDef.category && (
                        <>
                          <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#cbb692]">{activeEnemyDef.category}</span>
                        </>
                      )}
                      <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                      <span className="text-[#a89275]">
                        {activeEnemyDiscovered ? `Slain ${activeEnemyEntry?.kills ?? 0}` : '0 Slain'}
                      </span>
                    </p>
                    {activeEnemyDef.habitat && (
                      <p className="text-[11px] text-[#a89275] inline-flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-[#d6a95e]" />
                        {activeEnemyDef.habitat}
                      </p>
                    )}
                  </div>
                </div>

                <PixelFiligreeRule />

                <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular">
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Heart className="w-3 h-3 text-[#e06358]" /> Base HP
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">
                      {activeEnemyDiscovered ? activeEnemyDef.baseHp ?? '—' : '???'}
                    </div>
                  </div>
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Sword className="w-3 h-3 text-[#f0c065]" /> Base DMG
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">
                      {activeEnemyDiscovered ? activeEnemyDef.baseDamage ?? '—' : '???'}
                    </div>
                  </div>
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Wind className="w-3 h-3 text-[#82c9eb]" /> Speed
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">
                      {activeEnemyDiscovered ? activeEnemyDef.baseSpeed ?? '—' : '???'}
                    </div>
                  </div>
                </div>

                {activeEnemyDiscovered ? (
                  <>
                    <p className="text-xs text-[#d6cab3] leading-relaxed">{activeEnemyDef.lore}</p>

                    <div className="rpg-inset p-3 space-y-2 text-xs">
                      <div className="text-[#c7b79d]">
                        <span className="text-[#f5e7c6] font-semibold">Behavior:</span> {activeEnemyDef.behavior}
                      </div>
                      <div className="text-[#92db9f] flex items-start gap-1.5 border-t border-[#3b2d1f] pt-2">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong className="font-semibold">Tactics:</strong> {activeEnemyDef.weakness}
                        </span>
                      </div>
                      {activeEnemyEntry && (
                        <div className="text-[11px] font-mono-tabular text-[#a89275] border-t border-[#3b2d1f] pt-2">
                          First sighted Day {activeEnemyEntry.firstSeenDay} · Highest defeated Lv.{activeEnemyEntry.highestLevel}
                        </div>
                      )}
                    </div>

                    {renderVariantChips(activeEnemyDef.variants)}
                    {renderDropChips(activeEnemyDef.drops, 'Known Spoils & Drops')}
                  </>
                ) : (
                  <div className="rpg-inset p-4 text-xs text-[#a89275] leading-relaxed text-center italic">
                    Defeat this {activeEnemyDef.threat.toLowerCase()}-tier creature in the wild, in mines, or during night sieges to reveal its portrait, exact combat stats, variants, weaknesses, and spoils.
                  </div>
                )}
              </>
            )}

            {tab === 'champions' && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-28 h-28 rpg-slot flex items-center justify-center relative bg-[#120d14]">
                    <EnemyPaperDollPortrait
                      kind={activeChampDef.baseKind}
                      size={98}
                      animate
                      aura={activeChampDef.aura}
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f6ecd7]">{activeChampDef.name}</h3>
                    <p className="text-[11px] italic text-[#cbb692]">{activeChampDef.title}</p>
                    <p className="text-xs font-mono-tabular mt-1">
                      <span className={rankColor(activeChampDef.rank)}>{activeChampDef.rank}</span>
                      <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                      <span className="text-[#a89275]">
                        {activeChampKills > 0 ? `Defeated ${activeChampKills}` : '0 Defeated'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#a89275] inline-flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#c896f2]" />
                      {activeChampDef.habitat}
                    </p>
                  </div>
                </div>

                <PixelFiligreeRule />

                <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular">
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Heart className="w-3 h-3 text-[#e06358]" /> Base HP
                      </div>
                      <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">{activeChampDef.baseHp}</div>
                    </div>
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Sword className="w-3 h-3 text-[#f0c065]" /> Base DMG
                      </div>
                      <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">{activeChampDef.baseDamage}</div>
                    </div>
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Wind className="w-3 h-3 text-[#82c9eb]" /> Speed
                      </div>
                      <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">{activeChampDef.baseSpeed}</div>
                    </div>
                  </div>
                  {activeChampDef.statNote && (
                    <div className="text-[10px] font-mono-tabular text-[#bfa989] text-center">
                      {activeChampDef.statNote}
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#d6cab3] leading-relaxed">{activeChampDef.lore}</p>

                <div className="rpg-inset p-3 space-y-2 text-xs">
                  <div className="text-[#c7b79d]">
                    <span className="text-[#f5e7c6] font-semibold">Combat Pattern:</span> {activeChampDef.behavior}
                  </div>
                  <div className="text-[#92db9f] flex items-start gap-1.5 border-t border-[#3b2d1f] pt-2">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong className="font-semibold">Tactics:</strong> {activeChampDef.weakness}
                    </span>
                  </div>
                  {activeChampEntry && activeChampEntry.kills > 0 && (
                    <div className="text-[11px] font-mono-tabular text-[#d4a5ff] border-t border-[#3b2d1f] pt-2">
                      First vanquished Day {activeChampEntry.firstSeenDay} · Highest defeated Lv.{activeChampEntry.highestLevel}
                    </div>
                  )}
                </div>

                {renderVariantChips(activeChampDef.variants)}
                {renderDropChips(activeChampDef.drops, 'Known Spoils & Bounties', 'text-[#d9b3ff]')}
              </>
            )}

            {tab === 'wildlife' && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-28 h-28 rpg-slot flex items-center justify-center bg-[#120d0a]">
                    <AnimalPaperDollPortrait
                      kind={selectedWildlife}
                      size={98}
                      animate
                      sex={wildVariant === 'female' ? 'female' : 'male'}
                      ageStage={wildVariant === 'young' ? 'young' : 'adult'}
                    />
                  </div>
                  <div className="inline-flex rpg-inset p-0.5 gap-0.5 text-[10px] font-mono-tabular">
                    {(['male', 'female', 'young'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setWildVariant(v)}
                        className={`px-2 py-0.5 capitalize cursor-pointer whitespace-nowrap ${
                          wildVariant === v ? 'bg-[#362617] text-[#f5d88f] border border-[#b89152]' : 'text-[#a89275]'
                        }`}
                      >
                        {v === 'male' && selectedWildlife === 'chicken'
                          ? 'Rooster'
                          : v === 'female' && selectedWildlife === 'chicken'
                            ? 'Hen'
                            : v === 'male' && selectedWildlife === 'deer'
                              ? 'Stag'
                              : v === 'female' && selectedWildlife === 'deer'
                                ? 'Doe'
                                : v === 'male' && selectedWildlife === 'cow'
                                  ? 'Bull'
                                  : v === 'female' && selectedWildlife === 'cow'
                                    ? 'Cow'
                                    : v === 'male' && selectedWildlife === 'sheep'
                                      ? 'Ram'
                                      : v === 'female' && selectedWildlife === 'sheep'
                                        ? 'Ewe'
                                        : v}
                      </button>
                    ))}
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f6ecd7]">{activeWildDef.name}</h3>
                    <p className="text-xs font-mono-tabular mt-0.5">
                      <span className={tempColor(activeWildDef.temperament)}>{activeWildDef.temperament}</span>
                      <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                      <span className="text-[#a89275]">
                        {(activeWildEntry?.kills ?? 0) > 0
                          ? `Hunted ${activeWildEntry?.kills} (Day ${activeWildEntry?.firstSeenDay ?? 1})`
                          : 'Not yet hunted'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#a89275] inline-flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#7ec98f]" />
                      {activeWildDef.habitat}
                    </p>
                  </div>
                </div>

                <PixelFiligreeRule />

                <p className="text-xs text-[#d6cab3] leading-relaxed">{activeWildDef.lore}</p>

                <div className="rpg-inset p-3 text-xs text-[#c7b79d]">
                  <span className="text-[#f5e7c6] font-semibold">Ecology &amp; Habits:</span> {activeWildDef.behavior}
                </div>

                {renderVariantChips(activeWildDef.variants)}
                {renderDropChips(activeWildDef.drops, 'Harvested Yields', 'text-[#92db9f]')}
              </>
            )}

            {tab === 'fauna' && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-28 h-28 rpg-slot flex items-center justify-center bg-[#120d0a]">
                    <FaunaCanvasPortrait
                      kind={selectedFauna}
                      overrideGrid={
                        activeFaunaDef.mountId ? character.mountSprites?.[activeFaunaDef.mountId] : undefined
                      }
                      size={98}
                      animate
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f6ecd7]">{activeFaunaDef.name}</h3>
                    <p className="text-xs font-mono-tabular mt-0.5">
                      <span className={roleColor(activeFaunaDef.role)}>{activeFaunaDef.role}</span>
                      {activeFaunaDef.mountId && (
                        <>
                          <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                          <span className={activeFaunaMounted ? 'text-[#87d699]' : activeFaunaOwned ? 'text-[#f2cf78]' : 'text-[#a89275]'}>
                            {activeFaunaMounted ? 'Active Mount' : activeFaunaOwned ? 'Owned' : 'Not Owned'}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[11px] text-[#a89275] inline-flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#e0b863]" />
                      {activeFaunaDef.habitat}
                    </p>
                  </div>
                </div>

                <PixelFiligreeRule />

                {activeFaunaDef.mountId && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono-tabular">
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Heart className="w-3 h-3 text-[#e06358]" /> HP
                      </div>
                      <div className="text-xs font-bold text-[#f5e7c6] mt-0.5">{activeFaunaDef.baseHp ?? 160}</div>
                    </div>
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Wind className="w-3 h-3 text-[#82c9eb]" /> Speed
                      </div>
                      <div className="text-xs font-bold text-[#f5e7c6] mt-0.5">+{activeFaunaDef.speedBonus}</div>
                    </div>
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        <Shield className="w-3 h-3 text-[#f0c065]" /> Armor
                      </div>
                      <div className="text-xs font-bold text-[#f5e7c6] mt-0.5">+{activeFaunaDef.armorBonus}</div>
                    </div>
                    <div className="rpg-inset p-2">
                      <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                        {(activeFaunaDef.stealthBonus ?? 0) > 0 ? (
                          <EyeOff className="w-3 h-3 text-[#c896f2]" />
                        ) : (
                          <Coins className="w-3 h-3 text-[#f2cf78]" />
                        )}
                        {(activeFaunaDef.stealthBonus ?? 0) > 0 ? 'Stealth' : 'Value'}
                      </div>
                      <div className="text-xs font-bold text-[#f5e7c6] mt-0.5">
                        {(activeFaunaDef.stealthBonus ?? 0) > 0
                          ? `+${activeFaunaDef.stealthBonus}`
                          : formatCurrency(activeFaunaDef.costGold ?? 0)}
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-[#d6cab3] leading-relaxed">{activeFaunaDef.lore}</p>

                <div className="rpg-inset p-3 space-y-2 text-xs text-[#c7b79d]">
                  <div>
                    <span className="text-[#f5e7c6] font-semibold">Temperament &amp; Habits:</span> {activeFaunaDef.behavior}
                  </div>
                  <div className="border-t border-[#3b2d1f] pt-2 text-[#f0d8a1]">
                    <span className="font-semibold">Settlement Utility:</span> {activeFaunaDef.utility}
                  </div>
                </div>

                {renderVariantChips(activeFaunaDef.variants)}
                {renderDropChips(activeFaunaDef.yields, 'Apiary Products', 'text-[#f2cf78]')}
              </>
            )}

            {tab === 'fish' && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <div className="w-28 h-28 rpg-slot flex flex-col items-center justify-center bg-[#0c1a24] relative overflow-hidden">
                    {ITEM_SPRITES[selectedFish] && (
                      <PixelCanvasIcon grid={ITEM_SPRITES[selectedFish]} size={76} />
                    )}
                    <div className="absolute bottom-2 inset-x-4 h-0.5 bg-[#4a9cc2]/45" />
                    <div className="absolute bottom-1 inset-x-8 h-0.5 bg-[#7cc4e8]/30" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f6ecd7]">{activeFishDef.name}</h3>
                    <p className="text-xs font-mono-tabular mt-0.5">
                      <span className="text-[#7cc4e8]">{activeFishDef.rarity} Catch</span>
                      <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                      <span className="text-[#a89275]">
                        {(activeFishEntry?.kills ?? 0) > 0
                          ? `Caught ${activeFishEntry?.kills} (Day ${activeFishEntry?.firstSeenDay ?? 1})`
                          : activeFishInPack > 0
                            ? `${activeFishInPack} in pack`
                            : 'Not yet landed'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#a89275] inline-flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#6cbce0]" />
                      {activeFishDef.habitat}
                    </p>
                  </div>
                </div>

                <PixelFiligreeRule />

                <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular">
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Heart className="w-3 h-3 text-[#e06358]" /> Raw HP
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">+{activeFishDef.rawHp}</div>
                  </div>
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Utensils className="w-3 h-3 text-[#87d699]" /> Raw Food
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">+{activeFishDef.rawFood}</div>
                  </div>
                  <div className="rpg-inset p-2">
                    <div className="text-[10px] text-[#a89275] inline-flex items-center gap-1 justify-center">
                      <Clock className="w-3 h-3 text-[#82c9eb]" /> Keeps
                    </div>
                    <div className="text-sm font-bold text-[#f5e7c6] mt-0.5">~{activeFishDef.perishDays}d</div>
                  </div>
                </div>

                <p className="text-xs text-[#d6cab3] leading-relaxed">{activeFishDef.lore}</p>

                <div className="rpg-inset p-3 text-xs text-[#c7b79d]">
                  <span className="text-[#f5e7c6] font-semibold">Angling Notes:</span> {activeFishDef.behavior}
                </div>

                {renderDropChips(activeFishDef.culinaryUses, 'Prepared Dishes & Preservation', 'text-[#89cff0]')}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
