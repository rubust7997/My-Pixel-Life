import { CharacterGender, CropPlot, PixelGrid16, RaceId, RemotePlayer, TileOverride, WeatherType, WorldSave } from '../types/game';

export interface SharedWorldSnapshot {
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  tileOverrides: TileOverride[];
  crops: CropPlot[];
  depletedNodes: Record<string, number>;
}

export function createSharedWorldSnapshot(
  world: Pick<WorldSave, 'day' | 'timeOfDay' | 'weather' | 'tileOverrides' | 'crops' | 'depletedNodes'>
): SharedWorldSnapshot {
  return {
    day: world.day,
    timeOfDay: world.timeOfDay,
    weather: world.weather,
    tileOverrides: world.tileOverrides.map((override) => ({ ...override })),
    crops: world.crops.map((crop) => ({ ...crop })),
    depletedNodes: { ...(world.depletedNodes ?? {}) },
  };
}

export interface MultiplayerHandlers {
  onRoomInit: (data: {
    roomCode: string;
    playerId: string;
    isHost: boolean;
    seed: number;
    day: number;
    timeOfDay: number;
    weather: WeatherType;
    tileOverrides: TileOverride[];
    crops: CropPlot[];
    depletedNodes?: Record<string, number>;
    players: RemotePlayer[];
  }) => void;
  onBecomeHost: () => void;
  onPlayerJoined: (player: RemotePlayer) => void;
  onPlayerLeft: (playerId: string) => void;
  onPlayerSync: (player: RemotePlayer) => void;
  onTileSet: (ov: TileOverride) => void;
  onCropUpdate: (crop: CropPlot, remove?: boolean) => void;
  onNodeDeplete?: (data: { nodeId: string; tx: number; ty: number; readyDay: number }) => void;
  onClockSync: (day: number, timeOfDay: number, weather: WeatherType) => void;
  onChatMsg: (sender: string, text: string) => void;
  onBirdDeliver?: (data: {
    id: string;
    fromId: string;
    fromName: string;
    targetPlayerId?: string;
    targetName?: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    birdKind: 'raven' | 'pigeon';
    text: string;
    sentAt: number;
  }) => void;
  onStatusChange: (connected: boolean, roomCode: string | null) => void;
  onConnectionError?: (error: string | null) => void;
}

