import { useMemo, useState } from 'react';
import {
  X,
  Scale,
  Coins,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Lock,
  ScrollText,
  Skull,
  Ban,
  AlertTriangle,
} from 'lucide-react';
import {
  FactionId,
  LanguageId,
  RaceId,
  RegionId,
  SettlementCrimeType,
  SettlementLawRecord,
} from '../types/game';
import { FACTION_META } from '../engine/catalog';
import { formatCurrency } from '../engine/currency';
import {
  getComprehensionTier,
  getSettlementLanguage,
  LANGUAGE_META,
  normalizeLanguageMap,
  translateCompactSpeech,
} from '../engine/languages';
import { REGION_DEFS, REGION_ORDER } from '../engine/regions';
import {
  ALL_SETTLEMENT_LAW_NAMES,
  BASE_CRIME_PENALTIES,
  computeCrimePenalty,
  createEmptyLawRecord,
  getSettlementLawCharter,
  getSettlementLegalTier,
  getSettlementPriceMultiplier,
  getStrictnessBadgeMeta,
  LAW_STATUTE_DEFS,
  OUTLAW_THRESHOLD_COPPER,
  SettlementLawCharter,
  SettlementLegalTier,
  WANTED_THRESHOLD_COPPER,
} from '../engine/settlementLaws';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets } from './MedievalChrome';

interface SettlementLawsModalProps {
  activeRegionId: RegionId;
  currentTownName?: string | null;
  currentDay: number;
  playerGold: number;
  factions: Record<FactionId, number>;
  lawRecords: Record<string, SettlementLawRecord>;
  languages?: Partial<Record<LanguageId, number>>;
  playerRace?: RaceId;
  onPayBounty: (townName: string) => { ok: boolean; message: string; paid?: number };
  onClose: () => void;
}

const UNIVERSAL_CRIMES: SettlementCrimeType[] = [
  'assault',
  'murder',
  'theft',
  'vandalism',
  'livestock_poaching',
];

function getTierMeta(tier: SettlementLegalTier): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  switch (tier) {
    case 'lawful':
      return { label: 'Lawful Citizen', color: '#86e09c', bg: '#132418', border: '#3c7a4e' };
    case 'fined':
      return { label: 'Unpaid Fine', color: '#f2cf78', bg: '#261e0f', border: '#8c6e2f' };
    case 'wanted':
      return { label: 'Wanted', color: '#f29a5e', bg: '#2d170d', border: '#a35124' };
    case 'outlaw':
      return { label: 'Outlaw', color: '#f2726a', bg: '#2f1110', border: '#a83631' };
    case 'exiled':
      return { label: 'Exiled', color: '#f58ca8', bg: '#2b1019', border: '#9c2f4f' };
  }
}

function getStandingLabel(rep: number): string {
  if (rep >= 60) return 'Honored';
  if (rep >= 20) return 'Friendly';
  if (rep >= -10) return 'Neutral';
  if (rep >= -40) return 'Unfriendly';
  return 'Hostile';
}

