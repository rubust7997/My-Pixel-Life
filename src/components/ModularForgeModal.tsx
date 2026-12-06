import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Hammer, Shield, Sword, Sparkles, RotateCcw, Palette, Scale, Check } from 'lucide-react';
import { ArmorClassTier, CharacterSave } from '../types/game';
import { getProfessionLevel } from '../engine/catalog';
import {
  ARMOR_CLASS_META,
  FORGE_MATERIALS,
  getAllowedMaterialsForSlot,
  MODULAR_TEMPLATES,
  ModularCraftPreview,
  ModularTemplate,
  previewModularCraft,
  synthesizeModularSprite,
} from '../engine/modularForge';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets, PixelFiligreeRule } from './MedievalChrome';

interface ModularForgeModalProps {
  character: CharacterSave;
  initialCategory?: 'weapon' | 'armor' | 'shield';
  initialTemplateId?: string;
  stationTitle?: string;
  onForge: (preview: ModularCraftPreview, customName: string, equipNow: boolean) => { ok: boolean; message: string };
  onOpenPixelStudio?: () => void;
  onClose: () => void;
}

const ARMOR_CLASS_ORDER: ArmorClassTier[] = ['cloth', 'light', 'medium', 'heavy', 'plate'];

const QUALITY_TEXT_COLOR: Record<string, string> = {
  crude: 'text-[#a39a8e]',
  standard: 'text-[#f2e6cf]',
  fine: 'text-[#7fd4ff]',
  masterwork: 'text-[#f5cf6e]',
};

function defaultSelectionsFor(template: ModularTemplate): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of template.slots) {
    out[s.id] = s.defaultMaterialId;
  }
  return out;
}

