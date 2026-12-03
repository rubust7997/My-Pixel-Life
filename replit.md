# Running My Pixel Life

## Replit preview

The project uses Node.js 22 for its current Electron packaging dependencies. The Replit workflow starts the web game with:

```sh
HOST=0.0.0.0 PORT=5000 npm run dev
```

The Express server defaults to `127.0.0.1:3000` outside Replit, so local development does not expose a server to the LAN. Set `HOST=0.0.0.0` only when intentionally making it reachable from other devices.

## Checks

```sh
npm run lint
npm run build
```

## Desktop builds

```sh
npm run electron:build
npm run electron:linux
npm run electron:win
```
