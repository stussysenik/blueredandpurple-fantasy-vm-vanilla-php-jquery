# blueredandpurple-fantasy-vm-vanilla-php-jquery

A browser fantasy console running Defold-style Lua cartridges on Fengari with a PHP community backend.

**Reviewed 2026-11-27** · 2026-08-20 → 2026-08-20 · 1 commit

- **What it is** — Cartridge library, Lua code editor, sprite editor, and REST API over SQLite
- **Focus** — Making and sharing tiny games without installing an engine
- **Learning outcome** — Write Lua against a Defold-like API and ship a cartridge through the community feed
- **Innovation** — Three rendering modes — 1D strip, 2D sprites, 2.5D isometric — share one API, so the same game logic scales in dimension
- **Build** — one-day build, 1 commit

## Screenshots / evidence

No captured visual surface — no screenshot of the console UI was taken

## Run

```bash
php -S localhost:8080 router.php
php -m | grep -i pdo_sqlite
```

## Details

- Fengari runs Lua 5.3 in JavaScript; jQuery handles the shell UI
- SQLite auto-creates at `sqlite/fantasyvm.db` and seeds demo cartridges on first run
- Options cover 1×–4× scaling, scanlines, five palettes, and gamepad mapping
