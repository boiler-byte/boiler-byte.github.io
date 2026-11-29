/* Local custom-app dialog. No external metadata proxy or credentials. */
(function (B) {
  'use strict';
  const $ = id => document.getElementById(id);
  const ui = Object.fromEntries(['addCustomApp','customAppDialog','customAppForm','customAppClose','customAppCancel','customAppUrl','customAppLabel','customAppPwa','customAppIframe','customAppTitle','customAppRepoNotice','customAppImageField','customAppImageUrl','customAppPreview','customAppPaste','customAppFile','customAppImageClear','customAppStatus','customAppError','customAppSave','customAppKind','customAppAndroidPackage','customAppAndroidPicker','customAppAndroidHint'].map(id => [id, $(id)]));
  let editing = null, locked = false, focusId = null;
  let appId = '', selectedGroup = '', imageData = '', autoLabel = '', autoImage = '', controller, generation = 0, converting = false;
  function httpURL(value, base) {
    let url;
    try { url = new URL(value.trim(), base); } catch (_) { throw new Error('Bitte eine gültige vollständige URL eingeben.'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Bitte eine HTTP- oder HTTPS-URL ohne Zugangsdaten eingeben.');
    return url;
  }
  function newId() {
    const random = globalThis.crypto;
    if (random?.randomUUID) return 'custom-' + random.randomUUID();
    const bytes = new Uint8Array(16); random.getRandomValues(bytes);
    return 'custom-' + Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  }
  function error(message = '') { ui.customAppError.hidden = !message; ui.customAppError.textContent = message; }
  function status(message = '') { ui.customAppStatus.textContent = message; }
  function preview() {
    const target = ui.customAppPreview;
    target.textContent = (ui.customAppLabel.value.trim()[0] || 'A').toLocaleUpperCase('de');
    let src = imageData;
    if (!src && ui.customAppImageUrl.value.trim()) {
      try { src = httpURL(ui.customAppImageUrl.value).href; } catch (_) { return; }
    }
    if (src) {
      const img = new Image(); img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = src; target.append(img);
    }
  }
  function resetAsync() { generation++; controller?.abort(); controller = null; converting = false; ui.customAppSave.disabled = false; }
  const androidMode = () => ui.customAppKind.value === 'android';
  function syncKind() {
    const android = androidMode();
    ui.customAppUrl.hidden = android;
    ui.customAppUrl.required = !android;
    ui.customAppUrl.disabled = android;
    document.querySelector('label[for="customAppUrl"]').hidden = android;
    ui.customAppAndroidPackage.hidden = !android;
    ui.customAppAndroidPackage.required = android;
    ui.customAppAndroidPackage.disabled = !android;
    document.querySelector('label[for="customAppAndroidPackage"]').hidden = !android;
    ui.customAppAndroidPicker.hidden = ui.customAppAndroidHint.hidden = !android;
    ui.customAppAndroidPicker.disabled = typeof window.BoilerRoomAndroid?.pickApp !== 'function';
    ui.customAppAndroidHint.textContent = ui.customAppAndroidPicker.disabled ? 'Im Browser ist kein nativer App-Picker verfügbar. Paketnamen manuell eingeben. Es wird nur eine Verknüpfung gespeichert.' : 'Eine installierte Android-App auswählen. Es wird nur eine Verknüpfung gespeichert.';
    for (const field of [ui.customAppPwa, ui.customAppIframe]) {
      field.closest('.custom-switch-row').hidden = android;
      field.disabled = android || (locked && field === ui.customAppPwa);
    }
  }
  function open(repo = null) {
    resetAsync(); ui.customAppForm.reset(); imageData = autoLabel = autoImage = '';
    editing = repo; locked = Boolean(repo && repo.custom !== true);
    focusId = repo ? B.data.repoId(repo) : null;
    appId = focusId || newId(); selectedGroup = B.workspaceCustom.selectedGroup();
    ui.customAppTitle.textContent = repo ? (locked ? 'Repo-App bearbeiten' : 'Custom-App bearbeiten') : 'Custom-App hinzufügen';
    ui.customAppSave.textContent = repo ? 'Speichern' : 'Hinzufügen';
    ui.customAppRepoNotice.hidden = !locked;
    ui.customAppUrl.readOnly = ui.customAppLabel.readOnly = locked;
    ui.customAppPwa.disabled = ui.customAppImageField.disabled = locked;
    ui.customAppIframe.checked = repo?.workspace_iframe !== false;
    if (repo) {
      ui.customAppUrl.value = B.workspaceCustom.resolveURL(repo.url) || '';
      ui.customAppLabel.value = repo.label;
      ui.customAppPwa.checked = repo.boiler_room_pwa === true;
      if (typeof repo.img === 'string' && /^data:image\/webp;base64,/i.test(repo.img)) imageData = repo.img;
      else ui.customAppImageUrl.value = B.workspaceCustom.resolveURL(repo.img) || '';
    }
    ui.customAppKind.value = repo?.androidPackage ? 'android' : 'web';
    ui.customAppKind.disabled = Boolean(repo);
    ui.customAppAndroidPackage.value = repo?.androidPackage || '';
    syncKind();
    error(); status(); preview(); ui.customAppDialog.showModal();
    (locked ? ui.customAppIframe : androidMode() ? ui.customAppAndroidPackage : ui.customAppUrl).focus();
  }
  B.appDialog = { open };
  function close() { ui.customAppDialog.close(); }
  function applyAuto(label, img) {
    if (!ui.customAppLabel.value.trim() || ui.customAppLabel.value === autoLabel) { ui.customAppLabel.value = label; autoLabel = label; }
    if (!imageData && (!ui.customAppImageUrl.value.trim() || ui.customAppImageUrl.value === autoImage)) { ui.customAppImageUrl.value = img; autoImage = img; }
    preview();
  }
  // Only metadata declarations are authoritative; never guess an icon URL.
  function declaredURL(value, base) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try { return httpURL(value, base).href; } catch (_) { return ''; }
  }
  function appDirectory(url) {
    const path = url.pathname;
    // A bare app path such as /orbis identifies a directory, not the domain root.
    if (path.endsWith('/') || /\/[^/]+\.[^/]+$/.test(path)) return new URL('.', url);
    return new URL(path + '/', url);
  }
  function metadataLinks(doc, relation) {
    return [...doc.querySelectorAll('link[rel][href]')].filter(link =>
      link.rel.toLowerCase().split(/\s+/).includes(relation));
  }
  function manifestIcon(manifest, base) {
    if (!Array.isArray(manifest?.icons)) return '';
    const candidates = manifest.icons.map(icon => ({
      url: declaredURL(icon?.src, base),
      // Prefer ordinary app icons to maskable-only or monochrome-only variants.
      ordinary: typeof icon?.purpose !== 'string' || !icon.purpose.trim() || /(^|\s)any(\s|$)/i.test(icon.purpose)
    })).filter(icon => icon.url);
    return (candidates.find(icon => icon.ordinary) || candidates[0])?.url || '';
  }
  async function detect() {
    if (converting || locked || androidMode()) return;
    let url;
    try { url = httpURL(ui.customAppUrl.value); } catch (e) { error(e.message); return; }
    error(); controller?.abort(); const current = ++generation;
    controller = new AbortController(); const requestController = controller; const signal = controller.signal;
    const active = () => current === generation && ui.customAppDialog.open;
    status('App-Metadaten werden ermittelt …');
    const fallbackLabel = url.hostname;
    applyAuto(fallbackLabel, '');
    const timeout = setTimeout(() => requestController.abort(), 8000);
    let label = '', img = '', readable = false;
    const directories = new Set(), manifests = new Set(), checked = new Set();
    const appDir = appDirectory(url);
    directories.add(appDir.href);
    const index = new URL('index.html', appDir).href;
    // For /app without a trailing slash, first try its actual index document.
    // For a normal URL or redirected response, use the real document URL as base.
    const bareDirectory = !url.pathname.endsWith('/') && !/\/[^/]+\.[^/]+$/.test(url.pathname);
    const documents = bareDirectory ? [index, url.href] : [url.href];
    if (url.pathname.endsWith('/')) documents.push(index);
    const request = href => fetch(href, { credentials: 'omit', signal, referrerPolicy: 'no-referrer', cache: 'no-store' });
    async function readManifest(href) {
      if (checked.has(href) || signal.aborted || !active()) return '';
      checked.add(href);
      try {
        const response = await request(href);
        if (!response.ok) return '';
        const data = await response.json();
        if (!active() || !data || typeof data !== 'object' || Array.isArray(data)) return '';
        const base = httpURL(response.url || href);
        readable = true;
        return manifestIcon(data, base);
      } catch (_) { return ''; }
    }
    try {
      for (const href of new Set(documents)) {
        if (signal.aborted || !active()) break;
        try {
          const response = await request(href);
          if (!response.ok || !/html/i.test(response.headers.get('content-type') || '')) continue;
          const content = await response.text();
          if (!active()) return;
          const doc = new DOMParser().parseFromString(content, 'text/html');
          const page = httpURL(response.url || href);
          directories.add(appDirectory(page).href);
          const base = declaredURL(doc.querySelector('base[href]')?.getAttribute('href'), page) || page;
          const meta = key => doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.content?.trim();
          label ||= (meta('application-name') || meta('og:title') || doc.title.trim()).slice(0, 200);
          readable = true;
          const icons = [...metadataLinks(doc, 'icon'), ...metadataLinks(doc, 'apple-touch-icon')];
          img = icons.map(link => declaredURL(link.getAttribute('href'), base)).find(Boolean) || '';
          if (img) break;
          for (const link of metadataLinks(doc, 'manifest')) {
            const manifest = declaredURL(link.getAttribute('href'), base);
            if (manifest) manifests.add(manifest);
          }
          for (const manifest of manifests) {
            img = await readManifest(manifest);
            if (img) break;
          }
          if (img) break;
        } catch (_) { /* Try the remaining app metadata, not a guessed icon. */ }
      }
      if (!img) {
        for (const directory of directories) {
          for (const filename of ['manifest.webmanifest', 'manifest.json']) {
            img = await readManifest(new URL(filename, directory).href);
            if (img) break;
          }
          if (img || signal.aborted || !active()) break;
        }
      }
      if (!active()) return;
      applyAuto(label || fallbackLabel, img);
      if (img) status('Icon aus HTML oder App-Manifest ermittelt. Name und Bild können geändert werden.');
      else if (readable) status('Keine lesbare Icon-Angabe in HTML oder App-Manifest gefunden. Bild kann manuell ergänzt werden.');
      else status('Metadaten nicht lesbar (z. B. CORS oder Netzwerk). Domain als Namensvorschlag; Bild kann manuell ergänzt werden.');
    } finally { clearTimeout(timeout); if (current === generation) controller = null; }
  }
  async function convertImage(blob) {
    if (locked) return;
    if (!blob || !blob.type.startsWith('image/')) { error('Bitte eine Bilddatei wählen oder ein Bild kopieren.'); return; }
    if (blob.size > 15 * 1024 * 1024) { error('Die Bilddatei darf maximal 15 MB groß sein.'); return; }
    // Invalidate metadata requests, so they cannot overwrite the pasted image.
    resetAsync(); const current = generation; converting = true; ui.customAppSave.disabled = true; error(); status('Bild wird in WebP konvertiert …');
    const objectURL = URL.createObjectURL(blob);
    try {
      const img = new Image(); img.src = objectURL; await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('Ungültiges Bild.');
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      // Contain the complete picture on a transparent square, without distortion.
      const scale = Math.min(256 / img.naturalWidth, 256 / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.drawImage(img, (256-w)/2, (256-h)/2, w, h);
      const data = canvas.toDataURL('image/webp', .86);
      if (!data.startsWith('data:image/webp;base64,')) throw new Error('Dieser Browser unterstützt keine WebP-Konvertierung.');
      if (current !== generation || !ui.customAppDialog.open) return;
      imageData = data; ui.customAppImageUrl.value = ''; autoImage = ''; preview(); status('Bild gespeichert als WebP · 256 × 256 Pixel.');
    } catch (e) { if (current === generation) { error(e.message || 'Bild konnte nicht verarbeitet werden.'); status(); } }
    finally { URL.revokeObjectURL(objectURL); if (current === generation) { converting = false; ui.customAppSave.disabled = false; } }
  }
  ui.customAppKind.addEventListener('change', () => {
    resetAsync(); error(); status(); syncKind();
    if (ui.customAppLabel.value === autoLabel) ui.customAppLabel.value = '';
    if (ui.customAppImageUrl.value === autoImage) ui.customAppImageUrl.value = '';
    autoLabel = autoImage = ''; preview();
  });
  ui.customAppAndroidPicker.addEventListener('click', async () => {
    const current = generation;
    try {
      const picked = await window.BoilerRoomAndroid.pickApp();
      if (!picked || current !== generation || !ui.customAppDialog.open || !androidMode()) return;
      if (typeof picked.packageName !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(picked.packageName)) throw new Error('Ungültiger Android-Paketname.');
      ui.customAppAndroidPackage.value = picked.packageName;
      if (typeof picked.label === 'string') ui.customAppLabel.value = picked.label.slice(0, 200);
      preview(); error();
    } catch (_) { if (current === generation) error('Android-App konnte nicht ausgewählt werden.'); }
  });
  ui.addCustomApp.addEventListener('click', () => open());
  ui.customAppClose.addEventListener('click', close); ui.customAppCancel.addEventListener('click', close);
  ui.customAppDialog.addEventListener('close', () => {
    resetAsync();
    const card = focusId && [...document.querySelectorAll('.home-apps .app-item')].find(button => button.dataset.label === focusId && button.getClientRects().length);
    (card || ui.addCustomApp).focus({ preventScroll: true });
  });
  ui.customAppUrl.addEventListener('input', () => { if (controller) { generation++; controller.abort(); controller = null; status(); } });
  ui.customAppUrl.addEventListener('change', () => { if (ui.customAppUrl.value.trim() && !converting) detect(); });
  ui.customAppLabel.addEventListener('input', preview);
  ui.customAppImageUrl.addEventListener('input', () => { if (converting) resetAsync(); imageData = ''; autoImage = ''; });
  ui.customAppImageUrl.addEventListener('change', preview);
  ui.customAppImageClear.addEventListener('click', () => { resetAsync(); imageData = ''; autoImage = ''; ui.customAppImageUrl.value = ''; ui.customAppFile.value = ''; preview(); status(); });
  ui.customAppFile.addEventListener('change', () => { const file = ui.customAppFile.files[0]; if (file) convertImage(file); ui.customAppFile.value = ''; });
  ui.customAppDialog.addEventListener('paste', event => {
    if (locked) return;
    const file = Array.from(event.clipboardData?.items || []).find(item => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
    if (file) { event.preventDefault(); convertImage(file); }
  });
  ui.customAppPaste.addEventListener('click', async () => {
    if (locked) return;
    const current = generation;
    try {
      const items = await navigator.clipboard.read();
      if (current !== generation || !ui.customAppDialog.open) return;
      for (const item of items) { const type = item.types.find(t => t.startsWith('image/')); if (type) { const blob = await item.getType(type); if (current === generation && ui.customAppDialog.open) convertImage(blob); return; } }
      error('Kein Bild in der Zwischenablage.');
    } catch (_) { if (current === generation) error('Zwischenablage nicht lesbar. Bitte Strg+V verwenden oder eine Datei wählen.'); }
  });
  ui.customAppForm.addEventListener('submit', event => {
    event.preventDefault(); if (converting) return; error();
    try {
      if (locked) {
        const app = B.storage.editApp(appId, { workspace_iframe: ui.customAppIframe.checked });
        close(); B.workspaceCustom.edited(app); B.toast?.showMessage('Startoption gespeichert.'); return;
      }
      const android = androidMode();
      const androidPackage = android ? ui.customAppAndroidPackage.value.trim() : undefined;
      if (android && !/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(androidPackage)) throw new Error('Bitte einen gültigen Android-Paketnamen eingeben.');
      const url = android ? null : httpURL(ui.customAppUrl.value);
      const label = ui.customAppLabel.value.trim() || (android ? androidPackage : url.hostname);
      const img = imageData || (ui.customAppImageUrl.value.trim() ? httpURL(ui.customAppImageUrl.value).href : '');
      const values = { id: appId, url: android ? "" : url.href, androidPackage, label, custom: true, workspace: true,
        boiler_room_pwa: !android && ui.customAppPwa.checked, workspace_iframe: !android && ui.customAppIframe.checked,
        groups: selectedGroup ? [selectedGroup] : [], ...(img ? { img } : {}) };
      const app = editing ? B.storage.editApp(appId, values) : B.storage.addCustomApp(values);
      close();
      if (editing) { B.workspaceCustom.edited(app); B.toast?.showMessage('„' + app.label + '“ gespeichert.'); }
      else { B.workspaceCustom.added(app); B.toast?.showMessage('„' + app.label + '“ hinzugefügt.'); }
    } catch (e) { error(e.message); }
  });
})(window.BoilerRoom);
