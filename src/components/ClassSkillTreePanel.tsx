import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Crown,
  Flame,
  GripVertical,
  Lock,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CharacterSave,
  ClassSkillId,
  DetectedClass,
  HotbarSlot,
  SpecializationId,
} from '../types/game';
import {
  aggregateClassTalentBonuses,
  ALL_SPECIALIZATION_IDS,
  CLASS_SKILL_BY_ID,
  CLASS_SKILL_TREES,
  ClassSkillNodeDef,
  getAvailableTalentPoints,
  getNextTalentMilestone,
  getSkillCooldownForRank,
  getSkillResourceCost,
  getSpecIdForBaseClass,
  getSpentTalentPoints,
  getTalentLearnStatus,
  getTalentRank,
  getTalentRespecCost,
  getTotalEarnedTalentPoints,
  MAX_CHARACTER_LEVEL,
  MAX_TREE_POINTS,
  resolveSpecializationId,
  SPECIALIZATION_UNLOCK_LEVEL,
  summarizePassiveBonuses,
  TALENT_TIER_THRESHOLDS,
} from '../engine/classSkillTrees';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { HOTBAR_DRAG_MIME } from './WowBagSystem';

interface ClassSkillTreePanelProps {
  character: CharacterSave;
  detectedClass: DetectedClass;
  canSpecialize: boolean;
  onLearnTalent?: (skillId: ClassSkillId) => { ok: boolean; reason?: string; newRank?: number };
  onRespecTalents?: () => { ok: boolean; reason?: string; cost?: number; refunded?: number };
  onAssignHotbar: (slotIdx: number, slot: HotbarSlot) => void;
  onChooseSpecialization: (specTitle: string, chosenClass: DetectedClass) => void;
  classSkillCooldowns?: Record<string, number>;
}

const ROW_HEIGHT = 104;
const GRID_HEIGHT = ROW_HEIGHT * 4;
const TIER_ROMAN = ['I', 'II', 'III', 'IV'] as const;

function getColPercent(col: number): number {
  return col * (100 / 3) + 100 / 6;
}

