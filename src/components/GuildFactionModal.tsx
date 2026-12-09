import { useMemo, useState } from 'react';
import { X, Shield, Crown, Scale, MapPin, ScrollText, FilePlus2, Lock, Check, GitBranch, Flag } from 'lucide-react';
import {
  CharacterSave,
  FactionId,
  PlayerFactionProfile,
  Quest,
  StrongholdMarker,
  WorldConsequences,
} from '../types/game';
import {
  getFactionDiscount,
  getFactionStanding,
  getGuildRankLabel,
} from '../engine/catalog';
import {
  ALL_FACTION_IDS,
  FACTION_DETAILS,
  FactionGroup,
  getAnimalFactionStanding,
  getFactionRankTitle,
  isAnimalRace,
} from '../engine/isekaiSaga';
import { getFactionQuestBoard } from '../engine/questGen';
import { getWorldBalanceSummary } from '../engine/questConsequences';
import {
  getComprehensionTier,
  getFactionLanguage,
  LANGUAGE_META,
  normalizeLanguageMap,
  translateCompactSpeech,
} from '../engine/languages';
import { CoinAmount } from './CoinAmount';
import { HeraldicCrestPreview } from './HeraldicCrestPreview';
import { PixelCornerRivets, PixelFiligreeRule, PixelHudIcon, PixelWaxSeal } from './MedievalChrome';

interface GuildFactionModalProps {
  character: CharacterSave;
  day?: number;
  activeQuests?: Quest[];
  consequences?: WorldConsequences;
  playerFaction?: PlayerFactionProfile | null;
  strongholds?: StrongholdMarker[];
  onPledgeAllegiance: (factionId: FactionId) => void;
  onAcceptFactionQuest?: (factionId: FactionId, preferredTitle?: string) => void;
  onClose: () => void;
}

type FilterTab = 'all' | FactionGroup;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: `All (${ALL_FACTION_IDS.length})` },
  { id: 'civic', label: 'Civic & Crown' },
  { id: 'arcane_wild', label: 'Arcane & Wild' },
  { id: 'shadow_horde', label: 'Shadow & Horde' },
];

const STANDING_TIERS = [
  { label: 'Hostile / Unfriendly', range: 'Below 0', effect: 'Merchants refuse trade; cannot pledge allegiance' },
  { label: 'Neutral', range: '0 – 29', effect: 'Standard market prices (100%)' },
  { label: 'Friendly', range: '30 – 79', effect: '10% trade discount at faction stalls' },
  { label: 'Honored', range: '80 – 149', effect: '20% trade discount & diplomatic favor' },
  { label: 'Exalted', range: '150+', effect: '30% trade discount & highest realm renown' },
];

