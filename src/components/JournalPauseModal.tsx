import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Flame, Lock, Skull, Sparkles, Volume2, X } from 'lucide-react';
import {
  ActiveWorldEvent,
  AdoptionPendingState,
  ChronicleEntry,
  CompletedWorldEventRecord,
  FactionId,
  FamilyChild,
  InventoryItem,
  LanguageId,
  NpcRelationship,
  PlayableOriginKind,
  PregnancyState,
  Quest,
  ThreefoldEndingId,
  WorldConsequences,
  WorldEventKind,
} from '../types/game';
import { getChildStageLabel, RELATION_STATUS_META } from '../engine/npcRelations';
import {
  FACTION_DETAILS,
  FIRST_FLAME_ASPECTS,
  getConsequenceProfile,
  getPostEndingWorldState,
  THREEFOLD_ENDINGS,
} from '../engine/isekaiSaga';
import {
  ALL_LANGUAGE_IDS,
  getComprehensionTier,
  getFactionLanguage,
  getStudyItemsForLanguage,
  LANGUAGE_META,
  LANGUAGE_PHRASEBOOK_ENTRIES,
  translateCompactSpeech,
} from '../engine/languages';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { formatBalanceShiftTags, getWorldBalanceSummary } from '../engine/questConsequences';
import { CoinAmount } from './CoinAmount';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import {
  OFFLINE_ANIME_CAST_LIST,
  voiceActing,
  VoiceMode,
  VoicePlaybackState,
} from '../engine/voiceActing';
import {
  PixelCornerRivets,
  PixelFiligreeRule,
  PixelHudIcon,
  PixelWaxSeal,
} from './MedievalChrome';

interface JournalPauseModalProps {
  mode: 'quests' | 'pause';
  quests: Quest[];
  worldName: string;
  seed: number;
  coopRoomCode: string | null;
  chronicles?: ChronicleEntry[];
  relationships?: NpcRelationship[];
  childrenList?: FamilyChild[];
  spouseNpcId?: string | null;
  pregnancy?: PregnancyState | null;
  pendingAdoption?: AdoptionPendingState | null;
  homeStatus?: { hasHouse: boolean; hasBed: boolean };
  day?: number;
  seasonLabel?: string;
  heroName?: string;
  heroLevel?: number;
  heroClass?: string;
  heroTitle?: string;
  killsTotal?: number;
  originKind?: PlayableOriginKind;
  mainQuestChapter?: number;
  demonKingDefeatedCount?: number;
  firstFlameShards?: { order: number; instinct: number; balance: number };
  threefoldEnding?: ThreefoldEndingId | null;
  consequences?: WorldConsequences;
  factions?: Partial<Record<FactionId, number>>;
  languages?: Partial<Record<LanguageId, number>>;
  inventory?: InventoryItem[];
  languageStudyCharges?: Partial<Record<LanguageId, number>>;
  languageStudyLastDay?: Partial<Record<LanguageId, number>>;
  onStudyLanguageBook?: (itemId: string) => { ok: boolean; message: string };
  onReviewLanguageNotes?: (langId: LanguageId) => { ok: boolean; message: string };
  activeWorldEvent?: ActiveWorldEvent | null;
  completedEvents?: CompletedWorldEventRecord[];
  onTriggerWorldEvent?: (kind?: WorldEventKind) => void;
  onSummonDemonKing?: () => void;
  onResolveThreefoldEnding?: (endingId: ThreefoldEndingId) => { ok: boolean; message: string };
  showHillStairIndicators?: boolean;
  onToggleHillStairIndicators?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  musicEnabled?: boolean;
  onToggleMusic?: () => void;
  musicTrack?: {
    id: string;
    title: string;
    subtitle: string;
    index: number;
    total: number;
  };
  onNextMusicTrack?: () => void;
  onClaimQuest: (questId: string, choiceId?: string) => void;
  onGenerateOfflineQuest: () => void;
  onSaveGame: () => void;
  onReplayIntro?: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

type TomeTab = 'saga' | 'tongues' | 'active' | 'claimed' | 'events' | 'relations' | 'chronicle' | 'options';

export function JournalPauseModal({
  mode,
  quests,
  worldName,
  seed,
  coopRoomCode,
  chronicles = [],
  relationships = [],
  childrenList = [],
  spouseNpcId = null,
  pregnancy = null,
  pendingAdoption = null,
  homeStatus,
  day,
  seasonLabel,
  heroName,
  heroLevel,
  heroClass,
  heroTitle,
  killsTotal,
  originKind = 'humanoid',
  mainQuestChapter = 1,
  demonKingDefeatedCount = 0,
  firstFlameShards = { order: 0, instinct: 0, balance: 0 },
  threefoldEnding = null,
  consequences,
  factions,
  languages,
  inventory = [],
  languageStudyCharges,
  languageStudyLastDay,
  onStudyLanguageBook,
  onReviewLanguageNotes,
  activeWorldEvent = null,
  completedEvents = [],
  onTriggerWorldEvent,
  onSummonDemonKing,
  onResolveThreefoldEnding,
  showHillStairIndicators = true,
  onToggleHillStairIndicators,
  muted = false,
  onToggleMute,
  musicEnabled = true,
  onToggleMusic,
  musicTrack,
  onNextMusicTrack,
  onClaimQuest,
  onGenerateOfflineQuest,
  onSaveGame,
  onReplayIntro,
  onReturnTitle,
  onClose,
}: JournalPauseModalProps) {
  const [tab, setTab] = useState<TomeTab>('active');
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [endingNotice, setEndingNotice] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<LanguageId>('ashen');
  const [studyFeedback, setStudyFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => voiceActing.getState());

  useEffect(() => voiceActing.subscribe(setVoiceState), []);

  const conseqProfile = useMemo(
    () => getConsequenceProfile(consequences, factions, threefoldEnding),
    [consequences, factions, threefoldEnding]
  );
  const postWorld = useMemo(
    () => getPostEndingWorldState(threefoldEnding, consequences),
    [threefoldEnding, consequences]
  );
  const balanceSummary = useMemo(
    () => getWorldBalanceSummary(consequences?.worldBalance),
    [consequences?.worldBalance]
  );

  const activeQuests = useMemo(
    () =>
      quests
        .filter((q) => !q.claimed && q.category !== 'main')
        .sort((a, b) => Number(b.completed) - Number(a.completed)),
    [quests]
  );
  const claimedQuests = useMemo(
    () => quests.filter((q) => q.claimed && q.category !== 'main'),
    [quests]
  );
  const readyCount = useMemo(
    () => activeQuests.filter((q) => q.completed && !q.claimed).length,
    [activeQuests]
  );

  const formatTimer = (sec: number) => {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getQuestCategoryKicker = (q: Quest): string => {
    if (q.category === 'main') {
      return q.actLabel ? `Main Saga · ${q.actLabel}` : 'Main Saga';
    }
    if (q.category === 'faction') {
      const fname = q.factionId ? FACTION_DETAILS[q.factionId]?.shortName ?? q.factionId : 'Order';
      return `Faction · ${fname}`;
    }
    if (q.category === 'event') return 'Frontier Event';
    if (q.category === 'bounty') return 'Guild Bounty';
    if (q.category === 'side') return 'Side Contract';
    return 'Realm Contract';
  };

  const listQuests = tab === 'claimed' ? claimedQuests : activeQuests;

  const selectedQuest = useMemo(() => {
    if (selectedQuestId) {
      const found = quests.find((q) => q.id === selectedQuestId);
      if (found) return found;
    }
    return listQuests[0] ?? activeQuests[0] ?? claimedQuests[0] ?? null;
  }, [selectedQuestId, quests, listQuests, activeQuests, claimedQuests]);

  const progressRatio = selectedQuest
    ? Math.max(0, Math.min(100, (selectedQuest.progress / Math.max(1, selectedQuest.targetCount)) * 100))
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-6">
      {/* Studded Dark-Leather Bound Medieval Tome */}
      <div className="rpg-leather-tome max-w-5xl w-full max-h-[92vh] flex flex-col p-2.5 md:p-3.5 relative">
        <PixelCornerRivets size={16} tone="gold" />

        {/* Hanging Crimson Silk Ribbon Bookmark (Desktop Center Spine) */}
        <svg
          width="18"
          height="40"
          viewBox="0 0 9 20"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 z-30 drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)]"
        >
          <rect x="0" y="0" width="9" height="19" fill="#3a0808" />
          <rect x="1" y="0" width="7" height="17" fill="#8f1c19" />
          <rect x="2" y="0" width="2" height="15" fill="#c73a32" />
          <rect x="4" y="0" width="1" height="14" fill="#d8b05c" />
          <rect x="3" y="16" width="3" height="2" fill="#3a0808" />
          <rect x="4" y="15" width="1" height="1" fill="#3a0808" />
          <rect x="3" y="18" width="3" height="2" fill="transparent" />
        </svg>