export function ClassSkillTreePanel({
  character,
  detectedClass,
  canSpecialize,
  onLearnTalent,
  onRespecTalents,
  onAssignHotbar,
  onChooseSpecialization,
  classSkillCooldowns,
}: ClassSkillTreePanelProps) {
  const playerSpecId = resolveSpecializationId(character.specializedClass);
  const recommendedSpecId = getSpecIdForBaseClass(detectedClass);

  const [viewedSpecId, setViewedSpecId] = useState<SpecializationId>(
    playerSpecId ?? recommendedSpecId
  );
  const [confirmRespec, setConfirmRespec] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  // Snap to player's newly ascended specialization once they choose it.
  useEffect(() => {
    if (playerSpecId) {
      setViewedSpecId(playerSpecId);
    }
  }, [playerSpecId]);

  const tree = CLASS_SKILL_TREES[viewedSpecId];
  const isOwnTree = playerSpecId === viewedSpecId;

  const [selectedSkillId, setSelectedSkillId] = useState<ClassSkillId>(
    () => tree.nodes.find((n) => n.kind === 'active' && n.row === 0)?.id ?? tree.nodes[0].id
  );

  // Keep selected node belonging to the currently viewed tree.
  useEffect(() => {
    const belongs = tree.nodes.some((n) => n.id === selectedSkillId);
    if (!belongs) {
      const preferred =
        tree.nodes.find((n) => n.kind === 'active' && n.row === 0) ?? tree.nodes[0];
      setSelectedSkillId(preferred.id);
    }
    setConfirmRespec(false);
  }, [tree, selectedSkillId]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const selectedNode: ClassSkillNodeDef =
    CLASS_SKILL_BY_ID[selectedSkillId] &&
    CLASS_SKILL_BY_ID[selectedSkillId].specId === viewedSpecId
      ? CLASS_SKILL_BY_ID[selectedSkillId]
      : tree.nodes[0];

  const spentPoints = useMemo(
    () => (isOwnTree ? getSpentTalentPoints(character, viewedSpecId) : 0),
    [character.classTalents, isOwnTree, viewedSpecId]
  );
  const earnedPoints = useMemo(
    () => getTotalEarnedTalentPoints(character.stats.level, Boolean(playerSpecId)),
    [character.stats.level, playerSpecId]
  );
  const availablePoints = useMemo(
    () => getAvailableTalentPoints(character),
    [character.stats.level, character.specializedClass, character.classTalents]
  );
  const respecCost = getTalentRespecCost(character.talentRespecCount ?? 0);
  const nextMilestone = getNextTalentMilestone(character.stats.level);

  const playerBonuses = useMemo(
    () => aggregateClassTalentBonuses(character),
    [character.specializedClass, character.classTalents]
  );
  const passiveSummaryLines = useMemo(
    () => (isOwnTree ? summarizePassiveBonuses(playerBonuses) : []),
    [isOwnTree, playerBonuses]
  );

  const selectedRank = isOwnTree ? getTalentRank(character, selectedNode.id) : 0;
  const learnStatus = useMemo(
    () => getTalentLearnStatus(character, selectedNode.id),
    [character.stats.level, character.specializedClass, character.classTalents, selectedNode.id]
  );

  const selectedCooldown =
    selectedNode.kind === 'active'
      ? getSkillCooldownForRank(selectedNode, Math.max(1, selectedRank))
      : 0;
  const nextRankCooldown =
    selectedNode.kind === 'active' && selectedRank > 0 && selectedRank < selectedNode.maxRank
      ? getSkillCooldownForRank(selectedNode, selectedRank + 1)
      : 0;
  const liveCooldownRemaining =
    isOwnTree && selectedNode.kind === 'active'
      ? Math.max(0, classSkillCooldowns?.[selectedNode.id] ?? 0)
      : 0;
  const selectedResourceCost =
    selectedNode.kind === 'active'
      ? getSkillResourceCost(selectedNode, isOwnTree ? playerBonuses : undefined)
      : 0;

  const boundHotbarIndices = useMemo(() => {
    const out: number[] = [];
    if (selectedNode.kind !== 'active') return out;
    character.hotbar.forEach((slot, idx) => {
      if (slot && slot.kind === 'class_skill' && slot.skillId === selectedNode.id) {
        out.push(idx);
      }
    });
    return out;
  }, [character.hotbar, selectedNode.id, selectedNode.kind]);

  const handleAttemptLearn = (skillId: ClassSkillId) => {
    if (!onLearnTalent) return;
    const result = onLearnTalent(skillId);
    const nodeName = CLASS_SKILL_BY_ID[skillId]?.name ?? 'Talent';
    if (result.ok) {
      setConfirmRespec(false);
      setFeedback({
        text: `Learned ${nodeName} (Rank ${result.newRank ?? 1}).`,
        tone: 'ok',
      });
    } else if (result.reason) {
      setFeedback({ text: result.reason, tone: 'warn' });
    }
  };

  const handleConfirmRespec = () => {
    if (!onRespecTalents) return;
    const res = onRespecTalents();
    setConfirmRespec(false);
    if (res.ok) {
      setFeedback({
        text: `Unlearned all talents. Refunded ${res.refunded ?? 0} Talent Points.`,
        tone: 'ok',
      });
    } else if (res.reason) {
      setFeedback({ text: res.reason, tone: 'warn' });
    }
  };

  const nextTpText = useMemo(() => {
    if (character.stats.level < SPECIALIZATION_UNLOCK_LEVEL) {
      return `Unlocks Lv.${SPECIALIZATION_UNLOCK_LEVEL} (+2 TP)`;
    }
    if (!playerSpecId) {
      return `Ascend now for +2 TP`;
    }
    if (earnedPoints >= MAX_TREE_POINTS) {
      return `All ${MAX_TREE_POINTS} TP earned`;
    }
    if (character.stats.level >= MAX_CHARACTER_LEVEL) {
      return `Max Lv.${MAX_CHARACTER_LEVEL}`;
    }
    const nextLv = character.stats.level + 1;
    const bonusAtNext = nextLv === 15 || nextLv === 20 || nextLv === 25;
    return bonusAtNext ? `Next: +2 TP at Lv.${nextLv}` : `Next: +1 TP at Lv.${nextLv}`;
  }, [character.stats.level, earnedPoints, playerSpecId]);

  const nodeByPos = useMemo(() => {
    const map = new Map<string, ClassSkillNodeDef>();
    for (const n of tree.nodes) {
      map.set(`${n.row}:${n.col}`, n);
    }
    return map;
  }, [tree.nodes]);

  return (
    <div className="space-y-3">
      {/* Class Tree Selector Strip (Preview all 6 classes anytime) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ALL_SPECIALIZATION_IDS.map((specId) => {
          const def = CLASS_SKILL_TREES[specId];
          const active = specId === viewedSpecId;
          const isPlayerSpec = specId === playerSpecId;
          const isRecommended = !playerSpecId && specId === recommendedSpecId;
          const sigNode =
            def.nodes.find((n) => n.isCapstone) ??
            def.nodes.find((n) => n.kind === 'active') ??
            def.nodes[0];

          return (
            <button
              key={specId}
              type="button"
              onClick={() => setViewedSpecId(specId)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#2b1f13] text-[#f7e7c1]'
                  : 'bg-[#120d09] border-[#33271a] text-[#a99476] hover:text-[#e8d9be] hover:border-[#5e472c]'
              }`}
              style={
                active
                  ? {
                      borderColor: def.accentColor,
                      boxShadow: `inset 0 0 0 1px ${def.glowColor}`,
                    }
                  : undefined
              }
            >
              <PixelCanvasIcon grid={sigNode.sprite} size={18} />
              <span className="truncate max-w-[138px]">{def.title}</span>
              {isPlayerSpec && (
                <span
                  className="text-[9px] font-mono-tabular uppercase tracking-wide px-1 py-0.2 bg-[#162d1c] border border-[#4da362] text-[#8fe8a5]"
                  title="Your active specialization"
                >
                  Yours
                </span>
              )}
              {isRecommended && (
                <span className="text-[9px] font-mono-tabular text-[#f2cf78]">Match</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tree Header Banner */}
      <div
        className="rpg-inset px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-3"
        style={{
          borderColor: isOwnTree ? tree.accentColor : '#453522',
          background: `radial-gradient(ellipse at 12% 50%, ${tree.bgTint}, rgba(13, 10, 7, 0.92) 70%)`,
        }}
      >
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className="font-display text-base font-bold tracking-wide"
              style={{ color: tree.accentColor }}
            >
              {tree.title}
            </h3>
            <span className="text-[11px] text-[#cbb692]">{tree.role}</span>
            <span className="text-[#594731]">·</span>
            <span className="text-[10px] font-mono-tabular text-[#9f8968] uppercase tracking-wider">
              {tree.archetypeTag}
            </span>
          </div>
          <p className="text-[11px] text-[#bda887] max-w-2xl leading-snug">{tree.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isOwnTree ? (
            <>
              <div className="bg-[#0d0a07]/90 border border-[#3a2c1d] px-2.5 py-1.5 text-right">
                <div className="text-[10px] text-[#9d8868] uppercase tracking-wider font-display">
                  Tree Mastery
                </div>
                <div className="text-xs font-mono-tabular font-bold text-[#f2cf78]">
                  {spentPoints} / {MAX_TREE_POINTS} pts
                </div>
              </div>
              <div
                className={`px-2.5 py-1.5 text-right border ${
                  availablePoints > 0
                    ? 'bg-[#122617] border-[#5cc476]'
                    : 'bg-[#0d0a07]/90 border-[#3a2c1d]'
                }`}
              >
                <div className="text-[10px] text-[#a3bdab] uppercase tracking-wider font-display">
                  Talent Points
                </div>
                <div
                  className={`text-xs font-mono-tabular font-bold ${
                    availablePoints > 0 ? 'text-[#94f0a8]' : 'text-[#c9b494]'
                  }`}
                >
                  {availablePoints} Available
                </div>
              </div>
            </>
          ) : canSpecialize ? (
            <button
              type="button"
              onClick={() => {
                onChooseSpecialization(tree.title, tree.baseClass);
                setFeedback({
                  text: `Ascended as ${tree.title}! +2 Talent Points unlocked.`,
                  tone: 'ok',
                });
              }}
              className="rpg-btn-gold px-3.5 py-2 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              Ascend as {tree.title} (+2 TP)
            </button>
          ) : (
            <div className="bg-[#0e0b08] border border-[#423322] px-2.5 py-1.5 text-[11px] text-[#bfa989] inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#a08456]" />
              <span>
                {playerSpecId
                  ? 'Preview Only (Different Class)'
                  : `Preview · Unlocks at Lv.${SPECIALIZATION_UNLOCK_LEVEL}`}
              </span>
            </div>
          )}

          <div className="bg-[#0d0a07]/90 border border-[#33271a] px-2.5 py-1.5 text-right text-[10px] font-mono-tabular text-[#b8a280]">
            <div className="text-[#f0dec0] font-semibold">
              Lv.{character.stats.level} / {MAX_CHARACTER_LEVEL}
            </div>
            <div>{nextTpText}</div>
            {nextMilestone !== null && earnedPoints < MAX_TREE_POINTS && (
              <div className="text-[#d6b267]">Bonus +1 TP at Lv.{nextMilestone}</div>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: 4-Tier x 3-Col WoW Tree (Left) + Skill Inspector & Respec (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Interactive Talent Tree */}
        <div
          className="lg:col-span-7 rpg-inset p-3.5 space-y-2.5 relative overflow-hidden"
          style={{
            background: `radial-gradient(circle at 50% 24%, ${tree.bgTint}, #0d0a07 78%)`,
          }}
        >
          <div className="flex items-center justify-between text-[11px] pb-1 border-b border-[#2e2317]">
            <span className="font-display font-semibold text-[#f0dec0] tracking-wide">
              4-Tier Class Skill Tree
            </span>
            <span className="text-[10px] text-[#9f8968] font-mono-tabular">
              {tree.nodes.filter((n) => n.kind === 'active').length} Active ·{' '}
              {tree.nodes.filter((n) => n.kind === 'passive').length} Passive ·{' '}
              {MAX_TREE_POINTS} Max Ranks
            </span>
          </div>

          <div className="flex items-stretch gap-2">
            {/* Left Tier Requirement Column */}
            <div
              className="w-16 sm:w-20 shrink-0 grid grid-rows-4 text-right pr-2 border-r border-[#2b2116]"
              style={{ height: `${GRID_HEIGHT}px` }}
            >
              {TALENT_TIER_THRESHOLDS.map((req, rowIdx) => {
                const tierUnlocked = isOwnTree && spentPoints >= req;
                return (
                  <div
                    key={rowIdx}
                    className="flex flex-col justify-center"
                    style={{ height: `${ROW_HEIGHT}px` }}
                  >
                    <span
                      className={`font-display text-[11px] font-bold tracking-wider ${
                        tierUnlocked ? 'text-[#f2cf78]' : 'text-[#87745b]'
                      }`}
                    >
                      Tier {TIER_ROMAN[rowIdx]}
                    </span>
                    <span
                      className={`text-[10px] font-mono-tabular ${
                        tierUnlocked ? 'text-[#84df9a]' : 'text-[#6c5b46]'
                      }`}
                    >
                      {req === 0 ? 'Base' : `${req}+ pts`}
                    </span>
                    {rowIdx === 3 && (
                      <span className="text-[9px] font-display text-[#d8b05f] uppercase tracking-wider">
                        Ultimate
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 4x3 Talent Node Field with Crisp SVG Prerequisite Lines */}
            <div className="relative flex-1 min-w-0" style={{ height: `${GRID_HEIGHT}px` }}>
              {/* Subtle Tier Divider Lines */}
              {[1, 2, 3].map((r) => (
                <div
                  key={r}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#2c2116]/70"
                  style={{ top: `${r * ROW_HEIGHT}px` }}
                />
              ))}

              {/* SVG Connector Overlay */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
              >
                {tree.nodes.map((node) => {
                  if (!node.prereqId) return null;
                  const parent = CLASS_SKILL_BY_ID[node.prereqId];
                  if (!parent || parent.specId !== viewedSpecId) return null;

                  const parentRank = isOwnTree ? getTalentRank(character, parent.id) : 0;
                  const childRank = isOwnTree ? getTalentRank(character, node.id) : 0;
                  const tierReady = isOwnTree && spentPoints >= node.reqPointsInTree;

                  const strokeColor =
                    childRank > 0
                      ? '#f2cf78'
                      : parentRank > 0 && tierReady
                        ? '#6fd98a'
                        : parentRank > 0
                          ? '#a88342'
                          : '#473826';
                  const strokeWidth = childRank > 0 ? 3 : parentRank > 0 ? 2.5 : 2;

                  const x1Pct = `${getColPercent(parent.col)}%`;
                  const x2Pct = `${getColPercent(node.col)}%`;
                  const parentHalf = parent.isCapstone ? 31 : 28;
                  const childHalf = node.isCapstone ? 31 : 28;
                  const y1 = parent.row * ROW_HEIGHT + ROW_HEIGHT / 2 + parentHalf - 6;
                  const y2 = node.row * ROW_HEIGHT + ROW_HEIGHT / 2 - childHalf - 6;

                  if (parent.col === node.col) {
                    return (
                      <g key={`${parent.id}->${node.id}`}>
                        <line
                          x1={x1Pct}
                          y1={y1}
                          x2={x2Pct}
                          y2={y2}
                          stroke="#090705"
                          strokeWidth={strokeWidth + 3}
                        />
                        <line
                          x1={x1Pct}
                          y1={y1}
                          x2={x2Pct}
                          y2={y2}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={childRank > 0 || parentRank > 0 ? undefined : '4 3'}
                        />
                      </g>
                    );
                  }

                  const midY = (y1 + y2) / 2;
                  return (
                    <g key={`${parent.id}->${node.id}`}>
                      <line x1={x1Pct} y1={y1} x2={x1Pct} y2={midY} stroke="#090705" strokeWidth={strokeWidth + 3} />
                      <line x1={x1Pct} y1={midY} x2={x2Pct} y2={midY} stroke="#090705" strokeWidth={strokeWidth + 3} />
                      <line x1={x2Pct} y1={midY} x2={x2Pct} y2={y2} stroke="#090705" strokeWidth={strokeWidth + 3} />
                      <line x1={x1Pct} y1={y1} x2={x1Pct} y2={midY} stroke={strokeColor} strokeWidth={strokeWidth} />
                      <line x1={x1Pct} y1={midY} x2={x2Pct} y2={midY} stroke={strokeColor} strokeWidth={strokeWidth} />
                      <line x1={x2Pct} y1={midY} x2={x2Pct} y2={y2} stroke={strokeColor} strokeWidth={strokeWidth} />
                    </g>
                  );
                })}
              </svg>

              {/* 4x3 Node Grid */}
              <div
                className="relative z-10 grid grid-cols-3 grid-rows-4 w-full h-full"
                style={{ height: `${GRID_HEIGHT}px` }}
              >
                {[0, 1, 2, 3].map((row) =>
                  [0, 1, 2].map((col) => {
                    const node = nodeByPos.get(`${row}:${col}`);
                    if (!node) {
                      return <div key={`${row}:${col}`} className="w-full h-full" />;
                    }

                    const rank = isOwnTree ? getTalentRank(character, node.id) : 0;
                    const maxed = rank >= node.maxRank;
                    const status = getTalentLearnStatus(character, node.id);
                    const canLearnNow = isOwnTree && status.ok;
                    const tierMet = isOwnTree && spentPoints >= node.reqPointsInTree;
                    const prereqMet =
                      !node.prereqId || (isOwnTree && getTalentRank(character, node.prereqId) >= 1);
                    const unlocked = isOwnTree && tierMet && prereqMet;
                    const isSelected = selectedNode.id === node.id;
                    const isDraggable = isOwnTree && node.kind === 'active' && rank >= 1;
                    const isBound =
                      isOwnTree &&
                      node.kind === 'active' &&
                      character.hotbar.some(
                        (sl) => sl && sl.kind === 'class_skill' && sl.skillId === node.id
                      );

                    const borderColor = maxed
                      ? '#f2cf78'
                      : rank > 0 || canLearnNow
                        ? '#67d984'
                        : unlocked
                          ? '#8c724d'
                          : '#3a2d1e';

                    const arrowColor =
                      rank > 0
                        ? '#f2cf78'
                        : prereqMet && tierMet
                          ? '#6fd98a'
                          : '#52412c';

                    return (
                      <div
                        key={node.id}
                        className="flex flex-col items-center justify-center relative"
                        style={{ height: `${ROW_HEIGHT}px` }}
                      >
                        {/* Crisp downward arrowhead above prerequisite child */}
                        {node.prereqId && (
                          <div
                            aria-hidden="true"
                            className="w-0 h-0 mb-0.5"
                            style={{
                              borderLeft: '5px solid transparent',
                              borderRight: '5px solid transparent',
                              borderTop: `6px solid ${arrowColor}`,
                            }}
                          />
                        )}

                        <button
                          type="button"
                          draggable={isDraggable}
                          onDragStart={(e) => {
                            if (!isDraggable) return;
                            const payload: HotbarSlot = { kind: 'class_skill', skillId: node.id };
                            e.dataTransfer.setData(HOTBAR_DRAG_MIME, JSON.stringify(payload));
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          onClick={(e) => {
                            setSelectedSkillId(node.id);
                            if (e.shiftKey && canLearnNow) {
                              handleAttemptLearn(node.id);
                            }
                          }}
                          onDoubleClick={() => {
                            setSelectedSkillId(node.id);
                            if (canLearnNow) {
                              handleAttemptLearn(node.id);
                            }
                          }}
                          title={
                            isDraggable
                              ? `${node.name} (${rank}/${node.maxRank}) — Active skill. Drag to hotbar 1–9 or double-click to upgrade.`
                              : canLearnNow
                                ? `${node.name} (${rank}/${node.maxRank}) — Click to inspect, Shift-click or double-click to learn.`
                                : `${node.name} — ${node.tagline}`
                          }
                          className={`relative flex items-center justify-center transition-transform cursor-pointer ${
                            node.isCapstone ? 'w-[62px] h-[62px]' : 'w-[56px] h-[56px]'
                          } ${isSelected ? 'scale-105' : 'hover:scale-[1.03]'}`}
                          style={{
                            background:
                              maxed
                                ? 'linear-gradient(180deg, #3b2a14 0%, #1d140a 100%)'
                                : rank > 0
                                  ? 'linear-gradient(180deg, #1a2d1e 0%, #0f1911 100%)'
                                  : 'linear-gradient(180deg, #1b1510 0%, #0d0a07 100%)',
                            border: `${node.isCapstone ? 2 : 2}px solid ${borderColor}`,
                            boxShadow: isSelected
                              ? `0 0 0 2px ${tree.accentColor}, 0 0 14px ${tree.glowColor}`
                              : maxed
                                ? '0 0 10px rgba(242, 207, 120, 0.35)'
                                : canLearnNow
                                  ? '0 0 8px rgba(103, 217, 132, 0.25)'
                                  : 'inset 0 2px 6px rgba(0,0,0,0.65)',
                          }}
                        >
                          {/* Ornate Inner Rim for Capstone Ultimate */}
                          {node.isCapstone && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-[2px] border border-[#d6ab5e]/45"
                            />
                          )}

                          <div
                            className={`transition-all ${
                              !isOwnTree
                                ? 'opacity-90'
                                : rank > 0 || canLearnNow
                                  ? 'opacity-100'
                                  : unlocked
                                    ? 'opacity-80 saturate-75'
                                    : 'grayscale brightness-75 opacity-55'
                            }`}
                          >
                            <PixelCanvasIcon
                              grid={node.sprite}
                              size={node.isCapstone ? 44 : 40}
                            />
                          </div>

                          {/* Active tag */}
                          {node.kind === 'active' && (
                            <span
                              className={`absolute -top-1.5 -left-1.5 px-1 text-[8px] font-mono-tabular font-bold leading-tight border ${
                                node.isCapstone
                                  ? 'bg-[#3c270f] border-[#f2cf78] text-[#ffe294]'
                                  : 'bg-[#21160c] border-[#9e7738] text-[#f2cf78]'
                              }`}
                            >
                              {node.isCapstone ? 'ULT' : 'ACT'}
                            </span>
                          )}

                          {/* Lock glyph or bound pip */}
                          {isOwnTree && !unlocked && rank === 0 && (
                            <span className="absolute top-0.5 right-0.5 text-[#8a7558] bg-[#0a0806]/85 p-0.5">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          )}
                          {isBound && (
                            <span
                              title="Assigned to Hotbar"
                              className="absolute top-0.5 right-0.5 w-2 h-2 bg-[#7de89a] border border-[#0c1a10]"
                            />
                          )}

                          {/* WoW Rank Counter Badge */}
                          <span
                            className={`absolute -bottom-1.5 -right-1.5 px-1 text-[10px] font-mono-tabular font-bold leading-tight border ${
                              !isOwnTree
                                ? 'bg-[#120e0a] border-[#453523] text-[#cbb692]'
                                : maxed
                                  ? 'bg-[#2e210e] border-[#f2cf78] text-[#ffe18c]'
                                  : rank > 0 || canLearnNow
                                    ? 'bg-[#112416] border-[#67d984] text-[#95f2aa]'
                                    : 'bg-[#110d09] border-[#3d2f20] text-[#8a775f]'
                            }`}
                          >
                            {isOwnTree ? `${rank}/${node.maxRank}` : `0/${node.maxRank}`}
                          </span>
                        </button>

                        <span
                          className={`mt-1.5 text-[10px] font-medium leading-none truncate max-w-[92px] text-center ${
                            isSelected
                              ? 'text-[#f7e7c1] font-semibold'
                              : rank > 0
                                ? 'text-[#e8d9be]'
                                : 'text-[#9d8868]'
                          }`}
                        >
                          {node.shortName}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Compact Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2b2116] text-[10px] text-[#968163]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 border border-[#67d984] bg-[#132919] inline-block" />
                Available / Learned
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 border border-[#f2cf78] bg-[#332410] inline-block" />
                Mastered
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 text-[8px] font-mono-tabular bg-[#21160c] border border-[#9e7738] text-[#f2cf78]">
                  ACT
                </span>
                Hotbar Skill
              </span>
            </div>
            <span>
              {isOwnTree
                ? 'Shift-click or double-click to learn · Drag active skills to hotbar'
                : 'Click any talent node to inspect full rank scaling'}
            </span>
          </div>
        </div>

        {/* RIGHT: Selected Skill Inspector, Hotbar Bindings & Passive Summary */}
        <div className="lg:col-span-5 space-y-3">
          {/* Inspector Card */}
          <div className="rpg-inset p-3.5 space-y-3">
            <div className="flex items-start gap-3">
              <div
                className="w-16 h-16 shrink-0 flex items-center justify-center border-2"
                style={{
                  borderColor:
                    selectedRank >= selectedNode.maxRank
                      ? '#f2cf78'
                      : selectedRank > 0
                        ? '#67d984'
                        : tree.accentColor,
                  background: 'linear-gradient(180deg, #211912 0%, #0d0a07 100%)',
                }}
              >
                <PixelCanvasIcon grid={selectedNode.sprite} size={48} />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[#f7e7c1] truncate">
                    {selectedNode.name}
                  </h4>
                  <span
                    className={`font-mono-tabular text-xs font-bold shrink-0 ${
                      selectedRank >= selectedNode.maxRank
                        ? 'text-[#f2cf78]'
                        : selectedRank > 0
                          ? 'text-[#84eb9c]'
                          : 'text-[#a89275]'
                    }`}
                  >
                    Rank {isOwnTree ? selectedRank : 0}/{selectedNode.maxRank}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span
                    className={`px-1.5 py-0.5 font-semibold border ${
                      selectedNode.isCapstone
                        ? 'bg-[#36230d] border-[#e6be67] text-[#ffe191]'
                        : selectedNode.kind === 'active'
                          ? 'bg-[#261a0e] border-[#9c763a] text-[#f2cf78]'
                          : 'bg-[#17130e] border-[#423424] text-[#cbb692]'
                    }`}
                  >
                    {selectedNode.isCapstone
                      ? 'Capstone Ultimate'
                      : selectedNode.kind === 'active'
                        ? 'Active Skill'
                        : 'Passive Talent'}
                  </span>
                  <span className="text-[#9f8968] font-mono-tabular">
                    Tier {TIER_ROMAN[selectedNode.row]}
                    {selectedNode.reqPointsInTree > 0
                      ? ` · ${selectedNode.reqPointsInTree}+ pts`
                      : ''}
                  </span>
                </div>

                {/* Resource & Cooldown strip for Active skills */}
                {selectedNode.kind === 'active' && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-tabular pt-0.5">
                    {selectedNode.resource === 'stamina' && selectedResourceCost > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#f2c46d]">
                        <Zap className="w-3 h-3" />
                        {selectedResourceCost} Stamina
                      </span>
                    )}
                    {selectedNode.resource === 'mana' && selectedResourceCost > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#78c8f5]">
                        <Sparkles className="w-3 h-3" />
                        {selectedResourceCost} Mana
                      </span>
                    )}
                    {selectedCooldown > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#cbb692]">
                        <Clock className="w-3 h-3 text-[#9d8868]" />
                        {selectedCooldown}s CD
                        {nextRankCooldown > 0 && nextRankCooldown !== selectedCooldown && (
                          <span className="text-[#86e09c]">→ {nextRankCooldown}s</span>
                        )}
                      </span>
                    )}
                    {liveCooldownRemaining > 0 && (
                      <span className="text-[#f09b63] font-semibold">
                        ({liveCooldownRemaining.toFixed(1)}s left)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Current Rank Description */}
            {isOwnTree && selectedRank > 0 && (
              <div className="bg-[#112115] border border-[#3e7c4d] px-3 py-2 space-y-0.5 text-xs">
                <div className="text-[10px] font-display uppercase tracking-wider text-[#8ce8a2] font-semibold">
                  Current Rank ({selectedRank}/{selectedNode.maxRank})
                </div>
                <p className="text-[#e7f2e9] leading-relaxed">
                  {selectedNode.describeRank(selectedRank)}
                </p>
              </div>
            )}

            {/* Next Rank (or Preview Rank 1..N) Description */}
            {(!isOwnTree || selectedRank < selectedNode.maxRank) && (
              <div className="bg-[#0d0a07] border border-[#3a2c1d] px-3 py-2 space-y-1 text-xs">
                <div className="text-[10px] font-display uppercase tracking-wider text-[#e0bd72] font-semibold">
                  {isOwnTree && selectedRank > 0
                    ? `Next Rank (${selectedRank + 1}/${selectedNode.maxRank})`
                    : `Rank 1 Effect`}
                </div>
                <p className="text-[#dfd0b6] leading-relaxed">
                  {selectedNode.describeRank(isOwnTree ? selectedRank + 1 : 1)}
                </p>
                {selectedNode.maxRank > 1 && (!isOwnTree || selectedRank === 0) && (
                  <p className="text-[11px] text-[#9e8a6b] pt-1 border-t border-[#241b12] leading-snug">
                    <span className="text-[#c9ab6f] font-semibold">
                      Max Rank ({selectedNode.maxRank}):
                    </span>{' '}
                    {selectedNode.describeRank(selectedNode.maxRank)}
                  </p>
                )}
              </div>
            )}

            {/* Lore Line */}
            <p className="text-[11px] italic text-[#9e8969] leading-snug px-0.5">
              “{selectedNode.lore}”
            </p>

            {/* Prerequisite info */}
            {selectedNode.prereqId && (
              <div className="text-[11px] text-[#b09a7a] flex items-center justify-between bg-[#120e0a] border border-[#2c2116] px-2.5 py-1.5">
                <span>Requires Talent:</span>
                <button
                  type="button"
                  onClick={() => setSelectedSkillId(selectedNode.prereqId!)}
                  className={`font-semibold underline underline-offset-2 cursor-pointer ${
                    isOwnTree && getTalentRank(character, selectedNode.prereqId) >= 1
                      ? 'text-[#86e09c]'
                      : 'text-[#e8c378]'
                  }`}
                >
                  {CLASS_SKILL_BY_ID[selectedNode.prereqId]?.name} (1+)
                </button>
              </div>
            )}

            {/* Primary Action Button */}
            {isOwnTree ? (
              learnStatus.ok ? (
                <button
                  type="button"
                  onClick={() => handleAttemptLearn(selectedNode.id)}
                  className="rpg-btn-gold w-full py-2 text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  {selectedRank === 0
                    ? `Learn ${selectedNode.kind === 'active' ? 'Skill' : 'Talent'} (1 TP)`
                    : `Upgrade to Rank ${selectedRank + 1} (1 TP)`}
                </button>
              ) : selectedRank >= selectedNode.maxRank ? (
                <div className="w-full py-2 text-xs font-display font-semibold text-center bg-[#23190c] border border-[#b58b43] text-[#f2cf78] inline-flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  Mastered (Max Rank)
                </div>
              ) : (
                <div className="w-full py-2 px-3 text-[11px] text-center bg-[#120e0a] border border-[#3a2c1d] text-[#a38e70] inline-flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>{learnStatus.reason}</span>
                </div>
              )
            ) : canSpecialize ? (
              <button
                type="button"
                onClick={() => {
                  onChooseSpecialization(tree.title, tree.baseClass);
                  setFeedback({
                    text: `Ascended as ${tree.title}! +2 Talent Points unlocked.`,
                    tone: 'ok',
                  });
                }}
                className="rpg-btn-gold w-full py-2 text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Ascend as {tree.title} to Unlock (+2 TP)
              </button>
            ) : (
              <div className="w-full py-2 px-3 text-[11px] text-center bg-[#120e0a] border border-[#33271a] text-[#8d795d]">
                {playerSpecId
                  ? `You are ascended as ${character.specializedClass}.`
                  : `Reach Level ${SPECIALIZATION_UNLOCK_LEVEL} (currently Lv.${character.stats.level}) to ascend.`}
              </div>
            )}

            {/* Hotbar Binding Strip for Unlocked Active Skills */}
            {isOwnTree && selectedNode.kind === 'active' && selectedRank >= 1 && (
              <div className="pt-2 border-t border-[#2e2317] space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#cbb692] inline-flex items-center gap-1 font-medium">
                    <GripVertical className="w-3 h-3 text-[#9d8868]" />
                    Assign to Hotbar (1–9)
                  </span>
                  {boundHotbarIndices.length > 0 && (
                    <span className="text-[#86e09c] font-mono-tabular">
                      Bound: {boundHotbarIndices.map((i) => `[${i + 1}]`).join(' ')}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {Array.from({ length: 9 }).map((_, idx) => {
                    const isHere = boundHotbarIndices.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          onAssignHotbar(
                            idx,
                            isHere ? null : { kind: 'class_skill', skillId: selectedNode.id }
                          );
                          setFeedback({
                            text: isHere
                              ? `Cleared ${selectedNode.shortName} from slot [${idx + 1}].`
                              : `Bound ${selectedNode.shortName} to hotbar slot [${idx + 1}].`,
                            tone: 'ok',
                          });
                        }}
                        title={
                          isHere
                            ? `Remove from hotbar slot ${idx + 1}`
                            : `Bind ${selectedNode.name} to hotbar slot ${idx + 1}`
                        }
                        className={`py-1 text-[10px] font-mono-tabular font-bold border cursor-pointer transition-colors ${
                          isHere
                            ? 'bg-[#17301e] border-[#67d984] text-[#95f2aa]'
                            : 'rpg-btn text-[#f2d896]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10px] text-[#8d795d]">
                  Select slot &amp; Left-Click to cast, or press the bound key twice for instant cast.
                </div>
              </div>
            )}

            {/* Transient Inline Feedback */}
            {feedback && (
              <div
                className={`px-2.5 py-1.5 text-[11px] border ${
                  feedback.tone === 'ok'
                    ? 'bg-[#122618] border-[#4ca662] text-[#9bf0ad]'
                    : 'bg-[#2a1912] border-[#b05d40] text-[#f5b49b]'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          {/* Active Passive Bonuses & Respec Panel */}
          {isOwnTree && (
            <div className="rpg-inset p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-semibold text-[#f0dec0]">
                  Active Tree Bonuses
                </span>
                <span className="text-[10px] font-mono-tabular text-[#9d8868]">
                  {passiveSummaryLines.length} active
                </span>
              </div>

              {passiveSummaryLines.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5">
                  {passiveSummaryLines.map((line) => (
                    <span
                      key={line}
                      className="px-1.5 py-0.5 text-[10px] font-mono-tabular bg-[#120e0a] border border-[#3b2e1e] text-[#e6d5b8]"
                    >
                      {line}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[#8d795d]">
                  Invest Talent Points into passive nodes to gain permanent class bonuses.
                </p>
              )}

              {/* Unlearn Talents (Respec) with Inline Two-Step Confirm */}
              {onRespecTalents && spentPoints > 0 && (
                <div className="pt-2 border-t border-[#2c2116]">
                  {!confirmRespec ? (
                    <button
                      type="button"
                      onClick={() => setConfirmRespec(true)}
                      className="rpg-btn w-full py-1.5 px-2.5 text-[11px] text-[#e2cba6] hover:text-[#fff0d1] inline-flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="w-3 h-3 text-[#d99d55]" />
                        Unlearn Talents (Refund {spentPoints} TP)
                      </span>
                      <CoinAmount copper={respecCost} className="text-[11px]" />
                    </button>
                  ) : (
                    <div className="bg-[#23150e] border border-[#b5663e] p-2 space-y-1.5">
                      <div className="text-[11px] text-[#f2d6c2] flex items-center justify-between gap-2">
                        <span>Reset all {spentPoints} spent points?</span>
                        <CoinAmount copper={respecCost} className="text-[11px]" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={character.gold < respecCost}
                          onClick={handleConfirmRespec}
                          className={`flex-1 py-1 text-[11px] font-semibold border ${
                            character.gold >= respecCost
                              ? 'bg-[#6b2a1a] border-[#e07d5c] text-[#ffe9df] hover:bg-[#823320] cursor-pointer'
                              : 'bg-[#1a130f] border-[#3d2d23] text-[#7a675a] cursor-not-allowed'
                          }`}
                        >
                          {character.gold >= respecCost ? 'Confirm Reset' : 'Not Enough Coin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRespec(false)}
                          className="rpg-btn px-3 py-1 text-[11px] text-[#cbb692] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
