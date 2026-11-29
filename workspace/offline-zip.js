/* Dependency-free ZIP reader for app-owned offline.zip (stored / deflate). */
'use strict';
const OfflineZip = (() => {
  const LIMIT = 64 * 1024 * 1024;
  const MAX_ENTRIES = 2000;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const fail = reason => { throw new Error(reason || 'Ungültige oder nicht unterstützte ZIP-Struktur.'); };
  const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
    for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
    return i;
  });
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }
  async function readBounded(stream, max) {
    const reader = stream.getReader();
    const parts = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > max) fail('ZIP-Größenlimit überschritten oder falsche Dateigröße.');
        parts.push(value);
      }
    } catch (error) { await reader.cancel().catch(() => {}); throw error; }
    finally { reader.releaseLock(); }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
    return bytes;
  }
  async function open(response, onDownloaded) {
    if (!response.body) fail('ZIP-Antwort ohne Inhalt.');
    if (Number(response.headers.get('Content-Length')) > LIMIT) fail('ZIP überschreitet das Limit von 64 MiB.');
    const bytes = await readBounded(response.body, LIMIT);
    onDownloaded?.();
    const view = new DataView(bytes.buffer);
    const u16 = p => view.getUint16(p, true), u32 = p => view.getUint32(p, true);
    let end = bytes.length - 22;
    for (; end >= Math.max(0, bytes.length - 65557); end--) {
      if (u32(end) === 0x06054b50 && end + 22 + u16(end + 20) === bytes.length) break;
    }
    if (end < Math.max(0, bytes.length - 65557)) fail('Kein gültiges ZIP-Archiv (Endverzeichnis fehlt).');
    const count = u16(end + 10), start = u32(end + 16);
    if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== count) fail('Mehrteilige ZIP-Archive werden nicht unterstützt.');
    if (count > MAX_ENTRIES) fail(`ZIP enthält mehr als ${MAX_ENTRIES} Einträge.`);
    if (start + u32(end + 12) !== end) fail('ZIP-Zentralverzeichnis hat eine ungültige Größe oder Position.');
    const entries = new Map();
    let p = start, total = 0;
    for (let i = 0; i < count; i++) {
      if (p + 46 > end || u32(p) !== 0x02014b50) fail('ZIP-Zentralverzeichnis ist beschädigt.');
      const flags = u16(p + 8), method = u16(p + 10), crc = u32(p + 16);
      const compressed = u32(p + 20), size = u32(p + 24);
      const nameLength = u16(p + 28), next = p + 46 + nameLength + u16(p + 30) + u16(p + 32);
      const local = u32(p + 42);
      const unixType = (u32(p + 38) >>> 16) & 0xf000;
      if (!nameLength || next > end || u16(p + 34)) fail('Ungültiger ZIP-Verzeichniseintrag.');
      if (flags & ~0x080e || ![0, 8].includes(method)) fail(`ZIP-Kompressionsmethode ${method} oder ZIP-Flags ${flags} nicht unterstützt.`);
      if (unixType && unixType !== 0x8000 && unixType !== 0x4000) fail('ZIP enthält einen nicht unterstützten Dateityp.');
      const rawName = bytes.subarray(p + 46, p + 46 + nameLength);
      const name = decoder.decode(rawName);
      const directory = name.endsWith('/');
      const segments = (directory ? name.slice(0, -1) : name).split('/');
      if (/[\\:\x00-\x1f]/.test(name) || segments.some(s => !s || s === '.' || s === '..') || (unixType === 0x4000 && !directory) || entries.has(name)) fail(`Unsicherer oder doppelter ZIP-Pfad: ${name}`);
      total += size;
      if (total > LIMIT) fail('Entpackte ZIP-Dateien überschreiten 64 MiB.');
      if ((directory && size) || local + 30 > start || u32(local) !== 0x04034b50 || u16(local + 6) !== flags || u16(local + 8) !== method || u16(local + 26) !== nameLength) fail(`Ungültiger lokaler ZIP-Dateikopf: ${name}`);
      const dataStart = local + 30 + nameLength + u16(local + 28);
      if (dataStart + compressed > start || !rawName.every((b, j) => b === bytes[local + 30 + j])) fail(`Ungültiger ZIP-Datenbereich oder Dateiname: ${name}`);
      entries.set(name, { directory, method, crc, compressed, size, dataStart });
      p = next;
    }
    if (p !== end) fail('ZIP-Zentralverzeichnis enthält unerwartete Daten.');
    return {
      async extract(name) {
        const entry = entries.get(name);
        if (!entry || entry.directory) fail(`Datei fehlt im ZIP: ${name}`);
        let data = bytes.subarray(entry.dataStart, entry.dataStart + entry.compressed);
        if (entry.method === 8) {
          // Unsupported browsers automatically use the existing individual downloads.
          try { data = await readBounded(new Response(data).body.pipeThrough(new DecompressionStream('deflate-raw')), entry.size); }
          catch (error) { fail(`Deflate-Entpacken fehlgeschlagen (${name}): ${error.message || error}`); }
        }
        if (data.byteLength !== entry.size || crc32(data) !== entry.crc) fail(`ZIP-Prüfsumme oder Dateigröße stimmt nicht: ${name}`);
        return data;
      }
    };
  }
  const types = {
    html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', xhtml: 'application/xhtml+xml',
    css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
    json: 'application/json', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8',
    svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon',
    woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf',
    xml: 'application/xml', csv: 'text/csv; charset=utf-8', vtt: 'text/vtt; charset=utf-8'
  };
  function filename(file, directory) {
    const target = new URL(file);
    if (target.search) fail(`ZIP unterstützt keine URL-Queryvarianten: ${file}`); // A static ZIP cannot distinguish query variants.
    const relative = decodeURIComponent(target.pathname.slice(new URL(directory).pathname.length));
    return !relative || relative.endsWith('/') ? relative + 'index.html' : relative;
  }
  function contentType(name) {
    return types[name.split('.').pop().toLowerCase()] || 'application/octet-stream';
  }
  function canonicalJSON(value) {
    if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJSON(value[key])).join(',') + '}';
    return JSON.stringify(value);
  }
  async function responses(pkg, response, onDownloaded) {
    const archive = await open(response, onDownloaded);
    const manifestBytes = await archive.extract('boiler-room.json');
    let manifest;
    try { manifest = JSON.parse(decoder.decode(manifestBytes)); } catch (error) { fail(`boiler-room.json im ZIP ist ungültig: ${error.message}`); }
    if (canonicalJSON(manifest) !== canonicalJSON(pkg.metadata)) fail(`ZIP-Manifest weicht vom Live-Manifest ab (ZIP-Version ${manifest?.version ?? '?'}, Live-Version ${pkg.version}).`);
    const files = new Map();
    for (const file of pkg.files) {
      if (file === pkg.manifest) continue; // Use the validated live response with its original headers.
      const name = filename(file, pkg.directory);
      const type = contentType(name);
      if (file === pkg.canonicalEntry && !/^(text\/html|application\/xhtml\+xml)\b/.test(type)) fail(`ZIP-Einstieg ist kein HTML-Dokument: ${name}`);
      files.set(file, new Response(await archive.extract(name), { headers: { 'Content-Type': type } }));
    }
    return files;
  }
  return { responses };
})();
