/* Run: node tests/offline.test.cjs. In-memory SW lifecycle/CacheStorage simulation. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { deflateRawSync } = require('node:zlib');
const root = path.resolve(__dirname,'..','workspace');
const scope = 'https://example.test/project/workspace/';
const handlers = {};
const registry = new Map();
const key = req => typeof req === 'string' ? req : req.url;
const caches = {
  async keys(){return [...registry.keys()];},
  async delete(name){return registry.delete(name);},
  async open(name){
    if(!registry.has(name)) registry.set(name,new Map());
    const store=registry.get(name);
    return {
      async put(req,res){store.set(key(req),res.clone());},
      async match(req){return store.get(key(req))?.clone();},
      async delete(req){return store.delete(key(req));},
      async addAll(reqs){const responses=await Promise.all(reqs.map(async r=>[r,await fetchMock(r)]));if(responses.some(([,r])=>!r.ok))throw Error('addAll failed');for(const [r,res] of responses)store.set(key(r),res.clone());}
    };
  }
};
let offline=false, blocked=new Set(), version='v1', manifestVersion=1, mode='full', badFiles=false, invalidJSON=false, privateManifest=false;
let now=Date.now();
class Clock extends Date { static now(){ return now; } }
const metadata=()=>({schema_version:2,version:manifestVersion,version_name:`${manifestVersion}.0.0`,offline:{mode,limitations:mode==='partial'?['API benötigt Internet']:[]},files:badFiles?['../other/app.js']:['app.js','style.css']});
const requests=[];
let archive = null;
// Standard ZIP fixture with stored or raw-deflated entries.
function zipFixture(files, method = 8) {
  const chunks = [], central = [];
  let offset = 0;
  for (const [name, value] of Object.entries(files)) {
    const raw = Buffer.from(value), filename = Buffer.from(name);
    const packed = method === 8 ? deflateRawSync(raw) : raw;
    let crc = 0xffffffff;
    for (const b of raw) { crc ^= b; for (let j=0;j<8;j++) crc=(crc>>>1)^((crc&1)?0xedb88320:0); }
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = Buffer.alloc(30), entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20,4); local.writeUInt16LE(method,8);
    local.writeUInt32LE(crc,14); local.writeUInt32LE(packed.length,18); local.writeUInt32LE(raw.length,22); local.writeUInt16LE(filename.length,26);
    entry.writeUInt32LE(0x02014b50); entry.writeUInt16LE(20,4); entry.writeUInt16LE(20,6); entry.writeUInt16LE(method,10);
    entry.writeUInt32LE(crc,16); entry.writeUInt32LE(packed.length,20); entry.writeUInt32LE(raw.length,24); entry.writeUInt16LE(filename.length,28); entry.writeUInt32LE(offset,42);
    chunks.push(local,filename,packed); central.push(entry,filename); offset += local.length+filename.length+packed.length;
  }
  const dir=Buffer.concat(central), end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(central.length/2,8); end.writeUInt16LE(central.length/2,10); end.writeUInt32LE(dir.length,12); end.writeUInt32LE(offset,16);
  return Buffer.concat([...chunks,dir,end]);
}
async function fetchMock(req,options){
  const href=key(req); requests.push({href,options});
  if(offline) throw Error('offline');
  if(blocked.has(href)) return new Response('missing',{status:404});
  const file=new URL(href).pathname;
  if(file.endsWith('/offline.zip')) return archive ? new Response(archive,{headers:{'Content-Type':'application/zip'}}) : new Response('missing',{status:404});
  if(file.endsWith('boiler-room.json')) return new Response(invalidJSON?'invalid JSON':JSON.stringify(metadata()),{headers:{'Content-Type':'application/json','Cache-Control':privateManifest?'private, no-store':'no-cache'}});
  if(file.endsWith('repos.js') || file.endsWith('.ttf')) return new Response('missing',{status:404});
  return new Response(`${version}:${file}`,{headers:{'Content-Type':file.endsWith('.html')||file.endsWith('/')?'text/html':'text/plain'}});
}
const self={registration:{scope},clients:{async claim(){},async matchAll(){return [];}},addEventListener(type,handler){handlers[type]=handler;}};
function startWorker(){
  const context=vm.createContext({URL,Request,Response,TextDecoder,DecompressionStream,Date:Clock,caches,fetch:fetchMock,self,console,importScripts(file){vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);}});
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),context);
}
startWorker();
const M=self.BoilerRoomOfflineModel;
const prefix=M.prefix(scope);
const DAY=24*60*60*1000, WEEK=7*DAY;
function life(type){let wait;handlers[type]({waitUntil(p){wait=p;}});return wait;}
function message(action,payload={},source=scope+'offline.html'){
  let response, wait; const progress=[];
  handlers.message({source:{url:source},data:{protocol:'boiler-room-offline-v1',action,...payload},ports:[{postMessage(msg){if(msg.progress)progress.push(msg.progress);else response=msg;}}],waitUntil(p){wait=p;}});
  return Promise.resolve(wait).then(()=>({response,progress}));
}
async function eventFetch(href,{mode='cors',destination='',method='GET',headers=new Headers()}={}){
  let promise;
  handlers.fetch({request:{url:href,mode,destination,method,headers},respondWith(p){promise=p;}});
  return promise ? await promise : undefined;
}
const base={label:'Demo',boiler_room_pwa:true,url:'workspace/apps/demo/index.html'};
const sibling={label:'Sibling',boiler_room_pwa:true,url:'https://example.test/OtherApp'};
(async()=>{
  const loc=M.locate(base,scope); assert.equal(loc.kind,'candidate');
  assert.equal(loc.manifest,scope+'apps/demo/boiler-room.json');
  assert.equal(M.locate({label:'remote',boiler_room_pwa:true,url:'https://outside.test'},scope).kind,'candidate');
  assert.equal(M.locate({label:'info',boiler_room_pwa:true},scope).kind,'info');
  assert.equal(M.locate({...base,url:'https://example.test/OtherApp/app.html?x=1#top'},scope).manifest,'https://example.test/OtherApp/boiler-room.json');
  assert.equal(M.locate({...base,url:'https://example.test/OtherApp'},scope).manifest,'https://example.test/OtherApp/boiler-room.json');
  assert.equal(M.describe({...base,offline:{entry:'ignored'}},scope).kind,'candidate');
  assert.equal(M.describe(base,scope,{...metadata(),files:['../other/app.js']}).kind,'unsupported');
  assert.equal(M.describe(base,scope,{...metadata(),schema_version:1}).kind,'unsupported');
  assert.equal(M.describe(base,scope,{...metadata(),offline:{mode:'none',limitations:[]}}).kind,'unsupported');
  const partial=M.describe(base,scope,{...metadata(),offline:{mode:'partial',limitations:['API']}});
  assert.equal(partial.pkg.mode,'partial'); assert.equal(partial.pkg.limitations[0],'API');
  await caches.open(prefix+'shell-v50'); await caches.open('other-app-cache');
  await life('install'); await life('activate');
  assert.equal((await message('workerVersion')).response.result.version,'v67');
  assert.equal((await message('workerVersion',{},scope+'apps/demo/index.html')).response,undefined);
  assert((await caches.keys()).includes(prefix+'shell-v67')); assert(!(await caches.keys()).includes(prefix+'shell-v50')); assert((await caches.keys()).includes('other-app-cache'));
  offline=true;
  assert((await eventFetch(scope+'../js/toast.js')).ok);
  assert((await eventFetch(scope+'../css/toast.css')).ok);
  assert((await eventFetch(scope+'offline.html?workspace=group:demo',{mode:'navigate',destination:'document'})).ok);
  assert((await eventFetch(scope+'index.html?group=demo',{mode:'navigate',destination:'document'})).ok);
  assert.equal(await eventFetch('https://outside.test/app/',{mode:'navigate',destination:'iframe'}),undefined);
  assert.equal(await eventFetch(scope+'../index.html',{mode:'navigate',destination:'document'}),undefined);
  const manifestRequests = (href = loc.manifest) => requests.filter(r => r.href === href).length;
  const before = manifestRequests();
  assert.equal((await message('discover',{repo:base,cacheOnly:true})).response.result.kind,'candidate');
  assert.equal(manifestRequests(),before);
  offline=false;
  blocked.add(loc.manifest);
  const missingManifest = (await message('discover',{repo:base})).response.result;
  assert.equal(missingManifest.kind,'unsupported'); assert.equal(missingManifest.checkedAt,now);
  blocked.clear();
  // Negative results are cached just like installed apps, across multiple requests.
  assert.equal((await message('discover',{repo:base})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(),before+1);
  assert.equal((await message('discover',{repo:base,cacheOnly:true})).response.result.kind,'unsupported');
  now += DAY;
  assert.equal((await message('discover',{repo:base})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(),before+1);
  now += WEEK-DAY-1;
  assert.equal((await message('discover',{repo:base})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(),before+1);
  now++;
  const simultaneous = await Promise.all(Array.from({length:6},()=>message('discover',{repo:base})));
  const desc=simultaneous[0].response.result; assert.equal(desc.kind,'package');
  assert(simultaneous.every(x=>x.response.result.checkedAt===now));
  assert.equal(manifestRequests(),before+2);
  // The persisted status can be read directly after reload / worker restart.
  const persisted = await (await caches.open(M.versionCheckCache(scope))).match(M.versionCheckKey(loc,scope));
  assert.equal((await persisted.json()).pkg.version,'1');
  startWorker(); // New global state; only CacheStorage survives.
  assert.equal(M.status(desc,null),'missing');
  assert.equal((await message('discover',{repo:base})).response.result.kind,'package');
  assert.equal(manifestRequests(),before+2);
  const changedURL={...base,url:'workspace/apps/changed/index.html'};
  const changedLoc=M.locate(changedURL,scope);
  assert.equal((await message('discover',{repo:changedURL})).response.result.pkg.entry,changedLoc.entry);
  assert.equal(manifestRequests(changedLoc.manifest),1);
  const disabled={label:'Disabled',boiler_room_pwa:true,url:'workspace/apps/disabled/index.html'};
  const disabledLoc=M.locate(disabled,scope);
  mode='none';
  assert.equal((await message('discover',{repo:disabled})).response.result.kind,'unsupported');
  mode='full';
  assert.equal((await message('discover',{repo:disabled})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(disabledLoc.manifest),1);
  assert.equal((await message('discover',{repo:disabled,force:true})).response.result.kind,'package');
  assert.equal(manifestRequests(disabledLoc.manifest),2);
  // A manual check resets the uninstalled interval, including prior negative results.
  now += 3*DAY;
  const manualUninstalled = (await message('discover',{repo:disabled,force:true})).response.result;
  assert.equal(manualUninstalled.checkedAt,now);
  assert.equal(manifestRequests(disabledLoc.manifest),3);
  now += WEEK-1;
  assert.equal((await message('discover',{repo:disabled})).response.result.checkedAt,manualUninstalled.checkedAt);
  assert.equal(manifestRequests(disabledLoc.manifest),3);
  now++;
  assert.equal((await message('discover',{repo:disabled})).response.result.checkedAt,now);
  assert.equal(manifestRequests(disabledLoc.manifest),4);
  const invalid={label:'Invalid',boiler_room_pwa:true,url:'workspace/apps/invalid/index.html'};
  const invalidLoc=M.locate(invalid,scope);
  invalidJSON=true;
  assert.equal((await message('discover',{repo:invalid})).response.result.kind,'unsupported');
  invalidJSON=false;
  assert.equal((await message('discover',{repo:invalid})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(invalidLoc.manifest),1);
  privateManifest=true;
  assert.equal((await message('discover',{repo:invalid,force:true})).response.result.kind,'unsupported');
  privateManifest=false;
  assert.equal((await message('discover',{repo:invalid})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(invalidLoc.manifest),2);
  const unreachable={label:'Unreachable',boiler_room_pwa:true,url:'workspace/apps/unreachable/index.html'};
  const unreachableLoc=M.locate(unreachable,scope);
  offline=true;
  assert.equal((await message('discover',{repo:unreachable})).response.result.kind,'unknown');
  offline=false;
  assert.equal((await message('discover',{repo:unreachable})).response.result.kind,'unknown');
  assert.equal(manifestRequests(unreachableLoc.manifest),1);
  assert.equal((await message('discover',{repo:unreachable,force:true})).response.result.kind,'package');
  assert.equal(manifestRequests(unreachableLoc.manifest),2);
  const pkg=desc.pkg; assert.equal(pkg.entry,scope+'apps/demo/index.html'); assert.equal(pkg.files.length,4);
  const installed=await message('install',{repo:base}); assert(installed.response.ok); assert.equal(installed.progress.at(-1).done,4);
  assert.equal(M.status(desc,installed.response.result),'ready');
  let list=(await message('list')).response.result; assert.equal(list.length,1); assert(list[0].complete);
  assert(requests.filter(r=>pkg.files.includes(r.href)).every(r=>r.options.credentials==='omit' && r.options.redirect==='error'));
  offline=true;
  assert.equal(M.status(M.locate(base,scope),list[0]),'saved');
  assert.equal(M.status(M.locate({...base,url:'workspace/apps/new/index.html'},scope),list[0]),'unknown');
  assert.match(await (await eventFetch(pkg.entry,{mode:'navigate',destination:'iframe'})).text(),/^v1:/);
  assert.match(await (await eventFetch(scope+'apps/demo/app.js')).text(),/^v1:/);
  assert.equal((await (await eventFetch(pkg.manifest)).json()).version,1);
  assert.equal(await eventFetch(pkg.entry,{headers:new Headers({Range:'bytes=0-1'})}),undefined);
  await assert.rejects(()=>eventFetch(scope+'apps/demo/undeclared.json'),/offline/);
  offline=false; manifestVersion=2;
  const beforeUpdate=manifestRequests();
  assert.equal(M.status((await message('discover',{repo:base})).response.result,list[0]),'ready');
  assert.equal(manifestRequests(),beforeUpdate);
  const newDesc=(await message('discover',{repo:base,force:true})).response.result;
  assert.equal(M.status(newDesc,list[0]),'update');
  assert.equal(M.statusLabel('update',newDesc),'Version 2.0.0 verfügbar');
  assert.equal(M.statusLabel('update',{pkg:{version:'2',versionName:''}}),'Version 2 verfügbar');
  assert.equal(manifestRequests(),beforeUpdate+1);
  now += DAY/2;
  const manualInstalled = (await message('discover',{repo:base,force:true})).response.result;
  assert.equal(manualInstalled.checkedAt,now);
  assert.equal(manifestRequests(),beforeUpdate+2);
  now += DAY-1;
  assert.equal((await message('discover',{repo:base})).response.result.checkedAt,manualInstalled.checkedAt);
  assert.equal(manifestRequests(),beforeUpdate+2);
  now++;
  assert.equal((await message('discover',{repo:base})).response.result.checkedAt,now);
  assert.equal(manifestRequests(),beforeUpdate+3);
  offline=true;
  now+=DAY;
  assert.equal(M.status((await message('discover',{repo:base,cacheOnly:true})).response.result,list[0]),'update');
  assert.equal(manifestRequests(),beforeUpdate+3);
  offline=false;
  blocked.add(scope+'apps/demo/style.css'); version='v2';
  const failed=await message('install',{repo:base}); assert.equal(failed.response.ok,false);
  list=(await message('list')).response.result; assert.equal(list[0].version,'1'); assert(list[0].complete);
  assert.match(await (await eventFetch(pkg.entry)).text(),/^v1:/);
  blocked.clear();
  assert((await message('install',{repo:base})).response.ok);
  list=(await message('list')).response.result; assert.equal(list[0].version,'2'); assert.equal(M.status(newDesc,list[0]),'ready');
  const afterInstall=manifestRequests();
  assert.equal(M.status((await message('discover',{repo:base})).response.result,list[0]),'ready');
  assert.equal(manifestRequests(),afterInstall);
  assert.match(await (await eventFetch(pkg.entry)).text(),/^v2:/);
  const conflicting=await message('install',{repo:{...base,label:'Another'}}); assert.equal(conflicting.response.ok,false);
  await (await caches.open(list[0].cache)).delete(scope+'apps/demo/app.js');
  list=(await message('list')).response.result; assert.equal(M.status(newDesc,list[0]),'incomplete');
  assert((await message('install',{repo:base})).response.ok);
  assert((await message('list')).response.result[0].complete);
  badFiles=true; assert.equal((await message('install',{repo:base})).response.ok,false); badFiles=false;
  mode='none'; assert.equal((await message('install',{repo:base})).response.ok,false); mode='partial';
  const mirrored=(await message('install',{repo:sibling})).response; assert(mirrored.ok); const remote=mirrored.result;
  assert.equal(remote.entry,sibling.url); assert.equal(remote.canonicalEntry,sibling.url+'/'); assert(remote.launchEntry.startsWith(scope+'offline-apps/'));
  assert.equal(remote.mode,'partial'); assert.equal(remote.limitations[0],'API benötigt Internet');
  offline=true;
  assert.match(await (await eventFetch(remote.launchEntry,{mode:'navigate',destination:'iframe'})).text(),/OtherApp\/$/);
  assert.match(await (await eventFetch(remote.mirror+'app.js')).text(),/OtherApp\/app.js$/);
  assert.equal((await eventFetch(remote.mirror+'undeclared.json')).status,404);
  const denied=await message('remove',{id:'Demo'},scope+'apps/demo/index.html');assert.equal(denied.response,undefined);
  assert((await message('remove',{id:'Demo'})).response.ok);
  assert((await message('remove',{id:'Sibling'})).response.ok);
  // A removed app uses the weekly interval from the last check, not the daily one.
  const beforeRemoved = manifestRequests();
  offline=false;
  now += DAY;
  assert.equal((await message('discover',{repo:base})).response.result.kind,'unsupported');
  assert.equal(manifestRequests(),beforeRemoved);
  now += WEEK-DAY;
  assert.equal((await message('discover',{repo:base})).response.result.kind,'package');
  assert.equal(manifestRequests(),beforeRemoved+1);
  offline=true;
  assert.equal((await message('list')).response.result.length,0);
  await assert.rejects(()=>eventFetch(pkg.entry,{mode:'navigate',destination:'iframe'}),/offline/);
  assert.equal((await eventFetch(remote.launchEntry)).status,404);
  assert((await caches.keys()).includes('other-app-cache'));
  // ZIP-first: one manifest and one archive request, no individual assets.
  offline=false; mode='full'; manifestVersion=3;
  const files={'boiler-room.json':JSON.stringify(metadata()),'index.html':'<html>ZIP</html>','app.js':'const zipped = true;','style.css':'body { color: red; }'};
  const zipURL=scope+'apps/demo/offline.zip';
  for (const method of [0,8]) {
    archive=zipFixture({...files,'extra.txt':'not declared'},method);
    const start=requests.length;
    const result=await message('install',{repo:base});
    assert(result.response.ok); assert.equal(result.progress.at(-1).done,4);
    assert.equal(result.response.result.downloadMethod,'zip');
    assert.equal(result.response.result.fallbackReason,null);
    assert.deepEqual([...new Set(result.progress.map(p=>p.phase))],['manifest','zip-download','zip-validate','zip-save']);
    assert.equal(result.progress.find(p=>p.phase==='zip-download').zipURL,zipURL);
    assert.deepEqual(requests.slice(start).map(r=>r.href),[loc.manifest,zipURL]);
    offline=true;
    assert.equal(await (await eventFetch(pkg.entry)).text(),files['index.html']);
    assert.match((await eventFetch(pkg.entry)).headers.get('Content-Type'),/text\/html/);
    assert.match((await eventFetch(scope+'apps/demo/app.js')).headers.get('Content-Type'),/javascript/);
    assert.match((await eventFetch(scope+'apps/demo/style.css')).headers.get('Content-Type'),/text\/css/);
    await assert.rejects(()=>eventFetch(scope+'apps/demo/extra.txt'),/offline/);
    offline=false;
  }
  const corrupt=zipFixture(files,0); corrupt[30+'boiler-room.json'.length]^=1;
  for (const [invalid,reason] of [[null,/HTTP 404/],[Buffer.from('<html>404</html>'),/Endverzeichnis/],[corrupt,/Prüfsumme/],[zipFixture({...files,'boiler-room.json':JSON.stringify({...metadata(),version:2})}),/Live-Manifest/],[zipFixture({'boiler-room.json':files['boiler-room.json'],'index.html':files['index.html']}),/Datei fehlt im ZIP: app.js/],[zipFixture({...files,'../escape.js':'x'}),/Unsicherer/]]) {
    archive=invalid;
    const start=requests.length;
    const result=await message('install',{repo:base});
    assert(result.response.ok);
    assert.equal(result.response.result.downloadMethod,'individual');
    assert.match(result.response.result.fallbackReason,reason);
    assert.match(result.progress.find(p=>p.phase==='individual-download').fallbackReason,reason);
    assert.deepEqual(requests.slice(start).map(r=>r.href),[loc.manifest,zipURL,...pkg.files.filter(f=>f!==loc.manifest)]);
  }
  // Mirrored directory URL maps to index.html in the archive.
  archive=zipFixture(files);
  const start=requests.length;
  const zippedMirror=(await message('install',{repo:sibling})).response;
  assert(zippedMirror.ok);
  assert.deepEqual(requests.slice(start).map(r=>r.href),[remote.manifest,remote.directory+'offline.zip']);
  const explicit={label:'Explicit',boiler_room_pwa:true,url:'https://example.test/REPO/index.html'};
  const explicitStart=requests.length;
  const explicitResult=await message('install',{repo:explicit});
  assert(explicitResult.response.ok);
  assert.deepEqual(requests.slice(explicitStart).map(r=>r.href),['https://example.test/REPO/boiler-room.json','https://example.test/REPO/offline.zip']);
  offline=true;
  assert.equal(await (await eventFetch(zippedMirror.result.launchEntry)).text(),files['index.html']);
  // v53: assigning a stable ID keeps old label-keyed offline files visible,
  // and an explicit update migrates the index atomically to the new key.
  const stable = {...explicit, id:'stable-explicit'};
  const oldRecords = (await message('list')).response.result;
  assert.equal(M.locate(stable,scope).id,'stable-explicit');
  assert.equal(M.recordMap(oldRecords,[stable],scope).get('stable-explicit').id,'Explicit');
  offline=false;
  const migrated=(await message('install',{repo:stable})).response;
  assert(migrated.ok); assert.equal(migrated.result.id,'stable-explicit');
  const renamed={...stable,label:'New display name'};
  const renamedRecord=M.recordMap((await message('list')).response.result,[renamed],scope).get('stable-explicit');
  assert.equal(renamedRecord.id,'stable-explicit');
  assert(!(await message('list')).response.result.some(record=>record.id==='Explicit'));
  assert.equal((await message('discover',{repo:renamed})).response.result.pkg.id,'stable-explicit');
  assert((await message('remove',{id:'stable-explicit'})).response.ok);
  // External repositories: opt-in gates ALL manifest reads, even forced checks and installs.
  const external={id:'external-demo',label:'External',url:'https://owner.github.io/REPO/index.html',custom:true,boiler_room_pwa:true};
  const externalLoc=M.locate(external,scope);
  assert.equal(externalLoc.external,true);
  assert.equal(externalLoc.manifest,'https://owner.github.io/REPO/boiler-room.json');
  const disabledStart=requests.length;
  for (const value of [false,undefined,'true',1]) {
    const notAllowed={...external,boiler_room_pwa:value};
    assert.equal((await message('discover',{repo:notAllowed,force:true})).response.result.kind,'unsupported');
    assert.equal((await message('install',{repo:notAllowed})).response.ok,false);
  }
  assert.equal(requests.length,disabledStart);
  const externalStart=requests.length;
  const externalResult=await message('install',{repo:external});
  assert(externalResult.response.ok); const externalRecord=externalResult.response.result;
  assert.equal(externalRecord.external,true); assert.equal(externalRecord.downloadMethod,'zip');
  assert.deepEqual(requests.slice(externalStart).map(r=>r.href),['https://owner.github.io/REPO/boiler-room.json','https://owner.github.io/REPO/offline.zip']);
  assert.equal(new URL(externalRecord.launchEntry).pathname,new URL(scope+'external-offline.html').pathname);
  assert.equal(new URL(externalRecord.launchEntry).searchParams.get('id'),external.id);
  assert.notEqual(M.describe({...external,url:'https://another.github.io/REPO/index.html'},scope,metadata()).pkg.mirror,externalRecord.mirror);
  assert.equal(M.describe(external,scope,{...metadata(),files:['https://another.github.io/REPO/app.js']}).kind,'unsupported');
  assert.equal(M.describe({...external,url:'https://owner.github.io/'},scope,metadata()).kind,'package');
  offline=true;
  assert((await eventFetch(externalRecord.launchEntry,{mode:'navigate',destination:'iframe'})).ok);
  assert((await eventFetch(scope+'external-offline.js')).ok);
  assert.equal((await eventFetch(externalRecord.mirror+'index.html',{mode:'navigate',destination:'iframe'})).status,403);
  assert.equal(await (await (await caches.open(externalRecord.cache)).match(externalRecord.canonicalEntry)).text(),files['index.html']);
  offline=false; archive=null;
  const fallbackStart=requests.length;
  const externalFallback=await message('install',{repo:external});
  assert(externalFallback.response.ok); assert.equal(externalFallback.response.result.downloadMethod,'individual');
  assert.match(externalFallback.response.result.fallbackReason,/404/);
  assert(requests.slice(fallbackStart).some(r=>r.href==='https://owner.github.io/REPO/app.js'));
  console.log('OK: external flag gating, host-specific paths, ZIP and individual fallback, cached starter and no raw external mirror execution.');
  console.log('OK: stable repo ID, label-keyed legacy record migration, renamed label, removal.');
  console.log('OK: ZIP stored/deflate, MIME types, missing/stale/corrupt/incomplete/unsafe ZIP fallback, no undeclared files, directory mirror.');
  console.log('OK: daily installed / weekly uninstalled checks, manual interval reset, offline cache, concurrent requests, schema 2 discovery, missing/unreachable manifests, modes, lifecycle, direct/mirrored offline assets, atomic update, repair, removal, isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
