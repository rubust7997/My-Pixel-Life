import { useState } from 'react';
import {
  Wifi,
  Send,
  Shield,
  EyeOff,
  Flag,
  Scale,
  Home,
  Droplets,
  Thermometer,
  Sparkles,
  Trash2,
  X,
  SkipForward,
} from 'lucide-react';
import { CharacterSave, ChronicleEntry, HotbarSlot } from '../types/game';
import { HudSnapshot } from '../engine/simulation';
import { getGuildRankLabel, ITEM_CATALOG, MOUNTS, ANIMAL_SKILLS } from '../engine/catalog';
import {
  CLASS_SKILL_BY_ID,
  getSkillCooldownForRank,
  getSkillResourceCost,
  getTalentRank,
} from '../engine/classSkillTrees';
import { FACTION_DETAILS, getAnimalFactionStanding } from '../engine/isekaiSaga';
import { SURVIVAL_BUFF_DEFS, TACTICAL_BUFF_ITEM_EFFECTS, TAVERN_BUFF_ITEMS } from '../engine/livingWorld';
import { formatCurrency } from '../engine/currency';
import { HeraldicCrestPreview } from './HeraldicCrestPreview';
import { LayeredHeroIcon, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { ITEM_SPRITES } from '../engine/pixelArt';
import {
  PixelAstrolabe,
  PixelCornerRivets,
  PixelFiligreeRule,
  PixelHudIcon,
  PixelVitalOrb,
  PixelWaxSeal,
} from './MedievalChrome';
import { HOTBAR_DRAG_MIME, WowBagBar } from './WowBagSystem';
import { MinimapPanel } from './MinimapPanel';
import { MinimapSnapshot } from '../engine/minimap';

interface GameHUDProps {
  hud: HudSnapshot;
  character: CharacterSave;
  chronicles: ChronicleEntry[];
  muted: boolean;
  musicEnabled: boolean;
  coopConnected: boolean;
  coopRoomCode: string | null;
  coopConnectionError: string | null;
  minimapOpen: boolean;
  onToggleMinimap: () => void;
  getMinimapSnapshot: () => MinimapSnapshot | null;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onNextMusicTrack?: () => void;
  onToggleMount: () => void;
  onQuickProvision: () => void;
  onForage?: () => void;
  onSelectHotbar: (idx: number) => void;
  onDropHotbar?: (idx: number, slot: HotbarSlot) => void;
  openBagIndices: number[];
  onToggleAllBags: () => void;
  onToggleBag: (bagIndex: number) => void;
  onOpenModal: (
    modal:
      | 'craft'
      | 'garrison'
      | 'settlement'
      | 'quests'
      | 'pause'
      | 'character'
      | 'talents'
      | 'guild'
      | 'laws'
      | 'bestiary'
      | 'atlas'
  ) => void;
  onToggleDemolishMode?: () => void;
  onCancelTimedAction?: () => void;
  onSendChat: (text: string) => void;
  onRespawn: (targetId?: string) => void;
  milestoneBanner?: {
    id: string;
    kicker: string;
    title: string;
    subtitle?: string;
    tone?: 'gold' | 'emerald' | 'crimson';
  } | null;
  onDismissBanner?: () => void;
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
  minimapOpen,
  onToggleMinimap,
  getMinimapSnapshot,
  onToggleMute,
  onToggleMusic,
  onNextMusicTrack,
  onToggleMount,
  onQuickProvision,
  onForage,
  onSelectHotbar,
  onDropHotbar,
  openBagIndices,
  onToggleAllBags,
  onToggleBag,
  onOpenModal,
  onToggleDemolishMode,
  onCancelTimedAction,
  onSendChat,
  onRespawn,
  milestoneBanner = null,
  onDismissBanner,
}: GameHUDProps) {
  const [chatText, setChatText] = useState('');
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [hoveredHotbarIdx, setHoveredHotbarIdx] = useState<number | null>(null);

  const describeHotbarSlot = (
    slot: HotbarSlot,
    slotIndex: number
  ): { title: string; meta: string; detail?: string; hint: string } | null => {
    if (!slot) return null;
    const keyNum = slotIndex + 1;
    if (slot.kind === 'weapon') {
      const w = character.weapons.find((x) => x.id === slot.refId);
      if (!w) return null;
      const dur =
        typeof w.durability === 'number' && typeof w.maxDurability === 'number'
          ? ` · Dur ${w.durability}/${w.maxDurability}`
          : '';
      return {
        title: w.name,
        meta: `[${keyNum}] ${w.damage} DMG · ${w.speed.toFixed(1)} Spd · ${w.kind}${dur}`,
        hint: w.kind === 'bow' || w.kind === 'crossbow' ? 'Left-Click to shoot' : 'Left-Click to strike · Hold for combo',
      };
    }
    if (slot.kind === 'spell') {
      const sp = character.spells.find((x) => x.id === slot.refId);
      if (!sp) return null;
      return {
        title: sp.name,
        meta: `[${keyNum}] ${sp.damage} DMG · ${sp.manaCost} Mana · ${sp.element} ${sp.delivery}`,
        hint: 'Left-Click to weave spell',
      };
    }
    if (slot.kind === 'shield') {
      const sh = character.shields.find((x) => x.id === slot.refId);
      if (!sh) return null;
      return {
        title: sh.name,
        meta: `[${keyNum}] ${Math.round(sh.blockMitigation * 100)}% Block · +${sh.armorBonus} Def · ${Math.round(sh.parryWindow * 1000)}ms Parry`,
        hint: 'Hold Right-Click or [F] to Guard / Perfect Parry',
      };
    }
    if (slot.kind === 'class_skill') {
      const def = CLASS_SKILL_BY_ID[slot.skillId];
      if (!def) return null;
      const rank = Math.max(1, getTalentRank(character, slot.skillId));
      const cost = getSkillResourceCost(def);
      const maxCd = getSkillCooldownForRank(def, rank);
      const cd = hud.classSkillCooldowns?.[slot.skillId] ?? 0;
      return {
        title: def.name,
        meta: `[${keyNum}] Rank ${rank}/${def.maxRank}${cost > 0 ? ` · ${cost} ${def.resource === 'mana' ? 'Mana' : 'Stam'}` : ''}${maxCd > 0 ? ` · ${maxCd}s CD` : ''}${cd > 0 ? ` (${cd.toFixed(1)}s left)` : ''}`,
        detail: def.describeRank(rank),
        hint: 'Press key twice or Left-Click to cast',
      };
    }
    if (slot.kind === 'animal_skill') {
      const sk = ANIMAL_SKILLS[slot.skillId];
      if (!sk) return null;
      const cd = hud.animalSkillCooldowns?.[slot.skillId] ?? 0;
      return {
        title: sk.name,
        meta: `[${keyNum}] ${sk.staminaCost} Stamina · ${sk.cooldownSec}s CD${cd > 0 ? ` (${cd.toFixed(1)}s left)` : ''}`,
        detail: sk.summary,
        hint: 'Left-Click to unleash instinct',
      };
    }
    const invItem = character.inventory.find((i) => i.id === slot.itemId);
    const catalogItem = ITEM_CATALOG[slot.itemId];
    const item = invItem ?? (catalogItem ? { ...catalogItem, count: 0 } : undefined);
    if (!item) return null;
    const stats: string[] = [];
    if (item.healHp) stats.push(`${item.healHp > 0 ? '+' : ''}${item.healHp} HP`);
    if (item.restoreFood) stats.push(`+${item.restoreFood} Food`);
    if (item.restoreMana) stats.push(`+${item.restoreMana} Mana`);
    if (item.restoreStamina) stats.push(`+${item.restoreStamina} Stam`);
    if (item.restoreWarmth) stats.push(`+${item.restoreWarmth} Warmth`);
    if (invItem?.perishDays) stats.push(`Fresh ${Math.round(invItem.freshness ?? 100)}%`);
    const buffs = TACTICAL_BUFF_ITEM_EFFECTS[item.id];
    const buffNote = buffs?.length
      ? buffs.map((id) => `${SURVIVAL_BUFF_DEFS[id].label}: ${SURVIVAL_BUFF_DEFS[id].summary}`).join(' · ')
      : TAVERN_BUFF_ITEMS.has(item.id)
        ? `${SURVIVAL_BUFF_DEFS.tavern_revelry.label}: ${SURVIVAL_BUFF_DEFS.tavern_revelry.summary}`
        : undefined;
    return {
      title: `${item.name}${invItem ? ` ×${invItem.count}` : ' (Empty)'}`,
      meta: `[${keyNum}] ${stats.length > 0 ? stats.join(' · ') : item.category}`,
      detail: buffNote ?? item.description,
      hint:
        item.category === 'consumable'
          ? 'Left-Click while selected to consume / apply'
          : item.tileToPlace
            ? 'Left-Click ground tile to place'
            : item.cropToPlant
              ? 'Left-Click tilled soil to plant'
              : 'Left-Click target to use tool',
    };
  };

  const renderSlotContent = (slot: HotbarSlot) => {
    if (!slot) return <span className="text-[10px] text-[#4f4234]/70 font-mono-tabular">·</span>;
    if (slot.kind === 'weapon') {
      const w = character.weapons.find((x) => x.id === slot.refId);
      if (!w) return null;
      return <PixelCanvasIcon grid={w.sprite} size={28} />;
    }
    if (slot.kind === 'spell') {
      const sp = character.spells.find((x) => x.id === slot.refId);
      if (!sp) return null;
      return <PixelCanvasIcon grid={sp.sprite} size={28} />;
    }
    if (slot.kind === 'shield') {
      const sh = character.shields.find((x) => x.id === slot.refId);
      if (!sh) return null;
      return <PixelCanvasIcon grid={sh.sprite} size={28} />;
    }
    if (slot.kind === 'animal_skill') {
      const sk = ANIMAL_SKILLS[slot.skillId];
      if (!sk) return null;
      const cd = hud.animalSkillCooldowns?.[slot.skillId] ?? 0;
      const shortName = sk.name.split(' ')[1] ?? sk.name;
      return (
        <div className="relative flex flex-col items-center justify-center w-full h-full px-0.5 text-center">
          <span className="text-[9px] font-display font-bold leading-tight text-[#86e09c] truncate max-w-[44px]">
            {shortName}
          </span>
          <span className="text-[8px] font-mono-tabular text-[#cbb692] leading-none mt-0.5">
            {sk.staminaCost}s
          </span>
          {cd > 0 && (
            <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[10px] font-mono-tabular font-bold text-[#f5d482]">
              {cd.toFixed(0)}s
            </div>
          )}
        </div>
      );
    }
    if (slot.kind === 'class_skill') {
      const def = CLASS_SKILL_BY_ID[slot.skillId];
      if (!def) return null;
      const rank = getTalentRank(character, slot.skillId);
      const cd = hud.classSkillCooldowns?.[slot.skillId] ?? 0;
      const maxCd = getSkillCooldownForRank(def, Math.max(1, rank));
      const cost = getSkillResourceCost(def);
      const costTag =
        cost > 0 ? `${cost}${def.resource === 'mana' ? 'm' : 's'}` : '';
      return (
        <div className="relative flex items-center justify-center w-full h-full">
          <PixelCanvasIcon grid={def.sprite} size={28} />
          {def.isCapstone && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#f5d57a] border border-[#2b1a07]"
            />
          )}
          {costTag && (
            <span
              className={`absolute bottom-0 right-0.5 text-[8px] font-mono-tabular font-bold leading-none px-0.5 bg-[#0a0806]/85 ${
                def.resource === 'mana' ? 'text-[#78c8f5]' : 'text-[#f2c46d]'
              }`}
            >
              {costTag}
            </span>
          )}
          {cd > 0 && (
            <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[10px] font-mono-tabular font-bold text-[#f5d482]">
              {cd >= 10 ? `${cd.toFixed(0)}s` : `${cd.toFixed(1)}s`}
            </div>
          )}
        </div>
      );
    }
    const item = character.inventory.find((i) => i.id === slot.itemId);
    const count = item?.count ?? 0;
    const itemGrid = ITEM_SPRITES[slot.itemId];
    return (
      <div className="relative flex flex-col items-center justify-center w-full h-full">
        {itemGrid ? (
          <PixelCanvasIcon grid={itemGrid} size={28} />
        ) : (
          <span className="text-[10px] font-medium text-[#efe5d1] leading-tight text-center px-0.5 truncate max-w-[44px]">
            {item ? item.name.split(' ')[0] : slot.itemId}
          </span>
        )}
        <span
          className="absolute bottom-0.5 right-1 text-[10px] font-mono-tabular text-[#f5d482] font-bold leading-none"
          style={{ textShadow: '0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000' }}
        >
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
  const staminaPct = Math.max(0, Math.min(100, hud.maxStamina > 0 ? (hud.stamina / hud.maxStamina) * 100 : 0));
  const xpPct = Math.max(0, Math.min(100, hud.xpToNext > 0 ? (hud.xp / hud.xpToNext) * 100 : 0));
  const foodPct = Math.max(0, Math.min(100, hud.hunger));
  const warmthPct = Math.max(0, Math.min(100, hud.warmth));

  const allegianceDetail = character.allegianceFaction
    ? FACTION_DETAILS[character.allegianceFaction] ?? null
    : null;

  const formatCountdown = (sec: number) => {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const rankLabel = getGuildRankLabel(hud.guildPoints ?? character.guildPoints ?? 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 md:p-3.5">
      {/* Top-Center Isekai Milestone Fanfare, Boss Bar & Active Frontier Event Banner */}
      {(milestoneBanner || hud.activeBoss || hud.activeWorldEvent) && (
        <div className="pointer-events-none fixed top-2.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 w-[min(460px,calc(100vw-24px))]">
          {milestoneBanner && (
            <button
              type="button"
              onClick={onDismissBanner}
              title="Click to dismiss"
              className={`pointer-events-auto rpg-hud-plate rpg-banner-enter w-full px-4 py-2 text-center space-y-0.5 cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.85)] ${
                milestoneBanner.tone === 'crimson'
                  ? 'border-[#9e2c26]'
                  : milestoneBanner.tone === 'emerald'
                    ? 'border-[#4d9964]'
                    : 'border-[#cfa15a]'
              }`}
            >
              <PixelCornerRivets
                size={10}
                tone={milestoneBanner.tone === 'crimson' ? 'crimson' : 'gold'}
              />
              <div
                className={`text-[10px] font-mono-tabular uppercase tracking-widest font-semibold ${
                  milestoneBanner.tone === 'crimson'
                    ? 'text-[#f2958d]'
                    : milestoneBanner.tone === 'emerald'
                      ? 'text-[#92e6a8]'
                      : 'text-[#f0cf7b]'
                }`}
              >
                {milestoneBanner.kicker}
              </div>
              <div className="font-display text-sm sm:text-base font-bold text-[#f9efd8] truncate">
                {milestoneBanner.title}
              </div>
              {milestoneBanner.subtitle && (
                <div className="text-[11px] text-[#cbb899] truncate">
                  {milestoneBanner.subtitle}
                </div>
              )}
            </button>
          )}
          {hud.activeBoss && (() => {
            const b = hud.activeBoss;
            const hpPct = Math.max(0, Math.min(100, b.maxHp > 0 ? (b.hp / b.maxHp) * 100 : 0));
            const isDemonKing = b.kind === 'demon_king';
            return (
              <div className="rpg-hud-plate border-[#8f2420] w-full px-3.5 py-2 space-y-1 shadow-[0_6px_22px_rgba(0,0,0,0.85)]">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5 truncate">
                    <PixelHudIcon name="bestiary" size={14} className="shrink-0" />
                    <span className="font-display text-xs sm:text-sm font-bold text-[#fbe4c4] truncate">
                      {b.name}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#d99d8b] shrink-0">
                      Lv.{b.level}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-tabular text-[#f5d482] shrink-0">
                    {Math.max(0, Math.round(b.hp))} / {Math.round(b.maxHp)}
                  </span>
                </div>
                <div className="h-2.5 bg-[#0a0607] border border-[#6b2620] overflow-hidden relative">
                  <div
                    className="h-full transition-[width] duration-100"
                    style={{
                      width: `${hpPct}%`,
                      background:
                        b.barGradient ??
                        'linear-gradient(90deg, #6e1419 0%, #c92e2e 65%, #f07b54 100%)',
                    }}
                  />
                  {isDemonKing && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          'linear-gradient(90deg, transparent 32.8%, rgba(10,6,7,0.9) 33.1%, rgba(255,220,160,0.5) 33.4%, transparent 33.8%, transparent 65.8%, rgba(10,6,7,0.9) 66.1%, rgba(255,220,160,0.5) 66.4%, transparent 66.8%)',
                      }}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#cdb59c]">
                  <span className="truncate italic">{b.title}</span>
                  {b.phaseLabel && (
                    <span className="text-[#f59c7f] font-semibold shrink-0">{b.phaseLabel}</span>
                  )}
                </div>
              </div>
            );
          })()}

          {hud.activeWorldEvent && (() => {
            const ev = hud.activeWorldEvent;
            const toneColor =
              ev.tone === 'boss'
                ? 'text-[#f58c7e] border-[#8f2924]'
                : ev.tone === 'blessing' || ev.tone === 'festival'
                  ? 'text-[#92e6a8] border-[#3d7a4f]'
                  : 'text-[#f2cf78] border-[#8a652d]';
            return (
              <div
                className={`rpg-hud-plate px-3 py-1.5 w-full max-w-[390px] flex items-center justify-between gap-2.5 text-[11px] font-mono-tabular ${toneColor}`}
              >
                <div className="min-w-0 flex items-center gap-1.5 truncate">
                  <PixelHudIcon name="flame" size={14} className="shrink-0" />
                  <span className="font-display font-bold truncate text-[#f7ebd2]">{ev.title}</span>
                  <span className="text-[#6e5a42]" aria-hidden="true">·</span>
                  <span className="shrink-0">
                    {ev.progress}/{ev.targetCount}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-[#d8c8ad]">
                  {hud.eventDirection && hud.eventDistanceTiles !== null && (
                    <span>
                      {hud.eventDirection} {hud.eventDistanceTiles}m
                    </span>
                  )}
                  <span className="text-[#6e5a42]" aria-hidden="true">·</span>
                  <span className="text-[#f2d080]">{formatCountdown(ev.remainingSec)}</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Top Row: Dungeon Siege Hero Medallion & Ornate Astrolabe Realm Plate */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Hero Portrait Medallion & Survival Gauges + Main Quest One-Liner */}
        <div className="flex flex-col items-start gap-1.5 max-w-[420px]">
        <div className="pointer-events-auto rpg-hud-plate px-3 py-2 flex items-center gap-3 w-full">
          <PixelCornerRivets size={10} tone="gold" />
          <button
            type="button"
            onClick={() => onOpenModal('character')}
            title="Open Character & Equipment (I)"
            className="relative w-12 h-12 rpg-slot flex items-center justify-center shrink-0 cursor-pointer group"
          >
            <LayeredHeroIcon character={character} size={38} />
            <span
              className="absolute -bottom-1.5 -right-1.5 px-1 bg-[#16110d] border border-[#b89152] text-[10px] font-mono-tabular font-bold text-[#f2d896] leading-tight"
              title={`Level ${hud.level}`}
            >
              {hud.level}
            </span>
          </button>

          <div className="space-y-1.5 min-w-[205px] flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 truncate text-xs">
                <span className="font-display font-bold text-[#f5ead4] tracking-wide">{character.name}</span>
                <span className="text-[#8d7657] mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#d6c29d] font-medium">{hud.detectedClass}</span>
                <span className="text-[#8d7657] mx-1.5" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenModal('guild')}
                  title="Adventurers' Guild Rank & Reputation (J)"
                  className="text-[11px] font-mono-tabular font-semibold text-[#f0cf7b] hover:text-[#fff0c2] cursor-pointer"
                >
                  {rankLabel}
                </button>
                {allegianceDetail && (
                  <>
                    <span className="text-[#8d7657] mx-1.5" aria-hidden="true">·</span>
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: allegianceDetail.accentColor }}
                    >
                      {allegianceDetail.shortName}
                    </span>
                  </>
                )}
              </div>
              {(hud.stealthing || hud.blocking) && (
                <span className="font-mono-tabular text-[11px] shrink-0 flex items-center gap-1.5">
                  {hud.stealthing && (
                    <span className="text-[#78d4c8] inline-flex items-center gap-0.5">
                      <EyeOff className="w-3 h-3" /> Stealth
                    </span>
                  )}
                  {hud.blocking && (
                    <span className="text-[#f2d07e] inline-flex items-center gap-0.5">
                      <Shield className="w-3 h-3" /> Guard
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* Compact Etched Food & Warmth Bars */}
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono-tabular">
              <div className="flex items-center gap-1.5">
                <span className={hud.hunger < 20 ? 'text-[#f07167] font-semibold' : 'text-[#cbb692]'}>Food</span>
                <div className="flex-1 h-2 bg-[#0c0907] border border-[#4a3925] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${foodPct}%`,
                      background:
                        hud.hunger < 20
                          ? 'linear-gradient(180deg, #e05347 0%, #8f1d18 100%)'
                          : 'linear-gradient(180deg, #d69d46 0%, #8a591e 100%)',
                    }}
                  />
                </div>
                <span className={hud.hunger < 20 ? 'text-[#f07167] font-semibold' : 'text-[#e5d9c3]'}>
                  {hud.hunger}%{hud.hunger < 20 ? ' Low' : ''}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hud.warmth < 20 ? 'text-[#89cff0] font-semibold' : 'text-[#cbb692]'}>Warm</span>
                <div className="flex-1 h-2 bg-[#0c0907] border border-[#4a3925] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${warmthPct}%`,
                      background:
                        hud.warmth < 20
                          ? 'linear-gradient(180deg, #6bbce6 0%, #26648c 100%)'
                          : 'linear-gradient(180deg, #d96b38 0%, #8a3416 100%)',
                    }}
                  />
                </div>
                <span className={hud.warmth < 20 ? 'text-[#89cff0] font-semibold' : 'text-[#e5d9c3]'}>
                  {hud.warmth}%{hud.warmth < 20 ? ' Cold' : ''}
                </span>
              </div>
            </div>

            {/* Clean Unboxed Survival & Purse Metadata */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-tabular text-[#bfa989]">
              <span
                title={`Feels like ${hud.ambientTemp}°C (Cold Resist +${hud.coldResist})`}
                className={`inline-flex items-center gap-0.5 ${
                  hud.ambientTemp <= 2
                    ? 'text-[#8fd3f4]'
                    : hud.ambientTemp >= 22
                      ? 'text-[#f2cf7b]'
                      : ''
                }`}
              >
                <Thermometer className="w-3 h-3" />
                {hud.ambientTemp}°C
              </span>
              {hud.sheltered && (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#86d496]" title="Sheltered from rain & wind">
                    <Home className="w-3 h-3" />
                    Sheltered
                  </span>
                </>
              )}
              {hud.wetness >= 20 && (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#7cc4ed]" title="Soaked clothing chills you faster">
                    <Droplets className="w-3 h-3" />
                    Wet {hud.wetness}%
                  </span>
                </>
              )}
              <span className="text-[#634f38]" aria-hidden="true">·</span>
              <CoinAmount copper={hud.gold} />
              <span className="text-[#634f38]" aria-hidden="true">·</span>
              <span className={`inline-flex items-center gap-0.5 ${hud.overEncumbered ? 'text-[#f07167] font-semibold' : ''}`}>
                <Scale className="w-3 h-3" />
                {hud.carryWeight}/{hud.carryCapacity} lbs
              </span>
              {hud.overEncumbered && (
                <span className="text-[#f07167] font-semibold">· Slowed</span>
              )}
              {hud.isAnimal && (() => {
                const dual = getAnimalFactionStanding(character.factions, hud.animalDualFavor);
                return (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#f2cf78]" title="Kingdom Standing (0-100)">
                      Kingdom {dual.kingdomRep}
                    </span>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#a3d95b]" title="Wildborn Standing (0-100)">
                      Wildborn {dual.monsterRep}
                    </span>
                  </>
                );
              })()}
              {hud.skillPoints > 0 && (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('character')}
                    className="text-[#94e8a4] hover:text-[#c7ffd2] font-semibold underline decoration-[#59a86e]/60 underline-offset-2 cursor-pointer"
                  >
                    +{hud.skillPoints} SP
                  </button>
                </>
              )}
              {!hud.isAnimal && hud.talentPoints > 0 && (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('talents')}
                    className="text-[#f5d882] hover:text-[#fff0bf] font-semibold underline decoration-[#c99e56]/70 underline-offset-2 cursor-pointer"
                  >
                    +{hud.talentPoints} TP
                  </button>
                </>
              )}
              {!hud.isAnimal && hud.level >= 10 && !character.specializedClass && (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('talents')}
                    className="text-[#ffe082] hover:text-white font-semibold underline decoration-[#e6b955] underline-offset-2 cursor-pointer"
                  >
                    Ascend!
                  </button>
                </>
              )}
              {hud.activeLawSettlement ? (() => {
                const law = hud.activeLawSettlement;
                const shortTown = law.townName.split(' ')[0];
                const toneClass =
                  law.tier === 'exiled'
                    ? 'text-[#f58ca8] decoration-[#9c2f4f]'
                    : law.tier === 'outlaw'
                      ? 'text-[#f2726a] decoration-[#a83631]'
                      : law.tier === 'wanted'
                        ? 'text-[#f29a5e] decoration-[#a35124]'
                        : law.tier === 'fined'
                          ? 'text-[#f2cf78] decoration-[#8c6e2f]'
                          : 'text-[#86e09c] decoration-[#3c7a4e]';
                const statusLabel =
                  law.tier === 'exiled'
                    ? `EXILED ${law.banishedDaysLeft}d`
                    : law.tier === 'outlaw'
                      ? `OUTLAW ${formatCurrency(law.bountyCopper)}`
                      : law.tier === 'wanted'
                        ? `WANTED ${formatCurrency(law.bountyCopper)}`
                        : law.tier === 'fined'
                          ? `Fined ${formatCurrency(law.bountyCopper)}`
                          : 'Lawful';
                return (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onOpenModal('laws')}
                      title={`Inspect ${law.townName} Laws & Charters (L)`}
                      className={`inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 cursor-pointer hover:brightness-125 ${toneClass}`}
                    >
                      <Scale className="w-3 h-3 shrink-0" />
                      {shortTown} · {statusLabel}
                    </button>
                  </>
                );
              })() : (hud.totalRealmBounty ?? 0) > 0 ? (
                <>
                  <span className="text-[#634f38]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('laws')}
                    title="View unpaid bounties across all settlements (L)"
                    className="inline-flex items-center gap-0.5 text-[#f29a5e] hover:text-[#ffd2b0] font-semibold underline decoration-[#a35124] underline-offset-2 cursor-pointer"
                  >
                    <Scale className="w-3 h-3 shrink-0" />
                    Bounty {formatCurrency(hud.totalRealmBounty ?? 0)}
                  </button>
                </>
              ) : null}
            </div>

            {(hud.survivalBuffs.length > 0 || (hud.activeClassBuffs && hud.activeClassBuffs.length > 0)) && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {hud.survivalBuffs.map((buff) => (
                  <span
                    key={buff.id}
                    title={`${buff.label}: ${buff.summary}`}
                    className={`rpg-inset px-1.5 py-0.5 text-[10px] font-mono-tabular leading-none ${
                      buff.id === 'well_rested' || buff.id === 'arcane_surge'
                        ? 'text-[#9bd4f5] border-[#3d6480]'
                        : buff.id === 'tavern_revelry' || buff.id === 'honed_edge'
                          ? 'text-[#f2cf78] border-[#785c2d]'
                          : buff.id === 'ironbark_ward' || buff.id === 'hunters_focus'
                            ? 'text-[#92e6a8] border-[#3d7a4f]'
                            : 'text-[#f09b63] border-[#7a4526]'
                    }`}
                  >
                    {buff.label} {formatCountdown(buff.remainingSec)}
                  </span>
                ))}
                {(hud.activeClassBuffs ?? []).map((cb) => (
                  <span
                    key={cb.skillId}
                    title={`Active class buff: ${cb.label} (${cb.remainingSec.toFixed(1)}s remaining)`}
                    className="rpg-inset px-1.5 py-0.5 text-[10px] font-mono-tabular leading-none"
                    style={{ color: cb.color, borderColor: cb.color }}
                  >
                    {cb.label} {Math.ceil(cb.remainingSec)}s
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Subtle Tracked Commission Strip (NPC quests & guild commissions only) */}
        {hud.activeTrackedQuest && (
          <button
            type="button"
            onClick={() => onOpenModal('quests')}
            title="Open Active Quests & Commissions (M)"
            className={`pointer-events-auto rpg-hud-plate px-2.5 py-1 flex items-center gap-2 text-[11px] max-w-full cursor-pointer transition-colors ${
              hud.activeTrackedQuest.completed
                ? 'border-[#4d9964] hover:border-[#86e09c]'
                : 'hover:border-[#cfa15a]'
            }`}
          >
            <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-[#d9b462] shrink-0">
              {hud.activeTrackedQuest.categoryLabel}
            </span>
            <span className="text-[#6e5a42] shrink-0" aria-hidden="true">·</span>
            <span className="font-medium text-[#efe5d1] truncate">
              {hud.activeTrackedQuest.title}
            </span>
            <span className="text-[#6e5a42] shrink-0" aria-hidden="true">·</span>
            {hud.activeTrackedQuest.completed ? (
              <span className="font-mono-tabular font-bold text-[#86e09c] shrink-0">Turn In!</span>
            ) : (
              <span className="font-mono-tabular text-[#cbb692] shrink-0">
                {hud.activeTrackedQuest.progress}/{hud.activeTrackedQuest.targetCount}
              </span>
            )}
          </button>
        )}
        </div>

        {/* Top-Right: Astrolabe Medallion Plate + Collapsible Cartographer Minimap */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto rpg-hud-plate px-3 py-2 flex items-center gap-3">
            <PixelCornerRivets size={10} tone="gold" />
            <div className="text-right space-y-0.5">
              <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-[#f5ead4]">
                <button
                  type="button"
                  onClick={() => onOpenModal('atlas')}
                  title={`${hud.regionName} — Open Realm Atlas (N)`}
                  className="font-display text-[#9bd4f5] hover:text-[#d5f0ff] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelHudIcon name="atlas" size={13} />
                  <span>{hud.regionName}</span>
                </button>
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <span className="font-display text-[#f0cf7b]">{hud.seasonLabel}</span>
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <span>Day {hud.day}</span>
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <span
                  className={
                    hud.weather === 'blood_moon' || hud.phaseLabel === 'Night'
                      ? 'text-[#e86b61]'
                      : hud.phaseLabel === 'Dusk'
                        ? 'text-[#f0a856]'
                        : 'text-[#a3db96]'
                  }
                >
                  {hud.phaseLabel}
                </span>
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <span className="text-[#cbb692] font-normal">{weatherText}</span>
              </div>
              <div className="text-[11px] text-[#bfa989] font-mono-tabular flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5">
                <span
                  className={
                    hud.zoneKind === 'dungeon'
                      ? 'text-[#cf9df2]'
                      : hud.zoneKind === 'interior'
                        ? 'text-[#f5d896]'
                        : 'text-[#e5d8bf]'
                  }
                >
                  {hud.zoneLabel ?? hud.biomeLabel}
                </span>
                <span className="text-[#8a7558]">({hud.coords.tx}, {hud.coords.ty})</span>
                {hud.activeBoat && (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#8fd3f4] font-semibold">Sailing {hud.activeBoat.name}</span>
                  </>
                )}
                {hud.activeTerritoryName && (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#f0cf7b] inline-flex items-center gap-1 font-semibold">
                      <Flag className="w-3 h-3" />
                      {hud.activeTerritoryName}
                    </span>
                  </>
                )}
                {!hud.activeTerritoryName && hud.activeStrongholdName && (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#f0cf7b] inline-flex items-center gap-1 font-semibold">
                      <Flag className="w-3 h-3" />
                      {hud.activeStrongholdName}
                    </span>
                  </>
                )}
                {hud.townHint && (
                  <>
                    <span className="text-[#634f38]" aria-hidden="true">·</span>
                    <span className="text-[#ebd29d]">{hud.townHint}</span>
                  </>
                )}
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenModal('garrison')}
                  title="Open Stronghold Garrison & Escort Orders (G)"
                  className="hover:text-[#f5ead4] underline decoration-[#6e5a42]/60 underline-offset-2 cursor-pointer"
                >
                  Allies {hud.colonistCount}
                  {hud.followerCount > 0 ? ` (${hud.followerCount} Escort)` : ''}
                </button>
                <span className="text-[#634f38]" aria-hidden="true">·</span>
                <span className={hud.enemyCount > 0 ? 'text-[#f07167] font-semibold' : ''}>
                  Threats {hud.enemyCount}
                </span>
              </div>
              {coopRoomCode && (
                <div className="w-full text-right">
                  <div
                    className={`text-[11px] font-mono-tabular inline-flex items-center gap-1 justify-end w-full ${
                      coopConnectionError ? 'text-[#f59c95]' : 'text-[#7cd4c6]'
                    }`}
                  >
                    <Wifi className="w-3 h-3" />
                    <span>Room {coopRoomCode} {coopConnected ? 'Synced' : 'Reconnecting'}</span>
                  </div>
                  {coopConnectionError && (
                    <p role="alert" className="mt-1 max-w-[32rem] text-[11px] leading-snug text-[#f5b5ae]">
                      {coopConnectionError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <PixelAstrolabe phaseLabel={hud.phaseLabel} weather={hud.weather} size={38} />

            <div className="flex items-center gap-1.5 pl-1 border-l border-[#4d3b26]">
              <button
                type="button"
                onClick={onToggleMusic}
                onContextMenu={(e) => {
                  if (onNextMusicTrack && musicEnabled) {
                    e.preventDefault();
                    onNextMusicTrack();
                  }
                }}
                title={
                  hud.musicTrack
                    ? `${hud.musicTrack.title} (${hud.musicTrack.index + 1}/${hud.musicTrack.total} · ${hud.musicTrack.subtitle}) — ${musicEnabled ? 'Click to Mute · Right-Click for Next Track' : 'Click to Enable Music'}`
                    : musicEnabled
                      ? 'Mute Music'
                      : 'Enable Music'
                }
                aria-label={musicEnabled ? 'Mute Music' : 'Enable Music'}
                className={`rpg-btn w-9 h-9 flex items-center justify-center cursor-pointer ${
                  musicEnabled ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <PixelHudIcon name="music" size={18} />
              </button>
              {onNextMusicTrack && musicEnabled && hud.musicTrack && hud.musicTrack.total > 1 && (
                <button
                  type="button"
                  onClick={onNextMusicTrack}
                  title={`Next Song (${hud.musicTrack.title} · ${hud.musicTrack.index + 1}/${hud.musicTrack.total})`}
                  aria-label="Next Music Track"
                  className="rpg-btn w-7 h-9 flex items-center justify-center cursor-pointer text-[#e6c989] hover:text-[#fff1c7]"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="rpg-btn w-9 h-9 flex items-center justify-center cursor-pointer"
              >
                <PixelHudIcon name={muted ? 'sound_off' : 'sound_on'} size={18} />
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('pause')}
                title="Sanctuary Menu (Esc)"
                aria-label="Sanctuary Menu"
                className="rpg-btn w-9 h-9 flex items-center justify-center cursor-pointer"
              >
                <PixelHudIcon name="menu" size={18} />
              </button>
            </div>
          </div>

          <div className="hidden sm:block">
            <MinimapPanel
              open={minimapOpen}
              onToggle={onToggleMinimap}
              getSnapshot={getMinimapSnapshot}
              tickKey={`${hud.coords.tx},${hud.coords.ty},${hud.zoneKind},${hud.enemyCount},${hud.colonistCount},${hud.structuresCount}`}
            />
          </div>
        </div>
      </div>

      {/* Bottom Row: Chronicle Feed + Diablo II Life/Mana Orbs & Forged Action Dock */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Aged Vellum Chronicle Ledger */}
        <div className="pointer-events-auto hidden xl:flex flex-col w-68 rpg-chronicle-box p-2.5 gap-1.5 relative">
          <PixelCornerRivets size={8} tone="iron" />
          <div className="flex items-center justify-between border-b border-[#4d3a24]/80 pb-1">
            <span className="font-display text-[11px] font-semibold text-[#e6c989] inline-flex items-center gap-1.5">
              <PixelHudIcon name="quill" size={13} />
              Chronicle
            </span>
            <button
              type="button"
              onClick={() => onOpenModal('quests')}
              className="text-[10px] font-mono-tabular text-[#bfa47a] hover:text-[#f2d896] cursor-pointer"
            >
              Open Tome (M)
            </button>
          </div>
          <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] leading-snug pr-1">
            {chronicles.slice(-4).map((c) => (
              <div key={c.id} className="text-[#dfd3bc]">
                <span
                  className={
                    c.tone === 'god'
                      ? 'text-[#f2cf78] font-semibold'
                      : c.tone === 'omen'
                        ? 'text-[#e86b61] font-semibold'
                        : c.tone === 'coop'
                          ? 'text-[#7cd4c6] font-semibold'
                          : 'text-[#bfa47a] font-semibold'
                  }
                >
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
              className="flex gap-1 pt-0.5"
            >
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Co-op dispatch..."
                className="flex-1 rpg-inset px-2 py-1 text-xs text-[#f5ead4] placeholder:text-[#7c6a52]"
              />
              <button
                type="submit"
                className="rpg-btn px-2 py-1 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-3 h-3 text-[#f0cf7b]" />
              </button>
            </form>
          )}
        </div>

        {/* Bottom-Center: Interaction Placard + Diablo Life Orb / Reliquary Bar / Mana Orb */}
        <div className="relative pointer-events-auto mx-auto flex flex-col items-center gap-1.5 max-w-full">
          {hud.timedAction && (() => {
            const ta = hud.timedAction;
            const pct = ta.duration > 0 ? Math.min(100, Math.max(0, (ta.elapsed / ta.duration) * 100)) : 100;
            const remSec = Math.max(0, ta.duration - ta.elapsed).toFixed(1);
            const canCancel = ta.kind !== 'sleep' && ta.kind !== 'intimacy';
            const barColor =
              ta.kind === 'remedy'
                ? 'linear-gradient(90deg, #2d7a47 0%, #63e6be 100%)'
                : ta.kind === 'drink'
                  ? 'linear-gradient(90deg, #2b6285 0%, #63a6c9 100%)'
                  : ta.kind === 'study'
                    ? 'linear-gradient(90deg, #6d3b9e 0%, #c084fc 100%)'
                    : ta.kind === 'intimacy'
                      ? 'linear-gradient(90deg, #9c3862 0%, #f472b6 100%)'
                      : ta.kind === 'sleep'
                        ? 'linear-gradient(90deg, #3730a3 0%, #818cf8 100%)'
                        : 'linear-gradient(90deg, #9c5920 0%, #f29d38 100%)';
            return (
              <div className="rpg-hud-plate px-3.5 py-1.5 min-w-[260px] max-w-[360px] w-full space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-display font-semibold text-[#f5ead4] truncate">{ta.label}</span>
                  <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
                    <span className="text-[#f0cf7b]">{remSec}s</span>
                    {canCancel && onCancelTimedAction && (
                      <button
                        type="button"
                        onClick={onCancelTimedAction}
                        className="text-[10px] text-[#ea867e] hover:text-[#ffb5ae] underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-2 bg-[#0b0806] border border-[#4a3925] overflow-hidden">
                  <div className="h-full transition-[width] duration-75" style={{ width: `${pct}%`, background: barColor }} />
                </div>
              </div>
            );
          })()}
          {hud.demolishMode && (
            <div className="rpg-hud-plate border-[#9e3c34] bg-[#24100e]/95 px-3 py-1 text-[11px] text-[#ffd7cf] flex flex-wrap items-center justify-center gap-2 max-w-[92vw]">
              <span className="inline-flex items-center gap-1 font-display font-bold text-[#ffae99] tracking-wide uppercase">
                <Trash2 className="w-3.5 h-3.5 text-[#f26e63]" />
                Demolish Mode [X]
              </span>
              <span className="text-[#e6c9b8] hidden sm:inline">
                Left-click your built walls, floors &amp; benches to reclaim · Shift+Click town props · [Esc]
              </span>
              {onToggleDemolishMode && (
                <button
                  type="button"
                  onClick={onToggleDemolishMode}
                  className="rpg-btn px-2 py-0.5 text-[10px] font-semibold text-[#ffe2db] border-[#8f3834] inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                  Exit
                </button>
              )}
            </div>
          )}
          {hud.nearestNpcName && (
            <div className="rpg-hud-plate px-4 py-1 text-xs font-display font-semibold text-[#f5d88f] flex items-center gap-2">
              <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 bg-[#2d2115] border border-[#b89152] text-[#fff1c7]">
                E
              </span>
              <span>Speak with {hud.nearestNpcName}</span>
              {hud.nearestNpcRole && (
                <span className="text-[10px] font-sans font-normal text-[#cbb692]">
                  · {hud.nearestNpcRole}
                </span>
              )}
            </div>
          )}
          {!hud.nearestNpcName && hud.nearestStationLabel && (
            <div className="rpg-hud-plate px-4 py-1 text-xs font-display font-semibold text-[#f5d88f] flex items-center gap-2">
              <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 bg-[#2d2115] border border-[#b89152] text-[#fff1c7]">
                E
              </span>
              <span>{hud.nearestStationLabel}</span>
            </div>
          )}
          {!hud.nearestNpcName && !hud.nearestStationLabel && (hud.activeBoat || hud.nearestBoatName) && (
            <div className="rpg-hud-plate px-4 py-1 text-xs font-display font-semibold text-[#9bd4f5] flex items-center gap-2">
              <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 bg-[#1b2b38] border border-[#5b8db3] text-[#e6f5ff]">
                E / V
              </span>
              <span>
                {hud.activeBoat
                  ? `Disembark ${hud.activeBoat.name} (near dock or shore)`
                  : `Board ${hud.nearestBoatName}`}
              </span>
            </div>
          )}

          {!hud.isDead &&
            (hud.hp < hud.maxHp * 0.3 || hud.hunger < 20 || hud.warmth < 20) && (
              <button
                type="button"
                onClick={onQuickProvision}
                className="rpg-hud-plate border-[#9e3c34] bg-[#24100e]/95 px-3.5 py-1 text-[11px] font-mono-tabular text-[#ffd9d2] hover:border-[#f07167] flex items-center gap-2 cursor-pointer"
              >
                <span className="font-semibold text-[#ff9f94]">
                  {hud.hp < hud.maxHp * 0.3
                    ? `Low Life (${Math.round(hud.hp)}/${hud.maxHp})`
                    : hud.hunger < 20
                      ? `Hungry (${hud.hunger}%)`
                      : `Freezing (${hud.warmth}%)`}
                </span>
                <span className="text-[#8d7657]" aria-hidden="true">·</span>
                <span className="text-[#96e3ab] font-semibold">Press [Q] Remedy</span>
              </button>
            )}
          {hoveredHotbarIdx !== null && (() => {
            const info = describeHotbarSlot(character.hotbar[hoveredHotbarIdx] ?? null, hoveredHotbarIdx);
            if (!info) return null;
            return (
              <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 w-[min(360px,calc(100vw-32px))]">
                <div className="rpg-hud-plate border-[#8f6c37] px-3 py-1.5 w-full text-left space-y-0.5 shadow-[0_8px_22px_rgba(0,0,0,0.85)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#f5e7c6] truncate">{info.title}</span>
                    <span className="text-[10px] font-mono-tabular text-[#f0cf7b] shrink-0">{info.meta}</span>
                  </div>
                  {info.detail && (
                    <p className="text-[10px] text-[#cbb692] leading-snug line-clamp-2">{info.detail}</p>
                  )}
                  <div className="text-[10px] font-mono-tabular text-[#86e09c]">{info.hint}</div>
                </div>
              </div>
            );
          })()}

          {/* Flanking Pixel Glass Orbs + Center Forged-Iron Reliquary */}
          <div className="flex items-end justify-center gap-0">
            {/* Crimson Life Globe (Left) */}
            <div className="-mr-3 z-20 mb-0.5 hidden sm:block">
              <PixelVitalOrb variant="hp" value={hud.hp} max={hud.maxHp} label="Life" size={86} />
            </div>
            <div className="-mr-2 z-20 mb-0.5 sm:hidden">
              <PixelVitalOrb variant="hp" value={hud.hp} max={hud.maxHp} label="Life" size={58} />
            </div>

            {/* Center Reliquary: Stamina + XP + 9-Slot Hotbar + Carved Action Tray */}
            <div className="rpg-hud-plate px-4 sm:px-5 py-2 flex flex-col items-center gap-1.5 relative">
              <PixelCornerRivets size={10} tone="gold" />

              {/* Recessed Stamina & Segmented XP Strip (Dungeon Siege x Diablo II) */}
              <div className="w-full flex items-center gap-2.5 px-0.5">
                <div className="flex items-center gap-1.5 flex-1" title={`Stamina: ${hud.stamina}/${hud.maxStamina}`}>
                  <span className="text-[10px] font-mono-tabular text-[#9ad177] shrink-0">Stm</span>
                  <div className="flex-1 h-2 bg-[#0a0806] border border-[#4a3925] overflow-hidden relative">
                    <div
                      className="h-full"
                      style={{
                        width: `${staminaPct}%`,
                        background: 'linear-gradient(180deg, #74b852 0%, #3d752d 100%)',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono-tabular text-[#d9ceb8] w-7 text-right shrink-0">
                    {hud.stamina}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-1" title={`Experience: ${hud.xp}/${hud.xpToNext} to Lv.${hud.level + 1}`}>
                  <span className="text-[10px] font-mono-tabular text-[#e6c474] shrink-0">XP</span>
                  <div className="flex-1 h-2 bg-[#0a0806] border border-[#4a3925] overflow-hidden relative">
                    <div
                      className="h-full"
                      style={{
                        width: `${xpPct}%`,
                        background: 'linear-gradient(180deg, #f0cf78 0%, #9c6e22 100%)',
                      }}
                    />
                    {/* Etched brass segment tick marks (10 segments like Diablo II) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(90deg, transparent 0%, transparent calc(10% - 1px), rgba(10,7,5,0.75) calc(10% - 1px), rgba(10,7,5,0.75) 10%)',
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono-tabular text-[#cbb692] shrink-0">
                    {Math.round(xpPct)}%
                  </span>
                </div>
              </div>

              {/* 9 Forged-Iron Hotbar Sockets (accepts drops from WoW bags) */}
              <div
                onMouseLeave={() => setHoveredHotbarIdx(null)}
                className="flex items-center gap-1 sm:gap-1.5 p-1 -m-1 overflow-x-auto sm:overflow-visible max-w-[calc(100vw-150px)] sm:max-w-none"
              >
                {character.hotbar.map((slot, idx) => {
                  const active = hud.activeHotbarIndex === idx;
                  const dragTarget = dragOverSlot === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectHotbar(idx)}
                      onMouseEnter={() => setHoveredHotbarIdx(idx)}
                      onMouseLeave={() => setHoveredHotbarIdx((prev) => (prev === idx ? null : prev))}
                      onDragOver={(e) => {
                        if (onDropHotbar && e.dataTransfer.types.includes(HOTBAR_DRAG_MIME)) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'copy';
                          if (dragOverSlot !== idx) setDragOverSlot(idx);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverSlot === idx) setDragOverSlot(null);
                      }}
                      onDrop={(e) => {
                        setDragOverSlot(null);
                        if (!onDropHotbar) return;
                        const raw = e.dataTransfer.getData(HOTBAR_DRAG_MIME);
                        if (!raw) return;
                        e.preventDefault();
                        try {
                          const parsed = JSON.parse(raw) as HotbarSlot;
                          if (parsed) onDropHotbar(idx, parsed);
                        } catch {
                          // ignore malformed drag payload
                        }
                      }}
                      className={`relative w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center shrink-0 cursor-pointer select-none focus:outline-none ${
                        dragTarget
                          ? 'rpg-slot-active ring-1 ring-[#86e09c]'
                          : active
                            ? 'rpg-slot-active'
                            : 'rpg-slot'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-1 text-[9px] font-mono-tabular leading-none ${
                          active ? 'text-[#f5d98a] font-bold' : 'text-[#8c785c]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {renderSlotContent(slot)}
                    </button>
                  );
                })}
              </div>

              {/* Carved Medieval Quick-Action Tray (Ravens accessed via physical Raven Coops; Bags via bottom-right WoW Bag Bar) */}
              <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5 border-t border-[#423220] w-full">
                <button
                  type="button"
                  onClick={() => onOpenModal('character')}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="equip" size={14} />
                  <span>Character (I){hud.skillPoints > 0 ? ` +${hud.skillPoints}` : ''}</span>
                </button>
                {!hud.isAnimal && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('talents')}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                      hud.talentPoints > 0 || (hud.level >= 10 && !character.specializedClass)
                        ? 'rpg-btn-gold'
                        : 'rpg-btn'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#f2cf78]" />
                    <span>
                      Talents (T)
                      {hud.talentPoints > 0
                        ? ` +${hud.talentPoints}`
                        : hud.level >= 10 && !character.specializedClass
                          ? ' !'
                          : ''}
                    </span>
                  </button>
                )}
                {!hud.isAnimal && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('craft')}
                    className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <PixelHudIcon name="craft" size={14} />
                    <span>Craft (K)</span>
                  </button>
                )}
                {!hud.isAnimal && onToggleDemolishMode && (
                  <button
                    type="button"
                    onClick={onToggleDemolishMode}
                    title="Toggle Demolish Mode (X) — dismantle built walls, floors & benches"
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                      hud.demolishMode
                        ? 'rpg-btn-crimson text-[#ffe2db]'
                        : 'rpg-btn text-[#e8b89b]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{hud.demolishMode ? 'Demolish ON' : 'Demolish (X)'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenModal('quests')}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="journal" size={14} />
                  <span>Journal (M)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('guild')}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="guild" size={14} />
                  <span>Factions (J)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('laws')}
                  title="Open Realm Codex of Settlement Laws & Bounties (L)"
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                    (hud.totalRealmBounty ?? 0) > 0 ||
                    (hud.activeLawSettlement && hud.activeLawSettlement.tier !== 'lawful')
                      ? 'rpg-btn-crimson text-[#ffe0d9]'
                      : 'rpg-btn text-[#e6cf9c]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Laws (L)
                    {(hud.totalRealmBounty ?? 0) > 0 ? ' !' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('garrison')}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="garrison" size={14} />
                  <span>Garrison (G)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('settlement')}
                  title="Open Living Settlement Overview, Housing, Storage & Economy (O)"
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-[#f2cf78] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Home className="w-3.5 h-3.5 shrink-0" />
                  <span>Settlement (O)</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMount}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="mount" size={14} />
                  <span>
                    {hud.activeBoat
                      ? 'Disembark (V)'
                      : character.activeMount === 'none'
                        ? hud.nearestBoatName
                          ? 'Board (V)'
                          : 'Mount (V)'
                        : mountName.split(' ')[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('bestiary')}
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="bestiary" size={14} />
                  <span>Bestiary (U)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('atlas')}
                  title="Open Realm Atlas & Fast Travel (N)"
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-[#9bd4f5] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="atlas" size={14} />
                  <span>Atlas (N)</span>
                </button>
                <button
                  type="button"
                  onClick={onQuickProvision}
                  title="Drink healing remedy, mana vial, or eat food quickly (Q)"
                  className="rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-[#9fe0b0] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <PixelHudIcon name="remedy" size={14} />
                  <span>Remedy (Q)</span>
                </button>
                {hud.canForageLand && onForage && (
                  <button
                    type="button"
                    onClick={onForage}
                    disabled={hud.forageCooldown > 0}
                    title="Forage wild berries, herbs, mushrooms, or small prey from the land (Z)"
                    className={`rpg-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      hud.forageCooldown > 0
                        ? 'text-[#7c705e] opacity-65 cursor-not-allowed'
                        : 'text-[#a3e072] cursor-pointer'
                    }`}
                  >
                    <PixelHudIcon name="forage" size={14} />
                    <span>
                      {hud.forageCooldown > 0
                        ? `Forage (${Math.ceil(hud.forageCooldown)}s)`
                        : 'Forage (Z)'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Sapphire Mana Globe (Right — hidden for non-magical Animal forms) */}
            {!hud.isAnimal && (
              <>
                <div className="-ml-3 z-20 mb-0.5 hidden sm:block">
                  <PixelVitalOrb variant="mp" value={hud.mana} max={hud.maxMana} label="Mana" size={86} />
                </div>
                <div className="-ml-2 z-20 mb-0.5 sm:hidden">
                  <PixelVitalOrb variant="mp" value={hud.mana} max={hud.maxMana} label="Mana" size={58} />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom-Right: Classic WoW-Style Bag Bar */}
        <div className="flex justify-end xl:w-68 shrink-0">
          <WowBagBar
            character={character}
            openBagIndices={openBagIndices}
            onToggleAllBags={onToggleAllBags}
            onToggleBag={onToggleBag}
          />
        </div>
      </div>

      {/* Gothic Diablo-Style Death / Respawn Altar (Hearth or Stronghold Banner) */}
      {hud.isDead && (() => {
        const strongholdTargets = (hud.respawnTargets ?? []).filter((t) => t.kind === 'stronghold');
        return (
          <div className="pointer-events-auto fixed inset-0 bg-black/84 flex items-center justify-center z-50 p-4">
            <div className="rpg-panel border-[#8f2420] p-6 max-w-lg w-full text-center space-y-4 max-h-[90vh] overflow-y-auto">
              <PixelCornerRivets size={14} tone="crimson" />
              <div className="flex justify-center">
                <PixelWaxSeal variant="crimson" size={44} title="Fallen" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#f07668] tracking-wide">
                Your Ember Faded
              </h2>
              <PixelFiligreeRule tone="iron" />
              <p className="text-sm text-[#d6c8b0] leading-relaxed">
                The encroaching darkness overwhelmed you on Day {hud.day}. Choose whether to reignite at the Sanctuary Hearth or rally back to a planted Stronghold Banner.
              </p>

              <div className="space-y-2.5 text-left">
                <button
                  type="button"
                  onClick={() => onRespawn('hearth')}
                  className="rpg-btn-gold w-full py-2.5 px-4 text-sm font-display tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>Reignite at Sanctuary Hearth (Heartlands)</span>
                </button>

                {strongholdTargets.length > 0 && (
                  <div className="rpg-inset p-3 space-y-2 border border-[#5e472c]">
                    <div className="text-[11px] font-display font-semibold text-[#f0cf7b] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Flag className="w-3.5 h-3.5" />
                        Stronghold Banner Respawns ({strongholdTargets.length})
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#bfa989]">
                        Click any banner
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {strongholdTargets.map((target) => (
                        <div
                          key={target.id}
                          className={`px-2.5 py-2 border flex items-center justify-between gap-2.5 ${
                            target.isDefault
                              ? 'bg-[#211b12] border-[#cfa15a]'
                              : 'bg-[#140f0b] border-[#3a2d1e]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rpg-slot flex items-center justify-center shrink-0">
                              <HeraldicCrestPreview crest={target.crest} size={24} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#f6ecd7] truncate flex items-center gap-1.5">
                                <span className="truncate">{target.name}</span>
                                {target.isDefault && (
                                  <span className="text-[9px] font-mono-tabular text-[#94e8a4]">
                                    Default
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-mono-tabular text-[#bfa989] truncate">
                                {target.regionName} ({target.tx}, {target.ty})
                                {target.factionName ? ` · ${target.factionName}` : ''}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRespawn(target.id)}
                            className="rpg-btn px-3 py-1 text-[11px] font-semibold text-[#f5ead4] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Respawn
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
