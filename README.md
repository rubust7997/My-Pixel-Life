# My Pixel Life

My Pixel Life is a pixel-art life simulation game.

## Download

Download the latest installers from [GitHub Releases](https://github.com/rubust7997/My-Pixel-Life/releases/latest):

- **Windows:** run the `Setup.exe` installer. A portable `.exe` is also provided.
- **Linux:** use the `.AppImage` or install the `.deb` package.

New installers are built for Windows and Linux and attached to a GitHub Release whenever a version tag starting with `v` is pushed.

## Build desktop installers locally

Use Node.js 22.12 or newer, then run:

```sh
npm ci
npm run electron:win
npm run electron:linux
```

Installers are written to `release/`. Build Windows installers on Windows and Linux installers on Linux; the release workflow builds each on its native runner.

## LAN co-op

In the desktop app, select **Co-op Multiplayer** and choose **Host on LAN** to make the game server reachable on your local network. Share a copied invite link, or give guests the displayed address and room code. Guests can open the link in a browser or enter the host address and port in their own game.

LAN hosting opens the displayed TCP port on the host's network interfaces only after you start it. Allow that port through the host's private-network firewall if prompted; no router port forwarding is needed for devices on the same LAN. Leaving the server address blank keeps the existing same-origin multiplayer behavior.
