"""Real Chromium DOM + canvas test, with simulated storage, metadata and offline transport."""
from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
WS = ROOT / 'workspace'
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', (WS/'index.html').read_text(), flags=re.S)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda route: route.abort())
    page.set_content(html)
    page.add_style_tag(content=(WS/'workspace.css').read_text())
    page.evaluate('''() => {
      const values = {boilerRoom:JSON.stringify({favorites:['Original','Hidden'],favoriteOrder:['Original','Hidden'],workspaceRecentApps:['Original'],workspace:{selected:'favorites',lastApps:{favorites:'Original'}}})};
      Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>{values[k]=v},removeItem:k=>delete values[k]}});
      window.saved = () => JSON.parse(values.boilerRoom);
      window.originrepos = [
        {id:'stable',label:'Original',url:'https://example.test/Original/index.html',groups:['casual'],workspace:'legacy'},
        {id:'other',label:'Original',url:'https://example.test/Other/index.html',groups:['poweruser']},
        {label:'Hidden',workspace:false,url:'https://example.test/Hidden/index.html',groups:['casual']},
        {label:'Legacy',workspace:'legacy',url:'https://example.test/Legacy/index.html'},
        {label:'Configured external',id:'ext',custom:true,url:'https://example.org',groups:['poweruser']}
      ];
      // Use an unambiguous old label for migration; duplicate display names are added via dialog.
      window.originrepos[1].label='Other';
      window.BoilerRoom={offline:{recordMap:records=>new Map(records.map(r=>[r.id,r])),snapshot:async()=>[],localEntry:()=>null,describe:()=>({kind:'unsupported'}),supported:false},toast:{showFavorite(){},showMessage(){}}};
      window.fetch = async url => { if(url.includes('blocked')) throw new TypeError('CORS'); return new Response('<title>Auto title</title><link rel="icon" href="/app-icon.png">',{headers:{'content-type':'text/html'}}); };
    }''')
    for f in ['data.js','storage.js','favorites.js','search-relevance.js']:
        page.add_script_tag(content=(ROOT/'js'/f).read_text())
    page.evaluate('''source => { const location={href:'https://example.test/project/workspace/index.html',search:''}; const history={replaceState(){}}; eval(source); }''',(WS/'workspace.js').read_text())
    page.add_script_tag(content=(WS/'custom-app.js').read_text())
    assert page.evaluate('saved().favorites')==['stable','Hidden']
    assert page.evaluate('saved().workspaceRecentApps')==['stable']
    assert page.evaluate('saved().workspace.lastApps.favorites')=='stable'
    expect(page.locator('#homeWorkspaceApps .app-card')).to_have_count(1)
    expect(page.locator('#homeWorkspaceApps .app-card[data-label="stable"] .app-name')).to_have_text('Original')
    assert page.evaluate('BoilerRoom.data.getGroups(BoilerRoom.data.workspaceRepos()).get("casual").repos.map(BoilerRoom.data.repoId)')==['stable']
    assert page.evaluate('BoilerRoom.data.getGroups(BoilerRoom.data.workspaceRepos()).get("legacy").repos.map(BoilerRoom.data.repoId)')==['Legacy']
    assert page.evaluate('BoilerRoom.data.repos.some(r=>r.custom)')==False
    page.locator('#addCustomApp').click(); expect(page.locator('#customAppDialog')).to_be_visible()
    assert page.locator('#addCustomApp').evaluate('(e)=>e.nextElementSibling.id')=='homeSearchToggle'
    dialog=page.locator('#customAppDialog'); box=dialog.bounding_box(); assert box['x']>=0 and box['width']<=390
    for removed in ['customAppId','customAppDetect','customAppGroups']:
        expect(page.locator('#'+removed)).to_have_count(0)
    page.locator('#customAppUrl').fill('https://example.org/app/index.html')
    page.locator('#customAppUrl').press('Tab')
    expect(page.locator('#customAppLabel')).to_have_value('Auto title')
    expect(page.locator('#customAppImageUrl')).to_have_value('https://example.org/app-icon.png')
    page.locator('#customAppLabel').fill('Original')
    page.locator('#customAppPwa').check()
    # Clipboard image via a real ClipboardEvent; canvas creates a non-square PNG.
    page.evaluate('''async () => { const c=document.createElement('canvas'); c.width=400;c.height=100;c.getContext('2d').fillRect(0,0,400,100);const b=await new Promise(r=>c.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([b],'paste.png',{type:'image/png'}));document.querySelector('#customAppDialog').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})); }''')
    expect(page.locator('#customAppStatus')).to_contain_text('WebP')
    expect(page.locator('#customAppStatus')).to_contain_text('256')
    page.locator('#customAppSave').click(); expect(dialog).not_to_be_visible()
    app=page.evaluate('saved().customApps[0]')
    id1=app['id']; assert id1.startswith('custom-')
    assert app['label']=='Original' and app['custom'] and app['workspace'] and app['boiler_room_pwa']
    assert app['groups']==[] and app['img'].startswith('data:image/webp;base64,')
    assert page.evaluate('''async () => {const i=new Image(); i.src=saved().customApps[0].img;await i.decode();return [i.naturalWidth,i.naturalHeight]}''')==[256,256]
    expect(page.locator('#homeWorkspaceApps .app-card')).to_have_count(2)
    expect(page.locator(f'#homeWorkspaceApps .app-card[data-label="{id1}"] .app-icon img')).to_be_visible()
    # The app shares a display name with the original, but has a separate reference.
    assert page.evaluate('saved().favorites')==['stable','Hidden',id1]
    page.locator('#workspaceSelect').select_option('group:poweruser')
    expect(page.locator(f'#homeWorkspaceApps .app-card[data-label="{id1}"]')).to_have_count(0)
    page.locator('#homeSearchToggle').click();page.locator('#homeSearch').fill('Hidden')
    expect(page.locator('#homeApps .app-card')).to_have_count(0)
    page.locator('#homeSearchToggle').click()
    page.locator('#addCustomApp').click()
    page.locator('#customAppUrl').fill('https://blocked.example.org/index.html');page.locator('#customAppUrl').press('Tab')
    expect(page.locator('#customAppStatus')).to_contain_text('CORS')
    expect(page.locator('#customAppLabel')).to_have_value('blocked.example.org')
    page.locator('#customAppImageUrl').fill('https://example.org/manual.png')
    page.locator('#customAppSave').click(); expect(dialog).not_to_be_visible()
    id2=page.evaluate('saved().customApps[1].id'); assert id2!=id1 and id2.startswith('custom-')
    assert page.evaluate('saved().customApps[1].img')=='https://example.org/manual.png'
    assert page.evaluate('saved().customApps[1].groups')==['poweruser']
    assert page.evaluate('BoilerRoom.data.allRepos().filter(r=>r.custom).length')==3
    # Simulate storage reload and rename of the original configured app.
    page.evaluate('''() => {BoilerRoom.storage.init(); BoilerRoom.data.configuredRepos[0].label='Renamed';window.dispatchEvent(new StorageEvent('storage',{key:'boilerRoom'}));}''')
    assert 'stable' in page.evaluate('saved().favorites')
    page.locator('#workspaceSelect').select_option('favorites')
    expect(page.locator('#homeWorkspaceApps .app-card[data-label="stable"]')).to_be_visible()
    assert not errors,errors
    browser.close()
print('OK: real Chromium custom dialog, metadata/CORS, paste-to-WebP 256x256, manual image URL, stable duplicate-name IDs, hidden app exclusion, groups, local persistence.')
