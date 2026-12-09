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
  Heart,
  Gift,
  Swords,
  Baby,
  Smile,
  Crown,
  History,
  MapPin,
} from 'lucide-react';
import {
  AdoptionPendingState,
  BackpackId,
  CharacterGender,
  CharacterSave,
  DialoguePromptCategory,
  DMDialogueResponse,
  FactionId,
  FamilyChild,
  LanguageId,
  MountId,
  NpcRelationship,
  PregnancyState,
  Quest,
  SettlementEconomy,
  SettlementLawRecord,
  ThreefoldEndingId,
  TownInfo,
  TownSpecialization,
  WeatherType,
  WorldConsequences,
  WorldMount,
  WorldNPC,
} from '../types/game';
import {
  areRacesBiologicallyCompatible,
  clampAffinity,
  clampRomance,
  computeRelationStatus,
  MAX_FAMILY_CHILDREN,
  RELATION_STATUS_META,
  SocialActionId,
  SocialExecutionResult,
} from '../engine/npcRelations';
import { FACTION_DETAILS, getConsequenceProfile } from '../engine/isekaiSaga';
import {
  buildFirstMeetingGreeting,
  evaluateNpcRecognition,
  formatBalanceShiftTags,
  getIntroductionOptions,
  isNpcIntroduced,
  NpcQuestOfferResult,
} from '../engine/questConsequences';
import {
  BACKPACK_DEFS,
  canFitItemInPack,
  FACTION_META,
  getFactionDiscount,
  getFactionStanding,
  getGuildRankLabel,
  getSeasonForDay,
  isArmorEquipped,
  isWeaponEquipped,
  ITEM_CATALOG,
  MOUNTS,
} from '../engine/catalog';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  getBackpackAccessGate,
  getMountAccessGate,
  getQualityLabel,
  getTownShortages,
  getTownSurpluses,
  MARKET_ITEM_META,
  quoteItemInSettlement,
  quoteSaleBatch,
} from '../engine/economy';
import { ITEM_SPRITES, NAMED_SPRITES } from '../engine/pixelArt';
import { sfx } from '../engine/audio';
import { getVoicePitchForSpeaker } from '../engine/merchantDialogue';
import {
  generateDialogue,
  generateNpcGreeting,
  getProfessionTradeCatalog,
  getQuestionDeckForNpc,
  getTeachableRecipesForNpc,
} from '../engine/offlineDM';
import {
  getComprehensionTier,
  getFluencyGainForInteraction,
  getLanguageStudyItemMeta,
  getLanguageTradeModifier,
  getNpcSpokenLanguage,
  getPracticeFluencyGain,
  isLanguageStudyItem,
  LANGUAGE_META,
  normalizeLanguageMap,
  translateCompactSpeech,
  translateTextForLanguageFluency,
} from '../engine/languages';
import { formatCurrency } from '../engine/currency';
import { TILE_SIZE } from '../engine/worldGen';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets } from './MedievalChrome';
import { HdPortraitStage, SceneTopBar } from './HdPortraitStage';

const SPEC_LABELS: Record<TownSpecialization, string> = {
  hearth_trade: 'Frontier Trade Post',
  mining_forge: 'Mining & Forge Hub',
  agrarian_mill: 'Agrarian & Mill Hub',
  marsh_apothecary: 'Marsh Apothecary',
};

const MOUNT_STOCK: { id: Exclude<MountId, 'none'>; desc: string }[] = [
  {
    id: 'ashwood_steed',
    desc: 'Sure-footed frontier gelding bred for long patrols along mist-choked roads.',
  },
  {
    id: 'warhorse',
    desc: 'Barded destrier clad in riveted iron plates. Absorbs blows when charging the horde.',
  },
  {
    id: 'shadow_worg',
    desc: 'Tamed Gloomwood dire-worg. Swift over marsh and stone with keen night instincts.',
  },
];

type DialogueTabId = 'converse' | 'wares' | 'bonds' | 'services' | 'duel_declare';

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
  worldMounts?: WorldMount[];
  playerPos?: { x: number; y: number };
  onBuyMount?: (mountId: Exclude<MountId, 'none'>) => boolean;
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
  relationship?: NpcRelationship;
  spouseNpcId?: string | null;
  childrenList?: FamilyChild[];
  homeStatus?: { hasHouse: boolean; hasBed: boolean };
  pregnancy?: PregnancyState | null;
  pendingAdoption?: AdoptionPendingState | null;
  playerHpPct?: number;
  townPeerNames?: Array<{
    id: string;
    name: string;
    roleTitle: string;
    occupation?: WorldNPC['occupation'];
    gender?: CharacterGender;
  }>;
  relationsMap?: Record<string, NpcRelationship>;
  onSocialAction?: (npcId: string, action: SocialActionId) => SocialExecutionResult | null;
  onGiveGift?: (npcId: string, itemId: string) => {
    ok: boolean;
    reply: string;
    mood: string;
    affinityDelta: number;
    romanceDelta: number;
    newStatus: string;
  };
  onDialogueDelta?: (npc: WorldNPC, affinityDelta: number, romanceDelta: number) => void;
  onDuelStarted?: () => void;
  onIntimacyStarted?: () => void;
  onPracticeLanguage?: (langId: LanguageId, delta: number, sourceLabel?: string) => { newFluency: number; gained: number };
  onStudyLanguageBook?: (itemId: string) => {
    ok: boolean;
    message: string;
    languageId?: LanguageId;
    newFluency?: number;
    gained?: number;
    chargesAdded?: number;
    totalCharges?: number;
  };
  onPracticeNpcLanguage?: () => {
    languageId: LanguageId;
    newFluency: number;
    gained: number;
    usedStudyCharge: boolean;
    remainingCharges: number;
  };
  playerTitle?: string;
  threefoldEnding?: ThreefoldEndingId | null;
  consequences?: WorldConsequences;
  animalDualFavor?: { kingdom: number; monster: number };
  lawRecord?: SettlementLawRecord;
  activeQuests?: Quest[];
  npcQuestOffer?: NpcQuestOfferResult;
  onIntroduce?: (style: 'polite' | 'humble' | 'bold' | 'guarded') => {
    ok: boolean;
    reply: string;
    mood: string;
    affinityDelta: number;
    balanceTags: string[];
    recognitionBadge: string;
    relationship: NpcRelationship;
  };
  onAcceptNpcQuest?: (quest: Quest) => { ok: boolean; message: string };
  onClaimNpcQuest?: (questId: string, choiceId?: string) => {
    ok: boolean;
    message: string;
    epilogueLine?: string;
    impactSummary?: string;
    npcAffinityDelta?: number;
  };
  onClose: () => void;
}

interface ChatTurn {
  speaker: string;
  text: string;
  mood?: string;
}

