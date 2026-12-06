import { useMemo, useState } from 'react';
import {
  Feather,
  Send,
  Truck,
  Users,
  X,
  Package,
  ArrowRight,
  ScrollText,
  Radio,
  CheckCircle2,
  Clock,
  Shuffle,
} from 'lucide-react';
import { GameSimulation } from '../engine/simulation';
import { ITEM_CATALOG } from '../engine/catalog';
import { CARAVAN_CAPACITY, getCaravanCargoTotal } from '../engine/economy';
import { getElderRavenPrompts } from '../engine/offlineDM';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets } from './MedievalChrome';

export type MessengerTab = 'elders' | 'caravans' | 'players';

interface MessengerModalProps {
  snapshot: ReturnType<GameSimulation['getMessengerNetworkSnapshot']>;
  playerName: string;
  coopConnected: boolean;
  coopRoomCode: string | null;
  initialTab?: MessengerTab;
  onSendToElder: (
    townName: string,
    message: string,
    birdKind: 'raven' | 'pigeon'
  ) => { ok: boolean; error?: string };
  onCreateSupplyRequest: (opts: {
    supplierTownName: string;
    requestingTownName?: string;
    targetStrongholdId?: string;
    itemId: string;
    count: number;
    birdKind: 'raven' | 'pigeon';
  }) => { ok: boolean; message: string };
  onSendToPlayer: (
    text: string,
    targetPlayerId: string | undefined,
    birdKind: 'raven' | 'pigeon'
  ) => void;
  onClose: () => void;
}

const REQUESTABLE_ITEMS = [
  'bread',
  'salted_rations',
  'wood',
  'stone',
  'iron_ingot',
  'grain',
  'flour',
  'raw_hide',
  'leather',
  'wool',
  'wool_cloth',
  'healing_salve',
  'arrow_bundle',
  'herbs',
];

