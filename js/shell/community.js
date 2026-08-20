/**
 * Fantasy VM — Community Screen
 * Fetches cartridges from API and renders the community feed
 */
FantasyVM.community = (function () {
    const API = 'api/index.php';

    function init() {
        loadFeed();
    }

    function loadFeed() {
        $.getJSON(API + '/community?action=feed', function (data) {
            renderGrid('community-grid', data.cartridges || []);
        }).fail(function () {
            $('#community-grid').html(
                '<div class="empty-state"><div class="empty-icon">⌘</div><p>Could not load community</p><small>API unavailable</small></div>'
            );
        });
    }

    function renderGrid(containerId, cartridges) {
        const $grid = $('#' + containerId);
        $grid.empty();

        if (!cartridges.length) {
            $grid.html('<div class="empty-state"><div class="empty-icon">◈</div><p>No cartridges yet</p><small>Be the first to create one!</small></div>');
            return;
        }

        cartridges.forEach(function (cart) {
            const card = document.createElement('div');
            card.className = 'game-card';
            card.innerHTML = `
                <div class="game-thumb" style="background:linear-gradient(135deg, #1D2B53, #7E2553)">
                    <span class="game-type-badge">${cart.type}</span>
                </div>
                <div class="game-info">
                    <h3 class="game-title">${escapeHtml(cart.title)}</h3>
                    <p class="game-author">by ${escapeHtml(cart.author)}</p>
                    <div class="game-stats">
                        <span>▶ ${cart.plays}</span>
                        <span>♥ ${cart.likes}</span>
                    </div>
                </div>
            `;
            card.addEventListener('click', function () {
                FantasyVM.app.launchGame({
                    id: cart.id,
                    title: cart.title,
                    type: cart.type,
                    slug: cart.slug
                });
            });
            $grid.append(card);
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }

    return { init: init };
})();

// Auto-init when community screen is shown
$(document).on('screen-community', function () {
    FantasyVM.community.init();
});