        {/* Top Brass Clasp Header Bar */}
        <div className="flex items-center justify-between gap-3 px-2 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelHudIcon name="journal" size={22} />
            <div className="min-w-0">
              <h2 className="font-display text-base md:text-lg font-bold text-[#f2d99b] truncate">
                {mode === 'pause' ? 'Bastion Grimoire & Sanctuary Menu' : 'Chronicle & Quest Tome'}
              </h2>
              <div className="text-[11px] font-mono-tabular text-[#c9b089] truncate">
                <span>{worldName}</span>
                <span className="mx-1.5 text-[#755a38]" aria-hidden="true">·</span>
                <span>Seed {seed}</span>
                {seasonLabel && day !== undefined && (
                  <>
                    <span className="mx-1.5 text-[#755a38]" aria-hidden="true">·</span>
                    <span>{seasonLabel}, Day {day}</span>
                  </>
                )}
                {coopRoomCode && (
                  <>
                    <span className="mx-1.5 text-[#755a38]" aria-hidden="true">·</span>
                    <span className="text-[#87dbd0]">Co-op {coopRoomCode}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal"
            className="rpg-btn w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#f0d394]" />
          </button>
        </div>

        {/* Open Two-Page Illuminated Parchment Spread */}
        <div className="relative grid grid-cols-1 md:grid-cols-2 flex-1 min-h-0 overflow-hidden border-2 border-[#4d351d] shadow-[inset_0_0_0_2px_#9c7f50]">
          {/* Stitched Central Book Spine Shadow (Desktop) */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[5px] z-20"
            style={{
              background:
                'linear-gradient(90deg, rgba(46,26,11,0.55) 0%, #241409 45%, #170c05 55%, rgba(46,26,11,0.55) 100%)',
            }}
          />

          {/* LEFT PAGE: Chapter Index — Active Quests, Claimed Deeds & Chronicle Log */}
          <div className="rpg-parchment-left flex flex-col min-h-0 max-h-[42vh] md:max-h-[58vh] p-4 md:p-6 border-b-2 md:border-b-0 border-[#7d5c32]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3b1b12] leading-tight">
                  <span className="text-2xl text-[#8a1c19] font-extrabold mr-0.5">N</span>otice Ledger
                </h3>
                <p className="text-[11px] font-mono-tabular text-[#5c4329] mt-0.5">
                  {activeQuests.length} Active
                  {readyCount > 0 ? ` · ${readyCount} Ready` : ''}
                  {' · '}
                  {claimedQuests.length} Completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onGenerateOfflineQuest();
                  setTab('active');
                }}
                className="px-2.5 py-1.5 bg-[#3b2214] hover:bg-[#522f1c] border border-[#8c6534] text-[#f5e3ba] text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_0_rgba(36,20,10,0.45)]"
              >
                <PixelHudIcon name="quill" size={14} />
                New Bounty
              </button>
            </div>

            <PixelFiligreeRule tone="parchment" className="my-2.5" />

            {/* Interactive Inked Ledger Tabs */}
            <div className="flex flex-wrap items-center gap-1 border-b border-[#8c6b3f]/55 pb-2 shrink-0">
              {(
                [
                  { id: 'saga', label: 'Realm Fate' },
                  { id: 'tongues', label: 'Tongues' },
                  { id: 'active', label: `Active (${activeQuests.length})` },
                  { id: 'claimed', label: `Claimed (${claimedQuests.length})` },
                  { id: 'events', label: activeWorldEvent ? 'Events • Live' : `Events (${completedEvents.length})` },
                  { id: 'relations', label: `Relations (${relationships.length + childrenList.length})` },
                  { id: 'chronicle', label: `Chronicle (${chronicles.length})` },
                  { id: 'options', label: 'Options' },
                ] as const
              ).map((t) => {
                const isSelected = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`px-2 py-1 text-[11px] font-display font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#6e1a17] text-[#fcf1d4] border border-[#3d0e0c] shadow-[inset_0_1px_0_rgba(255,212,175,0.28)]'
                        : 'text-[#4a321c] hover:bg-[#c9b082]/60 border border-transparent'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Parchment Index List */}
            <div className="flex-1 min-h-0 overflow-y-auto rpg-parchment-scroll pr-1.5 mt-2 divide-y divide-[#8c6b3f]/35">
              {tab === 'tongues' ? (() => {
                const langMeta = LANGUAGE_META[selectedLang];
                const flu = Math.max(0, Math.min(100, Math.round(languages?.[selectedLang] ?? 0)));
                const compTier = getComprehensionTier(flu);
                const charges = Math.max(0, Math.min(3, languageStudyCharges?.[selectedLang] ?? 0));
                const reviewedToday = day !== undefined && languageStudyLastDay?.[selectedLang] === day;
                const studyBooks = getStudyItemsForLanguage(selectedLang);
                const phrases = LANGUAGE_PHRASEBOOK_ENTRIES[selectedLang] ?? [];
                return (
                  <div className="py-2 space-y-3 text-[#2d1e12]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-xs font-bold text-[#3b2214] inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#6e1a17]" />
                        Language Study Desk (6 Realms)
                      </div>
                      <span className="text-[10px] font-mono-tabular text-[#5c3b1e]">
                        Study books → +50% NPC practice
                      </span>
                    </div>

                    {/* 6 Tongue Selector Grid */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {ALL_LANGUAGE_IDS.map((lid) => {
                        const m = LANGUAGE_META[lid];
                        const v = Math.max(0, Math.min(100, Math.round(languages?.[lid] ?? 0)));
                        const t = getComprehensionTier(v);
                        const ch = Math.max(0, Math.min(3, languageStudyCharges?.[lid] ?? 0));
                        const ownedCount = getStudyItemsForLanguage(lid).reduce(
                          (acc, b) => acc + (inventory.find((i) => i.id === b.id)?.count ?? 0),
                          0
                        );
                        const active = lid === selectedLang;
                        return (
                          <button
                            key={lid}
                            type="button"
                            onClick={() => {
                              setSelectedLang(lid);
                              setStudyFeedback(null);
                            }}
                            className={`text-left p-2 border cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#bfa06a]/65 border-[#6e1a17]'
                                : 'bg-[#cfb485]/35 border-[#8c6b3f]/50 hover:bg-[#c8aa76]/55'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] font-mono-tabular">
                              <span className="font-display font-bold text-[#24150a] truncate">{m.shortName}</span>
                              <span className="font-bold text-[#4a2b12] shrink-0">{v}%</span>
                            </div>
                            <div className="h-1.5 bg-[#a88a59] border border-[#5e4423] mt-1">
                              <div
                                className="h-full"
                                style={{
                                  width: `${v}%`,
                                  backgroundColor: v >= 85 ? '#2d6b38' : v >= 50 ? '#8c6118' : '#8c3123',
                                }}
                              />
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[9px] font-mono-tabular text-[#573d24]">
                              <span>{t.label}</span>
                              <span>
                                {ch > 0 ? `Prep ×${ch}` : ''}
                                {ch > 0 && ownedCount > 0 ? ' · ' : ''}
                                {ownedCount > 0 ? `${ownedCount} book${ownedCount === 1 ? '' : 's'}` : ''}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {studyFeedback && (
                      <div
                        className={`px-2.5 py-1.5 text-[11px] border ${
                          studyFeedback.ok
                            ? 'bg-[#d8e6cc] border-[#3d6b42] text-[#1c4221]'
                            : 'bg-[#ecd5cf] border-[#8c2d23] text-[#5e1812]'
                        }`}
                      >
                        {studyFeedback.text}
                      </div>
                    )}

                    {/* Selected Tongue Study Sheet */}
                    <div className="p-2.5 bg-[#cfb485]/45 border border-[#7c5c32] space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#24150a]">
                            {langMeta.name}
                          </div>
                          <div className="text-[10px] font-mono-tabular text-[#573d24]">
                            {flu}% · {compTier.label} · Prepared Practice: <strong>{charges}/3</strong>
                          </div>
                        </div>
                        {onReviewLanguageNotes && (
                          <button
                            type="button"
                            disabled={reviewedToday || flu >= 100}
                            onClick={() => {
                              const res = onReviewLanguageNotes(selectedLang);
                              setStudyFeedback({ ok: res.ok, text: res.message });
                            }}
                            className="px-2.5 py-1 text-[10px] font-semibold bg-[#3b2214] hover:bg-[#522f1c] border border-[#8c6534] text-[#f5e3ba] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {flu >= 100
                              ? 'Mastered'
                              : reviewedToday
                                ? `Reviewed Today (Day ${day})`
                                : 'Daily Self-Study Review'}
                          </button>
                        )}
                      </div>

                      {/* Fluency Bar with Milestones */}
                      <div className="space-y-1">
                        <div className="h-2.5 bg-[#a88a59] border border-[#5c4022] relative overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${flu}%`,
                              background: 'linear-gradient(90deg, #8c3123 0%, #9e6b18 55%, #2d6b38 100%)',
                            }}
                          />
                          <div className="absolute left-[25%] top-0 bottom-0 w-px bg-[#24150a]/60" aria-hidden="true" />
                          <div className="absolute left-[50%] top-0 bottom-0 w-px bg-[#24150a]/60" aria-hidden="true" />
                          <div className="absolute left-[85%] top-0 bottom-0 w-px bg-[#24150a]/60" aria-hidden="true" />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9px] font-mono-tabular">
                          <span className={flu >= 25 ? 'text-[#1c5227] font-bold' : 'text-[#5c4329]'}>
                            {flu >= 25 ? '✓' : '○'} 25% Trade/Quests
                          </span>
                          <span className={flu >= 50 ? 'text-[#1c5227] font-bold' : 'text-[#5c4329]'}>
                            {flu >= 50 ? '✓' : '○'} 50% Full Prices/Romance
                          </span>
                          <span className={flu >= 85 ? 'text-[#1c5227] font-bold' : 'text-[#5c4329]'}>
                            {flu >= 85 ? '✓' : '○'} 85% Fluent
                          </span>
                        </div>
                      </div>

