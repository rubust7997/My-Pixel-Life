import { useEffect, useRef, useState } from 'react';
import { BookOpen, Cookie, Heart, Sparkles, Trophy, X } from 'lucide-react';
import { FamilyChild } from '../types/game';
import { ChildCareActionId, getChildStageLabel } from '../engine/npcRelations';
import { PaperDollPortrait } from './PixelCanvasIcon';
import { PixelCornerRivets } from './MedievalChrome';

interface ChildCareModalProps {
  child: FamilyChild;
  playerName: string;
  onCareAction: (
    childId: string,
    action: ChildCareActionId
  ) => {
    reply: string;
    affectionDelta: number;
    playfulnessDelta: number;
    mood: string;
    xpBonus: number;
  } | null;
  onClose: () => void;
}

const CARE_BUTTONS: Array<{
  id: ChildCareActionId;
  label: string;
  durationMs: number;
  verb: string;
  icon: typeof Heart;
  cls: string;
}> = [
  { id: 'feed', label: 'Feed Warm Snack', durationMs: 1450, verb: 'Feeding', icon: Cookie, cls: 'rpg-btn-gold' },
  { id: 'play', label: 'Play Together', durationMs: 1550, verb: 'Playing with', icon: Sparkles, cls: 'rpg-btn-emerald' },
  { id: 'tell_story', label: 'Tell Adventure Story', durationMs: 1850, verb: 'Telling tale to', icon: BookOpen, cls: 'rpg-btn text-[#efe5d1]' },
  { id: 'praise', label: 'Praise & Encourage', durationMs: 1200, verb: 'Encouraging', icon: Heart, cls: 'rpg-btn text-[#f7b2d9] border-[#8a4f6c]' },
  { id: 'teach_craft', label: 'Teach Hearth Craft', durationMs: 2000, verb: 'Tutoring', icon: Trophy, cls: 'rpg-btn text-[#a8d4ff] border-[#4a7ba8]' },
];

