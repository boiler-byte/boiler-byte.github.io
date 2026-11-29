/* Simulated lifecycle and MessageChannel test for the actual status client. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {MessageChannel} = require('node:worker_threads');
class Target {
  constructor(){this.events={};}
  addEventListener(name,fn){(this.events[name] ||= []).push(fn);}
  emit(name){for(const fn of this.events[name] || [])fn();}
}
class Worker extends Target {
  constructor(version,state){super();this.version=version;this.state=state;}
  postMessage(msg,[port]){
    assert.equal(msg.action,'workerVersion');
    port.postMessage(this.version ? {ok:true,result:{version:this.version}} : {ok:false,error:'Unbekannter Offline-Vorgang.'});
    port.close();
  }
}
const scope='https://example.test/platform/workspace/';
const a=new Worker('v52','activated'), b=new Worker('v53','installing');
const reg=Object.assign(new Target(),{scope,active:a,waiting:null,installing:null});
const sw=Object.assign(new Target(),{controller:a,register:async()=>reg});
const elements={workerVersion:{textContent:''},workerUpdateNotice:{textContent:'',hidden:true}};
const document=Object.assign(new Target(),{currentScript:{src:scope+'offline-client.js'},getElementById:id=>elements[id],visibilityState:'visible'});
const window=Object.assign(new Target(),{isSecureContext:true,caches:{},BoilerRoomOfflineModel:{}});
const context=vm.createContext({window,document,navigator:{serviceWorker:sw},URL,MessageChannel,setTimeout,clearTimeout,console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../workspace/offline-client.js'),'utf8'),context);
const flush=()=>new Promise(r=>setTimeout(r,30));
(async()=>{
  await flush(); assert.equal(elements.workerVersion.textContent,'Aktiver Service Worker: v52');assert(elements.workerUpdateNotice.hidden);
  reg.installing=b;reg.emit('updatefound');await flush();assert.match(elements.workerUpdateNotice.textContent,/wird installiert/);
  b.state='installed';reg.installing=null;reg.waiting=b;b.emit('statechange');await flush();
  assert.match(elements.workerUpdateNotice.textContent,/wartet auf Aktivierung/);assert.equal(elements.workerVersion.textContent,'Aktiver Service Worker: v52');
  reg.waiting=null;reg.active=b;b.state='activated';sw.controller=b;sw.emit('controllerchange');await flush();
  assert.equal(elements.workerVersion.textContent,'Aktiver Service Worker: v53');assert(elements.workerUpdateNotice.hidden);
  reg.active=new Worker(null,'activated');sw.controller=reg.active;sw.emit('controllerchange');await flush();assert.match(elements.workerVersion.textContent,/älterer Worker ohne Versionskennung/);
  const label=window.BoilerRoom.offline.progressLabel;
  assert.match(label({phase:'zip-download',done:0,total:3}),/ZIP-Paket wird geladen/);
  assert.match(label({phase:'individual-download',done:2,total:3}),/Einzeldateien werden geladen.*2\/3/);
  assert.match(label({phase:'manifest',done:0,total:0}),/Manifest wird geprüft/);
  console.log('OK: worker version from reply, installing/waiting/active state, legacy version unknown and phase labels.');
})().catch(e=>{console.error(e);process.exitCode=1;});