export function SettlementLawsModal({
  activeRegionId,
  currentTownName,
  currentDay,
  playerGold,
  factions,
  lawRecords,
  languages,
  playerRace = 'human',
  onPayBounty,
  onClose,
}: SettlementLawsModalProps) {
  const initialTown = useMemo(() => {
    if (currentTownName && ALL_SETTLEMENT_LAW_NAMES.includes(currentTownName)) {
      return currentTownName;
    }
    const troubled = ALL_SETTLEMENT_LAW_NAMES.find((name) => {
      const tier = getSettlementLegalTier(lawRecords[name], currentDay);
      return tier !== 'lawful';
    });
    if (troubled) return troubled;
    const inRegion = ALL_SETTLEMENT_LAW_NAMES.find(
      (name) => getSettlementLawCharter(name).regionId === activeRegionId
    );
    return inRegion ?? ALL_SETTLEMENT_LAW_NAMES[0];
  }, [activeRegionId, currentDay, currentTownName, lawRecords]);

  const [selectedTown, setSelectedTown] = useState<string>(initialTown);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const groupedByRegion = useMemo(() => {
    const groups: Array<{ regionId: RegionId; regionName: string; charters: SettlementLawCharter[] }> = [];
    for (const rid of REGION_ORDER) {
      const charters = ALL_SETTLEMENT_LAW_NAMES.map((name) => getSettlementLawCharter(name)).filter(
        (c) => c.regionId === rid
      );
      if (charters.length > 0) {
        groups.push({
          regionId: rid,
          regionName: REGION_DEFS[rid]?.name ?? rid,
          charters,
        });
      }
    }
    return groups;
  }, []);

  const totalRealmBounty = useMemo(
    () =>
      ALL_SETTLEMENT_LAW_NAMES.reduce(
        (sum, name) => sum + Math.max(0, lawRecords[name]?.bountyCopper ?? 0),
        0
      ),
    [lawRecords]
  );

  const activeExileCount = useMemo(
    () =>
      ALL_SETTLEMENT_LAW_NAMES.filter(
        (name) => (lawRecords[name]?.banishedUntilDay ?? 0) > currentDay
      ).length,
    [currentDay, lawRecords]
  );

  const charter = getSettlementLawCharter(selectedTown);
  const record = lawRecords[selectedTown] ?? createEmptyLawRecord(selectedTown);
  const tier = getSettlementLegalTier(record, currentDay);
  const tierMeta = getTierMeta(tier);
  const strictMeta = getStrictnessBadgeMeta(charter.strictness);
  const factionMeta = FACTION_META[charter.factionId];
  const rep = Math.round(factions[charter.factionId] ?? 0);
  const citizenExempt = rep >= charter.citizenRepThreshold;
  const priceInfo = getSettlementPriceMultiplier(charter, record, rep, currentDay);
  const banishDaysLeft =
    record.banishedUntilDay > currentDay
      ? Math.max(1, Math.ceil(record.banishedUntilDay - currentDay))
      : 0;
  const payoutRequired =
    record.bountyCopper > 0
      ? record.bountyCopper
      : banishDaysLeft > 0
        ? Math.round(500 * charter.fineMultiplier)
        : 0;
  const canPayRecord = payoutRequired > 0 && playerGold >= payoutRequired;
  const isHere = currentTownName === selectedTown;
  const langMap = useMemo(
    () => normalizeLanguageMap(playerRace, languages),
    [playerRace, languages]
  );
  const charterLangId = getSettlementLanguage({
    name: charter.townName,
    factionId: charter.factionId,
    isMonsterSettlement: charter.isMonsterSettlement,
  });
  const charterLangMeta = LANGUAGE_META[charterLangId];
  const charterFluency = langMap[charterLangId] ?? 100;
  const charterComp = getComprehensionTier(charterFluency);
  const displayMotto =
    charterFluency < 85
      ? translateCompactSpeech(charter.motto, charterLangId, charterFluency).text
      : charter.motto;
  const displayCustomsNote =
    charterFluency < 85
      ? translateCompactSpeech(charter.customsNote, charterLangId, charterFluency).text
      : charter.customsNote;

  const handleSelectTown = (townName: string) => {
    setSelectedTown(townName);
    setFeedback(null);
  };

  const handlePay = () => {
    const res = onPayBounty(selectedTown);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5 text-[#f0cf7b]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f5e7c6] leading-tight">
                Realm Codex of Laws &amp; Charters
              </h2>
              <p className="text-xs text-[#bfa989] truncate">
                Local statutes, magistrate tariffs, active bounties, and legal standing across all {ALL_SETTLEMENT_LAW_NAMES.length} settlements.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 bg-[#120d09] border border-[#4a3925] text-xs font-mono-tabular">
              <span className="text-[#bfa989]">
                Purse: <span className="text-[#f2cf78]"><CoinAmount copper={playerGold} /></span>
              </span>
              {totalRealmBounty > 0 && (
                <>
                  <span className="text-[#59442c]" aria-hidden="true">|</span>
                  <span className="text-[#f27970]">
                    Total Bounty: <CoinAmount copper={totalRealmBounty} />
                  </span>
                </>
              )}
              {activeExileCount > 0 && (
                <>
                  <span className="text-[#59442c]" aria-hidden="true">|</span>
                  <span className="text-[#f58ca8]">{activeExileCount} Exiled</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close laws codex"
              className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body split */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Left Sidebar — 18 Settlements grouped by Province */}
          <aside className="w-full md:w-72 shrink-0 border-b md:border-b-0 md:border-r border-[#4a3925] bg-[#120d09] overflow-y-auto max-h-48 md:max-h-none p-3 space-y-3">
            {groupedByRegion.map((group) => (
              <div key={group.regionId} className="space-y-1">
                <div className="px-2 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-[#b69b72] border-b border-[#332619] flex items-center justify-between">
                  <span>{group.regionName}</span>
                  {group.regionId === activeRegionId && (
                    <span className="text-[9px] font-mono-tabular text-[#f0cf7b]">HERE</span>
                  )}
                </div>
                {group.charters.map((c) => {
                  const rec = lawRecords[c.townName];
                  const t = getSettlementLegalTier(rec, currentDay);
                  const sm = getStrictnessBadgeMeta(c.strictness);
                  const selected = c.townName === selectedTown;
                  const inside = c.townName === currentTownName;
                  const bDays =
                    (rec?.banishedUntilDay ?? 0) > currentDay
                      ? Math.max(1, Math.ceil((rec?.banishedUntilDay ?? currentDay) - currentDay))
                      : 0;

                  return (
                    <button
                      key={c.townName}
                      type="button"
                      onClick={() => handleSelectTown(c.townName)}
                      className={`w-full text-left px-2.5 py-2 border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        selected
                          ? 'bg-[#2c2013] border-[#c49a52] text-[#f7ebd2]'
                          : 'bg-[#18120c] border-[#2f2317] text-[#cbb89b] hover:bg-[#211810] hover:border-[#5e482c]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 shrink-0"
                            style={{ backgroundColor: sm.color }}
                            title={`Strictness: ${sm.label}`}
                          />
                          <span className="text-xs font-semibold truncate">{c.townName}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#947f61]">
                          {c.isMonsterSettlement && (
                            <span className="inline-flex items-center gap-0.5 text-[#c795e8]">
                              <Skull className="w-2.5 h-2.5" />
                              Warren
                            </span>
                          )}
                          {inside && (
                            <span className="text-[#86e09c] font-semibold">Current</span>
                          )}
                          {!c.isMonsterSettlement && !inside && <span>{sm.label}</span>}
                        </div>
                      </div>
                      {t !== 'lawful' && (
                        <span
                          className="shrink-0 px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold border"
                          style={{
                            color: getTierMeta(t).color,
                            backgroundColor: getTierMeta(t).bg,
                            borderColor: getTierMeta(t).border,
                          }}
                        >
                          {t === 'exiled'
                            ? `EXILE ${bDays}d`
                            : t === 'outlaw'
                              ? 'OUTLAW'
                              : t === 'wanted'
                                ? 'WANTED'
                                : formatCurrency(rec?.bountyCopper ?? 0)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          {/* Right Panel — Charter Details */}
          <section className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#16110c]">
            {/* Charter Header */}
            <div className="rpg-inset p-4 space-y-3 border border-[#4a3925]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl font-bold text-[#f7ebd2] leading-none">
                      {charter.townName}
                    </h3>
                    {charter.isMonsterSettlement && (
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-[#24162e] border border-[#724794] text-[#d5aef2] inline-flex items-center gap-1">
                        <Skull className="w-3 h-3" />
                        Monster Warren
                      </span>
                    )}
                    {isHere && (
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-[#132418] border border-[#3c7a4e] text-[#86e09c]">
                        In Jurisdiction
                      </span>
                    )}
                    <span
                      className="px-2 py-0.5 text-[10px] font-mono-tabular font-semibold border bg-[#120d09]"
                      style={{
                        color: charterFluency >= 85 ? '#86e09c' : charterFluency >= 50 ? '#f2cf78' : '#f0a76a',
                        borderColor: charterFluency >= 85 ? '#3c7a4e' : charterFluency >= 50 ? '#8c6e2f' : '#8c5328',
                      }}
                    >
                      {charterLangMeta.shortName} · {charterFluency}% {charterComp.label}
                    </span>
                  </div>
                  <p className="text-xs text-[#bfa989]">
                    Magistrate: <span className="text-[#efe5d1] font-medium">{charter.magistrateTitle}</span>
                    <span className="mx-1.5 text-[#665036]">·</span>
                    Province: <span className="text-[#efe5d1]">{REGION_DEFS[charter.regionId]?.name}</span>
                    <span className="mx-1.5 text-[#665036]">·</span>
                    Faction: <span className="text-[#efe5d1]">{factionMeta?.name ?? charter.factionId}</span>
                  </p>
                  <p className="text-xs italic text-[#d1b47b]">&ldquo;{displayMotto}&rdquo;</p>
                </div>

                <span
                  className="px-2.5 py-1 text-xs font-display font-bold uppercase tracking-wide border shrink-0"
                  style={{
                    color: strictMeta.color,
                    backgroundColor: strictMeta.bg,
                    borderColor: strictMeta.border,
                  }}
                >
                  {strictMeta.label}
                </span>
              </div>

              <div className="border-t border-[#3b2d1f] pt-2.5 space-y-1">
                <p className="text-xs text-[#d6c8b0] leading-relaxed">
                  {displayCustomsNote}
                </p>
                {charterFluency < 85 && (
                  <p className="text-[10px] italic text-[#bfa073]">
                    Charter decree inscribed in {charterLangMeta.name}. Fine tables and statute titles remain translated by magistrate tallies; reach 85% fluency to read full local custom notes.
                  </p>
                )}
              </div>

              {/* Charter Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs font-mono-tabular">
                <div className="bg-[#110d09] border border-[#36281b] px-2.5 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Fine Scale</div>
                  <div className="text-[#f2cf78] font-semibold mt-0.5">
                    {charter.fineMultiplier.toFixed(2)}×
                  </div>
                </div>
                <div className="bg-[#110d09] border border-[#36281b] px-2.5 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Exile Term</div>
                  <div className="text-[#efe5d1] font-semibold mt-0.5">
                    {charter.banishDays} {charter.banishDays === 1 ? 'day' : 'days'}
                  </div>
                </div>
                <div className="bg-[#110d09] border border-[#36281b] px-2.5 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Outsider Tariff</div>
                  <div className="font-semibold mt-0.5">
                    {charter.outsiderTariffPct > 0 ? (
                      citizenExempt ? (
                        <span className="text-[#86e09c]">Waived (Rep ≥ {charter.citizenRepThreshold})</span>
                      ) : (
                        <span className="text-[#f0a76a]">+{charter.outsiderTariffPct}%</span>
                      )
                    ) : (
                      <span className="text-[#86e09c]">None (0%)</span>
                    )}
                  </div>
                </div>
                <div className="bg-[#110d09] border border-[#36281b] px-2.5 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Citizen Trust</div>
                  <div className="text-[#efe5d1] font-semibold mt-0.5">
                    Rep ≥ {charter.citizenRepThreshold}
                  </div>
                </div>
              </div>
            </div>

            {/* Your Standing & Record */}
            <div className="rpg-inset p-4 space-y-3 border border-[#4a3925]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {tier === 'lawful' ? (
                    <ShieldCheck className="w-4 h-4 text-[#86e09c]" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[#f27970]" />
                  )}
                  <h4 className="font-display text-sm font-bold uppercase tracking-wide text-[#f2e2c2]">
                    Your Standing &amp; Record
                  </h4>
                </div>
                <span
                  className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide border"
                  style={{
                    color: tierMeta.color,
                    backgroundColor: tierMeta.bg,
                    borderColor: tierMeta.border,
                  }}
                >
                  {tierMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-[#110d09] border border-[#36281b] px-3 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Faction Standing</div>
                  <div className="font-mono-tabular font-semibold text-[#efe5d1] mt-0.5">
                    {rep >= 0 ? `+${rep}` : rep} · {getStandingLabel(rep)}
                  </div>
                </div>
                <div className="bg-[#110d09] border border-[#36281b] px-3 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Active Bounty</div>
                  <div className="font-mono-tabular font-semibold mt-0.5 text-[#f2cf78]">
                    {record.bountyCopper > 0 ? (
                      <CoinAmount copper={record.bountyCopper} />
                    ) : (
                      <span className="text-[#86e09c]">0c (Clear)</span>
                    )}
                  </div>
                </div>
                <div className="bg-[#110d09] border border-[#36281b] px-3 py-2">
                  <div className="text-[10px] uppercase text-[#947f61]">Merchant Prices</div>
                  <div className="font-mono-tabular font-semibold mt-0.5">
                    {priceInfo.refused ? (
                      <span className="text-[#f2726a]">Trade Refused</span>
                    ) : priceInfo.multiplier > 1 ? (
                      <span className="text-[#f0a76a]">
                        +{Math.round((priceInfo.multiplier - 1) * 100)}% surcharge
                      </span>
                    ) : (
                      <span className="text-[#86e09c]">Standard (1.00×)</span>
                    )}
                  </div>
                </div>
              </div>

              {banishDaysLeft > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 bg-[#2b1019] border border-[#8c2d4a] text-xs text-[#f5b0c4]">
                  <Ban className="w-4 h-4 shrink-0 text-[#f57a9e]" />
                  <span>
                    Banished from {charter.townName} for <strong>{banishDaysLeft}</strong> more{' '}
                    {banishDaysLeft === 1 ? 'day' : 'days'}. Entering town bounds triggers guard arrest on sight.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono-tabular text-[#9b8667]">
                  Wanted at {formatCurrency(WANTED_THRESHOLD_COPPER)} · Outlaw at{' '}
                  {formatCurrency(OUTLAW_THRESHOLD_COPPER)} · Recorded offenses: {record.totalOffenses}
                </span>
                {(record.bountyCopper > 0 || banishDaysLeft > 0) && (
                  <button
                    type="button"
                    disabled={!canPayRecord && playerGold < payoutRequired}
                    onClick={handlePay}
                    className="rpg-btn-gold px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    Pay Restitution &amp; Clear Record (
                    {record.bountyCopper > 0
                      ? formatCurrency(record.bountyCopper)
                      : `Pardon · ${formatCurrency(payoutRequired)}`}
                    )
                  </button>
                )}
              </div>

              {feedback && (
                <div
                  className={`px-3 py-2 text-xs border ${
                    feedback.ok
                      ? 'bg-[#13291b] border-[#3d8254] text-[#9be8b4]'
                      : 'bg-[#2e1312] border-[#8f3834] text-[#f2a09a]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            {/* Active Local Statutes */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-[#f0cf7b]" />
                <h4 className="font-display text-sm font-bold uppercase tracking-wide text-[#f2e2c2]">
                  Active Local Statutes ({charter.rules.length})
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {charter.rules.map((ruleId) => {
                  const def = LAW_STATUTE_DEFS[ruleId];
                  const scaledFine = Math.max(
                    50,
                    Math.round((def.baseFineCopper * charter.fineMultiplier) / 10) * 10
                  );
                  const isExempt = def.exemptRep !== undefined && rep >= def.exemptRep;
                  return (
                    <div
                      key={ruleId}
                      className="rpg-inset p-3 border border-[#3f3021] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-display font-bold text-[#f5e7c6]">
                          {def.title}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#f2cf78] shrink-0">
                          {formatCurrency(scaledFine)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#c3b094] leading-relaxed">{def.summary}</p>
                      <div className="flex items-center justify-between text-[10px] font-mono-tabular pt-0.5">
                        <span className="text-[#9e8868]">-{def.baseRepLoss} Rep if witnessed</span>
                        {def.exemptRep !== undefined && (
                          <span className={isExempt ? 'text-[#86e09c]' : 'text-[#bfa989]'}>
                            {isExempt ? `Exempt (Rep ≥ ${def.exemptRep})` : `Exempt at Rep ≥ ${def.exemptRep}`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Universal Crime Schedule + Court Options */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 rpg-inset p-3.5 border border-[#3f3021] space-y-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#f0a76a]" />
                  <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#f2e2c2]">
                    Universal Crime Schedule (Scaled)
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {UNIVERSAL_CRIMES.map((crime) => {
                    const pen = computeCrimePenalty(charter, crime);
                    const base = BASE_CRIME_PENALTIES[crime];
                    return (
                      <div
                        key={crime}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#110d09] border border-[#2f2317]"
                      >
                        <span className="text-[#dfd0b8] truncate">{base.label}</span>
                        <span className="font-mono-tabular text-[#f2cf78] shrink-0">
                          {formatCurrency(pen.fineCopper)}{' '}
                          <span className="text-[10px] text-[#e0857d]">(-{pen.repLoss})</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rpg-inset p-3.5 border border-[#3f3021] space-y-2">
                <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#f2e2c2]">
                  Court &amp; Tribunal Options
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#110d09] border border-[#2f2317]">
                    <span className="inline-flex items-center gap-1.5 text-[#dfd0b8]">
                      <Lock className="w-3.5 h-3.5 text-[#c9a15a]" />
                      Stockade Penance
                    </span>
                    <span
                      className={`font-semibold ${
                        charter.allowsStockade ? 'text-[#86e09c]' : 'text-[#e0857d]'
                      }`}
                    >
                      {charter.allowsStockade ? 'Allowed' : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#110d09] border border-[#2f2317]">
                    <span className="inline-flex items-center gap-1.5 text-[#dfd0b8]">
                      <Swords className="w-3.5 h-3.5 text-[#e07d73]" />
                      Trial by Combat
                    </span>
                    <span
                      className={`font-semibold ${
                        charter.allowsTrialByCombat ? 'text-[#86e09c]' : 'text-[#e0857d]'
                      }`}
                    >
                      {charter.allowsTrialByCombat ? 'Allowed' : 'Forbidden'}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#9b8667] leading-snug">
                    Self-defense against hostile monsters or honor duels inside town bounds is never prosecuted.
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Offense Log */}
            <div className="rpg-inset p-3.5 border border-[#3f3021] space-y-2">
              <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#f2e2c2]">
                Recent Offense Log
              </h4>
              {record.offenses.length === 0 ? (
                <p className="text-xs text-[#8f7c60] italic">
                  Clean record — no recorded offenses in this settlement.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {record.offenses.map((off) => (
                    <div
                      key={off.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-[#110d09] border border-[#2f2317] text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[10px] text-[#9c8768] mr-2">
                          Day {off.day}
                        </span>
                        <span className="text-[#f0cf7b] font-semibold mr-1.5">
                          [{off.statuteTitle}]
                        </span>
                        <span className="text-[#efe5d1] font-medium">{off.detail}</span>
                        {off.witnessName && (
                          <span className="text-[10px] text-[#9c8768] ml-1.5">
                            (Witness: {off.witnessName})
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#f29a5e] shrink-0">
                        +{formatCurrency(off.fineCopper)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
