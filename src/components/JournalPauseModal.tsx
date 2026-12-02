import { X, ScrollText, CheckCircle2, Save, LogOut, PlusCircle } from 'lucide-react';
import { Quest } from '../types/game';
import { CoinAmount } from './CoinAmount';

interface JournalPauseModalProps {
  mode: 'quests' | 'pause';
  quests: Quest[];
  worldName: string;
  seed: number;
  coopRoomCode: string | null;
  onClaimQuest: (questId: string) => void;
  onGenerateOfflineQuest: () => void;
  onSaveGame: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

export function JournalPauseModal({
  mode,
  quests,
  worldName,
  seed,
  coopRoomCode,
  onClaimQuest,
  onGenerateOfflineQuest,
  onSaveGame,
  onReturnTitle,
  onClose,
}: JournalPauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            <ScrollText className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">
                {mode === 'pause' ? 'Bastion Chronicle & Menu' : 'Quest Journal'}
              </h2>
              <p className="text-xs text-[#9fa4b5] font-mono-tabular">
                {worldName} · Seed {seed} {coopRoomCode ? `· Co-op ${coopRoomCode}` : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[#9fa4b5]">Active Quests &amp; Notice Board</span>
          <button
            type="button"
            onClick={onGenerateOfflineQuest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-xs font-medium text-amber-300 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Generate Offline Quest
          </button>
        </div>

        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
          {quests.map((q) => (
            <div key={q.id} className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#f5efe4] flex items-center gap-2">
                  <span>{q.title}</span>
                  {q.claimed && <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Claimed</span>}
                </div>
                <p className="text-xs text-[#9fa4b5] mt-0.5">{q.description}</p>
                <div className="text-[11px] font-mono-tabular text-amber-300 mt-1">
                  Progress: {q.progress}/{q.targetCount} · <CoinAmount copper={q.rewardGold} /> · {q.rewardXp} XP
                  {q.rewardRep ? ` · +${q.rewardRep.amount} ${q.rewardRep.faction.replace('_', ' ')} rep` : ''}
                </div>
              </div>
              {q.completed && !q.claimed && (
                <button
                  type="button"
                  onClick={() => onClaimQuest(q.id)}
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Claim
                </button>
              )}
            </div>
          ))}
        </div>

        {mode === 'pause' && (
          <div className="pt-2 border-t border-[#252b3a] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onSaveGame();
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-[#1d2230] hover:bg-[#272e40] border border-[#343c52] text-xs font-semibold text-[#f5efe4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4 text-amber-400" />
              Save Hero &amp; World
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReturnTitle}
                className="px-4 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 text-xs font-semibold text-red-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Save &amp; Quit to Title
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] text-xs font-semibold cursor-pointer"
              >
                Resume
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