                      {/* 3-Tier Study Material Checklist */}
                      <div className="space-y-1.5 pt-1 border-t border-[#8c6b3f]/45">
                        <div className="font-display text-[11px] font-bold text-[#3b2214]">
                          Study Materials (3 Tiers)
                        </div>
                        {studyBooks.map((book) => {
                          const owned = inventory.find((i) => i.id === book.id)?.count ?? 0;
                          const outgrown = flu >= book.maxFluency && charges >= 3;
                          return (
                            <div
                              key={book.id}
                              className="p-1.5 bg-[#dec9a0]/55 border border-[#8c6b3f]/55 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-start gap-2 min-w-0">
                                {ITEM_SPRITES[book.id] && (
                                  <div className="w-7 h-7 bg-[#24170c] border border-[#6e522e] flex items-center justify-center shrink-0">
                                    <PixelCanvasIcon grid={ITEM_SPRITES[book.id]} size={20} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-[#24150a] truncate">
                                    {book.name}{' '}
                                    {owned > 0 && (
                                      <span className="font-mono-tabular text-[#1c5227]">(×{owned})</span>
                                    )}
                                  </div>
                                  <div className="text-[9px] font-mono-tabular text-[#573d24]">
                                    {book.tierLabel} · +{book.fluencyGain}% (to {book.maxFluency}%) · +{book.studyCharges} Prep
                                  </div>
                                  <div className="text-[9px] italic text-[#63492c] truncate">
                                    {book.whereToFind}
                                  </div>
                                </div>
                              </div>
                              {owned > 0 && onStudyLanguageBook ? (
                                <button
                                  type="button"
                                  disabled={outgrown}
                                  onClick={() => {
                                    const res = onStudyLanguageBook(book.id);
                                    setStudyFeedback({ ok: res.ok, text: res.message });
                                  }}
                                  className="px-2 py-1 text-[10px] font-semibold bg-[#1f542e] hover:bg-[#2a6e3d] border border-[#12331b] text-[#f2fae8] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                                >
                                  {outgrown ? 'Outgrown' : 'Study Now'}
                                </button>
                              ) : (
                                <span className="text-[9px] font-mono-tabular text-[#6e5536] whitespace-nowrap shrink-0">
                                  {flu >= book.maxFluency ? 'Mastered tier' : '0 in pack'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Phrasebook & Vocabulary Cards */}
                      <div className="space-y-1 pt-1 border-t border-[#8c6b3f]/45">
                        <div className="font-display text-[11px] font-bold text-[#3b2214]">
                          Phrasebook &amp; Gestures
                        </div>
                        {phrases.map((entry, idx) => {
                          const unlocked = flu >= entry.unlockFluency;
                          return (
                            <div
                              key={idx}
                              className={`p-1.5 border text-[10px] ${
                                unlocked
                                  ? 'bg-[#e6d5b2]/60 border-[#8c6b3f]/50'
                                  : 'bg-[#bda273]/40 border-[#7d6038]/50 text-[#5c4329]'
                              }`}
                            >
                              {unlocked ? (
                                <>
                                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                                    <span className="font-display font-bold text-[#24150a]">
                                      &ldquo;{entry.phrase}&rdquo;
                                    </span>
                                    <span className="font-mono-tabular text-[9px] text-[#6e1a17]">
                                      [{entry.pronunciation}]
                                    </span>
                                  </div>
                                  <div className="text-[#2d1e12]">{entry.meaning}</div>
                                  <div className="text-[9px] italic text-[#573d24]">
                                    Gesture: {entry.gesture}
                                  </div>
                                </>
                              ) : (
                                <div className="flex items-center gap-1.5 italic">
                                  <Lock className="w-3 h-3 shrink-0" />
                                  <span>
                                    Locked phrase — reach {entry.unlockFluency}% {langMeta.shortName} fluency to decipher
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })() : tab === 'saga' ? (
                <div className="py-2 space-y-3 text-[#2d1e12]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#4a321c] font-semibold">
                      <span>
                        {originKind === 'monster'
                          ? 'Threefold War · Path of the Wildborn'
                          : originKind === 'animal'
                            ? 'Threefold War · Path of the Wilds'
                            : 'Threefold War · Path of Civilization'}
                      </span>
                      <span>
                        Malgorth Defeated:{' '}
                        <strong className="text-[#6e1a17]">{demonKingDefeatedCount}</strong>
                      </span>
                    </div>
                    <p className="text-[11px] italic text-[#5c3b1e] leading-snug">
                      Your deeds, allegiances, and conversations with people across the five provinces shape the First Flame and the realm&apos;s eventual age.
                    </p>
                  </div>

                  {/* The First Flame Resonance */}
                  <div className="p-2 bg-[#c9b082]/45 border border-[#7c5c32] space-y-1.5">
                    <div className="text-[10px] font-display font-bold uppercase tracking-wider text-[#5c2b10]">
                      The First Flame · Three Fractured Aspects
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular">
                      {(['order', 'instinct', 'balance'] as const).map((aspectKey) => {
                        const asp = FIRST_FLAME_ASPECTS[aspectKey];
                        const val = firstFlameShards?.[aspectKey] ?? 0;
                        return (
                          <div key={aspectKey} className="bg-[#f5e7c6]/60 border border-[#8c6b3f] px-2 py-1">
                            <div className="font-bold text-[#2b170c]">{asp.name}</div>
                            <div className="text-[#5c4329]">{asp.pillar}</div>
                            <div className="font-bold text-[#6e1a17]">{val}/3</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Threefold War Endings */}
                  {onResolveThreefoldEnding && (
                    <div className="p-2.5 bg-[#c9b082]/45 border border-[#7c5c32] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#5c2b10]">
                          Destiny of the Realm · Three Endings
                        </span>
                        {threefoldEnding && (
                          <span className="text-[10px] font-mono-tabular font-bold text-[#1f5e32]">
                            {THREEFOLD_ENDINGS[threefoldEnding].title}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1">
                        {(['age_of_civilization', 'age_of_wildborn', 'age_of_balance'] as const).map((eid) => {
                          const meta = THREEFOLD_ENDINGS[eid];
                          const chosen = threefoldEnding === eid;
                          return (
                            <div
                              key={eid}
                              className="flex items-center justify-between gap-2 bg-[#f5e7c6]/55 border border-[#8c6b3f] px-2 py-1.5 text-[11px]"
                            >
                              <div className="min-w-0">
                                <div className="font-display font-bold text-[#24150a] truncate">{meta.title}</div>
                                <div className="text-[10px] text-[#5c4329] truncate">{meta.subtitle}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = onResolveThreefoldEnding(eid);
                                  setEndingNotice(res.message);
                                }}
                                className={`px-2 py-1 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                                  chosen
                                    ? 'bg-[#2c5c34] border-[#1b3a20] text-[#f5eed4]'
                                    : 'bg-[#3b2214] hover:bg-[#522f1c] border-[#8c6534] text-[#f5e3ba]'
                                }`}
                              >
                                {chosen ? 'Chosen' : 'Inaugurate'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      {endingNotice && (
                        <div className="text-[10px] font-mono-tabular text-[#5c2b10] font-semibold">
                          {endingNotice}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Living World Consequences & Post-Ending World State */}
                  <div className="p-2.5 bg-[#c9b082]/45 border border-[#7c5c32] space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#5c2b10]">
                        Living World Consequences
                      </span>
                      <span className="text-[10px] font-mono-tabular font-bold text-[#6e1a17]">
                        {conseqProfile.karmaTitle} (Honor {conseqProfile.honorScore})
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular">
                      <div className="bg-[#f5e7c6]/60 border border-[#8c6b3f] px-2 py-1">
                        <div className="text-[#5c4329]">Shop Rates</div>
                        <div className="font-bold text-[#2b170c]">{Math.round(conseqProfile.shopPriceMult * 100)}%</div>
                      </div>
                      <div className="bg-[#f5e7c6]/60 border border-[#8c6b3f] px-2 py-1">
                        <div className="text-[#5c4329]">Town Watch</div>
                        <div className="font-bold text-[#2b170c] capitalize">{conseqProfile.guardAlertLevel}</div>
                      </div>
                      <div className="bg-[#f5e7c6]/60 border border-[#8c6b3f] px-2 py-1">
                        <div className="text-[#5c4329]">Leaning Fate</div>
                        <div className="font-bold text-[#2b170c] truncate">
                          {THREEFOLD_ENDINGS[conseqProfile.recommendedEnding].title.replace('The Age of ', '')}
                        </div>
                      </div>
                    </div>
                    <ul className="space-y-0.5 text-[10px] text-[#352212] leading-snug">
                      {conseqProfile.consequenceLines.map((line, idx) => (
                        <li key={idx}>• {line}</li>
                      ))}
                    </ul>
                    {/* 3-Axis World Balance Ledger */}
                    <div className="pt-1.5 mt-1 border-t border-[#7c5c32]/50 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-display font-bold text-[#4a2610]">
                        <span>World Balance</span>
                        <span className="font-mono-tabular text-[#6e1a17]">{balanceSummary.eraTag}</span>
                      </div>
                      <div className="space-y-1 text-[9px] font-mono-tabular text-[#3d2815]">
                        {[
                          { left: 'Chaos', right: 'Order', val: balanceSummary.balance.orderChaos, label: balanceSummary.orderLabel },
                          { left: 'Ruthless', right: 'Mercy', val: balanceSummary.balance.mercyRuthless, label: balanceSummary.mercyLabel },
                          { left: 'Wildborn', right: 'Mortal', val: balanceSummary.balance.mortalWildborn, label: balanceSummary.kinLabel },
                        ].map((ax) => {
                          const pos = Math.round(((ax.val + 100) / 200) * 100);
                          return (
                            <div key={ax.left} className="space-y-0.5">
                              <div className="flex justify-between">
                                <span>{ax.left}</span>
                                <span className="font-semibold">
                                  {ax.label} ({ax.val > 0 ? `+${ax.val}` : ax.val})
                                </span>
                                <span>{ax.right}</span>
                              </div>
                              <div className="h-2 bg-[#b99b6a] border border-[#5c4022] relative">
                                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#5c4022]/70" />
                                <div
                                  className="absolute top-[-1px] bottom-[-1px] w-2 bg-[#6e1a17] border border-[#f5e7c6]"
                                  style={{ left: `calc(${pos}% - 4px)` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {consequences?.choiceHistory && consequences.choiceHistory.length > 0 && (
                        <div className="pt-1 space-y-0.5">
                          <div className="text-[9px] font-display font-bold uppercase tracking-wider text-[#5c3518]">
                            Recent Decisions
                          </div>
                          {consequences.choiceHistory.slice(0, 4).map((rec, rIdx) => (
                            <div key={rIdx} className="text-[9px] text-[#352212] leading-snug bg-[#f5e7c6]/50 border border-[#8c6b3f]/60 px-1.5 py-0.5">
                              <span className="font-semibold text-[#5c2b10]">Day {rec.day} · {rec.questTitle}:</span>{' '}
                              {rec.choiceLabel}
                              {rec.summary ? <span className="text-[#61472c]"> ({rec.summary})</span> : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {postWorld.active && (
                      <div className="mt-1 pt-1.5 border-t border-[#7c5c32]/50 space-y-1">
                        <div className="text-[10px] font-display font-bold text-[#1f5e32]">
                          Active Post-Ending World: {postWorld.headline}
                        </div>
                        <p className="text-[10px] text-[#2b170c] leading-snug">{postWorld.worldSummary}</p>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono-tabular text-[#4a321c]">
                          <span>Caravans {Math.round(postWorld.caravanMultiplier * 100)}%</span>
                          <span>Hostiles {Math.round(postWorld.hostileSpawnMult * 100)}%</span>
                          <span>Regen {Math.round(postWorld.regenBonusMult * 100)}%</span>
                          {postWorld.monsterAggroTruce && <span>Warren Truce Active</span>}
                          {postWorld.bloodMoonDampened && <span>Blood Moons Dampened</span>}
                        </div>
                      </div>
                    )}
                  </div>

                  {onSummonDemonKing && (
                    <button
                      type="button"
                      onClick={() => {
                        onSummonDemonKing();
                        onClose();
                      }}
                      className="rpg-btn-crimson w-full py-2 px-3 text-[11px] font-display font-bold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Skull className="w-3.5 h-3.5 shrink-0" />
                      <span>Sound Sovereign&apos;s Warhorn (Summon Demon King)</span>
                    </button>
                  )}
                </div>
              ) : tab === 'events' ? (
                <div className="py-2 space-y-3 text-[#2d1e12]">
                  {activeWorldEvent ? (
                    <div className="p-2.5 bg-[#c9ab78]/55 border border-[#7a2920] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono-tabular font-bold uppercase text-[#7a1916] inline-flex items-center gap-1">
                          <Flame className="w-3 h-3" /> Active Event
                        </span>
                        <span className="text-[11px] font-mono-tabular font-bold text-[#3b1b12]">
                          {formatTimer(activeWorldEvent.remainingSec)}
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-[#24150a]">
                        {activeWorldEvent.title}
                      </div>
                      <div className="text-[11px] italic text-[#5c3b1e]">
                        {activeWorldEvent.subtitle}
                      </div>
                      <p className="text-[11px] text-[#352212] leading-snug">
                        {activeWorldEvent.description}
                      </p>
                      <div className="text-[11px] font-mono-tabular text-[#4a321c] pt-1 border-t border-[#8c6b3f]/45 flex flex-wrap items-center justify-between gap-1">
                        <span>
                          {activeWorldEvent.objectiveLabel}:{' '}
                          <strong>
                            {activeWorldEvent.progress}/{activeWorldEvent.targetCount}
                          </strong>
                        </span>
                        <span>
                          ({activeWorldEvent.centerTx}, {activeWorldEvent.centerTy})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-mono-tabular text-[#4a3118]">
                        <span className="inline-flex items-center gap-1 bg-[#2b1d12] px-1.5 py-0.5 border border-[#7c5c32]">
                          <CoinAmount copper={activeWorldEvent.rewardGold} />
                        </span>
                        <span>+{activeWorldEvent.rewardXp} XP</span>
                        {activeWorldEvent.rewardSoulShards ? (
                          <span className="text-[#5d267a] font-semibold">
                            +{activeWorldEvent.rewardSoulShards} Soul Shards
                          </span>
                        ) : null}
                        {activeWorldEvent.rewardRep && (
                          <span>
                            +{activeWorldEvent.rewardRep.amount}{' '}
                            {FACTION_DETAILS[activeWorldEvent.rewardRep.faction]?.shortName ??
                              activeWorldEvent.rewardRep.faction}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] italic text-[#5c4329]">
                      The frontier is quiet right now. Scout a dynamic event or invoke an Abyssal Rift to test your mettle.
                    </p>
                  )}

                  {onTriggerWorldEvent && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onTriggerWorldEvent('burning_forest');
                          onClose();
                        }}
                        className="px-2.5 py-2 bg-[#4d2810] hover:bg-[#663616] border border-[#b06c28] text-[#fcebd2] text-[11px] font-display font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5 text-[#f7a84a]" />
                        Burning Forest
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onTriggerWorldEvent();
                          onClose();
                        }}
                        className="px-2.5 py-2 bg-[#3b2214] hover:bg-[#522f1c] border border-[#8c6534] text-[#f5e3ba] text-[11px] font-display font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#f2cf78]" />
                        Scout Frontier Event
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onTriggerWorldEvent('crimson_rift');
                          onClose();
                        }}
                        className="px-2.5 py-2 bg-[#5c1614] hover:bg-[#781f1c] border border-[#a83e36] text-[#fce8e3] text-[11px] font-display font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5 text-[#f59c7f]" />
                        Invoke Abyssal Rift
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5 pt-1 border-t border-[#8c6b3f]/45">
                    <div className="font-display text-xs font-bold text-[#3b2214]">
                      Recent Frontier Events ({completedEvents.length})
                    </div>
                    {completedEvents.length === 0 ? (
                      <p className="text-[11px] italic text-[#5c4329]">
                        No completed world events recorded in this realm yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#8c6b3f]/35">
                        {[...completedEvents].reverse().slice(0, 12).map((rec) => (
                          <div
                            key={rec.id}
                            className="py-1.5 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <span className="font-display font-bold text-[#24150a] truncate block">
                                {rec.title}
                              </span>
                              <span className="text-[10px] font-mono-tabular text-[#61472c]">
                                Day {rec.day}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-mono-tabular font-bold uppercase shrink-0 ${
                                rec.outcome === 'cleared' || rec.outcome === 'blessed'
                                  ? 'text-[#1f5e32]'
                                  : 'text-[#8c1b18]'
                              }`}
                            >
                              {rec.outcome}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : tab === 'options' ? (
                <div className="py-2 space-y-3 text-[#2d1e12]">
                  {onToggleHillStairIndicators && (
                    <div className="flex items-start justify-between gap-3 py-2 border-b border-[#8c6b3f]/35">
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#3b2214]">
                          Hill Stair Indicators
                        </div>
                        <p className="text-[11px] leading-snug text-[#5c4329] mt-0.5">
                          Show ridge chevrons on back and side stairs, nearest-stair arrows when bumping cliffs, and gold minimap stair markers.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showHillStairIndicators}
                        onClick={onToggleHillStairIndicators}
                        className={`px-3 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                          showHillStairIndicators
                            ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                            : 'bg-[#5c4935] text-[#e6d5b5] border-[#3a2d20]'
                        }`}
                      >
                        {showHillStairIndicators ? 'On' : 'Off'}
                      </button>
                    </div>
                  )}
                  {onToggleMute && (
                    <div className="flex items-start justify-between gap-3 py-2 border-b border-[#8c6b3f]/35">
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#3b2214]">
                          Sound Effects &amp; Master Audio
                        </div>
                        <p className="text-[11px] leading-snug text-[#5c4329] mt-0.5">
                          Mute or restore all combat, crafting, and ambient audio.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!muted}
                        onClick={onToggleMute}
                        className={`px-3 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                          !muted
                            ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                            : 'bg-[#6e1a17] text-[#fcf1d4] border-[#3d0e0c]'
                        }`}
                      >
                        {muted ? 'Muted' : 'On'}
                      </button>
                    </div>
                  )}
                  {onToggleMusic && (
                    <div className="flex items-start justify-between gap-3 py-2 border-b border-[#8c6b3f]/35">
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#3b2214]">
                          Realm Music
                        </div>
                        <p className="text-[11px] leading-snug text-[#5c4329] mt-0.5">
                          {musicTrack
                            ? `Now Playing: ${musicTrack.title} (${musicTrack.index + 1}/${musicTrack.total} · ${musicTrack.subtitle})`
                            : 'Toggle regional overworld, night, and tavern hearth playlists.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onNextMusicTrack && musicEnabled && musicTrack && musicTrack.total > 1 && (
                          <button
                            type="button"
                            onClick={onNextMusicTrack}
                            className="px-2.5 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase border bg-[#e2cea9] hover:bg-[#d8bf93] text-[#3b2214] border-[#7a5b35] cursor-pointer transition-colors"
                          >
                            Next Song
                          </button>
                        )}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={musicEnabled}
                          onClick={onToggleMusic}
                          className={`px-3 py-1.5 text-[11px] font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                            musicEnabled
                              ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                              : 'bg-[#5c4935] text-[#e6d5b5] border-[#3a2d20]'
                          }`}
                        >
                          {musicEnabled ? 'On' : 'Off'}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="py-2 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-xs font-bold text-[#3b2214]">
                          NPC &amp; Narrator Voice Acting
                        </div>
                        <p className="text-[11px] leading-snug text-[#5c4329] mt-0.5">
                          {voiceState.mode === 'offline'
                            ? 'Anime (No-Key TTS): 10 sampled anime voice actors reading every dialogue line word-for-word (plus offline fallback) — zero AI key required.'
                            : voiceState.mode === 'browser'
                              ? 'Speech: Instant device text-to-speech tuned per character gender, race, and mood.'
                              : voiceState.mode === 'auto'
                                ? 'Auto: Uses optional Studio AI voices when configured, automatically falling back to Offline Anime voices.'
                                : voiceState.mode === 'gemini'
                                  ? 'Studio AI: Dedicated Gemini expressive voice acting for NPCs, merchants, and intro.'
                                  : 'Off: Classic retro dialogue blips only.'}
                        </p>
                        {voiceState.error && voiceState.mode !== 'off' && (
                          <p className="text-[10px] text-[#7a3c16] mt-0.5">{voiceState.error}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        {(
                          [
                            { id: 'offline', label: 'Anime' },
                            { id: 'browser', label: 'Speech' },
                            { id: 'auto', label: 'Auto' },
                            { id: 'gemini', label: 'Studio' },
                            { id: 'off', label: 'Off' },
                          ] as { id: VoiceMode; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => voiceActing.setMode(opt.id)}
                            className={`px-2 py-1.5 text-[10px] font-display font-bold tracking-wider uppercase border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                              voiceState.mode === opt.id
                                ? opt.id === 'off'
                                  ? 'bg-[#6e1a17] text-[#fcf1d4] border-[#3d0e0c]'
                                  : 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                                : 'bg-[#e2cea9] hover:bg-[#d8bf93] text-[#3b2214] border-[#7a5b35]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="p-2 bg-[#ead7b2]/75 border border-[#8c6b3f]/40">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#4f3319]">
                          Sample Offline Anime Cast ({OFFLINE_ANIME_CAST_LIST.length} Bundled Voices)
                        </span>
                        {voiceState.speaking && (
                          <button
                            type="button"
                            onClick={() => voiceActing.stop()}
                            className="px-2 py-0.5 text-[10px] font-display font-bold uppercase border bg-[#6e1a17] text-[#fcf1d4] border-[#3d0e0c] cursor-pointer"
                          >
                            Stop
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {OFFLINE_ANIME_CAST_LIST.map((cast) => {
                          const isPlaying =
                            voiceState.speaking && voiceState.activeCastId === cast.id;
                          return (
                            <button
                              key={cast.id}
                              type="button"
                              onClick={() => {
                                if (isPlaying) {
                                  voiceActing.stop();
                                } else {
                                  void voiceActing.previewAnimeCast(cast.id);
                                }
                              }}
                              className={`flex items-center justify-between gap-2 px-2 py-1.5 text-left border cursor-pointer transition-colors ${
                                isPlaying
                                  ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                                  : 'bg-[#f6ebd4] hover:bg-[#ecd8b1] text-[#3b2214] border-[#8c6b3f]/50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] font-display font-bold truncate">
                                  {cast.name}
                                </div>
                                <div
                                  className={`text-[10px] truncate ${
                                    isPlaying ? 'text-[#d9ecd9]' : 'text-[#5c4329]'
                                  }`}
                                >
                                  {cast.role}
                                </div>
                              </div>
                              <Volume2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isPlaying ? 'animate-pulse text-[#f5eed4]' : 'text-[#6e4e2d]'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ) : tab === 'relations' ? (
                <div className="py-2 space-y-3 text-[#2d1e12]">
                  <div>
                    <div className="font-display text-xs font-bold text-[#6e1a17] mb-1">
                      Household &amp; Children ({childrenList.length})
                    </div>
                    {homeStatus && (
                      <div className="mb-1.5 text-[11px] font-mono-tabular text-[#5c4329]">
                        Homestead: {homeStatus.hasHouse ? 'Enclosed House Ready' : 'No Enclosed House'} ·{' '}
                        {homeStatus.hasBed ? 'Wooden Bed Ready' : 'No Wooden Bed'}
                      </div>
                    )}
                    {pregnancy && (
                      <div className="mb-1.5 p-2 bg-[#c99cb0]/35 border border-[#8a4562]/55 text-xs text-[#4f162d]">
                        <strong>Expecting a Child</strong> with {pregnancy.spouseNpcName} · Trimester {pregnancy.trimester}/3 (Due Day {pregnancy.dueDay})
                      </div>
                    )}
                    {pendingAdoption && (
                      <div className="mb-1.5 p-2 bg-[#9ec29d]/35 border border-[#3d6b42]/55 text-xs text-[#19401d]">
                        <strong>Adoption Petition Approved</strong> with {pendingAdoption.spouseNpcName} · Escort arrives Day {pendingAdoption.arrivalDay}
                      </div>
                    )}
                    {!spouseNpcId && childrenList.length === 0 && !pregnancy && !pendingAdoption ? (
                      <p className="text-[11px] italic text-[#5c4329]">
                        Not yet wed. Build friendship and romance over several days, build an enclosed house with a wooden bed, then wed and raise children through all five growth stages.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {childrenList.map((ch) => (
                          <div key={ch.id} className="p-2 bg-[#c9b082]/45 border border-[#8c6b3f]/60 text-xs">
                            <div className="font-display font-bold text-[#2b170c]">
                              {ch.name} · {getChildStageLabel(ch.stage)}
                            </div>
                            <div className="text-[11px] text-[#5c4329] font-mono-tabular">
                              {ch.personality} · Skill: {ch.learnedSkill} · Affection {ch.affection}/100 · Play {ch.playfulness}/100
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="font-display text-xs font-bold text-[#3b2214] mb-1">
                      Townsfolk Bonds ({relationships.length})
                    </div>
                    {relationships.length === 0 ? (
                      <p className="text-[11px] italic text-[#5c4329]">
                        Speak, trade, gift, or duel with townsfolk to record friendships, romances, and rivalries.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {relationships.map((r) => {
                          const meta = RELATION_STATUS_META[r.status];
                          return (
                            <div key={r.npcId} className="p-2 bg-[#cfb485]/35 border border-[#8c6b3f]/45 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display font-bold text-[#24150a] truncate">
                                  {r.married ? '♥ ' : ''}{r.npcName}
                                </span>
                                <span className="text-[11px] font-semibold shrink-0" style={{ color: r.affinity < 0 ? '#8c1b18' : '#1f542e' }}>
                                  {meta.label}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-tabular text-[#573d24] mt-0.5">
                                Affinity {r.affinity >= 0 ? `+${r.affinity}` : r.affinity}
                                {r.romance > 0 ? ` · Romance ${r.romance}` : ''}
                                {r.duelsWon + r.duelsLost > 0 ? ` · Duels ${r.duelsWon}W-${r.duelsLost}L` : ''}
                                {r.townName ? ` · ${r.townName}` : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {languages && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="font-display text-xs font-bold text-[#3b2214]">
                          Known Tongues (6 Realms)
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('tongues')}
                          className="text-[10px] font-semibold text-[#6e1a17] underline cursor-pointer"
                        >
                          Open Study Desk →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {ALL_LANGUAGE_IDS.map((lid) => {
                          const meta = LANGUAGE_META[lid];
                          const val = Math.max(0, Math.min(100, Math.round(languages[lid] ?? 0)));
                          const tier = getComprehensionTier(val);
                          return (
                            <button
                              key={lid}
                              type="button"
                              onClick={() => {
                                setSelectedLang(lid);
                                setStudyFeedback(null);
                                setTab('tongues');
                              }}
                              className="text-left p-1.5 bg-[#cfb485]/35 hover:bg-[#c4a56f]/55 border border-[#8c6b3f]/45 text-[11px] cursor-pointer transition-colors"
                            >
                              <div className="flex items-center justify-between gap-1 font-mono-tabular">
                                <span className="font-bold text-[#24150a] truncate">{meta.name}</span>
                                <span className="text-[#5c3b1e] shrink-0">
                                  {val}% · {tier.label}
                                </span>
                              </div>
                              <div className="h-1.5 bg-[#b89b6a] border border-[#6e522e] mt-1">
                                <div className="h-full bg-[#3d6b42]" style={{ width: `${val}%` }} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : tab === 'chronicle' ? (
                chronicles.length === 0 ? (
                  <p className="py-8 text-center text-xs italic text-[#5c4329]">
                    No chronicle entries inked yet. Explore the realm to begin your tale.
                  </p>
                ) : (
                  [...chronicles].reverse().map((entry) => (
                    <div key={entry.id} className="py-2 text-xs leading-relaxed text-[#2d1e12]">
                      <span
                        className={`font-display font-bold ${
                          entry.tone === 'omen'
                            ? 'text-[#8c1b18]'
                            : entry.tone === 'god'
                              ? 'text-[#6e4b10]'
                              : entry.tone === 'coop'
                                ? 'text-[#1c5752]'
                                : 'text-[#4a3118]'
                        }`}
                      >
                        {entry.speaker}:{' '}
                      </span>
                      <span>{entry.text}</span>
                    </div>
                  ))
                )
              ) : listQuests.length === 0 ? (
                <div className="py-8 text-center space-y-2.5">
                  <p className="text-xs italic text-[#5c4329]">
                    {tab === 'claimed'
                      ? 'No bounties have been sealed and claimed yet.'
                      : 'No active contracts yet. Speak with NPCs (Favor) or draw a Guild Notice Bounty below.'}
                  </p>
                  {tab === 'active' && (
                    <button
                      type="button"
                      onClick={onGenerateOfflineQuest}
                      className="px-3 py-1.5 bg-[#3b2214] hover:bg-[#522f1c] border border-[#8c6534] text-[#f5e3ba] text-xs font-semibold cursor-pointer"
                    >
                      Take Guild Notice Bounty
                    </button>
                  )}
                </div>
              ) : (
                listQuests.map((q) => {
                  const isCurrent = selectedQuest?.id === q.id;
                  const isReady = q.completed && !q.claimed;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setSelectedQuestId(q.id)}
                      className={`w-full text-left py-2.5 px-2 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-[#c4a673]/55 text-[#1c1108]'
                          : 'hover:bg-[#cfb485]/40 text-[#2e1e11]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold truncate flex items-center gap-1.5">
                          {isCurrent && <span className="text-[#8a1c19]" aria-hidden="true">▸</span>}
                          <span className="truncate">{q.title}</span>
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#573d24] mt-0.5">
                          {q.progress}/{q.targetCount}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{q.rewardXp} XP</span>
                          {isReady && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="text-[#1f5e32] font-bold">Ready to Claim</span>
                            </>
                          )}
                        </div>
                      </div>
                      {q.claimed ? (
                        <PixelWaxSeal variant="emerald" size={20} title="Claimed" />
                      ) : isReady ? (
                        <PixelWaxSeal variant="gold" size={20} title="Ready to claim" />
                      ) : (
                        <PixelWaxSeal variant="crimson" size={18} title="Active contract" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="pt-2 mt-1 border-t border-[#8c6b3f]/45 flex items-center justify-between text-[10px] font-mono-tabular text-[#61472c]">
              <span>Folio I · Realm Ledger</span>
              <span>{quests.length} recorded</span>
            </div>
          </div>

          {/* RIGHT PAGE: Illuminated Quest Folio Inspection Sheet */}
          <div className="rpg-parchment-right flex flex-col justify-between min-h-0 max-h-[44vh] md:max-h-[58vh] overflow-y-auto rpg-parchment-scroll p-4 md:p-6">
            {selectedQuest ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-[#6e1a17] font-semibold">
                      {getQuestCategoryKicker(selectedQuest)}
                      <span className="mx-1.5 text-[#8c6b3f]" aria-hidden="true">·</span>
                      {selectedQuest.claimed
                        ? 'Sealed & Claimed'
                        : selectedQuest.completed
                          ? 'Awaiting Seal'
                          : 'Active'}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#24150a] leading-snug mt-0.5 text-balance">
                      {selectedQuest.title}
                    </h3>
                  </div>
                  <PixelWaxSeal
                    variant={
                      selectedQuest.claimed
                        ? 'emerald'
                        : selectedQuest.completed
                          ? 'gold'
                          : 'crimson'
                    }
                    size={36}
                    title={selectedQuest.claimed ? 'Claimed' : selectedQuest.completed ? 'Completed' : 'In progress'}
                  />
                </div>

                <PixelFiligreeRule tone="parchment" />

                {/* Manuscript Prose Body with Drop Cap */}
                {(() => {
                  const qFaction = selectedQuest.factionId ?? selectedQuest.rewardRep?.faction;
                  const qLangId = qFaction ? getFactionLanguage(qFaction) : null;
                  const qFluency =
                    qLangId && languages ? Math.max(0, Math.min(100, Math.round(languages[qLangId] ?? 100))) : 100;
                  const isObscured = Boolean(qLangId && !selectedQuest.claimed && qFluency < 85);
                  const bodyText = isObscured && qLangId
                    ? translateCompactSpeech(selectedQuest.description, qLangId, qFluency).text
                    : selectedQuest.description;
                  return (
                    <div className="space-y-2">
                      {isObscured && qLangId && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono-tabular bg-[#d6be93]/70 border border-[#8c6534] px-2 py-1 text-[#5c2b10]">
                          <span>
                            Inscribed in <strong>{LANGUAGE_META[qLangId].name}</strong> · {qFluency}% ({getComprehensionTier(qFluency).label})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLang(qLangId);
                              setStudyFeedback(null);
                              setTab('tongues');
                            }}
                            className="underline font-semibold text-[#6e1a17] cursor-pointer"
                          >
                            Study Tongue
                          </button>
                        </div>
                      )}
                      <p className="text-sm text-[#2c1c10] leading-relaxed">
                        <span className="float-left font-display text-4xl font-extrabold leading-[0.82] pr-2 pt-1 text-[#8a1c19]">
                          {bodyText.charAt(0)}
                        </span>
                        {bodyText.slice(1)}
                      </p>
                    </div>
                  );
                })()}

                {(selectedQuest.contextNote || selectedQuest.giverTownName) && (
                  <div className="clear-both text-[10px] font-mono-tabular text-[#5c3b1e] bg-[#d6be93]/55 border border-[#8c6b3f]/65 px-2.5 py-1">
                    <span className="font-bold">Issuer:</span> {selectedQuest.giverName}
                    {selectedQuest.giverTownName ? ` (${selectedQuest.giverTownName})` : ''}
                    {selectedQuest.contextNote ? ` · ${selectedQuest.contextNote}` : ''}
                  </div>
                )}

                {selectedQuest.hintText && (
                  <p className="clear-both text-xs italic text-[#593c20] border-l-2 border-[#8c6534] pl-2.5 leading-relaxed">
                    {selectedQuest.hintText}
                  </p>
                )}

                {/* Progress Tally Meter */}
                <div className="pt-2 space-y-1.5 clear-both">
                  <div className="flex items-center justify-between text-xs font-mono-tabular text-[#4a321c] font-semibold">
                    <span>Tally Recorded</span>
                    <span>
                      {selectedQuest.progress} / {selectedQuest.targetCount}
                    </span>
                  </div>
                  <div className="h-3.5 bg-[#c2a779] border-2 border-[#5c4022] p-[1px]">
                    <div
                      className="h-full"
                      style={{
                        width: `${progressRatio}%`,
                        background:
                          selectedQuest.claimed || selectedQuest.completed
                            ? 'linear-gradient(180deg, #3c8c53 0%, #1f5430 100%)'
                            : 'linear-gradient(180deg, #b53028 0%, #6e1612 100%)',
                      }}
                    />
                  </div>
                </div>

                {/* Stipend & Honor Ledger */}
                <div className="border-t border-b border-[#8c6b3f]/55 py-3 space-y-1.5">
                  <div className="font-display text-xs font-bold text-[#4a3018]">
                    Base Stipend &amp; Honors
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular text-[#2a1b0e]">
                    {selectedQuest.rewardGold > 0 && (
                      <span className="inline-flex items-center gap-1 bg-[#2b1d12] px-2 py-0.5 border border-[#7c5c32]">
                        <CoinAmount copper={selectedQuest.rewardGold} />
                      </span>
                    )}
                    <span className="font-semibold text-[#5e3a10]">+{selectedQuest.rewardXp} Experience</span>
                    {selectedQuest.rewardSoulShards ? (
                      <span className="font-semibold text-[#5c2575]">
                        +{selectedQuest.rewardSoulShards} Soul Shards
                      </span>
                    ) : null}
                    {selectedQuest.rewardRep && (
                      <span className="text-[#4a3118]">
                        +{selectedQuest.rewardRep.amount}{' '}
                        {FACTION_DETAILS[selectedQuest.rewardRep.faction]?.name ??
                          selectedQuest.rewardRep.faction.replace('_', ' ')}{' '}
                        standing
                      </span>
                    )}
                  </div>
                </div>

                {/* Claim Action — Branching Resolution Choices when present */}
                {selectedQuest.completed && !selectedQuest.claimed && (
                  selectedQuest.choices && selectedQuest.choices.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold text-[#4a1c12]">
                          Choose Resolution &amp; Consequence
                        </span>
                        {selectedQuest.returnToGiver && selectedQuest.giverNpcId && (
                          <span className="text-[10px] font-mono-tabular text-[#1f5430]">
                            Tip: Return to {selectedQuest.giverName} for +4 bonus trust
                          </span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {selectedQuest.choices.map((ch) => {
                          const balTags = formatBalanceShiftTags(ch.balanceShift);
                          const repTags = Object.entries(ch.repDeltas ?? {})
                            .filter(([, d]) => Boolean(d))
                            .map(([fid, d]) => {
                              const short = FACTION_DETAILS[fid as FactionId]?.shortName ?? fid;
                              return `${(d as number) > 0 ? `+${d}` : d} ${short}`;
                            });
                          const estGold = Math.round(selectedQuest.rewardGold * (ch.goldMult ?? 1));
                          const toneBorder =
                            ch.tone === 'noble'
                              ? 'border-[#2f6e3f] bg-[#e6f0e1]/80 hover:bg-[#d8ebd0]'
                              : ch.tone === 'shadow'
                                ? 'border-[#7a2420] bg-[#eed7d2]/80 hover:bg-[#e8c6be]'
                                : ch.tone === 'kindred' || ch.tone === 'wild'
                                  ? 'border-[#4c6e26] bg-[#e8edd6]/80 hover:bg-[#dce6c2]'
                                  : 'border-[#7c5c32] bg-[#f5e7c6]/80 hover:bg-[#ebdab0]';
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => onClaimQuest(selectedQuest.id, ch.id)}
                              className={`w-full text-left p-2.5 border-2 transition-colors cursor-pointer space-y-1 ${toneBorder}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-xs font-bold text-[#24150a]">
                                  {ch.label}
                                </span>
                                <span className="text-[10px] font-mono-tabular font-semibold text-[#4a3018] whitespace-nowrap">
                                  {selectedQuest.rewardGold > 0
                                    ? `${Math.round((ch.goldMult ?? 1) * 100)}% coin`
                                    : `${Math.round((ch.xpMult ?? 1) * 100)}% XP`}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#3b2616] leading-snug">{ch.summary}</p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-tabular text-[#4f341b]">
                                {selectedQuest.rewardGold > 0 && estGold !== selectedQuest.rewardGold && (
                                  <span className="bg-[#2b1d12] px-1.5 py-0.2 border border-[#7c5c32] inline-flex items-center">
                                    <CoinAmount copper={estGold} />
                                  </span>
                                )}
                                {repTags.map((rt, i) => (
                                  <span
                                    key={i}
                                    className={rt.startsWith('-') ? 'text-[#8a1c19] font-semibold' : 'text-[#1e542e] font-semibold'}
                                  >
                                    {rt}
                                  </span>
                                ))}
                                {balTags.map((bt, i) => (
                                  <span key={`b_${i}`} className="text-[#5c2b10]">
                                    [{bt}]
                                  </span>
                                ))}
                                {ch.npcAffinityDelta ? (
                                  <span className={ch.npcAffinityDelta < 0 ? 'text-[#8a1c19]' : 'text-[#1e542e]'}>
                                    {ch.npcAffinityDelta > 0 ? `+${ch.npcAffinityDelta}` : ch.npcAffinityDelta} NPC trust
                                  </span>
                                ) : null}
                                {ch.bountyDelta && ch.bountyDelta < 0 ? (
                                  <span className="text-[#1e542e] font-semibold">
                                    {ch.bountyDelta}c bounty
                                  </span>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(selectedQuest.id)}
                      className="rpg-btn-emerald w-full py-2.5 px-4 text-xs font-display font-bold tracking-wide cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <PixelWaxSeal variant="gold" size={18} />
                      Seal &amp; Claim Bounty
                    </button>
                  )
                )}
                {!selectedQuest.completed && !selectedQuest.claimed && selectedQuest.choices && selectedQuest.choices.length > 0 && (
                  <div className="text-[11px] text-[#593c20] bg-[#d6be93]/40 border border-[#8c6b3f]/50 px-2.5 py-1.5">
                    <span className="font-display font-bold text-[#3d2410]">Consequences Await:</span>{' '}
                    When completed, choose from {selectedQuest.choices.length} branching outcomes that shift faction rivalries, NPC trust, and World Balance.
                  </div>
                )}
                {selectedQuest.claimed && (
                  <div className="p-2.5 bg-[#e6eedf]/75 border border-[#3d7a50] space-y-1 text-xs">
                    <div className="font-mono-tabular text-[#1e542e] font-semibold">
                      {selectedQuest.chosenResolutionLabel
                        ? `Sealed · Choice: ${selectedQuest.chosenResolutionLabel}`
                        : 'Stipend paid in full and entered into the Bastion rolls.'}
                    </div>
                    {selectedQuest.chosenEpilogue && (
                      <p className="text-[11px] italic text-[#2c1c10] leading-snug">
                        &ldquo;{selectedQuest.chosenEpilogue}&rdquo;
                      </p>
                    )}
                    {selectedQuest.worldImpactSummary && (
                      <div className="text-[10px] font-mono-tabular text-[#4a321c]">
                        Impact: {selectedQuest.worldImpactSummary}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="my-auto text-center space-y-2 py-8">
                <div className="flex justify-center">
                  <PixelWaxSeal variant="crimson" size={40} />
                </div>
                <h3 className="font-display text-base font-bold text-[#3b1b12]">
                  Blank Folio
                </h3>
                <p className="text-xs text-[#5c4329] max-w-xs mx-auto leading-relaxed">
                  Select a contract from the left page or ink a new bounty to record its progress here.
                </p>
              </div>
            )}

            {/* Quiet Hero Stamp & Page Footer */}
            <div className="pt-4 mt-4 border-t border-[#8c6b3f]/45 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#61472c]">
              <span>
                {heroName ? `${heroName} · Lv.${heroLevel ?? 1} ${heroClass ?? ''}` : 'Folio II · Contract Sheet'}
                {heroTitle ? ` · ${heroTitle}` : ''}
                {killsTotal !== undefined ? ` · ${killsTotal} foes felled` : ''}
              </span>
              <span>Folio II</span>
            </div>
          </div>
        </div>

        {/* Forged-Iron Sanctuary Pause Bar (Shown in Pause Mode) */}
        {mode === 'pause' && (
          <div className="mt-2.5 pt-2.5 border-t-2 border-[#6e522e] flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveGame();
                  onClose();
                }}
                className="rpg-btn px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <PixelHudIcon name="save" size={15} />
                Save Hero &amp; World
              </button>
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayIntro();
                  }}
                  className="rpg-btn px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  Origin Story
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReturnTitle}
                className="rpg-btn-crimson px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <PixelHudIcon name="exit" size={15} />
                Save &amp; Quit to Title
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wide cursor-pointer whitespace-nowrap"
              >
                Resume
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
