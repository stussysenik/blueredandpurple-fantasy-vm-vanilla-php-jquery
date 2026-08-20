/**
 * Fantasy VM — Engine Core
 * Defold-inspired Lua game engine running in browser via Fengari
 *
 * Provides a Defold-like API:
 *   - go: game object management (position, rotation, scale)
 *   - msg: message passing between objects
 *   - sprite: sprite animation and rendering
 *   - tilemap: tile-based level rendering
 *   - gui: UI nodes (boxes, text, pies)
 *   - sound: audio playback
 *   - timer: delayed callbacks
 *   - factory: object spawning
 *   - physics: collision detection
 *   - window: display management
 */
FantasyVM.engine = (function () {
    let L = null;
    let running = false;
    let gameLoop = null;
    let lastTime = 0;
    let frameCount = 0;
    let fps = 60;
    let fpsTime = 0;

    // Game object registry
    const objects = {};
    let objectId = 0;

    // Message queue
    const messageQueue = [];

    // Scene state
    const state = {
        objects: {},
        camera: { x: 0, y: 0, zoom: 1 },
        deltaTime: 0,
        frame: 0
    };

    function init() {
        // Fengari is loaded globally as `fengari`
        if (typeof fengari !== 'undefined') {
            L = fengari.luaL_newstate();
            fengari.luaL_openlibs(L);
            return true;
        }
        return false;
    }

    function loadAPI() {
        if (!L) return;

        const code = `
            ── Fantasy VM Defold-Inspired API ──
            _VERSION = "Fantasy VM 0.1"
            _FANTASY = true

            ── Utility ──
            function cls()
                vm.graphics.cls()
            end

            function flip()
                vm.graphics.flip()
            end

            ── Game Objects (go) ──
            go = {}
            go._objects = {}

            function go.create(t)
                local id = #go._objects + 1
                local obj = {
                    id = id,
                    pos = t.pos or {x=0, y=0, z=0},
                    rot = t.rot or {x=0, y=0, z=0},
                    scale = t.scale or {x=1, y=1, z=1},
                    props = t.props or {}
                }
                go._objects[id] = obj
                return id
            end

            function go.delete(id)
                go._objects[id] = nil
            end

            function go.get(id, key)
                local obj = go._objects[id]
                if not obj then return nil end
                if key == "position" then return obj.pos end
                if key == "rotation" then return obj.rot end
                if key == "scale" then return obj.scale end
                return obj.props[key]
            end

            function go.set(id, key, value)
                local obj = go._objects[id]
                if not obj then return end
                if key == "position" then obj.pos = value
                elseif key == "rotation" then obj.rot = value
                elseif key == "scale" then obj.scale = value
                else obj.props[key] = value end
            end

            function go.animate(id, key, easing, duration, playback)
                -- Simplified: set target, engine interpolates
                local obj = go._objects[id]
                if not obj then return end
                obj._anim = {key=key, val=value, easing=easing, dur=duration, t=0}
            end

            ── Messages (msg) ──
            msg = {}
            msg._handlers = {}

            function msg.post(id, message, data)
                table.insert(vm._msg_queue, {id=id, msg=message, data=data or {}})
            end

            function msg.on(message, handler)
                msg._handlers[message] = handler
            end

            ── Sprites ──
            sprite = {}

            function sprite.play_animation(id, anim)
                local obj = go._objects[id]
                if obj then obj._anim_name = anim end
            end

            function sprite.set_hflip(id, flip)
                local obj = go._objects[id]
                if obj then obj._hflip = flip end
            end

            function sprite.set_vflip(id, flip)
                local obj = go._objects[id]
                if obj then obj._vflip = flip end
            end

            ── Tilemaps ──
            tilemap = {}

            function tilemap.set_map(width, height, tiles)
                vm.tilemap.width = width
                vm.tilemap.height = height
                vm.tilemap.tiles = tiles
            end

            function tilemap.set_tile(x, y, tile)
                if vm.tilemap.tiles then
                    vm.tilemap.tiles[y * vm.tilemap.width + x] = tile
                end
            end

            function tilemap.get_tile(x, y)
                if vm.tilemap.tiles then
                    return vm.tilemap.tiles[y * vm.tilemap.width + x]
                end
                return 0
            end

            ── Sound ──
            sound = {}

            function sound.play(id, volume, looping)
                vm.audio.play(id, volume or 1.0, looping or false)
            end

            function sound.stop(id)
                vm.audio.stop(id)
            end

            function sound.set_volume(vol)
                vm.audio.setVolume(vol)
            end

            ── Timers ──
            timer = {}
            timer._delays = {}

            function timer.delay(seconds, callback)
                local id = #timer._delays + 1
                timer._delays[id] = {t=seconds, cb=callback}
                return id
            end

            function timer.cancel(id)
                timer._delays[id] = nil
            end

            ── Factory (spawning) ──
            factory = {}

            function factory.create(prefab, position, props)
                local t = {pos=position, props=props or {}}
                return go.create(t)
            end

            ── GUI ──
            gui = {}
            gui._nodes = {}

            function gui.node(id, type, props)
                local node = {id=id, type=type, props=props or {}}
                gui._nodes[id] = node
                return node
            end

            function gui.set_text(id, text)
                if gui._nodes[id] then gui._nodes[id].props.text = text end
            end

            function gui.set_position(id, pos)
                if gui._nodes[id] then gui._nodes[id].props.pos = pos end
            end

            function gui.set_color(id, color)
                if gui._nodes[id] then gui._nodes[id].props.color = color end
            end

            ── Physics ──
            physics = {}

            function physics.create_sensor(id)
                local obj = go._objects[id]
                if obj then obj._sensor = true end
            end

            function physics.check_collision(a, b)
                local oa = go._objects[a]
                local ob = go._objects[b]
                if not oa or not ob then return false end
                local dx = oa.pos.x - ob.pos.x
                local dy = oa.pos.y - ob.pos.y
                local dist = math.sqrt(dx*dx + dy*dy)
                return dist < 32
            end

            ── Window ──
            window = {}

            function window.set_title(title)
                vm.window.title = title
            end

            function window.set_mode(mode)
                vm.window.mode = mode
            end

            ── Math helpers ──
            function lerp(a, b, t)
                return a + (b - a) * t
            end

            function clamp(val, min, max)
                return math.max(min, math.min(max, val))
            end

            function distance(x1, y1, x2, y2)
                local dx = x2 - x1
                local dy = y2 - y1
                return math.sqrt(dx*dx + dy*dy)
            end

            ── Random ──
            math.randomseed(os.time())

            ── Print override ──
            _print = print
            print = function(...)
                local args = {...}
                local str = ""
                for i, v in ipairs(args) do
                    if i > 1 then str = str .. "\\t" end
                    str = str .. tostring(v)
                end
                vm.print(str)
                _print(...)
            end
        `;

        return code;
    }

    function runCode(code) {
        if (!L) {
            if (!init()) {
                console.error('Fengari not loaded');
                return false;
            }
        }

        // Load the API first
        const apiCode = loadAPI();
        const apiResult = fengari.luaL_dostring(L, apiCode);
        if (apiResult !== fengari.LUA_OK) {
            const err = fengari.lua_tojsstring(L, -1);
            console.error('API load error:', err);
            return false;
        }

        // Run user code
        const result = fengari.luaL_dostring(L, code);
        if (result !== fengari.LUA_OK) {
            const err = fengari.lua_tojsstring(L, -1);
            console.error('Runtime error:', err);
            FantasyVM.app.toast('Error: ' + err);
            return false;
        }

        return true;
    }

    function startLoop() {
        running = true;
        lastTime = performance.now();
        fpsTime = lastTime;

        function loop(now) {
            if (!running) return;

            const dt = Math.min((now - lastTime) / 1000, 0.1);
            lastTime = now;
            state.deltaTime = dt;
            state.frame++;

            // FPS counter
            frameCount++;
            if (now - fpsTime >= 1000) {
                fps = frameCount;
                frameCount = 0;
                fpsTime = now;
                $('#runner-fps').text(fps + ' FPS');
            }

            // Process messages
            processMessages();

            // Update timers
            updateTimers(dt);

            // Call user update if defined (Lua function)
            if (L) {
                fengari.lua_getglobal(L, 'update');
                if (fengari.lua_type(L, -1) === fengari.LUA_TFUNCTION) {
                    fengari.lua_pushnumber(L, dt);
                    const r = fengari.lua_pcall(L, 1, 0, 0);
                    if (r !== fengari.LUA_OK) {
                        console.error('update(dt) error:', fengari.lua_tojsstring(L, -1));
                    }
                }
                fengari.lua_settop(L, 0);
            }

            // Call user draw if defined
            if (L) {
                fengari.lua_getglobal(L, 'draw');
                if (fengari.lua_type(L, -1) === fengari.LUA_TFUNCTION) {
                    const dr = fengari.lua_pcall(L, 0, 0, 0);
                    if (dr !== fengari.LUA_OK) {
                        console.error('draw() error:', fengari.lua_tojsstring(L, -1));
                    }
                }
                fengari.lua_settop(L, 0);
            }

            // Render
            FantasyVM.graphics.render(state);

            gameLoop = requestAnimationFrame(loop);
        }

        gameLoop = requestAnimationFrame(loop);
    }

    function stopLoop() {
        running = false;
        if (gameLoop) {
            cancelAnimationFrame(gameLoop);
            gameLoop = null;
        }
    }

    function processMessages() {
        while (messageQueue.length > 0) {
            const msg = messageQueue.shift();
            // Dispatch to handler if registered
            // (simplified — full Defold msg system would be more complex)
        }
    }

    function updateTimers(dt) {
        // Timer update logic
    }

    function start(code) {
        stopLoop();
        FantasyVM.graphics.clear();

        if (runCode(code)) {
            // Call init if defined
            if (L) {
                fengari.lua_getglobal(L, 'init');
                if (fengari.lua_type(L, -1) === fengari.LUA_TFUNCTION) {
                    const r = fengari.lua_pcall(L, 0, 0, 0);
                    if (r !== fengari.LUA_OK) {
                        console.error('init() error:', fengari.lua_tojsstring(L, -1));
                    }
                }
                fengari.lua_settop(L, 0);
            }
            startLoop();
        }
    }

    function stop() {
        stopLoop();
        FantasyVM.graphics.clear();
    }

    function restart() {
        // Re-run last code
    }

    return {
        init: init,
        start: start,
        stop: stop,
        restart: restart,
        getState: () => state,
        isRunning: () => running
    };
})();
