import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Copy,
  Dices,
  Film,
  Flame,
  FolderOpen,
  Paintbrush,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { CharacterGender, CharacterSave, PlayableOriginKind, RaceId, WorldSave } from '../types/game';
import { RACES } from '../engine/catalog';
import {
  ALL_RACE_IDS,
  ANIMAL_RACE_IDS,
  HUMANOID_RACE_IDS,
  MONSTER_RACE_IDS,
} from '../engine/isekaiSaga';
import { buildWebSocketUrl } from '../engine/multiplayer';
import { LayeredHeroIcon, RacePaperDollPreview } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import {
  PixelCornerRivets,
  PixelFiligreeRule,
  PixelWaxSeal,
} from './MedievalChrome';
import { OriginIntroSlideshow } from './OriginIntroSlideshow';
import titleBackdropImg from '../assets/images/pixel_life_title_backdrop_1795957833842.jpg';

const RANDOM_MALE_NAMES = [
  'Aldric',
  'Rowan',
  'Kaelen',
  'Torin',
  'Bram',
  'Dorian',
  'Corvus',
  'Garrick',
  'Alaric',
  'Orin',
];

const RANDOM_FEMALE_NAMES = [
  'Seraphina',
  'Maren',
  'Isolde',
  'Freya',
  'Lyra',
  'Astrid',
  'Sylvi',
  'Maeve',
  'Dahlia',
  'Brigid',
];

const RANDOM_REALM_NAMES = [
  'Ashen Bastion',
  'Emberhold',
  'Cindervale',
  'Hearthspire',
  'Ironcrest',
  'Duskwatch',
  'Oakhaven Reach',
  'Gloomfall',
  'Sunward Marches',
];

const ORIGIN_GROUPS: Array<{ id: PlayableOriginKind; label: string; races: RaceId[] }> = [
  { id: 'humanoid', label: `Path A · Heroes (${HUMANOID_RACE_IDS.length})`, races: HUMANOID_RACE_IDS },
  { id: 'monster', label: `Path B · Monsters (${MONSTER_RACE_IDS.length})`, races: MONSTER_RACE_IDS },
  { id: 'animal', label: `Path C · Animals (${ANIMAL_RACE_IDS.length})`, races: ANIMAL_RACE_IDS },
];

type MenuView =
  | 'home'
  | 'intro'
  | 'preview_intro'
  | 'create'
  | 'load'
  | 'coop'
  | 'heroes'
  | 'controls'
  | 'options';

export interface NewJourneyPayload {
  useExistingHero: boolean;
  heroName: string;
  race: RaceId;
  gender: CharacterGender;
  worldName: string;
  seed?: number;
}

