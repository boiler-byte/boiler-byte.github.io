/* One worker registration and message channel, shared by Workspace and Manager. */
(function (global) {
  'use strict';
  const B = global.BoilerRoom = global.BoilerRoom || {};
  const scope = new URL('./', document.currentScript.src).href;
  const model = global.BoilerRoomOfflineModel;
  const supported = 'serviceWorker' in navigator && 'caches' in global && global.isSecureContext;
  let registrationPromise;
  function register() {
    if (!supported) return Promise.reject(new Error('Offline-Funktionen benötigen HTTPS oder localhost und einen Service Worker.'));
    if (!registrationPromise) {
      registrationPromise = navigator.serviceWorker.register(new URL('sw.js', scope).href, { scope, updateViaCache: 'none' })
        .catch(async error => {
          const existing = await navigator.serviceWorker.getRegistration(scope).catch(() => null);
          if (existing?.scope === scope && existing.active) return existing;
          registrationPromise = null; throw error;
        });
    }
    return registrationPromise;
  }
  async function activeWorker() {
    const registration = await register();
    if (registration.active?.state === 'activated') return registration.active;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Offline-Dienst noch nicht bereit. Bitte die Seite erneut öffnen.')), 15000);
      navigator.serviceWorker.ready.then(ready => {
        clearTimeout(timeout);
        if (ready.scope !== scope || !ready.active) reject(new Error('Kein passender Workspace-Service-Worker aktiv.'));
        else resolve(ready.active);
      }, reject);
    });
  }
  async function request(action, payload = {}, onProgress) {
    const worker = await activeWorker();
    return requestWorker(worker, action, payload, onProgress);
  }
  function requestWorker(worker, action, payload = {}, onProgress) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      let timer;
      const finish = (error, value) => { clearTimeout(timer); channel.port1.close(); error ? reject(error) : resolve(value); };
      const arm = duration => { clearTimeout(timer); timer = setTimeout(() => finish(new Error(action === 'list'
        ? 'Offline-Dienst antwortet nicht. Bei einem Update alle Workspace-Tabs schließen und erneut öffnen.'
        : 'Offline-Vorgang antwortet nicht mehr. Status erneut prüfen.')), duration); };
      let lastPhase;
      channel.port1.onmessage = event => {
        const msg = event.data || {};
        if (msg.progress) {
          arm(120000);
          const p = msg.progress;
          if (p.phase !== lastPhase) {
            const log = `[Boiler Room Offline] [${payload.repo?.label || 'App'}]`;
            if (p.phase === 'zip-download') console.info(`${log} ZIP-URL wird angefordert: ${p.zipURL}`);
            if (p.phase === 'zip-validate') console.info(`${log} ZIP-Download erfolgreich: ${p.zipURL}`);
            if (p.phase === 'zip-save') console.info(`${log} ZIP validiert; Dateien werden gespeichert.`);
            if (p.phase === 'individual-download') console.warn(`${log} ZIP-Fallback auf Einzeldateien: ${p.fallbackReason}`, p.zipURL);
            lastPhase = p.phase;
          }
          if (onProgress) onProgress(p); return;
        }
        if (msg.ok) finish(null, msg.result);
        else finish(new Error(msg.error || 'Offline-Vorgang fehlgeschlagen.'));
      };
      arm(action === 'workerVersion' ? 4000 : action === 'list' || action === 'discover' ? 12000 : 120000);
      try { worker.postMessage({ protocol: 'boiler-room-offline-v1', action, ...payload }, [channel.port2]); }
      catch (error) { finish(error); }
    });
  }
  function progressLabel(p) {
    const count = p.total > 0 ? ` · ${p.done}/${p.total} Dateien` : '';
    switch (p.phase) {
      case 'manifest': return 'Manifest wird geprüft …';
      case 'zip-download': return 'ZIP-Paket wird geladen …';
      case 'zip-validate': return 'ZIP-Paket wird geladen und geprüft …';
      case 'zip-save': return 'ZIP-Paket wird gespeichert …' + count;
      case 'individual-download': return 'Einzeldateien werden geladen …' + count;
      default: return 'Dateien werden gespeichert …' + count;
    }
  }
  // Never infer a running worker's version from HTML, cache names or script URL.
  function watchWorkerStatus() {
    const status = document.getElementById('workerVersion');
    const notice = document.getElementById('workerUpdateNotice');
    if (!status || !notice) return;
    if (!supported) { status.textContent = 'Service Worker: nicht verfügbar'; return; }
    const observed = new WeakSet();
    let reg, revision = 0, failedUpdate = false;
    const versions = new WeakMap();
    function versionOf(worker) {
      if (!versions.has(worker)) {
        const pending = requestWorker(worker, 'workerVersion').then(result => {
          if (!result || typeof result.version !== 'string') return 'unbekannt (keine Versionskennung)';
          return result.version;
        }).catch(error => {
          // v51 and earlier do not implement this command. Do not guess their version.
          versions.delete(worker);
          return /Unbekannter Offline-Vorgang/.test(error.message) ? 'unbekannt (älterer Worker ohne Versionskennung)' : 'unbekannt (keine Antwort)';
        });
        versions.set(worker, pending);
      }
      return versions.get(worker);
    }
    function observe(worker) {
      if (!worker || observed.has(worker)) return;
      observed.add(worker);
      const wasInstalling = worker === reg.installing;
      worker.addEventListener('statechange', () => {
        if (wasInstalling && worker.state === 'redundant' && reg.active && worker !== reg.active && !reg.waiting && !reg.installing) failedUpdate = true;
        refresh();
      });
    }
    async function refresh() {
      if (!reg) return;
      const current = ++revision;
      const active = reg.active, controller = navigator.serviceWorker.controller;
      const waiting = reg.waiting, installing = reg.installing;
      [active, waiting, installing, controller].forEach(observe);
      notice.hidden = false;
      if (waiting) notice.textContent = 'Service-Worker-Aktualisierung wartet auf Aktivierung. Alle Workspace-Tabs und installierten Workspace-Fenster schließen, danach online erneut öffnen.';
      else if (installing) notice.textContent = active ? 'Service-Worker-Aktualisierung wird installiert …' : 'Service Worker wird erstmals installiert …';
      else if (active?.state === 'activating') notice.textContent = 'Service Worker wird aktiviert …';
      else if (failedUpdate) notice.textContent = 'Service-Worker-Aktualisierung konnte nicht installiert werden. Bitte online erneut öffnen.';
      else { notice.hidden = true; notice.textContent = ''; }
      if (!active) { status.textContent = 'Aktiver Service Worker: keiner'; return; }
      status.textContent = 'Aktiver Service Worker: Version wird abgefragt …';
      const version = await versionOf(active);
      if (current !== revision) return;
      status.textContent = `Aktiver Service Worker: ${version}`;
      if (controller !== active) status.textContent += controller ? ' · Diese Seite wird noch von einem anderen Worker kontrolliert.' : ' · Diese Seite wird noch nicht kontrolliert.';
    }
    register().then(registration => {
      reg = registration;
      reg.addEventListener('updatefound', () => { failedUpdate = false; refresh(); });
      navigator.serviceWorker.addEventListener('controllerchange', () => { failedUpdate = false; refresh(); });
      window.addEventListener('pageshow', refresh);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
      refresh();
    }).catch(error => { status.textContent = 'Aktiver Service Worker: nicht verfügbar'; notice.textContent = error.message; notice.hidden = false; });
  }
  // Read the authoritative index without a worker round trip for startup routing.
  async function snapshot() {
    if (!supported) return [];
    const name = `${model.prefix(scope)}offline-index-v1`;
    if (!(await caches.keys()).includes(name)) return [];
    const response = await (await caches.open(name)).match(model.indexKey(scope));
    if (!response) return [];
    const records = await response.json();
    const names = new Set(await caches.keys());
    return Promise.all(Object.values(records).map(async record => {
      if (!names.has(record.cache)) return { ...record, complete: false };
      const cache = await caches.open(record.cache);
      const matches = await Promise.all(record.files.map(file => cache.match(file, { ignoreVary: true })));
      return { ...record, complete: matches.every(Boolean) };
    }));
  }
  function describe(repo) { return model.locate(repo, scope); }
  function discover(repo, { force = false, cacheOnly = false } = {}) {
    return request('discover', { repo: {id:repo.id, label:repo.label, url:repo.url, boiler_room_pwa:repo.boiler_room_pwa}, force, cacheOnly });
  }
  async function cachedDescription(repo) {
    const loc = describe(repo);
    if (!supported || loc.kind !== 'candidate') return loc;
    const name = model.versionCheckCache(scope);
    if (!(await caches.keys()).includes(name)) return loc;
    const response = await (await caches.open(name)).match(model.versionCheckKey(loc, scope));
    return response ? await response.json() : loc;
  }
  function localEntry(repo, installed) {
    if (!installed?.complete || !model.matches(describe(repo), installed)) return null;
    const entry = new URL(installed.launchEntry || installed.entry);
    entry.hash = new URL(repo.url.trim(), new URL('../', scope)).hash;
    return entry.href;
  }
  B.offline = { supported, scope, register, request, progressLabel, snapshot, recordMap: (records, repos) => model.recordMap(records, repos, scope), describe, discover, cachedDescription, localEntry, status: model.status, statusLabel: model.statusLabel, isVersionCheckFresh: model.isVersionCheckFresh };
  watchWorkerStatus();
})(window);
