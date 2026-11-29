"""Chromium offline starter DOM test with simulated CacheStorage, no HTTP server."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os, re, json
ROOT=Path(__file__).resolve().parents[1]
WS=ROOT/'workspace'
html=re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>','',(WS/'external-offline.html').read_text(),flags=re.S)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(); page.route('**/*',lambda r:r.abort())
    page.set_content(html)
    page.add_script_tag(content=(WS/'external-offline.css').read_text())
    page.evaluate('''() => {
      const scope='https://workspace.example/project/workspace/', dir='https://owner.github.io/REPO/', id='external-demo';
      const records={};const files={};
      files[dir+'index.html']=['text/html',`<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body><h1 id="title">External demo</h1><img id="img" src="icon.svg"><p id="result">Pending</p><script src="app.js"></script></body></html>`];
      files[dir+'style.css']=['text/css','@import "nested.css"; #title { color: rgb(20, 40, 60); background-image: url(icon.svg) }'];
      files[dir+'nested.css']=['text/css','body { background-color: rgb(11, 22, 33) }'];
      files[dir+'icon.svg']=['image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="red"/></svg>'];
      files[dir+'app.js']=['text/javascript',`(async()=>{let isolated=false;try{parent.document.body}catch(e){isolated=true}let noStorage=false;try{localStorage.setItem('unsafe','x')}catch(e){noStorage=true}const text=await(await fetch('payload.json')).json();document.getElementById('result').textContent=isolated&&noStorage&&text.ok?'Offline, isolated':'FAIL';})()`];
      files[dir+'payload.json']=['application/json','{"ok":true}'];
      files[dir+'boiler-room.json']=['application/json','{}'];
      const prefix='boiler-room-workspace:'+scope+':';
      records[id]={id,entry:dir+'index.html',canonicalEntry:dir+'index.html',directory:dir,files:Object.keys(files),cache:prefix+'offline-app-v1:abc',external:true};
      const indexName=prefix+'offline-index-v1';
      Object.defineProperty(window,'caches',{value:{keys:async()=>[indexName,records[id].cache],open:async name=>({match:async file=>name===indexName?new Response(JSON.stringify(records)):files[file]?new Response(files[file][1],{headers:{'Content-Type':files[file][0]}}):undefined})}});
      window.fakeLocation={href:scope+'external-offline.html?id='+id+'&entry='+encodeURIComponent(dir+'index.html'),search:'?id='+id+'&entry='+encodeURIComponent(dir+'index.html')};
    }''')
    page.add_script_tag(content=(WS/'offline-model.js').read_text())
    page.evaluate('source=>{const location=window.fakeLocation;eval(source)}',(WS/'external-offline.js').read_text())
    expect(page.locator('#externalOfflineFrame')).to_be_visible(timeout=10000)
    frame=page.frame_locator('#externalOfflineFrame')
    expect(frame.locator('#result')).to_have_text('Offline, isolated')
    expect(frame.locator('#title')).to_have_css('color','rgb(20, 40, 60)')
    expect(frame.locator('body')).to_have_css('background-color','rgb(11, 22, 33)')
    assert frame.locator('#img').evaluate('(img)=>img.complete&&img.naturalWidth===16')
    assert page.locator('#externalOfflineFrame').get_attribute('sandbox')=='allow-scripts'
    browser.close()
print('OK: external offline starter renders HTML, JS, CSS, nested CSS, SVG and cached JSON in isolated sandbox without network.')
