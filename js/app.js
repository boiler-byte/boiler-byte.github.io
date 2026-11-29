/* Bootstrapping fuer klassische Skripte: keine ES-Module. */
(function (B) {
  'use strict';
  function init() {
    B.storage.init();
    B.favorites.load();
    B.favorites.loadOrder();
    B.favorites.sanitize();
    B.favorites.syncOrder();
    B.views.load();
    B.filters.renderChips();
    B.views.applyClasses();
    B.platform.init();
    B.filters.setup();
    B.search.setup();
    B.views.setup();
    B.navigation.initialize();
    function refreshExternalFavorites() {
      B.favorites.load();
      B.favorites.loadOrder();
      B.filters.updateFavCount();
      const labels = new Map(B.data.allRepos().map(repo => [B.data.repoId(repo), repo.label]));
      document.querySelectorAll('.card[data-label] .fav-btn').forEach(button => {
        const label = button.closest('.card').dataset.label;
        B.cards.syncFavoriteButton(button, B.favorites.isFavorite(label), labels.get(label) || label);
      });
      B.discover.refreshFavorites();
    }
    window.addEventListener('storage', event => {
      if (event.key === 'boilerRoom' || event.key === null) refreshExternalFavorites();
    });
    window.addEventListener('pageshow', refreshExternalFavorites);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      refreshExternalFavorites();
      if (B.state.section === 'library') B.focus.refresh();
    });
  }
  B.init = init;
  init();
})(window.BoilerRoom);
