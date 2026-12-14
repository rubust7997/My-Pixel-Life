import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Compass,
  Crown,
  Hammer,
  Home,
  Package,
  Scale,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import {
  ChestItemEntry,
  InventoryItem,
  SettlementProfession,
} from '../types/game';
import {
  buildSettlementOverviewSnapshot,
  SETTLEMENT_PROFESSION_LABELS,
  STORAGE_CATEGORY_LABELS,
} from '../engine/settlementSimulation';
import { ITEM_CATALOG } from '../engine/catalog';
import { MARKET_ITEM_META } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { formatCurrency } from '../engine/currency';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

export type SettlementOverviewSnapshot = ReturnType<typeof buildSettlementOverviewSnapshot>;

interface SettlementOverviewModalProps {
  overview: SettlementOverviewSnapshot;
  playerInventory: InventoryItem[];
  playerGold: number;
  onAssignWork: (
    residentId: string,
    profession: SettlementProfession
  ) => { ok: boolean; accepted: boolean; reason: string; loyaltyDelta: number };
  onAssignHousing: (residentId: string, houseId: string) => { ok: boolean; message: string };
  onSetPlayerHousehold: (houseId: string) => { ok: boolean; message: string };
  onInviteExpedition: (residentId: string, invited: boolean) => { ok: boolean; message: string };
  onDepositStorage: (storageId: string, itemId: string, count: number) => { ok: boolean; message: string };
  onWithdrawStorage: (storageId: string, itemId: string, count: number) => { ok: boolean; message: string };
  onDepositPantry: (itemId: string, count: number) => { ok: boolean; message: string };
  onWithdrawPantry: (itemId: string, count: number) => { ok: boolean; message: string };
  onTradeMerchant: (
    mode: 'buy' | 'sell',
    itemId: string,
    count: number,
    unitPriceCopper: number
  ) => { ok: boolean; message: string };
  onClose: () => void;
}

type OverviewTab = 'residents' | 'housing' | 'storage' | 'economy' | 'problems';

const ALL_PROFESSIONS: SettlementProfession[] = [
  'unassigned',
  'farmer',
  'blacksmith',
  'hunter',
  'guard',
  'merchant',
  'carpenter',
];

