/**
 * Fantasy VM — Options
 * Display, audio, input, and system settings
 */
$(function () {
    const STORAGE_KEY = 'fantasyvm_options';

    const defaults = {
        resolution: '2',
        pixelPerfect: true,
        scanlines: false,
        palette: 'pico8',
        masterVol: 80,
        sfxVol: 100,
        musicVol: 70,
        autosave: true,
        showFps: false,
        debug: false
    };

    // Load saved options
    function loadOptions() {
        let saved;
        try {
            saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        } catch (e) {
            saved = {};
        }
        return { ...defaults, ...saved };
    }

    // Apply options to UI
    function applyOptions(opts) {
        $('#opt-resolution').val(opts.resolution);
        $('#opt-pixel-perfect').prop('checked', opts.pixelPerfect);
        $('#opt-scanlines').prop('checked', opts.scanlines);
        $('#opt-palette').val(opts.palette);
        $('#opt-master-vol').val(opts.masterVol);
        $('#opt-sfx-vol').val(opts.sfxVol);
        $('#opt-music-vol').val(opts.musicVol);
        $('#opt-autosave').prop('checked', opts.autosave);
        $('#opt-fps').prop('checked', opts.showFps);
        $('#opt-debug').prop('checked', opts.debug);

        // Update range display values
        $('#opt-master-vol').next('.range-value').text(opts.masterVol + '%');
        $('#opt-sfx-vol').next('.range-value').text(opts.sfxVol + '%');
        $('#opt-music-vol').next('.range-value').text(opts.musicVol + '%');

        // Apply scanlines to console
        if (opts.scanlines) {
            $('#console').addClass('scanlines');
        } else {
            $('#console').removeClass('scanlines');
        }
    }

    // Collect options from UI
    function collectOptions() {
        return {
            resolution: $('#opt-resolution').val(),
            pixelPerfect: $('#opt-pixel-perfect').is(':checked'),
            scanlines: $('#opt-scanlines').is(':checked'),
            palette: $('#opt-palette').val(),
            masterVol: parseInt($('#opt-master-vol').val()),
            sfxVol: parseInt($('#opt-sfx-vol').val()),
            musicVol: parseInt($('#opt-music-vol').val()),
            autosave: $('#opt-autosave').is(':checked'),
            showFps: $('#opt-fps').is(':checked'),
            debug: $('#opt-debug').is(':checked')
        };
    }

    // Save options
    function saveOptions() {
        const opts = collectOptions();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(opts));
        applyOptions(opts);
        FantasyVM.audio.setMasterVolume(opts.masterVol / 100);
        FantasyVM.app.toast('Settings saved');
    }

    // Range input live update
    $('input[type="range"]').on('input', function () {
        $(this).next('.range-value').text($(this).val() + '%');
    });

    // Save button
    $('#btn-save-options').on('click', saveOptions);

    // Reset button
    $('#btn-reset-options').on('click', function () {
        localStorage.removeItem(STORAGE_KEY);
        applyOptions(defaults);
        FantasyVM.app.toast('Settings reset to defaults');
    });

    // Initialize
    const opts = loadOptions();
    applyOptions(opts);

    // Expose for app.js
    FantasyVM.options = {
        get: () => loadOptions(),
        save: saveOptions,
        reset: () => applyOptions(defaults)
    };
});
