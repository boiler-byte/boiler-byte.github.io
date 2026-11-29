/* Central view: catalog / favorites / groups, per-package and bulk operations. */
(function (B) {
  'use strict';
  const $ = id => document.getElementById(id);
  const ui = Object.fromEntries(['workspaceBack','connectionStatus','offlineWorkspace','checkVersions','checkVersionsLabel','lastVersionCheck','filterReady','filterPending','filterUnsupported','updateAll','installAll','removeAll','metricReady','metricPending',
    'metricUnsupported','coverage','workspaceSummary','serviceNotice','operationPanel','operationText','operationProgress','offlineSearch',
    'offlineList','storageSummary','protectStorage'].map(id => [id, $(id)]));
  B.storage.init();
  const repoId = B.data.repoId;
  let groups, catalog = new Map(), catalogSignature = null;
  function loadCatalog() {
    const repos = B.data.workspaceRepos();
    const signature = JSON.stringify(repos);
    if (signature === catalogSignature) return false;
    catalogSignature = signature;
    groups = B.data.getGroups(repos);
    catalog = new Map(repos.filter(repo => repo.boiler_room_pwa === true).map(repo => [repoId(repo),repo]));
    return true;
  }
  loadCatalog();
  let installed = new Map(), descriptions = new Map(), busy = false, available = false, checked = false, revision = 0;
  let activeRefresh = null, checking = false, metricFilter = null;
  const metricMatches = {
    ready: i => ['ready','saved'].includes(i.state) && i.record?.mode === 'full',
    pending: i => i.state === 'update' || (i.description.kind === 'package' && ['missing','incomplete'].includes(i.state)),
    unsupported: i => i.description.kind === 'unsupported'
  };
  const metricButtons = { ready:ui.filterReady, pending:ui.filterPending, unsupported:ui.filterUnsupported };
  function renderLastCheck() {
    const timestamps = members().filter(repo => B.offline.describe(repo).kind === 'candidate')
      .map(repo => descriptions.get(repoId(repo))?.checkedAt).filter(t => Number.isFinite(t) && t > 0);
    const latest = timestamps.length ? Math.max(...timestamps) : 0;
    const minutes = Math.floor(Math.max(0,Date.now()-latest)/60000);
    const unit = minutes < 60 ? 'Minute' : minutes < 1440 ? 'Stunde' : 'Tag';
    const n = minutes < 60 ? minutes : minutes < 1440 ? Math.floor(minutes/60) : Math.floor(minutes/1440);
    ui.lastVersionCheck.textContent = !latest ? 'Noch nicht geprüft' : minutes === 0 ? 'Zuletzt: gerade eben' : `Zuletzt: vor ${n} ${unit}${n === 1 ? '' : unit === 'Tag' ? 'en' : 'n'}`;
    ui.lastVersionCheck.title = latest ? 'Letzte Manifestprüfung im gewählten Bereich: ' + new Date(latest).toLocaleString('de-DE') : '';
  }
  const states = { ready: 'Offline bereit', update: 'Update verfügbar', incomplete: 'Unvollständig', missing: 'Bereitstellbar', unsupported: 'Kein Offline-Paket', info: 'Information', obsolete: 'Nicht mehr zugeordnet', unknown: 'Manifest nicht geprüft', saved: 'Offline gespeichert' };
  let selections;
  function populateSelections() {
    const prior = ui.offlineWorkspace.value;
    selections = new Map([['all','Alle Apps'],['favorites','Favoriten'], ...[...groups].map(([id,g]) => ['group:'+id,g.label])]);
    ui.offlineWorkspace.replaceChildren(...[...selections].map(([value,label]) => new Option(label,value)));
    ui.offlineWorkspace.value = selections.has(prior) ? prior : 'favorites';
  }
  populateSelections();
  const requested = new URLSearchParams(location.search).get('workspace');
  const stored = B.storage.get('workspace').selected;
  ui.offlineWorkspace.value = selections.has(requested) ? requested : selections.has(stored) ? stored : 'favorites';
  function syncLink() {
    const selection = ui.offlineWorkspace.value;
    const back = new URL('index.html', location.href);
    if (selection.startsWith('group:')) back.searchParams.set('group', selection.slice(6));
    else if (selection === 'favorites') back.searchParams.set('favorites', '1');
    ui.workspaceBack.href = back.href;
    const url = new URL(location.href); url.searchParams.set('workspace', selection);
    try { history.replaceState(history.state, '', url.href); } catch (_) {}
  }
  function members() {
    const selection = ui.offlineWorkspace.value;
    if (selection === 'all') return [...catalog.values()];
    if (selection === 'favorites') {
      const favorites = B.storage.get('favorites'); const set = new Set(favorites);
      return [...new Set([...B.storage.get('favoriteOrder').filter(id => set.has(id)), ...favorites])].map(id => catalog.get(id)).filter(Boolean);
    }
    return (groups.get(selection.slice(6))?.repos || []).filter(repo => catalog.get(repoId(repo)) === repo);
  }
  function entries() {
    return members().map(repo => {
      const description = descriptions.get(repoId(repo)) || B.offline.describe(repo), record = installed.get(repoId(repo));
      return { repo, description, record, state: B.offline.status(description,record) };
    });
  }
  function node(tag, className, value) {
    const el = document.createElement(tag); if (className) el.className = className; if (value !== undefined) el.textContent = value; return el;
  }
  function button(text, style, enabled, callback, label) {
    const btn = node('button','offline-button '+style,text); btn.type = 'button'; btn.disabled = !enabled; btn.setAttribute('aria-label',label || text); btn.addEventListener('click',callback); return btn;
  }
  function setNotice(text) { ui.serviceNotice.textContent = text || ''; ui.serviceNotice.hidden = !text; }
  const canInstall = () => available && !busy && !checking && navigator.onLine;
  const canRemove = () => available && !busy && !checking;
  function makeRow(item) {
    const { repo, description, record, state } = item;
    const row = node('article','offline-row');
    const title = node('div','offline-row-name');
    const icon = node('span','app-icon',repo.icon || repo.label.slice(0,1).toLocaleUpperCase('de')); icon.setAttribute('aria-hidden','true');
    const copy = node('div'); copy.append(node('strong','',repo.label),node('small','',B.data.types[repo.type]?.label || 'App'));
    title.append(icon,copy);
    const status = node('div','offline-state'); status.dataset.state = checked ? state : 'unknown';
    status.append(node('span','',checked ? ((B.offline.statusLabel(state, description) || states[state]) + (['ready','saved'].includes(state) && record?.mode === 'partial' ? ' (teilweise)' : '')) : 'Status wird geprüft …'));
    if (record) {
      if (record.downloadMethod) status.append(node('small','','Letzter Download: ' + (record.downloadMethod === 'zip' ? 'ZIP-Paket' : 'Einzeldateien')));
      if (record.fallbackReason) status.append(node('small','','ZIP-Fallback: ' + record.fallbackReason));
      const date = new Date(record.installedAt).toLocaleDateString('de-DE');
      status.append(node('small','',`${record.files.length} Dateien · ${date}${record.version ? ' · v' + (record.versionName || record.version) : ''}`));
    } else if (description.kind === 'package') status.append(node('small','',`${description.pkg.files.length} Dateien${description.pkg.version ? ' · v' + (description.pkg.versionName || description.pkg.version) : ''}`));
    if (Number.isFinite(description.checkedAt)) status.append(node('small','','Geprüft: ' + new Date(description.checkedAt).toLocaleString('de-DE', {dateStyle:'short',timeStyle:'short'})));
    if (description.reason) status.append(node('small','',description.reason));
    const metadata = description.pkg || record;
    if (metadata?.external) status.append(node('small','','Externe App · isolierter Offline-Start (statische Ressourcen; kein Origin-Speicher).'));
    if (metadata?.mode === 'partial') status.append(node('small','','Teilweiser Offlinebetrieb'));
    if (metadata?.limitations?.length) status.append(node('small','',metadata.limitations.join(' · '))); 
    const actions = node('div','offline-row-actions');
    if (description.kind === 'package') {
      const verb = state === 'ready' || state === 'update' ? 'Aktualisieren' : state === 'incomplete' ? 'Reparieren' : 'Bereitstellen';
      actions.append(button(verb,state === 'ready' ? 'secondary' : 'primary',canInstall(),() => run([item],state === 'update' || state === 'ready' ? 'update' : 'install'),`${repo.label}: ${verb}`));
    }
    if (record) actions.append(button('Entfernen','secondary',canRemove(),() => run([item],'remove'),`${repo.label}: Offline-Dateien entfernen`));
    row.append(title,status,actions); return row;
  }
  function render() {
    const items = entries();
    const ready = items.filter(metricMatches.ready).length;
    const partial = items.filter(i => ['ready','saved'].includes(i.state) && i.record?.mode === 'partial').length;
    const unknown = items.filter(i => i.state === 'unknown').length;
    const provisionable = items.filter(i => i.description.kind === 'package' && ['missing','incomplete'].includes(i.state)).length;
    const updates = items.filter(i => i.state === 'update').length;
    const pending = items.filter(metricMatches.pending).length;
    const unsupported = items.filter(metricMatches.unsupported).length;
    const launchable = items.filter(i => i.description.kind !== 'info').length;
    const removable = items.filter(i => i.record).length;
    ui.metricReady.textContent = checked ? ready : '–'; ui.metricPending.textContent = checked ? pending : '–'; ui.metricUnsupported.textContent = checked ? unsupported : '–';
    ui.coverage.max = launchable || 1; ui.coverage.value = checked ? ready : 0;
    ui.coverage.setAttribute('aria-valuetext',`${ready} von ${launchable} Apps aktuell bereit`);
    ui.workspaceSummary.textContent = !checked ? 'Offline-Status wird ermittelt …' : !launchable ? 'Dieser Bereich enthält keine startbaren Apps.' : ready === launchable ? 'Alle startbaren Apps sind vollständig offline gespeichert.' : `${ready} von ${launchable} startbaren Apps sind vollständig offline gespeichert.${partial ? ' '+partial+' teilweise verfügbar.' : ''}${unknown ? ' '+unknown+' Manifeste noch nicht geprüft.' : ''}${unsupported ? ' Apps ohne Paket können nicht zentral offline bereitgestellt werden.' : ''}${items.some(i=>i.state==='update') ? ' Bereits vollständig gespeicherte ältere Versionen bleiben bis zum Update nutzbar.' : ''}`;
    ui.installAll.textContent = provisionable ? `Bereitstellen (${provisionable})` : 'Bereitstellen';
    ui.updateAll.hidden = !updates;
    ui.updateAll.textContent = updates ? `Alle Aktualisieren (${updates})` : 'Alle Aktualisieren';
    ui.updateAll.disabled = !canInstall() || !updates;
    ui.checkVersionsLabel.textContent = checking && activeRefresh?.allowNetwork ? 'Versionen werden geprüft …' : 'Versionen prüfen';
    ui.checkVersions.disabled = !canInstall() || !items.some(i => B.offline.describe(i.repo).kind === 'candidate');
    ui.removeAll.textContent = removable ? `Entfernen (${removable})` : 'Entfernen';
    ui.installAll.disabled = !canInstall() || !provisionable;
    ui.removeAll.disabled = !canRemove() || !removable;
    ui.offlineWorkspace.disabled = busy || Boolean(activeRefresh?.force);
    const query = B.searchRelevance.normalize(ui.offlineSearch.value);
    renderLastCheck();
    for (const [key,btn] of Object.entries(metricButtons)) {
      btn.disabled = !checked;
      btn.setAttribute('aria-pressed',String(metricFilter === key));
    }
    const visible = items.filter(i => (!metricFilter || metricMatches[metricFilter](i)) && (!query || B.searchRelevance.score(i.repo,query) >= 0));
    const fragment = document.createDocumentFragment(); visible.forEach(item => fragment.append(makeRow(item)));
    if (!visible.length) fragment.append(node('p','offline-empty',query || metricFilter ? 'Keine passenden Apps.' : 'Keine Apps in diesem Bereich.'));
    ui.offlineList.replaceChildren(fragment);
    ui.connectionStatus.textContent = navigator.onLine ? 'Online' : 'Offline'; ui.connectionStatus.dataset.offline = String(!navigator.onLine);
  }
  async function storageStatus() {
    const count = [...installed.values()].reduce((n,r) => n+r.files.length,0);
    let text = `${installed.size} gespeicherte Pakete freigegebener Apps · ${count} deklarierte Dateien in diesem Browserprofil.`;
    try {
      if (navigator.storage?.persisted) {
        const persistent = await navigator.storage.persisted();
        text += persistent ? ' Der Browser meldet dauerhaften Speicher.' : ' Der Browser kann die Dateien bei Speicherdruck löschen.';
        ui.protectStorage.hidden = persistent || !navigator.storage.persist || !available;
      }
    } catch (_) {}
    ui.storageSummary.textContent = text;
  }
  // Only a document opening or a deliberate manual check may contact app manifests.
  // All other UI refreshes read the cached descriptions and installed-package index.
  function refresh(mode = 'cache') {
    if (busy) return Promise.resolve();
    const changed = loadCatalog();
    if (changed) { populateSelections(); syncLink(); descriptions.clear(); }
    const selection = ui.offlineWorkspace.value;
    const force = mode === 'manual';
    if (!changed && !force && activeRefresh?.selection === selection && (mode === 'cache' || activeRefresh.mode !== 'cache')) return activeRefresh.promise;
    const token = ++revision;
    const allowNetwork = mode !== 'cache' && navigator.onLine;
    const job = { selection, force, mode, allowNetwork };
    activeRefresh = job; checking = true; render();
    job.promise = refreshSelection(token, force, allowNetwork).finally(() => {
      if (activeRefresh === job) { activeRefresh = null; checking = false; render(); }
    });
    return job.promise;
  }
  async function refreshSelection(token, force, allowNetwork) {
    try {
      const list = await B.offline.request('list');
      if (token !== revision) return;
      installed = new Map([...B.offline.recordMap(list, [...catalog.values()])].filter(([id]) => catalog.has(id))); available = true; checked = true;
      if (!busy) setNotice('');
    } catch (error) {
      const list = await B.offline.snapshot().catch(() => []);
      if (token !== revision) return;
      installed = new Map([...B.offline.recordMap(list, [...catalog.values()])].filter(([id]) => catalog.has(id))); available = false; checked = true;
      setNotice(error.message);
    }
    render(); storageStatus();
    const queue = members().filter(repo => B.offline.describe(repo).kind === 'candidate');
    // Check only the selected workspace, regardless of the local search filter.
    // The worker enforces the installation-dependent interval across reloads and tabs.
    await Promise.all(Array.from({length:Math.min(6,queue.length)},async () => {
      while (queue.length && token === revision) {
        const repo = queue.shift();
        let description;
        try {
          description = available ? await B.offline.discover(repo,{force,cacheOnly:!allowNetwork || !navigator.onLine}) : await B.offline.cachedDescription(repo);
        } catch (error) {
          description = descriptions.get(repoId(repo)) || await B.offline.cachedDescription(repo).catch(() => null);
          if (!description || description.kind === 'candidate') description = {...B.offline.describe(repo), kind:'unknown', reason:error.message};
        }
        if (token !== revision) return;
        descriptions.set(repoId(repo),description);
        render();
      }
    }));
  }
  async function run(items, action) {
    const installing = action !== 'remove';
    if (!items.length || (installing ? !canInstall() : !canRemove())) return;
    if (action === 'remove' && !window.confirm(`Offline-Dateien von ${items.length === 1 ? '„'+items[0].repo.label+'“' : items.length+' Apps'} entfernen? Diese Apps sind danach auch in anderen Workspaces nicht mehr zentral offline verfügbar. App-Daten bleiben erhalten.`)) return;
    busy = true; ++revision; setNotice(''); ui.operationPanel.hidden = false; render();
    let succeeded = 0; const errors = [];
    for (let i=0;i<items.length;i++) {
      const item = items[i], label = item.repo.label, id = repoId(item.repo);
      ui.operationText.textContent = `${i+1}/${items.length} · ${label} · ${installing ? 'Dateien werden gespeichert …' : 'Dateien werden entfernt …'}`;
      ui.operationProgress.max = items.length; ui.operationProgress.value = i;
      try {
        if (installing) {
          const result = await B.offline.request('install',{repo:{id:item.repo.id,label:item.repo.label,url:item.repo.url,boiler_room_pwa:item.repo.boiler_room_pwa}},p=>{
            ui.operationText.textContent = `${i+1}/${items.length} · ${label} · ${B.offline.progressLabel(p)}`;
            if (p.fallbackReason) ui.operationText.textContent += ` · ZIP-Fallback: ${p.fallbackReason}`;
            ui.operationProgress.value = i + (p.total > 0 ? p.done / p.total : 0);
          }); installed.set(id,result);
          descriptions.set(id, {kind:'package', pkg:result, checkedAt:descriptions.get(id)?.checkedAt});
        } else { await B.offline.request('remove',{id:item.record?.id || id}); installed.delete(id); }
        succeeded++;
      } catch (error) { errors.push(`${label}: ${error.message}`); }
      ui.operationProgress.value = i+1; render();
    }
    busy = false; await refresh();
    ui.operationText.textContent = `${succeeded} von ${items.length} Apps ${action === 'update' ? 'aktualisiert' : installing ? 'bereitgestellt' : 'entfernt'}.${errors.length ? ' ' + errors.length + ' fehlgeschlagen.' : ''}`;
    if (errors.length) setNotice(errors.join(' · '));
    render();
  }
  function refreshAfterCurrent() {
    if (busy) return;
    if (activeRefresh) {
      const current = activeRefresh;
      if (!current.followUp) {
        current.followUp = true;
        current.promise.then(()=>{if(!busy) refresh();});
      }
    } else refresh();
  }
  ui.checkVersions.addEventListener('click',()=>{if(!ui.checkVersions.disabled) refresh('manual');});
  ui.updateAll.addEventListener('click',()=>run(entries().filter(i=>i.state === 'update'),'update'));
  ui.installAll.addEventListener('click',()=>run(entries().filter(i=>i.description.kind === 'package' && ['missing','incomplete'].includes(i.state)),'install'));
  ui.removeAll.addEventListener('click',()=>run(entries().filter(i=>i.record),'remove'));
  ui.offlineWorkspace.addEventListener('change',()=>{ ui.offlineSearch.value=''; metricFilter=null; syncLink(); render(); refresh(); });
  ui.offlineSearch.addEventListener('input',render);
  for (const [key,btn] of Object.entries(metricButtons)) btn.addEventListener('click',()=>{ metricFilter=metricFilter===key ? null : key; render(); });
  // Only update the displayed age; never request manifests on a timer.
  setInterval(renderLastCheck, 30000);
  ui.protectStorage.addEventListener('click',async()=>{
    try { const result = await navigator.storage.persist(); await storageStatus(); if (!result) setNotice('Der Browser hat dauerhaften Speicher nicht freigegeben.'); }
    catch (error) { setNotice(error.message); }
  });
  window.addEventListener('online',()=>{render(); if (!busy) refresh();});
  window.addEventListener('offline',render);
  window.addEventListener('storage',event=>{if(event.key==='boilerRoom' || event.key===null) { render(); if(!busy) refresh(); }});
  // A history navigation restoring this document from the back-forward cache is a reopening.
  // The ordinary initial pageshow must not trigger a second opening check.
  window.addEventListener('pageshow',event=>{if(event.persisted && !busy) refresh('open');});
  document.addEventListener('visibilitychange',()=>{if(!busy && document.visibilityState==='visible') refresh();});
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message',event=>{if(!busy && event.data?.protocol==='boiler-room-offline-v1' && event.data.changed) refreshAfterCurrent();});
    navigator.serviceWorker.addEventListener('controllerchange',refreshAfterCurrent);
  }
  syncLink(); render(); refresh('open');
})(window.BoilerRoom);