export function ChildCareModal({ child, playerName, onCareAction, onClose }: ChildCareModalProps) {
  const isBaby = child.stage === 'baby' || (child.stage as string) === 'infant';
  const [log, setLog] = useState<Array<{ text: string; mood: string; xp: number }>>([
    {
      text: isBaby
        ? `*${child.name} coos softly from a woven oak cradle beside ${child.parentNpcName}'s hearth.*`
        : `"Hi ${playerName}! Look what ${child.parentNpcName} and I practiced while you were out!"`,
      mood: 'Cheerful',
      xp: 0,
    },
  ]);
  const [pendingCare, setPendingCare] = useState<{
    action: ChildCareActionId;
    label: string;
    durationMs: number;
    startedAt: number;
    now: number;
  } | null>(null);

  const stageLabel = getChildStageLabel(child.stage);

  const pendingCareRef = useRef(pendingCare);
  pendingCareRef.current = pendingCare;
  const onCareActionRef = useRef(onCareAction);
  onCareActionRef.current = onCareAction;

  const pendingCareKey = pendingCare ? `${pendingCare.action}:${pendingCare.startedAt}` : null;
  useEffect(() => {
    if (!pendingCareKey) return;
    let finished = false;
    const id = window.setInterval(() => {
      const task = pendingCareRef.current;
      if (!task || finished) {
        window.clearInterval(id);
        return;
      }
      const now = Date.now();
      if (now - task.startedAt >= task.durationMs) {
        finished = true;
        window.clearInterval(id);
        setPendingCare(null);
        const res = onCareActionRef.current(child.id, task.action);
        if (res) {
          setLog((prev) => [...prev.slice(-5), { text: res.reply, mood: res.mood, xp: res.xpBonus }]);
        }
      } else {
        setPendingCare((prev) => (prev ? { ...prev, now } : null));
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [pendingCareKey, child.id]);

  const handleAction = (btn: (typeof CARE_BUTTONS)[number]) => {
    if (pendingCare) return;
    const now = Date.now();
    setPendingCare({
      action: btn.id,
      label: `${btn.verb} ${child.name}...`,
      durationMs: btn.durationMs,
      startedAt: now,
      now,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-lg w-full p-5 space-y-4">
        <PixelCornerRivets size={8} />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#4a3925] pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
              <PaperDollPortrait
                id={child.id}
                name={child.name}
                spriteKey="villager"
                race={child.race}
                gender={child.gender}
                occupation={child.stage === 'teen' || child.stage === 'adult' ? 'villager' : undefined}
                size={38}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f6ecd7] truncate">{child.name}</h2>
              <p className="text-xs text-[#bfa989] truncate">
                <span className="text-[#f0cf7b] font-semibold">{stageLabel}</span>
                <span aria-hidden="true"> · </span>
                <span className="capitalize">{child.race}</span>
                <span aria-hidden="true"> · </span>
                <span>{child.personality}</span>
              </p>
              <p className="text-[11px] text-[#9e8969] truncate">
                Parents: {playerName} &amp; {child.parentNpcName} · Skill: {child.learnedSkill}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer shrink-0"
            aria-label="Close child modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Affection & Playfulness Meters */}
        <div className="grid grid-cols-2 gap-3 rpg-inset p-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-[#f7b2d9] font-semibold">Affection</span>
              <span className="text-[#f6ecd7]">{child.affection}/100</span>
            </div>
            <div className="h-2.5 bg-[#120e0b] border border-[#4a3925]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.max(4, child.affection)}%`,
                  background: 'linear-gradient(90deg, #a83c63 0%, #f08ab0 100%)',
                }}
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-[#86d496] font-semibold">Playfulness</span>
              <span className="text-[#f6ecd7]">{child.playfulness}/100</span>
            </div>
            <div className="h-2.5 bg-[#120e0b] border border-[#4a3925]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${Math.max(4, child.playfulness)}%`,
                  background: 'linear-gradient(90deg, #2d7a47 0%, #7be09c 100%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Interaction Log */}
        <div className="rpg-inset p-3 max-h-44 overflow-y-auto space-y-2">
          {log.map((entry, idx) => (
            <div key={idx} className="text-xs leading-relaxed text-[#e5d8bf]">
              <span className="font-semibold text-[#f0cf7b]">{child.name}</span>
              <span className="text-[#9e8969]"> · {entry.mood}</span>
              {entry.xp > 0 && (
                <span className="text-[#86d496] font-mono-tabular"> (+{entry.xp} XP)</span>
              )}
              <div className="mt-0.5 text-[#f6ecd7]">{entry.text}</div>
            </div>
          ))}
        </div>

        {pendingCare && (() => {
          const pct = Math.min(100, Math.max(0, ((pendingCare.now - pendingCare.startedAt) / pendingCare.durationMs) * 100));
          const rem = Math.max(0, (pendingCare.durationMs - (pendingCare.now - pendingCare.startedAt)) / 1000).toFixed(1);
          return (
            <div className="rpg-inset p-2.5 space-y-1.5 border border-[#78435b]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#f7b2d9] font-semibold flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 animate-pulse" />
                  {pendingCare.label}
                </span>
                <div className="flex items-center gap-2 font-mono-tabular">
                  <span className="text-[#f0cf7b]">{rem}s</span>
                  <button
                    type="button"
                    onClick={() => setPendingCare(null)}
                    className="text-[11px] text-[#ea867e] hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <div className="h-2 bg-[#120e0b] border border-[#4a3925] overflow-hidden">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #a83c63 0%, #f7b2d9 100%)' }}
                />
              </div>
            </div>
          );
        })()}

        {/* Parenting Actions */}
        <div className="flex flex-wrap gap-2">
          {CARE_BUTTONS.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                disabled={Boolean(pendingCare)}
                onClick={() => handleAction(btn)}
                className={`${btn.cls} px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Icon className="w-3.5 h-3.5" />
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
