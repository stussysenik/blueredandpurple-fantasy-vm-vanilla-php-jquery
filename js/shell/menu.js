/**
 * Fantasy VM — Main Menu
 * Navigation hub for the console
 */
$(function () {
    // Menu item clicks
    $('.menu-item').on('click', function () {
        const action = $(this).data('action');
        switch (action) {
            case 'play':
                FantasyVM.app.showScreen('play-screen');
                FantasyVM.library.loadGames();
                break;
            case 'create':
                FantasyVM.app.showScreen('create-screen');
                break;
            case 'options':
                FantasyVM.app.showScreen('options-screen');
                break;
            case 'library':
                FantasyVM.app.showScreen('play-screen');
                FantasyVM.library.loadGames('library');
                break;
            case 'community':
                FantasyVM.app.showScreen('community-screen');
                $(document).trigger('screen-community');
                break;
        }
    });

    // Back buttons (global)
    $('.btn-back').on('click', function () {
        const target = $(this).data('target');
        if (target) {
            FantasyVM.app.showScreen(target);
        }
    });
});
