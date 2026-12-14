import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimalSkillId,
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterGender,
  CharacterSave,
  ChronicleEntry,
  ClassSkillId,
  ColonistRole,
  CraftHistory,
  CraftQuality,
  DetectedClass,
  FactionId,
  FamilyChild,
  HotbarSlot,
  LanguageId,
  PixelGrid16,
  PlayerStats,
  Quest,
  RaceId,
  ScriptedEventState,
  ShieldDef,
  SpellDef,
  StrongholdMarker,
  ThreefoldEndingId,
  VillageBuilding,
  WeaponDef,
  WorkstationKind,
  WorldNPC,
  WorldSave,
} from './types/game';
import { sfx } from './engine/audio';
import {
  BACKPACK_DEFS,
  canDualWieldWeapon,
  canFitItemInPack,
  canFitRectInPack,
  computeFoodCraftQuality,
  CRAFTING_RECIPES,
  CraftingStationId,
  createDefaultCharacter,
  DISCOVERABLE_RECIPE_HINTS,
  FACTION_META,
  FOOD_QUALITY_META,
  getAnimalSkillsForRace,
  getProfessionLevel,
  getRandomFishSpecies,
  getArmorGridSize,
  getGuildRankLabel,
  getRecipeProfessionSkill,
  isArmorEquipped,
  isRecipeDiscovered,
  isTwoHandedWeapon,
  isWeaponEquipped,
  ITEM_CATALOG,
  LEVEL10_SPECIALIZATIONS,
  solveBackpackLayout,
} from './engine/catalog';
import { appraiseEquipmentValue, BLUEPRINT_DEFS, ensureAllSettlementEconomies } from './engine/economy';
import { createForgedArmor, createForgedShield, createForgedWeapon } from './engine/modularForge';
import { isAnimalRace } from './engine/isekaiSaga';
import { generateOfflineQuests } from './engine/questGen';
import { createSharedWorldSnapshot, MultiplayerClient } from './engine/multiplayer';
import { GameSimulation, HudSnapshot } from './engine/simulation';
import {
  createNewWorldSave,
  deleteCharacter,
  deleteWorld,
  GameOptions,
  loadCharacters,
  loadGameOptions,
  loadWorlds,
  saveGameOptions,
  upsertCharacter,
  upsertWorld,
} from './engine/storage';
import { HEARTH_TX, HEARTH_TY, TILE_SIZE } from './engine/worldGen';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { ForgeCost, PixelStudioModal, StudioEditTarget, StudioMode } from './components/PixelStudioModal';
import { ModularForgeModal } from './components/ModularForgeModal';
import { WowBagWindows } from './components/WowBagSystem';
import { CraftingBuildModal } from './components/CraftingBuildModal';
import { ColonistModal } from './components/ColonistModal';
import { DialogueModal } from './components/DialogueModal';
import { FishingMinigame } from './components/FishingMinigame';
import { JournalPauseModal } from './components/JournalPauseModal';
import { CharacterEquipModal } from './components/CharacterEquipModal';
import { GuildFactionModal } from './components/GuildFactionModal';
import { WorkstationModal } from './components/WorkstationModal';
import { BestiaryModal } from './components/BestiaryModal';
import { DeedSignModal } from './components/DeedSignModal';
import { VillageTrialModal } from './components/VillageTrialModal';
import { StrongholdBannerModal } from './components/StrongholdBannerModal';
import { MessengerModal, MessengerTab } from './components/MessengerModal';
import { MarketStallModal } from './components/MarketStallModal';
import { FurnitureToolKind, FurnitureToolModal } from './components/FurnitureToolModal';
import { ChestModal } from './components/ChestModal';
import { WorldAtlasModal } from './components/WorldAtlasModal';
import { OriginIntroSlideshow } from './components/OriginIntroSlideshow';
import { ChildCareModal } from './components/ChildCareModal';
import { SettlementLawsModal } from './components/SettlementLawsModal';
import { SettlementOverviewModal } from './components/SettlementOverviewModal';
import { formatSalvageSummary } from './engine/demolition';

type ActiveModal =
  | 'pixel'
  | 'modular_forge'
  | 'craft'
  | 'garrison'
  | 'settlement'
  | 'quests'
  | 'pause'
  | 'character'
  | 'guild'
  | 'laws'
  | 'bestiary'
  | 'messenger'
  | 'atlas'
  | null;

function cloneCharacterView(c: CharacterSave): CharacterSave {
  return {
    ...c,
    stats: { ...c.stats },
    combatStyle: { ...c.combatStyle },
    equippedArmor: { ...c.equippedArmor },
    factions: { ...c.factions },
    inventory: c.inventory.map((it) => ({ ...it })),
    weapons: [...c.weapons],
    shields: [...c.shields],
    armors: [...c.armors],
    spells: [...c.spells],
    hotbar: [...c.hotbar],
    ownedBackpacks: c.ownedBackpacks ? [...c.ownedBackpacks] : undefined,
    backpackGrid: c.backpackGrid ? { ...c.backpackGrid } : undefined,
    knownBlueprints: c.knownBlueprints ? [...c.knownBlueprints] : undefined,
    discoveredRecipes: c.discoveredRecipes ? [...c.discoveredRecipes] : undefined,
    studiedTreatises: c.studiedTreatises ? [...c.studiedTreatises] : undefined,
    professions: c.professions ? { ...c.professions } : undefined,
    professionXp: c.professionXp ? { ...c.professionXp } : undefined,
    animalSkillLevels: c.animalSkillLevels ? { ...c.animalSkillLevels } : undefined,
    classTalents: c.classTalents ? { ...c.classTalents } : undefined,
    languages: c.languages ? { ...c.languages } : undefined,
    languageStudyCharges: c.languageStudyCharges ? { ...c.languageStudyCharges } : undefined,
    languageStudyLastDay: c.languageStudyLastDay ? { ...c.languageStudyLastDay } : undefined,
    animalDualFavor: c.animalDualFavor ? { ...c.animalDualFavor } : undefined,
    firstFlameShards: c.firstFlameShards ? { ...c.firstFlameShards } : undefined,
  };
}

