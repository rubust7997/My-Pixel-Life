import { useEffect, useMemo, useState } from 'react';
import { Lock, Loader2, Minus, Plus, Scale, ShoppingBag, Square, TrendingDown, TrendingUp, Volume2, VolumeX, X } from 'lucide-react';
import {
  CharacterSave,
  FactionId,
  SettlementEconomy,
  ThreefoldEndingId,
  TownInfo,
  TownSpecialization,
  WeatherType,
  WorldConsequences,
  WorldNPC,
} from '../types/game';
import {
  canFitItemInPack,
  FACTION_META,
  getFactionStanding,
  getSeasonForDay,
  isArmorEquipped,
  isWeaponEquipped,
  ITEM_CATALOG,
} from '../engine/catalog';
import {
  appraiseEquipmentValue,
  getQualityLabel,
  getTownShortages,
  getTownSurpluses,
  MARKET_ITEM_META,
  MarketItemMeta,
  quoteItemInSettlement,
  quoteSaleBatch,
} from '../engine/economy';
import { formatCurrency } from '../engine/currency';
import { getConsequenceProfile } from '../engine/isekaiSaga';
import {
  getComprehensionTier,
  getLanguageTradeModifier,
  getSettlementLanguage,
  isLanguageStudyItem,
  LANGUAGE_META,
  normalizeLanguageMap,
} from '../engine/languages';
import { sfx } from '../engine/audio';
import {
  buildMerchantCounterReaction,
  buildMerchantGreetingLine,
  getVoicePitchForSpeaker,
  resolveMerchantPersona,
} from '../engine/merchantDialogue';
import { getNpcCharacterProfile } from '../engine/npcProfiles';
import { voiceActing, VoicePlaybackState } from '../engine/voiceActing';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { CoinAmount } from './CoinAmount';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { HdPortraitStage } from './HdPortraitStage';

const SPEC_LABELS: Record<TownSpecialization, string> = {
  hearth_trade: 'Frontier Trade Post',
  mining_forge: 'Mining & Forge Hub',
  agrarian_mill: 'Agrarian & Mill Hub',
  marsh_apothecary: 'Marsh Apothecary',
};

type StallMode = 'sell' | 'buy';
type StallFilter = 'all' | 'books' | 'food' | 'raw' | 'processed' | 'medical' | 'tool';

type SelectedSellTarget =
  | { kind: 'item'; itemId: string }
  | { kind: 'weapon'; equipId: string }
  | { kind: 'shield'; equipId: string }
  | { kind: 'armor'; equipId: string };

interface MarketStallModalProps {
  character: CharacterSave;
  marketContext: {
    town: TownInfo;
    settlement: SettlementEconomy;
    towns: TownInfo[];
    weather: WeatherType;
    factionId: FactionId;
    isRemoteStall: boolean;
    merchantNpc?: WorldNPC | null;
  };
  onBuyItem: (itemId: string, count: number) => { ok: boolean; message: string };
  onSellItem: (itemId: string, count: number) => { ok: boolean; message: string };
  onSellEquip: (kind: 'weapon' | 'shield' | 'armor', equipId: string) => { ok: boolean; message: string };
  day?: number;
  phase?: string;
  consequences?: WorldConsequences;
  threefoldEnding?: ThreefoldEndingId | null;
  onClose: () => void;
}

const FILTER_LABELS: { id: StallFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'books', label: 'Books & Study' },
  { id: 'food', label: 'Provisions' },
  { id: 'raw', label: 'Raw Goods' },
  { id: 'processed', label: 'Crafted' },
  { id: 'medical', label: 'Apothecary' },
  { id: 'tool', label: 'Tools & Build' },
];

function matchesStallFilter(
  category: MarketItemMeta['category'] | undefined,
  filter: StallFilter,
  itemId?: string
): boolean {
  if (filter === 'all') return true;
  if (filter === 'books') {
    if (!itemId) return false;
    return isLanguageStudyItem(itemId) || Boolean(ITEM_CATALOG[itemId]?.unlocksRecipeIds?.length);
  }
  if (filter === 'medical') return category === 'medical' || category === 'arcane';
  if (filter === 'tool') return category === 'tool' || category === 'structure';
  return category === filter;
}

