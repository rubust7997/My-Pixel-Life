import { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Hammer,
  Users,
  ScrollText,
  Wifi,
  Send,
  Shield,
  EyeOff,
  Music,
  UserCheck,
  Award,
  Skull,
  Flag,
  Scale,
  Home,
  Droplets,
  Thermometer,
  Feather,
} from 'lucide-react';
import { CharacterSave, ChronicleEntry, HotbarSlot } from '../types/game';
import { HudSnapshot } from '../engine/simulation';
import { MOUNTS } from '../engine/catalog';
import { LayeredHeroIcon, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { ITEM_SPRITES } from '../engine/pixelArt';

interface GameHUDProps {
  hud: HudSnapshot;
  character: CharacterSave;
  chronicles: ChronicleEntry[];
  muted: boolean;
  musicEnabled: boolean;
  coopConnected: boolean;
  coopRoomCode: string | null;
  coopConnectionError: string | null;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleMount: () => void;
  onSelectHotbar: (idx: number) => void;
  onOpenModal: (modal: 'craft' | 'garrison' | 'quests' | 'pause' | 'character' | 'guild' | 'bestiary' | 'messenger') => void;
  onSendChat: (text: string) => void;
  onRespawn: () => void;
}

export function GameHUD({
  hud,
  character,
  chronicles,
  muted,
  musicEnabled,
  coopConnected,
  coopRoomCode,
  coopConnectionError,
  onToggleMute,
  onToggleMusic,
  onToggleMount,
  onSelectHotbar,
  onOpenModal,
  onSendChat,
  onRespawn,
}: GameHUDProps) {
  const [chatText, setChatText] = useState('');

  const renderSlotContent = (slot: HotbarSlot) => {
    if (!slot) return <span className="text-[10px] text-[#4b5263]">Empty</span>;
    if (slot.kind === 'weapon') {
      const w = character.weapons.find((x) => x.id === slot.refId);
      if (!w) return null;
      return <PixelCanvasIcon grid={w.sprite} size={26} />;
    }
    if (slot.kind === 'spell') {
      const sp = character.spells.find((x) => x.id === slot.refId);
      if (!sp) return null;
      return <PixelCanvasIcon grid={sp.sprite} size={26} />;
    }
    if (slot.kind === 'shield') {
      const sh = character.shields.find((x) => x.id === slot.refId);
      if (!sh) return null;
      return <PixelCanvasIcon grid={sh.sprite} size={26} />;
    }
    const item = character.inventory.find((i) => i.id === slot.itemId);
    const count = item?.count ?? 0;
    const itemGrid = ITEM_SPRITES[slot.itemId];
    return (
      <div className="relative flex flex-col items-center justify-center w-full h-full">
        {itemGrid ? (
          <PixelCanvasIcon grid={itemGrid} size={26} />
        ) : (
          <span className="text-[10px] font-medium text-[#e5e1d8] leading-tight text-center px-0.5 truncate max-w-[44px]">
            {item ? item.name.split(' ')[0] : slot.itemId}
          </span>
        )}
        <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-tabular text-amber-300 font-bold leading-none drop-shadow">
          {count}
        </span>
      </div>
    );
  };

  const weatherText =
    hud.weather === 'blood_moon'
      ? 'Blood Moon'
      : hud.weather === 'frost_gale'
        ? 'Frost Gale'
        : hud.weather === 'fog'
          ? 'Miasma Fog'
          : hud.weather === 'rain'
            ? 'Ash Rain'
            : 'Clear Skies';

  const mountName = MOUNTS[character.activeMount]?.name ?? 'On Foot';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 md:p-4">
      {/* Top Row: Perimeter Vital & World Clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Hero Portrait & Survival Vitals */}
        <div className="pointer-events-auto bg-[#0f121a]/88 border border-[#2a3040] rounded-lg px-3 py-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenModal('character')}
            title="Open Character & Equipment (I)"
            className="w-11 h-11 rounded bg-[#090b10] border border-[#353d52] hover:border-amber-400 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <LayeredHeroIcon character={character} size={36} />
          </button>
          <div className="space-y-1.5 min-w-[205px]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#f5efe4]">
                {character.name} · Lv.{hud.level} {hud.detectedClass}
                {character.allegianceFaction && (
                  <span
                    className={`ml-1.5 text-[10px] font-medium ${
                      character.allegianceFaction === 'ashen_order'
                        ? 'text-purple-300'
                        : character.allegianceFaction === 'guild'
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    [{character.allegianceFaction === 'ashen_order'
                      ? 'Ashen Coven'
                      : character.allegianceFaction === 'guild'
                        ? 'Guild'
                        : 'Hearthwardens'}]
                  </span>
                )}
              </span>
              <span className="font-mono-tabular text-[#b8b3a8]">
                {hud.stealthing && <span className="text-teal-300 inline-flex items-center gap-0.5 mr-1.5"><EyeOff className="w-3 h-3" /> Stealth</span>}
                {hud.blocking && <span className="text-amber-300 inline-flex items-center gap-0.5"><Shield className="w-3 h-3" /> Guard</span>}
              </span>
            </div>

            {/* HP / Stamina / Mana Bars */}
            <div className="space-y-1 text-[11px] font-mono-tabular">
              <div className="flex items-center gap-2">
                <span className="w-8 text-[#d97064]">HP</span>
                <div className="flex-1 h-2 bg-[#1a1d26] rounded-sm overflow-hidden">
                  <div className="h-full bg-[#c93b3b]" style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }} />
                </div>
                <span className="w-14 text-right text-[#e5e1d8]">{hud.hp}/{hud.maxHp}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[#9cc963]">STM</span>
                <div className="flex-1 h-1.5 bg-[#1a1d26] rounded-sm overflow-hidden">
                  <div className="h-full bg-[#598c4e]" style={{ width: `${Math.max(0, (hud.stamina / hud.maxStamina) * 100)}%` }} />
                </div>
                <span className="w-14 text-right text-[#b8b3a8]">{hud.stamina}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 text-[#63a6c9]">MP</span>
                <div className="flex-1 h-1.5 bg-[#1a1d26] rounded-sm overflow-hidden">
                  <div className="h-full bg-[#2d5980]" style={{ width: `${Math.max(0, (hud.mana / hud.maxMana) * 100)}%` }} />
                </div>
                <span className="w-14 text-right text-[#b8b3a8]">{hud.mana}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-[#9fa4b5]">
              <span className={hud.hunger < 25 ? 'text-red-400 font-semibold' : ''}>
                Food {hud.hunger}%
              </span>
              <span aria-hidden="true">·</span>
              <span className={hud.warmth < 25 ? 'text-sky-300 font-semibold' : ''}>
                Warmth {hud.warmth}%
              </span>
              <span aria-hidden="true">·</span>
              <span
                title={`Feels like ${hud.ambientTemp}°C (Cold Resist +${hud.coldResist})`}
                className={`inline-flex items-center gap-0.5 ${
                  hud.ambientTemp <= 2
                    ? 'text-sky-300'
                    : hud.ambientTemp >= 22
                      ? 'text-amber-300'
                      : ''
                }`}
              >
                <Thermometer className="w-3 h-3" />
                {hud.ambientTemp}°C
              </span>
              {hud.sheltered && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-300" title="Sheltered from rain & wind">
                    <Home className="w-3 h-3" />
                    Sheltered
                  </span>
                </>
              )}
              {hud.wetness >= 20 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-sky-400" title="Soaked clothing chills you faster">
                    <Droplets className="w-3 h-3" />
                    Wet {hud.wetness}%
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <CoinAmount copper={hud.gold} />
              <span aria-hidden="true">·</span>
              <span className={`inline-flex items-center gap-0.5 ${hud.overEncumbered ? 'text-red-400 font-semibold' : ''}`}>
                <Scale className="w-3 h-3" />
                {hud.carryWeight}/{hud.carryCapacity} lbs
              </span>
              {hud.overEncumbered && (
                <span className="text-red-400 font-semibold">· SLOWED</span>
              )}
              {hud.skillPoints > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('character')}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
                  >
                    +{hud.skillPoints} SP
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right: Day, Weather, Biome, Town Hint & Audio/Menu */}
        <div className="pointer-events-auto bg-[#0f121a]/88 border border-[#2a3040] rounded-lg px-3.5 py-2.5 flex items-center gap-3.5">
          <div className="text-right space-y-0.5">
            <div className="flex items-center justify-end gap-2 text-xs font-semibold text-[#f5efe4]">
              <span className="text-amber-300">{hud.seasonLabel}</span>
              <span className="text-[#4a5166]" aria-hidden="true">·</span>
              <span>Day {hud.day}</span>
              <span className="text-[#4a5166]" aria-hidden="true">·</span>
              <span className={hud.phaseLabel === 'Night' ? 'text-red-400' : hud.phaseLabel === 'Dusk' ? 'text-amber-400' : 'text-emerald-300'}>
                {hud.phaseLabel}
              </span>
              <span className="text-[#4a5166]" aria-hidden="true">·</span>
              <span className="text-[#b8b3a8]">{weatherText}</span>
            </div>
            <div className="text-[11px] text-[#9fa4b5] font-mono-tabular flex items-center justify-end gap-2">
              <span className={hud.zoneKind === 'dungeon' ? 'text-purple-300' : hud.zoneKind === 'interior' ? 'text-amber-200' : ''}>
                {hud.zoneLabel ?? hud.biomeLabel}
              </span>
              <span className="text-[#7c8296]">({hud.coords.tx}, {hud.coords.ty})</span>
              {hud.activeStrongholdName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 inline-flex items-center gap-1 font-semibold">
                    <Flag className="w-3 h-3" />
                    {hud.activeStrongholdName}
                  </span>
                </>
              )}
              {hud.townHint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-200">{hud.townHint}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Allies {hud.colonistCount}</span>
              <span aria-hidden="true">·</span>
              <span className={hud.enemyCount > 0 ? 'text-red-400' : ''}>Threats {hud.enemyCount}</span>
            </div>
            {coopRoomCode && (
              <div className="w-full text-right">
                <div className={`text-[11px] font-mono-tabular inline-flex items-center gap-1 justify-end w-full ${
                  coopConnectionError ? 'text-red-300' : 'text-teal-300'
                }`}>
                  <Wifi className="w-3 h-3" />
                  <span>Room {coopRoomCode} {coopConnected ? 'Synced' : 'Reconnecting'}</span>
                </div>
                {coopConnectionError && (
                  <p role="alert" className="mt-1 max-w-[32rem] text-[11px] leading-snug text-red-200">
                    {coopConnectionError}
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMusic}
              title={musicEnabled ? 'Mute Music' : 'Enable Music'}
              className={`p-2 rounded bg-[#181c28] hover:bg-[#23293a] border border-[#2e3547] cursor-pointer ${
                musicEnabled ? 'text-amber-300' : 'text-[#6c7387]'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
              className="p-2 rounded bg-[#181c28] hover:bg-[#23293a] border border-[#2e3547] text-[#d4cfc4] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('pause')}
              title="Game Menu (Esc)"
              className="p-2 rounded bg-[#181c28] hover:bg-[#23293a] border border-[#2e3547] text-[#d4cfc4] cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Compact Chronicle/Chat + Hotbar & Action Panels */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Compact AI Storyteller & Co-op Feed */}
        <div className="pointer-events-auto hidden md:flex flex-col w-72 bg-[#0f121a]/82 border border-[#2a3040] rounded-lg p-2.5 gap-2">
          <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] leading-snug">
            {chronicles.slice(-4).map((c) => (
              <div key={c.id} className="text-[#c9c4b9]">
                <span className={c.tone === 'god' ? 'text-amber-300 font-semibold' : c.tone === 'omen' ? 'text-red-400 font-semibold' : c.tone === 'coop' ? 'text-teal-300 font-semibold' : 'text-[#9fa4b5] font-semibold'}>
                  {c.speaker}:{' '}
                </span>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
          {coopRoomCode && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (chatText.trim()) {
                  onSendChat(chatText.trim());
                  setChatText('');
                }
              }}
              className="flex gap-1"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Co-op chat..."
                className="flex-1 bg-[#090b10] border border-[#2c3140] rounded px-2 py-1 text-xs text-[#f5efe4] focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="px-2 py-1 bg-[#1e2330] hover:bg-[#2a3042] rounded border border-[#32384a] text-[#e5e1d8] cursor-pointer"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          )}
        </div>

        {/* Bottom-Center: Prompts, 9-Slot Hotbar + Action Bar */}
        <div className="pointer-events-auto mx-auto flex flex-col items-center gap-2">
          {hud.nearestNpcName && (
            <div className="px-3 py-1 rounded bg-[#0f121a]/92 border border-amber-500/50 text-xs text-amber-300 font-medium">
              Press E to speak with {hud.nearestNpcName}
            </div>
          )}
          {!hud.nearestNpcName && hud.nearestStationLabel && (
            <div className="px-3 py-1 rounded bg-[#0f121a]/92 border border-amber-500/50 text-xs text-amber-300 font-medium">
              Press E — {hud.nearestStationLabel}
            </div>
          )}

          <div className="flex items-center gap-1.5 bg-[#0f121a]/90 border border-[#2a3040] rounded-lg p-1.5">
            {character.hotbar.map((slot, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectHotbar(idx)}
                className={`relative w-12 h-12 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                  hud.activeHotbarIndex === idx
                    ? 'bg-[#222736] border-amber-400'
                    : 'bg-[#131620] border-[#282e3d] hover:border-[#424b63]'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] font-mono-tabular text-[#7c8296]">
                  {idx + 1}
                </span>
                {renderSlotContent(slot)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenModal('character')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              Equip &amp; Skills (I){hud.skillPoints > 0 ? ` +${hud.skillPoints}` : ''}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('guild')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              Guild (B)
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('messenger')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <Feather className="w-3.5 h-3.5 text-sky-300" />
              Ravens (N)
            </button>
            <button
              type="button"
              onClick={onToggleMount}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <span>Mount (V): {character.activeMount === 'none' ? 'Off' : mountName.split(' ')[0]}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('craft')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <Hammer className="w-3.5 h-3.5 text-amber-400" />
              Craft (K)
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('garrison')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Garrison (G)
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('quests')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <ScrollText className="w-3.5 h-3.5 text-purple-300" />
              Journal (M)
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('bestiary')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141822]/92 hover:bg-[#1e2433] border border-[#31384a] text-xs font-medium text-[#e5e1d8] cursor-pointer whitespace-nowrap"
            >
              <Skull className="w-3.5 h-3.5 text-red-400" />
              Bestiary (U)
            </button>
          </div>
        </div>

        <div className="hidden md:block w-72" />
      </div>

      {/* Death / Respawn Modal */}
      {hud.isDead && (
        <div className="pointer-events-auto fixed inset-0 bg-black/75 flex items-center justify-center z-50">
          <div className="bg-[#12151e] border border-red-900/70 rounded-xl p-6 max-w-sm w-full text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-red-400">Your Ember Faded</h2>
            <p className="text-sm text-[#b8b3a8]">
              The encroaching darkness overwhelmed you on Day {hud.day}. Aurelion can pull your soul back to the Hearth.
            </p>
            <button
              type="button"
              onClick={onRespawn}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm cursor-pointer"
            >
              Reignite at Hearth
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
