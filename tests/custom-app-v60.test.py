"""Real Chromium dialog with simulated metadata HTTP, redirects and CORS.
Run: python tests/custom-app-v60.test.py (Playwright and Chromium required).
"""
from pathlib import Path
import os
import re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT / 'workspace'
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', (WS/'index.html').read_text(), flags=re.S)
origin = 'https://apps.example.test'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844})
    errors = []; page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*', lambda route: route.abort())
    page.set_content(html)
    page.evaluate(r'''() => {
      window.BoilerRoom={workspaceCustom:{selectedGroup:()=>'',resolveURL:v=>v||'',added(){},edited(){}},storage:{addCustomApp:v=>{window.app=v;return v}},toast:{showMessage(){}}};
      window.requests=[];
      window.fetch=async (href,options) => {
        const path=new URL(href).pathname; requests.push(path);
        const signal=options.signal;
        if(signal.aborted) throw new DOMException('Aborted','AbortError');
        const response=(body,kind='text/html',url=href,status=200)=>{
          const r=new Response(body,{status,headers:{'content-type':kind}});
          Object.defineProperty(r,'url',{value:url});return r;
        };
        const manifest=(icons,url=href)=>response(JSON.stringify({name:'App',icons}),'application/manifest+json',url);
        if(path==='/orbis/index.html') return response('<title>Orbis</title><meta property="og:image" content="/wrong-og.png"><link rel="apple-touch-icon" href="touch.png"><link rel="icon" href="./favicon.svg"><link rel="manifest" href="manifest.webmanifest">');
        if(path==='/redirect') return response('<title>Redirected</title><base href="/target/meta/"><link rel="manifest" href="manifest.webmanifest">','text/html',new URL('/target/index.html',href).href);
        if(path==='/target/meta/manifest.webmanifest') return manifest([{src:'javascript:alert(1)'},{src:'mask.svg',purpose:'maskable'},{src:'icons/app.svg',purpose:'any'}],new URL('/assets/manifest.json',href).href);
        if(['/manifest-only/index.html','/manifest-only'].includes(path)||path.startsWith('/blocked')) throw new TypeError('CORS');
        if(path==='/manifest-only/manifest.json') return manifest([{src:'./img/app.svg'}]);
        if(path==='/webmanifest-only/manifest.webmanifest') return manifest([{src:'icons/app.svg'}]);
        if(path.startsWith('/no-icon')) {
          if(/\.(json|webmanifest)$/.test(path)) return manifest([{src:''},{src:'data:image/png;base64,AA'}]);
          return response('<title>No icon</title><meta property="og:image" content="/wrong-og.png"><link rel="icon" href="">');
        }
        if(path==='/base/index.html') return response('<title>Base</title><base href="/elsewhere/"><link rel="ICON" href="../icons/base.svg">');
        if(['/slow/index.html','/slow-manual/index.html'].includes(path)) {
          await new Promise((resolve,reject)=>{const timer=setTimeout(resolve,path==='/slow/index.html'?600:350);signal.addEventListener('abort',()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'));},{once:true});});
          return response('<title>Slow</title><link rel="icon" href="auto.svg">');
        }
        return response('Not found','text/plain',href,404);
      };
    }''')
    page.add_style_tag(content=(WS/'workspace.css').read_text())
    page.add_script_tag(content=(WS/'custom-app.js').read_text())
    url = page.locator('#customAppUrl'); image = page.locator('#customAppImageUrl')
    status = page.locator('#customAppStatus'); label = page.locator('#customAppLabel')
    page.locator('#addCustomApp').click()
    def detect(path):
        url.fill(origin+path); url.press('Tab')
    def found(path,name=None):
        expect(status).to_contain_text('Icon aus HTML oder App-Manifest ermittelt')
        expect(image).to_have_value(origin+path)
        if name: expect(label).to_have_value(name)
    detect('/orbis'); found('/orbis/favicon.svg','Orbis')
    assert page.evaluate('requests.includes("/orbis/index.html") && !requests.includes("/orbis")')
    detect('/redirect'); found('/assets/icons/app.svg','Redirected')
    assert page.evaluate('requests.includes("/target/meta/manifest.webmanifest")')
    detect('/manifest-only'); found('/manifest-only/img/app.svg','apps.example.test')
    assert page.evaluate('requests.includes("/manifest-only/manifest.webmanifest") && requests.includes("/manifest-only/manifest.json")')
    detect('/webmanifest-only'); found('/webmanifest-only/icons/app.svg','apps.example.test')
    detect('/base/index.html'); found('/icons/base.svg','Base')
    detect('/no-icon/'); expect(status).to_contain_text('Keine lesbare Icon-Angabe'); expect(image).to_have_value('')
    expect(label).to_have_value('No icon')
    detect('/blocked'); expect(status).to_contain_text('CORS'); expect(image).to_have_value('')
    expect(label).to_have_value('apps.example.test')
    # Stale and manual input protection, including simulated abortable fetches.
    detect('/slow'); expect(status).to_contain_text('werden ermittelt')
    detect('/orbis'); found('/orbis/favicon.svg','Orbis')
    page.wait_for_timeout(700); expect(image).to_have_value(origin+'/orbis/favicon.svg')
    detect('/slow-manual'); image.fill(origin+'/manual.svg')
    expect(status).to_contain_text('Icon aus HTML oder App-Manifest ermittelt')
    expect(image).to_have_value(origin+'/manual.svg')
    detect('/blocked'); expect(status).to_contain_text('CORS'); expect(image).to_have_value(origin+'/manual.svg')
    page.locator('#customAppImageClear').click(); expect(image).to_have_value('')
    page.locator('#customAppSave').click(); expect(page.locator('#customAppDialog')).not_to_be_visible()
    assert 'img' not in page.evaluate('window.app')
    page.locator('#addCustomApp').click(); detect('/orbis'); found('/orbis/favicon.svg','Orbis')
    page.locator('#customAppSave').click(); expect(page.locator('#customAppDialog')).not_to_be_visible()
    assert page.evaluate('window.app.img')==origin+'/orbis/favicon.svg'
    assert not any(path in page.evaluate('requests') for path in ['/favicon.ico','/wrong-og.png','/orbis/touch.png','/assets/mask.svg'])
    assert not errors, errors
    browser.close()
print('OK: Chromium app index, HTML icon, base, redirects, manifest JSON, scoped fallback, simulated CORS, no guessed icon, manual input and stale request.')
