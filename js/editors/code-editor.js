/**
 * Fantasy VM — Code Editor
 * Lua syntax highlighting, line numbers, live preview, save to API
 */
FantasyVM.editors.code = (function () {
    const API = 'api/index.php';
    let currentCartridge = null;
    let editor = null;
    let previewTimeout = null;

    const LUA_KEYWORDS = /\b(function|end|if|then|else|elseif|for|while|do|repeat|until|return|local|not|and|or|in|true|false|nil|break|goto)\b/g;
    const LUA_BUILTINS = /\b(print|type|tostring|tonumber|math|string|table|io|os|coroutine|pairs|ipairs|require|error|pcall|xpcall|select|unpack)\b/g;
    const LUA_COMMENT = /(--\[\[.*?\]\]|--[^\n]*)/g;
    const LUA_STRING = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
    const LUA_NUMBER = /\b(\d+\.?\d*)\b/g;

    function init(root, cartridge) {
        currentCartridge = cartridge || null;
        const initialCode = cartridge && cartridge.code ? cartridge.code : getTemplate();

        root.innerHTML = '';
        const wrap = document.createElement('div');
        wrap.className = 'code-editor-wrap';
        wrap.innerHTML =
            '<div class="code-toolbar">' +
                '<input type="text" id="ce-title" class="ce-title" placeholder="Cartridge title">' +
                '<select id="ce-type" class="ce-type">' +
                    '<option value="2d">2D</option>' +
                    '<option value="25d">2.5D</option>' +
                    '<option value="1d">1D</option>' +
                    '<option value="puzzle">Puzzle</option>' +
                    '<option value="action">Action</option>' +
                    '<option value="rpg">RPG</option>' +
                '</select>' +
                '<button class="btn-secondary" id="ce-preview">▶ Preview</button>' +
                '<button class="btn-primary" id="ce-save">Save</button>' +
            '</div>' +
            '<div class="code-body">' +
                '<div class="code-lines" id="ce-lines"></div>' +
                '<div class="code-area">' +
                    '<textarea id="ce-input" spellcheck="false"></textarea>' +
                    '<pre id="ce-highlight" aria-hidden="true"></pre>' +
                '</div>' +
            '</div>' +
            '<div class="code-status" id="ce-status"></div>';

        root.appendChild(wrap);

        editor = {
            input: wrap.querySelector('#ce-input'),
            highlight: wrap.querySelector('#ce-highlight'),
            lines: wrap.querySelector('#ce-lines'),
            title: wrap.querySelector('#ce-title'),
            type: wrap.querySelector('#ce-type'),
            status: wrap.querySelector('#ce-status')
        };

        editor.input.value = initialCode;
        if (cartridge) {
            editor.title.value = cartridge.title || '';
            editor.type.value = cartridge.type || '2d';
        }

        bindEvents();
        updateHighlight();
        updateLines();
        resize();
        $(window).on('resize.code-editor', resize);
    }

    function getTemplate() {
        return [
            '-- Fantasy VM Cartridge',
            '-- Write Lua code using the Defold-inspired API',
            '',
            'local player = go.create({',
            '    pos = {x = 128, y = 120, z = 0},',
            '    props = {hp = 3, speed = 100}',
            '})',
            '',
            'local score = 0',
            '',
            'function init()',
            '    window.set_title("My Game")',
            'end',
            '',
            'function user_update(dt)',
            '    local px = go.get(player, "position").x',
            '    local py = go.get(player, "position").y',
            '',
            '    if vm.input.btn("left") then px = px - 100 * dt end',
            '    if vm.input.btn("right") then px = px + 100 * dt end',
            '    if vm.input.btn("up") then py = py - 100 * dt end',
            '    if vm.input.btn("down") then py = py + 100 * dt end',
            '',
            '    go.set(player, "position", {x = px, y = py, z = 0})',
            '    vm.graphics.cls(1)',
            '    vm.graphics.print("Hello World", 4, 4, 7)',
            '    vm.graphics.circfill(px, py, 8, 10)',
            'end',
        ].join('\n');
    }

    function bindEvents() {
        editor.input.addEventListener('input', function () {
            updateHighlight();
            updateLines();
            schedulePreview();
        });

        editor.input.addEventListener('scroll', function () {
            editor.highlight.scrollTop = editor.input.scrollTop;
            editor.highlight.scrollLeft = editor.input.scrollLeft;
            editor.lines.scrollTop = editor.input.scrollTop;
        });

        editor.input.addEventListener('keydown', handleKeydown);

        $('#ce-preview').on('click', function () {
            const code = editor.input.value;
            FantasyVM.engine.init();
            FantasyVM.graphics.init(document.getElementById('vm-canvas'));
            FantasyVM.audio.init();
            FantasyVM.app.showScreen('game-runner');
            FantasyVM.engine.start(code);
            FantasyVM.app.toast('Preview running');
        });

        $('#ce-save').on('click', save);
    }

    function handleKeydown(e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = editor.input.selectionStart;
            const end = editor.input.selectionEnd;
            editor.input.value = editor.input.value.substring(0, start) + '    ' + editor.input.value.substring(end);
            editor.input.selectionStart = editor.input.selectionEnd = start + 4;
            updateHighlight();
            updateLines();
        }
    }

    function updateHighlight() {
        let code = editor.input.value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        code = code.replace(LUA_STRING, '<span class="ce-str">$1</span>');
        code = code.replace(LUA_COMMENT, '<span class="ce-comment">$1</span>');
        code = code.replace(LUA_KEYWORDS, '<span class="ce-kw">$1</span>');
        code = code.replace(LUA_BUILTINS, '<span class="ce-builtin">$1</span>');
        code = code.replace(LUA_NUMBER, '<span class="ce-num">$1</span>');

        editor.highlight.innerHTML = code + '\n';
    }

    function updateLines() {
        const count = editor.input.value.split('\n').length;
        let html = '';
        for (let i = 1; i <= count; i++) {
            html += '<div class="ce-line">' + i + '</div>';
        }
        editor.lines.innerHTML = html;
    }

    function schedulePreview() {
        clearTimeout(previewTimeout);
        previewTimeout = setTimeout(function () {
            editor.status.textContent = 'Ready';
        }, 500);
    }

    function save() {
        const title = editor.title.value.trim() || 'Untitled';
        const type = editor.type.value;
        const code = editor.input.value;

        const payload = {
            title: title,
            type: type,
            author: 'local',
            description: '',
            code: code,
            is_public: 1
        };

        if (currentCartridge && currentCartridge.id) {
            $.ajax({
                url: API + '/cartridge/' + currentCartridge.id,
                method: 'PUT',
                contentType: 'application/json',
                data: JSON.stringify(payload),
                success: function () {
                    editor.status.textContent = 'Saved ✓';
                    FantasyVM.app.toast('Cartridge saved');
                },
                error: function () {
                    editor.status.textContent = 'Save failed';
                    localStorage.setItem('fantasyvm_autosave', code);
                    FantasyVM.app.toast('Saved locally (API unavailable)');
                }
            });
        } else {
            $.post(API + '/cartridges', JSON.stringify(payload), function (data) {
                if (data.id) {
                    currentCartridge = { id: data.id, title: title, type: type };
                    editor.status.textContent = 'Saved ✓';
                    FantasyVM.app.toast('Cartridge created');
                }
            }).fail(function () {
                localStorage.setItem('fantasyvm_autosave', code);
                editor.status.textContent = 'Saved locally';
                FantasyVM.app.toast('Saved locally (API unavailable)');
            });
        }
    }

    function resize() {
        const $body = $('.code-body');
        if ($body.length) {
            editor.input.style.height = $body[0].clientHeight + 'px';
            editor.highlight.style.height = $body[0].clientHeight + 'px';
        }
    }

    return { init: init };
})();
