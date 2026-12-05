import { useState } from 'react';
import {
  Users,
  Copy,
  Wifi,
  Plus,
  Globe,
  Shield,
  Sword,
  Sparkles,
  Hammer,
  Trash2,
} from 'lucide-react';
import { CharacterSave, RaceId, WorldSave } from '../types/game';
import { RACES } from '../engine/catalog';
import { buildWebSocketUrl } from '../engine/multiplayer';
import { LayeredHeroIcon, RacePaperDollPreview } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets, PixelFiligreeRule, PixelHudIcon } from './MedievalChrome';
import titleBackdropImg from '../assets/images/pixel_life_title_backdrop_1795957833842.jpg';

interface TitleScreenProps {
  characters: CharacterSave[];
  selectedCharId: string;
  onSelectChar: (id: string) => void;
  onCreateChar: (name: string, race: RaceId) => void;
  onDeleteChar: (id: string) => void;
  worlds: WorldSave[];
  selectedWorldId: string | 'new';
  onSelectWorld: (id: string | 'new') => void;
  onDeleteWorld: (id: string) => void;
  onStartSolo: (newWorldName: string, newSeed?: number) => void;
  onStartCoop: (roomCode: string, seed?: number, serverAddress?: string) => void;
  lanHostingAvailable: boolean;
  lanHosting: { addresses: string[]; port: number } | null;
  lanHostingBusy: boolean;
  lanHostingError: string | null;
  onSetLanHosting: (enabled: boolean) => void;
  onOpenPixelStudioOnTitle: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onMenuInteract: () => void;
}

