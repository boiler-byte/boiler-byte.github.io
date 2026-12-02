/* Relevanzsuche sowie Eingabe, Debounce und Reset. */
(function (B) {
  'use strict';

  const s = B.state;
  const { normalize: normalizeSearchText, score: searchRelevance } = B.searchRelevance;
  const searchInput = B.dom.searchInput;
  const searchWrap = B.dom.searchWrap;
  const searchClear = B.dom.searchClear;
  const repoGrid = B.dom.repoGrid;
  const renderRepos = () => B.renderer.renderRepos();
  const syncActiveFilterChip = () => B.filters.syncActive();

  // ---------- SUCH-LOGIK ----------
  let searchDebounceTimer = null;

  function applySearch() {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
    s.activeSearch = searchInput.value.trim();
    searchWrap.classList.toggle('has-value', searchInput.value.length > 0);

    // Bei aktiver Suche auf "Alle" wechseln.
    if (s.activeSearch && s.activeFilter !== 'all') {
      s.activeFilter = 'all';
      syncActiveFilterChip();
    }
    repoGrid.style.opacity = '1';
    renderRepos();
  }

  function resetSearch(restoreFocus = false) {
    // Verhindert, dass eine noch ausstehende Debounce-Suche
    // die gerade zurückgesetzte Suche erneut übernimmt.
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
    searchInput.value = '';
    s.activeSearch = '';
    searchWrap.classList.remove('has-value');
    repoGrid.style.opacity = '1';
    renderRepos();
    if (restoreFocus) searchInput.focus();
    else searchInput.blur();
  }

  // Titel-Suche ist ein temporaerer Bibliotheksmodus, kein weiterer Suchindex.
  const title = document.getElementById('heroTitle');
  const titleOpen = document.getElementById('titleSearchOpen');
  const titleWrap = document.getElementById('titleSearchWrap');
  const titleInput = document.getElementById('titleSearchInput');
  const titleClose = document.getElementById('titleSearchClose');
  let previous = null;

  function openTitleSearch() {
    title.hidden = true;
    titleWrap.hidden = false;
    titleOpen.setAttribute('aria-expanded', 'true');
    titleInput.focus({ preventScroll: true });
  }

  function closeTitleSearch(restoreFocus = true) {
    if (!titleWrap || titleWrap.hidden) return;
    titleInput.value = '';
    titleWrap.hidden = true;
    title.hidden = false;
    titleOpen.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('title-search-results');
    if (previous) {
      const saved = previous;
      previous = null;
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
      searchInput.value = saved.input;
      s.activeSearch = saved.search;
      s.activeFilter = saved.filter;
      searchWrap.classList.toggle('has-value', Boolean(saved.input));
      syncActiveFilterChip();
      B.platform.switchTo(saved.section, { persist: false, preserveDiscover: true });
      window.scrollTo({ top: saved.scroll, behavior: 'instant' });
    }
    if (restoreFocus) titleOpen.focus({ preventScroll: true });
  }

  function applyTitleSearch() {
    if (titleWrap.hidden) return;
    const query = titleInput.value.trim();
    if (!query) {
      if (previous || !titleInput.value) closeTitleSearch();
      return;
    }
    const entering = !previous;
    if (entering) {
      // Eine eventuell noch ausstehende lokale Suche zuerst uebernehmen.
      if (searchDebounceTimer !== null) applySearch();
      previous = { section: s.section, search: s.activeSearch, input: searchInput.value,
        filter: s.activeFilter, scroll: window.scrollY };
      B.views.closeMenus();
      document.body.classList.add('title-search-results');
    }
    searchInput.value = titleInput.value;
    applySearch();
    if (entering) B.platform.switchTo('library', { persist: false });
    else B.focus.refresh();
  }

  function setupTitleSearch() {
    if (!titleOpen || !titleInput || !titleClose) return;
    titleOpen.addEventListener('click', openTitleSearch);
    titleClose.addEventListener('click', () => closeTitleSearch());
    titleInput.addEventListener('input', applyTitleSearch);
    titleInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTitleSearch();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (titleInput.value.trim()) applyTitleSearch();
        titleInput.blur();
      }
    });
    titleInput.addEventListener('search', () => {
      if (titleWrap.hidden) return;
      applyTitleSearch();
      titleInput.blur();
    });
  }

  function setupSearch() {
    setupTitleSearch();
    searchInput.addEventListener('input', () => {
      searchWrap.classList.toggle('has-value', searchInput.value.length > 0);
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(applySearch, 180);
    });

    searchClear.addEventListener('click', () => resetSearch(true));

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Suche sofort übernehmen und die Bildschirmtastatur schließen.
        applySearch();
        searchInput.blur();
      } else if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        resetSearch(true);
      }
    });

    // iOS/Safari kann die Suchtaste über das native "search"-Event
    // melden, auch ohne ein zuverlässiges Enter-keydown.
    searchInput.addEventListener('search', () => {
      applySearch();
      searchInput.blur();
    });
  }

  B.search = { normalize: normalizeSearchText, searchRelevance, applySearch, resetSearch, closeTitleSearch, setup: setupSearch };
})(window.BoilerRoom);
