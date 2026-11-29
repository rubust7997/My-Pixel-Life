import 'dotenv/config';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface RoomPlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  stealthing: boolean;
  blocking: boolean;
  sprite: string[];
  swingTimer: number;
  ws: WebSocket;
}

interface RoomState {
  code: string;
  seed: number;
  day: number;
  timeOfDay: number;
  weather: string;
  hostId: string | null;
  tileOverrides: Map<string, { tx: number; ty: number; tile: string; hp?: number; maxHp?: number }>;
  crops: Map<string, { tx: number; ty: number; type: string; stage: number; growthProgress: number; watered: boolean }>;
  players: Map<string, RoomPlayer>;
}

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(code: string, seed?: number): RoomState {
  const normalized = code.trim().toUpperCase().slice(0, 16) || 'ASHEN-1';
  let room = rooms.get(normalized);
  if (!room) {
    room = {
      code: normalized,
      seed: typeof seed === 'number' ? seed : Math.floor(Math.random() * 999999) + 1,
      day: 1,
      timeOfDay: 0.18,
      weather: 'clear',
      hostId: null,
      tileOverrides: new Map(),
      crops: new Map(),
      players: new Map(),
    };
    rooms.set(normalized, room);
  }
  return room;
}

function broadcastRoom(room: RoomState, payload: unknown, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const [pid, player] of room.players.entries()) {
    if (excludeId && pid === excludeId) continue;
    if (player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Gemini Dungeon Master: NPC & Patron God Dialogue
  app.post('/api/dm/dialogue', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const {
        npcName,
        npcRole,
        npcPersona,
        faction,
        factionName,
        factionStanding,
        factionRep,
        canTrade,
        canRecruit,
        playerName,
        playerLevel,
        playerMessage,
        worldContext,
      } = req.body ?? {};

      if (!playerMessage || typeof playerMessage !== 'string') {
        res.status(400).json({ error: 'playerMessage is required.' });
        return;
      }

      const isHostileStanding = typeof factionRep === 'number' && factionRep < 0;

      const systemPrompt = [
        `You are the Dungeon Master and Storyteller for "My Pixel Life", a dark medieval fantasy 2D survival RPG (tone: Project Zomboid tension + RimWorld survival + dark isekai).`,
        `The player (${playerName || 'Traveler'}, Level ${playerLevel || 1}) was summoned ("isekai'd") by Aurelion, the dying God of the Hearth, into a fog-shrouded world plagued by necromancers and nightly corpse hordes.`,
        `You are currently voicing: ${npcName} (${npcRole}, Role: ${faction}, Faction Allegiance: ${factionName || 'The Hearthwardens'}).`,
        `Player standing with ${factionName || 'this faction'}: ${factionStanding || 'Neutral'} (Reputation: ${factionRep ?? 0}). Reflect this standing realistically in tone—cold/suspicious if Unfriendly, respectful/warm if Friendly/Honored/Exalted.`,
        `Persona notes: ${npcPersona || 'A weary survivor guarding what remains of the hearth.'}`,
        `World state: Day ${worldContext?.day ?? 1}, Phase: ${worldContext?.phase ?? 'Day'}, Weather: ${worldContext?.weather ?? 'clear'}, Biome: ${worldContext?.biome ?? 'Ashen Meadow'}, Stronghold structures built: ${worldContext?.structures ?? 0}, Colonists: ${worldContext?.colonists ?? 0}, Total Undead Slain: ${worldContext?.kills ?? 0}.`,
        `Keep replies atmospheric, terse, evocative (2 to 4 sentences max).`,
        `If the player asks for work, guidance, or quests, you may include a questOffer using ONLY these valid targetKeys:`,
        `- kill: "corpse", "bone_archer", "fog_stalker", "blight_hound", "crypt_knight", "necromancer", or "any_undead"`,
        `- gather: "wood", "stone", "iron_ore", "runestone", "berries", "shadow_herb", "bone_shard"`,
        `- build: "wood_wall", "stone_wall", "torch_post", "watchtower", "cobble_path", "wood_bridge"`,
        `- survive_night: "night"`,
        canTrade && !isHostileStanding
          ? `If appropriate for a merchant/trader, you may offer a fair tradeOffer using item ids from: "iron_ore", "runestone", "arrow_bundle", "bolt_bundle", "bread", "healing_salve", "mana_vial", "wheat_seed", "sunroot_seed", "nightshade_seed", "shovel".`
          : `Set tradeOffer to null.`,
        canRecruit && !isHostileStanding
          ? `If the player persuades this survivor or shows strength/hospitality, set willingToJoin to true.`
          : `Set willingToJoin to false.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: playerMessage.slice(0, 600),
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING, description: 'In-character spoken dialogue.' },
              mood: { type: Type.STRING, description: 'One or two word emotional tone.' },
              willingToJoin: { type: Type.BOOLEAN },
              questOffer: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  objectiveType: {
                    type: Type.STRING,
                    enum: ['kill', 'gather', 'build', 'survive_night'],
                  },
                  targetKey: { type: Type.STRING },
                  targetCount: { type: Type.INTEGER },
                  rewardGold: { type: Type.INTEGER },
                  rewardXp: { type: Type.INTEGER },
                },
                required: [
                  'title',
                  'description',
                  'objectiveType',
                  'targetKey',
                  'targetCount',
                  'rewardGold',
                  'rewardXp',
                ],
              },
              tradeOffer: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  giveItemId: { type: Type.STRING },
                  giveCount: { type: Type.INTEGER },
                  costGold: { type: Type.INTEGER },
                  label: { type: Type.STRING },
                },
                required: ['giveItemId', 'giveCount', 'costGold', 'label'],
              },
            },
            required: ['reply', 'mood', 'willingToJoin'],
          },
        },
      });

      const text = (response.text ?? '{}').trim();
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reach Gemini Dungeon Master.';
      const status = message.includes('403') || message.includes('PERMISSION_DENIED') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  });

  // Gemini Dungeon Master: Dynamic World Chronicle / Omen
  app.post('/api/dm/chronicle', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const { eventType, day, weather, biome, colonists, kills, playerHpPct } = req.body ?? {};

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Narrate a brief 1-2 sentence dark fantasy Dungeon Master chronicle for this moment: Event=${eventType}, Day=${day}, Weather=${weather}, Biome=${biome}, Colonists=${colonists}, UndeadSlain=${kills}, PlayerHP=${playerHpPct}%.`,
        config: {
          systemInstruction:
            'You are Aurelion, the dying God of the Hearth & Dungeon Master of My Pixel Life. Speak in evocative, concise dark medieval fantasy prose (under 35 words). No markdown.',
        },
      });

      res.json({ text: (response.text ?? '').trim() });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Chronicle generation failed.';
      res.status(500).json({ error: message });
    }
  });

  const server = http.createServer(app);

  // WebSocket Co-op Multiplayer Server on /ws
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoom: RoomState | null = null;
    let currentPlayerId: string | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const type = msg?.type;

        if (type === 'room:join') {
          const room = getOrCreateRoom(msg.roomCode || 'ASHEN-1', msg.seed);
          const pid = String(msg.playerId || `p_${Math.random().toString(36).slice(2, 9)}`);

          // Remove from previous room if any
          if (currentRoom && currentPlayerId) {
            currentRoom.players.delete(currentPlayerId);
            broadcastRoom(currentRoom, { type: 'player:left', playerId: currentPlayerId });
          }

          currentRoom = room;
          currentPlayerId = pid;

          const playerRecord: RoomPlayer = {
            id: pid,
            name: String(msg.name || 'Traveler').slice(0, 24),
            x: Number(msg.x) || 48 * 32,
            y: Number(msg.y) || 48 * 32,
            facing: 1,
            hp: Number(msg.hp) || 100,
            maxHp: Number(msg.maxHp) || 100,
            stealthing: false,
            blocking: false,
            sprite: Array.isArray(msg.sprite) ? msg.sprite : [],
            swingTimer: 0,
            ws,
          };

          room.players.set(pid, playerRecord);
          if (!room.hostId) {
            room.hostId = pid;
          }

          // Initial full state sync to joining client
          const otherPlayers = Array.from(room.players.values())
            .filter((p) => p.id !== pid)
            .map(({ ws: _ws, ...rest }) => rest);

          ws.send(
            JSON.stringify({
              type: 'room:init',
              roomCode: room.code,
              playerId: pid,
              isHost: room.hostId === pid,
              seed: room.seed,
              day: room.day,
              timeOfDay: room.timeOfDay,
              weather: room.weather,
              tileOverrides: Array.from(room.tileOverrides.values()),
              crops: Array.from(room.crops.values()),
              players: otherPlayers,
            })
          );

          // Broadcast join to others
          const { ws: _ignore, ...publicPlayer } = playerRecord;
          broadcastRoom(room, { type: 'player:joined', player: publicPlayer }, pid);
          return;
        }

        if (!currentRoom || !currentPlayerId) return;

        if (type === 'player:sync') {
          const p = currentRoom.players.get(currentPlayerId);
          if (!p) return;
          p.x = Number(msg.x) || p.x;
          p.y = Number(msg.y) || p.y;
          p.facing = msg.facing === -1 ? -1 : 1;
          p.hp = Number(msg.hp) ?? p.hp;
          p.maxHp = Number(msg.maxHp) ?? p.maxHp;
          p.stealthing = Boolean(msg.stealthing);
          p.blocking = Boolean(msg.blocking);
          p.swingTimer = Number(msg.swingTimer) || 0;
          if (Array.isArray(msg.sprite)) p.sprite = msg.sprite;

          broadcastRoom(
            currentRoom,
            {
              type: 'player:sync',
              playerId: currentPlayerId,
              x: p.x,
              y: p.y,
              facing: p.facing,
              hp: p.hp,
              maxHp: p.maxHp,
              stealthing: p.stealthing,
              blocking: p.blocking,
              swingTimer: p.swingTimer,
              sprite: p.sprite,
              name: p.name,
            },
            currentPlayerId
          );
        } else if (type === 'tile:set') {
          const tx = Math.floor(Number(msg.tx));
          const ty = Math.floor(Number(msg.ty));
          const key = `${tx},${ty}`;
          const override = {
            tx,
            ty,
            tile: String(msg.tile),
            hp: msg.hp !== undefined ? Number(msg.hp) : undefined,
            maxHp: msg.maxHp !== undefined ? Number(msg.maxHp) : undefined,
          };
          currentRoom.tileOverrides.set(key, override);
          broadcastRoom(currentRoom, { type: 'tile:set', ...override }, currentPlayerId);
        } else if (type === 'crop:update') {
          const tx = Math.floor(Number(msg.tx));
          const ty = Math.floor(Number(msg.ty));
          const key = `${tx},${ty}`;
          if (msg.remove) {
            currentRoom.crops.delete(key);
            broadcastRoom(currentRoom, { type: 'crop:update', tx, ty, remove: true }, currentPlayerId);
          } else {
            const crop = {
              tx,
              ty,
              type: String(msg.cropType || 'wheat'),
              stage: Number(msg.stage) || 0,
              growthProgress: Number(msg.growthProgress) || 0,
              watered: Boolean(msg.watered),
            };
            currentRoom.crops.set(key, crop);
            broadcastRoom(
              currentRoom,
              {
                type: 'crop:update',
                tx: crop.tx,
                ty: crop.ty,
                cropType: crop.type,
                stage: crop.stage,
                growthProgress: crop.growthProgress,
                watered: crop.watered,
              },
              currentPlayerId
            );
          }
        } else if (type === 'world:clock') {
          if (currentRoom.hostId === currentPlayerId) {
            currentRoom.day = Number(msg.day) || currentRoom.day;
            currentRoom.timeOfDay = Number(msg.timeOfDay) ?? currentRoom.timeOfDay;
            currentRoom.weather = String(msg.weather || currentRoom.weather);
            broadcastRoom(
              currentRoom,
              {
                type: 'world:clock',
                day: currentRoom.day,
                timeOfDay: currentRoom.timeOfDay,
                weather: currentRoom.weather,
              },
              currentPlayerId
            );
          }
        } else if (type === 'chat:send') {
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const p = currentRoom.players.get(currentPlayerId);
          broadcastRoom(currentRoom, {
            type: 'chat:msg',
            sender: p?.name || 'Traveler',
            text,
          });
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (currentRoom && currentPlayerId) {
        currentRoom.players.delete(currentPlayerId);
        if (currentRoom.hostId === currentPlayerId) {
          const next = currentRoom.players.keys().next();
          currentRoom.hostId = next.done ? null : next.value;
          if (currentRoom.hostId) {
            const newHost = currentRoom.players.get(currentRoom.hostId);
            if (newHost && newHost.ws.readyState === WebSocket.OPEN) {
              newHost.ws.send(JSON.stringify({ type: 'room:host' }));
            }
          }
        }
        broadcastRoom(currentRoom, { type: 'player:left', playerId: currentPlayerId });
        if (currentRoom.players.size === 0 && currentRoom.tileOverrides.size === 0) {
          rooms.delete(currentRoom.code);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`My Pixel Life server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
