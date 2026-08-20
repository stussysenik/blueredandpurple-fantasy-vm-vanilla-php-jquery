/**
 * Fantasy VM — Graphics Engine
 * Canvas-based rendering supporting 1D, 2D, and 2.5D game modes
 *
 * Rendering modes:
 *   1D:   Linear/pixel-strip games (LED-style, single row of pixels)
 *   2D:   Standard pixel-art tile/sprite games
 *   2.5D: Isometric, parallax, or mode-7 style depth
 */
FantasyVM.graphics = (function () {
    let canvas, ctx;
    let width = 256, height = 240;
    let scale = 2;
    let pixelPerfect = true;

    // Pico-8 palette (default)
    const palettes = {
        pico8: ['#000000','#1D2B53','#7E2553','#008751',
                '#AB5236','#5F574F','#C2C3C7','#FFF1E8',
                '#FF004D','#FFA300','#FFEC27','#00E436',
                '#29ADFF','#83769C','#FF77A8','#FFCCAA'],
        nes: ['#000000','#FCFCFC','#F8F8F8','#BCBCBC',
              '#7C7C7C','#A4E4FC','#3CB4FC','#0078F8',
              '#0000FC','#B8B8F8','#6888FC','#0058F8',
      '#0000BC','#D8B8F8','#9878F8','#6844FC',
      '#4428BC','#F8B8F8','#F878F8','#D800CC',
      '#940084','#F8A4C0','#F85898','#E40058',
      '#A80020','#F0D0B0','#F87858','#F83800',
      '#A81000','#fce0a8','#FCA044','#E45C10',
      '#881400','#F8D878','#F8B800','#AC7C00',
      '#303000','#D8F878','#B8F818','#00B800',
      '#007800','#B8F8B8','#58D854','#00A800',
      '#006800','#B8F8D8','#58F898','#00A844',
      '#005800','#00FCFC','#00E8D8','#008888',
      '#004058','#D8F8FC','#78D8FC','#00A8F8'],
        gameboy: ['#0f380f','#306230','#8bac0f','#9bbc0f'],
        grayscale: ['#000000','#111111','#222222','#333333',
                    '#444444','#555555','#666666','#777777',
                    '#888888','#999999','#aaaaaa','#bbbbbb',
                    '#cccccc','#dddddd','#eeeeee','#ffffff'],
        vibrant: ['#000000','#ff0055','#00aaff','#00ff88',
                  '#ffaa00','#aa00ff','#ff44aa','#44ffaa',
                  '#ffffff','#ff8888','#88ff88','#8888ff',
                  '#ffff88','#ff88ff','#88ffff','#ffcc88']
    };

    let currentPalette = 'pico8';

    // Sprite data storage
    const sprites = {};
    const spriteSheets = {};

    // Tilemap data
    let tilemap = { width: 0, height: 0, tiles: null, tileSize: 8 };

    // Camera
    const camera = { x: 0, y: 0, zoom: 1 };

    // Render layers
    const layers = {
        background: [],
        world: [],
        foreground: [],
        gui: []
    };

    function init(canvasEl) {
        canvas = canvasEl || document.getElementById('vm-canvas');
        if (!canvas) return false;
        ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        resize();
        return true;
    }

    function resize() {
        if (!canvas) return;
        canvas.width = width * scale;
        canvas.height = height * scale;
        if (ctx) ctx.imageSmoothingEnabled = !pixelPerfect;
    }

    function setResolution(w, h, s) {
        width = w;
        height = h;
        scale = s || scale;
        resize();
    }

    function setScale(s) {
        scale = s;
        resize();
    }

    function setPixelPerfect(val) {
        pixelPerfect = val;
        if (ctx) ctx.imageSmoothingEnabled = !val;
    }

    function setPalette(name) {
        if (palettes[name]) {
            currentPalette = name;
        }
    }

    function getColor(index) {
        const pal = palettes[currentPalette] || palettes.pico8;
        return pal[index % pal.length];
    }

    // ═══ Drawing Primitives ═══

    function cls(color) {
        if (!ctx) return;
        ctx.fillStyle = getColor(color || 0);
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function clear() {
        cls(0);
    }

    function flip() {
        // In browser, rendering happens in the game loop
        // This is a no-op placeholder for Pico-8 compatibility
    }

    function pset(x, y, color) {
        if (!ctx) return;
        ctx.fillStyle = getColor(color);
        const px = Math.floor(x) * scale;
        const py = Math.floor(y) * scale;
        ctx.fillRect(px, py, scale, scale);
    }

    function pget(x, y) {
        if (!ctx) return 0;
        const data = ctx.getImageData(Math.floor(x) * scale, Math.floor(y) * scale, 1, 1).data;
        return rgbToPalette(data[0], data[1], data[2]);
    }

    function line(x0, y0, x1, y1, color) {
        if (!ctx) return;
        ctx.strokeStyle = getColor(color);
        ctx.lineWidth = scale;
        ctx.beginPath();
        ctx.moveTo(x0 * scale, y0 * scale);
        ctx.lineTo(x1 * scale, y1 * scale);
        ctx.stroke();
    }

    function rect(x, y, w, h, color) {
        if (!ctx) return;
        ctx.strokeStyle = getColor(color);
        ctx.lineWidth = scale;
        ctx.strokeRect(x * scale, y * scale, w * scale, h * scale);
    }

    function rectfill(x, y, w, h, color) {
        if (!ctx) return;
        ctx.fillStyle = getColor(color);
        ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    }

    function circ(x, y, r, color) {
        if (!ctx) return;
        ctx.strokeStyle = getColor(color);
        ctx.lineWidth = scale;
        ctx.beginPath();
        ctx.arc(x * scale, y * scale, r * scale, 0, Math.PI * 2);
        ctx.stroke();
    }

    function circfill(x, y, r, color) {
        if (!ctx) return;
        ctx.fillStyle = getColor(color);
        ctx.beginPath();
        ctx.arc(x * scale, y * scale, r * scale, 0, Math.PI * 2);
        ctx.fill();
    }

    function print(str, x, y, color) {
        if (!ctx) return;
        ctx.fillStyle = getColor(color);
        ctx.font = (8 * scale) + 'px monospace';
        ctx.textBaseline = 'top';
        ctx.fillText(str, x * scale, y * scale);
    }

    // ═══ Sprite Functions ═══

    function defineSprite(id, pixels, w, h) {
        sprites[id] = { pixels, width: w || 8, height: h || 8 };
    }

    function spr(id, x, y, w, h, flipX, flipY) {
        if (!ctx || !sprites[id]) return;
        const sprite = sprites[id];
        w = w || sprite.width;
        h = h || sprite.height;

        ctx.save();
        ctx.translate(x * scale, y * scale);
        if (flipX) ctx.scale(-1, 1);
        if (flipY) ctx.scale(1, -1);

        for (let sy = 0; sy < h; sy++) {
            for (let sx = 0; sx < w; sx++) {
                const colorIdx = sprite.pixels[sy * sprite.width + sx];
                if (colorIdx > 0) {
                    ctx.fillStyle = getColor(colorIdx);
                    ctx.fillRect(sx * scale, sy * scale, scale, scale);
                }
            }
        }
        ctx.restore();
    }

    // ═══ Tilemap Functions ═══

    function setTilemap(w, h, tiles, tileSize) {
        tilemap.width = w;
        tilemap.height = h;
        tilemap.tiles = tiles;
        tilemap.tileSize = tileSize || 8;
    }

    function drawTilemap(offsetX, offsetY) {
        if (!ctx || !tilemap.tiles) return;
        const ts = tilemap.tileSize;
        for (let ty = 0; ty < tilemap.height; ty++) {
            for (let tx = 0; tx < tilemap.width; tx++) {
                const tile = tilemap.tiles[ty * tilemap.width + tx];
                if (tile > 0) {
                    const x = (tx * ts + offsetX) * scale;
                    const y = (ty * ts + offsetY) * scale;
                    ctx.fillStyle = getColor(tile);
                    ctx.fillRect(x, y, ts * scale, ts * scale);
                }
            }
        }
    }

    // ═══ 1D Mode (Linear/Pixel-strip) ═══

    function draw1D(pixels, y, spacing) {
        if (!ctx) return;
        y = y || height / 2;
        spacing = spacing || scale * 2;
        for (let i = 0; i < pixels.length; i++) {
            ctx.fillStyle = getColor(pixels[i]);
            ctx.fillRect(i * spacing, y * scale, spacing - 1, scale * 2);
        }
    }

    // ═══ 2.5D Mode (Isometric) ═══

    function isoToScreen(x, y, z) {
        return {
            x: (x - y) * 0.5,
            y: (x + y) * 0.25 - z
        };
    }

    function drawIsoTile(x, y, z, color, size) {
        if (!ctx) return;
        size = size || 16;
        const s = isoToScreen(x, y, z);
        const sx = s.x * size * scale + width / 2;
        const sy = s.y * size * scale + height / 2;

        ctx.fillStyle = getColor(color);
        ctx.beginPath();
        ctx.moveTo(sx, sy - size * 0.25 * scale);
        ctx.lineTo(sx + size * 0.5 * scale, sy);
        ctx.lineTo(sx, sy + size * 0.25 * scale);
        ctx.lineTo(sx - size * 0.5 * scale, sy);
        ctx.closePath();
        ctx.fill();
    }

    // ═══ Camera ═══

    function cameraSet(x, y, zoom) {
        camera.x = x || 0;
        camera.y = y || 0;
        if (zoom) camera.zoom = zoom;
    }

    function cameraGet() {
        return { ...camera };
    }

    // ═══ Render Loop ═══

    function render(state) {
        if (!ctx) return;
        // Clear
        cls(0);

        // Render based on current mode
        // (user code drives what gets drawn each frame)
    }

    // ═══ Helpers ═══

    function rgbToPalette(r, g, b) {
        // Find closest palette color (simplified)
        return 0;
    }

    return {
        init: init,
        resize: resize,
        setResolution: setResolution,
        setScale: setScale,
        setPixelPerfect: setPixelPerfect,
        setPalette: setPalette,
        getColor: getColor,
        cls: cls,
        clear: clear,
        flip: flip,
        pset: pset,
        pget: pget,
        line: line,
        rect: rect,
        rectfill: rectfill,
        circ: circ,
        circfill: circfill,
        print: print,
        defineSprite: defineSprite,
        spr: spr,
        setTilemap: setTilemap,
        drawTilemap: drawTilemap,
        draw1D: draw1D,
        isoToScreen: isoToScreen,
        drawIsoTile: drawIsoTile,
        cameraSet: cameraSet,
        cameraGet: cameraGet,
        render: render,
        getCanvas: () => canvas,
        getCtx: () => ctx,
        getWidth: () => width,
        getHeight: () => height,
        getScale: () => scale
    };
})();
