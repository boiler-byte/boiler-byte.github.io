"""Chromium DOM tests for v55 (real clicks, isolated network/storage)."""
from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
WS = ROOT / 'workspace'
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', (WS/'index.html').read_text(), flags=re.S)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda route: route.abort())
    page.set_content(html)
    page.add_style_tag(content=(WS/'workspace.css').read_text())
    page.evaluate('''() => {
      const values={boilerRoom:JSON.stringify({favorites:['repo','tab','local','configcustom'],favoriteOrder:['repo','tab','local','configcustom'],customApps:[{id:'local',label:'Local App',url:'https://example.org/local/index.html',custom:true,boiler_room_pwa:true,groups:['casual'],img:'https://example.org/local.png'}]})};
      Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
      window.saved=()=>JSON.parse(values.boilerRoom);
      window.originrepos=[
        {id:'repo',label:'Repo App',url:'https://example.org/repo/index.html',img:'img/repo.png',boiler_room_pwa:true},
        {id:'tab',label:'Tab App',url:'https://example.org/tab/index.html',workspace_iframe:false},
        {id:'configcustom',label:'Configured Custom',custom:true,url:'https://example.org/config/index.html',groups:['casual'],img:'https://example.org/config.png'}
      ];
      window.launches=[];
      window.realOpen=window.open;
      window.open=(url,target,features)=>{launches.push({url,target,features,active:navigator.userActivation.isActive});return null};
      window.online=true;
      Object.defineProperty(navigator,'onLine',{get:()=>online});
      window.records=[{id:'tab',entry:'https://example.org/tab/index.html',complete:true,launchEntry:'https://example.test/project/workspace/external-offline.html?id=tab'}];
      window.BoilerRoom={offline:{recordMap:records=>new Map(records.map(r=>[r.id,r])),snapshot:async()=>records,localEntry:(repo,record)=>record?.complete&&record.entry===repo.url?record.launchEntry:null,describe:()=>({kind:'unsupported'}),supported:false},toast:{showFavorite(){},showMessage(){}}};
      window.fetch=async()=>new Response('<title>Detected</title><link rel="icon" href="/favicon.png">',{headers:{'content-type':'text/html'}});
    }''')
    for f in ['data.js','storage.js','favorites.js','search-relevance.js']:
        page.add_script_tag(content=(ROOT/'js'/f).read_text())
    page.evaluate('''source=>{const location={href:'https://example.test/project/workspace/index.html',search:''};const history={replaceState(){}};eval(source)}''',(WS/'workspace.js').read_text())
    page.add_script_tag(content=(WS/'custom-app.js').read_text())
    def card(id): return page.locator(f'#homeWorkspaceApps .app-card[data-label="{id}"]')
    def edit(id):
        c=card(id); c.locator('.app-item').click(button='right');c.locator('.app-edit-more').click()
        c.get_by_role('button',name='Bearbeiten',exact=True).click();expect(dialog).to_be_visible()
    def save():
        page.locator('#customAppSave').click();expect(dialog).not_to_be_visible()
    def effective(id): return page.evaluate('(id)=>BoilerRoom.data.workspaceRepos().find(r=>BoilerRoom.data.repoId(r)===id)',id)
    def launch(id): card(id).locator('.app-item').click()
    dialog=page.locator('#customAppDialog'); mode=page.locator('#customAppIframe'); url=page.locator('#customAppUrl'); label=page.locator('#customAppLabel'); pwa=page.locator('#customAppPwa')
    expect(page.locator('#current')).to_have_attribute('href','../index.html');expect(page.locator('#current .brand-mark')).to_have_text('db');expect(page.locator('#boilerRoomLink')).to_have_count(0)
    assert effective('repo')['workspace_iframe'] is True and effective('local')['workspace_iframe'] is True
    assert effective('tab')['workspace_iframe'] is False
    # Open default embedded app, then go home. It remains mounted for reuse.
    launch('repo');expect(page.locator('#frames iframe')).to_have_count(1);expect(page.locator('#currentApp')).to_have_text('Repo App');expect(page.locator('#current')).not_to_have_attribute('href',re.compile('.+'))
    page.locator('#homeApp').click();expect(page.locator('#current')).to_have_attribute('href','../index.html')
    edit('repo');expect(page.locator('#customAppTitle')).to_have_text('Repo-App bearbeiten');expect(mode).to_be_checked();expect(url).to_have_value('https://example.org/repo/index.html');expect(label).to_have_value('Repo App');expect(page.locator('#customAppImageUrl')).to_have_value('https://example.test/project/img/repo.png')
    assert not url.is_editable() and not label.is_editable();expect(pwa).to_be_disabled();expect(page.locator('#customAppImageUrl')).to_be_disabled();expect(page.locator('#customAppPaste')).to_be_disabled();expect(page.locator('#customAppFile')).to_be_disabled();expect(page.locator('#customAppImageClear')).to_be_disabled();expect(mode).to_be_enabled()
    mode.uncheck();page.locator('#customAppCancel').click();expect(dialog).not_to_be_visible();assert effective('repo')['workspace_iframe'] is True
    edit('repo');mode.uncheck();save()
    assert page.evaluate('saved().workspaceIframeOverrides')=={'repo':False};assert effective('repo')['workspace_iframe'] is False
    assert page.evaluate('originrepos[0].workspace_iframe===undefined');assert page.evaluate('saved().customApps.length')==1
    expect(page.locator('#frames iframe')).to_have_count(0)
    launch('repo');assert page.evaluate('launches.at(-1)')=={'url':'https://example.org/repo/index.html','target':'_blank','features':'noopener,noreferrer','active':True}
    expect(page.locator('#homeView')).to_be_visible();expect(page.locator('#frames iframe')).to_have_count(0);assert page.evaluate('saved().workspaceRecentApps[0]')=='repo';assert page.evaluate('saved().workspace.app') is None
    # Configured false opens a tab too. Offline mode uses a previously verified local launch URL.
    launch('tab');assert page.evaluate('launches.at(-1).url')=='https://example.org/tab/index.html'
    page.evaluate('online=false');launch('tab');assert page.evaluate('launches.at(-1).url')=='https://example.test/project/workspace/external-offline.html?id=tab';page.evaluate('online=true')
    edit('repo');expect(mode).not_to_be_checked();mode.check();save();launch('repo');expect(page.locator('#frames iframe')).to_have_count(1)
    page.locator('#toolbarMenuToggle').click();page.locator('#toolbarRecentApps .app-item[data-label="tab"]').click()
    assert page.evaluate('launches.at(-1).url')=='https://example.org/tab/index.html';expect(page.locator('#currentApp')).to_have_text('Repo App');expect(page.locator('#frames iframe')).to_have_count(1);assert page.evaluate('saved().workspace.app')=='repo'
    page.locator('#homeApp').click()
    # A local custom app may change all exposed fields, retaining ID and membership.
    edit('local');expect(page.locator('#customAppTitle')).to_have_text('Custom-App bearbeiten');expect(mode).to_be_checked();expect(url).to_be_editable();expect(label).to_be_editable();expect(pwa).to_be_enabled();expect(page.locator('#customAppPaste')).to_be_enabled();expect(page.locator('#customAppRepoNotice')).to_be_hidden()
    url.fill('https://example.org/changed/index.html');label.fill('Renamed Local');pwa.uncheck();mode.uncheck();page.locator('#customAppImageUrl').fill('https://example.org/new.png');save()
    app=effective('local');assert app['id']=='local' and app['label']=='Renamed Local' and app['url']=='https://example.org/changed/index.html' and app['groups']==['casual'] and app['img']=='https://example.org/new.png' and not app['boiler_room_pwa'] and not app['workspace_iframe'];assert 'local' in page.evaluate('saved().favorites');expect(card('local').locator('.app-name')).to_have_text('Renamed Local')
    launch('local');assert page.evaluate('launches.at(-1).url')==app['url']
    # Configured custom apps also permit edits, with a local overlay only.
    edit('configcustom');expect(label).to_be_editable();label.fill('Changed Configured');page.locator('#customAppImageClear').click();mode.uncheck();save();assert effective('configcustom')['label']=='Changed Configured';assert 'img' not in effective('configcustom');assert effective('configcustom')['groups']==['casual'];assert page.evaluate('originrepos[2].label')=='Configured Custom';assert page.evaluate('BoilerRoom.data.allRepos().filter(r=>BoilerRoom.data.repoId(r)==="configcustom").length')==1
    page.locator('#addCustomApp').click();expect(mode).to_be_checked();expect(page.locator('#customAppTitle')).to_have_text('Custom-App hinzufügen');expect(url).to_be_editable();url.fill('https://example.org/new/index.html');label.fill('New App');mode.uncheck();save();new_id=page.evaluate('saved().customApps.at(-1).id');assert effective(new_id)['workspace_iframe'] is False
    launch(new_id);assert page.evaluate('launches.at(-1).url')=='https://example.org/new/index.html'
    page.evaluate('BoilerRoom.storage.init()');assert effective('repo')['workspace_iframe'] is True and effective('local')['workspace_iframe'] is False and effective(new_id)['workspace_iframe'] is False
    assert page.evaluate('saved().favorites.slice(0,4)')==['repo','tab','local','configcustom']
    for width in [320,390,1280]:
        page.set_viewport_size({'width':width,'height':844});edit('repo');box=dialog.bounding_box();assert box['x']>=0 and box['x']+box['width']<=width+1;expect(mode).to_be_visible();page.locator('#customAppCancel').click()
    assert not errors, errors
    browser.close()
print('OK: real Chromium UI, default iframe and tab launches (window.open observed), offline tab URL, locked repo form, editable custom form, stable IDs, local overlays, cancellation, persistence, header link, widths 320/390/1280.')
