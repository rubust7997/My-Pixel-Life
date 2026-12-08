import { useState } from 'react';
import { X, Users, Compass, Shield, HeartHandshake, UserMinus } from 'lucide-react';
import { Colonist, ColonistRole, ColonistStance, StrongholdMarker } from '../types/game';
import { getColonistStance } from '../engine/livingWorld';
import { PaperDollPortrait } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

interface ColonistModalProps {
  colonists: Colonist[];
  strongholds: StrongholdMarker[];
  onChangeRole: (colonistId: string, role: ColonistRole) => void;
  onChangeStance: (colonistId: string, stance: ColonistStance, strongholdId?: string) => void;
  onTendColonist: (colonistId: string) => { ok: boolean; message: string };
  onDismissColonist: (colonistId: string) => void;
  onClose: () => void;
}

const STANCE_LABELS: Record<ColonistStance, string> = {
  patrol_hearth: 'Station at Hearth (Gather, Farm & Defend)',
  follow_hero: 'Follow Hero (Escort Across Regions & Crypts)',
  guard_stronghold: 'Guard Stronghold Banner',
};

export function ColonistModal({
  colonists,
  strongholds,
  onChangeRole,
  onChangeStance,
  onTendColonist,
  onDismissColonist,
  onClose,
}: ColonistModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDismissId, setConfirmDismissId] = useState<string | null>(null);

  const followerCount = colonists.filter((c) => getColonistStance(c) === 'follow_hero').length;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-3xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4">
        <PixelCornerRivets size={7} />
        <div className="flex items-center justify-between border-b border-[#4a3b2a] pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="garrison" size={22} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f6ecd7]">Stronghold Garrison</h2>
              <p className="text-xs text-[#b0a28b]">
                Recruit allies in the realm (press E near them), assign duties, or command escorts to follow you into dungeons.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="rpg-inset px-2.5 py-1 text-[11px] font-mono-tabular text-[#d9c7a8] flex items-center gap-2">
              <span>{colonists.length} Recruited</span>
              <span className="text-[#634f38]" aria-hidden="true">·</span>
              <span className="text-[#f2cf78]">{followerCount} Escort</span>
            </div>
            <button type="button" onClick={onClose} className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rpg-inset px-3 py-2 text-xs text-[#a3e0b5] border-[#426b4f]">
            {feedback}
          </div>
        )}

        {colonists.length === 0 ? (
          <div className="rpg-inset p-6 text-center space-y-2">
            <p className="text-sm text-[#f5ead4] font-medium">No colonists recruited yet.</p>
            <p className="text-xs text-[#bfa989]">
              Explore around your Hearth to speak with Kael the Shieldbearer, Lyra Briarbow, or Brother Vesper and invite them into your stronghold.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {colonists.map((col) => {
              const stance = getColonistStance(col);
              const needsTend = col.hp < col.maxHp || col.hunger < 90 || col.warmth < 90 || col.morale < 90;
              return (
                <div key={col.id} className="bg-[#17120e] border border-[#4a3925] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rpg-slot flex items-center justify-center shrink-0">
                        <PaperDollPortrait
                          id={col.id}
                          name={col.name}
                          spriteKey={col.spriteKey}
                          occupation={col.role}
                          race={col.race}
                          gender={col.gender}
                          size={36}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#f5ead4] truncate">{col.name}</div>
                        <div className="text-xs text-[#bfa989] capitalize">
                          {col.race ? `${col.race} · ` : ''}{col.state} · HP {Math.round(col.hp)}/{col.maxHp}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 border text-[10px] font-mono-tabular shrink-0 flex items-center gap-1 ${
                        stance === 'follow_hero'
                          ? 'bg-[#212b1f] border-[#527a4d] text-[#9de09a]'
                          : stance === 'guard_stronghold'
                            ? 'bg-[#2a2217] border-[#826337] text-[#f2cf78]'
                            : 'bg-[#1c1612] border-[#4e3d28] text-[#cbb692]'
                      }`}
                    >
                      {stance === 'follow_hero' ? <Compass className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                      {stance === 'follow_hero' ? 'Escort' : stance === 'guard_stronghold' ? 'Banner' : 'Hearth'}
                    </span>
                  </div>

                  {/* Individual AI Needs */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular">
                    <div className="rpg-inset px-2 py-1.5">
                      <div className="text-[#9e8969]">Hunger</div>
                      <div className={`font-semibold ${col.hunger < 35 ? 'text-[#f07167]' : 'text-[#f5ead4]'}`}>
                        {Math.round(col.hunger)}%
                      </div>
                    </div>
                    <div className="rpg-inset px-2 py-1.5">
                      <div className="text-[#9e8969]">Warmth</div>
                      <div className={`font-semibold ${col.warmth < 35 ? 'text-[#89cff0]' : 'text-[#f5ead4]'}`}>
                        {Math.round(col.warmth)}%
                      </div>
                    </div>
                    <div className="rpg-inset px-2 py-1.5">
                      <div className="text-[#9e8969]">Morale</div>
                      <div className="text-[#f5ead4] font-semibold">{Math.round(col.morale)}%</div>
                    </div>
                  </div>

                  {/* Role & Order Selectors */}
                  <div className="space-y-2">
                    <div>
                      <label className="block text-[11px] text-[#bfa989] mb-1">Combat &amp; Duty Role</label>
                      <select
                        value={col.role}
                        onChange={(e) => onChangeRole(col.id, e.target.value as ColonistRole)}
                        className="w-full rpg-inset px-2.5 py-1.5 text-xs text-[#f5ead4]"
                      >
                        <option value="vanguard">Vanguard (Melee Frontline Tank)</option>
                        <option value="ranger">Ranger (Bow Perimeter Sniper)</option>
                        <option value="acolyte">Acolyte (Arcane Bolts &amp; Healing)</option>
                        <option value="artisan">Artisan (Gathers Wood/Stone &amp; Repairs Walls)</option>
                        <option value="farmer">Farmer (Tends, Waters, Harvests &amp; Replants Fields)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#bfa989] mb-1">Deployment Stance</label>
                      <select
                        value={stance}
                        onChange={(e) => {
                          const nextStance = e.target.value as ColonistStance;
                          onChangeStance(
                            col.id,
                            nextStance,
                            nextStance === 'guard_stronghold' ? col.strongholdId ?? strongholds[0]?.id : undefined
                          );
                        }}
                        className="w-full rpg-inset px-2.5 py-1.5 text-xs text-[#f5ead4]"
                      >
                        <option value="patrol_hearth">{STANCE_LABELS.patrol_hearth}</option>
                        <option value="follow_hero">{STANCE_LABELS.follow_hero}</option>
                        <option value="guard_stronghold" disabled={strongholds.length === 0}>
                          {strongholds.length === 0
                            ? 'Guard Stronghold (Place a Banner First)'
                            : STANCE_LABELS.guard_stronghold}
                        </option>
                      </select>
                    </div>

                    {stance === 'guard_stronghold' && strongholds.length > 0 && (
                      <div>
                        <label className="block text-[11px] text-[#bfa989] mb-1">Assigned Stronghold</label>
                        <select
                          value={col.strongholdId ?? strongholds[0]?.id ?? ''}
                          onChange={(e) => onChangeStance(col.id, 'guard_stronghold', e.target.value)}
                          className="w-full rpg-inset px-2.5 py-1.5 text-xs text-[#f5ead4]"
                        >
                          {strongholds.map((sh) => (
                            <option key={sh.id} value={sh.id}>
                              ★ {sh.name} ({sh.tx}, {sh.ty})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Field Care & Dismissal */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#3b2d1f]">
                    <button
                      type="button"
                      onClick={() => {
                        const res = onTendColonist(col.id);
                        setFeedback(res.message);
                      }}
                      title="Share Healing Salve, Bread, Berries, or camp warmth with this companion"
                      className={`rpg-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] whitespace-nowrap cursor-pointer ${
                        needsTend ? 'text-[#92e6a8] border-[#426b4f]' : 'text-[#cbb692]'
                      }`}
                    >
                      <HeartHandshake className="w-3.5 h-3.5" />
                      <span>{needsTend ? 'Tend & Provision' : 'Hale & Fed'}</span>
                    </button>

                    {confirmDismissId === col.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDismissColonist(col.id);
                            setConfirmDismissId(null);
                            setFeedback(`${col.name} stood down from active service.`);
                          }}
                          className="rpg-btn px-2 py-1 text-[11px] text-[#f07167] border-[#78312b] cursor-pointer whitespace-nowrap"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDismissId(null)}
                          className="rpg-btn px-2 py-1 text-[11px] text-[#b0a28b] cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDismissId(col.id)}
                        className="rpg-btn inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#b89f7d] hover:text-[#f07167] cursor-pointer whitespace-nowrap"
                      >
                        <UserMinus className="w-3 h-3" />
                        <span>Dismiss</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