export function ModularForgeModal({
  character,
  initialCategory = 'armor',
  initialTemplateId,
  stationTitle = 'Medieval Template Forge',
  onForge,
  onOpenPixelStudio,
  onClose,
}: ModularForgeModalProps) {
  const initialTemplate = useMemo(() => {
    if (initialTemplateId) {
      const found = MODULAR_TEMPLATES.find((t) => t.id === initialTemplateId);
      if (found) return found;
    }
    return MODULAR_TEMPLATES.find((t) => t.category === initialCategory) ?? MODULAR_TEMPLATES[0];
  }, [initialCategory, initialTemplateId]);

  const [category, setCategory] = useState<'armor' | 'weapon' | 'shield'>(initialTemplate.category);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplate.id);
  const [slotSelections, setSlotSelections] = useState<Record<string, Record<string, string>>>(() => ({
    [initialTemplate.id]: defaultSelectionsFor(initialTemplate),
  }));
  const [activeSlotId, setActiveSlotId] = useState<string>(initialTemplate.slots[0]?.id ?? '');
  const [customName, setCustomName] = useState('');
  const [equipNow, setEquipNow] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  const categoryTemplates = useMemo(
    () => MODULAR_TEMPLATES.filter((t) => t.category === category),
    [category]
  );

  const activeTemplate = useMemo(() => {
    return (
      categoryTemplates.find((t) => t.id === selectedTemplateId) ??
      categoryTemplates[0] ??
      MODULAR_TEMPLATES[0]
    );
  }, [categoryTemplates, selectedTemplateId]);

  const currentSelections = useMemo(() => {
    return slotSelections[activeTemplate.id] ?? defaultSelectionsFor(activeTemplate);
  }, [slotSelections, activeTemplate]);

  const tailorProfLevel = getProfessionLevel(character, 'tailoring');
  const carpentryProfLevel = getProfessionLevel(character, 'carpentry');
  const relevantProfLevel =
    activeTemplate.id === 'tpl_gambeson' ||
    activeTemplate.id === 'tpl_brigandine' ||
    activeTemplate.id === 'tpl_war_belt'
      ? tailorProfLevel
      : activeTemplate.category === 'shield' ||
          activeTemplate.weaponKind === 'bow' ||
          activeTemplate.weaponKind === 'crossbow' ||
          activeTemplate.weaponKind === 'staff'
        ? carpentryProfLevel
        : Math.max(1, Math.floor(character.stats.forging / 2));

  const preview = useMemo(
    () =>
      previewModularCraft(
        activeTemplate,
        currentSelections,
        character.stats.forging,
        relevantProfLevel
      ),
    [activeTemplate, currentSelections, character.stats.forging, relevantProfLevel]
  );

  const activeSlot = useMemo(() => {
    return (
      activeTemplate.slots.find((s) => s.id === activeSlotId) ??
      activeTemplate.slots[0] ??
      null
    );
  }, [activeTemplate, activeSlotId]);

  const allowedForActiveSlot = useMemo(() => {
    if (!activeSlot) return [];
    const list = getAllowedMaterialsForSlot(activeSlot);
    return [...list].sort((a, b) => {
      const aHave = countOf(a.id) >= activeSlot.count ? 1 : 0;
      const bHave = countOf(b.id) >= activeSlot.count ? 1 : 0;
      if (aHave !== bHave) return bHave - aHave;
      const metricA = activeTemplate.category === 'weapon' ? a.damageRating : a.defenseRating;
      const metricB = activeTemplate.category === 'weapon' ? b.damageRating : b.defenseRating;
      return metricB - metricA;
    });
  }, [activeSlot, activeTemplate.category, character.inventory]);

  const missingTotals = useMemo(
    () => preview.requiredTotals.filter((req) => countOf(req.id) < req.count),
    [preview.requiredTotals, character.inventory]
  );
  const canForge = missingTotals.length === 0;

  const selectTemplate = (tpl: ModularTemplate) => {
    setSelectedTemplateId(tpl.id);
    setActiveSlotId(tpl.slots[0]?.id ?? '');
    setCustomName('');
    setFeedback(null);
    setSlotSelections((prev) =>
      prev[tpl.id] ? prev : { ...prev, [tpl.id]: defaultSelectionsFor(tpl) }
    );
  };

  const setSlotMaterial = (slotId: string, matId: string) => {
    setSlotSelections((prev) => ({
      ...prev,
      [activeTemplate.id]: {
        ...(prev[activeTemplate.id] ?? defaultSelectionsFor(activeTemplate)),
        [slotId]: matId,
      },
    }));
    setFeedback(null);
  };

  const handleAutoFillOwned = () => {
    const remaining: Record<string, number> = {};
    for (const it of character.inventory) {
      remaining[it.id] = (remaining[it.id] ?? 0) + it.count;
    }
    const next: Record<string, string> = {};
    for (const slot of activeTemplate.slots) {
      const candidates = getAllowedMaterialsForSlot(slot).sort((a, b) => {
        const scoreA = activeTemplate.category === 'weapon' ? a.damageRating : a.defenseRating;
        const scoreB = activeTemplate.category === 'weapon' ? b.damageRating : b.defenseRating;
        return scoreB - scoreA;
      });
      const affordable = candidates.find((m) => (remaining[m.id] ?? 0) >= slot.count);
      if (affordable) {
        next[slot.id] = affordable.id;
        remaining[affordable.id] -= slot.count;
      } else {
        next[slot.id] = slot.defaultMaterialId;
      }
    }
    setSlotSelections((prev) => ({ ...prev, [activeTemplate.id]: next }));
    setFeedback(null);
  };

  const handleResetDefaults = () => {
    setSlotSelections((prev) => ({
      ...prev,
      [activeTemplate.id]: defaultSelectionsFor(activeTemplate),
    }));
    setCustomName('');
    setFeedback(null);
  };

  const [activeForge, setActiveForge] = useState<{
    startedAt: number;
    durationMs: number;
    now: number;
    label: string;
  } | null>(null);

  const activeForgeRef = useRef(activeForge);
  activeForgeRef.current = activeForge;
  const forgePayloadRef = useRef({ onForge, preview, customName, equipNow });
  forgePayloadRef.current = { onForge, preview, customName, equipNow };

  const activeForgeStart = activeForge?.startedAt ?? null;
  useEffect(() => {
    if (!activeForgeStart) return;
    let finished = false;
    const id = window.setInterval(() => {
      const task = activeForgeRef.current;
      if (!task || finished) {
        window.clearInterval(id);
        return;
      }
      const now = Date.now();
      if (now - task.startedAt >= task.durationMs) {
        finished = true;
        window.clearInterval(id);
        setActiveForge(null);
        const { onForge: fn, preview: p, customName: nm, equipNow: eq } = forgePayloadRef.current;
        const res = fn(p, nm.trim(), eq);
        setFeedback({ ok: res.ok, text: res.message });
        if (res.ok) {
          setCustomName('');
        }
      } else {
        setActiveForge((prev) => (prev ? { ...prev, now } : null));
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [activeForgeStart]);

  const handleForgeClick = () => {
    if (!canForge || activeForge) return;
    const durationMs = activeTemplate.category === 'armor' ? 3400 : 2800;
    const now = Date.now();
    setFeedback(null);
    setActiveForge({
      startedAt: now,
      durationMs,
      now,
      label: `Forging ${customName.trim() || preview.suggestedName}...`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-4">
      <div className="rpg-panel max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <Hammer className="w-5 h-5 text-[#f0cf7b]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5e7c6] truncate">{stationTitle}</h2>
              <p className="text-xs text-[#bfa989] truncate">
                Select a template and socket materials into each part. Forging skill, weight, and alloy set final stats &amp; Armor Class.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-block text-xs font-mono-tabular text-[#d9c59b] pr-2 border-r border-[#4d3b26]">
              Forging Lv.<strong className="text-[#f5d88f]">{character.stats.forging}</strong> · Tailoring Lv.
              <strong className="text-[#f5d88f]">{tailorProfLevel}</strong>
            </span>
            {onOpenPixelStudio && (
              <button
                type="button"
                onClick={onOpenPixelStudio}
                className="rpg-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#e6d5b8] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[#f0cf7b]" />
                Pixel Studio
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Template Forge"
              className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs Bar */}
        <div className="px-5 py-2 rpg-tex-stone border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'armor', label: 'Armor Templates', icon: Shield, count: MODULAR_TEMPLATES.filter((t) => t.category === 'armor').length },
                { id: 'weapon', label: 'Weapon Templates', icon: Sword, count: MODULAR_TEMPLATES.filter((t) => t.category === 'weapon').length },
                { id: 'shield', label: 'Shield Templates', icon: Shield, count: MODULAR_TEMPLATES.filter((t) => t.category === 'shield').length },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    const first = MODULAR_TEMPLATES.find((t) => t.category === tab.id);
                    if (first) selectTemplate(first);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#362617] text-[#f5d88f] border border-[#b89152]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf] hover:border-[#6e5433]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span className="font-mono-tabular text-[10px] opacity-75">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoFillOwned}
              className="rpg-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-[#a8e6b4] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Auto-Fill Owned
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="rpg-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#cbb692] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Defaults
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-5 mt-2.5 px-3 py-2 text-xs border shrink-0 ${
              feedback.ok
                ? 'bg-[#132419] border-[#428557] text-[#9ae6b4]'
                : 'bg-[#2a1914] border-[#8c4330] text-[#f5b09a]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* 3-Column Forge Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* LEFT: Template Blueprint List */}
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#4a3925] overflow-y-auto p-3 space-y-1.5 max-h-[26vh] lg:max-h-none bg-[#120e0a]">
            <div className="text-[10px] uppercase tracking-widest text-[#9d8868] px-1 pb-1 font-display">
              Select Blueprint
            </div>
            {categoryTemplates.map((tpl) => {
              const sel = slotSelections[tpl.id] ?? defaultSelectionsFor(tpl);
              const iconGrid = synthesizeModularSprite(tpl, sel);
              const isSelected = tpl.id === activeTemplate.id;
              const reqMap = new Map<string, number>();
              for (const s of tpl.slots) {
                const mid = sel[s.id] ?? s.defaultMaterialId;
                reqMap.set(mid, (reqMap.get(mid) ?? 0) + s.count);
              }
              const ready = Array.from(reqMap.entries()).every(([mid, need]) => countOf(mid) >= need);
              const subtitle =
                tpl.category === 'armor'
                  ? `${tpl.armorSlot ?? 'chest'} · ${tpl.slots.length} slots`
                  : tpl.category === 'weapon'
                    ? `${tpl.twoHanded ? '2H' : '1H'} ${tpl.weaponKind ?? ''} · ${tpl.slots.length} slots`
                    : `Offhand · ${tpl.slots.length} slots`;

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => selectTemplate(tpl)}
                  className={`w-full text-left px-2.5 py-2 border flex items-center gap-2.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#2b2015] border-[#c99e56]'
                      : 'bg-[#18130e] border-[#33271a] hover:border-[#6e5433]'
                  }`}
                >
                  <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
                    <PixelCanvasIcon grid={iconGrid} size={28} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#f5ead4] truncate">{tpl.name}</div>
                    <div className="text-[10px] font-mono-tabular text-[#a89275] capitalize truncate">
                      {subtitle}
                    </div>
                  </div>
                  {ready && (
                    <span className="text-[10px] font-mono-tabular text-[#86e09c] shrink-0">Ready</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* CENTER: Blueprint Preview + Interactive Material Slot Sockets */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#4a3925] overflow-y-auto p-4 space-y-3.5 bg-[#16110d]">
            {/* Hero Preview + Name */}
            <div className="rpg-inset p-3 flex items-center gap-3.5">
              <div className="w-20 h-20 rpg-slot-active flex items-center justify-center shrink-0">
                <PixelCanvasIcon grid={preview.sprite} size={64} />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-display text-[#c4ab82]">
                    {activeTemplate.name} Blueprint
                  </span>
                  <span className={`text-[11px] font-mono-tabular font-semibold ${QUALITY_TEXT_COLOR[preview.quality] ?? 'text-[#f2e6cf]'}`}>
                    {preview.qualityLabel}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={preview.suggestedName}
                  className="w-full bg-[#0d0a07] border border-[#4a3925] focus:border-[#c99e56] outline-none px-2.5 py-1.5 text-xs font-semibold text-[#f7ebd4] placeholder:text-[#9c8769]"
                />
                <p className="text-[11px] text-[#b39e80] leading-snug">{activeTemplate.description}</p>
              </div>
            </div>

            {/* Component Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-[#9d8868] font-display">
                <span>1. Choose Component Slot</span>
                <span className="font-mono-tabular normal-case text-[#bfa989]">
                  {activeTemplate.slots.length} material zones
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeTemplate.slots.map((slot) => {
                  const matId = currentSelections[slot.id] ?? slot.defaultMaterialId;
                  const mat = FORGE_MATERIALS[matId] ?? FORGE_MATERIALS.iron_ingot;
                  const totalNeededForMat =
                    preview.requiredTotals.find((r) => r.id === mat.id)?.count ?? slot.count;
                  const have = countOf(mat.id);
                  const enough = have >= totalNeededForMat;
                  const isActive = activeSlot?.id === slot.id;
                  const matSprite = ITEM_SPRITES[mat.id];

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setActiveSlotId(slot.id)}
                      className={`text-left p-2.5 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#2c2115] border-[#d6ab5e]'
                          : 'bg-[#110d09] border-[#3a2c1d] hover:border-[#785c37]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="text-[10px] uppercase tracking-wider text-[#d4bc92] font-semibold truncate">
                          {slot.label}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-[#9d8868] shrink-0">
                          ×{slot.count}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rpg-slot flex items-center justify-center shrink-0">
                          {matSprite ? (
                            <PixelCanvasIcon grid={matSprite} size={22} />
                          ) : (
                            <span
                              className="w-4 h-4 block border border-black/60"
                              style={{ backgroundColor: mat.palette.main }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#f5ead4] truncate">{mat.name}</div>
                          <div className="flex items-center justify-between gap-1 text-[10px] font-mono-tabular">
                            <span className="inline-flex items-center gap-0.5" title="Pixel shade palette">
                              <span className="w-2.5 h-2.5 border border-black/70" style={{ backgroundColor: mat.palette.dark }} />
                              <span className="w-2.5 h-2.5 border border-black/70" style={{ backgroundColor: mat.palette.main }} />
                              <span className="w-2.5 h-2.5 border border-black/70" style={{ backgroundColor: mat.palette.hi }} />
                            </span>
                            <span className={enough ? 'text-[#86e09c]' : 'text-[#f07668]'}>
                              {have}/{totalNeededForMat}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Allowed Material Picker for Active Slot */}
            {activeSlot && (
              <div className="space-y-2 pt-1 border-t border-[#3b2d1f]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-[#e6c989] font-display">
                      2. Insert Material — {activeSlot.label} (Need ×{activeSlot.count})
                    </div>
                    <p className="text-[11px] text-[#a89275]">{activeSlot.hint}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {allowedForActiveSlot.map((mat) => {
                    const selected = (currentSelections[activeSlot.id] ?? activeSlot.defaultMaterialId) === mat.id;
                    const have = countOf(mat.id);
                    const hasEnoughForSlot = have >= activeSlot.count;
                    const matSprite = ITEM_SPRITES[mat.id];
                    const statTag =
                      activeTemplate.category === 'weapon'
                        ? `DMG ×${mat.damageRating.toFixed(2)}`
                        : `DEF ×${mat.defenseRating.toFixed(2)}`;

                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => setSlotMaterial(activeSlot.id, mat.id)}
                        title={mat.note}
                        className={`text-left px-2.5 py-2 border flex items-center gap-2 cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#362717] border-[#e0b868]'
                            : hasEnoughForSlot
                              ? 'bg-[#14110c] border-[#2f4534] hover:border-[#6eb57f]'
                              : 'bg-[#100c09] border-[#2c2217] opacity-80 hover:opacity-100 hover:border-[#5e472d]'
                        }`}
                      >
                        <div className="w-7 h-7 rpg-slot flex items-center justify-center shrink-0">
                          {matSprite ? (
                            <PixelCanvasIcon grid={matSprite} size={20} />
                          ) : (
                            <span
                              className="w-3.5 h-3.5 block"
                              style={{ backgroundColor: mat.palette.main }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-[#f5ead4] truncate">
                              {mat.shortName}
                            </span>
                            <span
                              className={`text-[10px] font-mono-tabular shrink-0 ${
                                hasEnoughForSlot ? 'text-[#86e09c]' : 'text-[#8c785c]'
                              }`}
                            >
                              {have}/{activeSlot.count}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono-tabular text-[#bfa989] truncate">
                            {statTag} · {(mat.weightPerUnit * activeSlot.count).toFixed(1)}lb
                            {mat.warmth >= 3 ? ` · +${mat.warmth} Cold` : ''}
                            {mat.arcana >= 2 ? ` · +${mat.arcana} Arc` : ''}
                          </div>
                        </div>
                        {selected && <Check className="w-3.5 h-3.5 text-[#f5d88f] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Live Forged Specification Sheet */}
          <div className="lg:col-span-4 p-4 flex flex-col justify-between bg-[#120e0a] overflow-y-auto gap-4">
            <div className="space-y-3.5">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-[#9d8868] font-display">
                  Forged Specification
                </div>
                <div className="font-display text-sm font-bold text-[#f7ebd4] mt-0.5 leading-snug">
                  {customName.trim() || preview.suggestedName}
                </div>
                <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                  <span className={QUALITY_TEXT_COLOR[preview.quality] ?? 'text-[#f2e6cf]'}>
                    {preview.qualityLabel}
                  </span>
                  {' · '}Skill Bonus{' '}
                  <span className={preview.forgeBonusPct >= 0 ? 'text-[#86e09c]' : 'text-[#f09d51]'}>
                    {preview.forgeBonusPct >= 0 ? `+${preview.forgeBonusPct}%` : `${preview.forgeBonusPct}%`}
                  </span>
                </div>
              </div>

              {/* Dynamic Armor Class Indicator */}
              {activeTemplate.category === 'armor' && preview.armorClass && (
                <div className="rpg-inset p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#bfa989] font-medium">Armor Class</span>
                    <span className={`font-display font-bold uppercase tracking-wide ${ARMOR_CLASS_META[preview.armorClass].color}`}>
                      {ARMOR_CLASS_META[preview.armorClass].label}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {ARMOR_CLASS_ORDER.map((tier) => {
                      const active = tier === preview.armorClass;
                      return (
                        <div
                          key={tier}
                          className={`text-center py-0.5 text-[9px] font-mono-tabular uppercase border ${
                            active
                              ? 'bg-[#362617] border-[#d6ab5e] text-[#f5e7c6] font-bold'
                              : 'bg-[#0b0806] border-[#2c2116] text-[#6d5d48]'
                          }`}
                        >
                          {tier.slice(0, 1)}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-[#a89275] leading-snug">
                    {ARMOR_CLASS_META[preview.armorClass].summary}
                  </p>
                </div>
              )}

              {/* Numeric Stats Table */}
              <div className="rpg-inset p-3 text-xs font-mono-tabular space-y-1.5">
                {activeTemplate.category === 'armor' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Defense</span>
                      <span className="text-[#f5ead4] font-semibold">+{preview.defense}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Max HP Bonus</span>
                      <span className="text-[#86e09c] font-semibold">+{preview.hpBonus}</span>
                    </div>
                    {(preview.warmthBonus ?? 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275]">Cold Resistance</span>
                        <span className="text-[#89cff0]">+{preview.warmthBonus}</span>
                      </div>
                    )}
                    {(preview.arcanaBonus ?? 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275]">Arcana Bonus</span>
                        <span className="text-[#c99df2]">+{preview.arcanaBonus}</span>
                      </div>
                    )}
                    {(preview.carryBonus ?? 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275]">Carry Bonus</span>
                        <span className="text-[#f2cf78]">+{preview.carryBonus} lbs</span>
                      </div>
                    )}
                    {(preview.speedBonus ?? 0) !== 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275]">Mobility Delta</span>
                        <span className={(preview.speedBonus ?? 0) > 0 ? 'text-[#86e09c]' : 'text-[#f09d51]'}>
                          {(preview.speedBonus ?? 0) > 0 ? `+${preview.speedBonus}` : preview.speedBonus} Spd
                        </span>
                      </div>
                    )}
                    {(preview.stealthBonus ?? 0) !== 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#a89275]">Stealth Delta</span>
                        <span className={(preview.stealthBonus ?? 0) > 0 ? 'text-[#78d4c8]' : 'text-[#f09d51]'}>
                          {(preview.stealthBonus ?? 0) > 0 ? `+${preview.stealthBonus}` : preview.stealthBonus}
                        </span>
                      </div>
                    )}
                  </>
                )}

                {activeTemplate.category === 'weapon' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Attack Damage</span>
                      <span className="text-[#f5ead4] font-semibold">{preview.damage} DMG</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Est. DPS</span>
                      <span className="text-[#f2cf78]">
                        {((preview.damage ?? 0) * (preview.speed ?? 1)).toFixed(1)}/s
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Swing Speed</span>
                      <span className="text-[#f5ead4]">{preview.speed}/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Reach · Grip</span>
                      <span className="text-[#e6d5b8]">
                        {preview.range}px · {activeTemplate.twoHanded ? '2-Handed' : '1-Handed'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Stealth Crit</span>
                      <span className="text-[#f2cf78]">{preview.critMultiplier}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Stamina / Swing</span>
                      <span className="text-[#cbb692]">{preview.staminaCost}</span>
                    </div>
                  </>
                )}

                {activeTemplate.category === 'shield' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Block Mitigation</span>
                      <span className="text-[#f5ead4] font-semibold">
                        {Math.round((preview.blockMitigation ?? 0.5) * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Armor Bonus</span>
                      <span className="text-[#86e09c] font-semibold">+{preview.armorBonus} Def</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a89275]">Parry Window</span>
                      <span className="text-[#f2cf78]">{preview.parryWindow}s</span>
                    </div>
                  </>
                )}

                <PixelFiligreeRule tone="iron" />

                <div className="flex justify-between">
                  <span className="text-[#a89275] inline-flex items-center gap-1">
                    <Scale className="w-3 h-3" /> Total Weight
                  </span>
                  <span className="text-[#f5ead4]">{preview.weight} lbs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Durability</span>
                  <span className="text-[#d9ceb8]">{preview.durability} / {preview.durability}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#a89275]">Appraised Value</span>
                  <CoinAmount copper={preview.valueGold} />
                </div>
              </div>

              {/* Combined Material Requirements */}
              <div className="rpg-inset p-3 text-xs font-mono-tabular space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider font-display text-[#9d8868]">
                  Total Materials Consumed
                </div>
                {preview.requiredTotals.map((req) => {
                  const have = countOf(req.id);
                  const ok = have >= req.count;
                  return (
                    <div key={req.id} className="flex items-center justify-between gap-2">
                      <span className="text-[#e6d5b8] truncate">{req.name}</span>
                      <span className={ok ? 'text-[#86e09c] shrink-0' : 'text-[#f07668] font-semibold shrink-0'}>
                        {have}/{req.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Forge Action Footer */}
            <div className="space-y-2.5 pt-2 border-t border-[#4a3925]">
              {activeForge && (() => {
                const pct = Math.min(100, Math.max(0, ((activeForge.now - activeForge.startedAt) / activeForge.durationMs) * 100));
                const rem = Math.max(0, (activeForge.durationMs - (activeForge.now - activeForge.startedAt)) / 1000).toFixed(1);
                return (
                  <div className="rpg-inset p-2.5 space-y-1.5 border border-[#b89152]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display font-semibold text-[#f5e7c6] flex items-center gap-1.5 truncate">
                        <Hammer className="w-3.5 h-3.5 text-[#f0cf7b] animate-bounce shrink-0" />
                        <span className="truncate">{activeForge.label}</span>
                      </span>
                      <div className="flex items-center gap-2 font-mono-tabular shrink-0">
                        <span className="text-[#f0cf7b]">{rem}s</span>
                        <button
                          type="button"
                          onClick={() => setActiveForge(null)}
                          className="text-[11px] text-[#ea867e] hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                    <div className="h-2.5 bg-[#0e0a07] border border-[#4a3925] overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-75"
                        style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #b85d19 0%, #f5cf6e 100%)' }}
                      />
                    </div>
                  </div>
                );
              })()}

              <label className="flex items-center gap-2 text-xs text-[#cbb692] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={equipNow}
                  onChange={(e) => setEquipNow(e.target.checked)}
                  className="accent-[#c99e56] cursor-pointer"
                />
                <span>Equip immediately after forging</span>
              </label>

              <button
                type="button"
                disabled={!canForge || Boolean(activeForge)}
                onClick={handleForgeClick}
                className="rpg-btn-gold w-full py-2.5 px-4 text-xs font-display tracking-wide whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {activeForge
                  ? 'Working at the Anvil...'
                  : canForge
                    ? `Forge ${activeTemplate.name} (${activeTemplate.category === 'armor' ? '3.4s' : '2.8s'})`
                    : `Need ${Math.max(1, missingTotals[0].count - countOf(missingTotals[0].id))} more ${missingTotals[0].name}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