export function MarketStallModal({
  character,
  marketContext,
  onBuyItem,
  onSellItem,
  onSellEquip,
  day = 1,
  phase = 'Day',
  consequences,
  threefoldEnding,
  onClose,
}: MarketStallModalProps) {
  const { town, settlement, towns, weather, factionId, isRemoteStall, merchantNpc } = marketContext;
  const factionMeta = FACTION_META[factionId] ?? FACTION_META.guild;
  const rep = character.factions[factionId] ?? 0;
  const standing = getFactionStanding(rep);
  const unfriendly = rep < 0;
  const shopPriceMult = getConsequenceProfile(consequences, character.factions, threefoldEnding).shopPriceMult;
  const stallLangId = getSettlementLanguage({
    name: town.name,
    kind: town.kind,
    factionId,
  });
  const stallLangMeta = LANGUAGE_META[stallLangId];
  const stallFluency = normalizeLanguageMap(character.race, character.languages)[stallLangId] ?? 0;
  const stallCompTier = getComprehensionTier(stallFluency);

  const merchantPersona = useMemo(
    () => resolveMerchantPersona(town.name, settlement.specialization, merchantNpc),
    [town.name, settlement.specialization, merchantNpc]
  );
  const voicePitch = useMemo(
    () =>
      getVoicePitchForSpeaker({
        speakerName: merchantPersona.name,
        gender: merchantPersona.gender,
        race: merchantPersona.race,
        occupation: merchantPersona.occupation,
      }),
    [merchantPersona]
  );
  const townShortages = useMemo(() => getTownShortages(settlement, 3), [settlement]);
  const townSurpluses = useMemo(() => getTownSurpluses(settlement, 3), [settlement]);

  const [mode, setMode] = useState<StallMode>('sell');
  const [filter, setFilter] = useState<StallFilter>('all');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [counterLine, setCounterLine] = useState<string>(() =>
    buildMerchantGreetingLine({
      merchantName: merchantPersona.name,
      townName: town.name,
      playerName: character.name,
      guildPoints: character.guildPoints ?? 0,
      rep,
      standing,
      fluency: stallFluency,
      langName: stallLangMeta.shortName,
      weather,
      shortageNames: townShortages.map((s) => ITEM_CATALOG[s.itemId]?.name ?? s.itemId),
      surplusNames: townSurpluses.map((s) => ITEM_CATALOG[s.itemId]?.name ?? s.itemId),
    })
  );
  const [selectedSell, setSelectedSell] = useState<SelectedSellTarget | null>(() => {
    const first = character.inventory.find((it) => it.count > 0 && it.id !== 'gold_coin');
    return first ? { kind: 'item', itemId: first.id } : null;
  });
  const [selectedBuyId, setSelectedBuyId] = useState<string | null>(() => {
    const firstStock = Object.entries(settlement.stock).find(([, qty]) => qty > 0);
    return firstStock ? firstStock[0] : 'bread';
  });
  const merchantVoiceArchetype = useMemo(
    () =>
      getNpcCharacterProfile({
        npcId: merchantNpc?.id,
        npcName: merchantPersona.name,
        occupation: merchantPersona.occupation,
        race: merchantPersona.race,
        gender: merchantPersona.gender,
        townName: town.name,
        faction: merchantNpc?.faction,
      }).archetype,
    [merchantNpc?.id, merchantNpc?.faction, merchantPersona, town.name]
  );
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => voiceActing.getState());
  useEffect(() => {
    const unsub = voiceActing.subscribe(setVoiceState);
    return () => {
      unsub();
      voiceActing.stop();
    };
  }, []);
  const [qty, setQty] = useState<number>(1);
  const [counterSpeaking, setCounterSpeaking] = useState(false);

  useEffect(() => {
    if (!voiceActing.isVoiceEnabled()) {
      sfx.voiceBlip(voicePitch);
    } else if (!sfx.muted) {
      void voiceActing.speakLine({
        text: counterLine,
        speakerName: merchantPersona.name,
        gender: merchantPersona.gender,
        race: merchantPersona.race,
        occupation: merchantPersona.occupation,
        voiceArchetype: merchantVoiceArchetype,
        mood: unfriendly ? 'angry' : 'warm',
        muted: sfx.muted,
      });
    }
    setCounterSpeaking(true);
    const id = window.setTimeout(() => setCounterSpeaking(false), 1150);
    return () => window.clearTimeout(id);
  }, [
    voicePitch,
    counterLine,
    merchantPersona.name,
    merchantPersona.gender,
    merchantPersona.race,
    merchantPersona.occupation,
    merchantVoiceArchetype,
    unfriendly,
  ]);

  const sellableItems = useMemo(() => {
    return character.inventory.filter((it) => {
      if (it.count <= 0 || it.id === 'gold_coin') return false;
      const meta = MARKET_ITEM_META[it.id];
      return matchesStallFilter(meta?.category ?? (it.category === 'consumable' ? 'food' : 'raw'), filter, it.id);
    });
  }, [character.inventory, filter]);

  const spareWeapons = useMemo(
    () => (filter === 'all' || filter === 'tool' ? character.weapons.filter((w) => !isWeaponEquipped(character, w.id)) : []),
    [character, filter]
  );
  const spareShields = useMemo(
    () => (filter === 'all' || filter === 'tool' ? character.shields.filter((s) => s.id !== character.equippedShieldId) : []),
    [character, filter]
  );
  const spareArmors = useMemo(
    () => (filter === 'all' || filter === 'tool' ? character.armors.filter((a) => !isArmorEquipped(character, a.id)) : []),
    [character, filter]
  );

  const buyableEntries = useMemo(() => {
    return Object.keys(MARKET_ITEM_META)
      .filter((id) => matchesStallFilter(MARKET_ITEM_META[id].category, filter, id))
      .map((id) => {
        const meta = MARKET_ITEM_META[id];
        const quote = quoteItemInSettlement(id, settlement, towns, town, weather, character, factionId);
        const isStudy = isLanguageStudyItem(id);
        const langTrade = getLanguageTradeModifier(stallFluency, {
          isStudyItem: isStudy,
          isBasicSurvival: meta.category === 'food',
          languageName: stallLangMeta.shortName,
        });
        const unitBuyPrice = Math.max(1, Math.round(quote.buyPrice * shopPriceMult * langTrade.priceMult));
        const effectiveLock = quote.lockedReason ?? (!langTrade.allowed ? langTrade.note : null);
        return {
          id,
          name: ITEM_CATALOG[id]?.name ?? id,
          desc: ITEM_CATALOG[id]?.description ?? '',
          meta,
          isStudy,
          langTrade,
          effectiveLock,
          quote,
          unitBuyPrice,
        };
      })
      .filter((e) => e.quote.stock > 0 || e.quote.demandTag === 'Shortage' || (filter === 'books' && e.isStudy))
      .sort((a, b) => b.quote.stock - a.quote.stock || a.name.localeCompare(b.name));
  }, [character, factionId, filter, settlement, shopPriceMult, stallFluency, stallLangMeta.shortName, town, towns, weather]);

  const resolvedSell: SelectedSellTarget | null = useMemo(() => {
    if (selectedSell?.kind === 'item') {
      if (character.inventory.some((i) => i.id === selectedSell.itemId && i.count > 0)) return selectedSell;
    } else if (selectedSell?.kind === 'weapon') {
      if (character.weapons.some((w) => w.id === selectedSell.equipId && !isWeaponEquipped(character, w.id))) return selectedSell;
    } else if (selectedSell?.kind === 'shield') {
      if (character.shields.some((s) => s.id === selectedSell.equipId && s.id !== character.equippedShieldId)) return selectedSell;
    } else if (selectedSell?.kind === 'armor') {
      if (character.armors.some((a) => a.id === selectedSell.equipId && !isArmorEquipped(character, a.id))) return selectedSell;
    }
    if (sellableItems.length > 0) return { kind: 'item', itemId: sellableItems[0].id };
    if (spareWeapons.length > 0) return { kind: 'weapon', equipId: spareWeapons[0].id };
    if (spareShields.length > 0) return { kind: 'shield', equipId: spareShields[0].id };
    if (spareArmors.length > 0) return { kind: 'armor', equipId: spareArmors[0].id };
    return null;
  }, [character, selectedSell, sellableItems, spareArmors, spareShields, spareWeapons]);

  const resolvedBuyId: string | null = useMemo(() => {
    if (selectedBuyId && buyableEntries.some((b) => b.id === selectedBuyId)) return selectedBuyId;
    return buyableEntries[0]?.id ?? null;
  }, [buyableEntries, selectedBuyId]);

  const selectSellTarget = (target: SelectedSellTarget) => {
    setSelectedSell(target);
    setQty(1);
    setFeedback(null);
    if (target.kind === 'item') {
      const it = character.inventory.find((i) => i.id === target.itemId);
      const q = quoteItemInSettlement(target.itemId, settlement, towns, town, weather, character, factionId, it?.freshness ?? 100);
      setCounterLine(
        buildMerchantCounterReaction({
          event: 'inspect_sell',
          itemName: it?.name ?? target.itemId,
          demandTag: q.demandTag,
          fluency: stallFluency,
        })
      );
    }
  };

  const selectBuyTarget = (id: string) => {
    setSelectedBuyId(id);
    setQty(1);
    setFeedback(null);
    const entry = buyableEntries.find((b) => b.id === id);
    if (entry) {
      setCounterLine(
        buildMerchantCounterReaction({
          event: 'inspect_buy',
          itemName: entry.name,
          demandTag: entry.quote.demandTag,
          fluency: stallFluency,
          isStudyBook: entry.isStudy,
        })
      );
    }
  };

  // Details for active Sell item
  const activeSellItem =
    resolvedSell?.kind === 'item'
      ? character.inventory.find((i) => i.id === resolvedSell.itemId && i.count > 0) ?? null
      : null;
  const activeSellFreshness = activeSellItem?.perishDays ? activeSellItem.freshness ?? 100 : 100;
  const activeSellQuote = activeSellItem
    ? quoteItemInSettlement(
        activeSellItem.id,
        settlement,
        towns,
        town,
        weather,
        character,
        factionId,
        activeSellFreshness
      )
    : null;
  const activeSellCapacity = activeSellItem
    ? Math.max(0, (MARKET_ITEM_META[activeSellItem.id]?.targetStock ?? 8) * 3 - (activeSellQuote?.stock ?? 0))
    : 0;
  const maxSellBatch = activeSellItem
    ? quoteSaleBatch(
        activeSellItem.id,
        activeSellItem.count,
        settlement,
        towns,
        town,
        weather,
        character,
        factionId,
        activeSellFreshness
      )
    : null;
  const clampedSellQty = activeSellItem
    ? Math.max(1, Math.min(qty, Math.max(1, maxSellBatch?.count ?? activeSellItem.count)))
    : 1;
  const selectedSellBatch = activeSellItem
    ? quoteSaleBatch(
        activeSellItem.id,
        clampedSellQty,
        settlement,
        towns,
        town,
        weather,
        character,
        factionId,
        activeSellFreshness
      )
    : null;

  // Details for active Buy item
  const activeBuyEntry = resolvedBuyId ? buyableEntries.find((b) => b.id === resolvedBuyId) ?? null : null;
  const maxBuyAffordable = activeBuyEntry
    ? Math.min(
        activeBuyEntry.quote.stock,
        Math.max(1, Math.floor(character.gold / Math.max(1, activeBuyEntry.unitBuyPrice)))
      )
    : 1;
  const clampedBuyQty = activeBuyEntry
    ? Math.max(1, Math.min(qty, Math.max(1, activeBuyEntry.quote.stock)))
    : 1;
  const totalBuyCost = activeBuyEntry ? activeBuyEntry.unitBuyPrice * clampedBuyQty : 0;
  const buyFitsPack = activeBuyEntry ? canFitItemInPack(character, activeBuyEntry.id) : true;
  const rawSeason = getSeasonForDay(day);
  const seasonLabel = rawSeason.charAt(0).toUpperCase() + rawSeason.slice(1);
  const stallMood = unfriendly
    ? 'angry'
    : feedback
      ? feedback.ok
        ? 'happy'
        : 'wary'
      : mode === 'buy'
        ? 'warm'
        : 'neutral';

  return (
    <div className="fixed inset-0 z-50 bg-black/86 flex items-center justify-center p-2 sm:p-4">
      <div className="relative max-w-[820px] w-full max-h-[95vh] flex flex-col overflow-hidden bg-[#0a1220] border-2 border-[#8ca4c8] shadow-[0_0_0_2px_#070a10,0_24px_64px_rgba(0,0,0,0.92)]">
        {/* Unobstructed HD Merchant Stage with DS Corner Plaques */}
        <HdPortraitStage
          npc={{
            id: merchantNpc?.id ?? `stall_${town.name}`,
            name: merchantPersona.name,
            spriteKey: merchantNpc?.spriteKey ?? 'merchant',
            occupation: merchantPersona.occupation,
            race: merchantPersona.race,
            gender: merchantPersona.gender,
            roleTitle: `${merchantPersona.title} · ${SPEC_LABELS[settlement.specialization]}`,
          }}
          day={day}
          season={seasonLabel}
          locationName={isRemoteStall ? `Outpost Counter · ${town.name}` : `${town.name} · Market Stall`}
          moodText={stallMood}
          speaking={counterSpeaking || voiceState.speaking}
          poseHint={unfriendly ? 'wary' : 'wares'}
          npcState={{ fluencyPct: stallFluency, introduced: true }}
          sceneOverride="market"
          phase={phase}
          weather={weather}
          heightClassName="h-[205px] sm:h-[240px]"
        />

        {/* DS-Style Framed Counter Grid Speech Box */}
        <div className="ds-speech-box relative px-5 sm:px-6 pt-4 pb-3 shrink-0">
          <div className="absolute -top-4 left-4 right-4 z-30 flex items-center justify-between gap-2">
            <div className="ds-speaker-tab px-3.5 py-0.5 text-xs sm:text-sm font-display font-bold tracking-wide text-[#f7f1e1] truncate">
              {merchantPersona.name}
            </div>
            <div className="px-2.5 py-0.5 bg-[#0c1424]/95 border border-[#617ea8] text-[10px] font-mono-tabular text-[#dce8fa] flex items-center gap-2 shrink-0">
              <span className={unfriendly ? 'text-[#ea867e] font-semibold' : 'text-[#86d496] font-semibold'}>
                {factionMeta.shortName}: {standing}
              </span>
              <span className="text-[#516a90]" aria-hidden="true">·</span>
              <span style={{ color: stallCompTier.color }} className="font-semibold">
                {stallLangMeta.shortName} {stallFluency}%
              </span>
              <span className="text-[#516a90]" aria-hidden="true">·</span>
              <span className="text-[#d6e2f5]">
                Stall <CoinAmount copper={settlement.treasuryGold} />
              </span>
              <span className="text-[#516a90]" aria-hidden="true">·</span>
              <span className="text-[#f0cf7b]">
                Purse <CoinAmount copper={character.gold} />
              </span>
              <button
                type="button"
                onClick={() => {
                  if (voiceState.speaking || voiceState.loading) {
                    voiceActing.stop();
                    return;
                  }
                  if (voiceState.mode === 'off') {
                    voiceActing.setMode('offline');
                  }
                  void voiceActing.speakLine({
                    text: counterLine,
                    speakerName: merchantPersona.name,
                    gender: merchantPersona.gender,
                    race: merchantPersona.race,
                    occupation: merchantPersona.occupation,
                    voiceArchetype: merchantVoiceArchetype,
                    mood: unfriendly ? 'angry' : 'warm',
                    muted: sfx.muted,
                  });
                }}
                title={voiceState.speaking || voiceState.loading ? 'Stop merchant voice' : 'Speak merchant line'}
                className="ml-0.5 pl-1.5 border-l border-[#47638e] text-[#dce8fa] hover:text-[#f0cf7b] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                {voiceState.loading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : voiceState.speaking ? (
                  <Square className="w-2.5 h-2.5 fill-current" />
                ) : voiceState.mode === 'off' ? (
                  <VolumeX className="w-3 h-3" />
                ) : (
                  <Volume2 className="w-3 h-3" />
                )}
                <span>{voiceState.speaking ? 'Stop' : 'Speak'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="ml-0.5 pl-1.5 border-l border-[#47638e] text-[#f4f8ff] hover:text-[#f0cf7b] inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Close market stall"
              >
                <X className="w-3.5 h-3.5" />
                Leave
              </button>
            </div>
          </div>

          <div className="relative pr-6">
            <p className="text-sm sm:text-[15.5px] font-medium text-[#f7f3e8] leading-relaxed drop-shadow-[0_1px_1px_rgba(4,8,16,0.9)]">
              {counterLine}
            </p>
            <span className="rpg-continue-tri absolute right-0 bottom-0 text-sm leading-none select-none" aria-hidden="true">
              ▼
            </span>
          </div>
          {voiceState.error && voiceState.mode !== 'off' && (
            <div className="mt-1 text-[10px] font-mono-tabular text-[#e9c881]/85 truncate">
              {voiceState.error}
            </div>
          )}
        </div>

        {/* Town Needs & Surpluses Market Ticker */}
        {(townShortages.length > 0 || townSurpluses.length > 0) && (
          <div className="px-4 sm:px-5 py-2 border-b border-[#3a2d1e] bg-[#16120e] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-tabular shrink-0">
            {townShortages.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[#86e09c] font-semibold">
                  <TrendingUp className="w-3 h-3" />
                  High Demand (Sell High):
                </span>
                {townShortages.map((s) => {
                  const label = ITEM_CATALOG[s.itemId]?.name ?? s.itemId;
                  const carried = character.inventory.some((i) => i.id === s.itemId && i.count > 0);
                  return (
                    <button
                      key={`sh_${s.itemId}`}
                      type="button"
                      onClick={() => {
                        sfx.pageTurn();
                        if (carried) {
                          setMode('sell');
                          setFilter('all');
                          selectSellTarget({ kind: 'item', itemId: s.itemId });
                        } else {
                          setMode('buy');
                          setFilter('all');
                          selectBuyTarget(s.itemId);
                        }
                      }}
                      className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                        carried
                          ? 'bg-[#172b1d] border-[#4b8a5b] text-[#a6f0b9] hover:brightness-115'
                          : 'bg-[#1a140e] border-[#4f3d28] text-[#d9c7a8] hover:border-[#a87e42]'
                      }`}
                      title={carried ? 'You have this in pack — click to sell at shortage bonus!' : 'Click to inspect shortage price'}
                    >
                      {label}
                      {carried ? ' (In Pack!)' : ''}
                    </button>
                  );
                })}
              </div>
            )}
            {townSurpluses.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[#f0cf7b] font-semibold">
                  <TrendingDown className="w-3 h-3" />
                  Surplus (Buy Cheap):
                </span>
                {townSurpluses.map((s) => {
                  const label = ITEM_CATALOG[s.itemId]?.name ?? s.itemId;
                  return (
                    <button
                      key={`su_${s.itemId}`}
                      type="button"
                      onClick={() => {
                        sfx.pageTurn();
                        setMode('buy');
                        setFilter('all');
                        selectBuyTarget(s.itemId);
                      }}
                      className="px-1.5 py-0.5 border border-[#614a2b] bg-[#1a140e] text-[#ebd5a2] hover:border-[#cfa15a] text-[10px] cursor-pointer"
                      title="Click to inspect surplus stock for caravan profit elsewhere"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Mode & Category Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-[#4a3925] rpg-tex-stone shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sfx.pageTurn();
                setMode('sell');
                setQty(1);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                mode === 'sell' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Sell Goods
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.pageTurn();
                setMode('buy');
                setQty(1);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                mode === 'buy' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Buy Stock
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {FILTER_LABELS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer border ${
                  filter === f.id
                    ? 'bg-[#2a1f12] text-[#f0cf7b] border-[#a87e42]'
                    : 'text-[#bfa989] hover:text-[#f6ecd7] border-transparent'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {stallFluency < 50 && (
          <div className="mx-5 mt-3 px-3 py-2 text-[11px] bg-[#21180e] border border-[#8c6534] text-[#e8cf9d] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span>
              <strong className="text-[#f2cf78]">Language Barrier ({stallLangMeta.name} · {stallFluency}% {stallCompTier.label}):</strong>{' '}
              {stallFluency < 25
                ? 'General wares require 25% fluency. Rations carry a +18% gesture fee, while Language Books are always unlocked at normal price!'
                : 'Halting trade adds +8% misunderstanding fee until 50% fluency. Language Books have no fee.'}
            </span>
            {mode !== 'buy' || filter !== 'books' ? (
              <button
                type="button"
                onClick={() => {
                  sfx.pageTurn();
                  setMode('buy');
                  setFilter('books');
                  setFeedback(null);
                }}
                className="px-2 py-0.5 text-[10px] font-semibold bg-[#362615] hover:bg-[#4a341c] border border-[#c99e52] text-[#f7e2a8] cursor-pointer whitespace-nowrap"
              >
                Browse Study Books
              </button>
            ) : null}
          </div>
        )}

        {feedback && (
          <div
            className={`mx-5 mt-3 px-3 py-2 text-xs border shrink-0 ${
              feedback.ok
                ? 'bg-[#16291c] border-[#437851] text-[#96e3ab]'
                : 'bg-[#2a1211] border-[#82332c] text-[#f2b3ac]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Two-Pane Select & Trade Workbench */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 bg-[#120e0b]">
          {/* Left Selection List */}
          <div className="md:col-span-7 rpg-inset p-2.5 space-y-1.5 max-h-[50vh] overflow-y-auto">
            {mode === 'sell' ? (
              sellableItems.length === 0 &&
              spareWeapons.length === 0 &&
              spareShields.length === 0 &&
              spareArmors.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#9e8969]">
                  No goods matching this category in your pack to place on the counter.
                </div>
              ) : (
                <>
                  {sellableItems.map((it) => {
                    const freshness = it.perishDays ? it.freshness ?? 100 : 100;
                    const quote = quoteItemInSettlement(
                      it.id,
                      settlement,
                      towns,
                      town,
                      weather,
                      character,
                      factionId,
                      freshness
                    );
                    const isSelected = resolvedSell?.kind === 'item' && resolvedSell.itemId === it.id;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => selectSellTarget({ kind: 'item', itemId: it.id })}
                        className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#241b12] border-[#e6c16c]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={24} />}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">
                              {it.name} <span className="text-[#f0cf7b] font-mono-tabular">x{it.count}</span>
                            </div>
                            <div className="text-[11px] text-[#9e8969] font-mono-tabular truncate">
                              <span
                                className={
                                  quote.demandTag === 'Shortage'
                                    ? 'text-[#86d496] font-semibold'
                                    : quote.demandTag === 'Surplus'
                                      ? 'text-[#f0cf7b]'
                                      : 'text-[#d6c8b0]'
                                }
                              >
                                {quote.demandTag}
                              </span>
                              {' · '}Stock {quote.stock}
                              {it.perishDays ? ` · ${Math.round(freshness)}% fresh` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-semibold font-mono-tabular text-[#f0cf7b] shrink-0">
                          {formatCurrency(quote.sellPrice)} <span className="text-[#9e8969] font-normal">ea</span>
                        </div>
                      </button>
                    );
                  })}

                  {spareWeapons.map((w) => {
                    const qMeta = getQualityLabel(w.quality);
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(w, 'weapon') * 0.8));
                    const isSelected = resolvedSell?.kind === 'weapon' && resolvedSell.equipId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => selectSellTarget({ kind: 'weapon', equipId: w.id })}
                        className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#241b12] border-[#e6c16c]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PixelCanvasIcon grid={w.sprite} size={24} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{w.name}</div>
                            <div className="text-[11px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · {w.damage} DMG
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-semibold font-mono-tabular text-[#f0cf7b] shrink-0">
                          {formatCurrency(price)}
                        </div>
                      </button>
                    );
                  })}

                  {spareShields.map((s) => {
                    const qMeta = getQualityLabel(s.quality);
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(s, 'shield') * 0.8));
                    const isSelected = resolvedSell?.kind === 'shield' && resolvedSell.equipId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectSellTarget({ kind: 'shield', equipId: s.id })}
                        className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#241b12] border-[#e6c16c]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PixelCanvasIcon grid={s.sprite} size={24} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{s.name}</div>
                            <div className="text-[11px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · {Math.round(s.blockMitigation * 100)}% Block
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-semibold font-mono-tabular text-[#f0cf7b] shrink-0">
                          {formatCurrency(price)}
                        </div>
                      </button>
                    );
                  })}

                  {spareArmors.map((a) => {
                    const qMeta = getQualityLabel(a.quality);
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(a, 'armor') * 0.8));
                    const isSelected = resolvedSell?.kind === 'armor' && resolvedSell.equipId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => selectSellTarget({ kind: 'armor', equipId: a.id })}
                        className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#241b12] border-[#e6c16c]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PixelCanvasIcon grid={a.sprite} size={24} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{a.name}</div>
                            <div className="text-[11px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · +{a.defense} Def
                            </div>
                          </div>
                        </div>
                        <div className="text-xs font-semibold font-mono-tabular text-[#f0cf7b] shrink-0">
                          {formatCurrency(price)}
                        </div>
                      </button>
                    );
                  })}
                </>
              )
            ) : buyableEntries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#9e8969]">
                No wares stocked in this category right now.
              </div>
            ) : (
              buyableEntries.map((entry) => {
                const isSelected = resolvedBuyId === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectBuyTarget(entry.id)}
                    className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#241b12] border-[#e6c16c]'
                        : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {ITEM_SPRITES[entry.id] && <PixelCanvasIcon grid={ITEM_SPRITES[entry.id]} size={24} />}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f6ecd7] truncate">{entry.name}</div>
                        <div className="text-[11px] text-[#9e8969] font-mono-tabular truncate">
                          {entry.effectiveLock ? (
                            <span className="text-[#f0cf7b] inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              {entry.effectiveLock}
                            </span>
                          ) : (
                            <>
                              Stock {entry.quote.stock} ·{' '}
                              <span
                                className={
                                  entry.quote.demandTag === 'Shortage'
                                    ? 'text-[#ea867e]'
                                    : entry.quote.demandTag === 'Surplus'
                                      ? 'text-[#86d496]'
                                      : 'text-[#d6c8b0]'
                                }
                              >
                                {entry.quote.demandTag}
                              </span>
                              {entry.langTrade.isStudyBypass && (
                                <span className="text-[#86d496]"> · No fluency needed</span>
                              )}
                              {entry.langTrade.surchargePct > 0 && (
                                <span className="text-[#f0a76a]"> · +{entry.langTrade.surchargePct}% lang</span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-semibold font-mono-tabular text-[#f0cf7b] shrink-0">
                      {entry.quote.stock <= 0 ? 'Out' : formatCurrency(entry.unitBuyPrice)}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Merchant Brass Scale & Appraisal Ledger */}
          <div className="md:col-span-5 rpg-inset p-4 flex flex-col justify-between gap-4">
            {mode === 'sell' ? (
              activeSellItem && activeSellQuote ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      {ITEM_SPRITES[activeSellItem.id] && (
                        <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
                          <PixelCanvasIcon grid={ITEM_SPRITES[activeSellItem.id]} size={34} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#f6ecd7]">{activeSellItem.name}</h3>
                        <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                          In Pack: <span className="text-[#f0cf7b]">{activeSellItem.count}</span> · Stall Cap Room:{' '}
                          <span className="text-[#efe5d1]">{activeSellCapacity}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#d6c8b0] leading-relaxed">{activeSellItem.description}</p>

                    <div className="bg-[#17120e] border border-[#3a2d1e] p-3 space-y-1.5 text-xs font-mono-tabular">
                      <div className="flex justify-between">
                        <span className="text-[#bfa989]">Counter Offer</span>
                        <CoinAmount copper={activeSellQuote.sellPrice} />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#bfa989]">Local Demand</span>
                        <span
                          className={
                            activeSellQuote.demandTag === 'Shortage'
                              ? 'text-[#86d496]'
                              : activeSellQuote.demandTag === 'Surplus'
                                ? 'text-[#f0cf7b]'
                                : 'text-[#efe5d1]'
                          }
                        >
                          {activeSellQuote.demandTag}
                          {activeSellQuote.weatherNote ? ` · ${activeSellQuote.weatherNote}` : ''}
                        </span>
                      </div>
                      {activeSellItem.perishDays && (
                        <div className="flex justify-between">
                          <span className="text-[#bfa989]">Freshness</span>
                          <span className={activeSellFreshness < 65 ? 'text-[#f0cf7b]' : 'text-[#86d496]'}>
                            {Math.round(activeSellFreshness)}%
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-[#2d2318] pt-1.5">
                        <span className="text-[#bfa989]">Purse After Sale</span>
                        <span className="text-[#8ce0a3]">
                          <CoinAmount copper={character.gold + (selectedSellBatch?.totalPayout ?? 0)} />
                        </span>
                      </div>
                    </div>

                    {/* Brass Weight Selector */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#bfa989]">
                        <span>Place on Scale</span>
                        <span className="font-mono-tabular text-[#f6ecd7] font-semibold">
                          {clampedSellQty} / {activeSellItem.count}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        {[1, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setQty(Math.min(activeSellItem.count, n))}
                            className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#efe5d1] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            x{n}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setQty(Math.max(1, maxSellBatch?.count ?? activeSellItem.count))}
                          className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#f0cf7b] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Max ({maxSellBatch?.count ?? activeSellItem.count})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setQty((q) => Math.min(Math.max(1, maxSellBatch?.count ?? activeSellItem.count), q + 1))
                          }
                          className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#4a3925] pt-3">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[#bfa989]">Scale Payout</span>
                      <span className="text-sm font-bold text-[#f0cf7b]">
                        <CoinAmount copper={selectedSellBatch?.totalPayout ?? 0} />
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={unfriendly || !selectedSellBatch || selectedSellBatch.count <= 0}
                      onClick={() => {
                        const res = onSellItem(activeSellItem.id, clampedSellQty);
                        setFeedback({ ok: res.ok, text: res.message });
                        if (res.ok) {
                          sfx.coinClink(clampedSellQty > 1);
                          setCounterLine(
                            buildMerchantCounterReaction({
                              event: 'sold',
                              itemName: activeSellItem.name,
                              demandTag: activeSellQuote.demandTag,
                              fluency: stallFluency,
                              count: selectedSellBatch?.count ?? clampedSellQty,
                            })
                          );
                        } else {
                          setCounterLine(
                            buildMerchantCounterReaction({
                              event: 'failed',
                              itemName: activeSellItem.name,
                              fluency: stallFluency,
                              failReason: res.message,
                            })
                          );
                        }
                        setQty(1);
                      }}
                      className="rpg-btn-emerald w-full py-2.5 px-4 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {unfriendly
                        ? 'Refused (Unfriendly)'
                        : !selectedSellBatch || selectedSellBatch.count <= 0
                          ? activeSellCapacity <= 0
                            ? 'Stall Bin Full'
                            : 'Stall Purse Too Low'
                          : `Seal Sale · ${selectedSellBatch.count}x ${activeSellItem.name}`}
                    </button>
                  </div>
                </>
              ) : resolvedSell && resolvedSell.kind !== 'item' ? (
                (() => {
                  const eq =
                    resolvedSell.kind === 'weapon'
                      ? spareWeapons.find((w) => w.id === resolvedSell.equipId)
                      : resolvedSell.kind === 'shield'
                        ? spareShields.find((s) => s.id === resolvedSell.equipId)
                        : spareArmors.find((a) => a.id === resolvedSell.equipId);
                  if (!eq) return null;
                  const price = Math.max(500, Math.round(appraiseEquipmentValue(eq, resolvedSell.kind) * 0.8));
                  const qMeta = getQualityLabel(eq.quality);
                  const canAfford = !unfriendly && settlement.treasuryGold >= price;
                  return (
                    <>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={eq.sprite} size={34} />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#f6ecd7]">{eq.name}</h3>
                            <div className="text-[11px] font-mono-tabular mt-0.5" style={{ color: qMeta.color }}>
                              {qMeta.label} · Appraised Gear
                            </div>
                          </div>
                        </div>
                        <div className="bg-[#17120e] border border-[#3a2d1e] p-3 space-y-1.5 text-xs font-mono-tabular">
                          <div className="flex justify-between">
                            <span className="text-[#bfa989]">Merchant Offer</span>
                            <CoinAmount copper={price} />
                          </div>
                          <div className="flex justify-between border-t border-[#2d2318] pt-1.5">
                            <span className="text-[#bfa989]">Purse After Sale</span>
                            <span className="text-[#8ce0a3]">
                              <CoinAmount copper={character.gold + price} />
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          const res = onSellEquip(resolvedSell.kind as 'weapon' | 'shield' | 'armor', eq.id);
                          setFeedback({ ok: res.ok, text: res.message });
                          if (res.ok) {
                            sfx.coinClink(true);
                            setCounterLine(
                              buildMerchantCounterReaction({
                                event: 'sold',
                                itemName: eq.name,
                                fluency: stallFluency,
                              })
                            );
                          }
                        }}
                        className="rpg-btn-emerald w-full py-2.5 px-4 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {unfriendly ? 'Refused' : canAfford ? `Sell (${formatCurrency(price)})` : 'Stall Purse Too Low'}
                      </button>
                    </>
                  );
                })()
              ) : (
                <div className="text-xs text-[#9e8969] my-auto text-center">
                  Select an item from your pack on the left to appraise and lay on the counter.
                </div>
              )
            ) : activeBuyEntry ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    {ITEM_SPRITES[activeBuyEntry.id] && (
                      <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={ITEM_SPRITES[activeBuyEntry.id]} size={34} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#f6ecd7]">{activeBuyEntry.name}</h3>
                      <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                        Available: <span className="text-[#f0cf7b]">{activeBuyEntry.quote.stock}</span> · In Pack:{' '}
                        <span className="text-[#efe5d1]">
                          {character.inventory.find((i) => i.id === activeBuyEntry.id)?.count ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#d6c8b0] leading-relaxed">{activeBuyEntry.desc}</p>

                  <div className="bg-[#17120e] border border-[#3a2d1e] p-3 space-y-1.5 text-xs font-mono-tabular">
                    <div className="flex justify-between">
                      <span className="text-[#bfa989]">Counter Tag</span>
                      <CoinAmount copper={activeBuyEntry.unitBuyPrice} />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#bfa989]">Local Supply</span>
                      <span>
                        {activeBuyEntry.quote.demandTag}
                        {activeBuyEntry.quote.transportPct > 0 ? ` · +${activeBuyEntry.quote.transportPct}% route` : ''}
                      </span>
                    </div>
                    {activeBuyEntry.langTrade.isStudyBypass && (
                      <div className="text-[#86d496] pt-1">
                        Illustrated book — buy by pointing &amp; coin (no fluency required)
                      </div>
                    )}
                    {!activeBuyEntry.effectiveLock && activeBuyEntry.langTrade.surchargePct > 0 && (
                      <div className="text-[#f0a76a] pt-1">{activeBuyEntry.langTrade.note}</div>
                    )}
                    {activeBuyEntry.effectiveLock && (
                      <div className="text-[#f0cf7b] pt-1">{activeBuyEntry.effectiveLock}</div>
                    )}
                    <div className="flex justify-between border-t border-[#2d2318] pt-1.5">
                      <span className="text-[#bfa989]">Purse Remaining</span>
                      <span className={character.gold >= totalBuyCost ? 'text-[#f0cf7b]' : 'text-[#ea867e]'}>
                        {character.gold >= totalBuyCost
                          ? <CoinAmount copper={character.gold - totalBuyCost} />
                          : `Short ${formatCurrency(totalBuyCost - character.gold)}`}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#bfa989]">
                      <span>Select Quantity</span>
                      <span className="font-mono-tabular text-[#f6ecd7] font-semibold">
                        {clampedBuyQty} / {activeBuyEntry.quote.stock}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      {[1, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setQty(Math.min(Math.max(1, activeBuyEntry.quote.stock), n))}
                          className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#efe5d1] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          x{n}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setQty(Math.max(1, maxBuyAffordable))}
                        className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#f0cf7b] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Max ({maxBuyAffordable})
                      </button>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(Math.max(1, activeBuyEntry.quote.stock), q + 1))}
                        className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[#4a3925] pt-3">
                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className="text-[#bfa989]">Total Cost</span>
                    <span className="text-sm font-bold text-[#f0cf7b]">
                      <CoinAmount copper={totalBuyCost} />
                    </span>
                  </div>
                  {(() => {
                    const repBlocked = activeBuyEntry.isStudy ? rep < -25 : unfriendly;
                    return (
                      <button
                        type="button"
                        disabled={
                          repBlocked ||
                          Boolean(activeBuyEntry.effectiveLock) ||
                          activeBuyEntry.quote.stock < clampedBuyQty ||
                          character.gold < totalBuyCost ||
                          !buyFitsPack
                        }
                        onClick={() => {
                          const res = onBuyItem(activeBuyEntry.id, clampedBuyQty);
                          setFeedback({ ok: res.ok, text: res.message });
                          if (res.ok) {
                            sfx.coinClink(clampedBuyQty > 1);
                            setCounterLine(
                              buildMerchantCounterReaction({
                                event: 'bought',
                                itemName: activeBuyEntry.name,
                                demandTag: activeBuyEntry.quote.demandTag,
                                fluency: stallFluency,
                                isStudyBook: activeBuyEntry.isStudy,
                                count: clampedBuyQty,
                              })
                            );
                          } else {
                            setCounterLine(
                              buildMerchantCounterReaction({
                                event: 'failed',
                                itemName: activeBuyEntry.name,
                                fluency: stallFluency,
                                failReason: res.message,
                              })
                            );
                          }
                          setQty(1);
                        }}
                        className="rpg-btn-gold w-full py-2.5 px-4 text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {repBlocked
                          ? 'Refused (Hostile)'
                          : activeBuyEntry.effectiveLock
                            ? 'Locked'
                            : activeBuyEntry.quote.stock <= 0
                              ? 'Sold Out'
                              : !buyFitsPack
                                ? 'Pack Full'
                                : character.gold < totalBuyCost
                                  ? 'Not Enough Coin'
                                  : `Purchase ${clampedBuyQty}x ${activeBuyEntry.name}`}
                      </button>
                    );
                  })()}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#9e8969] my-auto text-center">
                Select an item from the stall stock on the left to inspect and buy.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
