/* Persistenz, Bereinigung und Reihenfolge der Favoriten. */
(function (B) {
  'use strict';

  const repoId = B.data.repoId;
  const updateFavCount = () => B.filters?.updateFavCount();

  let favorites = new Set();
  let favOrder = [];

  function loadFavorites() {
    const arr = B.storage.get('favorites');
    favorites = new Set(Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : []);
  }

  function saveFavorites() {
    B.storage.set('favorites', Array.from(favorites));
  }

  function loadFavOrder() {
    const arr = B.storage.get('favoriteOrder');
    favOrder = Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
  }

  function saveFavOrder() {
    B.storage.set('favoriteOrder', favOrder);
  }

  // Reihenfolge mit aktuellen Favoriten abgleichen:
  // entfernte raus, neue hinten anfügen.
  function syncFavOrder() {
    favOrder = favOrder.filter(l => favorites.has(l));
    favorites.forEach(l => { if (!favOrder.includes(l)) favOrder.push(l); });
    saveFavOrder();
  }

  // Entfernt Labels aus Favoriten & Reihenfolge, die es in `repos` nicht (mehr) gibt.
  // Gibt zurück, ob etwas geändert wurde.
  function sanitizeFavorites() {
    const validLabels = new Set(B.data.allRepos().map(repoId));
    let changed = false;

    // Favoriten säubern
    const cleanFavs = new Set();
    favorites.forEach(label => {
      if (validLabels.has(label)) {
        cleanFavs.add(label);
      } else {
        changed = true;
      }
    });
    if (changed) favorites = cleanFavs;

    // Reihenfolge säubern
    const beforeOrder = favOrder.length;
    favOrder = favOrder.filter(label => validLabels.has(label));
    if (favOrder.length !== beforeOrder) changed = true;

    if (changed) {
      saveFavorites();
      saveFavOrder();
      updateFavCount();
      console.info('[Boiler] Ungültige Favoriten-Labels entfernt.');
    }
    return changed;
  }

  function isFavorite(label) {
    return favorites.has(label);
  }

  function toggleFavorite(label) {
    // Read the current shared state before changing it (e.g. another tab).
    loadFavorites();
    loadFavOrder();
    if (favorites.has(label)) {
      favorites.delete(label);
    } else {
      favorites.add(label);
    }
    const added = favorites.has(label);
    saveFavorites();
    syncFavOrder();
    updateFavCount();
    if (B.toast) B.toast.showFavorite(B.data.allRepos().find(repo => repoId(repo) === label)?.label || label, added);
    return added;
  }

  B.favorites = {
    load: loadFavorites,
    loadOrder: loadFavOrder,
    sanitize: sanitizeFavorites,
    syncOrder: syncFavOrder,
    isFavorite,
    toggleFavorite,
    count: () => favorites.size,
    getOrder: () => favOrder.slice(),
    setOrder: order => { favOrder = order.slice(); saveFavOrder(); },
    isStorageAvailable: () => B.storage.isAvailable()
  };
})(window.BoilerRoom);
