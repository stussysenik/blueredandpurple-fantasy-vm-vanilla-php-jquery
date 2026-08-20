/**
 * Fantasy VM — Main Application
 * Screen routing, state management, global event wiring
 */
var FantasyVM = FantasyVM || {};

FantasyVM.app = (function () {
    const screens = ['boot-screen', 'main-menu', 'options-screen', 'play-screen', 'create-screen', 'game-runner'];
    let currentScreen = null;
    let currentGame = null;

    function showScreen(id) {
        screens.forEach(function (s) {
            $('#' + s).removeClass('active');
        });
        const $target = $('#' + id);
        if ($target.length) {
            $target.addClass('active');
            currentScreen = id;
        }
    }

    function launchGame(game) {
        currentGame = game;
        showScreen('game-runner');
        $('#runner-title').text(game.title);
        $('#runner-game-title').text(game.title);

        // Initialize VM if not already done
        FantasyVM.engine.init();
        FantasyVM.graphics.init(document.getElementById('vm-canvas'));
        FantasyVM.audio.init();

        // Load and run the cartridge
        loadCartridge(game);
    }

    function loadCartridge(game) {
        // For demo, run a sample Lua script
        const sampleCode = `
            print("Loading: ${game.title}")
            print("Type: ${game.type}")

            ── Simple demo game ──
            local player = go.create({
                pos = {x = 128, y = 120, z = 0},
                props = {hp = 3, speed = 100}
            })

            local score = 0

            function init()
                print("Game initialized!")
                window.set_title("${game.title}")
            end

            function user_update(dt)
                ── Player movement ──
                local px = go.get(player, "position").x
                local py = go.get(player, "position").y

                if vm.input.btn("left") then px = px - 100 * dt end
                if vm.input.btn("right") then px = px + 100 * dt end
                if vm.input.btn("up") then py = py - 100 * dt end
                if vm.input.btn("down") then py = py + 100 * dt end

                go.set(player, "position", {x = px, y = py, z = 0})

                ── Render ──
                vm.graphics.cls(1)
                vm.graphics.print("${game.title}", 4, 4, 7)
                vm.graphics.print("Score: " .. score, 4, 14, 7)
                vm.graphics.circfill(px, py, 8, 10)
                vm.graphics.print("Arrow keys to move", 4, 220, 5)
            end
        `;

        FantasyVM.engine.start(sampleCode);
    }

    function stopGame() {
        FantasyVM.engine.stop();
        currentGame = null;
        showScreen('main-menu');
    }

    function toast(message) {
        const $toast = $('<div class="toast">' + message + '</div>');
        $('body').append($toast);
        setTimeout(function () {
            $toast.addClass('show');
        }, 10);
        setTimeout(function () {
            $toast.removeClass('show');
            setTimeout(function () { $toast.remove(); }, 300);
        }, 2000);
    }

    function showEditor(type) {
        $('#create-cards').hide();
        $('#editor-container').show();
        const $content = $('#editor-content');
        $content.empty();

        const titles = { code: 'Code Editor', sprite: 'Sprite Editor', tilemap: 'Tilemap Editor', sound: 'Sound Editor', gui: 'GUI Editor' };
        $('#editor-title').text(titles[type] || 'Editor');

        if (type === 'code') {
            $content.html('<div id="code-editor-root" style="height:calc(100vh - 120px)"></div>');
            FantasyVM.editors.code.init(document.getElementById('code-editor-root'));
        } else if (type === 'sprite') {
            $content.html('<div id="sprite-editor-root" style="height:calc(100vh - 120px)"></div>');
            FantasyVM.editors.sprite.init(document.getElementById('sprite-editor-root'));
        } else {
            $content.html('<div class="empty-state"><div class="empty-icon">◈</div><p>' + (titles[type] || 'Editor') + '</p><small>Coming soon</small></div>');
        }
    }

    function init() {
        // Resume audio context on first interaction (browser policy)
        $(document).one('click keydown', function () {
            FantasyVM.audio.resume();
        });

        // Handle window resize
        $(window).on('resize', function () {
            FantasyVM.graphics.resize();
        });

        // Create screen editor cards
        $(document).on('click', '.create-card', function () {
            const type = $(this).data('editor');
            showEditor(type);
        });

        // Editor back button
        $(document).on('click', '#btn-editor-back', function () {
            $('#editor-container').hide();
            $('#create-cards').show();
        });
    }

    return {
        showScreen: showScreen,
        launchGame: launchGame,
        stopGame: stopGame,
        toast: toast,
        showEditor: showEditor,
        init: init,
        getCurrentGame: () => currentGame,
        getCurrentScreen: () => currentScreen
    };
})();

// Runner toolbar buttons
$(function () {
    $('#btn-stop').on('click', function () {
        FantasyVM.app.stopGame();
    });

    $('#btn-restart').on('click', function () {
        const game = FantasyVM.app.getCurrentGame();
        if (game) {
            FantasyVM.engine.stop();
            FantasyVM.app.launchGame(game);
            FantasyVM.app.toast('Game restarted');
        }
    });

    $('#btn-fullscreen').on('click', function () {
        const wrap = document.querySelector('.runner-canvas-wrap');
        if (!document.fullscreenElement) {
            wrap.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    });
});

// Boot the app when DOM is ready
$(function () {
    FantasyVM.app.init();
});