export function buildWebSocketUrl(
  serverAddress: string | null | undefined,
  currentLocation: Pick<Location, 'protocol' | 'host'>
): string {
  const address = serverAddress?.trim();
  if (!address) {
    if (!currentLocation.host) {
      throw new Error('This page does not have a server address to connect to.');
    }
    const protocol = currentLocation.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${currentLocation.host}/ws`;
  }

  let serverUrl: URL;
  try {
    const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(address) ? address : `http://${address}`;
    serverUrl = new URL(withProtocol);
  } catch {
    throw new Error('Enter a valid server address, such as 192.168.1.25:3000.');
  }

  if (!['http:', 'https:', 'ws:', 'wss:'].includes(serverUrl.protocol)) {
    throw new Error('Server addresses must use http, https, ws, or wss.');
  }
  if (!serverUrl.hostname || serverUrl.username || serverUrl.password) {
    throw new Error('Enter a server address without a username or password.');
  }
  if (serverUrl.search || serverUrl.hash || (serverUrl.pathname !== '/' && serverUrl.pathname !== '/ws')) {
    throw new Error('Enter only the server address and port; the WebSocket path is added automatically.');
  }

  const protocol = serverUrl.protocol === 'https:' || serverUrl.protocol === 'wss:' ? 'wss:' : 'ws:';
  if (currentLocation.protocol === 'https:' && protocol !== 'wss:') {
    throw new Error('This secure page can only connect to a secure WebSocket server (wss://).');
  }
  return `${protocol}//${serverUrl.host}/ws`;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private handlers: MultiplayerHandlers;
  private roomCode: string | null = null;
  private serverAddress: string | null = null;
  private joinPayload: {
    playerId: string;
    name: string;
    seed?: number;
    sharedWorld?: SharedWorldSnapshot;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    sprite: PixelGrid16;
    race?: RaceId;
    gender?: CharacterGender;
  } | null = null;
  private shouldReconnect = false;
  private reconnectTimer: number | null = null;
  private connectionFailureReported = false;
  private hasConnected = false;

  constructor(handlers: MultiplayerHandlers) {
    this.handlers = handlers;
  }

  public connect(
    roomCode: string,
    payload: {
      playerId: string;
      name: string;
      seed?: number;
      sharedWorld?: SharedWorldSnapshot;
      x: number;
      y: number;
      hp: number;
      maxHp: number;
      sprite: PixelGrid16;
      race?: RaceId;
      gender?: CharacterGender;
    },
    serverAddress?: string
  ) {
    this.disconnect();
    this.roomCode = roomCode.trim().toUpperCase() || 'ASHEN-1';
    this.joinPayload = payload;
    this.serverAddress = serverAddress?.trim() || null;
    this.shouldReconnect = true;
    this.connectionFailureReported = false;
    this.hasConnected = false;
    this.openSocket();
  }

  private openSocket() {
    if (!this.roomCode || !this.joinPayload) return;
    let url: string;
    try {
      url = buildWebSocketUrl(this.serverAddress, window.location);
    } catch (error) {
      this.shouldReconnect = false;
      this.handlers.onStatusChange(false, this.roomCode);
      this.handlers.onConnectionError?.(
        error instanceof Error ? error.message : 'The multiplayer server address is invalid.'
      );
      return;
    }
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.hasConnected = true;
      this.connectionFailureReported = false;
      this.handlers.onConnectionError?.(null);
      this.handlers.onStatusChange(true, this.roomCode);
      ws.send(
        JSON.stringify({
          type: 'room:join',
          roomCode: this.roomCode,
          ...this.joinPayload,
        })
      );
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'room:init') {
          this.handlers.onRoomInit(msg);
        } else if (msg.type === 'room:host') {
          this.handlers.onBecomeHost();
        } else if (msg.type === 'player:joined') {
          this.handlers.onPlayerJoined(msg.player);
        } else if (msg.type === 'player:left') {
          this.handlers.onPlayerLeft(msg.playerId);
        } else if (msg.type === 'player:sync') {
          this.handlers.onPlayerSync({
            id: msg.playerId,
            name: msg.name,
            x: msg.x,
            y: msg.y,
            facing: msg.facing,
            hp: msg.hp,
            maxHp: msg.maxHp,
            stealthing: msg.stealthing,
            blocking: msg.blocking,
            sprite: msg.sprite,
            race:
              msg.race === 'elf' || msg.race === 'dwarf' || msg.race === 'ashborn' || msg.race === 'human'
                ? msg.race
                : undefined,
            gender: msg.gender === 'female' ? 'female' : msg.gender === 'male' ? 'male' : undefined,
            swingTimer: msg.swingTimer,
            lastSeen: Date.now(),
          });
        } else if (msg.type === 'tile:set') {
          this.handlers.onTileSet({
            tx: msg.tx,
            ty: msg.ty,
            tile: msg.tile,
            hp: msg.hp,
            maxHp: msg.maxHp,
          });
        } else if (msg.type === 'crop:update') {
          this.handlers.onCropUpdate(
            {
              tx: msg.tx,
              ty: msg.ty,
              type: msg.cropType || 'wheat',
              stage: msg.stage,
              growthProgress: msg.growthProgress,
              watered: msg.watered,
            },
            Boolean(msg.remove)
          );
        } else if (msg.type === 'node:deplete') {
          this.handlers.onNodeDeplete?.({
            nodeId: String(msg.nodeId),
            tx: Number(msg.tx),
            ty: Number(msg.ty),
            readyDay: Number(msg.readyDay),
          });
        } else if (msg.type === 'world:clock') {
          this.handlers.onClockSync(msg.day, msg.timeOfDay, msg.weather);
        } else if (msg.type === 'chat:msg') {
          this.handlers.onChatMsg(msg.sender, msg.text);
        } else if (msg.type === 'bird:deliver') {
          this.handlers.onBirdDeliver?.({
            id: String(msg.id || `bird_${Date.now()}`),
            fromId: String(msg.fromId || ''),
            fromName: String(msg.fromName || 'Traveler'),
            targetPlayerId: msg.targetPlayerId ? String(msg.targetPlayerId) : undefined,
            targetName: msg.targetName ? String(msg.targetName) : undefined,
            fromX: Number(msg.fromX) || 0,
            fromY: Number(msg.fromY) || 0,
            toX: Number(msg.toX) || 0,
            toY: Number(msg.toY) || 0,
            birdKind: msg.birdKind === 'pigeon' ? 'pigeon' : 'raven',
            text: String(msg.text || ''),
            sentAt: Number(msg.sentAt) || Date.now(),
          });
        }
      } catch {
        // ignore malformed server messages
      }
    };

    ws.onerror = () => {
      if (!this.shouldReconnect) return;
      this.reportConnectionFailure(
        this.hasConnected
          ? 'Connection lost. Reconnecting to the multiplayer server…'
          : 'Could not reach the multiplayer server. Check the address, port, and host firewall.'
      );
    };

    ws.onclose = () => {
      this.handlers.onStatusChange(false, this.roomCode);
      if (this.shouldReconnect) {
        this.reportConnectionFailure(
          this.hasConnected
            ? 'Connection lost. Reconnecting to the multiplayer server…'
            : 'Could not reach the multiplayer server. Check the address, port, and host firewall.'
        );
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
      }
    };
  }

  private reportConnectionFailure(message: string) {
    if (this.connectionFailureReported) return;
    this.connectionFailureReported = true;
    this.handlers.onConnectionError?.(message);
  }

  public send(data: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  public disconnect() {
    this.shouldReconnect = false;
    this.connectionFailureReported = false;
    this.hasConnected = false;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.handlers.onStatusChange(false, null);
  }
}
