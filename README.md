# Fantasy VM ◈

A Defold-inspired fantasy console that runs in your browser. Write Lua games, create pixel art, and share cartridges — all powered by a lightweight PHP + SQLite backend.

![Fantasy VM](https://img.shields.io/badge/Fantasy-VM-7E2553) ![Lua](https://img.shields.io/badge/Lua-2C2D72?logo=lua&logoColor=white) ![PHP](https://img.shields.io/badge/PHP-777BB4?logo=php&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)

---

## Quick Start

### Prerequisites

- **PHP 8.0+** with PDO SQLite extension
- A modern browser (Chrome, Firefox, Safari, Edge)

### Run It

```bash
# Clone the repo
git clone <repo-url> fantasy-vm
cd fantasy-vm

# Start PHP's built-in server
php -S localhost:8080 router.php
```

Then open **http://localhost:8080** in your browser. That's it.

### Verify PHP SQLite

```bash
php -m | grep -i pdo_sqlite
```

If nothing shows up, enable it in your `php.ini`:
```ini
extension=pdo_sqlite
```

---

## Project Structure

```
fantasy-vm/
├── index.html              # Single-page app shell
├── router.php              # Front controller (static files + API routing)
├── api/
│   └── index.php           # REST API for cartridges, comments, likes, uploads
├── sqlite/
│   └── schema.php          # Database schema + seed data
├── js/
│   ├── app.js              # Screen routing, state management, game launcher
│   ├── shell/
│   │   ├── boot.js         # Boot animation sequence
│   │   ├── menu.js         # Main menu navigation
│   │   ├── options.js      # Settings: display, audio, input
│   │   ├── library.js      # Game browser / cartridge grid
│   │   └── community.js    # Community feed from API
│   ├── vm/
│   │   ├── engine.js       # Lua VM (Fengari), game loop, Defold API bridge
│   │   ├── graphics.js     # Canvas renderer: 1D, 2D, 2.5D (isometric)
│   │   ├── audio.js        # Web Audio chiptune synthesis + SFX
│   │   └── input.js        # Keyboard + gamepad input (Defold-style mapping)
│   └── editors/
│       ├── code-editor.js  # Lua editor with syntax highlighting + live preview
│       └── sprite-editor.js # 16×16 pixel art editor with animation
├── lib/
│   ├── jquery-3.7.1.min.js
│   └── fengari/
│       └── fengari-web.js  # Lua 5.3 in JavaScript
├── css/
│   └── style.css           # Console UI styling
├── assets/
│   ├── sprites/            # Default sprite assets
│   ├── maps/               # Default tilemap assets
│   └── sounds/             # Default sound assets
└── data/
    └── cartridges/         # User uploads (sprites, sounds, thumbnails)
```

---

## Features

### 🎮 Play
Browse and launch cartridges from your library or the community feed. Games run in a VM canvas with a toolbar (stop, restart, fullscreen, FPS counter).

### ✎ Create
Built-in editors for making games:
- **Code Editor** — Lua with syntax highlighting, live preview, save to API
- **Sprite Editor** — 16×16 pixel art with palette, pen/eraser/fill tools, Lua & PNG export
- **Tilemap Editor** *(coming soon)*
- **Sound Editor** *(coming soon)*
- **GUI Editor** *(coming soon)*

### ⌘ Community
Discover and share cartridges via the community feed. Powered by the REST API with likes, comments, and play counts.

### ⚙ Options
- **Display:** Resolution scaling (1×–4×), pixel-perfect rendering, scanlines, color palettes (Pico-8, NES, Game Boy, Grayscale, Vibrant)
- **Audio:** Master/SFX/Music volume
- **Input:** Keyboard + gamepad with Defold-style button mapping

---

## The Defold-Inspired Lua API

Games are written in Lua using an API modeled after [Defold](https://defold.com/):

```lua
-- Create a game object
local player = go.create({
    pos = {x = 128, y = 120, z = 0},
    props = {hp = 3, speed = 100}
})

function init()
    window.set_title("My Game")
end

function user_update(dt)
    local px = go.get(player, "position").x
    local py = go.get(player, "position").y

    if vm.input.btn("left")  then px = px - 100 * dt end
    if vm.input.btn("right") then px = px + 100 * dt end
    if vm.input.btn("up")    then py = py - 100 * dt end
    if vm.input.btn("down")  then py = py + 100 * dt end

    go.set(player, "position", {x = px, y = py, z = 0})

    -- Render
    vm.graphics.cls(1)
    vm.graphics.print("Hello World", 4, 4, 7)
    vm.graphics.circfill(px, py, 8, 10)
end
```

### API Modules

| Module | Description |
|--------|-------------|
| `go` | Game objects: create, delete, get/set position/rotation/scale |
| `msg` | Message passing between objects |
| `sprite` | Sprite animation, flip controls |
| `tilemap` | Tile-based level data |
| `gui` | UI nodes: boxes, text, pies |
| `sound` | Audio playback, volume |
| `timer` | Delayed callbacks |
| `factory` | Object spawning from prefabs |
| `physics` | Collision detection (simplified) |
| `window` | Display management |
| `vm.graphics` | Drawing: cls, pset, line, rect, circ, print, spr |
| `vm.audio` | Chiptune synthesis: playNote, sfxJump, sfxShoot, etc. |
| `vm.input` | Input: btn, btnp, btnr, getAxis |

---

## REST API

The API is served from `api/index.php` and handles all cartridge operations.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/cartridges` | List cartridges (filters: type, sort, limit, offset) |
| `POST` | `/api/cartridges` | Create a new cartridge |
| `GET` | `/api/cartridge/{id\|slug}` | Get a single cartridge (increments play count) |
| `PUT` | `/api/cartridge/{id\|slug}` | Update a cartridge |
| `DELETE` | `/api/cartridge/{id\|slug}` | Delete a cartridge |
| `GET` | `/api/community?action=feed` | Community feed (latest public cartridges) |
| `GET` | `/api/community?action=trending` | Trending cartridges |
| `GET` | `/api/community?action=stats` | Global stats |
| `GET` | `/api/comments?cartridge_id={id}` | Get comments |
| `POST` | `/api/comments` | Add a comment |
| `POST` | `/api/likes` | Like a cartridge |
| `DELETE` | `/api/likes/{cartridge_id}` | Unlike a cartridge |
| `POST` | `/api/upload` | Upload file (sprites, sounds, thumbnails) |
| `GET` | `/api/health` | Health check |

### Example

```bash
# List all public cartridges
curl http://localhost:8080/api/cartridges

# Create a cartridge
curl -X POST http://localhost:8080/api/cartridges \
  -H "Content-Type: application/json" \
  -d '{"title":"My Game","type":"2d","code":"print(\"hi\")","is_public":true}'
```

---

## Rendering Modes

The graphics engine supports three game dimensions:

- **1D** — Linear/pixel-strip games (LED-style, single row of pixels)
- **2D** — Standard pixel-art tile/sprite games
- **2.5D** — Isometric, parallax, or mode-7 style depth

---

## Database

SQLite database is auto-created at `sqlite/fantasyvm.db` on first run. Schema includes:

- `cartridges` — Game metadata, code, sprites, maps, sounds
- `users` — User accounts (guest by default)
- `sessions` — Session storage
- `comments` — Cartridge comments
- `likes` — Cartridge likes (unique per user+cartridge)

Demo cartridges are seeded automatically on first launch.

---

## Development

### Adding a New Editor

1. Create `js/editors/my-editor.js`
2. Add a card in `index.html` inside `#create-cards`
3. Wire it up in `app.js` → `showEditor()`

### Adding a New Palette

Edit `palettes` in `js/vm/graphics.js`:
```js
mypalette: ['#000000', '#ff0000', ...]
```

Then add it to the `<select id="opt-palette">` in `index.html`.

### Changing the VM Canvas Size

Default is 256×240 at 2× scale (512×480 display). Modify in `js/vm/graphics.js`:
```js
let width = 256, height = 240;
```

---

## Roadmap

- [ ] Tilemap editor
- [ ] Sound editor (chiptune composer)
- [ ] GUI editor
- [ ] Multiplayer / real-time features
- [ ] Mobile touch controls
- [ ] Cartridge export/import (.cart files)
- [ ] Full physics engine integration
- [ ] 2.5D isometric camera system

---

## License

MIT License. Use it, break it, make games with it.

---

## Credits

- [Fengari](https://fengari.io/) — Lua 5.3 written in JavaScript
- [jQuery](https://jquery.com/) — DOM manipulation
- [Defold](https://defold.com/) — API inspiration
- [Pico-8](https://www.lexaloffle.com/pico-8.php) — Palette & fantasy console inspiration

---

> **Note:** If you're looking for something related to "openspecs" or "blueredandpurple.world" — I don't see any references to those in this codebase. If that's a separate part of the task, let me know what you need and I'll write it up.