function NeedMeter({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color = pct < 25 ? '#f07167' : pct < 50 ? '#f2cf78' : '#8ce0a3';
  return (
    <div className="bg-[#0f0b08] border border-[#3a2d1e] px-2 py-1 space-y-0.5">
      <div className="flex items-center justify-between text-[10px] font-mono-tabular">
        <span className="text-[#a89474]">{label}</span>
        <span style={{ color }}>{pct}%</span>
      </div>
      <div className="h-1 bg-[#070503] overflow-hidden">
        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function getBaseItemTradePrice(itemId: string): number {
  const market = MARKET_ITEM_META[itemId];
  if (market) return Math.max(12, market.baseValue * 5);
  const def = ITEM_CATALOG[itemId];
  if (def?.category === 'structure') return 95;
  if (def?.category === 'tool') return 58;
  if (def?.category === 'consumable') return 26;
  if (def?.category === 'seed') return 18;
  return 22;
}

export function SettlementOverviewModal({
  overview,
  playerInventory,
  playerGold,
  onAssignWork,
  onAssignHousing,
  onSetPlayerHousehold,
  onInviteExpedition,
  onDepositStorage,
  onWithdrawStorage,
  onDepositPantry,
  onWithdrawPantry,
  onTradeMerchant,
  onClose,
}: SettlementOverviewModalProps) {
  const [tab, setTab] = useState<OverviewTab>('residents');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [selectedStorageId, setSelectedStorageId] = useState<string>(
    () => overview.storages[0]?.id ?? ''
  );

  const packDepositables = useMemo(
    () => playerInventory.filter((it) => it.count > 0 && it.id !== 'gold_coin'),
    [playerInventory]
  );

  const tradeStockEntries = useMemo(
    () =>
      Object.entries(overview.tradeStock)
        .filter(([, count]) => count > 0)
        .sort(([a], [b]) => a.localeCompare(b)),
    [overview.tradeStock]
  );

  const activeStorage =
    overview.storages.find((s) => s.id === selectedStorageId) ?? overview.storages[0] ?? null;

  const housedCount = overview.residents.filter((r) => Boolean(r.houseId)).length;
  const activeWorkersCount = overview.residents.filter(
    (r) => r.profession !== 'unassigned' && r.assignmentStatus === 'accepted'
  ).length;
  const criticalProblems = overview.problems.filter((p) => p.severity === 'critical').length;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 sm:p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden p-4 sm:p-5 space-y-3">
        <PixelCornerRivets size={7} />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4a3b2a] pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="garrison" size={22} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f6ecd7] truncate">
                Settlement Chronicle &amp; Operations
              </h2>
              <p className="text-xs font-mono-tabular text-[#bfa989] truncate">
                Day {overview.day} · {overview.residents.length} Residents · {activeWorkersCount} Active Workers ·{' '}
                {housedCount}/{overview.residents.length} Housed · {overview.totalFood} Rations · Storage{' '}
                {overview.totalStorageUsed}/{overview.totalStorageCapacity}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rpg-inset px-2.5 py-1 text-[11px] font-mono-tabular text-[#f0cf7b]">
              Settlement Coin {formatCurrency(overview.treasuryGold)}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer"
              aria-label="Close Settlement Overview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'residents', label: `Residents (${overview.residents.length})`, icon: Users },
              { id: 'housing', label: `Housing & Household (${overview.houses.length})`, icon: Home },
              { id: 'storage', label: `Storage & Logistics (${overview.storages.length})`, icon: Package },
              { id: 'economy', label: 'Economy & Trade', icon: Scale },
              {
                id: 'problems',
                label: `Problems (${overview.problems.length})`,
                icon: AlertTriangle,
                alert: overview.problems.length > 0,
              },
            ] as Array<{ id: OverviewTab; label: string; icon: typeof Users; alert?: boolean }>
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-display font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'rpg-btn-gold'
                    : t.alert && criticalProblems > 0
                      ? 'rpg-btn-crimson text-[#ffd9d4]'
                      : 'rpg-btn text-[#d9ccb2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`rpg-inset px-3 py-2 text-xs shrink-0 flex items-center justify-between gap-2 ${
              feedback.ok ? 'text-[#9ce6b0] border-[#426b4f]' : 'text-[#f29f96] border-[#78312b]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[10px] underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
          {/* RESIDENTS TAB */}
          {tab === 'residents' && (
            <>
              {overview.residents.length === 0 ? (
                <div className="rpg-inset p-6 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#f5ead4]">No settlement residents yet.</p>
                  <p className="text-xs text-[#bfa989]">
                    Speak with frontier townsfolk or marry a partner to establish your settlement household and workforce.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {overview.residents.map((res) => (
                    <div key={res.id} className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {res.isSpouse && <Crown className="w-3.5 h-3.5 text-[#f0cf7b] shrink-0" />}
                            <span className="text-sm font-display font-bold text-[#f6ecd7] truncate">
                              {res.name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#bfa989]">
                            {SETTLEMENT_PROFESSION_LABELS[res.profession]} · Status {res.assignmentStatus} · Loyalty{' '}
                            <span className={res.loyalty < 35 ? 'text-[#f07167]' : 'text-[#9ce6b0]'}>
                              {res.loyalty}
                            </span>{' '}
                            · Traits: {res.traits.join(', ') || 'Balanced'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const r = onInviteExpedition(res.id, !res.expeditionInvited);
                            setFeedback({ ok: r.ok, text: r.message });
                          }}
                          className={`px-2 py-1 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                            res.expeditionInvited ? 'rpg-btn-emerald' : 'rpg-btn text-[#cbb692]'
                          }`}
                        >
                          <Compass className="w-3 h-3" />
                          {res.expeditionInvited ? 'On Expedition' : 'Invite to Travel'}
                        </button>
                      </div>

                      <div className="rpg-inset px-2.5 py-1.5 text-[11px] text-[#e8dcc5] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#9e8969]">Routine</span>
                          <span className="font-mono-tabular text-[#f0cf7b] capitalize">
                            {res.schedulePhase.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="truncate">{res.activeTaskLabel}</div>
                        {res.carryItem && (
                          <div className="text-[#9ce6b0] font-mono-tabular">
                            Carrying {res.carryItem.count}x {ITEM_CATALOG[res.carryItem.itemId]?.name ?? res.carryItem.itemId}
                          </div>
                        )}
                      </div>

                      {res.reportedProblem && (
                        <div className="bg-[#291311] border border-[#75332d] px-2.5 py-1 text-[11px] text-[#f2a69e]">
                          Problem: {res.reportedProblem}
                        </div>
                      )}

                      {/* Needs */}
                      <div className="grid grid-cols-4 gap-1.5">
                        <NeedMeter label="Food" value={res.needs.hunger} />
                        <NeedMeter label="Water" value={res.needs.thirst} />
                        <NeedMeter label="Energy" value={res.needs.energy} />
                        <NeedMeter label="Sleep" value={res.needs.sleep} />
                        <NeedMeter label="Shelter" value={res.needs.shelter} />
                        <NeedMeter label="Safety" value={res.needs.safety} />
                        <NeedMeter label="Social" value={res.needs.social} />
                        <div className="bg-[#0f0b08] border border-[#3a2d1e] px-2 py-1 text-[10px] font-mono-tabular">
                          <div className="text-[#a89474]">Home</div>
                          <div className="text-[#f5ead4] truncate">{res.houseName ?? 'Homeless'}</div>
                        </div>
                      </div>

                      {/* Skills line */}
                      <div className="text-[10px] font-mono-tabular text-[#bfa989] flex flex-wrap gap-x-2.5 gap-y-0.5">
                        <span>Farm {res.skills.farming.toFixed(1)}</span>
                        <span>Smith {res.skills.smithing.toFixed(1)}</span>
                        <span>Hunt {res.skills.hunting.toFixed(1)}</span>
                        <span>Guard {res.skills.combat.toFixed(1)}</span>
                        <span>Trade {res.skills.trading.toFixed(1)}</span>
                        <span>Carpentry {res.skills.carpentry.toFixed(1)}</span>
                      </div>

                      {/* Work & Housing Controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[#3b2d1f]">
                        <div>
                          <label className="block text-[10px] text-[#9e8969] mb-0.5">Discuss &amp; Assign Work</label>
                          <select
                            value={res.profession}
                            onChange={(e) => {
                              const r = onAssignWork(res.id, e.target.value as SettlementProfession);
                              setFeedback({ ok: r.accepted, text: `${res.name}: ${r.reason}` });
                            }}
                            className="w-full rpg-inset px-2 py-1 text-xs text-[#f5ead4]"
                          >
                            {ALL_PROFESSIONS.map((p) => (
                              <option key={p} value={p}>
                                {SETTLEMENT_PROFESSION_LABELS[p]}
                                {res.preferredProfessions.includes(p) ? ' (Preferred)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#9e8969] mb-0.5">Assign Residence</label>
                          <select
                            value={res.houseId ?? ''}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              const r = onAssignHousing(res.id, e.target.value);
                              setFeedback({ ok: r.ok, text: r.message });
                            }}
                            className="w-full rpg-inset px-2 py-1 text-xs text-[#f5ead4]"
                          >
                            <option value="">-- Select House --</option>
                            {overview.houses.map((h) => {
                              const used = h.residentIds.length + (h.isPlayerHousehold ? 1 : 0);
                              return (
                                <option key={h.id} value={h.id}>
                                  {h.name} ({used}/{h.maxOccupancy} beds{!h.doorAccessible ? ' · Blocked' : ''})
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>

                      {res.personalInventory.length > 0 && (
                        <div className="text-[10px] text-[#a89474] font-mono-tabular">
                          Pack:{' '}
                          {res.personalInventory
                            .map((i) => `${i.count}x ${ITEM_CATALOG[i.id]?.name ?? i.id}`)
                            .join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* HOUSING & HOUSEHOLD TAB */}
          {tab === 'housing' && (
            <div className="space-y-3">
              <div className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f0cf7b]">
                      Player Household &amp; Shared Pantry
                    </h3>
                    <p className="text-[11px] text-[#bfa989] font-mono-tabular">
                      Household Coin {formatCurrency(overview.household.silverCopper)} · Food Consumed Today{' '}
                      {overview.household.dailyFoodConsumed} · Members {overview.household.memberIds.length}
                    </p>
                  </div>
                </div>

                {/* Pantry Contents */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rpg-inset p-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#e6d7ba]">
                      Shared Pantry ({overview.household.pantryItems.reduce((a, b) => a + b.count, 0)}/
                      {overview.household.maxCapacity})
                    </div>
                    {overview.household.pantryItems.length === 0 ? (
                      <p className="text-[11px] italic text-[#8c785c]">
                        Household pantry is empty. Deposit food so spouse and residents can dine at home.
                      </p>
                    ) : (
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {overview.household.pantryItems.map((it: ChestItemEntry) => (
                          <div
                            key={it.id}
                            className="flex items-center justify-between gap-2 bg-[#120d09] px-2 py-1 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={16} />}
                              <span className="truncate text-[#f5ead4]">
                                {ITEM_CATALOG[it.id]?.name ?? it.id}
                              </span>
                              <span className="font-mono-tabular text-[#f0cf7b]">x{it.count}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const r = onWithdrawPantry(it.id, 1);
                                setFeedback({ ok: r.ok, text: r.message });
                              }}
                              className="rpg-btn px-2 py-0.5 text-[10px] cursor-pointer"
                            >
                              Take 1
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rpg-inset p-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#e6d7ba] inline-flex items-center gap-1">
                      <Backpack className="w-3.5 h-3.5 text-[#f0cf7b]" />
                      <span>Deposit from Pack to Pantry</span>
                    </div>
                    {packDepositables.length === 0 ? (
                      <p className="text-[11px] italic text-[#8c785c]">Pack has no items to deposit.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {packDepositables.map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => {
                              const r = onDepositPantry(it.id, 1);
                              setFeedback({ ok: r.ok, text: r.message });
                            }}
                            className="rpg-btn px-2 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>+1 {it.name}</span>
                            <span className="text-[#9e8969] font-mono-tabular">({it.count})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {overview.household.contributionsLog.length > 0 && (
                  <div className="text-[11px] text-[#bfa989] space-y-0.5 pt-1 border-t border-[#3b2d1f]">
                    <div className="font-semibold text-[#e6d7ba]">Recent Household Chronicle</div>
                    {overview.household.contributionsLog.slice(0, 4).map((entry, idx) => (
                      <div key={idx}>
                        Day {entry.day}: <strong>{entry.memberName}</strong> — {entry.summary}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Residential Buildings List */}
              {overview.houses.length === 0 ? (
                <div className="rpg-inset p-5 text-center text-xs text-[#bfa989]">
                  No enclosed houses detected yet. Build an enclosed house with walls, roof, beds, and a single entrance door.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {overview.houses.map((house) => {
                    const occupantNames = house.residentIds
                      .map((rid) => overview.residents.find((r) => r.id === rid)?.name ?? rid)
                      .filter(Boolean);
                    const totalUsed = house.residentIds.length + (house.isPlayerHousehold ? 1 : 0);
                    return (
                      <div key={house.id} className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-display font-bold text-[#f6ecd7]">
                              {house.name}
                              {house.isPlayerHousehold && (
                                <span className="text-xs text-[#f0cf7b] font-sans ml-1.5">· Player Household</span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#bfa989]">
                              Door ({house.doorTx}, {house.doorTy}) · Doors {house.usableDoorCount} · Beds{' '}
                              {totalUsed}/{house.maxOccupancy}
                            </div>
                          </div>
                          {!house.isPlayerHousehold && (
                            <button
                              type="button"
                              onClick={() => {
                                const r = onSetPlayerHousehold(house.id);
                                setFeedback({ ok: r.ok, text: r.message });
                              }}
                              className="rpg-btn px-2 py-1 text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              Set Household
                            </button>
                          )}
                        </div>

                        {!house.doorAccessible ? (
                          <div className="bg-[#291311] border border-[#75332d] px-2.5 py-1 text-[11px] text-[#f2a69e]">
                            {house.doorBlockedReason ?? 'Entrance invalid or blocked.'}
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#9ce6b0]">Entrance accessible</div>
                        )}

                        <div className="text-xs text-[#dfd3bc]">
                          Occupants:{' '}
                          {house.isPlayerHousehold ? 'You' : ''}
                          {house.isPlayerHousehold && occupantNames.length > 0 ? ', ' : ''}
                          {occupantNames.length > 0
                            ? occupantNames.join(', ')
                            : house.isPlayerHousehold
                              ? ''
                              : 'Unoccupied'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* STORAGE & LOGISTICS TAB */}
          {tab === 'storage' && (
            <div className="space-y-3">
              {overview.storages.length === 0 ? (
                <div className="rpg-inset p-6 text-center text-xs text-[#bfa989]">
                  No storage buildings or chests registered yet. Place a Chest in your settlement (and place an adjacent sign such as &ldquo;Food Storage&rdquo; or &ldquo;Agricultural Storage&rdquo; to specialize it).
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="space-y-2.5">
                    {overview.storages.map((st) => {
                      const pct = st.maxCapacity > 0 ? Math.min(100, Math.round((st.used / st.maxCapacity) * 100)) : 0;
                      const isSel = activeStorage?.id === st.id;
                      return (
                        <div
                          key={st.id}
                          onClick={() => setSelectedStorageId(st.id)}
                          className={`p-3 border cursor-pointer space-y-1.5 ${
                            isSel
                              ? 'bg-[#211a12] border-[#b89152]'
                              : 'bg-[#17120e] border-[#4a3925] hover:border-[#806544]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-display font-bold text-[#f6ecd7]">{st.name}</div>
                              <div className="text-[11px] font-mono-tabular text-[#bfa989]">
                                {STORAGE_CATEGORY_LABELS[st.category]} · Tile ({st.tx}, {st.ty}) ·{' '}
                                {st.accessible ? 'Accessible' : 'Blocked'}
                              </div>
                            </div>
                            <span className="text-xs font-mono-tabular text-[#f0cf7b]">
                              {st.used}/{st.maxCapacity}
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#0a0705] border border-[#3d2e1e]">
                            <div
                              className="h-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: pct >= 95 ? '#f07167' : '#d69d46',
                              }}
                            />
                          </div>
                          {!st.accessible && st.blockedReason && (
                            <div className="text-[11px] text-[#f2a69e]">{st.blockedReason}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {activeStorage && (
                    <div className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-3">
                      <div className="flex items-center justify-between border-b border-[#3b2d1f] pb-2">
                        <div>
                          <h3 className="font-display text-sm font-bold text-[#f0cf7b]">{activeStorage.name}</h3>
                          <p className="text-[11px] font-mono-tabular text-[#bfa989]">
                            {STORAGE_CATEGORY_LABELS[activeStorage.category]} · Capacity {activeStorage.used}/
                            {activeStorage.maxCapacity}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {activeStorage.items.length === 0 ? (
                          <p className="text-xs italic text-[#8c785c]">No items stored here yet.</p>
                        ) : (
                          activeStorage.items.map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between gap-2 bg-[#110c08] px-2.5 py-1.5 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {ITEM_SPRITES[it.id] && <PixelCanvasIcon grid={ITEM_SPRITES[it.id]} size={18} />}
                                <span className="truncate text-[#f5ead4]">
                                  {ITEM_CATALOG[it.id]?.name ?? it.id}
                                </span>
                                <span className="font-mono-tabular text-[#f0cf7b]">x{it.count}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const r = onWithdrawStorage(activeStorage.id, it.id, 1);
                                  setFeedback({ ok: r.ok, text: r.message });
                                }}
                                className="rpg-btn px-2 py-0.5 text-[10px] cursor-pointer"
                              >
                                Withdraw 1
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#3b2d1f] space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#d9ccb2]">Deposit from Your Pack</div>
                        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                          {packDepositables.map((it) => (
                            <button
                              key={it.id}
                              type="button"
                              onClick={() => {
                                const r = onDepositStorage(activeStorage.id, it.id, 1);
                                setFeedback({ ok: r.ok, text: r.message });
                              }}
                              className="rpg-btn px-2 py-1 text-[11px] cursor-pointer"
                            >
                              Store 1 {it.name} ({it.count})
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {overview.reservations.length > 0 && (
                <div className="rpg-inset p-3 space-y-1">
                  <div className="text-xs font-semibold text-[#e6d7ba]">
                    Active Logistics Reservations ({overview.reservations.length})
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#bfa989] space-y-0.5">
                    {overview.reservations.map((r) => (
                      <div key={r.id}>
                        {r.holderId} reserved {r.targetKind} ({r.itemId ?? r.resourceKey} ×{r.count})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ECONOMY & TRADE TAB */}
          {tab === 'economy' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#3b2d1f] pb-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f0cf7b]">
                      Grounded Settlement Trade Stock
                    </h3>
                    <p className="text-[11px] text-[#bfa989]">
                      Trade strictly draws from Trade/General warehouse stock and settlement coin ({formatCurrency(overview.treasuryGold)}).
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#f0cf7b]">
                    Your Coin {formatCurrency(playerGold)}
                  </span>
                </div>

                {tradeStockEntries.length === 0 ? (
                  <p className="text-xs italic text-[#8c785c]">
                    No stocked goods in Trade Warehouse or General Warehouse yet. Farmers, blacksmiths, hunters, and carpenters deposit produced items here.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {tradeStockEntries.map(([itemId, count]) => {
                      const price = getBaseItemTradePrice(itemId);
                      return (
                        <div
                          key={itemId}
                          className="flex items-center justify-between gap-2 bg-[#110c08] px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {ITEM_SPRITES[itemId] && <PixelCanvasIcon grid={ITEM_SPRITES[itemId]} size={18} />}
                            <span className="truncate text-[#f5ead4]">{ITEM_CATALOG[itemId]?.name ?? itemId}</span>
                            <span className="font-mono-tabular text-[#bfa989]">Stock {count}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const r = onTradeMerchant('buy', itemId, 1, price);
                              setFeedback({ ok: r.ok, text: r.message });
                            }}
                            className="rpg-btn-gold px-2.5 py-1 text-[10px] font-mono-tabular cursor-pointer"
                          >
                            Buy 1 ({formatCurrency(price)})
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2 border-t border-[#3b2d1f] space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#d9ccb2]">Sell Pack Goods to Settlement</div>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                    {packDepositables.map((it) => {
                      const sellPrice = Math.max(8, Math.round(getBaseItemTradePrice(it.id) * 0.7));
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => {
                            const r = onTradeMerchant('sell', it.id, 1, sellPrice);
                            setFeedback({ ok: r.ok, text: r.message });
                          }}
                          className="rpg-btn-emerald px-2 py-1 text-[10px] font-mono-tabular cursor-pointer"
                        >
                          Sell 1 {it.name} (+{formatCurrency(sellPrice)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-[#17120e] border border-[#4a3925] p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 border-b border-[#3b2d1f] pb-2">
                  <Hammer className="w-4 h-4 text-[#f0cf7b]" />
                  <h3 className="font-display text-sm font-bold text-[#f0cf7b]">
                    Real Production &amp; Consumption Log
                  </h3>
                </div>
                {overview.productionLog.length === 0 ? (
                  <p className="text-xs italic text-[#8c785c]">
                    No production or consumption recorded yet. Assign farmers, blacksmiths, hunters, or carpenters to begin real settlement output.
                  </p>
                ) : (
                  <div className="space-y-1 max-h-80 overflow-y-auto text-xs font-mono-tabular">
                    {overview.productionLog.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 bg-[#110c08] px-2.5 py-1.5"
                      >
                        <div className="truncate text-[#e6d7ba]">
                          <span className="text-[#8c785c]">D{entry.day}</span> · {entry.residentName} ({entry.profession})
                        </div>
                        <div
                          className={`shrink-0 ${
                            entry.action === 'consumed' ? 'text-[#f2cf78]' : 'text-[#9ce6b0]'
                          }`}
                        >
                          {entry.action} {entry.count}x {ITEM_CATALOG[entry.itemId]?.name ?? entry.itemId}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PROBLEMS TAB */}
          {tab === 'problems' && (
            <div className="space-y-2">
              {overview.problems.length === 0 ? (
                <div className="rpg-inset p-6 text-center space-y-1">
                  <Sprout className="w-6 h-6 text-[#9ce6b0] mx-auto" />
                  <p className="text-sm font-semibold text-[#f5ead4]">All settlement systems nominal.</p>
                  <p className="text-xs text-[#bfa989]">
                    No blocked doors, missing materials, food shortages, or unassigned obstacles detected.
                  </p>
                </div>
              ) : (
                overview.problems.map((p) => (
                  <div
                    key={p.id}
                    className={`p-3 border text-xs flex items-start justify-between gap-3 ${
                      p.severity === 'critical'
                        ? 'bg-[#291311] border-[#8c362e] text-[#ffd4cf]'
                        : 'bg-[#211910] border-[#78572c] text-[#f2dfb8]'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="font-display font-bold uppercase tracking-wide text-[11px]">
                        {p.severity} · {p.kind.replace('_', ' ')}
                      </div>
                      <div>{p.summary}</div>
                    </div>
                    <span className="font-mono-tabular text-[10px] text-[#bfa989] shrink-0">
                      Day {p.day}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
