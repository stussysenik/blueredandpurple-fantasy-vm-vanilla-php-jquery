/**
 * Fantasy VM — Audio Engine
 * Web Audio API chiptune synthesis
 * Supports: square, sawtooth, triangle, noise channels
 */
FantasyVM.audio = (function () {
    let ctx = null;
    let masterGain = null;
    let masterVolume = 0.8;
    const channels = {};
    let channelId = 0;

    // Note frequencies (4th octave)
    const notes = {
        'C': 261.63, 'C#': 277.18, 'D': 293.66, 'D#': 311.13,
        'E': 329.63, 'F': 349.23, 'F#': 369.99, 'G': 392.00,
        'G#': 415.30, 'A': 440.00, 'A#': 466.16, 'B': 493.88
    };

    function init() {
        if (ctx) return true;
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = ctx.createGain();
            masterGain.gain.value = masterVolume;
            masterGain.connect(ctx.destination);
            return true;
        } catch (e) {
            console.warn('Web Audio not supported');
            return false;
        }
    }

    function resume() {
        if (ctx && ctx.state === 'suspended') {
            ctx.resume();
        }
    }

    function noteToFreq(note, octave) {
        const base = notes[note] || 440;
        return base * Math.pow(2, (octave || 4) - 4);
    }

    function playChannel(freq, type, duration, volume, attack, decay) {
        if (!ctx) init();
        if (!ctx) return null;

        resume();
        const id = channelId++;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type || 'square';
        osc.frequency.value = freq;

        const vol = (volume || 0.5) * masterVolume;
        const now = ctx.currentTime;
        const dur = duration || 0.2;
        const att = attack || 0.01;
        const dec = decay || 0.05;

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(vol, now + att);
        gain.gain.linearRampToValueAtTime(0, now + dur);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + dur + 0.01);

        channels[id] = { osc, gain };
        osc.onended = () => { delete channels[id]; };

        return id;
    }

    function playNote(note, octave, duration, volume) {
        const freq = noteToFreq(note, octave);
        return playChannel(freq, 'square', duration, volume);
    }

    function play(id, volume, looping) {
        // Play a pre-defined sound by ID
        // (sounds would be registered via sound.define())
    }

    function stop(id) {
        if (channels[id]) {
            try {
                channels[id].osc.stop();
            } catch (e) {}
            delete channels[id];
        }
    }

    function stopAll() {
        Object.keys(channels).forEach(stop);
    }

    function setMasterVolume(vol) {
        masterVolume = Math.max(0, Math.min(1, vol));
        if (masterGain) masterGain.gain.value = masterVolume;
    }

    function setVolume(vol) {
        setMasterVolume(vol);
    }

    // ═══ Preset SFX ═══

    function sfxJump() {
        if (!ctx) init();
        if (!ctx) return;
        resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3 * masterVolume, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.16);
    }

    function sfxShoot() {
        if (!ctx) init();
        if (!ctx) return;
        resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.25 * masterVolume, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.21);
    }

    function sfxCoin() {
        playNote('B', 5, 0.08, 0.3);
        setTimeout(() => playNote('E', 6, 0.3, 0.3), 80);
    }

    function sfxHit() {
        if (!ctx) init();
        if (!ctx) return;
        resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3 * masterVolume, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.13);
    }

    function sfxExplosion() {
        if (!ctx) init();
        if (!ctx) return;
        resume();
        const bufferSize = ctx.sampleRate * 0.4;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.setValueAtTime(0.4 * masterVolume, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
        source.connect(gain);
        gain.connect(masterGain);
        source.start();
    }

    return {
        init: init,
        resume: resume,
        play: play,
        stop: stop,
        stopAll: stopAll,
        playChannel: playChannel,
        playNote: playNote,
        setMasterVolume: setMasterVolume,
        setVolume: setVolume,
        sfxJump: sfxJump,
        sfxShoot: sfxShoot,
        sfxCoin: sfxCoin,
        sfxHit: sfxHit,
        sfxExplosion: sfxExplosion
    };
})();
