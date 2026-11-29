---
name: Electron packaging runtime
description: Node runtime constraint for the current Electron packaging toolchain.
---

Use Node.js 22.12 or newer for Electron packaging while the project uses electron-builder 26 with `@electron/rebuild` 4.

**Why:** the package firewall blocked the vulnerable `tar` 6.x release, and the compatible electron-builder update now resolves a rebuild package that requires Node 22.12 or newer.

**How to apply:** when changing the project's Node module or Electron builder version, check the resolved native rebuild package's engine requirement and keep them aligned.