export function GuildFactionModal({
  character,
  day = 1,
  activeQuests = [],
  consequences,
  playerFaction = null,
  strongholds = [],
  onPledgeAllegiance,
  onAcceptFactionQuest,
  onClose,
}: GuildFactionModalProps) {
  const [groupFilter, setGroupFilter] = useState<FilterTab>('all');
  const [selectedBoardFaction, setSelectedBoardFaction] = useState<FactionId | null>(null);
  const [contractNotice, setContractNotice] = useState<string | null>(null);

  const playerLangs = useMemo(
    () => normalizeLanguageMap(character.race, character.languages),
    [character.race, character.languages]
  );
  const rankLabel = getGuildRankLabel(character.guildPoints);
  const activeAllegiance = character.allegianceFaction
    ? FACTION_DETAILS[character.allegianceFaction] ?? null
    : null;
  const balanceSummary = useMemo(
    () => getWorldBalanceSummary(consequences?.worldBalance),
    [consequences?.worldBalance]
  );
  const activeQuestTitles = useMemo(
    () => activeQuests.filter((q) => !q.claimed).map((q) => q.title),
    [activeQuests]
  );
  const selectedBoardEntries = useMemo(() => {
    if (!selectedBoardFaction) return [];
    return getFactionQuestBoard(
      selectedBoardFaction,
      day,
      character.stats.level,
      {
        playerRace: character.race,
        playerGender: character.gender ?? 'male',
        playerName: character.name,
        factions: character.factions,
        allegianceFaction: character.allegianceFaction ?? null,
        worldBalance: consequences?.worldBalance,
      },
      activeQuestTitles
    );
  }, [selectedBoardFaction, day, character, consequences?.worldBalance, activeQuestTitles]);

  const visibleFactions = useMemo(() => {
    const all = ALL_FACTION_IDS.map((id) => FACTION_DETAILS[id]);
    if (groupFilter === 'all') return all;
    return all.filter((f) => f.group === groupFilter);
  }, [groupFilter]);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[92vh] overflow-y-auto flex flex-col">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="guild" size={24} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f5e7c6]">
                Realm Factions &amp; Standings
              </h2>
              <p className="text-xs text-[#bfa989] font-mono-tabular">
                Guild Rank: <span className="text-[#f2cf78] font-semibold">{rankLabel}</span> ({character.guildPoints} pts)
                <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                Allegiance:{' '}
                <span
                  className="font-semibold"
                  style={{ color: activeAllegiance ? activeAllegiance.accentColor : '#e8dcc5' }}
                >
                  {activeAllegiance ? activeAllegiance.name : 'Unpledged Freeblade'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close factions"
            className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Group Filter Strip */}
        <div className="px-5 py-2.5 bg-[#15100c] border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((t) => {
              const selected = groupFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGroupFilter(t.id)}
                  className={`px-3 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                    selected
                      ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8]'
                      : 'bg-[#1c1510] border-[#3a2d1e] text-[#bfa989] hover:text-[#f5ead4] hover:border-[#6e5636]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          {contractNotice && (
            <span className="text-[11px] font-mono-tabular text-[#f2cf78]">
              {contractNotice}
            </span>
          )}
        </div>

        <div className="p-4 md:p-5 space-y-5">
          {/* Player-Founded Faction & Claimed Settlements */}
          {playerFaction ? (
            <div className="rpg-inset p-3.5 border border-[#967038] bg-[#1a140d] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="rpg-slot w-14 h-14 flex items-center justify-center shrink-0">
                  <HeraldicCrestPreview crest={playerFaction.crest} size={44} />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#cfa15a]">
                    Your Founded Faction · Day {playerFaction.foundedDay}
                  </div>
                  <div className="font-display text-base font-bold text-[#f7ead1] truncate">
                    {playerFaction.name}
                  </div>
                  {playerFaction.motto && (
                    <div className="text-xs italic text-[#cbb692] truncate">
                      &ldquo;{playerFaction.motto}&rdquo;
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
                <span className="px-2.5 py-1 bg-[#120d09] border border-[#4a3925] text-[#f0cf7b] inline-flex items-center gap-1.5">
                  <Flag className="w-3.5 h-3.5" />
                  {strongholds.length} Claimed Stronghold{strongholds.length === 1 ? '' : 's'}
                </span>
                {strongholds.slice(0, 3).map((sh) => {
                  const cb = sh.claimBounds;
                  const dims = cb ? `${cb.maxTx - cb.minTx + 1}×${cb.maxTy - cb.minTy + 1}` : '24×24';
                  return (
                    <span
                      key={sh.id}
                      className="px-2 py-1 bg-[#120d09] border border-[#3a2d1e] text-[#dfd3bc]"
                    >
                      {sh.name} ({sh.tx},{sh.ty}) · {dims}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rpg-inset px-3.5 py-2.5 border border-[#4a3925] text-xs text-[#cbb692] flex items-center gap-2.5">
              <Flag className="w-4 h-4 text-[#cfa15a] shrink-0" />
              <span>
                Craft and plant a <strong className="text-[#f5ead4]">Stronghold Banner</strong> on the frontier to design your own heraldic crest, found your own player faction, and claim a 24×24 settlement chunk.
              </span>
            </div>
          )}

          {/* Living World Balance Strip */}
          <div className="rpg-inset p-3.5 space-y-2.5 border border-[#5e472c]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display text-xs font-bold text-[#f2cf78] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                World Balance · <span className="text-[#f6ecd7]">{balanceSummary.eraTag}</span>
              </div>
              <span className="text-[10px] font-mono-tabular text-[#bfa989]">
                Lv.{character.stats.level} {character.race.charAt(0).toUpperCase() + character.race.slice(1)} ({(character.gender ?? 'male') === 'female' ? 'Female' : 'Male'}) · Quests scale to your profile
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[10px] font-mono-tabular">
              {[
                {
                  left: 'Chaos',
                  right: 'Order',
                  val: balanceSummary.balance.orderChaos,
                  label: balanceSummary.orderLabel,
                  leftColor: '#c96b7e',
                  rightColor: '#7cc6f7',
                },
                {
                  left: 'Ruthless',
                  right: 'Mercy',
                  val: balanceSummary.balance.mercyRuthless,
                  label: balanceSummary.mercyLabel,
                  leftColor: '#d97757',
                  rightColor: '#7be0a5',
                },
                {
                  left: 'Wildborn',
                  right: 'Mortal',
                  val: balanceSummary.balance.mortalWildborn,
                  label: balanceSummary.kinLabel,
                  leftColor: '#a3d95b',
                  rightColor: '#f2cf78',
                },
              ].map((axis) => {
                const posPct = Math.round(((axis.val + 100) / 200) * 100);
                return (
                  <div key={axis.left} className="bg-[#120d09] border border-[#3a2d1e] px-2.5 py-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <span style={{ color: axis.leftColor }}>{axis.left}</span>
                      <span className="text-[#efe5d1] font-semibold">
                        {axis.label} ({axis.val > 0 ? `+${axis.val}` : axis.val})
                      </span>
                      <span style={{ color: axis.rightColor }}>{axis.right}</span>
                    </div>
                    <div className="h-2 bg-[#080604] border border-[#4a3925] relative">
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#6e5636]" />
                      <div
                        className="absolute top-[-2px] bottom-[-2px] w-2 bg-[#f5e7c6] border border-[#24160a]"
                        style={{ left: `calc(${posPct}% - 4px)` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[10px] text-[#bfa989] flex flex-wrap gap-x-3 gap-y-0.5">
              {balanceSummary.activeEffects.map((eff, idx) => (
                <span key={idx}>• {eff}</span>
              ))}
            </div>
          </div>

          {/* Expanded Per-Faction Quest Board Drawer */}
          {selectedBoardFaction && (() => {
            const fd = FACTION_DETAILS[selectedBoardFaction];
            const fRep = character.factions[selectedBoardFaction] ?? 0;
            const boardLangId = getFactionLanguage(selectedBoardFaction);
            const boardLangMeta = LANGUAGE_META[boardLangId];
            const boardFluency = playerLangs[boardLangId] ?? 0;
            const boardComp = getComprehensionTier(boardFluency);
            const activeCount = activeQuests.filter(
              (q) => !q.claimed && q.category === 'faction' && q.factionId === selectedBoardFaction
            ).length;
            return (
              <div
                className="rpg-inset p-4 space-y-3 bg-[#17110c]"
                style={{ borderWidth: 2, borderColor: fd.borderColor }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3e2f1f] pb-2.5">
                  <div>
                    <div className="font-display text-sm font-bold flex flex-wrap items-center gap-2" style={{ color: fd.accentColor }}>
                      <ScrollText className="w-4 h-4" />
                      <span>{fd.name} · Available Contracts</span>
                      <span
                        className="px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold border bg-[#120d09]"
                        style={{
                          color: boardFluency >= 85 ? '#87d699' : boardFluency >= 50 ? '#f2cf78' : '#f0a76a',
                          borderColor: boardFluency >= 85 ? '#3d7a50' : boardFluency >= 50 ? '#8c6e2f' : '#8c5328',
                        }}
                      >
                        Written in {boardLangMeta.name} · {boardFluency}% {boardComp.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#bfa989] font-mono-tabular mt-0.5">
                      Holding {activeCount} / 2 active · Standing: {fRep} Rep ({getFactionRankTitle(selectedBoardFaction, fRep)})
                      {fd.rival && (
                        <>
                          {' · '}
                          <span className="text-[#ef8a7e]">Rival: {FACTION_DETAILS[fd.rival].shortName}</span>
                        </>
                      )}
                    </p>
                    {boardFluency < 50 && (
                      <p className="text-[10px] italic text-[#d4b079] mt-1">
                        Some contract prose is obscured — buy a {boardLangMeta.shortName} Phrasebook at any stall or open Journal (M) → Study Desk.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBoardFaction(null)}
                    className="rpg-btn px-2.5 py-1 text-[11px] text-[#e8dcc5] cursor-pointer"
                  >
                    Hide Board
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {selectedBoardEntries.map((entry) => {
                    const q = entry.quest;
                    const disabled = entry.locked || entry.alreadyActive || activeCount >= 2;
                    const displayDesc =
                      boardFluency < 85
                        ? translateCompactSpeech(q.description, boardLangId, boardFluency).text
                        : q.description;
                    return (
                      <div
                        key={q.id}
                        className={`p-3 border flex flex-col justify-between gap-2 ${
                          entry.locked
                            ? 'bg-[#100c09] border-[#2e2318] opacity-75'
                            : 'bg-[#1e160f] border-[#594228]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-display text-xs font-bold text-[#f6ecd7]">
                              {q.title}
                            </div>
                            <span className="text-[10px] font-mono-tabular text-[#d9b462] whitespace-nowrap shrink-0">
                              Lv.{q.minLevel ?? 1}+ · {q.tierLabel ?? 'Novice'}
                            </span>
                          </div>
                          {entry.isRedemption && (
                            <div className="text-[10px] font-semibold text-[#87d699]">
                              Redemption Path — unlocks trust while hostile
                            </div>
                          )}
                          <p className="text-[11px] text-[#d6cab3] leading-snug">{displayDesc}</p>
                          {q.contextNote && (
                            <div className="text-[10px] font-mono-tabular text-[#a89275]">
                              {q.contextNote}
                            </div>
                          )}
                        </div>
                        <div className="pt-2 border-t border-[#3a2b1c] flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[10px] font-mono-tabular text-[#f0cf7b] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {q.rewardGold > 0 && <CoinAmount copper={q.rewardGold} />}
                            <span>+{q.rewardXp} XP</span>
                            {q.rewardRep && (
                              <span className="text-[#87d699]">+{q.rewardRep.amount} Rep</span>
                            )}
                            {q.choices && q.choices.length > 0 && (
                              <span className="text-[#c9b4f0] inline-flex items-center gap-0.5">
                                <GitBranch className="w-2.5 h-2.5" />
                                {q.choices.length} choices
                              </span>
                            )}
                          </div>
                          {onAcceptFactionQuest && (
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => {
                                onAcceptFactionQuest(selectedBoardFaction, q.title);
                                setContractNotice(`Accepted "${q.title}" for ${fd.shortName} — track in Journal (M).`);
                              }}
                              className={`px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap border ${
                                entry.alreadyActive
                                  ? 'bg-[#183020] border-[#3d7a50] text-[#8ce0a3] cursor-default'
                                  : disabled
                                    ? 'bg-[#120e0b] border-[#2c2218] text-[#6d5c48] cursor-not-allowed'
                                    : 'rpg-btn text-[#f7e2a8] cursor-pointer'
                              }`}
                              title={entry.lockReason}
                            >
                              {entry.alreadyActive ? (
                                <>
                                  <Check className="w-3 h-3" /> Active
                                </>
                              ) : entry.locked ? (
                                <>
                                  <Lock className="w-3 h-3" /> {entry.lockReason ?? 'Locked'}
                                </>
                              ) : activeCount >= 2 ? (
                                '2/2 Active'
                              ) : (
                                <>
                                  <FilePlus2 className="w-3 h-3" /> Accept
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
          {isAnimalRace(character.race) && (() => {
            const dual = getAnimalFactionStanding(character.factions, character.animalDualFavor);
            return (
              <div className="rpg-inset p-4 space-y-3 border border-[#8a6a38]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f5e7c6]">
                      The Wilds · Dual Faction Standing (0 – 100)
                    </h3>
                    <p className="text-[11px] text-[#bfa989] mt-0.5">
                      As a creature of the Wilds, you belong to neither side—yet both Kingdoms and Monster Warrens respect your favor without permanent lock-in.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="bg-[#120e0b] border border-[#4a3925] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-display font-bold text-[#f2cf78]">
                        Kingdom Standing · {dual.kingdomTier}
                      </span>
                      <span className="text-[#f6ecd7] font-bold">{dual.kingdomRep} / 100</span>
                    </div>
                    <div className="h-2.5 bg-[#090705] border border-[#4a3925]">
                      <div
                        className="h-full"
                        style={{
                          width: `${dual.kingdomRep}%`,
                          background: 'linear-gradient(90deg, #8a6220 0%, #f2cf78 100%)',
                        }}
                      />
                    </div>
                    <div className="space-y-1 pt-1">
                      {dual.kingdomPerks.map((p) => (
                        <div key={p.threshold} className="text-[11px] flex items-start justify-between gap-2">
                          <span className={p.unlocked ? 'text-[#87d699] font-semibold' : 'text-[#7d6c56]'}>
                            [{p.threshold}] {p.title}
                          </span>
                          <span className="text-[10px] text-[#a89275] text-right">{p.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-[#120e0b] border border-[#4a3925] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-display font-bold text-[#a3d95b]">
                        Monster Standing · {dual.monsterTier}
                      </span>
                      <span className="text-[#f6ecd7] font-bold">{dual.monsterRep} / 100</span>
                    </div>
                    <div className="h-2.5 bg-[#090705] border border-[#4a3925]">
                      <div
                        className="h-full"
                        style={{
                          width: `${dual.monsterRep}%`,
                          background: 'linear-gradient(90deg, #3b5916 0%, #a3d95b 100%)',
                        }}
                      />
                    </div>
                    <div className="space-y-1 pt-1">
                      {dual.monsterPerks.map((p) => (
                        <div key={p.threshold} className="text-[11px] flex items-start justify-between gap-2">
                          <span className={p.unlocked ? 'text-[#a3d95b] font-semibold' : 'text-[#7d6c56]'}>
                            [{p.threshold}] {p.title}
                          </span>
                          <span className="text-[10px] text-[#a89275] text-right">{p.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 9 Faction Standing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleFactions.map((f) => {
              const rep = character.factions[f.id] ?? 0;
              const standing = getFactionStanding(rep);
              const rankTitle = getFactionRankTitle(f.id, rep);
              const discount = getFactionDiscount(rep);
              const pct = rep < 0 ? 0 : Math.min(100, Math.max(3, Math.round((rep / 150) * 100)));
              const isPledged = character.allegianceFaction === f.id;
              const canPledge = !isPledged && rep >= 0;
              const allyDetail = f.ally ? FACTION_DETAILS[f.ally] : null;
              const rivalDetail = f.rival ? FACTION_DETAILS[f.rival] : null;

              return (
                <div
                  key={f.id}
                  className="rpg-inset p-3.5 flex flex-col justify-between gap-3"
                  style={
                    isPledged
                      ? { borderWidth: 2, borderColor: f.borderColor }
                      : undefined
                  }
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className="font-display text-sm font-bold leading-tight truncate"
                          style={{ color: isPledged ? f.accentColor : '#f6ecd7' }}
                        >
                          {f.name}
                        </h3>
                        <p className="text-[11px] italic text-[#b39c7a] mt-0.5 truncate">
                          &ldquo;{f.motto}&rdquo;
                        </p>
                        <div className="text-[10px] font-mono-tabular text-[#cbb692] mt-0.5 truncate">
                          Rank: <span style={{ color: f.accentColor }}>{rankTitle}</span>
                          {(() => {
                            const fl = getFactionLanguage(f.id);
                            const fFlu = playerLangs[fl] ?? 0;
                            return (
                              <span
                                className="ml-1.5"
                                style={{ color: fFlu >= 85 ? '#87d699' : fFlu >= 50 ? '#f2cf78' : '#f0a76a' }}
                              >
                                · {LANGUAGE_META[fl].shortName} {fFlu}%
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                      <PixelWaxSeal variant={f.sealVariant} size={28} title={f.name} />
                    </div>

                    {/* Standing & Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                        <span
                          className={
                            discount.hostile
                              ? 'text-[#f07668] font-semibold'
                              : rep >= 80
                                ? 'text-[#87d699] font-semibold'
                                : 'text-[#f2cf78] font-semibold'
                          }
                        >
                          {standing}
                        </span>
                        <span className="text-[#d6c8b0]">{rep} / 150 Rep</span>
                      </div>
                      <div className="h-2 bg-[#0a0806] border border-[#4a3925] overflow-hidden relative">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${pct}%`, background: f.barColor }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              'linear-gradient(90deg, transparent 19.5%, rgba(10,7,5,0.75) 20%, transparent 20.5%, transparent 52.8%, rgba(10,7,5,0.75) 53.3%, transparent 53.8%)',
                          }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-tabular text-[#a89275] flex flex-wrap items-center gap-x-1.5">
                        <span>{discount.label}</span>
                        {allyDetail && (
                          <>
                            <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                            <span>
                              Ally: <span className="text-[#95db9f]">{allyDetail.shortName}</span>
                            </span>
                          </>
                        )}
                        {rivalDetail && (
                          <>
                            <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                            <span>
                              Rival: <span className="text-[#ef8a7e]">{rivalDetail.shortName}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#a89275] inline-flex items-start gap-1.5">
                      <MapPin className="w-3 h-3 text-[#cfa15a] shrink-0 mt-0.5" />
                      <span className="leading-snug">{f.seat}</span>
                    </div>

                    <p className="text-[11px] text-[#d6cab3] leading-relaxed">{f.desc}</p>

                    <div className="border-t border-[#3b2d1f] pt-2 space-y-1 text-[10px] leading-snug">
                      <div className="text-[#c7b79d]">
                        <span className="text-[#f2cf78] font-semibold inline-flex items-center gap-1">
                          <Crown className="w-3 h-3" /> Oath:
                        </span>{' '}
                        {f.oathEffect}
                      </div>
                      <div className="text-[#a89275]">
                        <span className="text-[#d6cab3] font-semibold">Reputation:</span> {f.standingNotes}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 space-y-1.5">
                    {isPledged ? (
                      <div
                        className="w-full py-1.5 px-2 text-center text-[11px] font-display font-semibold text-[#f5e7c6] bg-[#2a1f14] border inline-flex items-center justify-center gap-1.5"
                        style={{ borderColor: f.borderColor }}
                      >
                        <Shield className="w-3.5 h-3.5" style={{ color: f.accentColor }} />
                        Sworn Allegiance
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canPledge}
                        onClick={() => onPledgeAllegiance(f.id)}
                        className={`w-full py-1.5 px-2.5 text-[11px] font-semibold whitespace-nowrap truncate ${
                          canPledge
                            ? 'rpg-btn text-[#f5e7c6] cursor-pointer'
                            : 'bg-[#120e0b] border border-[#2c2218] text-[#665644] cursor-not-allowed'
                        }`}
                        title={
                          canPledge && rivalDetail
                            ? `Pledging grants +15 ${f.shortName} Rep and applies -8 ${rivalDetail.shortName} Rep`
                            : undefined
                        }
                      >
                        {rep < 0
                          ? 'Hostile (Cannot Pledge)'
                          : rivalDetail
                            ? `Pledge (-8 ${rivalDetail.shortName} Rep)`
                            : `Pledge to ${f.shortName}`}
                      </button>
                    )}

                    {onAcceptFactionQuest && (() => {
                      const activeForOrder = activeQuests.filter(
                        (q) => !q.claimed && q.category === 'faction' && q.factionId === f.id
                      ).length;
                      const isOpen = selectedBoardFaction === f.id;
                      return (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedBoardFaction(isOpen ? null : f.id)
                            }
                            className={`flex-1 py-1 px-2 text-[11px] font-medium border inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                              isOpen
                                ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8]'
                                : 'bg-[#1d150f] hover:bg-[#2c2016] border-[#5c452a] text-[#e6cf99]'
                            }`}
                          >
                            <ScrollText className="w-3 h-3 text-[#d9b462]" />
                            {isOpen ? 'Viewing Quests' : `Quests (${activeForOrder}/2)`}
                          </button>
                          <button
                            type="button"
                            disabled={activeForOrder >= 2}
                            onClick={() => {
                              onAcceptFactionQuest(f.id);
                              setContractNotice(`Issued next tailored ${f.shortName} contract — see Journal (M).`);
                            }}
                            title="Quick-draw a level & race tailored contract"
                            className={`py-1 px-2 text-[11px] font-medium border inline-flex items-center justify-center cursor-pointer whitespace-nowrap transition-colors ${
                              activeForOrder >= 2
                                ? 'bg-[#120e0b] border-[#2c2218] text-[#665644] cursor-not-allowed'
                                : 'bg-[#1d150f] hover:bg-[#2c2016] border-[#5c452a] text-[#e6cf99]'
                            }`}
                          >
                            <FilePlus2 className="w-3 h-3 text-[#d9b462]" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>

          <PixelFiligreeRule />

          {/* Diplomatic Standing Reference & World Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 rpg-inset p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-[#e6c478] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Standing Tiers &amp; Trade Modifiers
              </div>
              <div className="divide-y divide-[#2e2318] text-[11px]">
                {STANDING_TIERS.map((tier) => (
                  <div key={tier.label} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-[#e8dcc5] font-medium whitespace-nowrap">{tier.label}</span>
                    <span className="font-mono-tabular text-[#bfa989] whitespace-nowrap">{tier.range}</span>
                    <span className="text-[#a89275] text-right">{tier.effect}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 rpg-inset p-3.5 space-y-2 text-xs text-[#c7b79d] leading-relaxed">
              <div className="font-display text-xs font-bold text-[#e6c478] inline-flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5" />
                Oaths, Rivalries &amp; Warrens
              </div>
              <p>
                Taking an <span className="text-[#f5e7c6] font-semibold">Oath</span> grants an active combat, magic, harvest, or truce bonus (+15 Rep), while deducting <span className="text-[#ef8a7e] font-semibold">-8 Rep</span> from that order&apos;s rival.
              </p>
              <p>
                Up to two <span className="text-[#f5e7c6] font-semibold">Faction Contracts</span> may be held per order at once—even for hostile factions, allowing monster lineages to earn redemption in human realms.
              </p>
              <p>
                Every province shelters one independent <span className="text-[#a3d95b] font-semibold">Monster Settlement</span> loyal to the Ironfang Horde (shown in lime on your minimap).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
