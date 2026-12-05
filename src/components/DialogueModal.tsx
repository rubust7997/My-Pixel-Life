import { useState } from 'react';
import {
  X,
  Send,
  Sparkles,
  UserPlus,
  Coins,
  ScrollText,
  Shield,
  ShoppingBag,
  Backpack,
  BookOpen,
  BedDouble,
  HeartPulse,
  Lock,
  Feather,
} from 'lucide-react';
import {
  BackpackId,
  CharacterSave,
  DMDialogueResponse,
  FactionId,
  Quest,
  SettlementEconomy,
  TownInfo,
  TownSpecialization,
  WeatherType,
  WorldNPC,
} from '../types/game';
import {
  BACKPACK_DEFS,
  canFitItemInPack,
  FACTION_META,
  getFactionDiscount,
  getFactionStanding,
  isArmorEquipped,
  isWeaponEquipped,
  ITEM_CATALOG,
} from '../engine/catalog';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  getBackpackAccessGate,
  getQualityLabel,
  MARKET_ITEM_META,
  quoteItemInSettlement,
  quoteSaleBatch,
} from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { generateDialogue, getProfessionTradeCatalog, getTeachableRecipesForNpc } from '../engine/offlineDM';
import { formatCurrency } from '../engine/currency';
import { pickTavernGreeting } from '../engine/tavernSocial';
import { PaperDollPortrait, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';

const SPEC_LABELS: Record<TownSpecialization, string> = {
  hearth_trade: 'Frontier Trade Post',
  mining_forge: 'Mining & Forge Hub',
  agrarian_mill: 'Agrarian & Mill Hub',
  marsh_apothecary: 'Marsh Apothecary',
};

interface DialogueModalProps {
  npc: WorldNPC;
  character: CharacterSave;
  factionRep: number;
  playerName: string;
  playerLevel: number;
  playerGold: number;
  worldContext: {
    day: number;
    phase: string;
    weather: string;
    biome: string;
    structures: number;
    colonists: number;
    kills: number;
  };
  economyContext?: {
    town: TownInfo;
    settlement: SettlementEconomy;
    towns: TownInfo[];
    weather: WeatherType;
  } | null;
  innInfo?: {
    available: boolean;
    cost: number;
    townName: string;
    lockedReason: string | null;
  };
  doctorInfo?: {
    available: boolean;
    cost: number;
    needsCare: boolean;
    lockedReason: string | null;
  };
  onAcceptQuest: (quest: Quest) => void;
  onExecuteTrade: (itemId: string, count: number, costGold: number) => boolean;
  onBuyBackpack: (backpackId: BackpackId, costGold: number) => boolean;
  onVendorBuyItem?: (itemId: string, count: number) => { ok: boolean; message: string };
  onVendorSellItem?: (itemId: string, count: number) => { ok: boolean; message: string };
  onVendorSellEquip?: (kind: 'weapon' | 'shield' | 'armor', equipId: string) => { ok: boolean; message: string };
  onStudyBlueprint?: (blueprintId: string) => { ok: boolean; message: string };
  onLearnRecipe?: (recipeId: string, costGold: number) => { ok: boolean; message: string };
  onRestAtInn?: () => { ok: boolean; message: string };
  onTreatAtDoctor?: () => { ok: boolean; message: string };
  onDonateFaction?: (factionId: FactionId, goldCost: number, repGain: number) => boolean;
  onPledgeAllegiance?: (factionId: FactionId) => void;
  onRecruit: (npcId: string) => void;
  onOpenMessenger?: () => void;
  onClose: () => void;
}

interface ChatTurn {
  speaker: string;
  text: string;
  mood?: string;
}

export function DialogueModal({
  npc,
  character,
  factionRep,
  playerName,
  playerLevel,
  playerGold,
  worldContext,
  economyContext,
  innInfo,
  doctorInfo,
  onAcceptQuest,
  onExecuteTrade,
  onBuyBackpack,
  onVendorBuyItem,
  onVendorSellItem,
  onVendorSellEquip,
  onStudyBlueprint,
  onLearnRecipe,
  onRestAtInn,
  onTreatAtDoctor,
  onDonateFaction,
  onPledgeAllegiance,
  onRecruit,
  onOpenMessenger,
  onClose,
}: DialogueModalProps) {
  const factionMeta = FACTION_META[npc.factionId] ?? FACTION_META.hearthwardens;
  const standing = getFactionStanding(factionRep);
  const discount = getFactionDiscount(factionRep);
  const professionCatalog = npc.canTrade ? getProfessionTradeCatalog(npc) : [];
  const ownedPacks = character.ownedBackpacks ?? ['satchel'];
  const knownBlueprints = character.knownBlueprints ?? [];
  const teachableRecipes = getTeachableRecipesForNpc(npc, character);
  const teacherBlueprints = Object.values(BLUEPRINT_DEFS).filter(
    (bp) =>
      bp.teacherOccupation === npc.occupation ||
      (npc.occupation === 'elder' && bp.id === 'bp_siege_masonry')
  );

  const isAtTavern = npc.schedulePhase === 'tavern' && !discount.hostile && npc.faction !== 'patron';
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      speaker: npc.name,
      text: discount.hostile
        ? `Keep your distance, outsider. Your standing with ${factionMeta.name} is poor—earn our trust or offer tribute before asking favors.`
        : npc.faction === 'patron'
          ? 'The ember flickers, child of another world. What burdens your spirit before the dark closes in?'
          : isAtTavern
            ? pickTavernGreeting(npc.name)
            : professionCatalog.length > 0
              ? `Well met under ${factionMeta.shortName} banners. My ${npc.occupation ?? 'trade'} wares are open to you, or we can speak of the frontier.`
              : 'Keep your lantern low. What brings you out past the palisades?',
      mood: discount.hostile ? 'Guarded' : isAtTavern ? 'Merry' : 'Watchful',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tradeFeedback, setTradeFeedback] = useState<string | null>(null);
  const [shopMode, setShopMode] = useState<'buy' | 'sell'>('buy');
  const [pendingQuest, setPendingQuest] = useState<DMDialogueResponse['questOffer']>(null);
  const [pendingTrade, setPendingTrade] = useState<DMDialogueResponse['tradeOffer']>(null);
  const [canJoinNow, setCanJoinNow] = useState(npc.canRecruit && !npc.recruited);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;
    setErrorMsg(null);
    setTurns((prev) => [...prev, { speaker: playerName, text: textToSend }]);
    setInput('');
    setLoading(true);

    try {
      const dm = generateDialogue({
        npcName: npc.name,
        npcRole: npc.roleTitle,
        npcPersona: npc.persona,
        occupation: npc.occupation,
        faction: npc.faction,
        factionName: factionMeta.name,
        factionStanding: standing,
        factionRep,
        canTrade: npc.canTrade && !discount.hostile && professionCatalog.length > 0,
        canRecruit: npc.canRecruit && !npc.recruited && !discount.hostile,
        playerName,
        playerLevel,
        playerMessage: textToSend,
        worldContext,
      });
      setTurns((prev) => [...prev, { speaker: npc.name, text: dm.reply, mood: dm.mood }]);
      if (dm.questOffer) setPendingQuest(dm.questOffer);
      if (dm.tradeOffer && !discount.hostile) setPendingTrade(dm.tradeOffer);
      if (dm.willingToJoin && npc.canRecruit && !npc.recruited && !discount.hostile) {
        setCanJoinNow(true);
      }
    } catch {
      setErrorMsg('The Dungeon Master could not respond.');
    } finally {
      setLoading(false);
    }
  };

  const tradeCost = pendingTrade ? Math.max(1, Math.round(pendingTrade.costGold * discount.mult)) : 0;
  const pendingTradeFits = pendingTrade ? canFitItemInPack(character, pendingTrade.giveItemId) : true;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3b2a] pb-3">
          <div className="flex items-center gap-3">
            <div className="rpg-slot w-12 h-12 flex items-center justify-center">
              <PaperDollPortrait
                id={npc.id}
                name={npc.name}
                spriteKey={npc.spriteKey}
                occupation={npc.occupation}
                race={npc.race}
                guardKind={npc.guardKind}
                isElder={npc.isElder}
                size={40}
              />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5efe4]">{npc.name}</h2>
              <p className="text-xs text-[#9fa4b5] flex flex-wrap items-center gap-1.5">
                {npc.race && (
                  <>
                    <span className="capitalize text-[#d4cfc4] font-medium">{npc.race}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{npc.roleTitle}</span>
                {isAtTavern && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300 font-medium">At the Tavern</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={discount.hostile ? 'text-red-400 font-medium' : 'text-emerald-300 font-medium'}>
                  {factionMeta.name}: {standing} ({factionRep})
                </span>
                {discount.mult < 1 && (
                  <span className="text-amber-300 font-mono-tabular">({discount.label})</span>
                )}
                <span aria-hidden="true">·</span>
                <CoinAmount copper={playerGold} />
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conversation Log */}
        <div className="bg-[#0b0d12] border border-[#232838] rounded-lg p-3.5 max-h-48 overflow-y-auto space-y-2.5">
          {turns.map((t, i) => (
            <div key={i} className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={t.speaker === playerName ? 'font-semibold text-amber-300' : 'font-semibold text-[#f5efe4]'}>
                  {t.speaker}
                </span>
                {t.mood && <span className="text-[11px] text-[#7c8296]">· {t.mood}</span>}
              </div>
              <p className="text-sm text-[#d4cfc4] leading-relaxed">{t.text}</p>
            </div>
          ))}
          {loading && <div className="text-xs text-amber-300/80">Consulting the Dungeon Master...</div>}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/60 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {tradeFeedback && (
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-xs text-emerald-200">
            {tradeFeedback}
          </div>
        )}

        {/* Dynamic Quest / Special Trade Offers */}
        {(pendingQuest || pendingTrade) && (
          <div className="flex flex-wrap gap-2">
            {pendingQuest && (
              <div className="w-full bg-[#161b26] border border-purple-500/40 rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-purple-200 inline-flex items-center gap-1.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    {pendingQuest.title}
                  </div>
                  <p className="text-xs text-[#b8b3a8] mt-0.5">{pendingQuest.description}</p>
                  <div className="text-[11px] font-mono-tabular text-amber-300 mt-1">
                    Reward: <CoinAmount copper={pendingQuest.rewardGold} /> · {pendingQuest.rewardXp} XP · +15 {factionMeta.shortName} Rep
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAcceptQuest({
                      id: `q_dm_${Date.now().toString(36)}`,
                      giverName: npc.name,
                      title: pendingQuest.title,
                      description: pendingQuest.description,
                      objectiveType: pendingQuest.objectiveType,
                      targetKey: pendingQuest.targetKey,
                      targetCount: pendingQuest.targetCount,
                      progress: 0,
                      rewardGold: pendingQuest.rewardGold,
                      rewardXp: pendingQuest.rewardXp,
                      rewardRep: { faction: npc.factionId, amount: 15 },
                      completed: false,
                      claimed: false,
                    });
                    setPendingQuest(null);
                  }}
                  className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Accept Quest
                </button>
              </div>
            )}

            {pendingTrade && (
              <div className="w-full bg-[#161b26] border border-amber-500/40 rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[#e5e1d8]">
                  {ITEM_SPRITES[pendingTrade.giveItemId] && (
                    <PixelCanvasIcon grid={ITEM_SPRITES[pendingTrade.giveItemId]} size={24} />
                  )}
                  <div>
                    <span className="font-semibold text-amber-300">{pendingTrade.label}</span> —{' '}
                    {pendingTrade.giveCount}x {ITEM_CATALOG[pendingTrade.giveItemId]?.name ?? pendingTrade.giveItemId} for{' '}
                    <CoinAmount copper={tradeCost} />
                    {discount.mult < 1 && (
                      <span className="ml-1.5 text-[11px] text-emerald-300">(Faction Discount)</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={discount.hostile || playerGold < tradeCost || !pendingTradeFits}
                  onClick={() => {
                    if (onExecuteTrade(pendingTrade.giveItemId, pendingTrade.giveCount, tradeCost)) {
                      setTradeFeedback(`Purchased ${pendingTrade.giveCount}x ${pendingTrade.label} for ${formatCurrency(tradeCost)}.`);
                      setPendingTrade(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-[#232836] disabled:text-[#666d80] text-[#0d0f14] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Coins className="w-3.5 h-3.5" />
                  {discount.hostile ? 'Refused' : !pendingTradeFits ? 'Pack Full' : `Buy (${formatCurrency(tradeCost)})`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Profession-Locked Settlement Market (Buy & Sell) */}
        {npc.canTrade && professionCatalog.length > 0 && (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe4]">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span className="capitalize">
                  {npc.occupation ?? npc.faction} Wares
                </span>
                {economyContext && (
                  <span className="text-[11px] font-normal text-[#9fa4b5] font-mono-tabular">
                    · {SPEC_LABELS[economyContext.settlement.specialization]} · Treasury{' '}
                    <CoinAmount copper={economyContext.settlement.treasuryGold} /> · Routes{' '}
                    <span className="text-emerald-300">{economyContext.settlement.roadScore.toFixed(2)}x</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {discount.hostile && (
                  <span className="text-[11px] text-red-400 font-semibold mr-1">Refused</span>
                )}
                <button
                  type="button"
                  onClick={() => setShopMode('buy')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    shopMode === 'buy'
                      ? 'bg-amber-500 text-[#0d0f14]'
                      : 'bg-[#171b27] text-[#9fa4b5] hover:text-[#e5e1d8]'
                  }`}
                >
                  Buy Stock
                </button>
                <button
                  type="button"
                  onClick={() => setShopMode('sell')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    shopMode === 'sell'
                      ? 'bg-amber-500 text-[#0d0f14]'
                      : 'bg-[#171b27] text-[#9fa4b5] hover:text-[#e5e1d8]'
                  }`}
                >
                  Sell Goods
                </button>
              </div>
            </div>

            {shopMode === 'buy' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {professionCatalog.map((entry) => {
                  const isPack = entry.kind === 'backpack' && entry.backpackId;
                  const quote =
                    !isPack && economyContext
                      ? quoteItemInSettlement(
                          entry.id,
                          economyContext.settlement,
                          economyContext.towns,
                          economyContext.town,
                          economyContext.weather,
                          character,
                          npc.factionId
                        )
                      : null;
                  const availableStock = quote ? quote.stock : 99;
                  const count = quote ? Math.max(1, Math.min(entry.defaultCount, availableStock)) : entry.defaultCount;
                  const unitCost = quote
                    ? quote.buyPrice
                    : Math.max(1, Math.round(entry.baseCost * (discount.hostile ? 1 : discount.mult)));
                  const cost = unitCost * count;

                  const packLock =
                    isPack && entry.backpackId ? getBackpackAccessGate(entry.backpackId, character) : null;
                  const lockReason = packLock ?? quote?.lockedReason ?? null;
                  const outOfStock = !isPack && availableStock <= 0;
                  const alreadyOwnedPack = isPack && entry.backpackId ? ownedPacks.includes(entry.backpackId) : false;
                  const isEquippedPack = isPack && character.equippedBackpackId === entry.backpackId;
                  const fitsPack = isPack ? true : canFitItemInPack(character, entry.id);
                  const canAfford = playerGold >= cost;
                  const disabled =
                    discount.hostile ||
                    Boolean(lockReason) ||
                    outOfStock ||
                    alreadyOwnedPack ||
                    !canAfford ||
                    !fitsPack;

                  return (
                    <div
                      key={entry.id}
                      className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {ITEM_SPRITES[entry.id] ? (
                          <PixelCanvasIcon grid={ITEM_SPRITES[entry.id]} size={24} />
                        ) : (
                          <Backpack className="w-5 h-5 text-amber-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5efe4] truncate">
                            {entry.label}{' '}
                            {!isPack && count > 1 && (
                              <span className="text-amber-300 font-mono-tabular">x{count}</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#8d93a6] truncate">
                            {lockReason ? (
                              <span className="text-amber-300 inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                {lockReason}
                              </span>
                            ) : quote ? (
                              <span className="font-mono-tabular">
                                Stock {quote.stock} ·{' '}
                                <span
                                  className={
                                    quote.demandTag === 'Shortage'
                                      ? 'text-red-400'
                                      : quote.demandTag === 'Surplus'
                                        ? 'text-emerald-300'
                                        : 'text-[#b8b3a8]'
                                  }
                                >
                                  {quote.demandTag}
                                </span>
                                {quote.transportPct > 0 ? ` · +${quote.transportPct}% route` : ''}
                                {quote.weatherNote ? ` · ${quote.weatherNote}` : ''}
                              </span>
                            ) : (
                              entry.summary ??
                              (isPack && entry.backpackId ? BACKPACK_DEFS[entry.backpackId].description : '')
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (isPack && entry.backpackId) {
                            if (onBuyBackpack(entry.backpackId, cost)) {
                              setTradeFeedback(`Purchased & equipped ${entry.label} for ${formatCurrency(cost)}!`);
                            }
                          } else if (onVendorBuyItem) {
                            const res = onVendorBuyItem(entry.id, count);
                            setTradeFeedback(res.message);
                          } else if (onExecuteTrade(entry.id, count, cost)) {
                            setTradeFeedback(`Purchased ${count}x ${entry.label} for ${formatCurrency(cost)}.`);
                          }
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 ${
                          isEquippedPack
                            ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50 cursor-default'
                            : alreadyOwnedPack
                              ? 'bg-[#1a1e29] text-[#7c8296] cursor-default'
                              : disabled
                                ? 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                                : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                        }`}
                      >
                        {isEquippedPack
                          ? 'Equipped'
                          : alreadyOwnedPack
                            ? 'Owned'
                            : lockReason
                              ? 'Locked'
                              : outOfStock
                                ? 'Sold Out'
                                : !fitsPack
                                  ? 'Pack Full'
                                  : formatCurrency(cost)}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {character.inventory
                  .filter((it) => it.count > 0 && it.id !== 'gold_coin')
                  .map((it) => {
                    const quote = economyContext
                      ? quoteItemInSettlement(
                          it.id,
                          economyContext.settlement,
                          economyContext.towns,
                          economyContext.town,
                          economyContext.weather,
                          character,
                          npc.factionId,
                          it.perishDays ? it.freshness ?? 100 : 100
                        )
                      : null;
                    const rawBase = MARKET_ITEM_META[it.id]?.baseValue ?? 4;
                    const copperBase = rawBase < 100 ? rawBase * 100 : rawBase;
                    const unitSell = quote
                      ? quote.sellPrice
                      : Math.max(50, Math.round(copperBase * 0.5));
                    const treasury = economyContext?.settlement.treasuryGold ?? 250000;
                    const bulkOffer = economyContext
                      ? quoteSaleBatch(
                          it.id,
                          it.count,
                          economyContext.settlement,
                          economyContext.towns,
                          economyContext.town,
                          economyContext.weather,
                          character,
                          npc.factionId,
                          it.perishDays ? it.freshness ?? 100 : 100
                        )
                      : null;
                    const canBuyOne =
                      !discount.hostile &&
                      (bulkOffer ? bulkOffer.count > 0 : treasury >= unitSell);
                    const bulkCount =
                      bulkOffer?.count ?? Math.min(it.count, Math.floor(treasury / Math.max(1, unitSell)));
                    const bulkPayout =
                      bulkOffer?.totalPayout ?? bulkCount * unitSell;

                    return (
                      <div
                        key={it.id}
                        className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={22} />}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">
                              {it.name} <span className="text-amber-300 font-mono-tabular">x{it.count}</span>
                            </div>
                            <div className="text-[10px] text-[#8d93a6] font-mono-tabular">
                              Pays {formatCurrency(unitSell)} ea ·{' '}
                              <span
                                className={
                                  quote?.demandTag === 'Shortage'
                                    ? 'text-emerald-300'
                                    : quote?.demandTag === 'Surplus'
                                      ? 'text-amber-300'
                                      : ''
                                }
                              >
                                {quote?.demandTag ?? 'Standard'} Demand
                              </span>
                              {it.perishDays && ` · ${Math.round(it.freshness ?? 100)}% fresh`}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!canBuyOne || !onVendorSellItem}
                            onClick={() => {
                              if (!onVendorSellItem) return;
                              const res = onVendorSellItem(it.id, 1);
                              setTradeFeedback(res.message);
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-semibold font-mono-tabular ${
                              canBuyOne && onVendorSellItem
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                            }`}
                          >
                            +1 ({formatCurrency(unitSell)})
                          </button>
                          {it.count > 1 && bulkCount > 1 && onVendorSellItem && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = onVendorSellItem(it.id, bulkCount);
                                setTradeFeedback(res.message);
                              }}
                              className="px-2 py-1 rounded bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-[11px] font-semibold font-mono-tabular text-amber-300 cursor-pointer"
                            >
                              x{bulkCount} ({formatCurrency(bulkPayout)})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                {/* Non-equipped Weapons, Shields & Armor Appraisal */}
                {character.weapons
                  .filter((w) => !isWeaponEquipped(character, w.id))
                  .map((w) => {
                    const qMeta = getQualityLabel(w.quality);
                    const specMult =
                      npc.occupation === 'blacksmith'
                        ? 0.92
                        : economyContext?.settlement.specialization === 'mining_forge'
                          ? 0.85
                          : 0.78;
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(w, 'weapon') * specMult));
                    const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                    return (
                      <div
                        key={w.id}
                        className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={w.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">{w.name}</div>
                            <div className="text-[10px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · {w.damage} DMG
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAffordTown || !onVendorSellEquip}
                          onClick={() => {
                            if (!onVendorSellEquip) return;
                            const res = onVendorSellEquip('weapon', w.id);
                            setTradeFeedback(res.message);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 ${
                            canAffordTown && onVendorSellEquip
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                          }`}
                        >
                          Sell ({formatCurrency(price)})
                        </button>
                      </div>
                    );
                  })}

                {character.shields
                  .filter((s) => s.id !== character.equippedShieldId)
                  .map((s) => {
                    const qMeta = getQualityLabel(s.quality);
                    const specMult =
                      npc.occupation === 'blacksmith'
                        ? 0.92
                        : economyContext?.settlement.specialization === 'mining_forge'
                          ? 0.85
                          : 0.78;
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(s, 'shield') * specMult));
                    const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                    return (
                      <div
                        key={s.id}
                        className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={s.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">{s.name}</div>
                            <div className="text-[10px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · {Math.round(s.blockMitigation * 100)}% Block
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAffordTown || !onVendorSellEquip}
                          onClick={() => {
                            if (!onVendorSellEquip) return;
                            const res = onVendorSellEquip('shield', s.id);
                            setTradeFeedback(res.message);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 ${
                            canAffordTown && onVendorSellEquip
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                          }`}
                        >
                          Sell ({formatCurrency(price)})
                        </button>
                      </div>
                    );
                  })}

                {character.armors
                  .filter((a) => !isArmorEquipped(character, a.id))
                  .map((a) => {
                    const qMeta = getQualityLabel(a.quality);
                    const specMult =
                      npc.occupation === 'blacksmith'
                        ? 0.92
                        : economyContext?.settlement.specialization === 'mining_forge'
                          ? 0.85
                          : 0.78;
                    const price = Math.max(500, Math.round(appraiseEquipmentValue(a, 'armor') * specMult));
                    const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                    return (
                      <div
                        key={a.id}
                        className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={a.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">{a.name}</div>
                            <div className="text-[10px] font-mono-tabular" style={{ color: qMeta.color }}>
                              {qMeta.label} · +{a.defense} Def
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAffordTown || !onVendorSellEquip}
                          onClick={() => {
                            if (!onVendorSellEquip) return;
                            const res = onVendorSellEquip('armor', a.id);
                            setTradeFeedback(res.message);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 ${
                            canAffordTown && onVendorSellEquip
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                          }`}
                        >
                          Sell ({formatCurrency(price)})
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* Craft Blueprint Study */}
        {teacherBlueprints.length > 0 && onStudyBlueprint && (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe4]">
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Guild Blueprints &amp; Mentorship</span>
            </div>
            <div className="space-y-1.5">
              {teacherBlueprints.map((bp) => {
                const learned = knownBlueprints.includes(bp.id);
                const bpRep = character.factions[bp.requiredFaction] ?? 0;
                const repMet = bpRep >= bp.requiredRep;
                const canLearn = !learned && repMet && playerGold >= bp.studyGold;
                return (
                  <div
                    key={bp.id}
                    className="bg-[#121621] border border-[#272e40] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f5efe4]">{bp.name}</div>
                      <div className="text-[11px] text-[#9fa4b5]">{bp.description}</div>
                      {!learned && !repMet && (
                        <div className="text-[10px] text-amber-300 font-mono-tabular mt-0.5">
                          Requires {bp.requiredRep} {FACTION_META[bp.requiredFaction].shortName} Rep (have {bpRep})
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canLearn}
                      onClick={() => {
                        const res = onStudyBlueprint(bp.id);
                        setTradeFeedback(res.message);
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-semibold shrink-0 font-mono-tabular ${
                        learned
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50 cursor-default'
                          : canLearn
                            ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                            : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                      }`}
                    >
                      {learned ? 'Learned' : `Study (${formatCurrency(bp.studyGold)})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Apprenticeship & Trade Recipe Instruction */}
        {teachableRecipes.length > 0 && onLearnRecipe && (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe4]">
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Apprenticeship &amp; Trade Recipes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {teachableRecipes.map(({ recipe, costGold, hint }) => {
                const out = ITEM_CATALOG[recipe.outputId];
                const title = recipe.outputArmor?.name ?? out?.name ?? recipe.outputId;
                const finalCost = Math.max(1, Math.round(costGold * (discount.hostile ? 1 : discount.mult)));
                const canAfford = !discount.hostile && playerGold >= finalCost;
                return (
                  <div
                    key={recipe.id}
                    className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {ITEM_SPRITES[recipe.outputId] && (
                        <PixelCanvasIcon grid={ITEM_SPRITES[recipe.outputId]} size={22} />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">{title}</div>
                        <div className="text-[10px] text-[#8d93a6] truncate">{hint}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        const res = onLearnRecipe(recipe.id, finalCost);
                        setTradeFeedback(res.message);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 ${
                        canAfford
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                      }`}
                    >
                      Learn ({formatCurrency(finalCost)})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Prompts, Inn Lodging, Tribute & Recruitment */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => sendMessage('What task or quest do you have for me?')}
            className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] border border-[#2e3547] text-xs text-[#d4cfc4] inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            Ask for Quest
          </button>
          {(npc.isElder || npc.occupation === 'elder') && onOpenMessenger && (
            <button
              type="button"
              onClick={onOpenMessenger}
              className="px-2.5 py-1.5 rounded bg-[#162030] hover:bg-[#1f2d42] border border-sky-600/50 text-xs text-sky-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Feather className="w-3.5 h-3.5 text-sky-300" />
              Courier Ravens &amp; Supply Caravans
            </button>
          )}
          {innInfo?.available && onRestAtInn && (
            <button
              type="button"
              disabled={Boolean(innInfo.lockedReason) || playerGold < innInfo.cost}
              onClick={() => {
                const res = onRestAtInn();
                setTradeFeedback(res.message);
              }}
              className="px-2.5 py-1.5 rounded bg-teal-900/50 hover:bg-teal-800/60 disabled:opacity-50 border border-teal-600/50 text-xs text-teal-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <BedDouble className="w-3.5 h-3.5" />
              {innInfo.lockedReason ? innInfo.lockedReason : `Rest at Inn Until Dawn (${formatCurrency(innInfo.cost)})`}
            </button>
          )}
          {doctorInfo?.available && onTreatAtDoctor && (
            <button
              type="button"
              disabled={Boolean(doctorInfo.lockedReason) || !doctorInfo.needsCare || playerGold < doctorInfo.cost}
              onClick={() => {
                const res = onTreatAtDoctor();
                setTradeFeedback(res.message);
              }}
              className="px-2.5 py-1.5 rounded bg-rose-900/50 hover:bg-rose-800/60 disabled:opacity-50 border border-rose-500/50 text-xs text-rose-100 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <HeartPulse className="w-3.5 h-3.5 text-rose-300" />
              {doctorInfo.lockedReason
                ? doctorInfo.lockedReason
                : !doctorInfo.needsCare
                  ? 'Already Hale & Warm'
                  : `Chirurgeon Care — Full Heal (${formatCurrency(doctorInfo.cost)})`}
            </button>
          )}
          {npc.canTrade && professionCatalog.length > 0 && (
            <button
              type="button"
              disabled={discount.hostile}
              onClick={() => sendMessage('Show me what supplies you have for trade.')}
              className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] disabled:opacity-50 border border-[#2e3547] text-xs text-[#d4cfc4] cursor-pointer disabled:cursor-not-allowed"
            >
              {discount.hostile ? 'Trade Refused (Low Rep)' : 'Request Special Stock'}
            </button>
          )}
          {onDonateFaction && (
            <button
              type="button"
              disabled={playerGold < 1500}
              onClick={() => {
                if (onDonateFaction(npc.factionId, 1500, 10)) {
                  setTurns((prev) => [
                    ...prev,
                    {
                      speaker: npc.name,
                      text: `Your ${formatCurrency(1500)} contribution to ${factionMeta.name} is well received.`,
                      mood: 'Appreciative',
                    },
                  ]);
                }
              }}
              className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] disabled:opacity-50 border border-[#2e3547] text-xs text-amber-300 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <Shield className="w-3 h-3" />
              Gift {formatCurrency(1500)} (+10 Rep)
            </button>
          )}
          {onPledgeAllegiance &&
            (npc.factionId === 'ashen_order' || npc.isElder || npc.faction === 'guild') &&
            character.allegianceFaction !== npc.factionId && (
              <button
                type="button"
                disabled={discount.hostile}
                onClick={() => {
                  onPledgeAllegiance(npc.factionId);
                  setTurns((prev) => [
                    ...prev,
                    {
                      speaker: npc.name,
                      text:
                        npc.factionId === 'ashen_order'
                          ? 'The pact is sealed in ash and bone. Our risen sentries will pass you by in peace.'
                          : `Welcome under the ${factionMeta.name} banner, ${playerName}.`,
                      mood: 'Solemn',
                    },
                  ]);
                }}
                className={`px-2.5 py-1.5 rounded border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  npc.factionId === 'ashen_order'
                    ? 'bg-purple-950/60 hover:bg-purple-900/70 border-purple-500/50 text-purple-200'
                    : 'bg-amber-950/50 hover:bg-amber-900/60 border-amber-500/50 text-amber-200'
                }`}
              >
                <Shield className="w-3 h-3" />
                {npc.factionId === 'ashen_order' ? 'Join Ashen Coven' : `Pledge to ${factionMeta.shortName}`}
              </button>
            )}
          {canJoinNow && (
            <button
              type="button"
              disabled={discount.hostile}
              onClick={() => {
                onRecruit(npc.id);
                onClose();
              }}
              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#232836] disabled:text-[#666d80] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {discount.hostile ? 'Standing Too Low to Recruit' : 'Recruit to Stronghold'}
            </button>
          )}
        </div>

        {/* Custom Message Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Speak to ${npc.name.split(' ')[0]}...`}
            className="flex-1 bg-[#0b0d12] border border-[#303647] rounded-lg px-3 py-2 text-sm text-[#f5efe4] focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#232836] text-[#0d0f14] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Speak
          </button>
        </form>
      </div>
    </div>
  );
}
