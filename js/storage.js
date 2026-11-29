/* Zentrale Persistenz: genau ein JSON-Eintrag in localStorage.boilerRoom.
   Vor jedem Zugriff den aktuellen Stand lesen, damit Plattform und Workspace
   auch in verschiedenen Tabs keine jeweils fremden Einstellungen ueberschreiben. */
(function (B) {
  'use strict';

  const KEY = 'boilerRoom';
  const DEFAULTS = {
    customApps: [],
    workspaceIframeOverrides: {},
    favorites: [],
    workspaceRecentApps: [],
    workspaceToolbarBottom: false,
    favoriteOrder: [],
    launcherTypeOrder: ['game', 'tool', 'misc'],
    launcherTypeClosed: [],
    libraryView: 'cards',
    lastSection: 'discover',
    workspace: { selected: 'favorites', app: null, lastApps: {}, sidebarCollapsed: false }
  };
  const OLD_KEYS = [
    'boilerRoomFavorites', 'boilerRoomFavOrder', 'boilerRoomView', 'boilerRoomLauncherView'
  ];
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const validWorkspace = value => value === 'favorites' || (typeof value === 'string' && value.startsWith('group:') && value.length > 6);
  const strings = value => Array.isArray(value) ? value.filter(x => typeof x === 'string') : [];
  const uniqueStrings = value => [...new Set(strings(value).filter(x => x.trim()))];

  function snapshotValue(value) {
    return value !== null && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value;
  }

  function normalizeWorkspace(value) {
    const w = isObject(value) ? value : {};
    const lastApps = isObject(w.lastApps) ? Object.fromEntries(Object.entries(w.lastApps)
      .filter(([key, label]) => validWorkspace(key) && typeof label === 'string')) : {};
    return {
      selected: validWorkspace(w.selected) ? w.selected : 'favorites',
      app: typeof w.app === 'string' ? w.app : null,
      lastApps,
      sidebarCollapsed: w.sidebarCollapsed === true
    };
  }

  function normalizeCustomApps(value) {
    const seen = new Set();
    return (Array.isArray(value) ? value : []).flatMap(raw => {
      if (!isObject(raw) || typeof raw.id !== 'string' || !raw.id.trim() || typeof raw.label !== 'string' || !raw.label.trim() || seen.has(raw.id)) return [];
      let url;
      try { url = new URL(raw.url); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return []; } catch (_) { return []; }
      seen.add(raw.id);
      const app = { id: raw.id, label: raw.label.trim(), url: url.href, custom: true,
        boiler_room_pwa: raw.boiler_room_pwa === true, workspace: raw.workspace !== false, workspace_iframe: raw.workspace_iframe !== false, groups: uniqueStrings(raw.groups) };
      if (typeof raw.img === 'string' && /^(https?:\/\/|data:image\/webp;base64,)/i.test(raw.img)) app.img = raw.img;
      return [app];
    });
  }

  // Migrate legacy label references only when their mapping is unambiguous.
  function migrateReferences(result) {
    const apps = [...(B.data?.configuredRepos || []), ...result.customApps];
    const key = repo => B.data.repoId(repo);
    const keys = new Set(apps.map(key));
    const aliases = new Map();
    for (const repo of apps) {
      if (aliases.has(repo.label)) aliases.set(repo.label, null);
      else aliases.set(repo.label, key(repo));
    }
    const ref = value => keys.has(value) ? value : aliases.get(value) || value;
    for (const field of ['favorites', 'favoriteOrder', 'workspaceRecentApps']) result[field] = uniqueStrings(result[field].map(ref));
    result.workspaceIframeOverrides = Object.fromEntries(Object.entries(result.workspaceIframeOverrides).map(([id, value]) => [ref(id), value]));
    if (result.workspace.app) result.workspace.app = ref(result.workspace.app);
    result.workspace.lastApps = Object.fromEntries(Object.entries(result.workspace.lastApps).map(([group, id]) => [group, ref(id)]));
  }
  function normalize(data) {
    const raw = isObject(data) ? data : {};
    // Andere Felder im gemeinsamen Objekt beibehalten; veralteten Toggle entsorgen.
    const result = {
      ...raw,
      customApps: normalizeCustomApps(raw.customApps),
      workspaceIframeOverrides: Object.fromEntries(Object.entries(isObject(raw.workspaceIframeOverrides) ? raw.workspaceIframeOverrides : {}).filter(([id, value]) => id.trim() && typeof value === 'boolean')),
      favorites: strings(raw.favorites),
      workspaceRecentApps: uniqueStrings(raw.workspaceRecentApps),
      workspaceToolbarBottom: raw.workspaceToolbarBottom === true,
      favoriteOrder: strings(raw.favoriteOrder),
      launcherTypeOrder: Array.isArray(raw.launcherTypeOrder) ? uniqueStrings(raw.launcherTypeOrder) : DEFAULTS.launcherTypeOrder.slice(),
      launcherTypeClosed: uniqueStrings(raw.launcherTypeClosed),
      libraryView: ['cards', 'list', 'icons'].includes(raw.libraryView) ? raw.libraryView : DEFAULTS.libraryView,
      lastSection: raw.lastSection === 'launcher' ? 'about' : ['discover', 'library', 'about'].includes(raw.lastSection) ? raw.lastSection : DEFAULTS.lastSection,
      workspace: normalizeWorkspace(raw.workspace)
    };
    migrateReferences(result);
    delete result.launcherView;
    return result;
  }

  let values = normalize({});
  let available = false;

  function read() {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return normalize({});
    try { return normalize(JSON.parse(raw)); }
    catch (e) {
      console.warn('[Boiler] Ungueltige gespeicherte Einstellungen; Standardwerte werden verwendet:', e);
      return normalize({});
    }
  }

  function refresh() {
    if (!available) return;
    try { values = read(); }
    catch (e) {
      available = false;
      console.warn('[Boiler] localStorage nicht verfuegbar:', e);
    }
  }

  function write() {
    if (!available) return;
    try { localStorage.setItem(KEY, JSON.stringify(values)); }
    catch (e) {
      available = false;
      console.warn('[Boiler] Einstellungen konnten nicht gespeichert werden:', e);
    }
  }

  function init() {
    try {
      values = read();
      OLD_KEYS.forEach(key => localStorage.removeItem(key));
      available = true;
      write();
    } catch (e) {
      available = false;
      console.warn('[Boiler] localStorage nicht verfuegbar:', e);
    }
  }

  function get(name) {
    refresh();
    return snapshotValue(values[name]);
  }

  function set(name, value) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULTS, name)) {
      throw new Error('Unbekannte Boiler-Room-Einstellung: ' + name);
    }
    refresh();
    values[name] = name === 'workspace' ? normalizeWorkspace(value) : snapshotValue(value);
    write();
  }

  // Save the app and its initial favorite in one localStorage transaction.
  function addCustomApp(raw) {
    refresh();
    if (!available) throw new Error('Lokaler Speicher ist nicht verfügbar.');
    const app = normalizeCustomApps([raw])[0];
    if (!app || B.data.allRepos().some(repo => B.data.repoId(repo) === app.id)) throw new Error('Ungültige oder bereits vergebene App-ID.');
    const next = normalize({ ...values, customApps: [...values.customApps, app],
      favorites: [...values.favorites, app.id], favoriteOrder: [...values.favoriteOrder, app.id] });
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (_) { throw new Error('Custom-App konnte nicht gespeichert werden. Speicherplatz oder Browser-Einstellungen prüfen.'); }
    values = next; return app;
  }
  function editApp(id, changes) {
    refresh();
    if (!available) throw new Error('Lokaler Speicher ist nicht verfügbar.');
    const current = B.data.allRepos().find(repo => B.data.repoId(repo) === id);
    if (!current) throw new Error('App ist nicht mehr verfügbar.');
    let next, app;
    if (current.custom === true) {
      // Preserve identity, visibility and group membership, including for a
      // custom app originally declared in repos.js.
      app = normalizeCustomApps([{ ...current, id, label: changes.label, url: changes.url,
        img: changes.img, boiler_room_pwa: changes.boiler_room_pwa,
        workspace_iframe: changes.workspace_iframe, groups: B.data.groupIds(current) }])[0];
      if (!app) throw new Error('Ungültige App-Daten.');
      const customApps = values.customApps.slice();
      const index = customApps.findIndex(repo => repo.id === id);
      if (index < 0) customApps.push(app); else customApps[index] = app;
      next = normalize({ ...values, customApps });
    } else {
      // Only this one boolean may be overridden for a curated repo.
      app = { ...current, workspace_iframe: changes.workspace_iframe !== false };
      next = normalize({ ...values, workspaceIframeOverrides: { ...values.workspaceIframeOverrides, [id]: app.workspace_iframe } });
    }
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch (_) { throw new Error('Änderungen konnten nicht gespeichert werden. Speicherplatz oder Browser-Einstellungen prüfen.'); }
    values = next; return app;
  }
  B.storage = { init, get, set, addCustomApp, editApp, isAvailable: () => available };
})(window.BoilerRoom);
