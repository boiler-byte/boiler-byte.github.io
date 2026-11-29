"""Chromium regression for newly added custom apps in recent usage.
Uses the real UI with simulated persistence and metadata transport.
"""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
WS = ROOT / 'workspace'
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', (WS/'index.html').read_text(), flags=re.S)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    for width, old in [(390, []), (1280, ['a','b'])]:
        page = browser.new_page(viewport={'width':width,'height':844}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda route: route.abort())
        page.set_content(html)
        page.add_style_tag(content=(WS/'workspace.css').read_text())
        page.evaluate('''old => {
          const values = {boilerRoom:JSON.stringify({favorites:['a','b'],favoriteOrder:['a','b'],workspaceRecentApps:old})};
          Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>{if(window.failWrite)throw Error('blocked');values[k]=v},removeItem:k=>delete values[k]}});
          window.saved=()=>JSON.parse(values.boilerRoom);
          window.originrepos=[{id:'a',label:'A',url:'https://example.org/a/',groups:['tools']},{id:'b',label:'B',url:'https://example.org/b/'}];
          window.originrepogroups={tools:{label:'Tools'}};
          window.launches=[];window.open=(...args)=>launches.push(args);
          window.BoilerRoom={offline:{recordMap:records=>new Map(records.map(r=>[r.id,r])),snapshot:async()=>[],localEntry:()=>null,describe:()=>({kind:'unsupported'}),supported:false},toast:{showFavorite(){},showMessage(){}}};
          window.fetch=async()=>new Response('<title>New</title>',{headers:{'content-type':'text/html'}});
        }''',old)
        for f in ['data.js','storage.js','favorites.js','search-relevance.js']:
            page.add_script_tag(content=(ROOT/'js'/f).read_text())
        page.evaluate('''source=>{const location={href:'https://example.test/project/workspace/index.html',search:''};const history={replaceState(){}};eval(source)}''',(WS/'workspace.js').read_text())
        page.add_script_tag(content=(WS/'custom-app.js').read_text())
        dialog=page.locator('#customAppDialog')
        recent=page.locator('#homeApps .app-item')
        page.locator('#addCustomApp').click()
        page.locator('#customAppKind').select_option('android')
        expect(page.locator('#customAppUrl')).to_be_hidden()
        expect(page.locator('#customAppAndroidPicker')).to_be_disabled()
        expect(page.locator('#customAppPwa')).to_be_hidden()
        page.locator('#customAppAndroidPackage').fill('bad;package')
        page.locator('#customAppSave').click()
        expect(page.locator('#customAppError')).to_contain_text('Paketnamen')
        page.locator('#customAppAndroidPackage').fill('com.example.app')
        page.locator('#customAppLabel').fill('Example Android')
        page.locator('#customAppSave').click()
        expect(dialog).to_be_hidden()
        app=page.evaluate('saved().customApps.at(-1)')
        assert app['androidPackage']=='com.example.app' and app['url']==''
        assert not app['boiler_room_pwa'] and not app['workspace_iframe']
        assert page.evaluate('saved().workspaceRecentApps[0]')==app['id']
        expect(recent.first.locator('.app-name')).to_have_text('Example Android')
        page.evaluate("window.BoilerRoomAndroid={pickApp:async()=>({packageName:'com.example.picked',label:'Picked'}),launchApp:pkg=>{launches.push(pkg);return true}}")
        page.locator('#addCustomApp').click()
        page.locator('#customAppKind').select_option('android')
        page.locator('#customAppAndroidPicker').click()
        expect(page.locator('#customAppAndroidPackage')).to_have_value('com.example.picked')
        page.locator('#customAppSave').click()
        expect(dialog).to_be_hidden()
        picked=page.evaluate('saved().customApps.at(-1)')
        recent.first.click()
        assert page.evaluate('launches')==['com.example.picked']
        expect(page.locator('#frames iframe')).to_have_count(0)
        page.evaluate('(id)=>BoilerRoom.workspaceCustom.edit(id)',app['id'])
        expect(page.locator('#customAppAndroidPackage')).to_have_value('com.example.app')
        page.locator('#customAppLabel').fill('Edited Android')
        page.locator('#customAppSave').click()
        expect(dialog).to_be_hidden()
        assert page.evaluate('(id)=>saved().customApps.find(a=>a.id===id).label',app['id'])=='Edited Android'
        page.evaluate('BoilerRoom.storage.init();window.dispatchEvent(new StorageEvent("storage",{key:"boilerRoom"}))')
        expect(recent.first.locator('.app-name')).to_have_text('Picked')
        assert not errors,errors
        page.close()
    browser.close()
print('OK: Android manual links, validation, simulated picker and launch, edit, persistence, no iframe.')
