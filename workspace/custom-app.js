/* Local custom-app dialog. No external metadata proxy or credentials. */
(function (B) {
  'use strict';
  const $ = id => document.getElementById(id);
  const ui = Object.fromEntries(['addCustomApp','customAppDialog','customAppForm','customAppClose','customAppCancel','customAppUrl','customAppLabel','customAppPwa','customAppIframe','customAppTitle','customAppRepoNotice','customAppImageField','customAppImageUrl','customAppPreview','customAppPaste','customAppFile','customAppImageClear','customAppStatus','customAppError','customAppSave'].map(id => [id, $(id)]));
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
    error(); status(); preview(); ui.customAppDialog.showModal();
    (locked ? ui.customAppIframe : ui.customAppUrl).focus();
  }
  B.appDialog = { open };
  function close() { ui.customAppDialog.close(); }
  function applyAuto(label, img) {
    if (!ui.customAppLabel.value.trim() || ui.customAppLabel.value === autoLabel) { ui.customAppLabel.value = label; autoLabel = label; }
    if (!imageData && (!ui.customAppImageUrl.value.trim() || ui.customAppImageUrl.value === autoImage)) { ui.customAppImageUrl.value = img; autoImage = img; }
    preview();
  }
  async function detect() {
    if (converting || locked) return;
    let url;
    try { url = httpURL(ui.customAppUrl.value); } catch (e) { error(e.message); return; }
    error(); controller?.abort(); const current = ++generation;
    controller = new AbortController(); const requestController = controller; const signal = controller.signal;
    status('App-Metadaten werden ermittelt …');
    const fallbackLabel = url.hostname, fallbackImage = new URL('/favicon.ico', url).href;
    applyAuto(fallbackLabel, fallbackImage);
    const timeout = setTimeout(() => requestController.abort(), 8000);
    try {
      const response = await fetch(url.href, { credentials: 'omit', signal, referrerPolicy: 'no-referrer', cache: 'no-store' });
      if (!response.ok || !/html/i.test(response.headers.get('content-type') || '')) throw new Error('Keine lesbaren HTML-Metadaten.');
      const content = await response.text();
      if (current !== generation || !ui.customAppDialog.open) return;
      const doc = new DOMParser().parseFromString(content, 'text/html');
      const meta = key => doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.content?.trim();
      const label = (meta('application-name') || meta('og:title') || doc.title.trim() || fallbackLabel).slice(0, 200);
      const page = httpURL(response.url || url.href);
      let base = page;
      try { const href = doc.querySelector('base[href]')?.getAttribute('href'); if (href) base = httpURL(href, page); } catch (_) {}
      const link = doc.querySelector('link[rel~="apple-touch-icon"][href], link[rel~="icon"][href]');
      const icon = link?.getAttribute('href') || meta('og:image');
      let img = new URL('/favicon.ico', page).href;
      try { if (icon) img = httpURL(icon, base).href; } catch (_) {}
      applyAuto(label, img); status('Name und Bildvorschlag ermittelt. Beide können geändert werden.');
    } catch (_) {
      if (current !== generation || !ui.customAppDialog.open) return;
      applyAuto(fallbackLabel, fallbackImage);
      status('Metadaten nicht lesbar (z. B. CORS oder Netzwerk). Domain und Favicon als Vorschlag; Name und Bild können manuell geändert werden.');
    } finally { clearTimeout(timeout); if (current === generation) { controller = null; } }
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
      const url = httpURL(ui.customAppUrl.value);
      const label = ui.customAppLabel.value.trim() || url.hostname;
      const img = imageData || (ui.customAppImageUrl.value.trim() ? httpURL(ui.customAppImageUrl.value).href : '');
      const values = { id: appId, url: url.href, label, custom: true, workspace: true,
        boiler_room_pwa: ui.customAppPwa.checked, workspace_iframe: ui.customAppIframe.checked,
        groups: selectedGroup ? [selectedGroup] : [], ...(img ? { img } : {}) };
      const app = editing ? B.storage.editApp(appId, values) : B.storage.addCustomApp(values);
      close();
      if (editing) { B.workspaceCustom.edited(app); B.toast?.showMessage('„' + app.label + '“ gespeichert.'); }
      else { B.workspaceCustom.added(app); B.toast?.showMessage('„' + app.label + '“ hinzugefügt.'); }
    } catch (e) { error(e.message); }
  });
})(window.BoilerRoom);
