/* An opaque-origin sandbox cannot reliably use the Workspace service worker.
 * Read declared cached assets in a trusted shell; deliver static resources as data URLs
 * to an isolated srcdoc. Never run external scripts in the Workspace origin. */
(function (global) {
  'use strict';
  const policy = "default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; media-src data: blob:; connect-src data:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
  const maxBytes = 64 * 1024 * 1024;
  const blockedURL = 'data:,';
  function dataURL(response) {
    return response.blob().then(blob => new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Offline-Datei konnte nicht gelesen werden.')); reader.readAsDataURL(blob);
    }));
  }
  async function replaceAsync(text, pattern, callback) {
    const matches = Array.from(text.matchAll(pattern));
    const replacements = await Promise.all(matches.map(callback));
    let result = '', position = 0;
    for (let i=0;i<matches.length;i++) { const m=matches[i]; result += text.slice(position,m.index)+replacements[i]; position=m.index+m[0].length; }
    return result+text.slice(position);
  }
  function quoteCSS(value) { return '"'+value.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\r?\n/g,'')+'"'; }
  async function build(record, read) {
    const declared = new Set(record.files);
    const source = record.canonicalEntry;
    if (!declared.has(source)) throw new Error('Offline-Einstieg fehlt.');
    const responses = new Map();
    let bytes = 0;
    // Read only the explicitly declared package and enforce a memory limit.
    for (const file of declared) {
      const response = await read(file);
      if (!response || !response.ok) throw new Error('Offline-Datei fehlt: '+file);
      const blob = await response.blob(); bytes += blob.size;
      if (bytes > maxBytes) throw new Error('Externes Offline-Paket ist größer als 64 MiB.');
      responses.set(file, blob);
    }
    const html = await responses.get(source).text();
    const doc = new DOMParser().parseFromString(html,'text/html');
    let base = source;
    const configuredBase = doc.querySelector('base[href]')?.getAttribute('href');
    try { if (configuredBase) base = new URL(configuredBase, source).href; } catch (_) {}
    doc.querySelectorAll('base, meta[http-equiv="refresh" i]').forEach(el=>el.remove());
    const urls = new Map();
    function resolve(value, relativeTo) {
      if (!value || value.startsWith('#') || /^(data:|blob:)/i.test(value)) return null;
      try { const url=new URL(value,relativeTo); const hash=url.hash; url.hash=''; return {file:url.href,hash}; } catch (_) { return null; }
    }
    async function asset(value, relativeTo, ancestors = []) {
      value = value.trim();
      if (!value || value.startsWith('#') || /^data:/i.test(value)) return value;
      const loc = resolve(value,relativeTo);
      if (!loc || !declared.has(loc.file) || ancestors.includes(loc.file)) return blockedURL;
      const blob=responses.get(loc.file);
      // CSS needs a recursive conversion of relative url() and @import references.
      if (/^text\/css\b/i.test(blob.type) || /\.css(?:\?|$)/i.test(loc.file)) {
        const next = [...ancestors,loc.file];
        const css = await rewriteCSS(await blob.text(),loc.file,next);
        return (await dataURL(new Response(css,{headers:{'Content-Type':'text/css;charset=utf-8'}})))+loc.hash;
      }
      if (!urls.has(loc.file)) urls.set(loc.file,dataURL(new Response(blob)));
      return (await urls.get(loc.file))+loc.hash;
    }
    async function rewriteCSS(css, relativeTo, ancestors=[]) {
      css = await replaceAsync(css, /@import\s+(?:"([^"]*)"|'([^']*)')/gi, async m => '@import '+quoteCSS(await asset(m[1]??m[2],relativeTo,ancestors)));
      return replaceAsync(css, /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi, async m => 'url('+quoteCSS(await asset(m[1]??m[2]??m[3],relativeTo,ancestors))+')');
    }
    // Keep inline HTML and JS, but convert the common static resource attributes.
    // Neither the parsed document nor its nodes are inserted into the privileged shell.
    for (const el of doc.querySelectorAll('[src],[poster],link[href],image[href],use[href],image[xlink\\:href],use[xlink\\:href]')) {
      for (const attr of ['src','poster','href','xlink:href']) {
        if (el.hasAttribute(attr)) el.setAttribute(attr,await asset(el.getAttribute(attr),base));
      }
    }
    // A simple srcset parser covers normal URLs/descriptors; keep preexisting data URLs
    // untouched rather than splitting their comma payload.
    for (const el of doc.querySelectorAll('[srcset]')) {
      const value=el.getAttribute('srcset');
      if (!/data:/i.test(value)) {
        const candidates=await Promise.all(value.split(',').map(async candidate=>{
          const parts=candidate.trim().split(/\s+/); return [await asset(parts.shift()||'',base),...parts].join(' ');
        })); el.setAttribute('srcset',candidates.join(', '));
      }
    }
    for (const el of doc.querySelectorAll('style')) el.textContent=await rewriteCSS(el.textContent,base);
    for (const el of doc.querySelectorAll('[style]')) el.setAttribute('style',await rewriteCSS(el.getAttribute('style'),base));
    // No nested remote browsing contexts or active plugins in the offline document.
    doc.querySelectorAll('iframe,frame,object,embed').forEach(el=>el.remove());
    for (const anchor of doc.querySelectorAll('a[href],area[href]')) {
      const value=anchor.getAttribute('href');
      if (value && !value.startsWith('#')) anchor.removeAttribute('href');
    }
    // Serve simple relative fetch() calls from the package, not from the platform's origin.
    // No network/API proxy, credentials, cross-origin storage or service worker access.
    const fileMap=Object.create(null);
    for (const file of declared) if (file!==source) fileMap[file]=await asset(file,base);
    const bootstrap=doc.createElement('script');
    const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
    bootstrap.textContent=`(()=>{const files=${json(fileMap)},base=${json(base)},original=window.fetch.bind(window);window.fetch=(input,init)=>{try{const method=(init?.method||input?.method||'GET').toUpperCase();const raw=typeof input==='string'||input instanceof URL?String(input):input.url;if(raw.startsWith('data:'))return original(input,init);const u=new URL(raw,base);u.hash='';if(method==='GET'&&Object.prototype.hasOwnProperty.call(files,u.href))return original(files[u.href]);}catch(_){}return Promise.reject(new TypeError('Datei ist nicht im Offline-Paket enthalten.'));};})();`;
    doc.head.prepend(bootstrap);
    const csp=doc.createElement('meta'); csp.httpEquiv='Content-Security-Policy'; csp.content=policy; doc.head.prepend(csp);
    return '<!doctype html>\n'+doc.documentElement.outerHTML;
  }
  global.BoilerRoomExternalOffline = { build };
  async function launch() {
    const status=document.getElementById('externalOfflineStatus'), frame=document.getElementById('externalOfflineFrame');
    if (!status || !frame) return;
    try {
      const scope=new URL('./',location.href).href, model=global.BoilerRoomOfflineModel;
      const query=new URLSearchParams(location.search), id=query.get('id');
      const indexName=model.prefix(scope)+'offline-index-v1';
      if (!(await caches.keys()).includes(indexName)) throw new Error('Offline-Paket nicht vorhanden.');
      const index=await (await caches.open(indexName)).match(model.indexKey(scope));
      const records=index?await index.json():{};
      const record=Object.prototype.hasOwnProperty.call(records,id)?records[id]:null;
      if (!record || record.id!==id || record.entry!==query.get('entry') || new URL(record.directory).origin===new URL(scope).origin || !record.cache.startsWith(model.prefix(scope)+'offline-app-v1:')) throw new Error('Externes Offline-Paket nicht vorhanden.');
      if (!(await caches.keys()).includes(record.cache)) throw new Error('Offline-Paket unvollständig.');
      const cache=await caches.open(record.cache);
      frame.srcdoc=await build(record,file=>cache.match(file,{ignoreVary:true}));
      frame.hidden=false;status.hidden=true;
    } catch (error) { status.textContent='Offline-App konnte nicht geöffnet werden: '+(error.message||error); }
  }
  launch();
})(window);