function getLocationHeading(npc: WorldNPC, townName?: string, biome?: string): string {
  const place = townName ?? biome ?? 'Frontier Road';
  if (npc.faction === 'patron') return 'Ember Sanctum';
  if (npc.occupation === 'blacksmith') return `${place} · Smithy`;
  if (npc.occupation === 'tavernkeeper' || npc.occupation === 'brewer' || npc.schedulePhase === 'tavern') {
    return `${place} · Tavern Hearth`;
  }
  if (npc.occupation === 'doctor') return `${place} · Apothecary`;
  if (npc.occupation === 'stablemaster' || npc.faction === 'stablemaster') return `${place} · Stables`;
  if (npc.occupation === 'merchant' || npc.occupation === 'butcher') return `${place} · Market Counter`;
  if (npc.isElder || npc.occupation === 'elder' || npc.faction === 'guild') return `${place} · Hall`;
  return place;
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
  worldMounts = [],
  playerPos = { x: 0, y: 0 },
  onBuyMount,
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
  relationship,
  spouseNpcId,
  childrenList = [],
  homeStatus,
  pregnancy = null,
  pendingAdoption = null,
  playerHpPct,
  townPeerNames = [],
  relationsMap = {},
  onSocialAction,
  onGiveGift,
  onDialogueDelta,
  onDuelStarted,
  onIntimacyStarted,
  onPracticeLanguage,
  onStudyLanguageBook,
  onPracticeNpcLanguage,
  playerTitle,
  threefoldEnding = null,
  consequences,
  animalDualFavor,
  lawRecord,
  activeQuests = [],
  npcQuestOffer,
  onIntroduce,
  onAcceptNpcQuest,
  onClaimNpcQuest,
  onClose,
}: DialogueModalProps) {
  const factionMeta = FACTION_META[npc.factionId] ?? FACTION_META.hearthwardens;
  const standing = getFactionStanding(factionRep);
  const discount = getFactionDiscount(factionRep);
  const professionCatalog = npc.canTrade ? getProfessionTradeCatalog(npc) : [];
  const isStablemaster = npc.faction === 'stablemaster' || npc.occupation === 'stablemaster';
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
  const locationHeading = getLocationHeading(npc, resolvedTownName, worldContext.biome);

  const [relState, setRelState] = useState<NpcRelationship>(
    () =>
      relationship ?? {
        npcId: npc.id,
        npcName: npc.name,
        occupation: npc.occupation,
        townName: resolvedTownName,
        affinity: 0,
        romance: 0,
        status: 'stranger',
        married: spouseNpcId === npc.id,
        duelsWon: 0,
        duelsLost: 0,
        chatsToday: 0,
        giftsToday: 0,
        lastInteractionDay: worldContext.day,
        introduced: npc.faction === 'patron',
        rememberedDeeds: [],
        questsCompletedForNpc: 0,
      }
  );

  const introduced = isNpcIntroduced(npc, relState);
  const recognition = useMemo(
    () =>
      evaluateNpcRecognition({
        npc: { ...npc, townName: resolvedTownName },
        character,
        consequences,
        lawRecord,
        day: worldContext.day,
      }),
    [npc, resolvedTownName, character, consequences, lawRecord, worldContext.day]
  );
  const introOptions = useMemo(
    () =>
      getIntroductionOptions({
        playerName,
        playerRace: character.race,
        playerGender: character.gender ?? 'male',
        playerTitle,
        recognition,
      }),
    [playerName, character.race, character.gender, playerTitle, recognition]
  );
  const displayNpcName = introduced
    ? npc.name
    : recognition.recognizedOnSight && recognition.isFamous
      ? npc.name
      : `Unknown ${npc.roleTitle}`;

  const npcActiveQuests = useMemo(
    () => activeQuests.filter((q) => !q.claimed && q.giverNpcId === npc.id),
    [activeQuests, npc.id]
  );
  const npcReadyQuest = npcActiveQuests.find((q) => q.completed);
  const npcInProgressQuest = npcActiveQuests.find((q) => !q.completed);

  const [activeTab, setActiveTab] = useState<DialogueTabId>(() =>
    npcReadyQuest ? 'services' : 'converse'
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [giftPickerOpen, setGiftPickerOpen] = useState(false);
  const [localLanguages, setLocalLanguages] = useState<Record<LanguageId, number>>(() =>
    normalizeLanguageMap(character.race, character.languages)
  );
  const [practiceUses, setPracticeUses] = useState(0);

  useEffect(() => {
    setPracticeUses(0);
  }, [character.id, npc.id]);

  useEffect(() => {
    setLocalLanguages(normalizeLanguageMap(character.race, character.languages));
  }, [character.id, character.race, character.languages]);

  const spokenLangId = getNpcSpokenLanguage(npc);
  const spokenLangMeta = LANGUAGE_META[spokenLangId];
  const currentFluency = localLanguages[spokenLangId] ?? (npc.faction === 'patron' ? 10 : 100);
  const compTier = getComprehensionTier(currentFluency);
  const [localStudyCharges, setLocalStudyCharges] = useState<number>(
    () => Math.max(0, Math.min(3, character.languageStudyCharges?.[spokenLangId] ?? 0))
  );

  useEffect(() => {
    setLocalStudyCharges(Math.max(0, Math.min(3, character.languageStudyCharges?.[spokenLangId] ?? 0)));
  }, [character.languageStudyCharges, spokenLangId, npc.id]);

  const matchingStudyBooks = useMemo(
    () =>
      character.inventory
        .filter((it) => {
          if (it.count <= 0) return false;
          const m = getLanguageStudyItemMeta(it.id);
          return m?.languageId === spokenLangId;
        })
        .map((it) => ({ item: it, meta: getLanguageStudyItemMeta(it.id)! })),
    [character.inventory, spokenLangId]
  );

  const childrenNames = useMemo(() => childrenList.map((c) => c.name), [childrenList]);

  const baseChatMeta = useMemo(
    () => ({
      npcId: npc.id,
      npcName: npc.name,
      npcRole: npc.roleTitle,
      npcPersona: npc.persona,
      npcGender: npc.gender,
      occupation: npc.occupation,
      race: npc.race,
      townName: resolvedTownName,
      isAtTavern,
      isElder: npc.isElder,
      npcSchedulePhase: npc.schedulePhase,
      faction: npc.faction,
      factionId: npc.factionId,
      factionName: factionMeta.name,
      factionStanding: standing,
      factionRep,
      allegianceFaction: character.allegianceFaction,
      canTrade: npc.canTrade && !discount.hostile && relState.affinity > -35 && professionCatalog.length > 0,
      canRecruit: npc.canRecruit && !npc.recruited && !discount.hostile && relState.affinity > -35,
      playerName,
      playerGender: character.gender ?? 'male',
      playerRace: character.race,
      playerTitle,
      playerClass: character.specializedClass ?? undefined,
      playerLanguages: localLanguages,
      playerHpPct,
      playerLevel,
      season: seasonLabel,
      shortages: shortageNames,
      surpluses: surplusNames,
      relation: relState,
      isSpouse: relState.married || spouseNpcId === npc.id,
      childrenNames,
      townPeerNames,
      relationsMap,
      threefoldEnding,
      consequences,
      animalDualFavor: animalDualFavor ?? character.animalDualFavor,
      worldContext,
    }),
    [
      npc.id,
      npc.name,
      npc.roleTitle,
      npc.persona,
      npc.gender,
      npc.occupation,
      npc.race,
      npc.isElder,
      npc.schedulePhase,
      npc.faction,
      npc.factionId,
      npc.canTrade,
      npc.canRecruit,
      npc.recruited,
      resolvedTownName,
      isAtTavern,
      factionMeta.name,
      standing,
      factionRep,
      character.allegianceFaction,
      character.gender,
      character.race,
      character.specializedClass,
      character.animalDualFavor,
      localLanguages,
      playerHpPct,
      discount.hostile,
      relState,
      spouseNpcId,
      childrenNames,
      townPeerNames,
      relationsMap,
      professionCatalog.length,
      playerName,
      playerTitle,
      playerLevel,
      seasonLabel,
      shortageNames,
      surplusNames,
      threefoldEnding,
      consequences,
      animalDualFavor,
      worldContext,
    ]
  );

  const [initialGreeting] = useState(() => {
    const base = generateNpcGreeting(baseChatMeta);
    if (!isNpcIntroduced(npc, relationship)) {
      const firstMeet = buildFirstMeetingGreeting({
        npc: { ...npc, townName: resolvedTownName },
        playerName,
        playerRace: character.race,
        playerGender: character.gender ?? 'male',
        recognition,
      });
      const translatedFirst =
        currentFluency < 85
          ? translateTextForLanguageFluency(firstMeet.text, spokenLangId, currentFluency, {
              isPatron: npc.faction === 'patron',
              speakerName: npc.name,
            }).text
          : firstMeet.text;
      return {
        ...base,
        text: translatedFirst,
        mood: firstMeet.mood,
      };
    }
    return base;
  });

  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      speaker: isNpcIntroduced(npc, relationship) || (recognition.recognizedOnSight && recognition.isFamous)
        ? npc.name
        : `Unknown ${npc.roleTitle}`,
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

  // Latest NPC turn drives the center visual-novel speech box & portrait mood
  const latestNpcTurnIndex = useMemo(() => {
    for (let i = turns.length - 1; i >= 0; i--) {
      if (turns[i].speaker !== playerName) return i;
    }
    return turns.length - 1;
  }, [turns, playerName]);

  const activeStageTurn = turns[Math.max(0, latestNpcTurnIndex)] ?? turns[turns.length - 1];
  const latestPlayerPrompt =
    latestNpcTurnIndex > 0 && turns[latestNpcTurnIndex - 1]?.speaker === playerName
      ? turns[latestNpcTurnIndex - 1].text
      : null;

  const [revealedChars, setRevealedChars] = useState<number>(() => activeStageTurn?.text.length ?? 0);
  const voicePitch = useMemo(
    () =>
      getVoicePitchForSpeaker({
        speakerName: npc.name,
        gender: npc.gender,
        race: npc.race,
        occupation: npc.occupation,
        isPatron: npc.faction === 'patron',
      }),
    [npc.name, npc.gender, npc.race, npc.occupation, npc.faction]
  );

  const stageFullText = activeStageTurn?.text ?? '';
  const stageTurnKey = `${latestNpcTurnIndex}:${stageFullText}`;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || turns.length <= 1) {
      setRevealedChars(stageFullText.length);
      return;
    }
    setRevealedChars(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= stageFullText.length) {
        setRevealedChars(stageFullText.length);
        window.clearInterval(timer);
      } else {
        setRevealedChars(idx);
        sfx.voiceBlip(voicePitch);
      }
    }, 22);
    return () => window.clearInterval(timer);
  }, [stageTurnKey, stageFullText.length, turns.length, voicePitch]);

  const isTyping = revealedChars < stageFullText.length;
  const finishTypewriter = () => setRevealedChars(stageFullText.length);

  useEffect(() => {
    if (historyOpen && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [turns, historyOpen]);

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

  const isPatron = npc.faction === 'patron';
  const languageLockedForIntro = !introduced && !isPatron && currentFluency < 25;

  const hasWaresTab =
    isStablemaster ||
    (npc.canTrade && professionCatalog.length > 0) ||
    teacherBlueprints.length > 0 ||
    teachableRecipes.length > 0;

  const openWaresThroughSpeech = () => {
    sfx.pageTurn();
    const askLine = isStablemaster ? 'Let me inspect the mounts in your stables.' : 'Show me your wares.';
    const replyRaw = discount.hostile
      ? `My counter stays shut to those out of favor with ${factionMeta.name}.`
      : currentFluency < 25 && !isPatron
        ? `Take a phrasebook if you need my words—only rations and study books pass without the ${spokenLangMeta.shortName} tongue.`
        : isStablemaster
          ? 'Step beside the paddock rail. Every steed here is hale, shod, and ready for the road.'
          : 'Lay your coin on the counter and inspect the ledger—every price reflects today’s roads and shortages.';
    const replyText =
      currentFluency < 85 && !isPatron
        ? translateTextForLanguageFluency(replyRaw, spokenLangId, currentFluency, {
            isPatron,
            speakerName: npc.name,
          }).text
        : replyRaw;
    setTurns((prev) => [
      ...prev,
      { speaker: playerName, text: askLine },
      { speaker: displayNpcName, text: replyText, mood: discount.hostile ? 'angry' : 'welcoming' },
    ]);
    setActiveTab('wares');
  };

  const openDuelDeclarationThroughSpeech = () => {
    sfx.voiceBlip(voicePitch);
    const playerChallenge = introduced
      ? `${npc.name.split(' ')[0]}, draw your steel—I challenge you to an Honor Duel!`
      : 'Step onto the stones and test your blade against mine!';
    const rawTaunt = discount.hostile
      ? 'You dare bare steel here?! So be it—draw, and see whose banner still stands!'
      : 'An honor bout? You have fire in your eyes! Very well—no killing blows, first to yield loses!';
    const replyText =
      currentFluency < 85 && !isPatron
        ? translateTextForLanguageFluency(rawTaunt, spokenLangId, currentFluency, {
            isPatron,
            speakerName: npc.name,
          }).text
        : rawTaunt;
    setTurns((prev) => [
      ...prev,
      { speaker: playerName, text: playerChallenge },
      { speaker: displayNpcName, text: replyText, mood: 'fierce' },
    ]);
    setActiveTab('duel_declare');
  };

  const sendMessage = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();

    // Natural anime RPG spoken commands route seamlessly into encounter states!
    if (
      hasWaresTab &&
      (lower.includes('show me your wares') || lower.includes('see your wares') || lower.includes('show stables') || lower.includes('buy something'))
    ) {
      setInput('');
      openWaresThroughSpeech();
      return;
    }
    if (!isPatron && introduced && onSocialAction && (lower === 'duel' || lower.includes('challenge you to a duel') || lower.includes('honor duel'))) {
      setInput('');
      openDuelDeclarationThroughSpeech();
      return;
    }

    setInput('');
    if (activeTab !== 'converse') setActiveTab('converse');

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
      { speaker: displayNpcName, text: dm.reply, mood: dm.mood },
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
    if (dm.relationshipDelta && (dm.relationshipDelta.affinity !== 0 || dm.relationshipDelta.romance !== 0)) {
      onDialogueDelta?.(npc, dm.relationshipDelta.affinity, dm.relationshipDelta.romance);
      setRelState((prev) => {
        const nextAff = clampAffinity(prev.affinity + dm.relationshipDelta!.affinity);
        const nextRom = clampRomance(prev.romance + dm.relationshipDelta!.romance);
        return {
          ...prev,
          affinity: nextAff,
          romance: nextRom,
          status: computeRelationStatus(nextAff, nextRom, prev.married),
        };
      });
    }
    if (dm.questOffer) setPendingQuest(dm.questOffer);
    if (dm.tradeOffer && !discount.hostile) setPendingTrade(dm.tradeOffer);
    if (dm.willingToJoin && npc.canRecruit && !npc.recruited && !discount.hostile) {
      setCanJoinNow(true);
    }
    if (currentFluency < 100 && onPracticeLanguage) {
      const gain = getFluencyGainForInteraction(currentFluency, 'chat');
      if (gain > 0) {
        const res = onPracticeLanguage(spokenLangId, gain, `${npc.name} conversation`);
        setLocalLanguages((prev) => ({ ...prev, [spokenLangId]: res.newFluency }));
      }
    }
  };

  const triggerSocial = (action: SocialActionId, actionLabel: string) => {
    if (!onSocialAction) return;
    const res = onSocialAction(npc.id, action);
    if (!res) return;
    sfx.voiceBlip(voicePitch);
    setTurns((prev) => [
      ...prev,
      { speaker: playerName, text: actionLabel },
      { speaker: displayNpcName, text: res.reply, mood: res.mood },
    ]);
    setRelState((prev) => {
      const nextAff = clampAffinity(prev.affinity + res.affinityDelta);
      const nextRom = clampRomance(prev.romance + res.romanceDelta);
      const nextMarried = action === 'marry' && res.ok ? true : action === 'break_up' ? false : prev.married;
      return {
        ...prev,
        affinity: nextAff,
        romance: action === 'break_up' ? 0 : nextRom,
        married: nextMarried,
        status: res.newStatus,
      };
    });
    if (res.triggerDuel) {
      setTimeout(() => {
        onDuelStarted?.();
        onClose();
      }, 280);
    } else if (res.triggerIntimacy) {
      setTimeout(() => {
        onIntimacyStarted?.();
        onClose();
      }, 280);
    }
  };

  const handleGiftItem = (itemId: string, itemName: string) => {
    if (!onGiveGift) return;
    const res = onGiveGift(npc.id, itemId);
    sfx.waxStamp();
    setTurns((prev) => [
      ...prev,
      { speaker: playerName, text: `Please accept this ${itemName}.` },
      { speaker: displayNpcName, text: res.reply, mood: res.mood },
    ]);
    if (res.ok) {
      setRelState((prev) => {
        const nextAff = clampAffinity(prev.affinity + res.affinityDelta);
        const nextRom = clampRomance(prev.romance + res.romanceDelta);
        return {
          ...prev,
          affinity: nextAff,
          romance: nextRom,
          giftsToday: prev.giftsToday + 1,
          status: computeRelationStatus(nextAff, nextRom, prev.married),
        };
      });
      setGiftPickerOpen(false);
    } else {
      setTradeFeedback(res.reply);
    }
  };

  const runLanguagePractice = () => {
    sfx.voiceBlip(voicePitch);
    if (onPracticeNpcLanguage) {
      const res = onPracticeNpcLanguage();
      setLocalLanguages((prev) => ({ ...prev, [spokenLangId]: res.newFluency }));
      setLocalStudyCharges(res.remainingCharges);
      setPracticeUses((u) => u + 1);
      setTurns((prev) => [
        ...prev,
        {
          speaker: playerName,
          text: res.usedStudyCharge
            ? `[Rehearsed ${spokenLangMeta.name} book phrases]`
            : `[Mimicked ${spokenLangMeta.name} words slowly]`,
        },
        {
          speaker: displayNpcName,
          text: res.usedStudyCharge
            ? `${npc.name.split(' ')[0]} nods impressed as your study notes click into spoken rhythm (+${res.gained}% Prepared boost → ${res.newFluency}%).`
            : `${npc.name.split(' ')[0]} slows down and repeats clear ${spokenLangMeta.shortName} words for you (+${res.gained}% → ${res.newFluency}%).`,
          mood: res.usedStudyCharge ? 'warm' : 'neutral',
        },
      ]);
    } else if (onPracticeLanguage) {
      const gain = getFluencyGainForInteraction(currentFluency, 'practice');
      const res = onPracticeLanguage(spokenLangId, gain, `practicing with ${npc.name}`);
      setLocalLanguages((prev) => ({ ...prev, [spokenLangId]: res.newFluency }));
      setPracticeUses((u) => u + 1);
      setTurns((prev) => [
        ...prev,
        { speaker: playerName, text: `[Practiced ${spokenLangMeta.name} words]` },
        {
          speaker: displayNpcName,
          text: `${npc.name.split(' ')[0]} repeats clear ${spokenLangMeta.shortName} words for you (+${res.gained}% → ${res.newFluency}%).`,
          mood: 'warm',
        },
      ]);
    }
  };

  const relMeta = RELATION_STATUS_META[relState.status];
  const affinityPct = Math.round(((relState.affinity + 100) / 200) * 100);
  const giftableItems = character.inventory.filter((it) => it.count > 0 && it.id !== 'gold_coin');
  const bioCompat = useMemo(
    () => areRacesBiologicallyCompatible(character.race, npc.race ?? 'human'),
    [character.race, npc.race]
  );
  const conseqProfile = useMemo(
    () => getConsequenceProfile(consequences, character.factions, threefoldEnding),
    [consequences, character.factions, threefoldEnding]
  );
  const canMarry =
    !isPatron &&
    bioCompat.canMarry &&
    !relState.married &&
    (relState.status === 'betrothed' || (relState.affinity >= 60 && relState.romance >= 70));
  const canPropose =
    !isPatron &&
    bioCompat.canMarry &&
    !relState.married &&
    relState.affinity >= 45 &&
    relState.romance >= 50 &&
    relState.status !== 'betrothed';
  const canHaveChildren = relState.married && childrenList.length < MAX_FAMILY_CHILDREN;

  const tradeCost = pendingTrade ? Math.max(1, Math.round(pendingTrade.costGold * discount.mult)) : 0;
  const pendingTradeFits = pendingTrade ? canFitItemInPack(character, pendingTrade.giveItemId) : true;
  const hasQuestAlert = Boolean(npcReadyQuest || (introduced && npcQuestOffer?.available && npcQuestOffer.quest) || pendingQuest);
  const ownedMounts = worldMounts.filter((m) => m.ownerId === character.id);
  const stageMood = activeTab === 'duel_declare' ? 'fierce' : activeStageTurn?.mood;

  return (
    <div className="fixed inset-0 z-50 bg-black/84 flex items-center justify-center p-2 sm:p-4">
      <div className="rpg-panel relative max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={10} tone="gold" />

        {/* Slim DS-Style Top Context Bar: Day / Location / Time & Weather */}
        <SceneTopBar
          day={worldContext.day}
          season={seasonLabel}
          locationName={locationHeading}
          phase={worldContext.phase}
          weather={worldContext.weather}
        />

        {/* Scrollable Visual-Novel Encounter Stage */}
        <div className="overflow-y-auto flex-1 min-h-0 flex flex-col">
          {/* HD Bust-Up NPC Portrait + Animated Location Backdrop */}
          <HdPortraitStage
            npc={{
              id: npc.id,
              name: displayNpcName,
              spriteKey: npc.spriteKey,
              occupation: npc.occupation,
              faction: npc.faction,
              factionId: npc.factionId,
              race: npc.race,
              gender: npc.gender,
              guardKind: npc.guardKind,
              isElder: npc.isElder,
              roleTitle: `${npc.race ? `${npc.race.charAt(0).toUpperCase()}${npc.race.slice(1)} · ` : ''}${npc.roleTitle}`,
            }}
            moodText={stageMood}
            speaking={isTyping}
            phase={worldContext.phase}
            weather={worldContext.weather}
            biome={worldContext.biome}
            heightClassName={activeTab === 'wares' ? 'h-[195px] sm:h-[225px]' : 'h-[225px] sm:h-[265px]'}
            nameplateRight={
              <div className="text-right font-mono-tabular text-[11px] space-y-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-end gap-2">
                  <span style={{ color: compTier.color }} className="font-semibold">
                    {spokenLangMeta.shortName} {currentFluency}%
                  </span>
                  <span className="text-[#6b5334]" aria-hidden="true">|</span>
                  <span style={{ color: relMeta.color }} className="font-semibold">
                    {relMeta.label} ({relState.affinity >= 0 ? `+${relState.affinity}` : relState.affinity})
                  </span>
                  <span className="text-[#6b5334]" aria-hidden="true">|</span>
                  <span className="text-[#f0cf7b]">
                    <CoinAmount copper={playerGold} />
                  </span>
                </div>
                <div className="text-[10px] text-[#ccb896]">
                  {factionMeta.shortName}: {standing} ({factionRep}) · {getGuildRankLabel(character.guildPoints ?? 0)} Lv.{playerLevel}
                </div>
              </div>
            }
          >
            {/* Top-right compact Transcript & Close Controls inside Stage Corner */}
            <div className="absolute top-2.5 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sfx.pageTurn();
                  setHistoryOpen((v) => !v);
                }}
                className={`rpg-btn px-2 py-1 text-[11px] font-mono-tabular inline-flex items-center gap-1 cursor-pointer ${
                  historyOpen ? 'border-[#cfa15a] text-[#f0cf7b]' : 'text-[#d8c8ad]'
                }`}
                title="View conversation log"
              >
                <History className="w-3 h-3" />
                Log ({turns.length})
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rpg-btn p-1.5 text-[#f0e4cd] cursor-pointer"
                aria-label="Leave conversation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(!introduced || recognition.recognizedOnSight) && !isPatron && (
              <div className="absolute top-2.5 left-3 z-20 px-2 py-1 bg-[#120d09]/90 border text-[10px] font-mono-tabular font-semibold" style={{ color: recognition.badgeColor, borderColor: recognition.badgeColor }}>
                {recognition.badgeLabel}
              </div>
            )}
          </HdPortraitStage>

          {/* DS-Style Framed Bottom Speech Box (with subtle dot-matrix glaze) */}
          <div
            onClick={() => {
              if (isTyping) finishTypewriter();
            }}
            className="relative px-4 sm:px-5 py-3.5 border-b-2 border-[#6b502d] cursor-pointer shrink-0"
            style={{
              backgroundColor: '#120f0d',
              backgroundImage:
                'radial-gradient(rgba(235, 198, 122, 0.055) 1px, transparent 1px), linear-gradient(180deg, rgba(34, 26, 18, 0.85) 0%, rgba(14, 11, 9, 0.98) 100%)',
              backgroundSize: '8px 8px, 100% 100%',
            }}
          >
            {latestPlayerPrompt && (
              <div className="text-[11px] text-[#bfa989] italic truncate pb-1.5 mb-1.5 border-b border-[#34281b]">
                <span className="text-[#f0cf7b] not-italic font-semibold">{playerName}:</span> “{latestPlayerPrompt}”
              </div>
            )}

            <div className="flex items-start justify-between gap-3">
              <p className="text-sm sm:text-[15.5px] text-[#f5ecd9] leading-relaxed min-h-[3.1rem] flex-1">
                {stageFullText.slice(0, revealedChars)}
                {isTyping && <span className="rpg-type-cursor" aria-hidden="true" />}
              </p>

              {!isTyping && (
                <span className="rpg-continue-tri text-sm leading-none pt-3 select-none shrink-0" aria-hidden="true">
                  ▼
                </span>
              )}
            </div>

            {relState.rememberedDeeds && relState.rememberedDeeds.length > 0 && (
              <div className="mt-2 pt-1.5 border-t border-[#2d2217] text-[11px] italic text-[#cbb899] flex items-center gap-1.5">
                <ScrollText className="w-3 h-3 text-[#d9b462] shrink-0" />
                <span>Remembers: {relState.rememberedDeeds[0]}</span>
              </div>
            )}
          </div>

          {/* Toggleable Full Transcript Drawer */}
          {historyOpen && (
            <div ref={logRef} className="bg-[#0b0806] border-b border-[#4a3925] px-4 py-2.5 max-h-36 overflow-y-auto space-y-1.5 shrink-0">
              {turns.map((t, i) => (
                <div key={i} className="text-xs leading-snug">
                  <span className={t.speaker === playerName ? 'font-semibold text-[#f0cf7b]' : 'font-semibold text-[#f6ecd7]'}>
                    {t.speaker}:
                  </span>{' '}
                  <span className="text-[#d6cab3]">{t.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action / Choice Deck Beneath Speech Box */}
          <div className="p-3.5 sm:p-4 space-y-3 bg-[#15110e]">
            {/* Status Feedback Toast */}
            {tradeFeedback && (
              <div className="px-3 py-2 bg-[#16291c] border border-[#437851] text-xs text-[#96e3ab] flex items-center justify-between gap-2">
                <span>{tradeFeedback}</span>
                <button
                  type="button"
                  onClick={() => setTradeFeedback(null)}
                  className="text-[10px] text-[#cfead6] hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Top Spoken Navigation Strip (except during active duel declaration) */}
            {activeTab !== 'duel_declare' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2d1e] pb-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.pageTurn();
                      setActiveTab('converse');
                    }}
                    className={`px-3 py-1.5 text-xs font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      activeTab === 'converse' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Speak
                  </button>
                  {hasWaresTab && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab !== 'wares') openWaresThroughSpeech();
                      }}
                      className={`px-3 py-1.5 text-xs font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        activeTab === 'wares' ? 'rpg-btn-gold' : 'rpg-btn text-[#f0cf7b]'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {isStablemaster ? 'Show Me Your Stables' : 'Show Me Your Wares'}
                      {pendingTrade && <span className="text-[10px] font-mono-tabular font-bold text-[#8ce0a3]">!</span>}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      sfx.pageTurn();
                      setActiveTab('bonds');
                    }}
                    className={`px-3 py-1.5 text-xs font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      activeTab === 'bonds' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    Bonds &amp; Duel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.pageTurn();
                      setActiveTab('services');
                    }}
                    className={`px-3 py-1.5 text-xs font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      activeTab === 'services' ? 'rpg-btn-gold' : 'rpg-btn text-[#d6cab3]'
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5" />
                    Favor &amp; Services
                    {hasQuestAlert && <span className="text-[10px] font-mono-tabular font-bold text-[#8ce0a3]">!</span>}
                  </button>
                </div>

                {!isPatron && introduced && onSocialAction && (
                  <button
                    type="button"
                    onClick={openDuelDeclarationThroughSpeech}
                    className="rpg-btn-crimson px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Challenge to Duel
                  </button>
                )}
              </div>
            )}

            {/* PRE-DUEL SPOKEN CHALLENGE OVERLAY */}
            {activeTab === 'duel_declare' && (
              <div className="rpg-inset border-[#8a2420] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#f2a69c] inline-flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#e05248]" />
                    Honor Duel Declaration · {npc.name}
                  </div>
                  <span className="text-[11px] font-mono-tabular text-[#ccb899]">
                    Non-lethal steel bout · Tests affinity &amp; martial respect
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerSocial('challenge_duel', 'Draw your blade — the bout begins!')}
                    className="rpg-btn-crimson px-4 py-2 text-xs font-display font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Swords className="w-4 h-4" />
                    Draw Blade — Begin Honor Duel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.pageTurn();
                      setActiveTab('converse');
                    }}
                    className="rpg-btn px-3 py-2 text-xs text-[#d6cab3] cursor-pointer"
                  >
                    Sheathe Weapon — Step Back
                  </button>
                </div>
              </div>
            )}

            {/* FIRST-MEETING INTRODUCTION / LANGUAGE GATE */}
            {!introduced && !isPatron && activeTab !== 'duel_declare' && (
              <div className="rpg-inset border-[#7c5e35] p-3 space-y-2.5">
                {languageLockedForIntro ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-display font-bold text-[#f0cf7b]">
                        <Lock className="w-3.5 h-3.5 text-[#ea867e]" />
                        <span>Cannot Introduce Yourself Yet — Language Barrier</span>
                      </div>
                      <span className="font-mono-tabular text-[11px]" style={{ color: compTier.color }}>
                        {spokenLangMeta.name}: {currentFluency}% / 25% needed
                      </span>
                    </div>
                    <p className="text-xs text-[#d8c8ad] leading-relaxed">
                      You cannot exchange names or take personal vows with someone whose tongue you do not yet speak. Listen &amp; mimic words, buy an illustrated{' '}
                      <span className="text-[#f0cf7b] font-semibold">{spokenLangMeta.shortName} Phrasebook</span>, or study one from your pack to reach 25%.
                    </p>
                    <div className="h-2 bg-[#0c0906] border border-[#4a3925] relative overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${currentFluency}%`,
                          background: 'linear-gradient(90deg, #b8732a 0%, #f0cf7b 65%, #73c98a 100%)',
                        }}
                      />
                      <div className="absolute left-[25%] top-0 bottom-0 w-px bg-[#f5e7c6]/60" aria-hidden="true" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {matchingStudyBooks.length > 0 && onStudyLanguageBook &&
                        matchingStudyBooks.map(({ item, meta }) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              const res = onStudyLanguageBook(item.id);
                              sfx.pageTurn();
                              setTradeFeedback(res.message);
                              if (res.ok && res.newFluency !== undefined) {
                                setLocalLanguages((prev) => ({ ...prev, [spokenLangId]: res.newFluency! }));
                                if (res.totalCharges !== undefined) setLocalStudyCharges(res.totalCharges);
                                setTurns((prev) => [
                                  ...prev,
                                  {
                                    speaker: playerName,
                                    text: `[Read ${meta.name}: ${spokenLangMeta.shortName} → ${res.newFluency}%]`,
                                  },
                                ]);
                              }
                            }}
                            className="rpg-btn-gold px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {ITEM_SPRITES[item.id] && <PixelCanvasIcon grid={ITEM_SPRITES[item.id]} size={15} />}
                            Study {meta.name} (+{meta.fluencyGain}%)
                          </button>
                        ))}
                      {hasWaresTab && (
                        <button
                          type="button"
                          onClick={openWaresThroughSpeech}
                          className="rpg-btn px-3 py-1.5 text-xs text-[#f0cf7b] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Gesture for Phrasebook in Wares
                        </button>
                      )}
                      {practiceUses < 2 && (onPracticeNpcLanguage || onPracticeLanguage) && (
                        <button
                          type="button"
                          onClick={runLanguagePractice}
                          className="rpg-btn px-3 py-1.5 text-xs text-[#efe5d1] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#f0cf7b]" />
                          Listen &amp; Mimic Words (+{getPracticeFluencyGain(currentFluency, localStudyCharges > 0)}%)
                        </button>
                      )}
                    </div>
                  </>
                ) : onIntroduce ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="font-display font-bold text-[#f2cf78]">
                        {recognition.recognizedOnSight
                          ? recognition.isFamous
                            ? 'Your Reputation Precedes You — Introduce Yourself'
                            : 'Recognized on Sight — Answer the Accusation'
                          : 'Introduce Yourself'}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#bfa989]">{recognition.reason}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {introOptions.map((opt) => (
                        <button
                          key={opt.style}
                          type="button"
                          onClick={() => {
                            const res = onIntroduce(opt.style);
                            if (!res.ok) {
                              setTurns((prev) => [
                                ...prev,
                                { speaker: playerName, text: opt.line.replace(/^"|"$/g, '') },
                                { speaker: displayNpcName, text: res.reply.replace(/^"|"$/g, ''), mood: res.mood },
                              ]);
                              return;
                            }
                            sfx.waxStamp();
                            setRelState(res.relationship);
                            const affTag = `${res.affinityDelta >= 0 ? `+${res.affinityDelta}` : res.affinityDelta} Affinity`;
                            const balPart = res.balanceTags.length > 0 ? ` · ${res.balanceTags.join(', ')}` : '';
                            setTurns((prev) => [
                              ...prev,
                              { speaker: playerName, text: opt.line.replace(/^"|"$/g, '') },
                              {
                                speaker: npc.name,
                                text: res.reply.replace(/^"|"$/g, ''),
                                mood: `${res.mood} (${affTag}${balPart})`,
                              },
                            ]);
                            setTradeFeedback(`Introduced to ${npc.name} (${affTag}${balPart}).`);
                          }}
                          className="text-left p-2 bg-[#120d09] hover:bg-[#281d13] border border-[#5c452a] hover:border-[#cfa15a] transition-colors cursor-pointer space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-display font-bold text-[#f6ecd7]">{opt.label}</span>
                            <span className="text-[9px] font-mono-tabular text-[#d9b462]">{opt.effectHint}</span>
                          </div>
                          <div className="text-[10px] text-[#cbb99b] leading-snug line-clamp-2">{opt.line}</div>
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            )}

            {/* ======================== TAB 1: SPEAK ======================== */}
            {activeTab === 'converse' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sendMessage('What task or quest do you have for me?')}
                    className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#f0cf7b]" />
                    Ask for Quest
                  </button>
                  {currentFluency < 100 && practiceUses < 2 && (onPracticeNpcLanguage || onPracticeLanguage) && (() => {
                    const hasPrep = localStudyCharges > 0;
                    const estGain = getPracticeFluencyGain(currentFluency, hasPrep);
                    return (
                      <button
                        type="button"
                        onClick={runLanguagePractice}
                        className="rpg-btn px-2.5 py-1.5 text-xs text-[#f0cf7b] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          Practice {spokenLangMeta.shortName} (+{estGain}%{hasPrep ? ' Prepared' : ''})
                        </span>
                      </button>
                    );
                  })()}
                  {currentFluency < 85 &&
                    matchingStudyBooks.length > 0 &&
                    onStudyLanguageBook &&
                    !languageLockedForIntro && (
                      <button
                        type="button"
                        onClick={() => {
                          const { item } = matchingStudyBooks[0];
                          const res = onStudyLanguageBook(item.id);
                          sfx.pageTurn();
                          setTradeFeedback(res.message);
                          if (res.ok && res.newFluency !== undefined) {
                            setLocalLanguages((prev) => ({ ...prev, [spokenLangId]: res.newFluency! }));
                            if (res.totalCharges !== undefined) setLocalStudyCharges(res.totalCharges);
                          }
                        }}
                        className="rpg-btn px-2.5 py-1.5 text-xs text-[#8ce0a3] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Study {matchingStudyBooks[0].meta.name}
                      </button>
                    )}
                </div>

                {/* Spoken Dialogue Option Chips */}
                <div className="rpg-inset p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#bfa989] mr-1">
                        {activeRiddle ? 'Answer Riddle:' : 'Say:'}
                      </span>
                      {!activeRiddle &&
                        !discount.hostile &&
                        (
                          [
                            ['suggested', 'Suggested'],
                            ['social', 'Social & Bonds'],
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
                      >
                        <Shuffle className="w-3 h-3" />
                        Other Topics
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {questionDeck.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => sendMessage(opt.text)}
                        className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] hover:text-[#f7e2a8] cursor-pointer"
                      >
                        “{opt.label}”
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Special Quest Triggered in Conversation */}
                {pendingQuest && (
                  <div className="bg-[#1e1526] border border-[#724e91] p-3 flex items-center justify-between gap-3">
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
                        sfx.waxStamp();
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

                {/* Direct Speech Input */}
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
                        ? 'Speak your riddle answer...'
                        : `Speak to ${npc.name.split(' ')[0]} (ask about wares, duels, rumors, beasts, riddles)...`
                    }
                    className="flex-1 bg-[#120e0b] border border-[#4a3925] px-3 py-2 text-sm text-[#f6ecd7] placeholder-[#826f55] focus:outline-none focus:border-[#c49a58]"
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
            )}

            {/* ======================== TAB 2: WARES, STABLES & STUDY ======================== */}
            {activeTab === 'wares' && (
              <div className="space-y-3">
                {/* Stablemaster World Mounts Stock */}
                {isStablemaster && onBuyMount && (
                  <div className="rpg-inset p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-display font-bold text-[#f0cf7b]">
                        Stabled Steeds &amp; Dire-Worgs
                      </span>
                      <span className="text-[11px] text-[#bfa989] font-mono-tabular">
                        Walk beside your mount &amp; press V/E to ride
                      </span>
                    </div>
                    <div className="space-y-2">
                      {MOUNT_STOCK.map((item) => {
                        const def = MOUNTS[item.id];
                        const accessLock = getMountAccessGate(item.id, character);
                        const finalCost = discount.hostile ? def.costGold : Math.round(def.costGold * discount.mult);
                        const canAfford = !discount.hostile && !accessLock && playerGold >= finalCost;
                        return (
                          <div
                            key={item.id}
                            className="bg-[#17120e] border border-[#4a3925] p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="rpg-slot w-11 h-11 flex items-center justify-center shrink-0">
                                <PixelCanvasIcon grid={NAMED_SPRITES[def.spriteKey] || NAMED_SPRITES.ashwood_steed} size={32} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-bold text-[#f6ecd7] flex flex-wrap items-center gap-2">
                                  <span>{def.name}</span>
                                  {accessLock && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#f0cf7b] bg-[#2a1f12] border border-[#7a5b2d] px-1.5 py-0.5">
                                      <Lock className="w-3 h-3" />
                                      {accessLock}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono-tabular text-[#f0cf7b]">
                                  +{def.speedBonus} Speed · +{def.armorBonus} Rider Def
                                </div>
                                <p className="text-[11px] text-[#bfa989] mt-0.5">{item.desc}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => {
                                if (onBuyMount(item.id)) {
                                  sfx.coinClink(true);
                                  setTurns((prev) => [
                                    ...prev,
                                    { speaker: playerName, text: `I'll take the ${def.name}.` },
                                    {
                                      speaker: displayNpcName,
                                      text: `Look well after your ${def.name}—it stands hitched beside the paddock outside!`,
                                      mood: 'happy',
                                    },
                                  ]);
                                  setTradeFeedback(`Purchased ${def.name} for ${formatCurrency(finalCost)}.`);
                                }
                              }}
                              className="rpg-btn-gold px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {discount.hostile ? 'Refused' : accessLock ? 'Locked' : `Buy (${formatCurrency(finalCost)})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {(ownedMounts.length > 0 || character.activeMount !== 'none') && (
                      <div className="border-t border-[#3a2d1e] pt-2 text-xs space-y-1">
                        <div className="font-semibold text-[#f6ecd7] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#f0cf7b]" />
                          <span>Your World Mounts</span>
                        </div>
                        {character.activeMount !== 'none' && (
                          <div className="text-[#86d496] font-mono-tabular">
                            Currently Riding: {MOUNTS[character.activeMount]?.name}
                          </div>
                        )}
                        {ownedMounts.map((m) => {
                          const distM = Math.round(Math.hypot(m.x - playerPos.x, m.y - playerPos.y) / TILE_SIZE);
                          return (
                            <div key={m.id} className="flex items-center justify-between font-mono-tabular text-[#efe5d1]">
                              <span>{m.name}</span>
                              <span className="text-[#bfa989]">{distM}m away · HP {m.hp}/{m.maxHp}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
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
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={discount.hostile || playerGold < tradeCost || !pendingTradeFits}
                      onClick={() => {
                        if (onExecuteTrade(pendingTrade.giveItemId, pendingTrade.giveCount, tradeCost)) {
                          sfx.coinClink();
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

                {/* Profession Settlement Counter */}
                {npc.canTrade && professionCatalog.length > 0 && (
                  <div className="rpg-inset p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#f6ecd7]">
                        <ShoppingBag className="w-4 h-4 text-[#f0cf7b]" />
                        <span className="capitalize">{npc.occupation ?? npc.faction} Counter</span>
                        {economyContext && (
                          <span className="text-[11px] font-normal text-[#bfa989] font-mono-tabular">
                            · {SPEC_LABELS[economyContext.settlement.specialization]} · Treasury{' '}
                            <CoinAmount copper={economyContext.settlement.treasuryGold} />
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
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
                          const isStudyBook = !isPack && isLanguageStudyItem(entry.id);
                          const langTrade = getLanguageTradeModifier(currentFluency, {
                            isStudyItem: isStudyBook,
                            isBasicSurvival: !isPack && MARKET_ITEM_META[entry.id]?.category === 'food',
                            languageName: spokenLangMeta.shortName,
                          });
                          const availableStock = quote ? quote.stock : 99;
                          const count = quote ? Math.max(1, Math.min(entry.defaultCount, availableStock)) : entry.defaultCount;
                          const unitCost = quote
                            ? Math.max(1, Math.round(quote.buyPrice * conseqProfile.shopPriceMult * langTrade.priceMult))
                            : Math.max(
                                1,
                                Math.round(
                                  entry.baseCost *
                                    (discount.hostile ? 1 : discount.mult) *
                                    conseqProfile.shopPriceMult *
                                    langTrade.priceMult
                                )
                              );
                          const cost = unitCost * count;
                          const packLock =
                            isPack && entry.backpackId ? getBackpackAccessGate(entry.backpackId, character) : null;
                          const lockReason =
                            packLock ?? quote?.lockedReason ?? (!langTrade.allowed ? langTrade.note : null);
                          const outOfStock = !isPack && availableStock <= 0;
                          const alreadyOwnedPack = isPack && entry.backpackId ? ownedPacks.includes(entry.backpackId) : false;
                          const isEquippedPack = isPack && character.equippedBackpackId === entry.backpackId;
                          const fitsPack = isPack ? true : canFitItemInPack(character, entry.id);
                          const canAfford = playerGold >= cost;
                          const repBlocked = isStudyBook ? factionRep < -25 : discount.hostile;
                          const disabled =
                            repBlocked ||
                            Boolean(lockReason) ||
                            outOfStock ||
                            alreadyOwnedPack ||
                            !canAfford ||
                            !fitsPack;

                          return (
                            <div
                              key={entry.id}
                              className={`border px-2.5 py-2 flex items-center justify-between gap-2 ${
                                langTrade.isStudyBypass ? 'bg-[#1a1f16] border-[#4f7a46]' : 'bg-[#17120e] border-[#3a2d1e]'
                              }`}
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
                                    {!isPack && count > 1 && <span className="text-[#f0cf7b] font-mono-tabular">x{count}</span>}
                                  </div>
                                  <div className="text-[10px] text-[#9e8969] truncate">
                                    {lockReason ? (
                                      <span className="text-[#f0cf7b] inline-flex items-center gap-1">
                                        <Lock className="w-2.5 h-2.5" />
                                        {lockReason}
                                      </span>
                                    ) : langTrade.isStudyBypass ? (
                                      <span className="font-mono-tabular text-[#8ce0a3]">
                                        Illustrated · No fluency needed
                                      </span>
                                    ) : quote ? (
                                      <span className="font-mono-tabular">
                                        Stock {quote.stock} · {quote.demandTag}
                                        {langTrade.surchargePct > 0 ? ` · +${langTrade.surchargePct}% lang` : ''}
                                      </span>
                                    ) : (
                                      entry.summary ?? ''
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
                                      sfx.coinClink(true);
                                      setTradeFeedback(`Purchased & equipped ${entry.label} for ${formatCurrency(cost)}!`);
                                    }
                                  } else if (onVendorBuyItem) {
                                    const res = onVendorBuyItem(entry.id, count);
                                    if (res.ok) {
                                      sfx.coinClink();
                                      setTurns((prev) => [
                                        ...prev,
                                        {
                                          speaker: displayNpcName,
                                          text: `A fine pick—${entry.label} wraps up neatly for ${formatCurrency(cost)}.`,
                                          mood: 'happy',
                                        },
                                      ]);
                                    }
                                    setTradeFeedback(res.message);
                                  } else if (onExecuteTrade(entry.id, count, cost)) {
                                    sfx.coinClink();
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
                            const unitSell = quote ? quote.sellPrice : Math.max(50, Math.round(copperBase * 0.5));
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
                            const canBuyOne = !discount.hostile && (bulkOffer ? bulkOffer.count > 0 : treasury >= unitSell);
                            const bulkCount = bulkOffer?.count ?? Math.min(it.count, Math.floor(treasury / Math.max(1, unitSell)));
                            const bulkPayout = bulkOffer?.totalPayout ?? bulkCount * unitSell;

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
                                      Pays {formatCurrency(unitSell)} ea · {quote?.demandTag ?? 'Standard'}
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
                                      if (res.ok) sfx.coinClink();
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
                                        if (res.ok) sfx.coinClink(true);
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

                        {character.weapons
                          .filter((w) => !isWeaponEquipped(character, w.id))
                          .map((w) => {
                            const qMeta = getQualityLabel(w.quality);
                            const specMult =
                              npc.occupation === 'blacksmith' ? 0.92 : economyContext?.settlement.specialization === 'mining_forge' ? 0.85 : 0.78;
                            const price = Math.max(500, Math.round(appraiseEquipmentValue(w, 'weapon') * specMult));
                            const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                            return (
                              <div key={w.id} className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <PixelCanvasIcon grid={w.sprite} size={22} />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-[#f6ecd7] truncate">{w.name}</div>
                                    <div className="text-[10px] font-mono-tabular" style={{ color: qMeta.color }}>
                                      {qMeta.label} · +{w.damage} Dmg
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!canAffordTown || !onVendorSellEquip}
                                  onClick={() => {
                                    if (!onVendorSellEquip) return;
                                    const res = onVendorSellEquip('weapon', w.id);
                                    if (res.ok) sfx.coinClink(true);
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
                          .filter((s) => !isArmorEquipped(character, s.id))
                          .map((s) => {
                            const qMeta = getQualityLabel(s.quality);
                            const specMult =
                              npc.occupation === 'blacksmith' ? 0.92 : economyContext?.settlement.specialization === 'mining_forge' ? 0.85 : 0.78;
                            const price = Math.max(500, Math.round(appraiseEquipmentValue(s, 'shield') * specMult));
                            const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                            return (
                              <div key={s.id} className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2">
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
                                    if (res.ok) sfx.coinClink(true);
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
                              npc.occupation === 'blacksmith' ? 0.92 : economyContext?.settlement.specialization === 'mining_forge' ? 0.85 : 0.78;
                            const price = Math.max(500, Math.round(appraiseEquipmentValue(a, 'armor') * specMult));
                            const canAffordTown = !discount.hostile && (economyContext?.settlement.treasuryGold ?? 250000) >= price;
                            return (
                              <div key={a.id} className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2">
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
                                    if (res.ok) sfx.coinClink(true);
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
                          <div key={bp.id} className="bg-[#17120e] border border-[#3a2d1e] px-3 py-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#f6ecd7]">{bp.name}</div>
                              <div className="text-[11px] text-[#bfa989]">{bp.description}</div>
                            </div>
                            <button
                              type="button"
                              disabled={!canLearn}
                              onClick={() => {
                                const res = onStudyBlueprint(bp.id);
                                if (res.ok) sfx.waxStamp();
                                setTradeFeedback(res.message);
                              }}
                              className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 font-mono-tabular ${
                                learned ? 'bg-[#16291c] text-[#96e3ab] border border-[#437851] cursor-default' : 'rpg-btn-gold cursor-pointer disabled:cursor-not-allowed'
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

                {teachableRecipes.length > 0 && onLearnRecipe && (
                  <div className="rpg-inset p-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#f6ecd7]">
                      <BookOpen className="w-4 h-4 text-[#86d496]" />
                      <span>Apprenticeship &amp; Trade Recipes</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {teachableRecipes.map(({ recipe, costGold, hint }) => {
                        const out = ITEM_CATALOG[recipe.outputId];
                        const title = recipe.outputArmor?.name ?? out?.name ?? recipe.outputId;
                        const finalCost = Math.max(1, Math.round(costGold * (discount.hostile ? 1 : discount.mult)));
                        const canAfford = !discount.hostile && playerGold >= finalCost;
                        return (
                          <div key={recipe.id} className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {ITEM_SPRITES[recipe.outputId] && <PixelCanvasIcon grid={ITEM_SPRITES[recipe.outputId]} size={22} />}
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
                                if (res.ok) sfx.waxStamp();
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
              </div>
            )}

            {/* ======================== TAB 3: BONDS & HEARTH ======================== */}
            {activeTab === 'bonds' && (
              <div className="rpg-inset p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold" style={{ color: relMeta.color }}>
                      {relMeta.label}
                    </span>
                    <span className="text-[#9e8969]" aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#d6cab3]">
                      Affinity <strong className="text-[#f6ecd7]">{relState.affinity >= 0 ? `+${relState.affinity}` : relState.affinity}</strong>
                    </span>
                    {(relState.romance > 0 || relState.married) && (
                      <>
                        <span className="text-[#9e8969]" aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[#f7b2d9]">
                          Romance <strong>{relState.romance}/100</strong>
                        </span>
                      </>
                    )}
                    {(relState.duelsWon > 0 || relState.duelsLost > 0) && (
                      <>
                        <span className="text-[#9e8969]" aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[#bfa989]">
                          Duels {relState.duelsWon}W-{relState.duelsLost}L
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {relState.married && (
                      <span className="text-[11px] text-[#f0cf7b] font-semibold inline-flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5" />
                        Wedded Partner {childrenList.length > 0 ? `· ${childrenList.length} ${childrenList.length === 1 ? 'Child' : 'Children'}` : ''}
                      </span>
                    )}
                    {pregnancy && pregnancy.spouseNpcId === npc.id && (
                      <span className="text-[11px] text-[#f7b2d9] font-semibold">
                        Expecting Baby · Trimester {pregnancy.trimester}/3 (Due Day {pregnancy.dueDay})
                      </span>
                    )}
                    {pendingAdoption && pendingAdoption.spouseNpcId === npc.id && (
                      <span className="text-[11px] text-[#96e3ab] font-semibold">
                        Adoption Arrives Day {pendingAdoption.arrivalDay}
                      </span>
                    )}
                    {(relState.status === 'betrothed' || relState.married) && homeStatus && (!homeStatus.hasHouse || !homeStatus.hasBed) && (
                      <span className="text-[11px] text-[#ea867e]">
                        Needs {!homeStatus.hasHouse ? 'Enclosed House' : 'Wooden Bed'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono-tabular text-[#bfa989]">
                      <span>Trust &amp; Affinity</span>
                      <span>{affinityPct}%</span>
                    </div>
                    <div className="h-2 bg-[#120e0b] border border-[#3a2d1e]">
                      <div className="h-full transition-all" style={{ width: `${Math.max(3, affinityPct)}%`, background: relMeta.barColor }} />
                    </div>
                  </div>
                  {(relState.romance > 0 || relState.married) && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono-tabular text-[#f7b2d9]">
                        <span>Romance Bond</span>
                        <span>{relState.romance}%</span>
                      </div>
                      <div className="h-2 bg-[#120e0b] border border-[#3a2d1e]">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.max(3, relState.romance)}%`,
                            background: 'linear-gradient(90deg, #9c3862 0%, #ff7b9c 100%)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {onSocialAction && !introduced && (
                  <p className="text-xs italic text-[#bfa989]">
                    {languageLockedForIntro
                      ? `Reach 25% ${spokenLangMeta.name} fluency to introduce yourself before sharing personal time, gifts, or vows.`
                      : 'Introduce yourself above before sharing personal time, gifts, or vows.'}
                  </p>
                )}

                {onSocialAction && introduced && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button type="button" onClick={() => triggerSocial('chat_warm', 'Warm Chat')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                      <Smile className="w-3.5 h-3.5 text-[#78d898]" />
                      Warm Chat
                    </button>
                    <button type="button" onClick={() => triggerSocial('joke', 'Tell Joke')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer">
                      Tell Joke
                    </button>
                    <button type="button" onClick={() => triggerSocial('compliment', 'Compliment')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer">
                      Compliment
                    </button>
                    <button type="button" onClick={() => triggerSocial('deep_talk', 'Deep Talk')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer">
                      Deep Talk
                    </button>
                    {(isAtTavern || npc.occupation === 'tavernkeeper' || npc.occupation === 'brewer') && (
                      <button type="button" onClick={() => triggerSocial('toast_drink', 'Raise a Toast')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#f0cf7b] whitespace-nowrap shrink-0 cursor-pointer">
                        Toast Mug
                      </button>
                    )}
                    {onGiveGift && (
                      <button type="button" onClick={() => setGiftPickerOpen((v) => !v)} className="rpg-btn-gold px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                        <Gift className="w-3.5 h-3.5" />
                        Give Gift ({Math.max(0, 2 - relState.giftsToday)} left)
                      </button>
                    )}
                    {!isPatron && (
                      <>
                        <button type="button" onClick={() => triggerSocial('flirt', 'Flirt')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#f7b2d9] border-[#78435b] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                          <Heart className="w-3.5 h-3.5" />
                          Flirt
                        </button>
                        {relState.romance >= 15 && (
                          <button type="button" onClick={() => triggerSocial('sweet_words', 'Sweet Words')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#f7b2d9] border-[#78435b] whitespace-nowrap shrink-0 cursor-pointer">
                            Sweet Words
                          </button>
                        )}
                        {relState.affinity >= 25 && (
                          <button type="button" onClick={() => triggerSocial('embrace', 'Embrace')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#f7b2d9] border-[#78435b] whitespace-nowrap shrink-0 cursor-pointer">
                            Embrace
                          </button>
                        )}
                        {canPropose && (
                          <button type="button" onClick={() => triggerSocial('propose', 'Propose Betrothal')} className="rpg-btn-gold px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                            <Heart className="w-3.5 h-3.5" />
                            Propose
                          </button>
                        )}
                        {canMarry && (
                          <button type="button" onClick={() => triggerSocial('marry', 'Exchange Vows')} className="rpg-btn-emerald px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                            <Crown className="w-3.5 h-3.5" />
                            Marry Now
                          </button>
                        )}
                        {canHaveChildren && (
                          <>
                            <button
                              type="button"
                              disabled={!bioCompat.biologicallyCompatible}
                              title={bioCompat.biologicallyCompatible ? 'Conceive a child together' : bioCompat.reason}
                              onClick={() => triggerSocial('try_for_child', 'Welcome a Child')}
                              className={`px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                bioCompat.biologicallyCompatible ? 'rpg-btn-emerald cursor-pointer' : 'rpg-btn opacity-45 text-[#9e8969] cursor-not-allowed'
                              }`}
                            >
                              <Baby className="w-3.5 h-3.5" />
                              {bioCompat.biologicallyCompatible ? 'Have Child' : 'Incompatible Lineage'}
                            </button>
                            <button
                              type="button"
                              disabled={!bioCompat.canAdopt}
                              onClick={() => triggerSocial('adopt_child', 'Adopt a Child')}
                              className="rpg-btn px-2.5 py-1.5 text-xs text-[#96e3ab] border-[#437851] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              <Baby className="w-3.5 h-3.5" />
                              Adopt Child
                            </button>
                          </>
                        )}
                        {(relState.married || relState.romance >= 22) && (
                          <button type="button" onClick={() => triggerSocial('break_up', relState.married ? 'Divorce' : 'End Romance')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#ea867e] border-[#6e332e] whitespace-nowrap shrink-0 cursor-pointer">
                            {relState.married ? 'Divorce' : 'Part Ways'}
                          </button>
                        )}
                        <button type="button" onClick={openDuelDeclarationThroughSpeech} className="rpg-btn-crimson px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
                          <Swords className="w-3.5 h-3.5" />
                          Honor Duel
                        </button>
                        <button type="button" onClick={() => triggerSocial('insult', 'Insult')} className="rpg-btn px-2.5 py-1.5 text-xs text-[#ea867e] whitespace-nowrap shrink-0 cursor-pointer">
                          Insult
                        </button>
                        {relState.affinity < 0 && (
                          <button type="button" onClick={() => triggerSocial('apologize', 'Make Amends')} className="rpg-btn-emerald px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer">
                            Apologize
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                {giftPickerOpen && (
                  <div className="bg-[#140f0b] border border-[#4a3925] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#bfa989]">
                      <span>Choose a gift from your pack for {npc.name.split(' ')[0]}:</span>
                      <button type="button" onClick={() => setGiftPickerOpen(false)} className="text-[#f0cf7b] hover:underline cursor-pointer">
                        Cancel
                      </button>
                    </div>
                    {giftableItems.length === 0 ? (
                      <p className="text-xs italic text-[#9e8969]">Your pack holds no giftable items right now.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                        {giftableItems.map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => handleGiftItem(it.id, it.name)}
                            className="rpg-btn px-2.5 py-1.5 text-xs text-[#f6ecd7] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={16} />}
                            <span>{it.name}</span>
                            <span className="text-[#9e8969] font-mono-tabular">x{it.count}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ======================== TAB 4: FAVOR & SERVICES ======================== */}
            {activeTab === 'services' && (
              <div className="space-y-3">
                {(npcReadyQuest || npcInProgressQuest || (introduced && npcQuestOffer?.available && npcQuestOffer.quest)) ? (
                  <div className="bg-[#1a130c] border border-[#8c6b3a] p-3.5 space-y-2.5">
                    <div className="font-display text-xs font-bold text-[#f2cf78] inline-flex items-center gap-1.5">
                      <ScrollText className="w-4 h-4" />
                      {npcReadyQuest
                        ? `Turn In Ready · ${npcReadyQuest.title}`
                        : npcInProgressQuest
                          ? `Active Favor · ${npcInProgressQuest.title}`
                          : `${npc.name} Has Work for You`}
                    </div>

                    {npcReadyQuest && onClaimNpcQuest && (
                      <div className="space-y-2">
                        <p className="text-xs text-[#e5d8bf]">
                          {npcReadyQuest.title} is complete ({npcReadyQuest.progress}/{npcReadyQuest.targetCount}). Turning it in directly to {npc.name} grants <span className="text-[#87d699] font-semibold">+4 bonus personal trust</span>!
                        </p>
                        {npcReadyQuest.choices && npcReadyQuest.choices.length > 0 ? (
                          <div className="space-y-1.5">
                            {npcReadyQuest.choices.map((ch) => {
                              const bTags = formatBalanceShiftTags(ch.balanceShift);
                              const rTags = Object.entries(ch.repDeltas ?? {})
                                .filter(([, d]) => Boolean(d))
                                .map(([fid, d]) => {
                                  const short = FACTION_DETAILS[fid as FactionId]?.shortName ?? fid;
                                  return `${(d as number) > 0 ? `+${d}` : d} ${short}`;
                                });
                              const estGold = Math.round(npcReadyQuest.rewardGold * (ch.goldMult ?? 1));
                              return (
                                <button
                                  key={ch.id}
                                  type="button"
                                  onClick={() => {
                                    const res = onClaimNpcQuest(npcReadyQuest.id, ch.id);
                                    if (!res.ok) return;
                                    sfx.waxStamp();
                                    if (res.npcAffinityDelta) {
                                      setRelState((prev) => {
                                        const nextAff = clampAffinity(prev.affinity + (res.npcAffinityDelta ?? 0));
                                        return {
                                          ...prev,
                                          affinity: nextAff,
                                          status: computeRelationStatus(nextAff, prev.romance, prev.married),
                                          questsCompletedForNpc: (prev.questsCompletedForNpc ?? 0) + 1,
                                          lastQuestCompletedDay: worldContext.day,
                                          rememberedDeeds: [
                                            `Day ${worldContext.day}: ${npcReadyQuest.title} — "${ch.label}"`,
                                            ...(prev.rememberedDeeds ?? []),
                                          ].slice(0, 6),
                                        };
                                      });
                                    }
                                    const rawEpilogue = res.epilogueLine ?? res.message;
                                    const displayEpilogue =
                                      currentFluency < 85 && res.epilogueLine
                                        ? translateTextForLanguageFluency(res.epilogueLine, spokenLangId, currentFluency, {
                                            isPatron,
                                            speakerName: npc.name,
                                          }).text
                                        : rawEpilogue;
                                    setTurns((prev) => [
                                      ...prev,
                                      { speaker: playerName, text: ch.label },
                                      {
                                        speaker: displayNpcName,
                                        text: displayEpilogue,
                                        mood: ch.tone === 'shadow' ? 'wary' : 'warm',
                                      },
                                    ]);
                                    setTradeFeedback(res.message);
                                  }}
                                  className="w-full text-left p-2.5 bg-[#120d09] hover:bg-[#261c12] border border-[#6e522d] hover:border-[#e6be67] cursor-pointer space-y-1 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-display font-bold text-[#f7e2a8]">{ch.label}</span>
                                    <span className="text-[10px] font-mono-tabular text-[#d9b462]">
                                      {npcReadyQuest.rewardGold > 0 ? <CoinAmount copper={estGold} /> : `${Math.round((ch.xpMult ?? 1) * 100)}% XP`}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#cbb99b] leading-snug">{ch.summary}</p>
                                  <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-mono-tabular">
                                    {rTags.map((t, i) => (
                                      <span key={i} className={t.startsWith('-') ? 'text-[#ef8a7e]' : 'text-[#87d699]'}>{t}</span>
                                    ))}
                                    {bTags.map((t, i) => (
                                      <span key={`wb_${i}`} className="text-[#c9b4f0]">[{t}]</span>
                                    ))}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onClaimNpcQuest(npcReadyQuest.id);
                              if (res.ok) {
                                sfx.waxStamp();
                                setTradeFeedback(res.message);
                              }
                            }}
                            className="rpg-btn-emerald px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            Turn In &amp; Claim Reward
                          </button>
                        )}
                      </div>
                    )}

                    {!npcReadyQuest && npcInProgressQuest && (
                      <div className="space-y-1.5 text-xs text-[#d6cab3]">
                        <p>
                          {currentFluency < 85
                            ? translateCompactSpeech(npcInProgressQuest.description, spokenLangId, currentFluency).text
                            : npcInProgressQuest.description}
                        </p>
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#f0cf7b]">
                          <span>Progress</span>
                          <span>{npcInProgressQuest.progress} / {npcInProgressQuest.targetCount}</span>
                        </div>
                        <div className="h-2 bg-[#0b0806] border border-[#4a3925]">
                          <div
                            className="h-full bg-[#cfa15a]"
                            style={{ width: `${Math.min(100, Math.round((npcInProgressQuest.progress / Math.max(1, npcInProgressQuest.targetCount)) * 100))}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {!npcReadyQuest && !npcInProgressQuest && npcQuestOffer?.available && npcQuestOffer.quest && onAcceptNpcQuest && (() => {
                      const questLangLocked = !isPatron && currentFluency < 25;
                      const displayOfferDesc =
                        currentFluency < 85
                          ? translateCompactSpeech(npcQuestOffer.quest.description, spokenLangId, currentFluency).text
                          : npcQuestOffer.quest.description;
                      return (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="text-xs font-display font-bold text-[#f6ecd7]">
                              {npcQuestOffer.quest.title}
                            </div>
                            <p className="text-xs text-[#e0d2b8] leading-snug">{displayOfferDesc}</p>
                            <div className="text-[11px] font-mono-tabular text-[#f0cf7b] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              {npcQuestOffer.quest.rewardGold > 0 && <CoinAmount copper={npcQuestOffer.quest.rewardGold} />}
                              <span>+{npcQuestOffer.quest.rewardXp} XP</span>
                              {npcQuestOffer.quest.rewardRep && (
                                <span className="text-[#87d699]">+{npcQuestOffer.quest.rewardRep.amount} {factionMeta.shortName} Rep</span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={questLangLocked}
                            onClick={() => {
                              if (questLangLocked) return;
                              const q = npcQuestOffer.quest!;
                              const res = onAcceptNpcQuest(q);
                              if (res.ok) {
                                sfx.waxStamp();
                                setTurns((prev) => [
                                  ...prev,
                                  { speaker: playerName, text: `I'll take care of "${q.title}" for you.` },
                                  {
                                    speaker: displayNpcName,
                                    text: `Much obliged, ${playerName}! Return to me once it's done.`,
                                    mood: 'warm',
                                  },
                                ]);
                                setTradeFeedback(res.message);
                              }
                            }}
                            className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                              questLangLocked ? 'bg-[#120e0b] border border-[#4a3925] text-[#bfa073] cursor-not-allowed' : 'rpg-btn-gold cursor-pointer'
                            }`}
                          >
                            {questLangLocked ? `Requires 25% ${spokenLangMeta.shortName}` : 'Accept Quest'}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="rpg-inset p-3 text-xs text-[#9e8969]">
                    {introduced
                      ? `${npc.name.split(' ')[0]} has no personal errand posted right now.`
                      : languageLockedForIntro
                        ? `Reach 25% ${spokenLangMeta.name} fluency to introduce yourself before taking personal commissions.`
                        : 'Introduce yourself first before taking a personal commission.'}
                  </div>
                )}

                <div className="rpg-inset p-3 space-y-2">
                  <div className="text-[11px] font-display font-semibold text-[#f0cf7b] uppercase tracking-wider">
                    Local Services &amp; Allegiance
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(npc.isElder || npc.occupation === 'elder') && onOpenMessenger && (
                      <button type="button" onClick={onOpenMessenger} className="rpg-btn px-3 py-1.5 border-[#4a7ba8] text-xs text-[#a8d4ff] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer">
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
                        className="rpg-btn-emerald px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
                        className="rpg-btn-crimson px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <HeartPulse className="w-3.5 h-3.5 text-[#f2b3ac]" />
                        {doctorInfo.lockedReason
                          ? doctorInfo.lockedReason
                          : !doctorInfo.needsCare
                            ? 'Already Hale & Warm'
                            : `Chirurgeon Care — Full Heal (${formatCurrency(doctorInfo.cost)})`}
                      </button>
                    )}
                    {onDonateFaction && (
                      <button
                        type="button"
                        disabled={playerGold < 1500}
                        onClick={() => {
                          if (onDonateFaction(npc.factionId, 1500, 10)) {
                            sfx.coinClink(true);
                            setTurns((prev) => [
                              ...prev,
                              {
                                speaker: displayNpcName,
                                text: `Your ${formatCurrency(1500)} contribution to ${factionMeta.name} is well received.`,
                                mood: 'warm',
                              },
                            ]);
                          }
                        }}
                        className="rpg-btn px-3 py-1.5 text-xs text-[#f0cf7b] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Shield className="w-3.5 h-3.5" />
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
                            sfx.waxStamp();
                            onPledgeAllegiance(npc.factionId);
                            setTurns((prev) => [
                              ...prev,
                              {
                                speaker: displayNpcName,
                                text:
                                  npc.factionId === 'ashen_order'
                                    ? 'The pact is sealed in ash and bone. Our risen sentries will pass you by in peace.'
                                    : `Welcome under the ${factionMeta.name} banner, ${playerName}.`,
                                mood: 'awestruck',
                              },
                            ]);
                          }}
                          className="rpg-btn px-3 py-1.5 text-xs font-semibold text-[#f0cf7b] border-[#8a683a] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          {npc.factionId === 'ashen_order' ? 'Join Ashen Coven' : `Pledge to ${factionMeta.shortName}`}
                        </button>
                      )}
                    {canJoinNow && (
                      <button
                        type="button"
                        disabled={discount.hostile}
                        onClick={() => {
                          sfx.waxStamp();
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
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
