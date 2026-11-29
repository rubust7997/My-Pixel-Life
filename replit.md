# Running My Pixel Life

## Replit preview

The project uses Node.js 22 for its current Electron packaging dependencies. The Replit workflow starts the web game with:

```sh
PORT=5000 npm run dev
```

The Express server defaults to port 3000 when `PORT` is not set.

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