export default function App() {
  const [screen, setScreen] = useState<'TITLE_MENU' | 'PLAYING'>('TITLE_MENU');
  const [characters, setCharacters] = useState<CharacterSave[]>(() => loadCharacters());
  const [selectedCharId, setSelectedCharId] = useState<string>(() => loadCharacters()[0].id);
  const [worlds, setWorlds] = useState<WorldSave[]>(() => loadWorlds());
  const [selectedWorldId, setSelectedWorldId] = useState<string | 'new'>(() =>
    loadWorlds().length > 0 ? loadWorlds()[0].id : 'new'
  );

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [characterInitialTab, setCharacterInitialTab] = useState<'sheet' | 'skills' | 'talents'>('sheet');
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [openBagIndices, setOpenBagIndices] = useState<number[]>([]);
  const openBagIndicesRef = useRef<number[]>([]);
  openBagIndicesRef.current = openBagIndices;
  const [modularForgeCfg, setModularForgeCfg] = useState<{
    category: 'weapon' | 'armor' | 'shield';
    templateId?: string;
    stationTitle?: string;
  }>({ category: 'armor', templateId: 'tpl_breastplate', stationTitle: 'Medieval Template Forge' });
  const [messengerTab, setMessengerTab] = useState<MessengerTab>('elders');
  const [studioMode, setStudioMode] = useState<StudioMode>('full');
  const [studioTarget, setStudioTarget] = useState<StudioEditTarget | undefined>(undefined);
  const [studioAnvilOnly, setStudioAnvilOnly] = useState(false);
  const [titlePixelOpen, setTitlePixelOpen] = useState(false);

  const toggleAllBags = useCallback(() => {
    setOpenBagIndices((prev) => (prev.length > 0 ? [] : [0, 1, 2, 3, 4]));
  }, []);

  const toggleSingleBag = useCallback((bagIndex: number) => {
    setOpenBagIndices((prev) =>
      prev.includes(bagIndex) ? prev.filter((i) => i !== bagIndex) : [...prev, bagIndex]
    );
  }, []);
  const [activeNpc, setActiveNpc] = useState<WorldNPC | null>(null);
  const [activeChild, setActiveChild] = useState<FamilyChild | null>(null);
  const [activeStation, setActiveStation] = useState<WorkstationKind | null>(null);
  const [activeStationTile, setActiveStationTile] = useState<{ tx: number; ty: number } | null>(null);
  const [activeChestKey, setActiveChestKey] = useState<string | null>(null);
  const [activeDeedSign, setActiveDeedSign] = useState<{
    building: VillageBuilding;
    townName: string;
    factionId: FactionId;
  } | null>(null);
  const [activeStrongholdBanner, setActiveStrongholdBanner] = useState<StrongholdMarker | null>(null);
  const [activeScriptedEvent, setActiveScriptedEvent] = useState<ScriptedEventState | null>(null);
  const [fishingOpen, setFishingOpen] = useState(false);
  const [originIntroOpen, setOriginIntroOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [gameOptions, setGameOptions] = useState<GameOptions>(() => loadGameOptions());
  const toggleHillStairIndicators = useCallback(() => {
    setGameOptions((prev) => {
      const next: GameOptions = {
        ...prev,
        showHillStairIndicators: !prev.showHillStairIndicators,
      };
      saveGameOptions(next);
      if (simRef.current) {
        simRef.current.showHillStairIndicators = next.showHillStairIndicators;
      }
      return next;
    });
  }, []);
  const handleToggleMute = useCallback(() => {
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  }, []);
  const [coopConnected, setCoopConnected] = useState(false);
  const [coopRoomCode, setCoopRoomCode] = useState<string | null>(null);
  const [coopConnectionError, setCoopConnectionError] = useState<string | null>(null);
  const [lanHostingInfo, setLanHostingInfo] = useState<{ addresses: string[]; port: number } | null>(null);
  const [lanHostingBusy, setLanHostingBusy] = useState(false);
  const [lanHostingError, setLanHostingError] = useState<string | null>(null);
  const [chronicles, setChronicles] = useState<ChronicleEntry[]>([
    {
      id: 'init_1',
      timestamp: 'Dawn',
      speaker: 'Aurelion',
      text: 'I pulled your soul from beyond the veil. Visit Oakhaven Guildhall NW or fortify the Hearth before dusk.',
      tone: 'god',
    },
  ]);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 120,
    maxHp: 120,
    stamina: 100,
    maxStamina: 100,
    mana: 80,
    maxMana: 80,
    hunger: 95,
    warmth: 95,
    level: 1,
    xp: 0,
    xpToNext: 100,
    gold: 1800,
    soulShards: 2,
    day: 1,
    season: 'spring',
    seasonLabel: 'Spring (1/7)',
    timeOfDay: 0.16,
    phaseLabel: 'Day',
    weather: 'clear',
    biomeLabel: 'Ashen Meadow',
    coords: { tx: HEARTH_TX, ty: HEARTH_TY },
    stealthing: false,
    blocking: false,
    activeHotbarIndex: 0,
    enemyCount: 0,
    colonistCount: 0,
    structuresCount: 0,
    killsTotal: 0,
    nearestNpcName: null,
    nearestNpcRole: null,
    nearestStationLabel: null,
    detectedClass: 'Traveler',
    skillPoints: 3,
    guildPoints: 10,
    talentPoints: 0,
    activeMount: 'none',
    townHint: null,
    zoneLabel: null,
    zoneKind: 'overworld',
    carryWeight: 0,
    carryCapacity: 195,
    overEncumbered: false,
    activeStrongholdName: null,
    ambientTemp: 14,
    wetness: 0,
    sheltered: false,
    coldResist: 0,
    isDead: false,
    activeRegionId: 'heartlands',
    regionName: 'Ashen Heartlands',
    regionSubtitle: 'Old Crown Shire & Hearth Sanctuary',
    regionClimate: 'temperate',
    discoveredRegions: ['heartlands'],
    snowyTileCount: 0,
    timedAction: null,
    hasHouse: false,
    hasBed: false,
    pregnancy: null,
    pendingAdoption: null,
    activeBoss: null,
    activeWorldEvent: null,
    eventDistanceTiles: null,
    eventDirection: null,
    activeMainQuest: null,
    activeTrackedQuest: null,
    originKind: 'humanoid',
    isAnimal: false,
    heroTitle: 'Summoned Traveler',
    monsterTownHint: null,
    demonKingDefeatedCount: 0,
    forageCooldown: 0,
    canForageLand: false,
    animalDualFavor: { kingdom: 10, monster: 10 },
    animalSkillCooldowns: {},
    classSkillCooldowns: {},
    activeClassBuffs: [],
    firstFlameShards: { order: 0, instinct: 0, balance: 0 },
    threefoldEnding: null,
    followerCount: 0,
    survivalBuffs: [],
    demolishMode: false,
    activeLawSettlement: null,
    totalRealmBounty: 0,
    activeBoat: null,
    nearestBoatName: null,
    playerFaction: null,
    activeTerritoryName: null,
    respawnTargets: [],
  });

  const [uiRevision, setUiRevision] = useState(0);
  const [milestoneBanner, setMilestoneBanner] = useState<{
    id: string;
    kicker: string;
    title: string;
    subtitle?: string;
    tone?: 'gold' | 'emerald' | 'crimson';
  } | null>(null);
  const milestoneTrackRef = useRef<{
    seeded: boolean;
    level: number;
    rank: string;
    regions: number;
    weather: string;
    mainReadyId: string | null;
    trackedReadyId: string | null;
  }>({
    seeded: false,
    level: 1,
    rank: getGuildRankLabel(10),
    regions: 1,
    weather: 'clear',
    mainReadyId: null,
    trackedReadyId: null,
  });

  const triggerMilestoneBanner = useCallback(
    (banner: { kicker: string; title: string; subtitle?: string; tone?: 'gold' | 'emerald' | 'crimson' }) => {
      const id = `mb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setMilestoneBanner({ id, ...banner });
    },
    []
  );

  useEffect(() => {
    if (!milestoneBanner) return;
    const t = window.setTimeout(() => {
      setMilestoneBanner((cur) => (cur?.id === milestoneBanner.id ? null : cur));
    }, 4600);
    return () => window.clearTimeout(t);
  }, [milestoneBanner]);

  useEffect(() => {
    if (screen !== 'PLAYING' || !simRef.current) {
      milestoneTrackRef.current.seeded = false;
      return;
    }
    const rank = getGuildRankLabel(hud.guildPoints ?? 0);
    const regions = hud.discoveredRegions?.length ?? 1;
    const mainReadyId: string | null = null;
    const trackedReadyId = hud.activeTrackedQuest?.completed ? hud.activeTrackedQuest.id : null;
    const prev = milestoneTrackRef.current;

    if (!prev.seeded) {
      milestoneTrackRef.current = {
        seeded: true,
        level: hud.level,
        rank,
        regions,
        weather: hud.weather,
        mainReadyId,
        trackedReadyId,
      };
      return;
    }

    if (hud.level > prev.level) {
      triggerMilestoneBanner({
        kicker: 'Level Ascended',
        title: `Level ${hud.level} · ${hud.detectedClass}`,
        subtitle: `${hud.heroTitle} grows stronger across ${hud.regionName}`,
        tone: 'gold',
      });
    } else if (rank !== prev.rank) {
      sfx.waxStamp();
      triggerMilestoneBanner({
        kicker: "Adventurers' Guild Promotion",
        title: rank,
        subtitle: 'New bounties, prestige & frontier commissions unlocked',
        tone: 'gold',
      });
    } else if (regions > prev.regions) {
      sfx.pageTurn();
      triggerMilestoneBanner({
        kicker: 'New Province Charted',
        title: hud.regionName,
        subtitle: hud.regionSubtitle,
        tone: 'emerald',
      });
    } else if (hud.weather === 'blood_moon' && prev.weather !== 'blood_moon') {
      triggerMilestoneBanner({
        kicker: 'Crimson Omen',
        title: 'The Blood Moon Rises',
        subtitle: 'Fiercer beasts prowl the frontier until dawn',
        tone: 'crimson',
      });
    } else if (trackedReadyId && trackedReadyId !== prev.trackedReadyId) {
      sfx.waxStamp();
      const qTitle = hud.activeTrackedQuest?.title;
      triggerMilestoneBanner({
        kicker: 'Commission Fulfilled',
        title: qTitle ?? 'Contract Complete',
        subtitle: 'Return to the patron or open Journal (M) to claim reward',
        tone: 'emerald',
      });
    }

    milestoneTrackRef.current = {
      seeded: true,
      level: hud.level,
      rank,
      regions,
      weather: hud.weather,
      mainReadyId,
      trackedReadyId,
    };
  }, [
    screen,
    hud.level,
    hud.guildPoints,
    hud.discoveredRegions,
    hud.weather,
    hud.activeTrackedQuest,
    hud.detectedClass,
    hud.heroTitle,
    hud.regionName,
    hud.regionSubtitle,
    triggerMilestoneBanner,
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const characterViewRef = useRef<{
    sim: GameSimulation | null;
    rev: number;
    uiRev: number;
    view: CharacterSave | null;
  }>({ sim: null, rev: -1, uiRev: -1, view: null });

  const getMinimapSnapshot = useCallback(
    () => (simRef.current ? simRef.current.getMinimapSnapshot(24) : null),
    []
  );

  const addChronicle = useCallback(
    (speaker: string, text: string, tone: ChronicleEntry['tone']) => {
      setChronicles((prev) => [
        ...prev.slice(-18),
        {
          id: `ch_${Date.now()}_${Math.random()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          speaker,
          text,
          tone,
        },
      ]);
    },
    []
  );

  const persistCurrentProgress = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.markCharacterDirty();
    const updatedChars = upsertCharacter(sim.character);
    setCharacters(updatedChars);
    if (!coopRoomCode) {
      const updatedWorlds = upsertWorld(sim.exportWorldState());
      setWorlds(updatedWorlds);
    }
  }, [coopRoomCode]);

  const setLanHosting = useCallback(async (enabled: boolean) => {
    if (!window.myPixelLifeDesktop) return;
    setLanHostingBusy(true);
    setLanHostingError(null);
    try {
      const result = await window.myPixelLifeDesktop.setLanHosting(enabled);
      if (!result.ok) {
        setLanHostingError(result.error || 'Could not change LAN hosting.');
        return;
      }
      setLanHostingInfo(result.enabled ? { addresses: result.addresses, port: result.port } : null);
    } catch (error) {
      setLanHostingError(error instanceof Error ? error.message : 'Could not change LAN hosting.');
    } finally {
      setLanHostingBusy(false);
    }
  }, []);

  const launchSimulation = useCallback(
    (char: CharacterSave, world: WorldSave, roomToJoin?: string, serverAddress?: string) => {
      mpRef.current?.disconnect();
      setCoopRoomCode(roomToJoin || null);
      setCoopConnectionError(null);
      sfx.startMusic('day', world.activeRegionId ?? 'heartlands');

      const mp = new MultiplayerClient({
        onStatusChange: (connected, code) => {
          setCoopConnected(connected);
          setCoopRoomCode(code);
        },
        onConnectionError: setCoopConnectionError,
        onRoomInit: (data) => {
          const sim = simRef.current;
          if (!sim) return;
          sim.isMultiplayerHost = data.isHost;
          if (!data.isHost) {
            sim.worldSave.seed = data.seed;
            sim.worldSave.day = data.day;
            sim.worldSave.timeOfDay = data.timeOfDay;
            sim.worldSave.weather = data.weather;
            sim.worldSave.tileOverrides = data.tileOverrides;
            sim.worldSave.crops = data.crops;
            sim.worldSave.depletedNodes = data.depletedNodes ?? {};
            sim.initFromSaves();
          }
          sim.remotePlayers.clear();
          for (const rp of data.players) {
            sim.remotePlayers.set(rp.id, rp);
          }
          addChronicle(
            'Co-op',
            `Joined bastion ${data.roomCode} (${data.isHost ? 'Host' : 'Ally'}).`,
            'coop'
          );
        },
        onBecomeHost: () => {
          if (simRef.current) simRef.current.isMultiplayerHost = true;
        },
        onPlayerJoined: (rp) => {
          simRef.current?.remotePlayers.set(rp.id, rp);
          addChronicle('Co-op', `${rp.name} stepped through the Hearth portal.`, 'coop');
        },
        onPlayerLeft: (pid) => {
          simRef.current?.remotePlayers.delete(pid);
        },
        onPlayerSync: (rp) => {
          simRef.current?.remotePlayers.set(rp.id, rp);
        },
        onTileSet: (ov) => {
          const sim = simRef.current;
          if (!sim) return;
          sim.applyRemoteTileOverride(ov);
        },
        onCropUpdate: (crop, remove) => {
          const sim = simRef.current;
          if (!sim) return;
          if (remove) sim.crops.delete(`${crop.tx},${crop.ty}`);
          else sim.crops.set(`${crop.tx},${crop.ty}`, crop);
        },
        onNodeDeplete: ({ nodeId, tx, ty, readyDay }) => {
          simRef.current?.applyRemoteNodeDepletion(nodeId, tx, ty, readyDay);
        },
        onClockSync: (day, timeOfDay, weather) => {
          const sim = simRef.current;
          if (!sim || sim.isMultiplayerHost) return;
          sim.worldSave.day = day;
          sim.worldSave.timeOfDay = timeOfDay;
          sim.worldSave.weather = weather;
        },
        onChatMsg: (sender, text) => {
          addChronicle(sender, text, 'coop');
        },
        onBirdDeliver: (data) => {
          simRef.current?.receiveCoopBirdFlight(data);
          setUiRevision((v) => v + 1);
        },
      });
      mpRef.current = mp;

      const sim = new GameSimulation(
        JSON.parse(JSON.stringify(char)) as CharacterSave,
        JSON.parse(JSON.stringify(world)) as WorldSave,
        {
          onHudUpdate: (snapshot) => setHud(snapshot),
          onOpenNpc: (npc) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveNpc(npc);
          },
          onOpenChild: (child) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveChild(child);
          },
          onOpenWorkstation: (kind, tile) => {
            if (
              simRef.current &&
              isAnimalRace(simRef.current.character.race) &&
              kind !== 'guild_board' &&
              kind !== 'mirror' &&
              kind !== 'beast_groomer' &&
              kind !== 'raven_coop'
            ) {
              simRef.current.paused = false;
              addChronicle(
                'Wild Instincts',
                'Wild animals use Instinct Skills & Forage rather than mortal crafting benches.',
                'system'
              );
              return;
            }
            if (simRef.current) simRef.current.paused = true;
            if (kind === 'guild_board') {
              setActiveStationTile(null);
              setActiveModal('guild');
            } else if (kind === 'mirror') {
              setActiveStationTile(null);
              setStudioMode('mirror');
              setStudioAnvilOnly(false);
              setStudioTarget({ tab: 'hero' });
              setActiveModal('pixel');
            } else if (kind === 'beast_groomer') {
              setActiveStationTile(null);
              setStudioMode('groomer');
              setStudioAnvilOnly(false);
              setStudioTarget({ tab: 'mount' });
              setActiveModal('pixel');
            } else if (kind === 'alchemy_altar') {
              setActiveStationTile(null);
              setStudioMode('altar');
              setStudioAnvilOnly(false);
              setStudioTarget({ tab: 'spell' });
              setActiveModal('pixel');
            } else if (kind === 'raven_coop') {
              setActiveStationTile(null);
              setMessengerTab('elders');
              setActiveModal('messenger');
            } else {
              setActiveStationTile(tile ?? null);
              setActiveStation(kind);
            }
          },
          onOpenChest: (chestKey) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveChestKey(chestKey);
          },
          onOpenDeedSign: (building, townName, factionId) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveDeedSign({ building: { ...building }, townName, factionId });
          },
          onOpenStrongholdBanner: (marker) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveStrongholdBanner({ ...marker });
          },
          onOpenAtlas: () => {
            if (simRef.current) simRef.current.paused = true;
            setActiveModal('atlas');
          },
          onScriptedEvent: (ev) => {
            if (simRef.current) simRef.current.paused = true;
            setActiveScriptedEvent(ev);
          },
          onStartFishing: () => {
            if (simRef.current) simRef.current.paused = true;
            setFishingOpen(true);
          },
          onChronicle: addChronicle,
          onSyncTile: (ov) => mp.send({ type: 'tile:set', ...ov }),
          onSyncCrop: (crop, remove) =>
            mp.send({
              type: 'crop:update',
              tx: crop.tx,
              ty: crop.ty,
              cropType: crop.type,
              stage: crop.stage,
              growthProgress: crop.growthProgress,
              watered: crop.watered,
              remove,
            }),
          onDepleteNode: (payload) => mp.send({ type: 'node:deplete', ...payload }),
          onSyncPlayer: (payload) =>
            mp.send({
              type: 'player:sync',
              ...payload,
              sprite: simRef.current?.character.sprite ?? [],
              race: simRef.current?.character.race ?? 'human',
              gender: simRef.current?.character.gender ?? 'male',
            }),
          onSyncClock: (day, timeOfDay, weather) =>
            mp.send({ type: 'world:clock', day, timeOfDay, weather }),
          onSaveProgress: persistCurrentProgress,
        }
      );

      simRef.current = sim;
      setScreen('PLAYING');
      setActiveModal(null);
      setActiveNpc(null);
      setActiveChild(null);
      setActiveStation(null);
      setActiveDeedSign(null);
      setActiveStrongholdBanner(null);
      setActiveScriptedEvent(null);
      setFishingOpen(false);
      sim.showHillStairIndicators = loadGameOptions().showHillStairIndicators;
      const shouldShowIntro = !world.introSeen;
      if (shouldShowIntro) {
        sim.paused = true;
      }
      setOriginIntroOpen(shouldShowIntro);

      if (roomToJoin) {
        mp.connect(roomToJoin, {
          playerId: char.id,
          name: char.name,
          seed: world.seed,
          sharedWorld: createSharedWorldSnapshot(world),
          x: sim.player.x,
          y: sim.player.y,
          hp: sim.player.hp,
          maxHp: char.stats.maxHp,
          sprite: char.sprite,
          race: char.race,
          gender: char.gender ?? 'male',
        }, serverAddress);
      }
    },
    [addChronicle, persistCurrentProgress]
  );

  useEffect(() => {
    if (simRef.current) {
      simRef.current.showHillStairIndicators = gameOptions.showHillStairIndicators;
    }
  }, [gameOptions.showHillStairIndicators]);

  // Persist exact tile & pixel coordinates cleanly whenever the user leaves or reloads mid-session
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const flushSave = () => {
      persistCurrentProgress();
    };
    window.addEventListener('beforeunload', flushSave);
    window.addEventListener('pagehide', flushSave);
    return () => {
      window.removeEventListener('beforeunload', flushSave);
      window.removeEventListener('pagehide', flushSave);
    };
  }, [screen, persistCurrentProgress]);

  // Sync simulation pause state whenever any modal is open
  useEffect(() => {
    if (!simRef.current) return;
    simRef.current.paused = Boolean(
      activeModal ||
        activeNpc ||
        activeChild ||
        activeStation ||
        activeChestKey ||
        activeDeedSign ||
        activeStrongholdBanner ||
        activeScriptedEvent ||
        fishingOpen ||
        originIntroOpen
    );
    if (simRef.current.paused) {
      simRef.current.clearInputs();
    }
  }, [
    activeModal,
    activeNpc,
    activeChild,
    activeStation,
    activeChestKey,
    activeDeedSign,
    activeStrongholdBanner,
    activeScriptedEvent,
    fishingOpen,
    originIntroOpen,
  ]);

  // Isolated 60fps Canvas Loop + Window Input Listeners
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      const sim = simRef.current;
      if (!sim) return;

      if (k === 'escape') {
        if (originIntroOpen || activeScriptedEvent) return;
        if (activeStrongholdBanner) setActiveStrongholdBanner(null);
        else if (activeDeedSign) setActiveDeedSign(null);
        else if (activeNpc) setActiveNpc(null);
        else if (activeChild) setActiveChild(null);
        else if (activeChestKey) setActiveChestKey(null);
        else if (activeStation) {
          setActiveStation(null);
          setActiveStationTile(null);
        } else if (fishingOpen) setFishingOpen(false);
        else if (activeModal) setActiveModal(null);
        else if (openBagIndicesRef.current.length > 0) setOpenBagIndices([]);
        else if (sim.demolishMode) sim.setDemolishMode(false);
        else setActiveModal('pause');
        return;
      }

      // Allow toggling WoW-style bags even while Character panel is open
      if (
        k === 'b' &&
        (!activeModal || activeModal === 'character') &&
        !activeNpc &&
        !activeChild &&
        !activeStation &&
        !activeChestKey &&
        !activeDeedSign &&
        !activeStrongholdBanner &&
        !activeScriptedEvent &&
        !fishingOpen &&
        !originIntroOpen
      ) {
        toggleAllBags();
        return;
      }

      if (k === 'i' && activeModal === 'character') {
        setActiveModal(null);
        return;
      }
      if (k === 't' && activeModal === 'character' && !isAnimalRace(sim.character.race)) {
        if (characterInitialTab === 'talents') {
          setActiveModal(null);
        } else {
          setCharacterInitialTab('talents');
        }
        return;
      }
      if (k === 'l' && activeModal === 'laws') {
        setActiveModal(null);
        return;
      }

      if (
        activeModal ||
        activeNpc ||
        activeChild ||
        activeStation ||
        activeChestKey ||
        activeDeedSign ||
        activeStrongholdBanner ||
        activeScriptedEvent ||
        fishingOpen ||
        originIntroOpen
      ) {
        return;
      }

      if (k >= '1' && k <= '9') {
        const nextIdx = Number(k) - 1;
        const alreadyActive = sim.activeHotbarIndex === nextIdx;
        sim.activeHotbarIndex = nextIdx;
        const slot = sim.character.hotbar[nextIdx];
        if (alreadyActive && slot && slot.kind === 'class_skill') {
          sim.performClassSkill(slot.skillId, sim.mouse.worldX, sim.mouse.worldY);
        }
        sim.emitHud();
        return;
      }
      if (k === 'k') {
        if (isAnimalRace(sim.character.race)) {
          setCharacterInitialTab('sheet');
          setActiveModal('character');
        } else {
          setActiveModal('craft');
        }
        return;
      }
      if (k === 'g') { setActiveModal('garrison'); return; }
      if (k === 'o') { setActiveModal('settlement'); return; }
      if (k === 'm') { setActiveModal('quests'); return; }
      if (k === 'i') {
        setCharacterInitialTab('sheet');
        setActiveModal('character');
        return;
      }
      if (k === 't' && !isAnimalRace(sim.character.race)) {
        setCharacterInitialTab('talents');
        setActiveModal('character');
        return;
      }
      if (k === 'j') { setActiveModal('guild'); return; }
      if (k === 'l') { setActiveModal('laws'); return; }
      if (k === 'x' && !isAnimalRace(sim.character.race)) {
        sim.setDemolishMode(!sim.demolishMode);
        return;
      }
      if (k === 'u') { setActiveModal('bestiary'); return; }
      if (k === 'n') { setActiveModal('atlas'); return; }
      if (k === 'v') {
        sim.toggleMount();
        persistCurrentProgress();
        setUiRevision((v) => v + 1);
        return;
      }
      if (k === 'tab') {
        e.preventDefault();
        setMinimapOpen((v) => !v);
        return;
      }
      if (k === 'q') {
        if (sim.quickUseProvision()) {
          persistCurrentProgress();
          sim.emitHud();
          setUiRevision((v) => v + 1);
        }
        return;
      }
      if (k === 'z') {
        if (sim.forageWildLand()) {
          persistCurrentProgress();
          sim.emitHud();
          setUiRevision((v) => v + 1);
        }
        return;
      }
      if (k === 'e') { sim.handleInteract(); return; }
      if (k === ' ') { e.preventDefault(); sim.handleDash(); return; }
      if (k === 'r') {
        if (isAnimalRace(sim.character.race)) {
          const skillSlot = sim.character.hotbar.find((sl) => sl?.kind === 'animal_skill');
          const fallbackSkill = getAnimalSkillsForRace(sim.character.race)[0]?.id;
          const skillId = skillSlot?.kind === 'animal_skill' ? skillSlot.skillId : fallbackSkill;
          if (skillId) {
            sim.performAnimalSkill(skillId, sim.mouse.worldX, sim.mouse.worldY);
          }
          return;
        }
        const sp = sim.character.spells.find((s) => s.id === sim.character.equippedSpellId) || sim.character.spells[0];
        if (sp) sim.castSpell(sp, sim.mouse.worldX, sim.mouse.worldY);
        return;
      }

      sim.keys.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current?.keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      simRef.current?.clearInputs();
    };

    const onGlobalMouseUp = (e: MouseEvent) => {
      const s = simRef.current;
      if (!s) return;
      if (e.button === 0) s.mouse.leftDown = false;
      else if (e.button === 2) s.mouse.rightDown = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('mouseup', onGlobalMouseUp);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const elapsed = now - last;
      last = now;
      if (!document.hidden) {
        const dt = Math.min(Math.max(elapsed, 0) / 1000, 0.05);
        if (dt > 0) {
          simRef.current?.step(dt, canvasRef.current);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mouseup', onGlobalMouseUp);
    };
  }, [
    screen,
    activeModal,
    characterInitialTab,
    activeNpc,
    activeChild,
    activeStation,
    activeChestKey,
    activeDeedSign,
    activeStrongholdBanner,
    activeScriptedEvent,
    fishingOpen,
    originIntroOpen,
    persistCurrentProgress,
    toggleAllBags,
  ]);

  const activeTitleChar = characters.find((c) => c.id === selectedCharId) || characters[0];

  const handleToggleMusic = () => {
    const activeMood = screen === 'TITLE_MENU' ? 'menu' : sfx.getMusicMood();
    sfx.startMusic(
      activeMood === 'menu' && screen !== 'TITLE_MENU' ? 'day' : activeMood,
      simRef.current?.activeRegionId ?? 'heartlands'
    );
    const enabled = sfx.toggleMusic();
    setMusicEnabled(enabled);
  };

  const handleNextMusicTrack = () => {
    const next = sfx.nextMusicTrack();
    if (simRef.current) {
      simRef.current.emitHud();
    }
    addChronicle(
      'Bardic Playlist',
      `Now playing "${next.title}" (${next.index + 1}/${next.total} · ${next.subtitle}).`,
      'system'
    );
  };

  if (screen === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          characters={characters}
          selectedCharId={selectedCharId}
          onSelectChar={setSelectedCharId}
          onCreateChar={(name: string, race: RaceId, gender: CharacterGender) => {
            const nc = createDefaultCharacter(name, 'Hearthbound', race, gender);
            const list = upsertCharacter(nc);
            setCharacters(list);
            setSelectedCharId(nc.id);
          }}
          onDeleteChar={(id: string) => {
            const list = deleteCharacter(id);
            setCharacters(list);
            setSelectedCharId(list[0].id);
          }}
          worlds={worlds}
          selectedWorldId={selectedWorldId}
          onSelectWorld={setSelectedWorldId}
          onDeleteWorld={(id: string) => {
            const list = deleteWorld(id);
            setWorlds(list);
            if (selectedWorldId === id) {
              setSelectedWorldId(list.length > 0 ? list[0].id : 'new');
            }
          }}
          onStartNewJourney={({ useExistingHero, heroName, race, gender, worldName, seed }) => {
            let hero = activeTitleChar;
            if (!useExistingHero || !hero) {
              const nc = createDefaultCharacter(heroName, 'Cinderbound', race, gender);
              const list = upsertCharacter(nc);
              setCharacters(list);
              setSelectedCharId(nc.id);
              hero = nc;
            }
            const world = createNewWorldSave(worldName, seed);
            // Prologue slideshow already played immediately before character creation
            world.introSeen = true;
            const updatedWorlds = upsertWorld(world);
            setWorlds(updatedWorlds);
            setSelectedWorldId(world.id);
            launchSimulation(hero, world);
          }}
          onLoadWorld={(worldId) => {
            const world = worlds.find((w) => w.id === worldId);
            if (!world) return;
            if (world.introSeen === undefined) {
              world.introSeen = true;
            }
            setSelectedWorldId(world.id);
            launchSimulation(activeTitleChar, world);
          }}
          onStartCoop={(roomCode, seed, serverAddress) => {
            const world = createNewWorldSave(`Co-op ${roomCode}`, seed);
            world.introSeen = true;
            launchSimulation(activeTitleChar, world, roomCode, serverAddress);
          }}
          lanHostingAvailable={Boolean(window.myPixelLifeDesktop)}
          lanHosting={lanHostingInfo}
          lanHostingBusy={lanHostingBusy}
          lanHostingError={lanHostingError}
          onSetLanHosting={(enabled) => void setLanHosting(enabled)}
          onOpenPixelStudioOnTitle={() => {
            setStudioTarget(undefined);
            setTitlePixelOpen(true);
          }}
          musicEnabled={musicEnabled}
          onToggleMusic={handleToggleMusic}
          muted={muted}
          onToggleMute={handleToggleMute}
          showHillStairIndicators={gameOptions.showHillStairIndicators}
          onToggleHillStairIndicators={toggleHillStairIndicators}
          onMenuInteract={() => sfx.startMusic('menu')}
        />

        {titlePixelOpen && activeTitleChar && (
          <PixelStudioModal
            character={activeTitleChar}
            initialTarget={studioTarget}
            studioMode="mirror"
            canSpendMaterials={false}
            onSaveHeroSprite={(sprite: PixelGrid16) => {
              const updated = { ...activeTitleChar, sprite: [...sprite] };
              setCharacters(upsertCharacter(updated));
            }}
            onChangeHeroGender={(gender: CharacterGender) => {
              const updated: CharacterSave = {
                ...activeTitleChar,
                gender,
                paperDollViews: undefined,
              };
              setCharacters(upsertCharacter(updated));
            }}
            onSaveHeroViews={(views) => {
              const updated: CharacterSave = {
                ...activeTitleChar,
                paperDollViews: {
                  left: [...views.left],
                  center: [...views.center],
                  right: [...views.right],
                },
              };
              setCharacters(upsertCharacter(updated));
            }}
            onSaveItemSprite={(kind, id, sprite) => {
              const copy = [...sprite];
              let updated = { ...activeTitleChar };
              if (kind === 'weapon') {
                updated.weapons = updated.weapons.map((w) => (w.id === id && !w.isUnique ? { ...w, sprite: copy } : w));
              } else if (kind === 'shield') {
                updated.shields = updated.shields.map((s) => (s.id === id && !s.isUnique ? { ...s, sprite: copy } : s));
              } else if (kind === 'armor') {
                updated.armors = updated.armors.map((a) => (a.id === id && !a.isUnique ? { ...a, sprite: copy } : a));
              } else if (kind === 'spell') {
                updated.spells = updated.spells.map((sp) => (sp.id === id && !sp.isUnique ? { ...sp, sprite: copy } : sp));
              }
              setCharacters(upsertCharacter(updated));
              return true;
            }}
            onForgeWeapon={(w: WeaponDef, _cost: ForgeCost, equipSlot: 'main' | 'offhand' = 'main') => {
              const mainW = activeTitleChar.weapons.find((x) => x.id === activeTitleChar.equippedWeaponId);
              const asOffhand = equipSlot === 'offhand' && canDualWieldWeapon(w) && !isTwoHandedWeapon(mainW);
              const twoHand = !asOffhand && isTwoHandedWeapon(w);
              const updated: CharacterSave = {
                ...activeTitleChar,
                weapons: [...activeTitleChar.weapons, w],
                equippedWeaponId: asOffhand ? activeTitleChar.equippedWeaponId : w.id,
                equippedShieldId: twoHand || asOffhand ? null : activeTitleChar.equippedShieldId,
                equippedOffhandWeaponId: asOffhand
                  ? w.id
                  : twoHand
                    ? null
                    : activeTitleChar.equippedOffhandWeaponId,
              };
              setCharacters(upsertCharacter(updated));
              return true;
            }}
            onCraftShield={(sh: ShieldDef) => {
              const mainW = activeTitleChar.weapons.find((x) => x.id === activeTitleChar.equippedWeaponId);
              const canEquip = !isTwoHandedWeapon(mainW);
              const updated: CharacterSave = {
                ...activeTitleChar,
                shields: [...activeTitleChar.shields, sh],
                equippedShieldId: canEquip ? sh.id : activeTitleChar.equippedShieldId,
                equippedOffhandWeaponId: canEquip ? null : activeTitleChar.equippedOffhandWeaponId,
              };
              setCharacters(upsertCharacter(updated));
              return true;
            }}
            onForgeArmor={(ar: ArmorDef) => {
              const updated: CharacterSave = {
                ...activeTitleChar,
                armors: [...activeTitleChar.armors, ar],
                equippedArmor: { ...activeTitleChar.equippedArmor, [ar.slot]: ar.id },
              };
              setCharacters(upsertCharacter(updated));
              return true;
            }}
            onWeaveSpell={(sp: SpellDef) => {
              const updated = {
                ...activeTitleChar,
                spells: [...activeTitleChar.spells, sp],
                equippedSpellId: sp.id,
              };
              setCharacters(upsertCharacter(updated));
              return true;
            }}
            onClose={() => setTitlePixelOpen(false)}
          />
        )}
      </>
    );
  }

  const sim = simRef.current;
  let characterView: CharacterSave | null = null;
  if (sim) {
    const cache = characterViewRef.current;
    if (
      cache.sim !== sim ||
      cache.rev !== sim.characterRevision ||
      cache.uiRev !== uiRevision ||
      !cache.view
    ) {
      cache.sim = sim;
      cache.rev = sim.characterRevision;
      cache.uiRev = uiRevision;
      cache.view = cloneCharacterView(sim.character);
    }
    characterView = cache.view;
  }

  const canPayForgeCost = (cost: ForgeCost) => {
    if (!sim) return false;
    return (
      sim.getItemCount('wood') >= cost.wood &&
      sim.getItemCount('iron_ingot') >= cost.iron_ingot &&
      sim.getItemCount('runesteel_ingot') >= cost.runesteel_ingot &&
      sim.getItemCount('runestone') >= cost.runestone
    );
  };

  const spendForgeCost = (cost: ForgeCost) => {
    if (!sim) return;
    sim.consumeItem('wood', cost.wood);
    sim.consumeItem('iron_ingot', cost.iron_ingot);
    sim.consumeItem('runesteel_ingot', cost.runesteel_ingot);
    sim.consumeItem('runestone', cost.runestone);
  };

  const equipMainWeaponById = (id: string) => {
    if (!sim) return;
    if (isAnimalRace(sim.character.race) && !id.startsWith('w_natural_')) {
      addChronicle('Wild Beast Form', 'Wild animals cannot equip forged humanoid gear.', 'system');
      return;
    }
    const targetW = sim.character.weapons.find((w) => w.id === id);
    if (!targetW) return;
    const twoHand = isTwoHandedWeapon(targetW);
    const sameAsOffhand = sim.character.equippedOffhandWeaponId === id;
    const simulated: CharacterSave = {
      ...sim.character,
      equippedWeaponId: id,
      equippedShieldId: twoHand ? null : sim.character.equippedShieldId,
      equippedOffhandWeaponId: twoHand || sameAsOffhand ? null : sim.character.equippedOffhandWeaponId,
    };
    if (solveBackpackLayout(simulated).overflow.length > 0) {
      addChronicle('Backpack Full', 'No space in pack for swapped-out weapon or offhand gear.', 'system');
      return;
    }
    const hadOffhand = Boolean(sim.character.equippedShieldId || sim.character.equippedOffhandWeaponId);
    sim.character.equippedWeaponId = id;
    if (twoHand) {
      sim.character.equippedShieldId = null;
      sim.character.equippedOffhandWeaponId = null;
      if (hadOffhand) {
        addChronicle('Two-Handed Grip', `${targetW.name} requires both hands — offhand gear stowed in pack.`, 'system');
      }
    } else if (sameAsOffhand) {
      sim.character.equippedOffhandWeaponId = null;
    }
    sim.character.hotbar[0] = { kind: 'weapon', refId: id };
    sim.activeHotbarIndex = 0;
    persistCurrentProgress();
    sim.emitHud();
    setUiRevision((v) => v + 1);
  };

  const equipShieldById = (id: string | null) => {
    if (!sim) return;
    if (id !== null && isAnimalRace(sim.character.race)) {
      addChronicle('Wild Beast Form', 'Wild animals cannot equip forged humanoid gear.', 'system');
      return;
    }
    if (id !== null) {
      const mainW = sim.character.weapons.find((w) => w.id === sim.character.equippedWeaponId);
      if (isTwoHandedWeapon(mainW)) {
        addChronicle('Two-Handed Grip', 'Cannot equip a shield while wielding a two-handed weapon.', 'system');
        return;
      }
    }
    const simulated: CharacterSave = {
      ...sim.character,
      equippedShieldId: id,
      equippedOffhandWeaponId: id ? null : sim.character.equippedOffhandWeaponId,
    };
    if (solveBackpackLayout(simulated).overflow.length > 0) {
      addChronicle('Backpack Full', 'No space in pack to stow offhand gear.', 'system');
      return;
    }
    sim.character.equippedShieldId = id;
    if (id) sim.character.equippedOffhandWeaponId = null;
    persistCurrentProgress();
    sim.emitHud();
    setUiRevision((v) => v + 1);
  };

  const equipOffhandWeaponById = (id: string | null) => {
    if (!sim) return;
    if (id !== null && isAnimalRace(sim.character.race)) {
      addChronicle('Wild Beast Form', 'Wild animals cannot equip forged humanoid gear.', 'system');
      return;
    }
    if (id !== null) {
      const offW = sim.character.weapons.find((w) => w.id === id);
      if (!canDualWieldWeapon(offW)) {
        addChronicle('Offhand Restricted', 'Only one-handed melee weapons can be wielded in your offhand.', 'system');
        return;
      }
      const mainW = sim.character.weapons.find((w) => w.id === sim.character.equippedWeaponId);
      if (isTwoHandedWeapon(mainW)) {
        addChronicle('Two-Handed Grip', 'Switch to a one-handed weapon before dual wielding.', 'system');
        return;
      }
      if (id === sim.character.equippedWeaponId) {
        addChronicle('Already Equipped', 'That weapon is already equipped in your main hand.', 'system');
        return;
      }
    }
    const simulated: CharacterSave = {
      ...sim.character,
      equippedOffhandWeaponId: id,
      equippedShieldId: id ? null : sim.character.equippedShieldId,
    };
    if (solveBackpackLayout(simulated).overflow.length > 0) {
      addChronicle('Backpack Full', 'No space in pack to stow swapped-out offhand gear.', 'system');
      return;
    }
    sim.character.equippedOffhandWeaponId = id;
    if (id) sim.character.equippedShieldId = null;
    persistCurrentProgress();
    sim.emitHud();
    setUiRevision((v) => v + 1);
  };

  const craftRecipeById = (recipeId: string, fromStation?: WorkstationKind, batchCount = 1): boolean => {
    if (!sim) return false;
    if (isAnimalRace(sim.character.race)) {
      addChronicle(
        'Wild Beast Form',
        'Wild animals live off natural foraging and cannot craft at mortal benches.',
        'system'
      );
      return false;
    }
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    const effectiveStation = fromStation === 'hearth' ? 'campfire' : fromStation;
    if (rec.station && rec.station !== effectiveStation) {
      const stationNames: Record<CraftingStationId, string> = {
        campfire: 'Campfire or Hearth',
        bakery_oven: 'Medieval Bakery Oven',
        smelter: 'Stone Smelter',
        forge: 'Bastion Forge',
        anvil: 'Runic Anvil',
        mill: 'Granite Millstone',
        carpenter_bench: 'Carpenter Bench',
        mason_bench: "Stonemason's Bench",
        tanning_vat: 'Tanning Vat',
        loom_bench: "Weaver's Loom",
        butcher_block: 'Butcher Block',
        smoke_rack: 'Smoke Rack',
        drying_rack: 'Drying Rack',
        salting_barrel: 'Brine Barrel',
        brewing_vat: 'Brewing Vat',
        apiary: 'Apiary Skep',
        apothecary_bench: 'Apothecary Bench',
      };
      addChronicle(
        'Workstation Required',
        `Use a ${stationNames[rec.station]} (press E nearby) to craft ${rec.outputArmor?.name ?? ITEM_CATALOG[rec.outputId]?.name ?? rec.outputId}.`,
        'system'
      );
      return false;
    }
    if (!isRecipeDiscovered(sim.character, rec.id)) {
      const hint = DISCOVERABLE_RECIPE_HINTS[rec.id]?.hint ?? 'Learn from a village mentor or recipe book.';
      addChronicle('Recipe Undiscovered', hint, 'system');
      return false;
    }
    if (rec.requiredBlueprint && !(sim.character.knownBlueprints ?? []).includes(rec.requiredBlueprint)) {
      const bpName = BLUEPRINT_DEFS[rec.requiredBlueprint]?.name ?? rec.requiredBlueprint;
      addChronicle('Blueprint Required', `Study "${bpName}" from a village mentor before crafting this.`, 'system');
      return false;
    }
    const qty = rec.outputArmor ? 1 : Math.max(1, Math.min(99, Math.floor(batchCount)));
    if (!rec.ingredients.every((ing) => sim.getItemCount(ing.id) >= ing.count * qty)) return false;

    const skillKey = getRecipeProfessionSkill(rec);
    const profLevel = getProfessionLevel(sim.character, skillKey);
    const freshSamples: number[] = [];
    for (const ing of rec.ingredients) {
      const inv = sim.character.inventory.find((i) => i.id === ing.id);
      if (inv?.perishDays) {
        freshSamples.push(inv.freshness ?? 100);
      }
    }
    const avgIngredientFreshness =
      freshSamples.length > 0
        ? freshSamples.reduce((a, b) => a + b, 0) / freshSamples.length
        : 100;
    const computedQuality = computeFoodCraftQuality({
      skillLevel: profLevel,
      avgIngredientFreshness,
      usedWorkstation: Boolean(rec.station),
    });
    const originTown = hud.townHint ?? hud.zoneLabel ?? 'Bastion Hearth';
    const craftHistory: CraftHistory = {
      craftedBy: sim.character.name,
      qualityLabel: FOOD_QUALITY_META[computedQuality].label,
      originTown,
      crafterLevel: profLevel,
      craftedDay: sim.worldSave.day,
    };

    const simulatedChar: CharacterSave = {
      ...sim.character,
      inventory: sim.character.inventory
        .map((item) => {
          const used = rec.ingredients.find((ing) => ing.id === item.id);
          return used ? { ...item, count: item.count - used.count * qty } : { ...item };
        })
        .filter((item) => item.count > 0),
    };
    if (rec.outputArmor) {
      const sz = getArmorGridSize(rec.outputArmor.slot);
      const canAutoEquipArmor =
        !sim.character.equippedArmor[rec.outputArmor.slot] && !isAnimalRace(sim.character.race);
      if (!canAutoEquipArmor && !canFitRectInPack(simulatedChar, sz.w, sz.h)) {
        addChronicle('Backpack Full', 'No room in your pack for crafted armor. Drop items or buy a bigger pack.', 'system');
        return false;
      }
      rec.ingredients.forEach((ing) => sim.consumeItem(ing.id, ing.count));
      const armorQuality: CraftQuality =
        computedQuality === 'masterwork'
          ? 'masterwork'
          : computedQuality === 'excellent' || computedQuality === 'good'
            ? 'fine'
            : computedQuality === 'poor'
              ? 'crude'
              : 'standard';
      const craftedArmor: ArmorDef = {
        id: `a_craft_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        name: rec.outputArmor.name,
        slot: rec.outputArmor.slot,
        material: rec.outputArmor.material,
        defense: rec.outputArmor.defense,
        hpBonus: rec.outputArmor.hpBonus,
        warmthBonus: rec.outputArmor.warmthBonus,
        arcanaBonus: 0,
        stealthBonus: rec.outputArmor.stealthBonus,
        quality: armorQuality,
        valueGold: appraiseEquipmentValue(
          { material: rec.outputArmor.material, quality: armorQuality, temperLevel: 0 },
          'armor'
        ),
        sprite: [...rec.outputArmor.sprite],
        crafted: true,
        craftHistory,
      };
      sim.character.armors.push(craftedArmor);
      if (canAutoEquipArmor) {
        sim.character.equippedArmor[rec.outputArmor.slot] = craftedArmor.id;
      }
      sim.advanceQuestProgress('craft', rec.id, 1);
      sim.grantProfessionXp(skillKey, 16);
      sfx.build();
      persistCurrentProgress();
      sim.emitHud();
      setUiRevision((v) => v + 1);
      return true;
    }
    if (!canFitItemInPack(simulatedChar, rec.outputId)) {
      addChronicle('Backpack Full', 'No room in your pack for crafted goods. Drop items or buy a bigger pack.', 'system');
      return false;
    }
    rec.ingredients.forEach((ing) => sim.consumeItem(ing.id, ing.count * qty));
    const outDef = ITEM_CATALOG[rec.outputId];
    const isConsumableOut = outDef?.category === 'consumable';
    sim.addItem(
      rec.outputId,
      rec.outputCount * qty,
      isConsumableOut && outDef?.perishDays ? Math.round(avgIngredientFreshness) : undefined,
      isConsumableOut ? computedQuality : undefined,
      isConsumableOut ? craftHistory : undefined
    );
    if (rec.bonusOutputs) {
      const bonusTotals = new Map<string, number>();
      for (let q = 0; q < qty; q++) {
        for (const b of rec.bonusOutputs) {
          if (b.chance !== undefined && Math.random() >= b.chance) continue;
          bonusTotals.set(b.id, (bonusTotals.get(b.id) ?? 0) + b.count);
        }
      }
      for (const [id, total] of bonusTotals.entries()) {
        sim.addItem(id, total);
      }
    }
    sim.advanceQuestProgress('craft', rec.id, qty);
    sim.grantProfessionXp(skillKey, 10 * qty);
    if (rec.station && profLevel >= 2 && Math.random() < 0.14) {
      const undiscovered = CRAFTING_RECIPES.find(
        (candidate) =>
          candidate.station === rec.station &&
          !candidate.requiredBlueprint &&
          !isRecipeDiscovered(sim.character, candidate.id)
      );
      if (undiscovered) {
        sim.discoverRecipe(undiscovered.id, 'Experimentation');
      }
    }
    sfx.build();
    persistCurrentProgress();
    sim.emitHud();
    setUiRevision((v) => v + 1);
    return true;
  };

  const useConsumableById = (itemId: string) => {
    if (!sim) return;
    if (sim.useConsumableItem(itemId)) {
      if (activeModal === 'character') {
        setActiveModal(null);
      }
      persistCurrentProgress();
      sim.emitHud();
      setUiRevision((v) => v + 1);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090b0f]">
      {/* Isolated Full-Viewport 2D Game Canvas */}
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => e.preventDefault()}
        onMouseMove={(e) => {
          if (!simRef.current) return;
          simRef.current.mouse.screenX = e.clientX;
          simRef.current.mouse.screenY = e.clientY;
        }}
        onMouseDown={(e) => {
          const s = simRef.current;
          if (!s || s.paused) return;
          s.mouse.screenX = e.clientX;
          s.mouse.screenY = e.clientY;
          if (e.button === 0) {
            s.mouse.leftDown = true;
            s.triggerPrimaryAction(s.mouse.worldX, s.mouse.worldY, e.shiftKey);
          } else if (e.button === 2) {
            s.mouse.rightDown = true;
          }
        }}
        onMouseUp={(e) => {
          const s = simRef.current;
          if (!s) return;
          if (e.button === 0) s.mouse.leftDown = false;
          else if (e.button === 2) s.mouse.rightDown = false;
        }}
        onWheel={(e) => {
          const s = simRef.current;
          if (!s || s.paused || s.isDead || Math.abs(e.deltaY) < 1) return;
          const dir = e.deltaY > 0 ? 1 : -1;
          s.activeHotbarIndex = (s.activeHotbarIndex + dir + 9) % 9;
          s.emitHud();
        }}
        className="block w-full h-full cursor-crosshair"
      />

      {sim && characterView && (
        <GameHUD
          hud={hud}
          character={characterView}
          chronicles={chronicles}
          muted={muted}
          musicEnabled={musicEnabled}
          coopConnected={coopConnected}
          coopRoomCode={coopRoomCode}
          coopConnectionError={coopConnectionError}
          minimapOpen={minimapOpen}
          onToggleMinimap={() => setMinimapOpen((v) => !v)}
          getMinimapSnapshot={getMinimapSnapshot}
          onToggleMute={() => {
            sfx.muted = !sfx.muted;
            setMuted(sfx.muted);
          }}
          onToggleMusic={handleToggleMusic}
          onNextMusicTrack={handleNextMusicTrack}
          onToggleMount={() => {
            sim.toggleMount();
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
          }}
          onQuickProvision={() => {
            if (sim.quickUseProvision()) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
          }}
          onForage={() => {
            if (sim.forageWildLand()) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
          }}
          onSelectHotbar={(idx) => {
            sim.mouse.leftDown = false;
            const alreadyActive = sim.activeHotbarIndex === idx;
            sim.activeHotbarIndex = idx;
            const slot = sim.character.hotbar[idx];
            if (alreadyActive && slot && slot.kind === 'class_skill') {
              sim.performClassSkill(slot.skillId, sim.mouse.worldX, sim.mouse.worldY);
            }
            sim.emitHud();
          }}
          onDropHotbar={(slotIdx, slot) => {
            sim.character.hotbar = sim.character.hotbar.map((existing, i) =>
              i === slotIdx ? slot : existing
            );
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          openBagIndices={openBagIndices}
          onToggleAllBags={toggleAllBags}
          onToggleBag={toggleSingleBag}
          onOpenModal={(m) => {
            if (m === 'talents') {
              setCharacterInitialTab('talents');
              setActiveModal('character');
            } else if (m === 'character') {
              setCharacterInitialTab('sheet');
              setActiveModal('character');
            } else {
              setActiveModal(m);
            }
          }}
          onToggleDemolishMode={() => {
            if (!isAnimalRace(sim.character.race)) {
              sim.setDemolishMode(!sim.demolishMode);
            }
          }}
          onSendChat={(text) => {
            mpRef.current?.send({ type: 'chat:send', text });
          }}
          onCancelTimedAction={() => sim.cancelTimedAction(false)}
          milestoneBanner={milestoneBanner}
          onDismissBanner={() => setMilestoneBanner(null)}
          onRespawn={(targetId) => {
            sim.reviveAtTarget(targetId);
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
        />
      )}

      {/* Floating WoW-Style Bag Windows (non-blocking during gameplay & usable beside Character Sheet) */}
      {sim &&
        characterView &&
        openBagIndices.length > 0 &&
        (!activeModal || activeModal === 'character') &&
        !activeNpc &&
        !activeChild &&
        !activeStation &&
        !activeChestKey &&
        !activeDeedSign &&
        !activeStrongholdBanner &&
        !activeScriptedEvent &&
        !fishingOpen && (() => {
          const eff = sim.getEffectiveStats();
          return (
            <WowBagWindows
              character={characterView}
              might={eff.might ?? characterView.stats.might}
              carryBonus={eff.carryBonus ?? 0}
              openBagIndices={openBagIndices}
              elevated={activeModal === 'character'}
              onCloseBag={(bagIdx) => setOpenBagIndices((prev) => prev.filter((i) => i !== bagIdx))}
              onCloseAll={() => setOpenBagIndices([])}
              onEquipWeapon={equipMainWeaponById}
              onEquipOffhandWeapon={equipOffhandWeaponById}
              onEquipShield={equipShieldById}
              onEquipArmor={(slot: ArmorSlot | 'ring2', id: string | null) => {
                if (id !== null && isAnimalRace(sim.character.race)) {
                  addChronicle('Wild Beast Form', 'Wild animals cannot equip forged humanoid gear.', 'system');
                  return;
                }
                const nextEquippedArmor = {
                  ...sim.character.equippedArmor,
                  [slot]: id,
                };
                if (id && slot === 'ring' && nextEquippedArmor.ring2 === id) nextEquippedArmor.ring2 = null;
                if (id && slot === 'ring2' && nextEquippedArmor.ring === id) nextEquippedArmor.ring = null;
                const simulated: CharacterSave = {
                  ...sim.character,
                  equippedArmor: nextEquippedArmor,
                };
                if (solveBackpackLayout(simulated).overflow.length > 0) {
                  addChronicle('Backpack Full', `No space in pack to stow ${slot} armor.`, 'system');
                  return;
                }
                sim.character.equippedArmor = nextEquippedArmor;
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }}
              onUseConsumable={useConsumableById}
              onAssignHotbar={(slotIdx, slot: HotbarSlot) => {
                sim.character.hotbar = sim.character.hotbar.map((existing, i) =>
                  i === slotIdx ? slot : existing
                );
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }}
              onDropPackEntry={(kind, id) => {
                sim.dropPackEntry(kind, id);
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }}
            />
          );
        })()}

      {/* Item-Bound Pixel Studio Modal (Mirror / Anvil / Forge / Beast Groomer / Lectern) */}
      {sim && characterView && activeModal === 'pixel' && (
        <PixelStudioModal
          character={characterView}
          initialTarget={studioTarget}
          studioMode={studioMode}
          anvilOnlyEquipped={studioAnvilOnly}
          canSpendMaterials={true}
          onSaveHeroSprite={(sprite) => {
            sim.character.sprite = [...sprite];
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onChangeHeroGender={(gender: CharacterGender) => {
            sim.character.gender = gender;
            sim.character.paperDollViews = undefined;
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onSaveHeroViews={(views) => {
            sim.character.paperDollViews = {
              left: [...views.left],
              center: [...views.center],
              right: [...views.right],
            };
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onSaveMountSprite={(mountId, sprite) => {
            if (!sim.character.mountSprites) sim.character.mountSprites = {};
            sim.character.mountSprites[mountId] = [...sprite];
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onSaveItemSprite={(kind, id, sprite) => {
            const copy = [...sprite];
            if (kind === 'weapon') {
              const target = sim.character.weapons.find((w) => w.id === id);
              if (!target || target.isUnique) return false;
              sim.character.weapons = sim.character.weapons.map((w) =>
                w.id === id ? { ...w, sprite: copy } : w
              );
            } else if (kind === 'shield') {
              const target = sim.character.shields.find((s) => s.id === id);
              if (!target || target.isUnique) return false;
              sim.character.shields = sim.character.shields.map((s) =>
                s.id === id ? { ...s, sprite: copy } : s
              );
            } else if (kind === 'armor') {
              const target = sim.character.armors.find((a) => a.id === id);
              if (!target || target.isUnique) return false;
              sim.character.armors = sim.character.armors.map((a) =>
                a.id === id ? { ...a, sprite: copy } : a
              );
            } else if (kind === 'spell') {
              const target = sim.character.spells.find((sp) => sp.id === id);
              if (!target || target.isUnique) return false;
              sim.character.spells = sim.character.spells.map((sp) =>
                sp.id === id ? { ...sp, sprite: copy } : sp
              );
            }
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return true;
          }}
          onForgeWeapon={(w, cost, equipSlot = 'main') => {
            if (isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals cannot forge humanoid weapons.', 'system');
              return false;
            }
            if (
              (w.material === 'runesteel' || w.material === 'blightbone') &&
              !(sim.character.knownBlueprints ?? []).includes('bp_runesteel')
            ) {
              return false;
            }
            if (!canPayForgeCost(cost)) return false;
            const currentMain = sim.character.weapons.find((x) => x.id === sim.character.equippedWeaponId);
            const asOffhand =
              equipSlot === 'offhand' && canDualWieldWeapon(w) && !isTwoHandedWeapon(currentMain);
            const twoHand = !asOffhand && isTwoHandedWeapon(w);
            const simChar: CharacterSave = {
              ...sim.character,
              inventory: sim.character.inventory
                .map((it) => {
                  const spent =
                    it.id === 'wood'
                      ? cost.wood
                      : it.id === 'iron_ingot'
                        ? cost.iron_ingot
                        : it.id === 'runesteel_ingot'
                          ? cost.runesteel_ingot
                          : it.id === 'runestone'
                            ? cost.runestone
                            : 0;
                  return spent > 0 ? { ...it, count: it.count - spent } : { ...it };
                })
                .filter((it) => it.count > 0),
              weapons: [...sim.character.weapons, w],
              equippedWeaponId: asOffhand ? sim.character.equippedWeaponId : w.id,
              equippedShieldId: twoHand || asOffhand ? null : sim.character.equippedShieldId,
              equippedOffhandWeaponId: asOffhand
                ? w.id
                : twoHand
                  ? null
                  : sim.character.equippedOffhandWeaponId,
            };
            if (solveBackpackLayout(simChar).overflow.length > 0) {
              addChronicle('Backpack Full', 'Not enough pack space to store your currently equipped gear.', 'system');
              return false;
            }
            spendForgeCost(cost);
            sim.character.weapons.push(w);
            if (asOffhand) {
              sim.character.equippedOffhandWeaponId = w.id;
              sim.character.equippedShieldId = null;
            } else {
              sim.character.equippedWeaponId = w.id;
              if (twoHand) {
                sim.character.equippedShieldId = null;
                sim.character.equippedOffhandWeaponId = null;
              }
              sim.character.hotbar[0] = { kind: 'weapon', refId: w.id };
              sim.activeHotbarIndex = 0;
            }
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return true;
          }}
          onCraftShield={(sh, cost) => {
            if (isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals cannot craft or wield shields.', 'system');
              return false;
            }
            if (
              (sh.material === 'runesteel' || sh.material === 'blightbone') &&
              !(sim.character.knownBlueprints ?? []).includes('bp_runesteel')
            ) {
              return false;
            }
            if (!canPayForgeCost(cost)) return false;
            const mainWeapon = sim.character.weapons.find((w) => w.id === sim.character.equippedWeaponId);
            const canAutoEquip = !isTwoHandedWeapon(mainWeapon);
            const simChar: CharacterSave = {
              ...sim.character,
              inventory: sim.character.inventory
                .map((it) => {
                  const spent =
                    it.id === 'wood'
                      ? cost.wood
                      : it.id === 'iron_ingot'
                        ? cost.iron_ingot
                        : it.id === 'runesteel_ingot'
                          ? cost.runesteel_ingot
                          : it.id === 'runestone'
                            ? cost.runestone
                            : 0;
                  return spent > 0 ? { ...it, count: it.count - spent } : { ...it };
                })
                .filter((it) => it.count > 0),
              shields: [...sim.character.shields, sh],
              equippedShieldId: canAutoEquip ? sh.id : sim.character.equippedShieldId,
              equippedOffhandWeaponId: canAutoEquip ? null : sim.character.equippedOffhandWeaponId,
            };
            if (solveBackpackLayout(simChar).overflow.length > 0) {
              addChronicle('Backpack Full', 'Not enough pack space to stow your shield.', 'system');
              return false;
            }
            spendForgeCost(cost);
            sim.character.shields.push(sh);
            if (canAutoEquip) {
              sim.character.equippedShieldId = sh.id;
              sim.character.equippedOffhandWeaponId = null;
            } else {
              addChronicle('Two-Handed Grip', `${sh.name} was placed in your pack (two-handed weapons cannot pair with shields).`, 'system');
            }
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return true;
          }}
          onForgeArmor={(ar, cost) => {
            if (isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals cannot forge or wear armor.', 'system');
              return false;
            }
            if (
              (ar.material === 'runesteel' || ar.material === 'blightbone') &&
              !(sim.character.knownBlueprints ?? []).includes('bp_runesteel')
            ) {
              return false;
            }
            if (!canPayForgeCost(cost)) return false;
            const allowArmorAutoEquip = !isAnimalRace(sim.character.race);
            const simChar: CharacterSave = {
              ...sim.character,
              inventory: sim.character.inventory
                .map((it) => {
                  const spent =
                    it.id === 'wood'
                      ? cost.wood
                      : it.id === 'iron_ingot'
                        ? cost.iron_ingot
                        : it.id === 'runesteel_ingot'
                          ? cost.runesteel_ingot
                          : it.id === 'runestone'
                            ? cost.runestone
                            : 0;
                  return spent > 0 ? { ...it, count: it.count - spent } : { ...it };
                })
                .filter((it) => it.count > 0),
              armors: [...sim.character.armors, ar],
              equippedArmor: allowArmorAutoEquip
                ? { ...sim.character.equippedArmor, [ar.slot]: ar.id }
                : sim.character.equippedArmor,
            };
            if (solveBackpackLayout(simChar).overflow.length > 0) {
              addChronicle('Backpack Full', `Not enough pack space to store ${allowArmorAutoEquip ? `your old ${ar.slot}` : 'the forged'} armor.`, 'system');
              return false;
            }
            spendForgeCost(cost);
            sim.character.armors.push(ar);
            if (allowArmorAutoEquip) {
              sim.character.equippedArmor[ar.slot] = ar.id;
            }
            sim.advanceQuestProgress('craft', ar.id, 1);
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return true;
          }}
          onWeaveSpell={(sp, cost) => {
            if (isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals possess no mana and cannot weave mortal spells.', 'system');
              return false;
            }
            if (
              sp.modifiers.length >= 2 &&
              !(sim.character.knownBlueprints ?? []).includes('bp_arcane_alchemy')
            ) {
              return false;
            }
            if (
              sim.getItemCount('runestone') < cost.runestone ||
              sim.getItemCount('shadow_herb') < cost.shadow_herb ||
              sim.character.soulShards < cost.soulShards
            ) {
              return false;
            }
            sim.consumeItem('runestone', cost.runestone);
            sim.consumeItem('shadow_herb', cost.shadow_herb);
            sim.character.soulShards -= cost.soulShards;
            sim.character.spells.push(sp);
            sim.character.equippedSpellId = sp.id;
            sim.character.hotbar[3] = { kind: 'spell', refId: sp.id };
            sfx.spell(sp.element);
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return true;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Character Sheet, Stats, Paper-Doll Equipment & Specialization Modal */}
      {sim && characterView && activeModal === 'character' && (
        <CharacterEquipModal
          character={characterView}
          effectiveStats={sim.getEffectiveStats()}
          heroTitle={hud?.heroTitle}
          initialTab={characterInitialTab}
          classSkillCooldowns={hud.classSkillCooldowns}
          bagsOpen={openBagIndices.length > 0}
          onOpenBags={toggleAllBags}
          onAllocateSkill={(
            stat: keyof Pick<PlayerStats, 'might' | 'agility' | 'arcana' | 'stealth' | 'defense' | 'forging' | 'gathering'>
          ) => {
            if (isAnimalRace(sim.character.race) && (stat === 'arcana' || stat === 'forging')) {
              return;
            }
            if (sim.character.stats.skillPoints <= 0) return;
            sim.character.stats = {
              ...sim.character.stats,
              skillPoints: sim.character.stats.skillPoints - 1,
              [stat]: (sim.character.stats[stat] ?? (stat === 'gathering' ? 2 : 0)) + 1,
            };
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onChooseSpecialization={(specTitle: string, chosenClass: DetectedClass) => {
            if (sim.character.stats.level < 10 || sim.character.specializedClass) return;
            const spec = LEVEL10_SPECIALIZATIONS[chosenClass];
            sim.character.specializedClass = specTitle;
            sim.character.stats = {
              ...sim.character.stats,
              might: sim.character.stats.might + (spec.statBoost.might ?? 0),
              agility: sim.character.stats.agility + (spec.statBoost.agility ?? 0),
              arcana: sim.character.stats.arcana + (spec.statBoost.arcana ?? 0),
              stealth: sim.character.stats.stealth + (spec.statBoost.stealth ?? 0),
              defense: sim.character.stats.defense + (spec.statBoost.defense ?? 0),
            };
            sfx.levelUp();
            addChronicle(
              'Ascension',
              `${sim.character.name} specialized as ${specTitle}! (+2 Talent Points unlocked — press [T] to open your Class Skill Tree.)`,
              'god'
            );
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onEquipWeapon={equipMainWeaponById}
          onEquipShield={equipShieldById}
          onEquipOffhandWeapon={equipOffhandWeaponById}
          onEquipArmor={(slot: ArmorSlot | 'ring2', id: string | null) => {
            if (id !== null && isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals cannot equip forged humanoid gear.', 'system');
              return;
            }
            const nextEquippedArmor = {
              ...sim.character.equippedArmor,
              [slot]: id,
            };
            if (id && slot === 'ring' && nextEquippedArmor.ring2 === id) nextEquippedArmor.ring2 = null;
            if (id && slot === 'ring2' && nextEquippedArmor.ring === id) nextEquippedArmor.ring = null;
            const simulated: CharacterSave = {
              ...sim.character,
              equippedArmor: nextEquippedArmor,
            };
            if (solveBackpackLayout(simulated).overflow.length > 0) {
              addChronicle('Backpack Full', `No space in pack to stow ${slot} armor.`, 'system');
              return;
            }
            sim.character.equippedArmor = nextEquippedArmor;
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onEquipSpell={(id) => {
            if (isAnimalRace(sim.character.race)) {
              addChronicle('Wild Beast Form', 'Wild animals rely on Instinct Skills rather than mortal spells.', 'system');
              return;
            }
            sim.character.equippedSpellId = id;
            sim.character.hotbar[3] = { kind: 'spell', refId: id };
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onEquipBackpack={(backpackId: BackpackId) => {
            const owned = sim.character.ownedBackpacks ?? ['satchel'];
            if (!owned.includes(backpackId)) return;
            const simulated: CharacterSave = { ...sim.character, equippedBackpackId: backpackId };
            if (solveBackpackLayout(simulated).overflow.length > 0) {
              addChronicle('Backpack Too Small', 'Drop items before switching to a smaller pack.', 'system');
              return;
            }
            sim.character.equippedBackpackId = backpackId;
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onAssignHotbar={(slotIdx, slot: HotbarSlot) => {
            sim.character.hotbar = sim.character.hotbar.map((existing, i) =>
              i === slotIdx ? slot : existing
            );
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onLearnClassTalent={(skillId: ClassSkillId) => {
            const res = sim.learnClassTalent(skillId);
            if (res.ok) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onRespecClassTalents={() => {
            const res = sim.respecClassTalents();
            if (res.ok) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onUpgradeAnimalSkill={(skillId: AnimalSkillId) => {
            if (sim.upgradeAnimalSkill(skillId)) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Modular Template & Material-Slot Weapon / Armor / Shield Forge Modal */}
      {sim && characterView && activeModal === 'modular_forge' && (
        <ModularForgeModal
          character={characterView}
          initialCategory={modularForgeCfg.category}
          initialTemplateId={modularForgeCfg.templateId}
          stationTitle={modularForgeCfg.stationTitle}
          onForge={(preview, customName, equipNow) => {
            if (isAnimalRace(sim.character.race)) {
              return { ok: false, message: 'Wild animals cannot forge mortal weapons, shields, or armor.' };
            }
            for (const req of preview.requiredTotals) {
              if (sim.getItemCount(req.id) < req.count) {
                return {
                  ok: false,
                  message: `Missing ${req.name} (${sim.getItemCount(req.id)}/${req.count}).`,
                };
              }
            }

            const crafter = {
              name: sim.character.name,
              level: sim.character.stats.level,
              town: hud.townHint ?? hud.zoneLabel ?? 'Hearthstead',
              day: sim.worldSave.day,
            };

            // Simulate post-consumption inventory for accurate pack capacity check
            const postInv = sim.character.inventory
              .map((it) => {
                const req = preview.requiredTotals.find((r) => r.id === it.id);
                return req ? { ...it, count: it.count - req.count } : it;
              })
              .filter((it) => it.count > 0);

            if (preview.template.category === 'weapon') {
              const wep = createForgedWeapon(preview, customName, crafter);
              const twoHand = isTwoHandedWeapon(wep);
              const simChar: CharacterSave = {
                ...sim.character,
                inventory: postInv,
                weapons: [...sim.character.weapons, wep],
                equippedWeaponId: equipNow && !isAnimalRace(sim.character.race) ? wep.id : sim.character.equippedWeaponId,
                equippedShieldId: equipNow && !isAnimalRace(sim.character.race) && twoHand ? null : sim.character.equippedShieldId,
                equippedOffhandWeaponId: equipNow && !isAnimalRace(sim.character.race) && twoHand ? null : sim.character.equippedOffhandWeaponId,
              };
              if (solveBackpackLayout(simChar).overflow.length > 0) {
                return { ok: false, message: 'Bags too full to hold the forged weapon.' };
              }
              for (const req of preview.requiredTotals) sim.consumeItem(req.id, req.count);
              sim.character.weapons.push(wep);
              if (equipNow && !isAnimalRace(sim.character.race)) {
                sim.character.equippedWeaponId = wep.id;
                if (twoHand) {
                  sim.character.equippedShieldId = null;
                  sim.character.equippedOffhandWeaponId = null;
                }
                sim.character.hotbar[0] = { kind: 'weapon', refId: wep.id };
              }
              if (
                wep.kind === 'bow' ||
                wep.kind === 'crossbow' ||
                wep.kind === 'staff' ||
                wep.kind === 'spear'
              ) {
                if (!sim.character.professionXp) sim.character.professionXp = {};
                sim.character.professionXp.carpentry = (sim.character.professionXp.carpentry ?? 0) + 14;
              }
              sim.advanceQuestProgress('craft', wep.id, 1);
              sim.addXp(28);
              sfx.build();
              addChronicle(
                'Template Forge',
                `Forged ${wep.name} (${wep.damage} DMG, ${preview.qualityLabel}).`,
                'system'
              );
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
              return { ok: true, message: `Forged ${wep.name} (${wep.damage} DMG · ${preview.qualityLabel})!` };
            }

            if (preview.template.category === 'shield') {
              const shd = createForgedShield(preview, customName, crafter);
              const mainW = sim.character.weapons.find((w) => w.id === sim.character.equippedWeaponId) ?? null;
              const canAutoEquip = equipNow && !isTwoHandedWeapon(mainW) && !isAnimalRace(sim.character.race);
              const simChar: CharacterSave = {
                ...sim.character,
                inventory: postInv,
                shields: [...sim.character.shields, shd],
                equippedShieldId: canAutoEquip ? shd.id : sim.character.equippedShieldId,
                equippedOffhandWeaponId: canAutoEquip ? null : sim.character.equippedOffhandWeaponId,
              };
              if (solveBackpackLayout(simChar).overflow.length > 0) {
                return { ok: false, message: 'Bags too full to hold the forged shield.' };
              }
              for (const req of preview.requiredTotals) sim.consumeItem(req.id, req.count);
              sim.character.shields.push(shd);
              if (canAutoEquip) {
                sim.character.equippedShieldId = shd.id;
                sim.character.equippedOffhandWeaponId = null;
              }
              if (!sim.character.professionXp) sim.character.professionXp = {};
              sim.character.professionXp.carpentry = (sim.character.professionXp.carpentry ?? 0) + 14;
              sim.advanceQuestProgress('craft', shd.id, 1);
              sim.addXp(24);
              sfx.build();
              addChronicle(
                'Template Forge',
                `Forged ${shd.name} (${Math.round(shd.blockMitigation * 100)}% Block, +${shd.armorBonus} Def).`,
                'system'
              );
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
              return {
                ok: true,
                message: `Forged ${shd.name} (+${shd.armorBonus} Def · ${Math.round(shd.blockMitigation * 100)}% Block)!`,
              };
            }

            // Armor
            const arm = createForgedArmor(preview, customName, crafter);
            const targetSlot: ArmorSlot | 'ring2' =
              arm.slot === 'ring' && sim.character.equippedArmor.ring && !sim.character.equippedArmor.ring2
                ? 'ring2'
                : arm.slot;
            const canAutoEquipArm = equipNow && !isAnimalRace(sim.character.race);
            const simChar: CharacterSave = {
              ...sim.character,
              inventory: postInv,
              armors: [...sim.character.armors, arm],
              equippedArmor: canAutoEquipArm
                ? { ...sim.character.equippedArmor, [targetSlot]: arm.id }
                : sim.character.equippedArmor,
            };
            if (solveBackpackLayout(simChar).overflow.length > 0) {
              return { ok: false, message: 'Bags too full to hold the forged armor piece.' };
            }
            for (const req of preview.requiredTotals) sim.consumeItem(req.id, req.count);
            sim.character.armors.push(arm);
            if (canAutoEquipArm) {
              sim.character.equippedArmor[targetSlot] = arm.id;
            }
            sim.advanceQuestProgress('craft', arm.id, 1);
            if (
              preview.template.id === 'tpl_gambeson' ||
              preview.template.id === 'tpl_brigandine' ||
              preview.template.id === 'tpl_war_belt' ||
              preview.template.id === 'tpl_boots'
            ) {
              if (!sim.character.professionXp) sim.character.professionXp = {};
              sim.character.professionXp.tailoring = (sim.character.professionXp.tailoring ?? 0) + 16;
            }
            sim.addXp(28);
            sfx.build();
            addChronicle(
              'Template Forge',
              `Crafted ${arm.name} (+${arm.defense} Def, ${arm.armorClass ?? 'medium'} class, ${preview.weight} lbs).`,
              'system'
            );
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return {
              ok: true,
              message: `Crafted ${arm.name} (+${arm.defense} Def · ${arm.armorClass ?? 'medium'} class)!`,
            };
          }}
          onOpenPixelStudio={() => {
            setStudioMode('forge');
            setStudioAnvilOnly(false);
            setStudioTarget({ tab: 'weapon' });
            setActiveModal('pixel');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Realm Factions & Standings Ledger */}
      {sim && characterView && activeModal === 'guild' && (
        <GuildFactionModal
          character={characterView}
          day={sim.worldSave.day}
          activeQuests={sim.worldSave.quests}
          consequences={sim.worldSave.consequences}
          playerFaction={sim.worldSave.playerFaction ?? null}
          strongholds={sim.strongholds}
          onPledgeAllegiance={(factionId: FactionId) => {
            if ((sim.character.factions[factionId] ?? 0) < 0) return;
            const res = sim.pledgeFactionAllegiance(factionId);
            if (res.ok) {
              sfx.levelUp();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onAcceptFactionQuest={(factionId: FactionId, preferredTitle?: string) => {
            const q = sim.acceptFactionContract(factionId, preferredTitle);
            if (q) {
              sfx.build();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Interactive Market Stall Modal */}
      {sim && characterView && activeStation === 'market_stall' && (
        <MarketStallModal
          character={characterView}
          marketContext={sim.getNearestMarketContext()}
          day={hud.day}
          phase={hud.phaseLabel}
          consequences={sim.worldSave.consequences}
          threefoldEnding={sim.worldSave.threefoldEnding}
          onBuyItem={(itemId, count) => {
            const res = sim.buyItemAtMarketStall(itemId, count);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onSellItem={(itemId, count) => {
            const res = sim.sellItemAtMarketStall(itemId, count);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onSellEquip={(kind, equipId) => {
            const res = sim.sellEquipAtMarketStall(kind, equipId);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onClose={() => {
            setActiveStation(null);
            setActiveStationTile(null);
          }}
        />
      )}

      {/* Two-Way Chest Storage Modal */}
      {sim && characterView && activeChestKey && (() => {
        const chestSession = sim.getChestSession(activeChestKey);
        if (!chestSession) return null;
        return (
          <ChestModal
            session={chestSession}
            character={characterView}
            onTakeItem={(itemId, count) => {
              const res = sim.transferChestToPlayer(activeChestKey, itemId, count);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onStoreItem={(itemId, count) => {
              const res = sim.transferPlayerToChest(activeChestKey, itemId, count);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onTakeAll={() => {
              const res = sim.transferAllChestToPlayer(activeChestKey);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onTransferCoin={(direction, copperAmount) => {
              const res = sim.transferChestCoin(activeChestKey, direction, copperAmount);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onTakeGear={(gearKind, gearId) => {
              const res = sim.transferChestGearToPlayer(activeChestKey, gearKind, gearId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onStoreGear={(gearKind, gearId) => {
              const res = sim.transferPlayerGearToChest(activeChestKey, gearKind, gearId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onClose={() => setActiveChestKey(null)}
          />
        );
      })()}

      {/* Interactive Furniture / Utility Tool Modal (Bookshelf, Weapon Rack, Grain Sacks) */}
      {sim &&
        characterView &&
        (activeStation === 'bookshelf' || activeStation === 'weapon_rack' || activeStation === 'grain_sacks') && (
          <FurnitureToolModal
            kind={activeStation as FurnitureToolKind}
            character={characterView}
            onStudyTreatise={(treatiseId, title, xpReward) => {
              const res = sim.studyTreatiseAtBookshelf(treatiseId, title, xpReward);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return res;
            }}
            onEquipMainWeapon={equipMainWeaponById}
            onEquipOffhandWeapon={equipOffhandWeaponById}
            onEquipShield={equipShieldById}
            onWhetWeapon={(weaponId, catalyst) => {
              const res = sim.whetWeaponOnRack(weaponId, catalyst);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onWinnowRecipe={(recipeId, count) => craftRecipeById(recipeId, undefined, count)}
            onOpenStorage={
              activeStationTile
                ? () => {
                    const tile = activeStationTile;
                    setActiveStation(null);
                    setActiveStationTile(null);
                    const res = sim.openRegularChest(tile.tx, tile.ty);
                    if (!res.opened) sim.paused = false;
                  }
                : undefined
            }
            onClose={() => {
              setActiveStation(null);
              setActiveStationTile(null);
            }}
          />
        )}

      {/* Functional Workstation Modal */}
      {sim &&
        characterView &&
        activeStation &&
        activeStation !== 'market_stall' &&
        activeStation !== 'bookshelf' &&
        activeStation !== 'weapon_rack' &&
        activeStation !== 'grain_sacks' && (
          <WorkstationModal
            kind={activeStation}
            character={characterView}
            onCraftRecipe={(id, count) => craftRecipeById(id, activeStation, count ?? 1)}
            onHardenEquipped={(kind, id) => {
            if (sim.getItemCount('iron_ingot') < 1 || sim.getItemCount('wood') < 1) {
              return { ok: false, message: 'Requires 1 Iron Ingot and 1 Wood to harden equipped gear.' };
            }
            if (kind === 'weapon') {
              const w = sim.character.weapons.find((x) => x.id === id);
              if (!w || !isWeaponEquipped(sim.character, w.id)) return { ok: false, message: 'Weapon must be equipped.' };
              if (w.isUnique) return { ok: false, message: 'Unique relics cannot be hardened.' };
              if ((w.temperLevel ?? 0) >= 5) return { ok: false, message: `${w.name} is already at +5 Max Harden.` };
              sim.consumeItem('iron_ingot', 1);
              sim.consumeItem('wood', 1);
              w.temperLevel = (w.temperLevel ?? 0) + 1;
              w.damage += 3;
              sim.addXp(15);
              sfx.build();
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
              return { ok: true, message: `Hardened ${w.name} (+${w.temperLevel}) to ${w.damage} DMG!` };
            }
            if (kind === 'shield') {
              const s = sim.character.shields.find((x) => x.id === id);
              if (!s || s.id !== sim.character.equippedShieldId) return { ok: false, message: 'Shield must be equipped.' };
              if (s.isUnique) return { ok: false, message: 'Unique relics cannot be hardened.' };
              if ((s.temperLevel ?? 0) >= 5) return { ok: false, message: `${s.name} is already at +5 Max Harden.` };
              sim.consumeItem('iron_ingot', 1);
              sim.consumeItem('wood', 1);
              s.temperLevel = (s.temperLevel ?? 0) + 1;
              s.armorBonus += 1;
              s.blockMitigation = Math.min(0.92, Number((s.blockMitigation + 0.03).toFixed(2)));
              sim.addXp(15);
              sfx.build();
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
              return { ok: true, message: `Hardened ${s.name} (+${s.temperLevel}) to +${s.armorBonus} Def!` };
            }
            const a = sim.character.armors.find((x) => x.id === id);
            if (!a || !isArmorEquipped(sim.character, a.id)) {
              return { ok: false, message: 'Armor piece must be equipped.' };
            }
            if (a.isUnique) return { ok: false, message: 'Unique relics cannot be hardened.' };
            if ((a.temperLevel ?? 0) >= 5) return { ok: false, message: `${a.name} is already at +5 Max Harden.` };
            sim.consumeItem('iron_ingot', 1);
            sim.consumeItem('wood', 1);
            a.temperLevel = (a.temperLevel ?? 0) + 1;
            a.defense += 1;
            a.hpBonus += 4;
            sim.addXp(15);
            sfx.build();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
            return { ok: true, message: `Hardened ${a.name} (+${a.temperLevel}) to +${a.defense} Def!` };
          }}
          onOpenForgeStudio={() => {
            setActiveStation(null);
            setActiveStationTile(null);
            setStudioMode('forge');
            setStudioAnvilOnly(false);
            setStudioTarget({ tab: 'weapon' });
            setActiveModal('pixel');
          }}
          onOpenModularForge={(category, templateId) => {
            const st = activeStation;
            setActiveStation(null);
            setActiveStationTile(null);
            setModularForgeCfg({
              category: category ?? 'armor',
              templateId,
              stationTitle:
                st === 'tanning_vat'
                  ? 'Leatherworker Template Bench'
                  : st === 'loom_bench'
                    ? 'Tailor Armor Template Bench'
                    : 'Bastion Template & Slot Forge',
            });
            setActiveModal('modular_forge');
          }}
          onOpenAnvilCustomize={(target) => {
            setActiveStation(null);
            setActiveStationTile(null);
            setStudioMode('anvil');
            setStudioAnvilOnly(true);
            setStudioTarget(target);
            setActiveModal('pixel');
          }}
            onOpenStorage={
              activeStation === 'salting_barrel' && activeStationTile
                ? () => {
                    const tile = activeStationTile;
                    setActiveStation(null);
                    setActiveStationTile(null);
                    const res = sim.openRegularChest(tile.tx, tile.ty);
                    if (!res.opened) sim.paused = false;
                  }
                : undefined
            }
            onSalvageGear={(gearKind, gearId) => {
              const res = sim.salvageGear(gearKind, gearId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            {...(() => {
              if (!activeStationTile || isAnimalRace(sim.character.race)) return {};
              const info = sim.inspectDemolishTarget(activeStationTile.tx, activeStationTile.ty);
              if (!info.canDemolish || !info.isPlayerBuilt) return {};
              return {
                canDismantle: true,
                dismantleSalvageText: formatSalvageSummary(info.salvage),
                onDismantle: () => {
                  const res = sim.demolishStructureAt(activeStationTile.tx, activeStationTile.ty, {
                    ignoreRange: true,
                  });
                  if (res.ok) {
                    setActiveStation(null);
                    setActiveStationTile(null);
                    persistCurrentProgress();
                    sim.emitHud();
                    setUiRevision((v) => v + 1);
                  }
                },
              };
            })()}
            onClose={() => {
              setActiveStation(null);
              setActiveStationTile(null);
            }}
        />
      )}

      {/* Bare-Handed Field Crafting Modal */}
      {sim && characterView && activeModal === 'craft' && (
        <CraftingBuildModal
          character={characterView}
          demolishMode={Boolean(hud.demolishMode)}
          onToggleDemolishMode={() => {
            if (!isAnimalRace(sim.character.race)) {
              sim.setDemolishMode(!sim.demolishMode);
            }
          }}
          onCraft={(id, count) => craftRecipeById(id, undefined, count ?? 1)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Realm Codex of Settlement Laws & Bounties */}
      {sim && characterView && activeModal === 'laws' && (
        <SettlementLawsModal
          activeRegionId={hud.activeRegionId}
          currentTownName={hud.activeLawSettlement?.townName ?? null}
          currentDay={hud.day}
          playerGold={characterView.gold}
          factions={characterView.factions}
          lawRecords={sim.getAllSettlementLawRecords()}
          languages={characterView.languages}
          playerRace={characterView.race}
          onPayBounty={(townName) => {
            const res = sim.paySettlementBounty(townName);
            if (res.ok) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Garrison Modal */}
      {sim && activeModal === 'garrison' && (
        <ColonistModal
          colonists={sim.colonists}
          strongholds={sim.strongholds}
          onChangeRole={(colId, role: ColonistRole) => {
            if (sim.setColonistRole(colId, role)) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onChangeStance={(colId, stance, strongholdId) => {
            if (sim.setColonistStance(colId, stance, strongholdId)) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onTendColonist={(colId) => {
            const res = sim.tendColonist(colId);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onDismissColonist={(colId) => {
            if (sim.dismissColonist(colId)) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Living Settlement Overview Modal */}
      {sim && characterView && activeModal === 'settlement' && (
        <SettlementOverviewModal
          overview={sim.getSettlementOverview()}
          playerInventory={characterView.inventory}
          playerGold={characterView.gold}
          onAssignWork={(residentId, profession) => {
            const res = sim.assignSettlementWork(residentId, profession);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onAssignHousing={(residentId, houseId) => {
            const res = sim.assignResidentHousing(residentId, houseId);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onSetPlayerHousehold={(houseId) => {
            const res = sim.designatePlayerHousehold(houseId);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onInviteExpedition={(residentId, invited) => {
            const res = sim.inviteResidentToExpedition(residentId, invited);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onDepositStorage={(storageId, itemId, count) => {
            const res = sim.depositToSettlementStorage(storageId, itemId, count);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onWithdrawStorage={(storageId, itemId, count) => {
            const res = sim.withdrawFromSettlementStorage(storageId, itemId, count);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onDepositPantry={(itemId, count) => {
            const res = sim.depositToHouseholdPantry(itemId, count);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onWithdrawPantry={(itemId, count) => {
            const res = sim.withdrawFromHouseholdPantry(itemId, count);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onTradeMerchant={(mode, itemId, count, unitPriceCopper) => {
            const res = sim.tradeWithSettlementMerchant(mode, itemId, count, unitPriceCopper);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
            return res;
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Journal & Pause Modal */}
      {sim && characterView && (activeModal === 'quests' || activeModal === 'pause') && (
        <JournalPauseModal
          mode={activeModal}
          quests={sim.worldSave.quests}
          worldName={sim.worldSave.name}
          seed={sim.worldSave.seed}
          coopRoomCode={coopRoomCode}
          chronicles={chronicles}
          relationships={sim.getAllRelationships()}
          childrenList={sim.getChildren()}
          spouseNpcId={sim.worldSave.spouseNpcId ?? null}
          pregnancy={sim.worldSave.pregnancy ?? null}
          pendingAdoption={sim.worldSave.pendingAdoption ?? null}
          homeStatus={sim.getPlayerHomeStatus()}
          day={hud?.day ?? sim.worldSave.day}
          seasonLabel={hud?.seasonLabel}
          heroName={characterView.name}
          heroLevel={hud?.level ?? characterView.stats.level}
          heroClass={hud?.detectedClass}
          heroTitle={hud?.heroTitle}
          killsTotal={hud?.killsTotal}
          originKind={hud?.originKind ?? 'humanoid'}
          mainQuestChapter={sim.worldSave.mainQuestChapter ?? 1}
          demonKingDefeatedCount={sim.worldSave.demonKingDefeatedCount ?? 0}
          firstFlameShards={
            hud?.firstFlameShards ??
            characterView.firstFlameShards ?? { order: 0, instinct: 0, balance: 0 }
          }
          threefoldEnding={hud?.threefoldEnding ?? sim.worldSave.threefoldEnding ?? null}
          consequences={hud?.consequences ?? sim.worldSave.consequences}
          factions={characterView.factions}
          languages={characterView.languages}
          inventory={characterView.inventory}
          languageStudyCharges={characterView.languageStudyCharges}
          languageStudyLastDay={characterView.languageStudyLastDay}
          onStudyLanguageBook={(itemId) => {
            const res = sim.studyLanguageItem(itemId);
            if (res.ok) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onReviewLanguageNotes={(langId) => {
            const res = sim.reviewLanguageNotes(langId);
            if (res.ok) {
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          activeWorldEvent={sim.worldSave.activeWorldEvent ?? null}
          completedEvents={sim.worldSave.completedEvents ?? []}
          onTriggerWorldEvent={(kind) => {
            sim.triggerWorldEvent(kind);
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onSummonDemonKing={() => {
            sim.summonDemonKingShowdown();
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onResolveThreefoldEnding={(endingId: ThreefoldEndingId) => {
            const res = sim.resolveThreefoldEnding(endingId);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          showHillStairIndicators={gameOptions.showHillStairIndicators}
          onToggleHillStairIndicators={toggleHillStairIndicators}
          muted={muted}
          onToggleMute={handleToggleMute}
          musicEnabled={musicEnabled}
          onToggleMusic={handleToggleMusic}
          musicTrack={hud.musicTrack}
          onNextMusicTrack={handleNextMusicTrack}
          onClaimQuest={(qid, choiceId) => {
            const targetQ =
              sim.worldSave.quests.find((x) => x.id === qid) ??
              sim.worldSave.guildContracts.find((x) => x.id === qid);
            const res = sim.claimQuestById(qid, choiceId);
            if (!res.ok) return;
            if (targetQ?.rewardRep?.faction === 'guild') {
              sim.character.guildPoints += 12;
            }
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onGenerateOfflineQuest={() => {
            const [newQuest] = generateOfflineQuests(
              sim.worldSave.day,
              sim.character.stats.level,
              1,
              sim.character.race,
              sim.buildQuestHeroContext()
            );
            if (newQuest) {
              sim.worldSave.quests.unshift(newQuest);
              sfx.build();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onSaveGame={() => {
            persistCurrentProgress();
            addChronicle('System', 'Hero & World saved locally.', 'system');
          }}
          onReplayIntro={() => setOriginIntroOpen(true)}
          onReturnTitle={() => {
            persistCurrentProgress();
            mpRef.current?.disconnect();
            sfx.setMusicMood('menu');
            setOriginIntroOpen(false);
            setActiveModal(null);
            setScreen('TITLE_MENU');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Origin Story Intro Slideshow */}
      {sim && originIntroOpen && (
        <OriginIntroSlideshow
          mode="replay"
          characterName={sim.character.name}
          worldName={sim.worldSave.name}
          onComplete={() => {
            sim.worldSave.introSeen = true;
            setOriginIntroOpen(false);
            persistCurrentProgress();
          }}
        />
      )}

      {/* Bestiary Modal */}
      {sim && characterView && activeModal === 'bestiary' && (
        <BestiaryModal character={characterView} onClose={() => setActiveModal(null)} />
      )}

      {/* NPC Dialogue Modal */}
      {sim && characterView && activeNpc && (() => {
        const activeNpcEcon = sim.getSettlementEconomyForNpc(activeNpc);
        const activeNpcInn = sim.getInnSleepInfo(activeNpc);
        const activeNpcDoctor = sim.getDoctorTreatmentInfo(activeNpc);
        const activeNpcTownName = activeNpc.townName ?? activeNpcEcon?.town?.name;
        const activeNpcLaw = activeNpcTownName
          ? sim.worldSave.settlementLawState?.[activeNpcTownName]
          : undefined;
        return (
          <DialogueModal
            key={activeNpc.id}
            npc={activeNpc}
            character={characterView}
            factionRep={characterView.factions[activeNpc.factionId] ?? 0}
            playerName={characterView.name}
            playerLevel={characterView.stats.level}
            playerGold={characterView.gold}
            worldContext={{
              day: hud.day,
              phase: hud.phaseLabel,
              weather: hud.weather,
              biome: hud.biomeLabel,
              structures: hud.structuresCount,
              colonists: hud.colonistCount,
              kills: hud.killsTotal,
            }}
            economyContext={{
              town: activeNpcEcon.town,
              settlement: activeNpcEcon.settlement,
              towns: activeNpcEcon.towns,
              weather: sim.worldSave.weather,
            }}
            innInfo={activeNpcInn}
            doctorInfo={activeNpcDoctor}
            lawRecord={activeNpcLaw}
            worldMounts={sim.mounts}
            playerPos={{ x: sim.player.x, y: sim.player.y }}
            onBuyMount={(mountId) => {
              const ok = sim.buyMountFromVendor(mountId, activeNpc);
              if (ok) {
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }
              return ok;
            }}
            activeQuests={sim.worldSave.quests}
            npcQuestOffer={sim.getNpcQuestOffer(activeNpc)}
            onIntroduce={(style) => {
              const res = sim.introduceToNpc(activeNpc, style);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return res;
            }}
            onAcceptNpcQuest={(quest) => {
              const res = sim.acceptNpcQuest(activeNpc, quest);
              if (res.ok) {
                sfx.build();
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onClaimNpcQuest={(qid, choiceId) => {
              const targetQ =
                sim.worldSave.quests.find((x) => x.id === qid) ??
                sim.worldSave.guildContracts.find((x) => x.id === qid);
              const res = sim.claimQuestById(qid, choiceId, activeNpc.id);
              if (res.ok) {
                if (targetQ?.rewardRep?.faction === 'guild') {
                  sim.character.guildPoints += 12;
                }
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onAcceptQuest={(quest: Quest) => {
              sim.worldSave.quests.push(quest);
              addChronicle(activeNpc.name, `Accepted quest: ${quest.title}`, 'npc');
              persistCurrentProgress();
            }}
            onExecuteTrade={(itemId, count, costGold) => {
              if (sim.character.gold < costGold) return false;
              if (!canFitItemInPack(sim.character, itemId)) {
                addChronicle('Backpack Full', 'No room in your pack for that item. Drop gear or buy a bigger pack.', 'system');
                return false;
              }
              sim.character.gold -= costGold;
              sim.addItem(itemId, count);
              sfx.catchFish();
              sim.emitHud();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return true;
            }}
            onBuyBackpack={(backpackId: BackpackId, costGold: number) => {
              const def = BACKPACK_DEFS[backpackId];
              if (!def || sim.character.gold < costGold) return false;
              const owned = sim.character.ownedBackpacks ?? ['satchel'];
              if (owned.includes(backpackId)) return false;
              sim.character.gold -= costGold;
              sim.character.ownedBackpacks = [...owned, backpackId];
              sim.character.equippedBackpackId = backpackId;
              sfx.levelUp();
              addChronicle(activeNpc.name, `Purchased & equipped ${def.name} (${def.cols}×${def.rows}, +${def.carryBonus} lbs)!`, 'npc');
              sim.emitHud();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return true;
            }}
            onVendorBuyItem={(itemId, count) => {
              const res = sim.buyItemFromNpcVendor(activeNpc, itemId, count);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onVendorSellItem={(itemId, count) => {
              const res = sim.sellItemToNpcVendor(activeNpc, itemId, count);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onVendorSellEquip={(kind, equipId) => {
              const res = sim.sellEquipmentToNpcVendor(activeNpc, kind, equipId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onStudyBlueprint={(blueprintId) => {
              const res = sim.studyBlueprintFromNpc(activeNpc, blueprintId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onLearnRecipe={(recipeId, costGold) => {
              const res = sim.learnRecipeFromNpc(activeNpc, recipeId, costGold);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onRestAtInn={() => {
              const res = sim.restAtNpcInn(activeNpc);
              if (res.ok) {
                persistCurrentProgress();
                setActiveNpc(null);
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onTreatAtDoctor={() => {
              const res = sim.treatPlayerAtDoctor(activeNpc);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onDonateFaction={(factionId: FactionId, goldCost: number, repGain: number) => {
              if (sim.character.gold < goldCost) return false;
              sim.character.gold -= goldCost;
              sim.character.factions[factionId] = (sim.character.factions[factionId] ?? 0) + repGain;
              sfx.levelUp();
              sim.emitHud();
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return true;
            }}
            onPledgeAllegiance={(factionId: FactionId) => {
              if ((sim.character.factions[factionId] ?? 0) < 0) return;
              const res = sim.pledgeFactionAllegiance(factionId);
              if (res.ok) {
                sfx.levelUp();
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
            }}
            onRecruit={(npcId) => {
              if (sim.recruitNpc(npcId)) {
                sim.emitHud();
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
            }}
            onOpenMessenger={() => {
              setActiveNpc(null);
              setMessengerTab('elders');
              setActiveModal('messenger');
            }}
            relationship={sim.getNpcRelationship(activeNpc)}
            spouseNpcId={sim.worldSave.spouseNpcId ?? null}
            childrenList={sim.getChildren()}
            homeStatus={sim.getPlayerHomeStatus()}
            pregnancy={sim.worldSave.pregnancy ?? null}
            pendingAdoption={sim.worldSave.pendingAdoption ?? null}
            playerHpPct={Math.round((sim.player.hp / Math.max(1, sim.getEffectiveStats().maxHp)) * 100)}
            townPeerNames={sim.npcs
              .filter((p) => !p.dead && p.id !== activeNpc.id && (!activeNpc.townName || p.townName === activeNpc.townName))
              .slice(0, 12)
              .map((p) => ({ id: p.id, name: p.name, roleTitle: p.roleTitle, occupation: p.occupation, gender: p.gender }))}
            relationsMap={sim.worldSave.npcRelations ?? {}}
            onSocialAction={(npcId, action) => {
              const res = sim.performNpcSocialAction(npcId, action);
              if (res) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onGiveGift={(npcId, itemId) => {
              const res = sim.giveGiftToNpc(npcId, itemId);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onDialogueDelta={(targetNpc, affDelta, romDelta) => {
              sim.applyDialogueRelationshipDelta(targetNpc, affDelta, romDelta);
              setUiRevision((v) => v + 1);
            }}
            onDuelStarted={() => {
              setActiveNpc(null);
            }}
            onIntimacyStarted={() => {
              setActiveNpc(null);
            }}
            playerTitle={hud?.heroTitle}
            threefoldEnding={hud?.threefoldEnding ?? sim.worldSave.threefoldEnding ?? null}
            consequences={hud?.consequences ?? sim.worldSave.consequences}
            animalDualFavor={hud?.animalDualFavor ?? sim.character.animalDualFavor}
            onPracticeLanguage={(langId: LanguageId, delta: number, sourceLabel?: string) => {
              const res = sim.learnLanguage(langId, delta, sourceLabel);
              if (res.gained > 0) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onStudyLanguageBook={(itemId: string) => {
              const res = sim.studyLanguageItem(itemId);
              if (res.ok) {
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onPracticeNpcLanguage={() => {
              const res = sim.practiceLanguageWithNpc(activeNpc);
              if (res.gained > 0 || res.usedStudyCharge) {
                persistCurrentProgress();
                sim.emitHud();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            settlementResident={sim.getResidentForNpc(activeNpc.id)}
            settlementOverview={sim.getSettlementOverview()}
            onAssignSettlementWork={(residentId, profession) => {
              const res = sim.assignSettlementWork(residentId, profession);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return res;
            }}
            onAssignSettlementHouse={(residentId, houseId) => {
              const res = sim.assignResidentHousing(residentId, houseId);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return res;
            }}
            onInviteExpedition={(residentId, invited) => {
              const res = sim.inviteResidentToExpedition(residentId, invited);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
              return res;
            }}
            onClose={() => setActiveNpc(null)}
          />
        );
      })()}

      {/* Family Child Care Modal */}
      {sim && activeChild && (
        <ChildCareModal
          child={activeChild}
          playerName={sim.character.name}
          onCareAction={(childId, action) => {
            const res = sim.interactWithChild(childId, action);
            if (res) {
              const refreshed = sim.getChildren().find((c) => c.id === childId) ?? null;
              if (refreshed) setActiveChild({ ...refreshed });
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onClose={() => setActiveChild(null)}
        />
      )}

      {/* Fishing Minigame */}
      {sim && fishingOpen && (
        <FishingMinigame
          weather={sim.worldSave.weather}
          baitAvailable={sim.getItemCount('fishing_bait') > 0}
          onComplete={(caught, bonusRunestone, baitUsed) => {
            setFishingOpen(false);
            if (baitUsed && !sim.consumeItem('fishing_bait', 1)) {
              sim.spawnFloatingText(sim.player.x, sim.player.y - 34, 'No bait remained for the cast.', '#e7a46d');
            }
            if (caught) {
              const fishId = getRandomFishSpecies();
              sim.addItem(fishId, 1);
              if (!sim.character.fishBestiary) sim.character.fishBestiary = {};
              const prevFish = sim.character.fishBestiary[fishId];
              sim.character.fishBestiary[fishId] = {
                kills: (prevFish?.kills ?? 0) + 1,
                firstSeenDay: prevFish?.firstSeenDay ?? sim.worldSave.day,
                highestLevel: 1,
              };
              sim.addXp(14);
              sfx.catchFish();
              sim.spawnFloatingText(sim.player.x, sim.player.y - 18, `+1 ${ITEM_CATALOG[fishId].name}`, '#63a6c9', 1.1);
              if (bonusRunestone) {
                sim.addItem('runestone', 1);
                sim.spawnFloatingText(sim.player.x, sim.player.y - 34, '+1 Sunken Runestone!', '#f7d66d', 1.1);
              }
            } else {
              sim.spawnFloatingText(sim.player.x, sim.player.y - 18, 'Line snapped!', '#9fa4b5');
            }
            const ptx = Math.floor(sim.player.x / TILE_SIZE);
            sim.player.facing = ptx >= 0 ? 1 : -1;
            persistCurrentProgress();
            sim.emitHud();
            setUiRevision((v) => v + 1);
          }}
          onCancel={() => setFishingOpen(false)}
        />
      )}

      {/* Village Real-Estate Deed Sign Modal */}
      {sim && activeDeedSign && (() => {
        const econ = ensureAllSettlementEconomies(sim.worldSave, sim.towns)[activeDeedSign.townName];
        return (
          <DeedSignModal
            building={activeDeedSign.building}
            townName={activeDeedSign.townName}
            factionId={activeDeedSign.factionId}
            housingDemand={econ?.housingDemand ?? 1}
            townTreasury={econ?.treasuryGold}
            onUpdateListing={(buildingId, mode, priceGold, rentPerDay) => {
              sim.updateBuildingListing(buildingId, mode, priceGold, rentPerDay);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }}
            onClose={() => setActiveDeedSign(null)}
          />
        );
      })()}

      {/* Stronghold Banner Modal */}
      {sim && activeStrongholdBanner && (() => {
        const snapshot = sim.getMessengerNetworkSnapshot();
        const supplies = snapshot.strongholdSupplies[activeStrongholdBanner.id] ?? {};
        const inboundCaravans = snapshot.caravans.filter(
          (c) =>
            c.status === 'traveling_outbound' &&
            c.targetKind === 'stronghold' &&
            c.targetId === activeStrongholdBanner.id
        );
        return (
          <StrongholdBannerModal
            marker={activeStrongholdBanner}
            colonistCount={sim.colonists.length}
            supplies={supplies}
            inboundCaravans={inboundCaravans}
            playerFaction={sim.worldSave.playerFaction ?? null}
            onRename={(id, newName) => {
              sim.renameStronghold(id, newName);
              setActiveStrongholdBanner((prev) => (prev ? { ...prev, name: newName } : null));
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }}
            onUpdateBannerConfig={(id, opts) => {
              const updated = sim.updateStrongholdConfig(id, opts);
              if (updated) {
                setActiveStrongholdBanner(updated);
              }
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }}
            onFoundFaction={(opts) => {
              sim.foundOrUpdatePlayerFaction(opts);
              const updatedMarker = sim.strongholds.find((s) => s.id === activeStrongholdBanner.id);
              if (updatedMarker) {
                setActiveStrongholdBanner({ ...updatedMarker });
              }
              persistCurrentProgress();
              sim.emitHud();
              setUiRevision((v) => v + 1);
            }}
            onRallyColonists={(id) => {
              sim.rallyColonistsToStronghold(id);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }}
            onWithdrawSupply={(itemId, count) => {
              const res = sim.withdrawStrongholdSupply(activeStrongholdBanner.id, itemId, count);
              if (res.ok) {
                persistCurrentProgress();
                setUiRevision((v) => v + 1);
              }
              return res;
            }}
            onOpenMessenger={() => {
              setActiveStrongholdBanner(null);
              setMessengerTab('caravans');
              setActiveModal('messenger');
            }}
            onClose={() => setActiveStrongholdBanner(null)}
          />
        );
      })()}

      {/* Messenger Birds & Merchants' Guild Caravan Modal */}
      {sim && activeModal === 'messenger' && (
        <MessengerModal
          snapshot={sim.getMessengerNetworkSnapshot()}
          playerName={sim.character.name}
          coopConnected={coopConnected}
          coopRoomCode={coopRoomCode}
          initialTab={messengerTab}
          onSendToElder={(townName, message, birdKind) => {
            const res = sim.sendMessengerBirdToElder(townName, message, birdKind);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onCreateSupplyRequest={(opts) => {
            const res = sim.createElderSupplyRequest(opts);
            if (res.ok) {
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
            return res;
          }}
          onSendToPlayer={(text, targetPlayerId, birdKind) => {
            sim.launchCoopBirdFlight(text, targetPlayerId, birdKind);
            const target = targetPlayerId ? sim.remotePlayers.get(targetPlayerId) : undefined;
            mpRef.current?.send({
              type: 'bird:send',
              text,
              birdKind,
              targetPlayerId,
              targetName: target?.name,
              fromX: sim.player.x,
              fromY: sim.player.y,
            });
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* World Atlas & Regional Fast Travel Modal */}
      {sim && activeModal === 'atlas' && (
        <WorldAtlasModal
          activeRegionId={hud.activeRegionId}
          discoveredRegions={hud.discoveredRegions}
          inOverworld={hud.zoneKind === 'overworld'}
          snowyTileCount={hud.snowyTileCount}
          onTravelToRegion={(regionId) => {
            if (sim.travelToRegion(regionId)) {
              setActiveModal(null);
              persistCurrentProgress();
              setUiRevision((v) => v + 1);
            }
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Scripted Village Trial & Elder Decree Modal */}
      {sim && activeScriptedEvent && (
        <VillageTrialModal
          event={activeScriptedEvent}
          playerGold={sim.character.gold}
          onResolveTrial={(choice, ev) => {
            sim.resolveVillageTrial(choice, ev);
            setActiveScriptedEvent(null);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
          }}
          onDismissDecree={() => {
            setActiveScriptedEvent(null);
            persistCurrentProgress();
            setUiRevision((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}
