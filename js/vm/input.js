/**
 * Fantasy VM — Input System
 * Keyboard and gamepad input with Defold-style button mapping
 *
 * Button names (Defold-compatible):
 *   'left', 'right', 'up', 'down' — D-pad / arrows
 *   'action', 'back' — A/B or Enter/Escape
 *   'start' — Enter / Start
 *   'l1', 'r1', 'l2', 'r2' — Shoulder buttons
 */
FantasyVM.input = (function () {
    const keys = {};
    const buttons = {};
    const justPressed = {};
    const justReleased = {};
    let gamepadIndex = null;

    // Key to button mapping
    const keyMap = {
        'ArrowLeft': 'left',
        'ArrowRight': 'right',
        'ArrowUp': 'up',
        'ArrowDown': 'down',
        'a': 'left',
        'd': 'right',
        'w': 'up',
        's': 'down',
        'Enter': 'action',
        ' ': 'action',
        'x': 'action',
        'Escape': 'back',
        'Backspace': 'back',
        'z': 'back',
        'Shift': 'start',
        'q': 'l1',
        'e': 'r1',
        '1': 'l2',
        '3': 'r2'
    };

    function init() {
        $(document).on('keydown', function (e) {
            const btn = keyMap[e.key];
            if (btn) {
                if (!keys[e.key]) {
                    justPressed[btn] = true;
                }
                keys[e.key] = true;
                buttons[btn] = true;
                e.preventDefault();
            }
        });

        $(document).on('keyup', function (e) {
            const btn = keyMap[e.key];
            if (btn) {
                keys[e.key] = false;
                buttons[btn] = false;
                justReleased[btn] = true;
            }
        });

        // Gamepad support
        window.addEventListener('gamepadconnected', function (e) {
            gamepadIndex = e.gamepad.index;
        });

        window.addEventListener('gamepaddisconnected', function () {
            gamepadIndex = null;
        });
    }

    function pollGamepad() {
        if (gamepadIndex === null) return;
        const gp = navigator.getGamepads()[gamepadIndex];
        if (!gp) return;

        buttons['left'] = buttons['left'] || gp.axes[0] < -0.5 || gp.buttons[14]?.pressed;
        buttons['right'] = buttons['right'] || gp.axes[0] > 0.5 || gp.buttons[15]?.pressed;
        buttons['up'] = buttons['up'] || gp.axes[1] < -0.5 || gp.buttons[12]?.pressed;
        buttons['down'] = buttons['down'] || gp.axes[1] > 0.5 || gp.buttons[13]?.pressed;
        buttons['action'] = buttons['action'] || gp.buttons[0]?.pressed;
        buttons['back'] = buttons['back'] || gp.buttons[1]?.pressed;
        buttons['start'] = buttons['start'] || gp.buttons[9]?.pressed;
        buttons['l1'] = buttons['l1'] || gp.buttons[4]?.pressed;
        buttons['r1'] = buttons['r1'] || gp.buttons[5]?.pressed;
    }

    function btn(name) {
        pollGamepad();
        return !!buttons[name];
    }

    function btnp(name) {
        pollGamepad();
        return !!justPressed[name];
    }

    function btnr(name) {
        pollGamepad();
        return !!justReleased[name];
    }

    function clearFrame() {
        Object.keys(justPressed).forEach(k => delete justPressed[k]);
        Object.keys(justReleased).forEach(k => delete justReleased[k]);
    }

    function getAxis() {
        pollGamepad();
        let x = 0, y = 0;
        if (buttons['left']) x -= 1;
        if (buttons['right']) x += 1;
        if (buttons['up']) y -= 1;
        if (buttons['down']) y += 1;
        return { x, y };
    }

    return {
        init: init,
        btn: btn,
        btnp: btnp,
        btnr: btnr,
        clearFrame: clearFrame,
        getAxis: getAxis
    };
})();

$(function () {
    FantasyVM.input.init();
});
