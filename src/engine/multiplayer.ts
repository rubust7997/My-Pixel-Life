import { CropPlot, PixelGrid16, RemotePlayer, TileOverride, WeatherType } from '../types/game';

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
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private handlers: MultiplayerHandlers;
  private roomCode: string | null = null;
  private joinPayload: {
    playerId: string;
    name: string;
    seed?: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    sprite: PixelGrid16;
  } | null = null;
  private shouldReconnect = false;
  private reconnectTimer: number | null = null;

  constructor(handlers: MultiplayerHandlers) {
    this.handlers = handlers;
  }

  public connect(
    roomCode: string,
    payload: {
      playerId: string;
      name: string;
      seed?: number;
      x: number;
      y: number;
      hp: number;
      maxHp: number;
      sprite: PixelGrid16;
    }
  ) {
    this.disconnect();
    this.roomCode = roomCode.trim().toUpperCase() || 'ASHEN-1';
    this.joinPayload = payload;
    this.shouldReconnect = true;
    this.openSocket();
  }

  private openSocket() {
    if (!this.roomCode || !this.joinPayload) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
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

    ws.onclose = () => {
      this.handlers.onStatusChange(false, this.roomCode);
      if (this.shouldReconnect) {
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
      }
    };
  }

  public send(data: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  public disconnect() {
    this.shouldReconnect = false;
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
