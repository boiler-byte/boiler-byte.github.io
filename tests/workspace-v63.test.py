"""Real Chromium: responsive workspace title visibility and inward-facing landscape title rotation.
Run: python tests/workspace-v63.test.py (Playwright and Chromium required).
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
    def check(width,height,bottom,app=False):
        page.set_viewport_size({'width':width,'height':height})
        if page.locator('.workspace').evaluate("e=>e.classList.contains('toolbar-bottom')") != bottom:
            page.locator('#toolbarMenuToggle').click()
            page.locator('#toolbarPositionToggle').click()
        title=page.locator('#currentApp'); copy=page.locator('.current-copy')
        expect(title).to_be_visible()
        expect(page.locator('#currentWorkspace')).to_be_hidden() if app else expect(page.locator('#currentWorkspace')).to_be_visible()
        landscape=width>height and width<=1100 and height<=500
        assert copy.evaluate('e=>getComputedStyle(e).writingMode')==('vertical-rl' if landscape else 'horizontal-tb')
        assert copy.evaluate('e=>getComputedStyle(e).transform')==('matrix(-1, 0, 0, -1, 0, 0)' if landscape and not bottom else 'none')
        assert copy.evaluate('e=>getComputedStyle(e).clipPath')=='none'
        for selector in ['#currentIcon','#homeApp svg','#currentApp']:
            assert page.locator(selector).evaluate('e=>getComputedStyle(e).transform')=='none'
        t,c,icon,h,menu=[rect(x) for x in ['#currentApp','.current','#currentIcon','#homeApp','#toolbarMenuToggle']]
        assert t['width']>10 and t['height']>10,(width,height,t)
        assert t['x']>=c['x']-1 and t['x']+t['width']<=c['x']+c['width']+1,(width,height,t,c)
        assert t['y']>=c['y']-1 and t['y']+t['height']<=c['y']+c['height']+1,(width,height,t,c)
        axis='y' if landscape else 'x'; length='height' if landscape else 'width'; extent=height if landscape else width
        assert abs(h[axis]+h[length]/2-extent/2)<1,h
        assert icon[axis]+icon[length]<=t[axis]+1,(icon,t)
        assert c[axis]+c[length]<=h[axis]+1 and h[axis]+h[length]<=menu[axis]+1,(c,h,menu)
    sizes=[(320,568),(390,844),(700,900),(640,360),(844,390),(932,430),(1280,800)]
    for w,h in sizes:
        for bottom in [False,True]:check(w,h,bottom)
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#homeWorkspaceApps .app-card[data-label="active"] .app-item').click()
    expect(page.locator('#currentApp')).to_have_text('Active App')
    page.locator('#currentApp').evaluate("e=>e.textContent='Eine sehr lange App-Bezeichnung für den Ellipsentest'")
    for w,h in sizes:
        for bottom in [False,True]:
            check(w,h,bottom,True)
            assert page.locator('#currentApp').evaluate('e=>getComputedStyle(e).textOverflow')=='ellipsis'
    assert not errors,errors
    browser.close()
print('OK: title visible on both toolbar positions, portrait and landscape, 320-1280 px, home centered, long app title and rotation only on left.')
