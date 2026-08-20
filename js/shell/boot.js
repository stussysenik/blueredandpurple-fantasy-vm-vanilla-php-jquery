/**
 * Fantasy VM — Boot Sequence
 * Handles the boot animation and transition to main menu
 */
$(function () {
    const $boot = $('#boot-screen');
    const $status = $boot.find('.boot-status');
    const steps = [
        'Loading Lua VM (Fengari)...',
        'Initializing Defold API...',
        'Mounting graphics engine...',
        'Loading user settings...',
        'Ready.'
    ];

    let i = 0;
    const interval = setInterval(function () {
        if (i < steps.length) {
            $status.text(steps[i]);
            i++;
        } else {
            clearInterval(interval);
            setTimeout(function () {
                FantasyVM.app.showScreen('main-menu');
            }, 400);
        }
    }, 500);
});