export function MessengerModal({
  snapshot,
  playerName,
  coopConnected,
  coopRoomCode,
  initialTab = 'elders',
  onSendToElder,
  onCreateSupplyRequest,
  onSendToPlayer,
  onClose,
}: MessengerModalProps) {
  const [tab, setTab] = useState<MessengerTab>(initialTab);
  const [selectedTownName, setSelectedTownName] = useState<string>(
    snapshot.towns[0]?.town.name ?? 'Oakhaven'
  );
  const [birdKind, setBirdKind] = useState<'raven' | 'pigeon'>('raven');
  const [elderMsg, setElderMsg] = useState('');
  const [promptOffset, setPromptOffset] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Supply request form state
  const [supplierTown, setSupplierTown] = useState<string>(
    snapshot.towns[0]?.town.name ?? 'Oakhaven'
  );
  const [destValue, setDestValue] = useState<string>(() => {
    if (snapshot.strongholds.length > 0) return `stronghold:${snapshot.strongholds[0].id}`;
    return snapshot.towns[1]?.town.name ? `town:${snapshot.towns[1].town.name}` : '';
  });
  const [requestItemId, setRequestItemId] = useState<string>('bread');
  const [requestCount, setRequestCount] = useState<number>(6);

  // Co-op bird chat state
  const [targetPlayerId, setTargetPlayerId] = useState<string>('all');
  const [coopBirdText, setCoopBirdText] = useState('');

  const selectedTownEntry = useMemo(
    () => snapshot.towns.find((t) => t.town.name === selectedTownName) ?? snapshot.towns[0],
    [snapshot.towns, selectedTownName]
  );

  const supplierEntry = useMemo(
    () => snapshot.towns.find((t) => t.town.name === supplierTown) ?? snapshot.towns[0],
    [snapshot.towns, supplierTown]
  );

  const availableRequestItems = useMemo(() => {
    const stock = supplierEntry?.settlement.stock ?? {};
    const combined = Array.from(
      new Set([
        ...REQUESTABLE_ITEMS,
        ...Object.keys(stock).filter((id) => (stock[id] ?? 0) > 1 && ITEM_CATALOG[id]),
      ])
    );
    return combined.map((id) => ({
      id,
      name: ITEM_CATALOG[id]?.name ?? id,
      stock: stock[id] ?? 0,
    }));
  }, [supplierEntry]);

  const handleDispatchElder = (msg: string) => {
    if (!selectedTownEntry) return;
    const res = onSendToElder(selectedTownEntry.town.name, msg, birdKind);
    if (res.ok) {
      setElderMsg('');
      setFeedback({
        ok: true,
        text: `${birdKind === 'raven' ? 'Raven' : 'Pigeon'} dispatched to ${selectedTownEntry.elderName} in ${selectedTownEntry.town.name}.`,
      });
    } else if (res.error) {
      setFeedback({ ok: false, text: res.error });
    }
  };

  const handleSupplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destValue) {
      setFeedback({ ok: false, text: 'Select a receiving settlement or stronghold.' });
      return;
    }
    const isStronghold = destValue.startsWith('stronghold:');
    const targetId = destValue.split(':').slice(1).join(':');
    const res = onCreateSupplyRequest({
      supplierTownName: supplierTown,
      requestingTownName: isStronghold ? undefined : targetId,
      targetStrongholdId: isStronghold ? targetId : undefined,
      itemId: requestItemId,
      count: requestCount,
      birdKind,
    });
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleCoopBirdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = coopBirdText.trim();
    if (!clean) return;
    onSendToPlayer(clean, targetPlayerId === 'all' ? undefined : targetPlayerId, birdKind);
    setCoopBirdText('');
    setFeedback({
      ok: true,
      text: `${birdKind === 'raven' ? 'Raven' : 'Carrier Pigeon'} released across the realm!`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={8} />
        {/* Header */}
        <div className="rpg-header-band flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="rpg-slot w-9 h-9 flex items-center justify-center shrink-0">
              <Feather className="w-5 h-5 text-[#9fc7f0]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f6ecd7]">
                Messenger Birds &amp; Merchants&apos; Guild Ledger
              </h2>
              <p className="text-xs text-[#bfa989]">
                Remote Elder diplomacy, Elder-to-Elder supply orders, 1-per-town Guild Caravans, and Co-op bird post.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bird Picker */}
            <div className="flex items-center rpg-inset p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBirdKind('raven')}
                className={`px-2.5 py-1 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  birdKind === 'raven'
                    ? 'bg-[#2a1f12] text-[#f0cf7b] border border-[#8a683a]'
                    : 'text-[#9e8969] hover:text-[#efe5d1] border border-transparent'
                }`}
              >
                Raven
              </button>
              <button
                type="button"
                onClick={() => setBirdKind('pigeon')}
                className={`px-2.5 py-1 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  birdKind === 'pigeon'
                    ? 'bg-[#192b3d] text-[#a8d4ff] border border-[#4a7ba8]'
                    : 'text-[#9e8969] hover:text-[#efe5d1] border border-transparent'
                }`}
              >
                Pigeon
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer"
              aria-label="Close messenger ledger"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2.5 border-b border-[#4a3925] rpg-tex-stone">
          <button
            type="button"
            onClick={() => setTab('elders')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'elders'
                ? 'border-[#e6c16c] text-[#f0cf7b]'
                : 'border-transparent text-[#bfa989] hover:text-[#f6ecd7]'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Elder Ravens ({snapshot.towns.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('caravans')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'caravans'
                ? 'border-[#e6c16c] text-[#f0cf7b]'
                : 'border-transparent text-[#bfa989] hover:text-[#f6ecd7]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Guild Caravans &amp; Supply Requests ({snapshot.caravans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'players'
                ? 'border-[#e6c16c] text-[#f0cf7b]'
                : 'border-transparent text-[#bfa989] hover:text-[#f6ecd7]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Co-op Bird Post ({snapshot.remotePlayers.length})
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-[#120e0b]">
          {feedback && (
            <div
              className={`px-3.5 py-2 text-xs border ${
                feedback.ok
                  ? 'bg-[#16291c] border-[#437851] text-[#96e3ab]'
                  : 'bg-[#2a1211] border-[#82332c] text-[#f2b3ac]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {snapshot.activeFlights.length > 0 && (
            <div className="rpg-inset border-[#4a6f94] px-3 py-2 flex flex-wrap items-center gap-2 text-[11px] text-[#a8d4ff]">
              <Feather className="w-3.5 h-3.5 text-[#88bce8] shrink-0" />
              <span className="font-semibold">In the Air:</span>
              {snapshot.activeFlights.slice(0, 4).map((f) => (
                <span key={f.id} className="bg-[#17120e] border border-[#4a3925] px-2 py-0.5 font-mono-tabular text-[#efe5d1]">
                  {f.birdKind === 'raven' ? 'Raven' : 'Pigeon'} {f.senderName.split(' ')[0]} →{' '}
                  {f.recipientName.split(' ')[0]} ({Math.round(f.progress * 100)}%)
                </span>
              ))}
            </div>
          )}

          {/* TAB 1: ELDER RAVENS */}
          {tab === 'elders' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Settlements list */}
              <div className="md:col-span-4 space-y-2">
                <div className="text-xs font-semibold text-[#bfa989] uppercase tracking-wide">
                  Settlement Elders
                </div>
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {snapshot.towns.map((entry) => {
                    const isSelected = selectedTownEntry?.town.name === entry.town.name;
                    const cargoTotal = entry.caravan ? getCaravanCargoTotal(entry.caravan.cargo) : 0;
                    const cap = entry.caravan?.capacity ?? CARAVAN_CAPACITY;
                    return (
                      <button
                        key={`${entry.town.name}_${entry.town.tx}_${entry.town.ty}`}
                        type="button"
                        onClick={() => setSelectedTownName(entry.town.name)}
                        className={`w-full text-left border p-3 transition-colors cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-[#241b12] border-[#e6c16c]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#8a683a]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#f6ecd7]">{entry.town.name}</span>
                          <span
                            className={`text-[10px] font-mono-tabular px-1.5 py-0.5 border ${
                              entry.caravan?.status === 'loading'
                                ? 'bg-[#2a1f12] text-[#f0cf7b] border-[#7a5b2d]'
                                : 'bg-[#162433] text-[#a8d4ff] border-[#4a7ba8]'
                            }`}
                          >
                            {entry.caravan?.status === 'loading'
                              ? `Wagon ${cargoTotal}/${cap}`
                              : `In Transit`}
                          </span>
                        </div>
                        <div className="text-xs text-[#bfa989]">Elder {entry.elderName}</div>
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          {entry.shortages.slice(0, 2).map((s) => (
                            <span key={s.itemId} className="text-[#f2b3ac] bg-[#2a1211] border border-[#702d28] px-1.5 py-0.5">
                              Low {ITEM_CATALOG[s.itemId]?.name ?? s.itemId}
                            </span>
                          ))}
                          {entry.surpluses.slice(0, 2).map((s) => (
                            <span key={s.itemId} className="text-[#96e3ab] bg-[#16291c] border border-[#3e6e4b] px-1.5 py-0.5">
                              +{s.surplus} {ITEM_CATALOG[s.itemId]?.name ?? s.itemId}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compose & Missive History */}
              <div className="md:col-span-8 space-y-3">
                {selectedTownEntry && (
                  <div className="rpg-inset p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4a3925] pb-2.5">
                      <div>
                        <div className="text-sm font-bold text-[#f6ecd7]">
                          {selectedTownEntry.elderName} — Elder of {selectedTownEntry.town.name}
                        </div>
                        <div className="text-xs text-[#bfa989] font-mono-tabular flex flex-wrap items-center gap-2 mt-0.5">
                          <span>Coords ({selectedTownEntry.town.tx}, {selectedTownEntry.town.ty})</span>
                          <span>·</span>
                          <span>Treasury: <CoinAmount copper={selectedTownEntry.settlement.treasuryGold} /></span>
                          {selectedTownEntry.caravan && (
                            <>
                              <span>·</span>
                              <span className="text-[#f0cf7b]">
                                {selectedTownEntry.caravan.status === 'loading'
                                  ? `Guild Wagon loading (${getCaravanCargoTotal(selectedTownEntry.caravan.cargo)}/${selectedTownEntry.caravan.capacity})`
                                  : `Guild Wagon -> ${selectedTownEntry.caravan.status === 'traveling_outbound' ? selectedTownEntry.caravan.targetName : selectedTownEntry.caravan.homeTownName}`}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick inquiries */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {getElderRavenPrompts(selectedTownEntry.town.name, promptOffset).map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => handleDispatchElder(prompt)}
                          className="rpg-btn px-2.5 py-1 text-[11px] text-[#efe5d1] cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPromptOffset((v) => v + 1)}
                        className="rpg-btn px-2 py-1 text-[11px] text-[#f0cf7b] inline-flex items-center gap-1 cursor-pointer"
                        title="Show more scroll questions"
                      >
                        <Shuffle className="w-3 h-3" />
                        More
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleDispatchElder(elderMsg);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        maxLength={220}
                        value={elderMsg}
                        onChange={(e) => setElderMsg(e.target.value)}
                        placeholder={`Send a ${birdKind} scroll to ${selectedTownEntry.elderName}...`}
                        className="flex-1 bg-[#17120e] border border-[#4a3925] px-3 py-2 text-sm text-[#f6ecd7] placeholder-[#826f55] focus:outline-none focus:border-[#c49a58]"
                      />
                      <button
                        type="submit"
                        disabled={!elderMsg.trim()}
                        className="rpg-btn-gold px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send {birdKind === 'raven' ? 'Raven' : 'Pigeon'}
                      </button>
                    </form>
                  </div>
                )}

                {/* Missives feed */}
                <div className="rpg-inset p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-[#bfa989]">Recent Dispatch Scrolls</div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {snapshot.missives.length === 0 ? (
                      <div className="text-xs text-[#9e8969] py-4 text-center">
                        No messenger birds dispatched yet. Send a raven or carrier pigeon above.
                      </div>
                    ) : (
                      snapshot.missives.map((m) => (
                        <div key={m.id} className="bg-[#17120e] border border-[#3a2d1e] p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#9e8969]">
                            <span>
                              <span className="text-[#f0cf7b] font-semibold">{m.senderName}</span>
                              {' → '}
                              <span className="text-[#f6ecd7] font-semibold">{m.recipientName}</span>
                            </span>
                            <span className="font-mono-tabular">
                              {m.birdKind === 'raven' ? 'Raven' : 'Pigeon'} · {m.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-[#efe5d1]">&ldquo;{m.message}&rdquo;</p>
                          {m.reply && (
                            <p className="text-xs text-[#96e3ab] border-l-2 border-[#437851] pl-2 mt-1">
                              Reply: &ldquo;{m.reply}&rdquo;
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MERCHANTS' GUILD CARAVANS & SUPPLY REQUESTS */}
          {tab === 'caravans' && (
            <div className="space-y-4">
              {/* Broker Elder-to-Elder or Stronghold Supply Request */}
              <form
                onSubmit={handleSupplySubmit}
                className="rpg-inset p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#f6ecd7]">
                    <Package className="w-4 h-4 text-[#f0cf7b]" />
                    <span>Dispatch Supply Bird (Elder-to-Elder or Stronghold Support)</span>
                  </div>
                  <span className="text-[11px] text-[#bfa989]">
                    1 caravan per settlement · Waits until {CARAVAN_CAPACITY}/{CARAVAN_CAPACITY} full before departing
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                  <div>
                    <label className="block text-[11px] text-[#bfa989] mb-1">From Supplier Elder</label>
                    <select
                      value={supplierTown}
                      onChange={(e) => setSupplierTown(e.target.value)}
                      className="w-full bg-[#17120e] border border-[#4a3925] px-2.5 py-2 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#c49a58]"
                    >
                      {snapshot.towns.map((t) => (
                        <option key={`${t.town.name}_${t.town.tx}_${t.town.ty}`} value={t.town.name}>
                          {t.town.name} ({t.elderName.split(' ')[0]})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#bfa989] mb-1">Deliver To</label>
                    <select
                      value={destValue}
                      onChange={(e) => setDestValue(e.target.value)}
                      className="w-full bg-[#17120e] border border-[#4a3925] px-2.5 py-2 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#c49a58]"
                    >
                      {snapshot.strongholds.length > 0 && (
                        <optgroup label="Player Strongholds">
                          {snapshot.strongholds.map((sh) => (
                            <option key={sh.id} value={`stronghold:${sh.id}`}>
                              ★ {sh.name} (Stronghold)
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Villages (Elder-to-Elder)">
                        {snapshot.towns
                          .filter((t) => t.town.name !== supplierTown)
                          .map((t) => (
                            <option key={`${t.town.name}_${t.town.tx}_${t.town.ty}`} value={`town:${t.town.name}`}>
                              {t.town.name} ({t.elderName.split(' ')[0]})
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#bfa989] mb-1">Commodity</label>
                    <select
                      value={requestItemId}
                      onChange={(e) => setRequestItemId(e.target.value)}
                      className="w-full bg-[#17120e] border border-[#4a3925] px-2.5 py-2 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#c49a58]"
                    >
                      {availableRequestItems.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} (Stock: {it.stock})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#bfa989] mb-1">Crates ({requestCount})</label>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={requestCount}
                      onChange={(e) => setRequestCount(Number(e.target.value))}
                      className="w-full accent-[#dfbc72]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rpg-btn-gold py-2 px-3 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Feather className="w-3.5 h-3.5" />
                    Send Supply Bird
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Guild Caravan Fleet (1 per Settlement) */}
                <div className="lg:col-span-7 space-y-2">
                  <div className="text-xs font-semibold text-[#bfa989] uppercase tracking-wide">
                    Merchants&apos; Guild Caravans (1 Per Settlement)
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {snapshot.caravans.map((c) => {
                      const total = getCaravanCargoTotal(c.cargo);
                      const pct = Math.min(100, Math.round((total / Math.max(1, c.capacity)) * 100));
                      const cargoEntries = Object.entries(c.cargo).filter(([, n]) => n > 0);
                      return (
                        <div key={c.id} className="bg-[#17120e] border border-[#4a3925] p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-[#f6ecd7] flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5 text-[#f0cf7b]" />
                                <span>{c.homeTownName} Caravan</span>
                                <span className="text-xs font-normal text-[#9e8969]">· {c.guildOverseerName}</span>
                              </div>
                              <div className="text-[11px] text-[#bfa989] mt-0.5 flex items-center gap-1.5">
                                {c.status === 'loading' ? (
                                  <>
                                    <Clock className="w-3 h-3 text-[#f0cf7b]" />
                                    <span>Waiting at gate until full ({total}/{c.capacity} crates)</span>
                                  </>
                                ) : c.status === 'traveling_outbound' ? (
                                  <>
                                    <ArrowRight className="w-3 h-3 text-[#86d496]" />
                                    <span className="text-[#96e3ab]">
                                      En route to {c.targetName} ({c.targetKind === 'stronghold' ? 'Stronghold' : 'Village'})
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <ArrowRight className="w-3 h-3 text-[#9fc7f0]" />
                                    <span className="text-[#a8d4ff]">Returning to {c.homeTownName} from {c.targetName}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-mono-tabular px-2 py-0.5 border font-semibold ${
                                c.status === 'loading'
                                  ? 'bg-[#2a1f12] text-[#f0cf7b] border-[#7a5b2d]'
                                  : c.status === 'traveling_outbound'
                                    ? 'bg-[#16291c] text-[#96e3ab] border-[#3e6e4b]'
                                    : 'bg-[#162433] text-[#a8d4ff] border-[#4a7ba8]'
                              }`}
                            >
                              {total}/{c.capacity}
                            </span>
                          </div>

                          <div className="h-1.5 bg-[#0e0b09] border border-[#3a2d1e] overflow-hidden">
                            <div
                              className={`h-full ${
                                c.status === 'loading'
                                  ? 'bg-[#d7ae5b]'
                                  : c.status === 'traveling_outbound'
                                    ? 'bg-[#4f9e66]'
                                    : 'bg-[#6ca6db]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {cargoEntries.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {cargoEntries.map(([itemId, count]) => (
                                <span
                                  key={itemId}
                                  className="inline-flex items-center gap-1 bg-[#0e0b09] border border-[#3a2d1e] px-1.5 py-0.5 text-[10px] text-[#efe5d1] font-mono-tabular"
                                >
                                  {ITEM_SPRITES[itemId] && <PixelCanvasIcon grid={ITEM_SPRITES[itemId]} size={12} />}
                                  {ITEM_CATALOG[itemId]?.name ?? itemId} x{count}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Supply Orders */}
                <div className="lg:col-span-5 space-y-2">
                  <div className="text-xs font-semibold text-[#bfa989] uppercase tracking-wide">
                    Supply Orders ({snapshot.supplyRequests.length})
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {snapshot.supplyRequests.length === 0 ? (
                      <div className="rpg-inset p-4 text-xs text-[#9e8969] text-center">
                        No supply requests yet. Send a bird above or wait for Elders to request scarce goods.
                      </div>
                    ) : (
                      [...snapshot.supplyRequests].reverse().map((req) => (
                        <div key={req.id} className="bg-[#17120e] border border-[#4a3925] p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#f6ecd7]">
                              {req.count}x {ITEM_CATALOG[req.itemId]?.name ?? req.itemId}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 border inline-flex items-center gap-1 ${
                                req.status === 'fulfilled'
                                  ? 'bg-[#16291c] text-[#96e3ab] border-[#3e6e4b]'
                                  : req.status === 'in_transit'
                                    ? 'bg-[#162433] text-[#a8d4ff] border-[#4a7ba8]'
                                    : 'bg-[#2a1f12] text-[#f0cf7b] border-[#7a5b2d]'
                              }`}
                            >
                              {req.status === 'fulfilled' && <CheckCircle2 className="w-3 h-3" />}
                              {req.status === 'fulfilled'
                                ? 'Delivered'
                                : req.status === 'in_transit'
                                  ? 'In Transit'
                                  : req.status === 'loading'
                                    ? 'Loading Wagon'
                                    : 'Ordered'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#bfa989]">
                            {req.fromTownName} → {req.toTownName} ({req.targetKind === 'stronghold' ? 'Stronghold' : 'Town'})
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CO-OP PLAYER MISSIVES */}
          {tab === 'players' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 rpg-inset p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f6ecd7] inline-flex items-center gap-1.5">
                    <Radio className={`w-3.5 h-3.5 ${coopConnected ? 'text-[#86d496]' : 'text-[#8c785c]'}`} />
                    {coopRoomCode ? `Co-op Bastion ${coopRoomCode}` : 'Solo Session'}
                  </span>
                  <span className={coopConnected ? 'text-[#86d496] font-mono-tabular' : 'text-[#9e8969]'}>
                    {coopConnected ? `${snapshot.remotePlayers.length} Allies Online` : 'Local Only'}
                  </span>
                </div>

                {!coopRoomCode ? (
                  <p className="text-xs text-[#bfa989] leading-relaxed">
                    Launch or join a Co-op Room from the Title Screen to send long-distance Carrier Pigeons &amp; Ravens directly to other players across the map.
                  </p>
                ) : (
                  <form onSubmit={handleCoopBirdSubmit} className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-[#bfa989] mb-1">Recipient Player</label>
                      <select
                        value={targetPlayerId}
                        onChange={(e) => setTargetPlayerId(e.target.value)}
                        className="w-full bg-[#17120e] border border-[#4a3925] px-2.5 py-2 text-xs text-[#f6ecd7] focus:outline-none focus:border-[#c49a58]"
                      >
                        <option value="all">All Connected Allies</option>
                        {snapshot.remotePlayers.map((rp) => (
                          <option key={rp.id} value={rp.id}>
                            {rp.name} ({Math.round(rp.x / 32)}, {Math.round(rp.y / 32)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#bfa989] mb-1">Scroll Message ({playerName})</label>
                      <textarea
                        rows={3}
                        maxLength={220}
                        value={coopBirdText}
                        onChange={(e) => setCoopBirdText(e.target.value)}
                        placeholder="Request aid, mark ruins, or coordinate supply caravans..."
                        className="w-full bg-[#17120e] border border-[#4a3925] px-3 py-2 text-xs text-[#f6ecd7] placeholder-[#826f55] focus:outline-none focus:border-[#c49a58]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!coopBirdText.trim() || !coopConnected}
                      className="rpg-btn-gold w-full py-2 px-3 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Feather className="w-3.5 h-3.5" />
                      Dispatch {birdKind === 'raven' ? 'Raven' : 'Carrier Pigeon'}
                    </button>
                  </form>
                )}
              </div>

              <div className="md:col-span-7 rpg-inset p-4 space-y-2">
                <div className="text-xs font-semibold text-[#bfa989]">Player Bird Post Log</div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {snapshot.missives.filter((m) => m.kindType === 'player_missive').length === 0 ? (
                    <div className="text-xs text-[#9e8969] py-6 text-center">
                      No player-to-player messenger flights recorded yet.
                    </div>
                  ) : (
                    snapshot.missives
                      .filter((m) => m.kindType === 'player_missive')
                      .map((m) => (
                        <div key={m.id} className="bg-[#17120e] border border-[#3a2d1e] p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#9e8969]">
                            <span>
                              <span className="text-[#9fc7f0] font-semibold">{m.senderName}</span>
                              {' → '}
                              <span className="text-[#f6ecd7] font-semibold">{m.recipientName}</span>
                            </span>
                            <span className="font-mono-tabular">
                              {m.birdKind === 'raven' ? 'Raven' : 'Pigeon'} · {m.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-[#efe5d1]">&ldquo;{m.message}&rdquo;</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
