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
        def check(ids):
            assert page.evaluate('saved().workspaceRecentApps')==ids
            expect(recent).to_have_count(len(ids))
            assert recent.evaluate_all('(items)=>items.map(e=>e.dataset.label)')==ids
            expect(page.locator('#homeTitle')).to_have_text('Zuletzt verwendet')
            expect(page.locator('#homeView')).to_be_visible()
            expect(page.locator('#frames iframe')).to_have_count(0)
            assert page.evaluate('launches.length')==0
            assert page.evaluate('saved().workspace.app') is None
        def fill(name):
            page.locator('#addCustomApp').click()
            page.locator('#customAppUrl').fill('https://example.org/'+name+'/index.html')
            page.locator('#customAppUrl').press('Tab')
            page.locator('#customAppLabel').fill(name)
        def save():
            page.locator('#customAppSave').click();expect(dialog).to_be_hidden()
            return page.evaluate('saved().customApps.at(-1).id')
        if not old: expect(page.locator('#homeRecentSection')).to_be_hidden()
        fill('First'); first=save();check([first,*old])
        page.locator('#workspaceSelect').select_option('group:tools')
        fill('Second');page.locator('#customAppIframe').uncheck();second=save();check([second,first,*old])
        assert page.evaluate('saved().customApps.at(-1).groups')==['tools']
        assert page.evaluate('saved().favoriteOrder')==['a','b',first,second]
        # Cancelled or failed saves must not alter any stored state.
        fill('Cancel');before=page.evaluate('saved()');page.locator('#customAppCancel').click();expect(dialog).to_be_hidden();assert page.evaluate('saved()')==before
        fill('Failure');page.evaluate('failWrite=true');page.locator('#customAppSave').click();expect(dialog).to_be_visible();expect(page.locator('#customAppError')).to_contain_text('konnte nicht gespeichert');assert page.evaluate('saved()')==before
        page.evaluate('failWrite=false');page.locator('#customAppCancel').click()
        # Editing changes neither recency nor identity; persisted data survives re-init.
        page.evaluate('(id)=>BoilerRoom.workspaceCustom.edit(id)',first)
        page.locator('#customAppLabel').fill('Edited First');page.locator('#customAppSave').click();expect(dialog).to_be_hidden()
        page.evaluate('BoilerRoom.storage.init();window.dispatchEvent(new StorageEvent("storage",{key:"boilerRoom"}))');check([second,first,*old])
        expect(recent.nth(1).locator('.app-name')).to_have_text('Edited First')
        assert not errors,errors
        page.close()
    browser.close()
print('OK: new custom app first in recents, empty/existing history, group, iframe/tab mode, no launch, edit/cancel/write failure, persisted order.')
