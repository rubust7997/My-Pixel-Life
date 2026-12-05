import { X, Users } from 'lucide-react';
import { Colonist, ColonistRole } from '../types/game';
import { PaperDollPortrait } from './PixelCanvasIcon';
import { PixelCornerRivets } from './MedievalChrome';

interface ColonistModalProps {
  colonists: Colonist[];
  onChangeRole: (colonistId: string, role: ColonistRole) => void;
  onClose: () => void;
}

export function ColonistModal({ colonists, onChangeRole, onClose }: ColonistModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-3xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4">
        <PixelCornerRivets size={7} />
        <div className="flex items-center justify-between border-b border-[#4a3b2a] pb-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6ecd7]">Stronghold Garrison</h2>
              <p className="text-xs text-[#b0a28b]">
                Recruit survivors in the world (press E near them) and assign their combat roles.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {colonists.length === 0 ? (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-6 text-center space-y-2">
            <p className="text-sm text-[#e5e1d8] font-medium">No colonists recruited yet.</p>
            <p className="text-xs text-[#9fa4b5]">
              Explore around your Hearth to speak with Kael the Shieldbearer, Lyra Briarbow, or Brother Vesper and invite them into your stronghold.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {colonists.map((col) => (
              <div key={col.id} className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded bg-[#141822] border border-[#2c3345] flex items-center justify-center">
                      <PaperDollPortrait
                        id={col.id}
                        name={col.name}
                        spriteKey={col.spriteKey}
                        occupation={col.role}
                        race={col.race}
                        size={36}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#f5efe4]">{col.name}</div>
                      <div className="text-xs text-[#9fa4b5] capitalize">
                        {col.race ? `${col.race} · ` : ''}Task: {col.state} · HP {Math.round(col.hp)}/{col.maxHp}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Individual AI Needs */}
                <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular">
                  <div className="bg-[#121621] rounded px-2 py-1.5">
                    <div className="text-[#8d93a6]">Hunger</div>
                    <div className="text-[#e5e1d8] font-semibold">{Math.round(col.hunger)}%</div>
                  </div>
                  <div className="bg-[#121621] rounded px-2 py-1.5">
                    <div className="text-[#8d93a6]">Warmth</div>
                    <div className="text-[#e5e1d8] font-semibold">{Math.round(col.warmth)}%</div>
                  </div>
                  <div className="bg-[#121621] rounded px-2 py-1.5">
                    <div className="text-[#8d93a6]">Morale</div>
                    <div className="text-[#e5e1d8] font-semibold">{Math.round(col.morale)}%</div>
                  </div>
                </div>

                {/* Role Selector */}
                <div>
                  <label className="block text-[11px] text-[#9fa4b5] mb-1">Combat &amp; Duty Role</label>
                  <select
                    value={col.role}
                    onChange={(e) => onChangeRole(col.id, e.target.value as ColonistRole)}
                    className="w-full bg-[#141822] border border-[#2e3547] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    <option value="vanguard">Vanguard (Melee Frontline Tank)</option>
                    <option value="ranger">Ranger (Bow Perimeter Sniper)</option>
                    <option value="acolyte">Acolyte (Arcane Bolts &amp; Healing)</option>
                    <option value="artisan">Artisan (Gathers Wood/Stone &amp; Repairs Walls)</option>
                    <option value="farmer">Farmer (Tends, Waters, Harvests &amp; Replants Fields)</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
