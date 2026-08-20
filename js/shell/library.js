/**
 * Fantasy VM — Game Library
 * Browse and launch cartridges
 */
$(function () {
    const $grid = $('#game-grid');

    // Sample/demo cartridges (will be replaced by PHP API)
    const demoCartridges = [
        { id: 1, title: 'Pixel Jumper', type: '2d', plays: 1247, author: 'demo', icon: '🦘' },
        { id: 2, title: 'Neon Racer', type: '25d', plays: 893, author: 'demo', icon: '🏎' },
        { id: 3, title: '1D Maze', type: '1d', plays: 456, author: 'demo', icon: '▓' },
        { id: 4, title: 'Dungeon Tiny', type: 'rpg', plays: 2103, author: 'demo', icon: '⚔' },
        { id: 5, title: 'Chip Puzzle', type: 'puzzle', plays: 678, author: 'demo', icon: '▦' },
        { id: 6, title: 'Space Blaster', type: 'action', plays: 1567, author: 'demo', icon: '🚀' },
    ];

    function renderGames(games) {
        $grid.empty();
        if (!games.length) {
            $grid.html('<p class="empty-state">No cartridges yet. Create one!</p>');
            return;
        }
        games.forEach(function (game) {
            const $card = $('<div class="game-card">').attr('data-id', game.id);
            $card.html(
                '<div class="game-card-thumb">' + game.icon + '</div>' +
                '<div class="game-card-info">' +
                    '<div class="game-card-title">' + game.title + '</div>' +
                    '<div class="game-card-meta">' +
                        '<span>' + game.type.toUpperCase() + '</span>' +
                        '<span>' + game.plays + ' plays</span>' +
                    '</div>' +
                '</div>'
            );
            $card.on('click', function () {
                FantasyVM.app.launchGame(game);
            });
            $grid.append($card);
        });
    }

    function loadGames(filter) {
        $.getJSON('api/index.php/cartridges', function (data) {
            let games = (data.cartridges || []).map(function (c) {
                return { id: c.id, title: c.title, type: c.type, plays: c.plays, author: c.author, icon: '◈' };
            });
            if (!games.length) games = demoCartridges;
            if (filter && filter !== 'all' && filter !== 'community' && filter !== 'library') {
                games = games.filter(g => g.type === filter);
            }
            renderGames(games);
            updateCartCount(games.length);
        }).fail(function () {
            let games = demoCartridges;
            if (filter && filter !== 'all' && filter !== 'community' && filter !== 'library') {
                games = games.filter(g => g.type === filter);
            }
            renderGames(games);
            updateCartCount(games.length);
        });
    }

    function updateCartCount(count) {
        $('#cart-count').text(count + ' cartridge' + (count !== 1 ? 's' : ''));
    }

    // Filter chips
    $('.filter-chip').on('click', function () {
        $('.filter-chip').removeClass('active');
        $(this).addClass('active');
        loadGames($(this).data('filter'));
    });

    // Expose
    FantasyVM.library = {
        loadGames: loadGames,
        renderGames: renderGames
    };
});