interface TitleScreenProps {
  characters: CharacterSave[];
  selectedCharId: string;
  onSelectChar: (id: string) => void;
  onCreateChar: (name: string, race: RaceId, gender: CharacterGender) => void;
  onDeleteChar: (id: string) => void;
  worlds: WorldSave[];
  selectedWorldId: string | 'new';
  onSelectWorld: (id: string | 'new') => void;
  onDeleteWorld: (id: string) => void;
  onStartNewJourney: (payload: NewJourneyPayload) => void;
  onLoadWorld: (worldId: string) => void;
  onStartCoop: (roomCode: string, seed?: number, serverAddress?: string) => void;
  lanHostingAvailable: boolean;
  lanHosting: { addresses: string[]; port: number } | null;
  lanHostingBusy: boolean;
  lanHostingError: string | null;
  onSetLanHosting: (enabled: boolean) => void;
  onOpenPixelStudioOnTitle: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  muted: boolean;
  onToggleMute: () => void;
  showHillStairIndicators: boolean;
  onToggleHillStairIndicators: () => void;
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
  onStartNewJourney,
  onLoadWorld,
  onStartCoop,
  lanHostingAvailable,
  lanHosting,
  lanHostingBusy,
  lanHostingError,
  onSetLanHosting,
  onOpenPixelStudioOnTitle,
  musicEnabled,
  onToggleMusic,
  muted,
  onToggleMute,
  showHillStairIndicators,
  onToggleHillStairIndicators,
  onMenuInteract,
}: TitleScreenProps) {
  const initialRoomParam = new URLSearchParams(window.location.search)
    .get('room')
    ?.trim()
    .toUpperCase()
    .slice(0, 16);

  const [view, setView] = useState<MenuView>(() => (initialRoomParam ? 'coop' : 'home'));
  const [imgFailed, setImgFailed] = useState(false);

  // New Game (Character & Realm Creation) state
  const [useExistingHero, setUseExistingHero] = useState(false);
  const [draftHeroName, setDraftHeroName] = useState('');
  const [originTab, setOriginTab] = useState<PlayableOriginKind>('humanoid');
  const [draftRace, setDraftRace] = useState<RaceId>('human');
  const [draftGender, setDraftGender] = useState<CharacterGender>('male');
  const [previewAngle, setPreviewAngle] = useState<'left' | 'center' | 'right'>('center');
  const [draftWorldName, setDraftWorldName] = useState('Ashen Bastion');
  const [draftSeed, setDraftSeed] = useState('');

  // Heroes roster quick-create state
  const [rosterName, setRosterName] = useState('');
  const [rosterRace, setRosterRace] = useState<RaceId>('human');
  const [rosterGender, setRosterGender] = useState<CharacterGender>('male');
  const [showRosterCreate, setShowRosterCreate] = useState(false);

  // Co-op multiplayer state
  const [roomCode, setRoomCode] = useState(initialRoomParam || 'CINDER-42');
  const [coopSeed, setCoopSeed] = useState('');
  const [serverAddress, setServerAddress] = useState('');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState('');

  // Inline delete confirmation IDs (no window.confirm)
  const [confirmDeleteWorldId, setConfirmDeleteWorldId] = useState<string | null>(null);
  const [confirmDeleteCharId, setConfirmDeleteCharId] = useState<string | null>(null);

  const activeChar = characters.find((c) => c.id === selectedCharId) || characters[0];
  const sortedWorlds = [...worlds].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  const continueWorld =
    worlds.find((w) => w.id === selectedWorldId) ?? sortedWorlds[0] ?? null;
  const draftRaceDef = RACES[draftRace];

  const openView = (next: MenuView) => {
    onMenuInteract();
    setConfirmDeleteWorldId(null);
    setConfirmDeleteCharId(null);
    setView(next);
  };

  const handleLaunchNewJourney = () => {
    onMenuInteract();
    const parsedSeed = draftSeed.trim() ? Number(draftSeed.trim()) || undefined : undefined;
    const cleanHero = draftHeroName.trim() || 'Ashwalker';
    const cleanWorld = draftWorldName.trim() || 'Ashen Bastion';
    onStartNewJourney({
      useExistingHero,
      heroName: cleanHero,
      race: draftRace,
      gender: draftGender,
      worldName: cleanWorld,
      seed: parsedSeed,
    });
  };

  const handleStartCoop = () => {
    onMenuInteract();
    const parsedSeed = coopSeed.trim() ? Number(coopSeed.trim()) || undefined : undefined;
    try {
      buildWebSocketUrl(serverAddress, window.location);
    } catch (error) {
      setConnectionError(
        error instanceof Error ? error.message : 'Enter a valid multiplayer server address.'
      );
      return;
    }
    setConnectionError(null);
    onStartCoop(
      roomCode.trim().toUpperCase().slice(0, 16) || 'CINDER-42',
      parsedSeed,
      serverAddress.trim() || undefined
    );
  };

  const copyInvite = async (inviteUrl: string, address: string) => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyStatus(`Invite copied for ${address}.`);
    } catch {
      setCopyStatus('Copy blocked. Share the host address and room code above.');
    }
  };

  const pickRandom = (list: string[], current: string) => {
    const filtered = list.filter((item) => item !== current);
    return filtered[Math.floor(Math.random() * filtered.length)] ?? list[0];
  };

  // Full-screen Prologue Intro Slideshow (runs BEFORE character creation on New Game!)
  if (view === 'intro') {
    return (
      <OriginIntroSlideshow
        mode="new_game"
        ctaLabel="Shape Your New Life"
        skipLabel="Skip to Creation"
        onComplete={() => setView('create')}
      />
    );
  }

  if (view === 'preview_intro') {
    return (
      <OriginIntroSlideshow
        mode="preview"
        ctaLabel="Return to Menu"
        skipLabel="Close"
        onComplete={() => setView('home')}
      />
    );
  }

  return (
    <div
      onClick={onMenuInteract}
      className="relative w-screen h-screen overflow-hidden bg-[#09080c] text-[#e8dfc8] flex flex-col justify-between"
    >
      {/* Full-bleed atmospheric medieval bastion key art */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={titleBackdropImg}
            alt="Cinderbound fortified medieval bastion shrouded in ember mist"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-80"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#191214] via-[#121018] to-[#08070a]" />
        )}
        {/* Strong left/bottom dark contrast scrim keeping bastion visible on right */}
        <div
          className={`absolute inset-0 transition-colors duration-300 ${
            view === 'home'
              ? 'bg-gradient-to-r from-[#070609]/96 via-[#0a080d]/72 to-[#070609]/24'
              : 'bg-[#070609]/84 backdrop-blur-[2px]'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060508]/92 via-transparent to-[#060508]/65" />
        {/* Warm subtle ember glow along the lower left */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_84%,rgba(194,74,22,0.16),transparent_48%)]" />
      </div>

      {/* Top Utility Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 md:px-10 pt-5 pb-2 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {view !== 'home' ? (
            <button
              type="button"
              onClick={() => openView('home')}
              className="rpg-btn px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={14} />
              Main Menu
            </button>
          ) : (
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.22em] text-[#cbb386]/90 truncate">
              <Flame size={13} className="text-[#e37d2b] shrink-0" />
              <span className="truncate">Five Provinces · Dark Fantasy Survival RPG</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeChar && view === 'home' && (
            <button
              type="button"
              onClick={() => openView('heroes')}
              className="hidden sm:inline-flex items-center gap-2 text-xs text-[#d6c29a] hover:text-[#f7e5b7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Switch or customize active hero"
            >
              <LayeredHeroIcon character={activeChar} size={22} />
              <span className="font-medium">{activeChar.name}</span>
              <span className="text-[#8e7854] font-mono-tabular">
                Lv.{activeChar.stats.level}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMusic();
            }}
            className="rpg-btn px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {musicEnabled ? <Volume2 size={14} className="text-[#e6c274]" /> : <VolumeX size={14} className="text-[#9e8c6e]" />}
            {musicEnabled ? 'Music On' : 'Music Off'}
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 flex items-center px-6 md:px-10 py-3 overflow-y-auto">
        {view === 'home' && (
          <div className="w-full max-w-6xl mx-auto flex flex-col justify-center">
            <div className="max-w-md space-y-6">
              {/* Brand Title Lockup */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 text-[11px] font-mono-tabular uppercase tracking-[0.28em] text-[#df9c4d]">
                  <span className="h-[1px] w-7 bg-[#c98133]" />
                  <span>Chronicles of the Second Life</span>
                </div>

                <h1
                  className="font-display text-5xl sm:text-6xl font-bold tracking-[0.08em] uppercase leading-none text-[#f6e3b4]"
                  style={{
                    textShadow:
                      '0 2px 0 #4d260f, 0 5px 18px rgba(0,0,0,0.92), 0 0 32px rgba(217,108,32,0.34)',
                  }}
                >
                  Cinderbound
                </h1>

                <p className="text-sm sm:text-[15px] text-[#cbbca0] leading-relaxed max-w-sm font-serif italic">
                  Taken from a midnight road and bound in living flame—forge a new life across five medieval provinces.
                </p>
              </div>

              <div className="h-[1px] w-72 bg-gradient-to-r from-[#b8863b]/80 via-[#6b4d27]/50 to-transparent" />

              {/* Primary Forged RPG Menu Stack */}
              <nav className="flex flex-col gap-2.5 max-w-[320px]" aria-label="Main menu">
                {continueWorld && (
                  <button
                    type="button"
                    onClick={() => {
                      onMenuInteract();
                      onLoadWorld(continueWorld.id);
                    }}
                    className="rpg-btn-gold w-full px-5 py-3 text-left flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold tracking-[0.12em] uppercase flex items-center gap-2 whitespace-nowrap">
                        <Play size={14} className="fill-current shrink-0" />
                        Continue
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#351f0b]/90 truncate mt-0.5">
                        {continueWorld.name} · Day {continueWorld.day}
                      </div>
                    </div>
                    <ChevronRight size={16} className="shrink-0 opacity-80 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openView('intro')}
                  className={`${
                    continueWorld ? 'rpg-btn' : 'rpg-btn-gold'
                  } w-full px-5 py-3 text-left flex items-center justify-between gap-3 cursor-pointer group`}
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold tracking-[0.12em] uppercase flex items-center gap-2 whitespace-nowrap">
                      <Flame
                        size={15}
                        className={`shrink-0 ${continueWorld ? 'text-[#e88735]' : 'text-[#4d1c08]'}`}
                      />
                      New Game
                    </div>
                    <div
                      className={`text-[11px] font-mono-tabular truncate mt-0.5 ${
                        continueWorld ? 'text-[#a89474]' : 'text-[#351f0b]/90'
                      }`}
                    >
                      Watch prologue & forge a hero
                    </div>
                  </div>
                  <ChevronRight size={16} className="shrink-0 opacity-75 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => openView('load')}
                  className="rpg-btn w-full px-5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer text-xs font-display tracking-[0.12em] uppercase whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FolderOpen size={14} className="text-[#d4b06a] shrink-0" />
                    Load Realm
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#9f8a68]">
                    {worlds.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openView('heroes')}
                  className="rpg-btn w-full px-5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer text-xs font-display tracking-[0.12em] uppercase whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <User size={14} className="text-[#d4b06a] shrink-0" />
                    Heroes
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#9f8a68]">
                    {characters.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openView('coop')}
                  className="rpg-btn w-full px-5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer text-xs font-display tracking-[0.12em] uppercase whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Users size={14} className="text-[#d4b06a] shrink-0" />
                    Co-op Multiplayer
                  </span>
                  <ChevronRight size={14} className="opacity-55 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => openView('controls')}
                  className="rpg-btn w-full px-5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer text-xs font-display tracking-[0.12em] uppercase whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <BookOpen size={14} className="text-[#d4b06a] shrink-0" />
                    Controls & Guide
                  </span>
                  <ChevronRight size={14} className="opacity-55 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => openView('options')}
                  className="rpg-btn w-full px-5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer text-xs font-display tracking-[0.12em] uppercase whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <SlidersHorizontal size={14} className="text-[#d4b06a] shrink-0" />
                    Options
                  </span>
                  <ChevronRight size={14} className="opacity-55 shrink-0" />
                </button>
              </nav>

              {/* Quiet secondary text link to preview the prologue */}
              <div className="pt-1 flex items-center gap-5 text-xs text-[#a89474]">
                <button
                  type="button"
                  onClick={() => openView('preview_intro')}
                  className="inline-flex items-center gap-1.5 hover:text-[#f2d48f] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Film size={13} className="text-[#d98438]" />
                  Watch Prologue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMenuInteract();
                    openView('create');
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#f2d48f] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus size={13} className="text-[#c9a45c]" />
                  Quick Character Setup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CHARACTER & REALM CREATION (Flow step directly following the Intro Slideshow) */}
        {view === 'create' && (
          <div className="rpg-panel relative w-full max-w-4xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <PixelWaxSeal variant="crimson" size={34} />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#e5a454]">
                    Step II · Rebirth in Cinderbound
                  </div>
                  <h2 className="font-display text-xl md:text-2xl font-bold text-[#f7e7c0] truncate">
                    Shape Your New Vessel
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openView('intro')}
                className="rpg-btn px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Film size={13} />
                Replay Prologue
              </button>
            </div>

            <PixelFiligreeRule className="mb-4" />

            <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] gap-5 items-stretch">
              {/* Left Altar: Live Paper-Doll Portrait */}
              <div className="rpg-inset p-4 bg-[#0d0a0c] flex flex-col justify-between gap-4">
                <div className="text-center space-y-2">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#cbb386]">
                    {useExistingHero && activeChar
                      ? 'Returning Soul'
                      : `${draftRaceDef.name} · ${draftGender === 'female' ? 'Female' : 'Male'}`}
                  </div>

                  <div className="relative mx-auto w-44 h-48 flex items-center justify-center border border-[#543c24]/80 bg-[radial-gradient(circle_at_50%_72%,rgba(208,92,28,0.28),rgba(10,8,12,0.96)_72%)]">
                    {useExistingHero && activeChar ? (
                      <LayeredHeroIcon character={activeChar} size={118} />
                    ) : (
                      <RacePaperDollPreview
                        race={draftRace}
                        gender={draftGender}
                        view={previewAngle}
                        size={128}
                      />
                    )}
                  </div>

                  {!useExistingHero && (
                    <div className="flex items-center justify-center gap-1 pt-1">
                      {(['left', 'center', 'right'] as const).map((angle) => (
                        <button
                          key={angle}
                          type="button"
                          onClick={() => setPreviewAngle(angle)}
                          className={`px-2.5 py-1 text-[10px] font-mono-tabular uppercase border cursor-pointer transition-colors ${
                            previewAngle === angle
                              ? 'bg-[#b57a29] border-[#f2cf7e] text-[#1a0f07] font-bold'
                              : 'bg-[#1a130e] border-[#4f3a24] text-[#b9a17a] hover:border-[#9e7438]'
                          }`}
                        >
                          {angle}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unboxed race lore & attribute modifiers */}
                <div className="border-t border-[#4a3622]/70 pt-3 space-y-2 text-xs">
                  {useExistingHero && activeChar ? (
                    <>
                      <p className="text-[#d6c29a] font-serif leading-relaxed">
                        {activeChar.name} · Level {activeChar.stats.level}{' '}
                        {RACES[activeChar.race || 'human'].name} ·{' '}
                        {activeChar.gender === 'female' ? 'Female' : 'Male'}
                      </p>
                      <div className="text-[11px] font-mono-tabular text-[#b8a27c]">
                        HP {activeChar.stats.maxHp} · Might {activeChar.stats.might} · Agility{' '}
                        {activeChar.stats.agility}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-[#c9b796] font-serif leading-relaxed text-[12px]">
                        {draftRaceDef.lore}
                      </p>
                      <div className="text-[11px] font-mono-tabular text-[#e8c373] pt-1">
                        {draftRaceDef.bonuses}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#a99677]">
                        Base HP {100 + draftRaceDef.hpBonus}
                        {draftRaceDef.defenseBonus > 0 ? ` · DEF +${draftRaceDef.defenseBonus}` : ''}
                        {draftRaceDef.forgingBonus > 0 ? ` · Forge +${draftRaceDef.forgingBonus}` : ''}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right Column: Hero & Realm Fields */}
              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* New vs Existing Hero switch (clean segmented buttons, no pills) */}
                  {characters.length > 0 && (
                    <div className="flex items-center justify-between gap-2 border-b border-[#4a3622]/70 pb-2.5">
                      <span className="text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#bfa77e]">
                        Origin Vessel
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setUseExistingHero(false)}
                          className={`px-3 py-1 text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                            !useExistingHero
                              ? 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff3d1]'
                              : 'bg-[#1a130e] border-[#4f3a24] text-[#b9a17a] hover:border-[#8f5e20]'
                          }`}
                        >
                          Forge New Hero
                        </button>
                        <button
                          type="button"
                          onClick={() => setUseExistingHero(true)}
                          className={`px-3 py-1 text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                            useExistingHero
                              ? 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff3d1]'
                              : 'bg-[#1a130e] border-[#4f3a24] text-[#b9a17a] hover:border-[#8f5e20]'
                          }`}
                        >
                          Use Saved Hero
                        </button>
                      </div>
                    </div>
                  )}

                  {!useExistingHero ? (
                    <>
                      {/* Hero Name */}
                      <div>
                        <label
                          htmlFor="cb-hero-name"
                          className="block text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#d6be92] mb-1.5"
                        >
                          Hero Name
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="cb-hero-name"
                            type="text"
                            maxLength={24}
                            value={draftHeroName}
                            onChange={(e) => setDraftHeroName(e.target.value)}
                            placeholder={
                              draftGender === 'female'
                                ? 'Enter your name (e.g. Seraphina)'
                                : 'Enter your name (e.g. Aldric)'
                            }
                            className="flex-1 bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3.5 py-2 text-sm text-[#f7ebd0] placeholder:text-[#7a684e]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftHeroName((prev) =>
                                pickRandom(
                                  draftGender === 'female' ? RANDOM_FEMALE_NAMES : RANDOM_MALE_NAMES,
                                  prev
                                )
                              )
                            }
                            className="rpg-btn px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                            title="Roll a medieval name"
                          >
                            <Dices size={14} />
                            Roll
                          </button>
                        </div>
                      </div>

                      {/* Gender Selector */}
                      <div>
                        <div className="text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#d6be92] mb-1.5">
                          Gender
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {(['male', 'female'] as const).map((g) => {
                            const selected = draftGender === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                onClick={() => setDraftGender(g)}
                                aria-pressed={selected}
                                className={`py-2 px-3 border-2 text-xs font-display font-bold tracking-wider uppercase cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff4d6]'
                                    : 'bg-[#15100c] border-[#4a3622] text-[#cbb690] hover:border-[#8c6738]'
                                }`}
                              >
                                {g === 'female' ? 'Female' : 'Male'}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Race & Origin Selection Tabs + Grid */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#d6be92]">
                            Origin &amp; Lineage
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {ORIGIN_GROUPS.map((grp) => {
                              const active = originTab === grp.id;
                              return (
                                <button
                                  key={grp.id}
                                  type="button"
                                  onClick={() => {
                                    setOriginTab(grp.id);
                                    if (!grp.races.includes(draftRace)) {
                                      setDraftRace(grp.races[0]);
                                    }
                                  }}
                                  className={`px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider border cursor-pointer whitespace-nowrap transition-colors ${
                                    active
                                      ? grp.id === 'monster'
                                        ? 'bg-[#2b4218] border-[#a3d95b] text-[#efffd4]'
                                        : grp.id === 'animal'
                                          ? 'bg-[#423015] border-[#e6be6c] text-[#fff4d6]'
                                          : 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff4d6]'
                                      : 'bg-[#15100c] border-[#4a3622] text-[#bfa77e] hover:border-[#8c6738]'
                                  }`}
                                >
                                  {grp.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-0.5">
                          {(ORIGIN_GROUPS.find((g) => g.id === originTab)?.races ?? HUMANOID_RACE_IDS).map((rid) => {
                            const r = RACES[rid];
                            const selected = draftRace === rid;
                            return (
                              <button
                                key={rid}
                                type="button"
                                onClick={() => setDraftRace(rid)}
                                className={`p-2 border-2 text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-[#2c1f14] border-[#e6be6c] text-[#f9ebd0]'
                                    : 'bg-[#15100c] border-[#4a3622] text-[#cbb690] hover:border-[#8c6738]'
                                }`}
                              >
                                <div className="w-10 h-11 shrink-0 flex items-center justify-center bg-[#0d0a08] border border-[#493522]">
                                  <RacePaperDollPreview race={rid} gender={draftGender} size={34} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-display text-xs font-bold tracking-wide truncate">
                                    {r.name}
                                  </div>
                                  <div className="text-[10px] font-mono-tabular text-[#d9b66c] leading-snug mt-0.5">
                                    {r.bonuses}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Threefold War Perspective & Language / Origin Rules */}
                        <div className="border-t border-[#4a3622]/70 pt-2 space-y-1 text-[11px] leading-snug">
                          <div className="text-[#d6c29d]">
                            <span className="font-semibold text-[#f2cf78]">Threefold War:</span>{' '}
                            {originTab === 'humanoid'
                              ? 'Civilization Campaign — defend towns, uncover the First Flame fracture, and shape the Age of Civilization or Balance.'
                              : originTab === 'monster'
                                ? 'Wildborn Campaign — protect ancient warrens from expansion and forge the Age of the Wildborn or Balance.'
                                : 'The Wilds Campaign — survive by natural Instinct Skills (no magic or forged gear), balance Kingdom & Monster favor, and restore the First Flame.'}
                          </div>
                          {draftRaceDef.traitSummary && (
                            <div className="text-[#a8dba0]">
                              <span className="font-semibold text-[#d6f5d0]">Trait:</span>{' '}
                              {draftRaceDef.traitSummary}
                            </div>
                          )}
                          {draftRaceDef.limitations && (
                            <div className="text-[#f0a575]">
                              <span className="font-semibold text-[#f5b98e]">Limitation:</span>{' '}
                              {draftRaceDef.limitations}
                            </div>
                          )}
                          <div className="text-[#9fc7f0]">
                            <span className="font-semibold text-[#cbe4ff]">Tongues:</span>{' '}
                            Each lineage begins fluent only in its native tongue; converse or study Language Primers to master all 6 realms&apos; speech.
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Existing hero picker */
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {characters.map((c) => {
                        const selected = c.id === activeChar?.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onSelectChar(c.id)}
                            className={`w-full p-2.5 border-2 text-left flex items-center justify-between gap-3 cursor-pointer ${
                              selected
                                ? 'bg-[#2c1f14] border-[#e6be6c]'
                                : 'bg-[#15100c] border-[#4a3622] hover:border-[#8c6738]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <LayeredHeroIcon character={c} size={34} />
                              <div className="min-w-0">
                                <div className="text-sm font-display font-bold text-[#f7e7c0] truncate">
                                  {c.name}
                                </div>
                                <div className="text-[11px] font-mono-tabular text-[#b8a27c]">
                                  Lv.{c.stats.level} · {RACES[c.race || 'human'].name} ·{' '}
                                  {c.gender === 'female' ? 'Female' : 'Male'}
                                </div>
                              </div>
                            </div>
                            <CoinAmount copper={c.gold ?? 0} />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Realm Name & Optional Seed */}
                  <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_160px] gap-3 pt-1 border-t border-[#4a3622]/60">
                    <div>
                      <label
                        htmlFor="cb-realm-name"
                        className="block text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#d6be92] mb-1.5"
                      >
                        Realm Name
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          id="cb-realm-name"
                          type="text"
                          maxLength={28}
                          value={draftWorldName}
                          onChange={(e) => setDraftWorldName(e.target.value)}
                          placeholder="Ashen Bastion"
                          className="flex-1 min-w-0 bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-2 text-sm text-[#f7ebd0]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraftWorldName((prev) => pickRandom(RANDOM_REALM_NAMES, prev))
                          }
                          className="rpg-btn px-2.5 py-2 cursor-pointer shrink-0"
                          title="Randomize realm name"
                        >
                          <Dices size={14} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cb-world-seed"
                        className="block text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#d6be92] mb-1.5"
                      >
                        World Seed
                      </label>
                      <input
                        id="cb-world-seed"
                        type="text"
                        inputMode="numeric"
                        value={draftSeed}
                        onChange={(e) => setDraftSeed(e.target.value.replace(/[^\d-]/g, '').slice(0, 12))}
                        placeholder="Random"
                        className="w-full bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-2 text-sm font-mono-tabular text-[#f7ebd0] placeholder:text-[#7a684e]"
                      />
                    </div>
                  </div>
                </div>

                {/* Summary & Awaken CTA */}
                <div className="space-y-3 pt-2 border-t border-[#4a3622]/70">
                  <div className="text-[11px] font-mono-tabular text-[#a99677]">
                    Heartlands Start · 5 Connected Provinces · 13 Unique Villages · Customize sprite anytime via Mirror
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openView('home')}
                      className="rpg-btn px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleLaunchNewJourney}
                      className="rpg-btn-gold px-6 py-2.5 text-xs sm:text-sm font-display font-bold tracking-[0.1em] uppercase inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Flame size={15} />
                      Awaken in the Realm
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LOAD SAVED REALM */}
        {view === 'load' && (
          <div className="rpg-panel relative w-full max-w-3xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e0bd74]">
                  Chronicle Archives
                </div>
                <h2 className="font-display text-xl font-bold text-[#f7e7c0]">
                  Load Saved Realm
                </h2>
              </div>
              {activeChar && (
                <button
                  type="button"
                  onClick={() => openView('heroes')}
                  className="rpg-btn px-3 py-1.5 text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LayeredHeroIcon character={activeChar} size={20} />
                  Hero: {activeChar.name} (Lv.{activeChar.stats.level})
                </button>
              )}
            </div>
            <PixelFiligreeRule className="mb-4" />

            {sortedWorlds.length === 0 ? (
              <div className="rpg-inset p-8 text-center space-y-3">
                <p className="text-sm text-[#cbb896] font-serif">
                  No realms have been forged yet. Begin a new journey to awaken in Cinderbound.
                </p>
                <button
                  type="button"
                  onClick={() => openView('intro')}
                  className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
                >
                  <Flame size={14} />
                  Start New Game
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[54vh] overflow-y-auto pr-1">
                {sortedWorlds.map((w) => {
                  const isConfirming = confirmDeleteWorldId === w.id;
                  const isSelected = w.id === selectedWorldId;
                  return (
                    <div
                      key={w.id}
                      onClick={() => onSelectWorld(w.id)}
                      className={`p-3.5 border-2 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#2a1e13] border-[#e4bc69]'
                          : 'bg-[#16110d] border-[#4b3723] hover:border-[#8a6536]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-base font-bold text-[#f7e7c0] truncate">
                          {w.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#b8a27c] mt-0.5">
                          Day {w.day} · Seed {w.seed} · {(w.colonists ?? []).length} Colonists ·{' '}
                          {w.activeRegionId?.replace('_', ' ') ?? 'heartlands'}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteWorld(w.id);
                                setConfirmDeleteWorldId(null);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold bg-[#7a1e18] border border-[#e07060] text-[#ffe8e3] cursor-pointer whitespace-nowrap"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteWorldId(null)}
                              className="rpg-btn px-2.5 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteWorldId(w.id)}
                              className="rpg-btn p-2 text-[#b88976] hover:text-[#f29986] cursor-pointer"
                              aria-label={`Delete ${w.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectWorld(w.id);
                                onLoadWorld(w.id);
                              }}
                              className="rpg-btn-gold px-4 py-1.5 text-xs font-display tracking-wider uppercase inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Play size={12} className="fill-current" />
                              Enter
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* HEROES ROSTER (Portable heroes across solo & co-op realms) */}
        {view === 'heroes' && (
          <div className="rpg-panel relative w-full max-w-3xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e0bd74]">
                  Portable Roster
                </div>
                <h2 className="font-display text-xl font-bold text-[#f7e7c0]">
                  Heroes of Cinderbound
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {activeChar && (
                  <button
                    type="button"
                    onClick={onOpenPixelStudioOnTitle}
                    className="rpg-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Paintbrush size={13} />
                    Edit Sprite
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowRosterCreate((v) => !v)}
                  className="rpg-btn-gold px-3.5 py-1.5 text-xs font-display tracking-wide inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus size={13} />
                  {showRosterCreate ? 'Close' : 'New Hero'}
                </button>
              </div>
            </div>
            <PixelFiligreeRule className="mb-4" />

            {showRosterCreate && (
              <div className="rpg-inset p-4 mb-4 space-y-3 bg-[#120e0b]">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-9 h-10 shrink-0 flex items-center justify-center bg-[#0d0a08] border border-[#4b3723]">
                    <RacePaperDollPreview race={rosterRace} gender={rosterGender} size={32} />
                  </div>
                  <input
                    type="text"
                    maxLength={24}
                    value={rosterName}
                    onChange={(e) => setRosterName(e.target.value)}
                    placeholder="Hero name..."
                    className="flex-1 min-w-[160px] bg-[#1a140f] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-1.5 text-sm text-[#f7ebd0]"
                  />
                  <div className="flex items-center gap-1">
                    {(['male', 'female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setRosterGender(g)}
                        aria-pressed={rosterGender === g}
                        className={`px-2.5 py-1.5 text-xs border cursor-pointer whitespace-nowrap ${
                          rosterGender === g
                            ? 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff4d6] font-semibold'
                            : 'bg-[#1a130e] border-[#4b3723] text-[#c4ad86]'
                        }`}
                      >
                        {g === 'female' ? 'Female' : 'Male'}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 w-full pt-1">
                    {ALL_RACE_IDS.map((rid) => (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => setRosterRace(rid)}
                        className={`px-2 py-1 text-[11px] border cursor-pointer whitespace-nowrap ${
                          rosterRace === rid
                            ? 'bg-[#8f5e20] border-[#f0cd7e] text-[#fff4d6] font-semibold'
                            : 'bg-[#1a130e] border-[#4b3723] text-[#c4ad86] hover:border-[#8c6738]'
                        }`}
                      >
                        {RACES[rid].name}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = rosterName.trim();
                      if (!clean) return;
                      onCreateChar(clean, rosterRace, rosterGender);
                      setRosterName('');
                      setShowRosterCreate(false);
                    }}
                    className="rpg-btn-gold px-4 py-1.5 text-xs font-display tracking-wide cursor-pointer whitespace-nowrap"
                  >
                    Create
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
              {characters.map((c) => {
                const isSelected = c.id === activeChar?.id;
                const isConfirming = confirmDeleteCharId === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => onSelectChar(c.id)}
                    className={`p-3.5 border-2 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#2a1e13] border-[#e4bc69]'
                        : 'bg-[#16110d] border-[#4b3723] hover:border-[#8a6536]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 bg-[#0d0a08] border border-[#523b25] flex items-center justify-center shrink-0">
                        <LayeredHeroIcon character={c} size={36} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#f7e7c0] truncate">
                          {c.name}
                          {isSelected && (
                            <span className="ml-2 text-[10px] font-mono-tabular uppercase tracking-widest text-[#e5be6a]">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#b8a27c]">
                          Lv.{c.stats.level} · {RACES[c.race || 'human'].name} ·{' '}
                          {c.gender === 'female' ? 'Female' : 'Male'} · HP{' '}
                          {c.stats.maxHp} · Might {c.stats.might} · Agility {c.stats.agility}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-3 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CoinAmount copper={c.gold ?? 0} />
                      {characters.length > 1 &&
                        (isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteChar(c.id);
                                setConfirmDeleteCharId(null);
                              }}
                              className="px-2.5 py-1 text-xs bg-[#7a1e18] border border-[#e07060] text-[#ffe8e3] cursor-pointer whitespace-nowrap"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCharId(null)}
                              className="rpg-btn px-2 py-1 text-xs cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCharId(c.id)}
                            className="rpg-btn p-1.5 text-[#b88976] hover:text-[#f29986] cursor-pointer"
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CO-OP MULTIPLAYER */}
        {view === 'coop' && (
          <div className="rpg-panel relative w-full max-w-2xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />
            <div className="mb-3">
              <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e0bd74]">
                Shared Frontier
              </div>
              <h2 className="font-display text-xl font-bold text-[#f7e7c0]">
                Co-op Multiplayer
              </h2>
            </div>
            <PixelFiligreeRule className="mb-4" />

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cb-room-code"
                    className="block text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#d6be92] mb-1"
                  >
                    Room Code
                  </label>
                  <input
                    id="cb-room-code"
                    type="text"
                    maxLength={16}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    className="w-full bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-2 text-sm font-mono-tabular text-[#f7ebd0]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cb-coop-seed"
                    className="block text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#d6be92] mb-1"
                  >
                    Optional Seed
                  </label>
                  <input
                    id="cb-coop-seed"
                    type="text"
                    inputMode="numeric"
                    value={coopSeed}
                    onChange={(e) => setCoopSeed(e.target.value.replace(/[^\d-]/g, '').slice(0, 12))}
                    placeholder="Random"
                    className="w-full bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-2 text-sm font-mono-tabular text-[#f7ebd0]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cb-server-addr"
                  className="block text-[11px] font-mono-tabular uppercase tracking-[0.14em] text-[#d6be92] mb-1"
                >
                  Server Address (optional)
                </label>
                <input
                  id="cb-server-addr"
                  type="text"
                  value={serverAddress}
                  onChange={(e) => setServerAddress(e.target.value)}
                  placeholder="Default host (or ws://192.168.x.x:3000)"
                  className="w-full bg-[#140f0c] border-2 border-[#5a4229] focus:border-[#e0b25c] outline-none px-3 py-2 text-sm font-mono-tabular text-[#f7ebd0]"
                />
              </div>

              {connectionError && (
                <div className="text-xs text-[#f29c8b] border border-[#94392b] bg-[#2e120f] px-3 py-2">
                  {connectionError}
                </div>
              )}

              {lanHostingAvailable && (
                <div className="rpg-inset p-3.5 space-y-2 bg-[#130f0c]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold inline-flex items-center gap-1.5 text-[#e6c67c]">
                      <Wifi size={14} />
                      Desktop LAN Hosting
                    </span>
                    <button
                      type="button"
                      disabled={lanHostingBusy}
                      onClick={() => onSetLanHosting(!lanHosting)}
                      className="rpg-btn px-3 py-1 text-xs cursor-pointer whitespace-nowrap"
                    >
                      {lanHostingBusy ? 'Updating...' : lanHosting ? 'Stop Hosting' : 'Host on LAN'}
                    </button>
                  </div>
                  {lanHostingError && (
                    <div className="text-xs text-[#f29c8b]">{lanHostingError}</div>
                  )}
                  {lanHosting &&
                    lanHosting.addresses.map((addr) => {
                      const inviteUrl = `http://${addr}:${lanHosting.port}/?room=${encodeURIComponent(
                        roomCode || 'CINDER-42'
                      )}`;
                      return (
                        <div
                          key={addr}
                          className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#cbb896]"
                        >
                          <span className="truncate">{inviteUrl}</span>
                          <button
                            type="button"
                            onClick={() => void copyInvite(inviteUrl, addr)}
                            className="rpg-btn px-2 py-1 inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Copy size={11} />
                            Copy
                          </button>
                        </div>
                      );
                    })}
                  {copyStatus && <div className="text-[11px] text-[#e5c377]">{copyStatus}</div>}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#4a3622]/70">
                <span className="text-xs text-[#b8a27c] truncate">
                  Joining as <strong className="text-[#f5e3b8]">{activeChar?.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleStartCoop}
                  className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Users size={14} />
                  Join / Host Room
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CONTROLS & GUIDE */}
        {view === 'controls' && (
          <div className="rpg-panel relative w-full max-w-3xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />
            <div className="mb-3">
              <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e0bd74]">
                Field Manual
              </div>
              <h2 className="font-display text-xl font-bold text-[#f7e7c0]">
                Controls & Survival Guide
              </h2>
            </div>
            <PixelFiligreeRule className="mb-4" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rpg-parchment p-4 text-[#2b1a0f] space-y-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-widest border-b border-[#8c6b3f]/45 pb-1 text-[#5c2b10]">
                  Movement & Combat
                </h3>
                <div className="grid grid-cols-[110px_1fr] gap-y-1.5 font-serif text-[13px]">
                  <span className="font-mono-tabular font-semibold text-xs">W A S D / Arrows</span>
                  <span>Move hero across roads & villages</span>
                  <span className="font-mono-tabular font-semibold text-xs">Left Click</span>
                  <span>Attack, swing tool, or fire bow</span>
                  <span className="font-mono-tabular font-semibold text-xs">Right Click / R</span>
                  <span>Raise shield, cast spell, or instinct skill</span>
                  <span className="font-mono-tabular font-semibold text-xs">Space</span>
                  <span>Dodge roll</span>
                  <span className="font-mono-tabular font-semibold text-xs">E</span>
                  <span>Talk, open doors, use stations & loot</span>
                  <span className="font-mono-tabular font-semibold text-xs">V / Q / Z</span>
                  <span>Mount steed · quick remedy · forage land</span>
                </div>
              </div>

              <div className="rpg-parchment p-4 text-[#2b1a0f] space-y-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-widest border-b border-[#8c6b3f]/45 pb-1 text-[#5c2b10]">
                  Interface &amp; World
                </h3>
                <div className="grid grid-cols-[110px_1fr] gap-y-1.5 font-serif text-[13px]">
                  <span className="font-mono-tabular font-semibold text-xs">B / I</span>
                  <span>Open bags · Character &amp; equipment sheet</span>
                  <span className="font-mono-tabular font-semibold text-xs">K / G</span>
                  <span>Crafting workshop · Stronghold garrison</span>
                  <span className="font-mono-tabular font-semibold text-xs">N / Tab</span>
                  <span>Realm Atlas &amp; travel · Minimap chart</span>
                  <span className="font-mono-tabular font-semibold text-xs">M / J / U</span>
                  <span>Chronicle Tome · Factions · Bestiary</span>
                  <span className="font-mono-tabular font-semibold text-xs">1 – 9</span>
                  <span>Select hotbar tools, weapons &amp; spells</span>
                  <span className="font-mono-tabular font-semibold text-xs">Esc</span>
                  <span>Sanctuary menu, save &amp; options</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#4a3622]/70 text-xs text-[#cbb896] leading-relaxed font-serif">
              Every province holds unique walled towns, taverns where villagers gather at dusk, workbenches for modular weapon and armor forging, and region waystones linking the Heartlands, Frostfang Reach, Thornmire Fen, Suncrest Highlands, and Ashen Marches.
            </div>
          </div>
        )}

        {/* OPTIONS */}
        {view === 'options' && (
          <div className="rpg-panel relative w-full max-w-2xl mx-auto p-5 md:p-6 my-auto">
            <PixelCornerRivets size={14} tone="gold" />
            <div className="mb-3">
              <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e0bd74]">
                Preferences
              </div>
              <h2 className="font-display text-xl font-bold text-[#f7e7c0]">
                Options
              </h2>
            </div>
            <PixelFiligreeRule className="mb-4" />

            <div className="rpg-parchment p-4 md:p-5 text-[#2b1a0f] divide-y divide-[#8c6b3f]/40">
              <div className="flex items-start justify-between gap-4 py-3 first:pt-0">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#3b2214]">
                    Hill Stair Indicators
                  </div>
                  <p className="font-serif text-[13px] leading-snug text-[#5c4329] mt-0.5">
                    Show ridge chevrons on back and side stairs, nearest-stair arrows when bumping cliffs, and gold minimap stair markers.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showHillStairIndicators}
                  onClick={onToggleHillStairIndicators}
                  className={`px-4 py-1.5 text-xs font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                    showHillStairIndicators
                      ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                      : 'bg-[#5c4935] text-[#e6d5b5] border-[#3a2d20]'
                  }`}
                >
                  {showHillStairIndicators ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#3b2214]">
                    Sound Effects &amp; Master Audio
                  </div>
                  <p className="font-serif text-[13px] leading-snug text-[#5c4329] mt-0.5">
                    Mute or restore combat, crafting, and ambient realm audio.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!muted}
                  onClick={onToggleMute}
                  className={`px-4 py-1.5 text-xs font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                    !muted
                      ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                      : 'bg-[#6e1a17] text-[#fcf1d4] border-[#3d0e0c]'
                  }`}
                >
                  {muted ? 'Muted' : 'On'}
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 py-3 last:pb-0">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#3b2214]">
                    Realm Music
                  </div>
                  <p className="font-serif text-[13px] leading-snug text-[#5c4329] mt-0.5">
                    Toggle menu, tavern, village, and wilderness music.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={musicEnabled}
                  onClick={onToggleMusic}
                  className={`px-4 py-1.5 text-xs font-display font-bold tracking-wider uppercase border shrink-0 cursor-pointer transition-colors ${
                    musicEnabled
                      ? 'bg-[#2c5c34] text-[#f5eed4] border-[#1b3a20]'
                      : 'bg-[#5c4935] text-[#e6d5b5] border-[#3a2d20]'
                  }`}
                >
                  {musicEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#4a3622]/70 text-xs text-[#cbb896] font-serif">
              Preferences are saved locally and can also be changed anytime from the in-game Journal / Pause menu (Esc).
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer Status Line */}
      <footer className="relative z-10 px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#8f7d60]">
        <span>Cinderbound · Local Saves · Co-op Ready</span>
        <span>Heartlands · Frostfang · Thornmire · Suncrest · Ashen Marches</span>
      </footer>
    </div>
  );
}