export function TitleScreen({
  characters,
  selectedCharId,
  onSelectChar,
  onCreateChar,
  onDeleteChar,
  worlds,
  selectedWorldId,
  onSelectWorld,
  onDeleteWorld,
  onStartSolo,
  onStartCoop,
  lanHostingAvailable,
  lanHosting,
  lanHostingBusy,
  lanHostingError,
  onSetLanHosting,
  onOpenPixelStudioOnTitle,
  musicEnabled,
  onToggleMusic,
  onMenuInteract,
}: TitleScreenProps) {
  const [menuTab, setMenuTab] = useState<'play' | 'heroes' | 'codex'>('play');
  const [newCharName, setNewCharName] = useState('');
  const [newCharRace, setNewCharRace] = useState<RaceId>('human');
  const [showNewChar, setShowNewChar] = useState(false);
  const [newWorldName, setNewWorldName] = useState('Ashen Bastion');
  const [seedInput, setSeedInput] = useState('');
  const [coopMode, setCoopMode] = useState(false);
  const [roomCode, setRoomCode] = useState(
    () => new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase().slice(0, 16) || 'ASHEN-42'
  );
  const [serverAddress, setServerAddress] = useState('');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmDeleteWorldId, setConfirmDeleteWorldId] = useState<string | null>(null);
  const [confirmDeleteCharId, setConfirmDeleteCharId] = useState<string | null>(null);

  const activeChar = characters.find((c) => c.id === selectedCharId) || characters[0];
  const activeRace = activeChar ? RACES[activeChar.race || 'human'] : RACES.human;

  const handleStart = () => {
    onMenuInteract();
    const parsedSeed = seedInput.trim() ? Number(seedInput.trim()) || undefined : undefined;
    if (coopMode) {
      try {
        buildWebSocketUrl(serverAddress, window.location);
      } catch (error) {
        setConnectionError(error instanceof Error ? error.message : 'Enter a valid multiplayer server address.');
        return;
      }
      setConnectionError(null);
      onStartCoop(roomCode.trim().toUpperCase().slice(0, 16) || 'ASHEN-42', parsedSeed, serverAddress.trim() || undefined);
    } else {
      onStartSolo(newWorldName || 'Ashen Bastion', parsedSeed);
    }
  };

  const copyInvite = async (inviteUrl: string, address: string) => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyStatus(`Invite copied for ${address}.`);
    } catch {
      setCopyStatus('Copy was blocked. Share the host address and room code above instead.');
    }
  };

  return (
    <div
      onClick={onMenuInteract}
      className="relative w-screen h-screen overflow-hidden bg-[#0b0d12] text-[#e5e1d8] flex flex-col justify-between"
    >
      {/* Bespoke 16:9 Key Art Backdrop with measured contrast scrim */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={titleBackdropImg}
            alt="My Pixel Life fortified medieval bastion in fog"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-75"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#141720] via-[#1b161e] to-[#0b0d12]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#08070a]/96 via-[#0a080c]/74 to-[#08070a]/22" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08070a]/94 via-transparent to-[#08070a]/60" />
      </div>

      {/* Top Navigation & Music Bar */}
      <header className="relative z-10 px-8 md:px-14 lg:px-20 pt-5 flex items-center justify-between gap-3">
        <div className="rpg-hud-plate flex items-center gap-1 p-1">
          {[
            { id: 'play', label: 'Campaign & Co-op' },
            { id: 'heroes', label: 'Heroes & Races' },
            { id: 'codex', label: 'Controls & Guide' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMenuTab(t.id as typeof menuTab)}
              className={`px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                menuTab === t.id
                  ? 'rpg-btn-gold text-[#f7eccd]'
                  : 'text-[#b6a994] hover:text-[#f2e8d4] border border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleMusic}
          className="rpg-btn inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#ede2cc] cursor-pointer whitespace-nowrap shrink-0"
        >
          <PixelHudIcon name={musicEnabled ? 'music' : 'sound_off'} size={16} />
          <span>{musicEnabled ? 'Music: On' : 'Music: Muted'}</span>
        </button>
      </header>

      {/* Main Left-Aligned Launch Panel */}
      <div className="relative z-10 flex-1 flex items-center px-8 md:px-14 lg:px-20">
        <div className="w-full max-w-[490px] space-y-5">
          {/* Bespoke Pixel-Crisp Medieval Title Lockup */}
          <div className="space-y-2">
            <div className="flex items-center gap-3.5">
              <div className="rpg-slot w-11 h-11 flex items-center justify-center shrink-0">
                <svg width="32" height="32" viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated" aria-hidden="true">
                  <rect x="7" y="1" width="2" height="2" fill="#f7d66d" />
                  <rect x="6" y="3" width="4" height="2" fill="#f29d38" />
                  <rect x="5" y="5" width="6" height="2" fill="#e86a24" />
                  <rect x="7" y="4" width="2" height="2" fill="#fff2b2" />
                  <rect x="7" y="7" width="2" height="5" fill="#d8caa8" />
                  <rect x="4" y="11" width="8" height="2" fill="#b78e46" />
                  <rect x="5" y="11" width="6" height="1" fill="#e6c478" />
                  <rect x="7" y="13" width="2" height="2" fill="#7c5b27" />
                </svg>
              </div>
              <h1 className="font-display text-4xl md:text-5xl font-bold tracking-wide text-[#f6ecd7] leading-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.92)]">
                My Pixel Life
              </h1>
            </div>
            <PixelFiligreeRule />
            <p className="text-sm text-[#c8bba4] leading-relaxed max-w-md">
              Summoned into a dying realm of mist, towns, and encroaching undead. Forge pixel arms,
              choose your race &amp; mounts, rise through the Adventurers&apos; Guild, and survive the night.
            </p>
          </div>

          {menuTab === 'play' && (
            <>
              {/* Active Hero Summary Card */}
              <div className="rpg-panel relative p-4 space-y-3">
                <PixelCornerRivets size={7} />
                <div className="flex items-center justify-between gap-2 border-b border-[#3a2f22] pb-2">
                  <span className="text-xs font-medium text-[#b6a78e]">Active Hero · Portable Save</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenPixelStudioOnTitle}
                      className="text-xs text-[#e6c16c] hover:text-[#f7de9c] font-medium whitespace-nowrap cursor-pointer"
                    >
                      Hero Sprite
                    </button>
                    <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setMenuTab('heroes')}
                      className="text-xs text-[#ede2cc] hover:text-[#e6c16c] font-medium whitespace-nowrap cursor-pointer"
                    >
                      Switch / New
                    </button>
                  </div>
                </div>

                {activeChar && (
                  <div className="flex items-center gap-3">
                    <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
                      <LayeredHeroIcon character={activeChar} size={42} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#f6ecd7] truncate">
                          {activeChar.name} · {activeRace.name}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#e6c16c] shrink-0">Lv.{activeChar.stats.level}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#b6a78e] font-mono-tabular">
                        <span className="inline-flex items-center gap-1"><Sword className="w-3 h-3 text-[#e09c44]" /> {activeChar.stats.might} Might</span>
                        <span className="inline-flex items-center gap-1"><Shield className="w-3 h-3 text-[#c8ccd6]" /> {activeChar.stats.defense} Def</span>
                        <span className="inline-flex items-center gap-1"><Sparkles className="w-3 h-3 text-[#b58ee8]" /> {activeChar.stats.arcana} Arc</span>
                        <span className="inline-flex items-center gap-1"><Hammer className="w-3 h-3 text-[#7bc998]" /> {activeChar.stats.forging} Forge</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Solo Realm vs Co-op Bastion */}
              <div className="rpg-panel relative p-4 space-y-3">
                <PixelCornerRivets size={7} />
                <div className="rpg-inset flex items-center gap-1 p-1">
                  <button
                    type="button"
                    onClick={() => setCoopMode(false)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 py-1.5 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      !coopMode ? 'rpg-btn-gold text-[#f7eccd]' : 'text-[#b0a28b] hover:text-[#f2e8d4]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Solo World
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoopMode(true)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 py-1.5 px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      coopMode ? 'rpg-btn-gold text-[#f7eccd]' : 'text-[#b0a28b] hover:text-[#f2e8d4]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Co-op Multiplayer
                  </button>
                </div>

                {!coopMode ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedWorldId}
                        onChange={(e) => {
                          onSelectWorld(e.target.value);
                          setConfirmDeleteWorldId(null);
                        }}
                        aria-label="Select World Save"
                        className="flex-1 min-w-0 bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-2 text-sm text-[#f5efe4] focus:outline-none focus:border-amber-500"
                      >
                        <option value="new">+ Generate New Procedural Realm (with Towns)</option>
                        {worlds.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} — Day {w.day} · {w.colonists.length} Colonists · Seed {w.seed}
                          </option>
                        ))}
                      </select>
                      {selectedWorldId !== 'new' && (
                        confirmDeleteWorldId === selectedWorldId ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteWorld(selectedWorldId);
                                setConfirmDeleteWorldId(null);
                              }}
                              className="px-2.5 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              Delete?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteWorldId(null)}
                              className="px-2 py-2 rounded bg-[#1b202e] hover:bg-[#262d40] text-[#b8b3a8] text-xs cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteWorldId(selectedWorldId)}
                            title="Delete Selected World"
                            className="p-2 rounded bg-red-950/50 hover:bg-red-900/60 border border-red-900/50 text-red-300 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </div>
                    {selectedWorldId === 'new' && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={newWorldName}
                          onChange={(e) => setNewWorldName(e.target.value)}
                          placeholder="Realm Name"
                          className="bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-1.5 text-xs text-[#f5efe4] focus:outline-none focus:border-amber-500"
                        />
                        <input
                          type="text"
                          value={seedInput}
                          onChange={(e) => setSeedInput(e.target.value)}
                          placeholder="Seed (optional)"
                          className="bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#f5efe4] focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-[#9fa4b5] mb-1" htmlFor="coop-room-code">Co-op Room Code</label>
                        <input
                          id="coop-room-code"
                          type="text"
                          value={roomCode}
                          maxLength={16}
                          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                          placeholder="ASHEN-42"
                          className="w-full bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-amber-300 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#9fa4b5] mb-1" htmlFor="coop-world-seed">World Seed (if Host)</label>
                        <input
                          id="coop-world-seed"
                          type="text"
                          value={seedInput}
                          onChange={(e) => setSeedInput(e.target.value)}
                          placeholder="Auto"
                          className="w-full bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#f5efe4] focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9fa4b5] mb-1" htmlFor="coop-server-address">
                        Server address <span className="text-[#7c8296]">(optional)</span>
                      </label>
                      <input
                        id="coop-server-address"
                        type="text"
                        value={serverAddress}
                        onChange={(e) => {
                          setServerAddress(e.target.value);
                          setConnectionError(null);
                        }}
                        placeholder="Leave blank for this server · 192.168.1.25:3000"
                        autoComplete="url"
                        spellCheck={false}
                        className="w-full bg-[#0b0d12] border border-[#323848] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#f5efe4] focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    {connectionError && <p role="alert" className="text-xs text-red-300">{connectionError}</p>}
                    {lanHostingAvailable && (
                      <div className="space-y-2 border-t border-[#2c3140] pt-2">
                        <button
                          type="button"
                          disabled={lanHostingBusy}
                          onClick={() => onSetLanHosting(!lanHosting)}
                          className="inline-flex items-center gap-2 rounded border border-[#465064] bg-[#1a1f2c] px-3 py-1.5 text-xs font-semibold text-[#e5e1d8] hover:bg-[#252c3b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-wait disabled:opacity-60"
                        >
                          <Wifi className="h-3.5 w-3.5 text-teal-300" />
                          {lanHostingBusy ? 'Updating LAN host…' : lanHosting ? 'Stop LAN hosting' : 'Host on LAN'}
                        </button>
                        {!lanHosting && (
                          <p className="text-[11px] leading-relaxed text-[#9fa4b5]">
                            The game listens only on this device until you start LAN hosting.
                          </p>
                        )}
                        {lanHosting && (
                          <div role="status" className="space-y-2 text-[11px] text-[#c5c9d4]">
                            <p>
                              LAN hosting is active. Room code: <strong className="font-mono-tabular text-amber-300">{roomCode.trim().toUpperCase().slice(0, 16) || 'ASHEN-42'}</strong>
                            </p>
                            {lanHosting.addresses.length > 0 ? lanHosting.addresses.map((address) => {
                              const inviteUrl = `http://${address}:${lanHosting.port}/?room=${encodeURIComponent(roomCode.trim().toUpperCase().slice(0, 16) || 'ASHEN-42')}`;
                              return (
                                <div key={address} className="flex min-w-0 items-center gap-2">
                                  <code className="min-w-0 flex-1 truncate text-teal-200">{address}:{lanHosting.port}</code>
                                  <button
                                    type="button"
                                    onClick={() => void copyInvite(inviteUrl, address)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded bg-[#252c3b] px-2 py-1 text-[#e5e1d8] hover:bg-[#30394b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Copy invite
                                  </button>
                                </div>
                              );
                            }) : <p>No LAN address was found on this device.</p>}
                            <p>Allow inbound TCP port {lanHosting.port} on your private network firewall.</p>
                            {copyStatus && <p aria-live="polite" className="text-teal-200">{copyStatus}</p>}
                          </div>
                        )}
                        {lanHostingError && <p role="alert" className="text-xs text-red-300">{lanHostingError}</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="rpg-btn-gold w-full py-3.5 px-6 font-display font-bold text-base tracking-wider text-[#fbf2dc] cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.75)]"
              >
                {coopMode ? 'Enter Co-op Realm' : selectedWorldId === 'new' ? 'Enter Dying World' : 'Continue Survival'}
              </button>
            </>
          )}

          {menuTab === 'heroes' && (
            <div className="rpg-panel relative p-4 space-y-3">
              <PixelCornerRivets size={7} />
              <div className="flex items-center justify-between border-b border-[#3a2f22] pb-2">
                <span className="font-display text-sm font-bold text-[#f6ecd7]">Hero Roster &amp; Race Creation</span>
                <button
                  type="button"
                  onClick={() => setShowNewChar((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs text-[#e6c16c] hover:text-[#f7de9c] font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showNewChar ? 'Back to Roster' : 'Create New Hero'}
                </button>
              </div>

              {showNewChar ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 bg-[#0b0d12] border border-[#262c3b] rounded-lg p-2.5">
                    <div className="w-14 h-16 rounded bg-[#090b10] border border-[#2f3647] flex items-center justify-center shrink-0">
                      <RacePaperDollPreview race={newCharRace} size={58} />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <input
                        type="text"
                        value={newCharName}
                        onChange={(e) => setNewCharName(e.target.value)}
                        placeholder="Enter hero name..."
                        maxLength={20}
                        className="w-full bg-[#12151e] border border-[#323848] rounded px-3 py-1.5 text-sm text-[#f5efe4] focus:outline-none focus:border-amber-500"
                      />
                      <div className="text-[11px] font-mono-tabular text-amber-300 truncate">
                        {RACES[newCharRace].name} · {RACES[newCharRace].bonuses}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(RACES) as RaceId[]).map((rid) => {
                      const r = RACES[rid];
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => setNewCharRace(rid)}
                          className={`p-2 rounded border text-left flex items-start gap-2 cursor-pointer ${
                            newCharRace === rid
                              ? 'bg-amber-500/15 border-amber-400 text-[#f5efe4]'
                              : 'bg-[#0b0d12] border-[#262c3b] text-[#b8b3a8] hover:border-[#424b63]'
                          }`}
                        >
                          <div className="w-9 h-11 rounded bg-[#090b10] border border-[#222838] flex items-center justify-center shrink-0 mt-0.5">
                            <RacePaperDollPreview race={rid} size={40} />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-bold text-[#f5efe4]">{r.name}</div>
                            <div className="text-[10px] font-mono-tabular text-amber-300 leading-tight">{r.bonuses}</div>
                            <div className="text-[10px] text-[#9fa4b5] leading-snug">{r.lore}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (newCharName.trim()) {
                        onCreateChar(newCharName.trim(), newCharRace);
                        setNewCharName('');
                        setShowNewChar(false);
                      }
                    }}
                    className="w-full py-2 rounded bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs cursor-pointer"
                  >
                    Create {RACES[newCharRace].name} Hero
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {characters.map((c) => {
                    const r = RACES[c.race || 'human'];
                    const selected = c.id === activeChar?.id;
                    return (
                      <div
                        key={c.id}
                        className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
                          selected ? 'bg-amber-500/12 border-amber-400' : 'bg-[#0b0d12] border-[#262c3b]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectChar(c.id)}
                          className="flex items-center gap-2.5 flex-1 text-left cursor-pointer min-w-0"
                        >
                          <LayeredHeroIcon character={c} size={36} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f5efe4] truncate">
                              {c.name} · {r.name}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                              Lv.{c.stats.level} {c.specializedClass || 'Traveler'} · <CoinAmount copper={c.gold} /> · {c.weapons.length} weapons
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectChar(c.id);
                              onOpenPixelStudioOnTitle();
                            }}
                            className="px-2 py-1 rounded bg-[#1b202e] hover:bg-[#262d40] text-[11px] text-amber-300 cursor-pointer"
                          >
                            Edit Art
                          </button>
                          {characters.length > 1 && (
                            confirmDeleteCharId === c.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteChar(c.id);
                                    setConfirmDeleteCharId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCharId(null)}
                                  className="px-1.5 py-1 rounded bg-[#1b202e] text-[#b8b3a8] text-[11px] cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCharId(c.id)}
                                title="Delete Hero"
                                className="p-1.5 rounded bg-red-950/50 hover:bg-red-900/60 text-red-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {menuTab === 'codex' && (
            <div className="rpg-panel relative p-4 space-y-2.5 text-xs text-[#d6cab3]">
              <PixelCornerRivets size={7} />
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#f6ecd7] border-b border-[#3a2f22] pb-2">
                <PixelHudIcon name="journal" size={16} />
                <span>Survival &amp; Combat Controls</span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono-tabular text-[11px]">
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">WASD / Arrows — Move</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">Left-Click — Attack / Tool / Build</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">Right-Click / F — Block &amp; Parry</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">C / Shift — Stealth Ambush</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">E — Talk / Enter Door, Crypt, Stairs</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">V — Mount / Dismount Steed</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">I — Character, Stats &amp; Equipment</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">B — Open Bags · J — Factions</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">U — Bestiary · K — Craft · G — Garrison</div>
                <div className="bg-[#0b0d12] p-2 rounded border border-[#222838]">R — Cast Equipped Spell</div>
              </div>
              <p className="text-[11px] text-[#9fa4b5] leading-relaxed">
                Pixel appearance is bound to real stations: use a <span className="text-amber-300">Standing Mirror</span> for your hero, an <span className="text-amber-300">Anvil</span> for equipped gear, a <span className="text-amber-300">Bastion Forge</span> for template &amp; custom arms, a <span className="text-amber-300">Beast Groomer</span> for mounts, and an <span className="text-amber-300">Arcane Lectern</span> for spells. Dispatch ravens from physical <span className="text-amber-300">Raven Coops</span> in settlements, build <span className="text-amber-300">Doors &amp; Stairs</span> for multi-floor homes, and descend into <span className="text-purple-300">Crypt Portals</span>!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 px-8 md:px-14 lg:px-20 py-4 flex items-center justify-between text-xs text-[#9fa4b5]">
        <span>WASD Move · Left-Click Attack/Tool · Right-Click/F Block · E Interact · I Character · B Bags · J Factions · V Mount</span>
        <span className="hidden sm:inline font-mono-tabular">Web · Linux · Windows</span>
      </footer>
    </div>
  );
}
