const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

let mainWindow = null;
let httpServer = null;

const PORT = Number(process.env.PORT || 3000);
const LOCAL_BIND_ADDRESS = 'localhost';

const rooms = new Map();
let webSocketServer = null;
let lanHosting = false;
let serverBindAddress = LOCAL_BIND_ADDRESS;

function getOrCreateRoom(code, seed) {
  const normalized = (code || '').trim().toUpperCase().slice(0, 16) || 'ASHEN-1';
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

function broadcastRoom(room, payload, excludeId) {
  const raw = JSON.stringify(payload);
  for (const [pid, player] of room.players.entries()) {
    if (excludeId && pid === excludeId) continue;
    if (player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}

function listenHttpServer(host) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      httpServer.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      httpServer.removeListener('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(PORT, host);
  });
}

async function setLanHosting(enabled) {
  if (lanHosting === enabled) return;
  const desiredHost = enabled ? '0.0.0.0' : LOCAL_BIND_ADDRESS;
  const previousHost = serverBindAddress;

  if (!enabled && webSocketServer) {
    for (const client of webSocketServer.clients) {
      client.close(1001, 'LAN hosting stopped');
    }
  }

  if (httpServer.listening) {
    await new Promise((resolve, reject) => {
      httpServer.close((error) => (error ? reject(error) : resolve()));
    });
  }

  try {
    await listenHttpServer(desiredHost);
    serverBindAddress = desiredHost;
  } catch (error) {
    try {
      await listenHttpServer(previousHost);
    } catch {
      // The original listen error is more useful to the UI.
    }
    if (httpServer.listening) {
      serverBindAddress = previousHost;
    } else {
      lanHosting = false;
    }
    throw error;
  }

  lanHosting = enabled;
}

function getLanAddresses() {
  const addresses = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const network of interfaces || []) {
      if (!network.internal && (network.family === 'IPv4' || network.family === 4)) {
        addresses.push(network.address);
      }
    }
  }
  return [...new Set(addresses)].sort();
}

