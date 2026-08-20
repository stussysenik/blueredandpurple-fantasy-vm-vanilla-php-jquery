/**
 * Fantasy VM — Sprite Editor
 * Pixel art sprite editor with animation support
 */
FantasyVM.editors = FantasyVM.editors || {};
FantasyVM.editors.sprite = (function () {
    const GRID = 16;
    const PIXEL = 20;
    const palette = [
        '#000000', '#1D2B53', '#7E2553', '#008751',
        '#AB5236', '#5F574F', '#C2C3C7', '#FFF1E8',
        '#FF004D', '#FFA300', '#FFEC27', '#00E436',
        '#29ADFF', '#83769C', '#FF77A8', '#FFCCAA'
    ];

    let canvas, ctx;
    let currentColor = '#FF004D';
    let pixels = [];
    let drawing = false;

    function init(container) {
        container.innerHTML = '';
        container.appendChild(buildUI());
        initCanvas();
        bindEvents();
        render();
    }

    function buildUI() {
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'display:flex;gap:1rem;height:100%';

        // Tools panel
        const panel = document.createElement('div');
        panel.style.cssText = 'width:180px;display:flex;flex-direction:column;gap:0.75rem';

        // Color palette
        const palDiv = document.createElement('div');
        palDiv.innerHTML = '<h4 style="font-size:0.75rem;color:var(--accent);margin-bottom:0.5rem">PALETTE</h4>';
        const palGrid = document.createElement('div');
        palGrid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px';
        palette.forEach((color, i) => {
            const swatch = document.createElement('div');
            swatch.style.cssText = `width:36px;height:36px;background:${color};border:2px solid ${color === currentColor ? '#fff' : 'transparent'};border-radius:4px;cursor:pointer`;
            swatch.onclick = () => {
                currentColor = color;
                palGrid.querySelectorAll('div').forEach(s => s.style.borderColor = 'transparent');
                swatch.style.borderColor = '#fff';
            };
            palGrid.appendChild(swatch);
        });
        palDiv.appendChild(palGrid);
        panel.appendChild(palDiv);

        // Tool buttons
        const toolsDiv = document.createElement('div');
        toolsDiv.innerHTML = `
            <h4 style="font-size:0.75rem;color:var(--accent);margin-bottom:0.5rem">TOOLS</h4>
            <button id="tool-pen" class="btn-secondary" style="width:100%;margin-bottom:4px">Pen</button>
            <button id="tool-eraser" class="btn-secondary" style="width:100%;margin-bottom:4px">Eraser</button>
            <button id="tool-fill" class="btn-secondary" style="width:100%;margin-bottom:4px">Fill</button>
            <button id="btn-clear" class="btn-secondary" style="width:100%">Clear</button>
        `;
        panel.appendChild(toolsDiv);

        // Export
        const exportDiv = document.createElement('div');
        exportDiv.innerHTML = `
            <h4 style="font-size:0.75rem;color:var(--accent);margin-bottom:0.5rem">EXPORT</h4>
            <button id="btn-export-lua" class="btn-primary" style="width:100%;margin-bottom:4px">Copy Lua</button>
            <button id="btn-export-png" class="btn-primary" style="width:100%">Save PNG</button>
        `;
        panel.appendChild(exportDiv);

        wrapper.appendChild(panel);

        // Canvas area
        const canvasWrap = document.createElement('div');
        canvasWrap.style.cssText = 'flex:1;display:flex;align-items:center;justify-content:center;background:#000;border-radius:8px;overflow:hidden';
        canvas = document.createElement('canvas');
        canvas.width = GRID * PIXEL;
        canvas.height = GRID * PIXEL;
        canvas.style.cssText = 'image-rendering:pixelated;cursor:crosshair;border:2px solid var(--border)';
        canvasWrap.appendChild(canvas);
        wrapper.appendChild(canvasWrap);

        return wrapper;
    }

    function initCanvas() {
        ctx = canvas.getContext('2d');
        pixels = Array.from({ length: GRID * GRID }, () => null);
    }

    function bindEvents() {
        canvas.addEventListener('mousedown', (e) => {
            drawing = true;
            paint(e);
        });
        canvas.addEventListener('mousemove', (e) => {
            if (drawing) paint(e);
        });
        canvas.addEventListener('mouseup', () => { drawing = false; });
        canvas.addEventListener('mouseleave', () => { drawing = false; });

        document.getElementById('btn-clear').onclick = () => {
            pixels = Array.from({ length: GRID * GRID }, () => null);
            render();
        };

        document.getElementById('btn-export-lua').onclick = () => {
            const lua = exportLua();
            navigator.clipboard.writeText(lua).then(() => {
                FantasyVM.app.toast('Lua sprite data copied!');
            });
        };

        document.getElementById('btn-export-png').onclick = () => {
            const link = document.createElement('a');
            link.download = 'sprite.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        };
    }

    function paint(e) {
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / PIXEL);
        const y = Math.floor((e.clientY - rect.top) / PIXEL);
        if (x >= 0 && x < GRID && y >= 0 && y < GRID) {
            pixels[y * GRID + x] = currentColor;
            render();
        }
    }

    function render() {
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw pixels
        pixels.forEach((color, i) => {
            if (color) {
                const x = (i % GRID) * PIXEL;
                const y = Math.floor(i / GRID) * PIXEL;
                ctx.fillStyle = color;
                ctx.fillRect(x, y, PIXEL, PIXEL);
            }
        });

        // Draw grid
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= GRID; i++) {
            ctx.beginPath();
            ctx.moveTo(i * PIXEL, 0);
            ctx.lineTo(i * PIXEL, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * PIXEL);
            ctx.lineTo(canvas.width, i * PIXEL);
            ctx.stroke();
        }
    }

    function exportLua() {
        const data = [];
        pixels.forEach(color => {
            if (!color) {
                data.push(0);
            } else {
                const idx = palette.indexOf(color);
                data.push(idx >= 0 ? idx : 0);
            }
        });
        return `sprite = { ${data.join(', ')} }`;
    }

    function getPixels() { return pixels; }
    function setPixels(p) { pixels = p; render(); }

    return { init, getPixels, setPixels, GRID };
})();
