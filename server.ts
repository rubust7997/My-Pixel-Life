import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const ALLOWED_TTS_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
const MAX_TTS_CACHE = 240;

const ANIME_NEURAL_CAST_MAP: Record<string, { voice: string; pitchPct: number; ratePct: number }> = {
  heroine_sweet: { voice: 'en-US-AvaMultilingualNeural', pitchPct: 2, ratePct: 0 },
  lady_noble: { voice: 'en-GB-HollieNeural', pitchPct: -2, ratePct: -3 },
  rogue_spunky: { voice: 'en-US-AriaNeural', pitchPct: 3, ratePct: 6 },
  crone_mystic: { voice: 'en-IE-EmilyNeural', pitchPct: -5, ratePct: -7 },
  slime_sprite: { voice: 'en-US-EmmaMultilingualNeural', pitchPct: 4, ratePct: 3 },
  hero_youth: { voice: 'en-US-GuyNeural', pitchPct: 2, ratePct: 4 },
  sage_scholar: { voice: 'en-GB-OliverNeural', pitchPct: -2, ratePct: -4 },
  warrior_gruff: { voice: 'en-US-ChristopherNeural', pitchPct: -5, ratePct: -5 },
  trickster_imp: { voice: 'en-US-RogerNeural', pitchPct: 5, ratePct: 9 },
  beast_titan: { voice: 'en-US-SteffanNeural', pitchPct: -6, ratePct: -7 },
};