function startGameServer() {
  return new Promise((resolve, reject) => {
    const serverApp = express();
    serverApp.use(express.json({ limit: '1mb' }));

    const neuralTtsCache = new Map();
    const ANIME_NEURAL_CAST_MAP = {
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

    serverApp.get('/api/tts/status', (_req, res) => {
      res.json({ configured: false, neuralAnimeTts: true });
    });

    serverApp.post('/api/tts/neural', async (req, res) => {
      const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
      const text = rawText
        .replace(/&/g, ' and ')
        .replace(/[<>]/g, ' ')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600);
      if (!text) {
        res.status(400).json({ error: 'Text is required for neural voice synthesis.' });
        return;
      }
      const castId = typeof req.body?.animeCast === 'string' ? req.body.animeCast.trim() : 'heroine_sweet';
      const castSpec = ANIME_NEURAL_CAST_MAP[castId] || ANIME_NEURAL_CAST_MAP.heroine_sweet;
      const pitchDeltaRaw = Number(req.body?.pitchDeltaPct);
      const pitchDelta = Number.isFinite(pitchDeltaRaw) ? Math.max(-3, Math.min(3, pitchDeltaRaw)) : 0;
      const fmtPct = (v, min, max) => {
        const c = Math.round(Math.max(min, Math.min(max, v)));
        return c >= 0 ? `+${c}%` : `${c}%`;
      };
      const pitch = fmtPct(castSpec.pitchPct + pitchDelta, -8, 6);
      const rate = fmtPct(castSpec.ratePct, -14, 14);
      const cacheKey = `neural_v2::${castId}::${pitch}::${text}`;
      const cached = neuralTtsCache.get(cacheKey);
      if (cached) {
        res.json({ audioBase64: cached, mimeType: 'audio/mpeg', animeCast: castId, cached: true });
        return;
      }
      try {
        const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts');
        const tts = new MsEdgeTTS();
        try {
          await tts.setMetadata(castSpec.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
          const { audioStream } = tts.toStream(text, { pitch, rate });
          const chunks = [];
          for await (const chunk of audioStream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const buf = Buffer.concat(chunks);
          const audioBase64 = buf.toString('base64');
          if (neuralTtsCache.size >= 200) {
            const oldest = neuralTtsCache.keys().next().value;
            if (oldest) neuralTtsCache.delete(oldest);
          }
          neuralTtsCache.set(cacheKey, audioBase64);
          res.json({ audioBase64, mimeType: 'audio/mpeg', animeCast: castId, cached: false });
        } finally {
          tts.close();
        }
      } catch (err) {
        res.status(503).json({ error: err instanceof Error ? err.message : 'Neural TTS unavailable offline.' });
      }
    });

    const distPath = path.join(__dirname, '..', 'dist');
    serverApp.use(express.static(distPath));
    serverApp.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    httpServer = http.createServer(serverApp);

    webSocketServer = new WebSocketServer({ server: httpServer, path: '/ws' });

    webSocketServer.on('connection', (ws) => {
      let currentRoom = null;
      let currentPlayerId = null;

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          const type = msg && msg.type;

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

            const playerRecord = {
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
            if (!room.hostId) room.hostId = pid;

            const otherPlayers = Array.from(room.players.values())
              .filter((p) => p.id !== pid)
              .map(({ ws: _ws, ...rest }) => rest);

            ws.send(JSON.stringify({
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
            }));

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

            broadcastRoom(currentRoom, {
              type: 'player:sync',
              playerId: currentPlayerId,
              x: p.x, y: p.y, facing: p.facing,
              hp: p.hp, maxHp: p.maxHp,
              stealthing: p.stealthing, blocking: p.blocking,
              swingTimer: p.swingTimer, sprite: p.sprite, name: p.name,
            }, currentPlayerId);
          } else if (type === 'tile:set') {
            const tx = Math.floor(Number(msg.tx));
            const ty = Math.floor(Number(msg.ty));
            const key = `${tx},${ty}`;
            const override = {
              tx, ty,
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
                tx, ty,
                type: String(msg.cropType || 'wheat'),
                stage: Number(msg.stage) || 0,
                growthProgress: Number(msg.growthProgress) || 0,
                watered: Boolean(msg.watered),
              };
              currentRoom.crops.set(key, crop);
              broadcastRoom(currentRoom, {
                type: 'crop:update', tx: crop.tx, ty: crop.ty,
                cropType: crop.type, stage: crop.stage,
                growthProgress: crop.growthProgress, watered: crop.watered,
              }, currentPlayerId);
            }
          } else if (type === 'world:clock') {
            if (currentRoom.hostId === currentPlayerId) {
              currentRoom.day = Number(msg.day) || currentRoom.day;
              currentRoom.timeOfDay = Number(msg.timeOfDay) ?? currentRoom.timeOfDay;
              currentRoom.weather = String(msg.weather || currentRoom.weather);
              broadcastRoom(currentRoom, {
                type: 'world:clock',
                day: currentRoom.day,
                timeOfDay: currentRoom.timeOfDay,
                weather: currentRoom.weather,
              }, currentPlayerId);
            }
          } else if (type === 'node:deplete') {
            const nodeId = String(msg.nodeId || '');
            const tx = Math.floor(Number(msg.tx));
            const ty = Math.floor(Number(msg.ty));
            const readyDay = Number(msg.readyDay);
            if (!nodeId || !Number.isFinite(readyDay)) return;
            currentRoom.depletedNodes.set(nodeId, readyDay);
            broadcastRoom(currentRoom, {
              type: 'node:deplete',
              nodeId,
              tx,
              ty,
              readyDay,
            }, currentPlayerId);
          } else if (type === 'chat:send') {
            const text = String(msg.text || '').trim().slice(0, 200);
            if (!text) return;
            const p = currentRoom.players.get(currentPlayerId);
            broadcastRoom(currentRoom, {
              type: 'chat:msg',
              sender: p ? p.name : 'Traveler',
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

    httpServer.once('error', reject);
    httpServer.listen(PORT, LOCAL_BIND_ADDRESS, () => {
      httpServer.removeListener('error', reject);
      console.log(`My Pixel Life game server running on port ${PORT}`);
      resolve();
    });
  });
}

ipcMain.handle('lan-hosting:set', async (event, enabled) => {
  const frameUrl = event.senderFrame?.url || '';
  if (
    !mainWindow ||
    event.sender !== mainWindow.webContents ||
    !frameUrl.startsWith(`http://${LOCAL_BIND_ADDRESS}:${PORT}/`)
  ) {
    return { ok: false, enabled: lanHosting, port: PORT, addresses: [], error: 'LAN hosting is unavailable.' };
  }
  if (typeof enabled !== 'boolean') {
    return { ok: false, enabled: lanHosting, port: PORT, addresses: [], error: 'Invalid LAN hosting request.' };
  }

  try {
    await setLanHosting(enabled);
    return {
      ok: true,
      enabled: lanHosting,
      port: PORT,
      addresses: lanHosting ? getLanAddresses() : [],
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      enabled: lanHosting,
      port: PORT,
      addresses: lanHosting ? getLanAddresses() : [],
      error: `Could not ${enabled ? 'start' : 'stop'} LAN hosting on port ${PORT}: ${detail}`,
    };
  }
});

function createWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    title: 'My Pixel Life',
    backgroundColor: '#090b0f',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWindow.loadURL(`http://localhost:${PORT}`);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await startGameServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (httpServer) {
    httpServer.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
