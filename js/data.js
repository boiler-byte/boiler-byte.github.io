/* Datenmodell: Typen, Status, Gruppen und lokale Beispieldaten. */
(function (B) {
  'use strict';

  // ======================================================
  // DATENMODELL
  // ======================================================
  // 🗂️ Alle
  // ⭐ Favoriten
  const types = {
    game: { label: 'Games', symbol: '🕹️', color: 'orange' },
    tool: { label: 'Tools', symbol: '🔧', color: 'cyan' },
    misc: { label: 'Misc', symbol: '🧩', color: 'green' },
    // music: { label: 'Music', color: 'violet' },
    // violet: { label: 'Violet' },   // z.B. Experiments / Art
    // green:  { label: 'Green'  },   // Libraries / Frameworks
    // pink:   { label: 'Pink'   },   // Featured / Specials
    // gold:   { label: 'Gold'   },   // Education / Docs
  };

  // Status-Mapping für optionale Badges
  const STATUS = {
    beta:  { label: 'Beta',  symbol: '🧪' },
    alpha: { label: 'Alpha', symbol: '🧪🧪🧪' }, //⚡
  };

  // Gruppen liefern Sammlungsnamen und -Bilder fuer Workspace und Bibliothek.
  // "img": Bildpfad oder "all" für eine dauerhaft sichtbare Bild-Collage.
  // "preview": Bildpfad oder "all" für eine Collage beim Hover/Fokus.
  // Raster für "all": 1–4 Repos = 2x2, 5–6 = 3x2, 7–9 = 3x3.
  // Bei mehr als 9 Bildern wächst das Raster weiter, damit alle sichtbar bleiben.
  // Beispiel: dev: { label: 'Dev-Tools', img: 'all', preview: 'all' }.
  const repogroups =  (typeof originrepogroups !== 'undefined') ? originrepogroups : {
    dev: { label: "Dev-Tools", img: 'img/grp/devtools.png' },
    cards: { label: "Kartenspiele", img: 'img/grp/cards.png' },
    'offline-demo': { label: "Offline-Demo" }
  }

  // ======================================================
  // REPOS
  // ======================================================
  // Offline-Manager: boiler_room_pwa: true (boolesch) zur expliziten Freigabe.
  // Optionales "icon" (Emoji/Symbol) für kompakte Ansichten.
  // Optionales "status" ("beta" | "alpha") für Badge.
  // Optionales "preview" (Bildpfad): bei Card-Hover statt "img";
  // in der Gruppen-Vorschau direkt sichtbar (z. B. preview: 'img/snake-preview.png').
  const configured = (typeof originrepos !== 'undefined' && Array.isArray(originrepos)) ? originrepos : [
    {
        label: "Offline-Notizblock",
        icon: '✎',
        img: 'workspace/icons/icon-192.png',
        description: 'Lokales Offline-Beispiel ohne externe Abhängigkeiten.',
        type: 'tool',
        groups: ['offline-demo'],
        url: 'workspace/apps/offline-demo/index.html',
        boiler_room_pwa: true,
        year: 2026,
        tags: ['Offline', 'Lokal']
    },
    {
        label: "Android Vollbild",
        img: 'img/pwa.png',
        description: 'Alle Apps können als PWA (Progressive-Web-App) über das Browser-Menü installiert und im Vollbild auf Android-Geräten genutzt werden.',
        type: 'misc',
        year: 2026,
        tags: ['Information', 'Installation'],
        featured: 'tall', //wide,tall
    },
    {
        label: "Sudoku",
        img: 'img/sudoku.png',
        status: 'beta',
        description: 'Ein simples Sudoku.',
        type: 'game',
        url: 'https://myprojectpages.github.io/Sudoku/',
        year: 2026,
        tags: ['Mobile', 'Riddle']
    },
    {
        label: "Wetter",
        img: 'img/wetter.png',
        status: 'beta',
        description: 'Geklonte Wetter App mit öffentlicher API.',
        type: 'tool',
        url: 'https://myprojectpages.github.io/Wetter/',
        year: 2026,
        tags: ['API', 'Geo-Location']
    },
    {
        label: "Buchstaben",
        img: 'img/buchstaben.jpg',
        description: 'Lernspiel für Kinder von 3 bis 5 Jahren.',
        type: 'game',
        url: 'https://myprojectpages.github.io/Buchstaben/',
        year: 2026,
        tags: ['Lernspiel', 'Kinder'],
        featured: 'wide'
    },
    {
        label: "Dame",
        img: 'img/dame.png',
        description: 'Dame für 2 Spieler oder gegen den Computer.',
        type: 'game',
        url: 'https://myprojectpages.github.io/Dame/',
        year: 2026,
        tags: ['2-Spieler', 'Brettspiel', 'Mobil'],
    },
    {
        label: "Snake",
        img: 'img/snake.png',
        status: 'beta',
        description: 'Snake, wie man es liebt. Mit Tastatursteuerung (WASD, Pfeile) smarter Touchsteuerung durch Tippen auf dem Spielfeld und an den Ecken. Oder durch Wisch-Gesten auf dem gesamten Bildschirm.',
        type: 'game',
        url: 'https://myprojectpages.github.io/Snake/',
        year: 2026,
        tags: ['Mobile', 'Classic', 'Nokia']
    },
    {
        label: "Clipwerk",
        img: 'img/clipwerk.png',
        status: 'alpha',
        groups: ['dev'],
        description: 'Einfache Videobearbeitung.',
        type: 'tool',
        url: 'https://myprojectpages.github.io/Clipwerk/',
        year: 2026,
        tags: ['Lokal', 'Mobil']
    },
    {
        label: "Synthesizer",
        img: 'img/synthesizer.jpg',
        description: 'Einfacher Synthesizer für unterwegs.',
        type: 'tool',
        url: 'https://myprojectpages.github.io/Synthesizer/',
        year: 2026,
        tags: ['Mobile', 'Keyboard']
    },
    {
        label: "Textanalyse",
        img: 'img/textanalyse.png',
        status: 'beta',
        description: 'Zählen von Wörtern, Sätzen, Häufigkeiten uvm.',
        type: 'tool',
        groups: ['dev'],
        url: 'https://myprojectpages.github.io/Textanalyse',
        year: 2026,
        tags: ['Texte', 'Keywords']
    },
  ];

  // id is an optional stable reference; label remains the legacy fallback.
  const repoId = repo => typeof repo?.id === 'string' && repo.id.trim() ? repo.id.trim() : repo?.label;
  const workspaceVisible = repo => repo?.workspace !== false;
  function uniqueRepos(items) {
    const seen = new Set();
    return items.filter(repo => {
      if (!repo || typeof repo.label !== 'string' || !repo.label.trim() || seen.has(repoId(repo))) return false;
      seen.add(repoId(repo)); return true;
    });
  }
  const configuredRepos = uniqueRepos(configured);
  // Curated library and Discover remain separate from external custom apps.
  const repos = configuredRepos.filter(repo => repo.custom !== true);
  // Local edits to configured custom apps are overlays; curated repos can only
  // receive a local launch-mode preference. The published catalog stays intact.
  const allRepos = () => {
    const custom = B.storage?.get('customApps') || [];
    const overrides = B.storage?.get('workspaceIframeOverrides') || {};
    const removed = new Set(B.storage?.get('removedCustomAppIds') || []);
    const local = new Map(custom.map(repo => [repoId(repo), repo]));
    const merged = configuredRepos.map(repo => {
      const saved = repo.custom === true ? local.get(repoId(repo)) : null;
      if (!saved) return repo;
      const result = { ...repo, ...saved };
      if (!saved.img) delete result.img;
      return result;
    });
    return uniqueRepos([...merged, ...custom]).filter(repo => repo.custom !== true || !removed.has(repoId(repo))).map(repo => ({ ...repo,
      workspace_iframe: repo.custom !== true && Object.prototype.hasOwnProperty.call(overrides, repoId(repo))
        ? overrides[repoId(repo)] !== false : repo.workspace_iframe !== false }));
  };
  const workspaceRepos = () => allRepos().filter(workspaceVisible);
  function groupIds(repo) {
    const membership = Array.isArray(repo.groups) ? repo.groups
      : (repo.workspace === null || typeof repo.workspace === 'string' || Array.isArray(repo.workspace)) ? [repo.workspace]
      : [repo.group];
    return [...new Set(membership.flat().filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
  }
  function getGroups(source = repos) {
    const groups = new Map();
    for (const [id, raw] of Object.entries(repogroups || {})) {
      if (!id.trim()) continue;
      const definition = raw && typeof raw === 'object' ? raw : {};
      groups.set(id, { ...definition, id, label: typeof raw === 'string' ? raw || id : definition.label || id, repos: [] });
    }
    for (const repo of uniqueRepos(source).filter(workspaceVisible)) {
      for (const id of groupIds(repo)) {
        if (!groups.has(id)) groups.set(id, { id, label: id, repos: [] });
        groups.get(id).repos.push(repo);
      }
    }
    return groups;
  }
  B.data = { types, STATUS, repogroups, repos, configuredRepos, allRepos, workspaceRepos, repoId, workspaceVisible, groupIds, getGroups };
})(window.BoilerRoom);