function sanitizeNeuralTtsText(raw: string): string {
  return raw
    .replace(/&/g, ' and ')
    .replace(/[<>]/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
}

function formatSignedPct(val: number, min: number, max: number): string {
  const clamped = Math.round(Math.max(min, Math.min(max, val)));
  return clamped >= 0 ? `+${clamped}%` : `${clamped}%`;
}

let cachedTtsAi: GoogleGenAI | null = null;
let cachedTtsKey = '';

function getTtsAiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!key) return null;
  if (!cachedTtsAi || cachedTtsKey !== key) {
    cachedTtsKey = key;
    cachedTtsAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

type ValidRace = 'human' | 'elf' | 'dwarf' | 'ashborn';
type ValidGender = 'male' | 'female';

function normalizeRace(raw: unknown): ValidRace {
  return raw === 'elf' || raw === 'dwarf' || raw === 'ashborn' ? raw : 'human';
}

function normalizeGender(raw: unknown): ValidGender {
  return raw === 'female' ? 'female' : 'male';
}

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
  race: ValidRace;
  gender: ValidGender;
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
  depletedNodes: Map<string, number>;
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
      depletedNodes: new Map(),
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

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/tts/status', (_req, res) => {
    res.json({
      configured: Boolean((process.env.GEMINI_API_KEY ?? '').trim()),
      model: TTS_MODEL,
      neuralAnimeTts: true,
    });
  });

  app.post('/api/tts/neural', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const text = sanitizeNeuralTtsText(rawText);
    if (!text) {
      res.status(400).json({ error: 'Text is required for neural voice synthesis.' });
      return;
    }

    const castIdRaw = typeof req.body?.animeCast === 'string' ? req.body.animeCast.trim() : 'heroine_sweet';
    const castSpec = ANIME_NEURAL_CAST_MAP[castIdRaw] ?? ANIME_NEURAL_CAST_MAP.heroine_sweet;
    const mood = typeof req.body?.mood === 'string' ? req.body.mood.toLowerCase() : '';
    const pitchDeltaRaw = Number(req.body?.pitchDeltaPct);
    const pitchDelta = Number.isFinite(pitchDeltaRaw) ? Math.max(-3, Math.min(3, pitchDeltaRaw)) : 0;

    let moodPitch = 0;
    let moodRate = 0;
    if (mood.includes('angry') || mood.includes('fierce') || mood.includes('hostile')) {
      moodPitch = 1;
      moodRate = 5;
    } else if (mood.includes('shy') || mood.includes('flustered')) {
      moodPitch = 1;
      moodRate = -4;
    } else if (mood.includes('sad') || mood.includes('somber')) {
      moodPitch = -2;
      moodRate = -6;
    } else if (mood.includes('warm') || mood.includes('happy') || mood.includes('flirty')) {
      moodPitch = 1;
      moodRate = 2;
    }

    const pitch = formatSignedPct(castSpec.pitchPct + pitchDelta + moodPitch, -8, 6);
    const rate = formatSignedPct(castSpec.ratePct + moodRate, -14, 14);
    const cacheKey = `neural_v2::${castIdRaw}::${pitch}::${rate}::${text}`;

    const hit = ttsCache.get(cacheKey);
    if (hit) {
      res.json({
        audioBase64: hit.audioBase64,
        mimeType: hit.mimeType,
        animeCast: castIdRaw,
        cached: true,
      });
      return;
    }

    const synthOnce = async () => {
      const tts = new MsEdgeTTS();
      try {
        await tts.setMetadata(castSpec.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        const { audioStream } = tts.toStream(text, { pitch, rate });
        const chunks: Buffer[] = [];
        for await (const chunk of audioStream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
      } finally {
        tts.close();
      }
    };

    try {
      let buf: Buffer;
      try {
        buf = await synthOnce();
      } catch {
        buf = await synthOnce();
      }
      if (!buf || buf.length < 400) {
        res.status(502).json({ error: 'Neural TTS returned empty audio.' });
        return;
      }
      const audioBase64 = buf.toString('base64');
      const mimeType = 'audio/mpeg';
      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, { audioBase64, mimeType });
      res.json({
        audioBase64,
        mimeType,
        animeCast: castIdRaw,
        cached: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error && err.message ? err.message : 'Neural anime voice synthesis failed.';
      res.status(503).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for voice synthesis.' });
      return;
    }
    const text = rawText.slice(0, 600);
    const requestedVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
    const voiceName = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
    const style = typeof req.body?.style === 'string' ? req.body.style.trim().slice(0, 220) : '';

    const ttsAi = getTtsAiClient();
    if (!ttsAi) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable Studio AI voice acting.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const cacheKey = `${voiceName}::${style}::${text}`;
    const hit = ttsCache.get(cacheKey);
    if (hit) {
      res.json({
        audioBase64: hit.audioBase64,
        mimeType: hit.mimeType,
        voiceName,
        cached: true,
      });
      return;
    }

    try {
      const part: { text: string; speechMetadata?: { style: string } } = { text };
      if (style) {
        part.speechMetadata = { style };
      }

      const response = await ttsAi.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [part],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        res.status(502).json({ error: 'Voice synthesis returned no audio payload.' });
        return;
      }

      const mimeType = inlineData.mimeType || 'audio/wav';
      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, { audioBase64: inlineData.data, mimeType });

      res.json({
        audioBase64: inlineData.data,
        mimeType,
        voiceName,
        cached: false,
      });
    } catch (err: unknown) {
      const anyErr = err as { status?: number; code?: number; message?: string };
      const status =
        typeof anyErr?.status === 'number' && anyErr.status >= 400 && anyErr.status < 600
          ? anyErr.status
          : 500;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to synthesize NPC voice audio.';
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);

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

          if (!room.hostId && msg.sharedWorld && typeof msg.sharedWorld === 'object') {
            const sharedWorld = msg.sharedWorld;
            if (typeof sharedWorld.day === 'number' && Number.isFinite(sharedWorld.day)) room.day = sharedWorld.day;
            if (typeof sharedWorld.timeOfDay === 'number' && Number.isFinite(sharedWorld.timeOfDay)) {
              room.timeOfDay = sharedWorld.timeOfDay;
            }
            if (typeof sharedWorld.weather === 'string') room.weather = sharedWorld.weather;
            if (Array.isArray(sharedWorld.tileOverrides)) {
              for (const override of sharedWorld.tileOverrides) {
                if (!Number.isFinite(Number(override?.tx)) || !Number.isFinite(Number(override?.ty))) continue;
                const tx = Math.floor(Number(override.tx));
                const ty = Math.floor(Number(override.ty));
                room.tileOverrides.set(`${tx},${ty}`, {
                  tx,
                  ty,
                  tile: String(override.tile),
                  hp: Number.isFinite(Number(override.hp)) ? Number(override.hp) : undefined,
                  maxHp: Number.isFinite(Number(override.maxHp)) ? Number(override.maxHp) : undefined,
                });
              }
            }
            if (Array.isArray(sharedWorld.crops)) {
              for (const crop of sharedWorld.crops) {
                if (!Number.isFinite(Number(crop?.tx)) || !Number.isFinite(Number(crop?.ty))) continue;
                const tx = Math.floor(Number(crop.tx));
                const ty = Math.floor(Number(crop.ty));
                room.crops.set(`${tx},${ty}`, {
                  tx,
                  ty,
                  type: String(crop.type || 'wheat'),
                  stage: Number(crop.stage) || 0,
                  growthProgress: Number(crop.growthProgress) || 0,
                  watered: Boolean(crop.watered),
                });
              }
            }
            if (sharedWorld.depletedNodes && typeof sharedWorld.depletedNodes === 'object') {
              for (const [nodeId, readyDay] of Object.entries(sharedWorld.depletedNodes)) {
                if (typeof readyDay === 'number' && Number.isFinite(readyDay)) {
                  room.depletedNodes.set(nodeId, readyDay);
                }
              }
            }
          }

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
            race: normalizeRace(msg.race),
            gender: normalizeGender(msg.gender),
            swingTimer: 0,
            ws,
          };

          room.players.set(pid, playerRecord);
          if (!room.hostId) {
            room.hostId = pid;
          }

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
              depletedNodes: Object.fromEntries(room.depletedNodes),
              players: otherPlayers,
            })
          );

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
          if (msg.race !== undefined) p.race = normalizeRace(msg.race);
          if (msg.gender !== undefined) p.gender = normalizeGender(msg.gender);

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
              race: p.race,
              gender: p.gender,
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
        } else if (type === 'node:deplete') {
          const nodeId = String(msg.nodeId || '');
          const tx = Math.floor(Number(msg.tx));
          const ty = Math.floor(Number(msg.ty));
          const readyDay = Number(msg.readyDay);
          if (!nodeId || !Number.isFinite(readyDay)) return;
          currentRoom.depletedNodes.set(nodeId, readyDay);
          broadcastRoom(
            currentRoom,
            { type: 'node:deplete', nodeId, tx, ty, readyDay },
            currentPlayerId
          );
        } else if (type === 'chat:send') {
          const text = String(msg.text || '').trim().slice(0, 200);
          if (!text) return;
          const p = currentRoom.players.get(currentPlayerId);
          broadcastRoom(currentRoom, {
            type: 'chat:msg',
            sender: p?.name || 'Traveler',
            text,
          });
        } else if (type === 'bird:send') {
          const text = String(msg.text || '').trim().slice(0, 280);
          if (!text) return;
          const sender = currentRoom.players.get(currentPlayerId);
          const targetId = msg.targetPlayerId ? String(msg.targetPlayerId) : undefined;
          const targetPlayer = targetId ? currentRoom.players.get(targetId) : undefined;
          const birdKind = msg.birdKind === 'pigeon' ? 'pigeon' : 'raven';
          const payload = {
            type: 'bird:deliver',
            id: `bird_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            fromId: currentPlayerId,
            fromName: sender?.name || 'Traveler',
            targetPlayerId: targetPlayer?.id,
            targetName: targetPlayer?.name || 'All Allies',
            fromX: Number.isFinite(Number(msg.fromX)) ? Number(msg.fromX) : sender?.x ?? 48 * 32,
            fromY: Number.isFinite(Number(msg.fromY)) ? Number(msg.fromY) : sender?.y ?? 48 * 32,
            toX: targetPlayer ? targetPlayer.x : sender?.x ?? 48 * 32,
            toY: targetPlayer ? targetPlayer.y : sender?.y ?? 48 * 32,
            birdKind,
            text,
            sentAt: Date.now(),
          };
          broadcastRoom(currentRoom, payload, currentPlayerId);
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

  server.listen(PORT, HOST, () => {
    console.log(`My Pixel Life server running on http://${HOST}:${PORT}`);
  });
}

startServer();
