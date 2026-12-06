import { useEffect, useMemo, useRef, useState } from 'react';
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
  MessageCircle,
  Shuffle,
} from 'lucide-react';
import {
  BackpackId,
  CharacterSave,
  DialoguePromptCategory,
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
  getSeasonForDay,
  isArmorEquipped,
  isWeaponEquipped,
  ITEM_CATALOG,
} from '../engine/catalog';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  getBackpackAccessGate,
  getQualityLabel,
  getTownShortages,
  getTownSurpluses,
  MARKET_ITEM_META,
  quoteItemInSettlement,
  quoteSaleBatch,
} from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import {
  generateDialogue,
  generateNpcGreeting,
  getProfessionTradeCatalog,
  getQuestionDeckForNpc,
  getTeachableRecipesForNpc,
} from '../engine/offlineDM';
import { formatCurrency } from '../engine/currency';
import { PaperDollPortrait, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets } from './MedievalChrome';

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
  const rawSeason = getSeasonForDay(worldContext.day);
  const seasonLabel = rawSeason.charAt(0).toUpperCase() + rawSeason.slice(1);
  const shortageNames = useMemo(
    () =>
      economyContext
        ? getTownShortages(economyContext.settlement, 2).map((s) => ITEM_CATALOG[s.itemId]?.name ?? s.itemId)
        : [],
    [economyContext]
  );
  const surplusNames = useMemo(
    () =>
      economyContext
        ? getTownSurpluses(economyContext.settlement, 2).map((s) => ITEM_CATALOG[s.itemId]?.name ?? s.itemId)
        : [],
    [economyContext]
  );
  const resolvedTownName = npc.townName ?? economyContext?.town.name;

  const baseChatMeta = useMemo(
    () => ({
      npcId: npc.id,
      npcName: npc.name,
      npcRole: npc.roleTitle,
      npcPersona: npc.persona,
      occupation: npc.occupation,
      race: npc.race,
      townName: resolvedTownName,
      isAtTavern,
      isElder: npc.isElder,
      faction: npc.faction,
      factionName: factionMeta.name,
      factionStanding: standing,
      factionRep,
      allegianceFaction: character.allegianceFaction,
      canTrade: npc.canTrade && !discount.hostile && professionCatalog.length > 0,
      canRecruit: npc.canRecruit && !npc.recruited && !discount.hostile,
      playerName,
      playerLevel,
      season: seasonLabel,
      shortages: shortageNames,
      surpluses: surplusNames,
      worldContext,
    }),
    [
      npc.id,
      npc.name,
      npc.roleTitle,
      npc.persona,
      npc.occupation,
      npc.race,
      npc.isElder,
      npc.faction,
      npc.canTrade,
      npc.canRecruit,
      npc.recruited,
      resolvedTownName,
      isAtTavern,
      factionMeta.name,
      standing,
      factionRep,
      character.allegianceFaction,
      discount.hostile,
      professionCatalog.length,
      playerName,
      playerLevel,
      seasonLabel,
      shortageNames,
      surplusNames,
      worldContext,
    ]
  );

  const [initialGreeting] = useState(() => generateNpcGreeting(baseChatMeta));
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      speaker: npc.name,
      text: initialGreeting.text,
      mood: initialGreeting.mood,
    },
  ]);
  const [lastTopic, setLastTopic] = useState<string>(initialGreeting.topicId);
  const [recentReplyIds, setRecentReplyIds] = useState<string[]>([initialGreeting.replyId]);
  const [askedTopics, setAskedTopics] = useState<string[]>([]);
  const [turnCount, setTurnCount] = useState(0);
  const [promptCategory, setPromptCategory] = useState<DialoguePromptCategory>('suggested');
  const [promptShuffle, setPromptShuffle] = useState(0);
  const [input, setInput] = useState('');
  const [tradeFeedback, setTradeFeedback] = useState<string | null>(null);
  const [shopMode, setShopMode] = useState<'buy' | 'sell'>('buy');
  const [pendingQuest, setPendingQuest] = useState<DMDialogueResponse['questOffer']>(null);
  const [pendingTrade, setPendingTrade] = useState<DMDialogueResponse['tradeOffer']>(null);
  const [canJoinNow, setCanJoinNow] = useState(npc.canRecruit && !npc.recruited);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [turns]);

  const activeRiddle = lastTopic.startsWith('riddle:');
  const questionDeck = useMemo(
    () =>
      getQuestionDeckForNpc(
        {
          ...baseChatMeta,
          lastTopic,
          recentReplyIds,
          askedTopics,
          turnCount,
        },
        activeRiddle ? 'suggested' : promptCategory,
        promptShuffle
      ),
    [baseChatMeta, lastTopic, recentReplyIds, askedTopics, turnCount, activeRiddle, promptCategory, promptShuffle]
  );

  const sendMessage = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    setInput('');

    const dm = generateDialogue({
      ...baseChatMeta,
      playerMessage: clean,
      lastTopic,
      recentReplyIds,
      askedTopics,
      turnCount,
    });

    setTurns((prev) => [
      ...prev,
      { speaker: playerName, text: clean },
      { speaker: npc.name, text: dm.reply, mood: dm.mood },
    ]);
    if (dm.topicId) {
      setLastTopic(dm.topicId);
      setAskedTopics((prev) => (prev.includes(dm.topicId!) ? prev : [...prev.slice(-18), dm.topicId!]));
      if (dm.topicId.startsWith('riddle:')) {
        setPromptCategory('suggested');
      }
    }
    if (dm.replyId) {
      setRecentReplyIds((prev) => [...prev.slice(-28), dm.replyId!]);
    }
    setTurnCount((c) => c + 1);
    if (dm.questOffer) setPendingQuest(dm.questOffer);
    if (dm.tradeOffer && !discount.hostile) setPendingTrade(dm.tradeOffer);
    if (dm.willingToJoin && npc.canRecruit && !npc.recruited && !discount.hostile) {
      setCanJoinNow(true);
    }
  };

  const tradeCost = pendingTrade ? Math.max(1, Math.round(pendingTrade.costGold * discount.mult)) : 0;
  const pendingTradeFits = pendingTrade ? canFitItemInPack(character, pendingTrade.giveItemId) : true;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        <PixelCornerRivets size={8} />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3925] pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
              <PaperDollPortrait
                id={npc.id}
                name={npc.name}
                spriteKey={npc.spriteKey}
                occupation={npc.occupation}
                race={npc.race}
                gender={npc.gender}
                guardKind={npc.guardKind}
                isElder={npc.isElder}
                size={40}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f6ecd7] truncate">{npc.name}</h2>
              <p className="text-xs text-[#bfa989] flex flex-wrap items-center gap-1.5">
                {npc.race && (
                  <>
                    <span className="capitalize text-[#efe5d1] font-medium">{npc.race}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{npc.roleTitle}</span>
                {isAtTavern && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#f0cf7b] font-medium">At the Tavern</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={discount.hostile ? 'text-[#ea867e] font-medium' : 'text-[#86d496] font-medium'}>
                  {factionMeta.name}: {standing} ({factionRep})
                </span>
                {discount.mult < 1 && (
                  <span className="text-[#f0cf7b] font-mono-tabular">({discount.label})</span>
                )}
                <span aria-hidden="true">·</span>
                <CoinAmount copper={playerGold} />
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer shrink-0"
            aria-label="Close dialogue"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conversation Log */}
        <div ref={logRef} className="rpg-inset p-3.5 max-h-56 overflow-y-auto space-y-2.5">
          {turns.map((t, i) => (
            <div key={i} className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={t.speaker === playerName ? 'font-semibold text-[#f0cf7b]' : 'font-semibold text-[#f6ecd7]'}>
                  {t.speaker}
                </span>
                {t.mood && <span className="text-[11px] text-[#9e8969]">· {t.mood}</span>}
              </div>
              <p className="text-sm text-[#e5d8bf] leading-relaxed">{t.text}</p>
            </div>
          ))}
        </div>

        {tradeFeedback && (
          <div className="p-2.5 bg-[#16291c] border border-[#437851] text-xs text-[#96e3ab]">
            {tradeFeedback}
          </div>
        )}

        {/* Dynamic Quest / Special Trade Offers */}
        {(pendingQuest || pendingTrade) && (
          <div className="flex flex-wrap gap-2">
            {pendingQuest && (
              <div className="w-full bg-[#1e1526] border border-[#724e91] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#d9b8f5] inline-flex items-center gap-1.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    {pendingQuest.title}
                  </div>
                  <p className="text-xs text-[#d6c8b0] mt-0.5">{pendingQuest.description}</p>
                  <div className="text-[11px] font-mono-tabular text-[#f0cf7b] mt-1">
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
                  className="rpg-btn px-3 py-1.5 bg-[#3e2654] border-[#8b5eb8] text-[#f3e8ff] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Accept Quest
                </button>
              </div>
            )}

            {pendingTrade && (
              <div className="w-full bg-[#1c1610] border border-[#8a683a] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[#efe5d1]">
                  {ITEM_SPRITES[pendingTrade.giveItemId] && (
                    <PixelCanvasIcon grid={ITEM_SPRITES[pendingTrade.giveItemId]} size={24} />
                  )}
                  <div>
                    <span className="font-semibold text-[#f0cf7b]">{pendingTrade.label}</span> —{' '}
                    {pendingTrade.giveCount}x {ITEM_CATALOG[pendingTrade.giveItemId]?.name ?? pendingTrade.giveItemId} for{' '}
                    <CoinAmount copper={tradeCost} />
                    {discount.mult < 1 && (
                      <span className="ml-1.5 text-[11px] text-[#86d496]">(Faction Discount)</span>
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
                  className="rpg-btn-gold px-3 py-1.5 text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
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
          <div className="rpg-inset p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f6ecd7]">
                <ShoppingBag className="w-4 h-4 text-[#f0cf7b]" />
                <span className="capitalize">
                  {npc.occupation ?? npc.faction} Wares
                </span>
                {economyContext && (
                  <span className="text-[11px] font-normal text-[#bfa989] font-mono-tabular">
                    · {SPEC_LABELS[economyContext.settlement.specialization]} · Treasury{' '}
                    <CoinAmount copper={economyContext.settlement.treasuryGold} /> · Routes{' '}
                    <span className="text-[#86d496]">{economyContext.settlement.roadScore.toFixed(2)}x</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {discount.hostile && (
                  <span className="text-[11px] text-[#ea867e] font-semibold mr-1">Refused</span>
                )}
                <button
                  type="button"
                  onClick={() => setShopMode('buy')}
                  className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    shopMode === 'buy' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
                  }`}
                >
                  Buy Stock
                </button>
                <button
                  type="button"
                  onClick={() => setShopMode('sell')}
                  className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    shopMode === 'sell' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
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
                      className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {ITEM_SPRITES[entry.id] ? (
                          <PixelCanvasIcon grid={ITEM_SPRITES[entry.id]} size={24} />
                        ) : (
                          <Backpack className="w-5 h-5 text-[#f0cf7b] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f6ecd7] truncate">
                            {entry.label}{' '}
                            {!isPack && count > 1 && (
                              <span className="text-[#f0cf7b] font-mono-tabular">x{count}</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#9e8969] truncate">
                            {lockReason ? (
                              <span className="text-[#f0cf7b] inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" />
                                {lockReason}
                              </span>
                            ) : quote ? (
                              <span className="font-mono-tabular">
                                Stock {quote.stock} ·{' '}
                                <span
                                  className={
                                    quote.demandTag === 'Shortage'
                                      ? 'text-[#ea867e]'
                                      : quote.demandTag === 'Surplus'
                                        ? 'text-[#86d496]'
                                        : 'text-[#d6c8b0]'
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
                        className={`px-2.5 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 ${
                          isEquippedPack
                            ? 'bg-[#16291c] text-[#96e3ab] border border-[#437851] cursor-default'
                            : alreadyOwnedPack
                              ? 'bg-[#1b1612] text-[#9e8969] border border-[#3a2d1e] cursor-default'
                              : 'rpg-btn-gold cursor-pointer disabled:cursor-not-allowed'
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
                        className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={22} />}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">
                              {it.name} <span className="text-[#f0cf7b] font-mono-tabular">x{it.count}</span>
                            </div>
                            <div className="text-[10px] text-[#9e8969] font-mono-tabular">
                              Pays {formatCurrency(unitSell)} ea ·{' '}
                              <span
                                className={
                                  quote?.demandTag === 'Shortage'
                                    ? 'text-[#86d496]'
                                    : quote?.demandTag === 'Surplus'
                                      ? 'text-[#f0cf7b]'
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
                            className="rpg-btn-emerald px-2 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
                              className="rpg-btn px-2 py-1 text-[11px] font-semibold font-mono-tabular text-[#f0cf7b] whitespace-nowrap shrink-0 cursor-pointer"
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
                        className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={w.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{w.name}</div>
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
                          className="rpg-btn-emerald px-2.5 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
                        className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={s.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{s.name}</div>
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
                          className="rpg-btn-emerald px-2.5 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
                        className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelCanvasIcon grid={a.sprite} size={22} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f6ecd7] truncate">{a.name}</div>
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
                          className="rpg-btn-emerald px-2.5 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
          <div className="rpg-inset p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f6ecd7]">
              <BookOpen className="w-4 h-4 text-[#f0cf7b]" />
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
                    className="bg-[#17120e] border border-[#3a2d1e] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f6ecd7]">{bp.name}</div>
                      <div className="text-[11px] text-[#bfa989]">{bp.description}</div>
                      {!learned && !repMet && (
                        <div className="text-[10px] text-[#f0cf7b] font-mono-tabular mt-0.5">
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
                      className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 font-mono-tabular ${
                        learned
                          ? 'bg-[#16291c] text-[#96e3ab] border border-[#437851] cursor-default'
                          : 'rpg-btn-gold cursor-pointer disabled:cursor-not-allowed'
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
          <div className="rpg-inset p-3 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#f6ecd7]">
              <BookOpen className="w-4 h-4 text-[#86d496]" />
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
                    className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {ITEM_SPRITES[recipe.outputId] && (
                        <PixelCanvasIcon grid={ITEM_SPRITES[recipe.outputId]} size={22} />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f6ecd7] truncate">{title}</div>
                        <div className="text-[10px] text-[#9e8969] truncate">{hint}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        const res = onLearnRecipe(recipe.id, finalCost);
                        setTradeFeedback(res.message);
                      }}
                      className="rpg-btn-emerald px-2.5 py-1 text-[11px] font-semibold font-mono-tabular whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
            className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#f0cf7b]" />
            Ask for Quest
          </button>
          {(npc.isElder || npc.occupation === 'elder') && onOpenMessenger && (
            <button
              type="button"
              onClick={onOpenMessenger}
              className="rpg-btn px-2.5 py-1.5 border-[#4a7ba8] text-xs text-[#a8d4ff] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Feather className="w-3.5 h-3.5 text-[#9fc7f0]" />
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
              className="rpg-btn-emerald px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
              className="rpg-btn-crimson px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <HeartPulse className="w-3.5 h-3.5 text-[#f2b3ac]" />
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
              className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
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
              className="rpg-btn px-2.5 py-1.5 text-xs text-[#f0cf7b] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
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
                className={`px-2.5 py-1.5 border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  npc.factionId === 'ashen_order'
                    ? 'bg-[#281938] hover:bg-[#35224a] border-[#7f54ab] text-[#e8d6ff]'
                    : 'rpg-btn text-[#f0cf7b] border-[#8a683a]'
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
              className="rpg-btn-emerald px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {discount.hostile ? 'Standing Too Low to Recruit' : 'Recruit to Stronghold'}
            </button>
          )}
        </div>

        {/* Offline Conversation Topics & Rotating Question Deck */}
        <div className="rpg-inset p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#bfa989] inline-flex items-center gap-1 mr-1">
                <MessageCircle className="w-3.5 h-3.5 text-[#f0cf7b]" />
                {activeRiddle ? 'Answer Riddle:' : 'Ask:'}
              </span>
              {!activeRiddle &&
                !discount.hostile &&
                (
                  [
                    ['suggested', 'Suggested'],
                    ['world', 'World & Beasts'],
                    ['craft', 'Craft & Trade'],
                    ['personal', 'Tales & Personal'],
                  ] as const
                ).map(([catKey, catLabel]) => (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setPromptCategory(catKey)}
                    className={`px-2 py-0.5 text-[11px] font-semibold cursor-pointer border ${
                      promptCategory === catKey
                        ? 'bg-[#2a1f12] border-[#a88246] text-[#f0cf7b]'
                        : 'bg-transparent border-transparent text-[#9e8969] hover:text-[#efe5d1]'
                    }`}
                  >
                    {catLabel}
                  </button>
                ))}
            </div>
            {!activeRiddle && !discount.hostile && (
              <button
                type="button"
                onClick={() => setPromptShuffle((s) => s + 1)}
                className="rpg-btn px-2 py-0.5 text-[11px] text-[#f0cf7b] inline-flex items-center gap-1 cursor-pointer"
                title="Show more questions"
              >
                <Shuffle className="w-3 h-3" />
                More Questions
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {questionDeck.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => sendMessage(opt.text)}
                className={`px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                  activeRiddle
                    ? 'rpg-btn border-[#a88246] text-[#f6ecd7] hover:text-[#f0cf7b]'
                    : 'rpg-btn text-[#e5d8bf] hover:text-[#f6ecd7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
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
            placeholder={
              activeRiddle
                ? 'Type your riddle guess or click an answer above...'
                : `Ask ${npc.name.split(' ')[0]} about rumors, beasts, provinces, crafting, riddles...`
            }
            className="flex-1 bg-[#17120e] border border-[#4a3925] px-3 py-2 text-sm text-[#f6ecd7] placeholder-[#826f55] focus:outline-none focus:border-[#c49a58]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="rpg-btn-gold px-4 py-2 text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            Speak
          </button>
        </form>
      </div>
    </div>
  );
}
