"""Real Chromium: smartphone landscape toolbar, safe menu positioning and custom deletion.
Run: python tests/workspace-v61.test.py (Playwright and Chromium required).
External HTTP and persistence are simulated; all workspace DOM and CSS are real.
"""
from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
WS = ROOT / 'workspace'
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', (WS/'index.html').read_text(), flags=re.S)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':844,'height':390},has_touch=True,reduced_motion='reduce')
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda route: route.abort())
    page.set_content(html)
    page.add_style_tag(content=(WS/'workspace.css').read_text())
    page.add_style_tag(content=(ROOT/'css/toast.css').read_text())
    page.evaluate('''() => {
      const values = {boilerRoom:JSON.stringify({favorites:['local','repo','configured','active'],favoriteOrder:['local','repo','configured','active'],workspaceRecentApps:['local','configured','active','repo'],workspace:{selected:'favorites',lastApps:{favorites:'local','group:custom':'configured'}},customApps:[{id:'local',label:'Local App',url:'https://example.org/local/',groups:['custom']},{id:'active',label:'Active App',url:'https://example.org/active/'}]})};
      Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>{if(window.failWrite)throw Error('write blocked');values[k]=v},removeItem:k=>delete values[k]}});
      window.saved = () => JSON.parse(values.boilerRoom);
      window.originrepos = [{id:'repo',label:'Curated',url:'https://example.org/repo/'},{id:'configured',label:'Configured Custom',custom:true,url:'https://example.org/configured/',groups:['custom']}];
      window.originrepogroups={custom:{label:'Custom'}};
      window.messages=[];
      window.BoilerRoom={offline:{recordMap:records=>new Map(records.map(r=>[r.id,r])),snapshot:async()=>[],localEntry:()=>null,describe:()=>({kind:'unsupported'}),supported:false},toast:{showFavorite(){},showMessage(msg){messages.push(msg)}}};
    }''')
    for f in ['data.js','storage.js','favorites.js','search-relevance.js']:
        page.add_script_tag(content=(ROOT/'js'/f).read_text())
    page.evaluate('''source => { const location={href:'https://example.test/project/workspace/index.html',search:''}; const history={replaceState(){}}; eval(source); }''',(WS/'workspace.js').read_text())
    def rect(s): return page.locator(s).bounding_box()
    def geom(side,width,height):
        toolbar,stage=rect('.toolbar'),rect('#appStage')
        assert abs(toolbar['width']-59)<1,toolbar
        assert abs(toolbar['height']-height)<1,toolbar
        assert abs(stage['height']-height)<1,stage
        assert abs(stage['width']-(width-59))<1,stage
        assert abs(toolbar['x']-(0 if side=='left' else width-59))<1,(side,toolbar)
        assert abs(stage['x']-(59 if side=='left' else 0))<1,(side,stage)
        assert page.locator('.current-copy').evaluate('(e)=>getComputedStyle(e).writingMode')=='vertical-rl'
        assert rect('#currentApp')['height']>0
        home=rect('#homeApp'); assert abs(home['y']+home['height']/2-height/2)<1,home
        assert page.locator('#homeApp svg').evaluate('(e)=>getComputedStyle(e).transform')=='none'
        assert page.locator('#toolbarMenuToggle svg').evaluate('(e)=>getComputedStyle(e).transform')=='matrix(0, 1, -1, 0, 0, 0)'
    def open_menu(side):
        page.locator('#toolbarMenuToggle').click()
        menu=rect('#toolbarMenu'); toolbar=rect('.toolbar'); stage=rect('#appStage')
        assert menu['x']>=stage['x'] and menu['x']+menu['width']<=stage['x']+stage['width']+1,(side,menu,stage)
        assert menu['y']>=0 and menu['y']+menu['height']<=page.viewport_size['height']+1,menu
        expect(page.locator('#toolbarPositionToggle')).to_have_attribute('aria-label','Toolbar nach rechts verschieben' if side=='left' else 'Toolbar nach links verschieben')
    geom('left',844,390); open_menu('left')
    page.screenshot(path='/tmp/workspace-v61-landscape-left.png')
    page.locator('#toolbarPositionToggle').click(); geom('right',844,390); assert page.evaluate('saved().workspaceToolbarBottom')
    open_menu('right');page.locator('#toolbarMenuBackdrop').click(position={'x':20,'y':20});expect(page.locator('#toolbarMenu')).to_be_hidden()
    page.set_viewport_size({'width':390,'height':844})
    expect(page.locator('#toolbarPositionToggle')).to_have_attribute('aria-label','Toolbar nach oben verschieben')
    assert rect('.toolbar')['y']+rect('.toolbar')['height']==844
    page.set_viewport_size({'width':640,'height':360});expect(page.locator('#toolbarPositionToggle')).to_have_attribute('aria-label','Toolbar nach links verschieben');geom('right',640,360)
    open_menu('right');page.locator('#toolbarPositionToggle').click();geom('left',640,360)
    page.set_viewport_size({'width':932,'height':430});geom('left',932,430)
    page.set_viewport_size({'width':1280,'height':800});expect(page.locator('#toolbarPositionToggle')).to_have_attribute('aria-label','Toolbar nach unten verschieben');assert rect('.toolbar')['y']==0 and rect('.toolbar')['width']==1280
    page.set_viewport_size({'width':844,'height':390});geom('left',844,390)
    def card(id):return page.locator(f'#homeWorkspaceApps .app-card[data-label="{id}"]')
    def menu(id):
        c=card(id);c.locator('.app-item').click(button='right');c.locator('.app-edit-more').click();return c.locator('.app-context-menu')
    def removed(id):
        assert id not in page.evaluate('saved().favorites')
        assert id not in page.evaluate('saved().favoriteOrder')
        assert id not in page.evaluate('saved().workspaceRecentApps')
        assert id not in page.evaluate('Object.values(saved().workspace.lastApps)')
        assert id not in page.evaluate('saved().customApps.map(r=>r.id)')
        assert id not in page.evaluate('BoilerRoom.data.allRepos().map(BoilerRoom.data.repoId)')
    # Dismissing confirmation has no side effects.
    m=menu('local');expect(m.get_by_role('button',name='Entfernen',exact=True)).to_be_visible();expect(m.get_by_role('button',name='Favorit entfernen',exact=True)).to_have_count(0)
    initial=page.evaluate('saved()')
    def dismiss(d):
        assert 'Local App' in d.message and d.type=='confirm';d.dismiss()
    page.once('dialog',dismiss);m.get_by_role('button',name='Entfernen',exact=True).click();assert page.evaluate('saved()')==initial
    # A failed write does not change the catalog or favorites.
    if not m.is_visible():m=menu('local')
    page.evaluate('failWrite=true');page.once('dialog',lambda d:d.accept());m.get_by_role('button',name='Entfernen',exact=True).click()
    assert page.evaluate('saved()')==initial and 'konnte nicht entfernt' in page.evaluate('messages.at(-1)')
    page.evaluate('failWrite=false')
    if not m.is_visible():m=menu('local')
    page.once('dialog',lambda d:d.accept());m.get_by_role('button',name='Entfernen',exact=True).click();expect(card('local')).to_have_count(0);removed('local')
    m=menu('configured');page.once('dialog',lambda d:d.accept());m.get_by_role('button',name='Entfernen',exact=True).click();expect(card('configured')).to_have_count(0);removed('configured');assert page.evaluate('saved().removedCustomAppIds')==['configured'];assert page.evaluate('originrepos.some(r=>r.id==="configured")')
    page.evaluate('BoilerRoom.storage.init();window.dispatchEvent(new StorageEvent("storage",{key:"boilerRoom"}))');removed('configured')
    # Curated apps retain the old favorite-only action.
    m=menu('repo');expect(m.get_by_role('button',name='Entfernen',exact=True)).to_have_count(0);m.get_by_role('button',name='Favorit entfernen',exact=True).click();expect(card('repo')).to_have_count(0);assert page.evaluate('BoilerRoom.data.allRepos().some(r=>r.id==="repo")')
    # Removing an app from another tab while its iframe is active closes it.
    card('active').locator('.app-item').click();expect(page.locator('#frames iframe')).to_have_count(1);expect(page.locator('#currentApp')).to_have_text('Active App')
    page.evaluate('BoilerRoom.storage.removeCustomApp("active");window.dispatchEvent(new StorageEvent("storage",{key:"boilerRoom"}))');expect(page.locator('#frames iframe')).to_have_count(0);expect(page.locator('#homeView')).to_be_visible();removed('active');assert page.evaluate('saved().workspace.app') is None
    assert not errors,errors
    browser.close()
print('OK: Chromium landscape 640/844/932, both sides, portrait/desktop, menu and icons, confirm/cancel, failed save, configured removal persistence, curated favorites, active iframe removal.')
