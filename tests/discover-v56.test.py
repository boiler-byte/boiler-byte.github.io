"""Chromium regression: instant autoplay wrap and live favorites shelf."""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>','',source,flags=re.S)
scripts=re.findall(r'<script src="(js/[^\"]+)"></script>',source)
styles=re.findall(r'<link rel="stylesheet" href="([^\"]+)"',source)
FAV='[data-shelf="favorites"]'

def fixture(browser,width,reduced='no-preference',count=10):
    page=browser.new_page(viewport={'width':width,'height':1000},reduced_motion=reduced); errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.abort()); page.set_content(html)
    page.evaluate('''count=>{
      window.originrepos=[...Array.from({length:count},(_,i)=>({id:'app-'+i,label:'App '+i,type:i%2?'tool':'game',description:'Test',tags:['Test'],featured:true,url:'https://example.org/'+i+'/'})),{id:'private',label:'Private',type:'tool',custom:true,url:'https://example.org/private/'}];
      const values={boilerRoom:JSON.stringify({lastSection:'discover',favorites:['private'],favoriteOrder:['private']})};
      Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
      window.saved=()=>JSON.parse(values.boilerRoom);
      window.external=(favorites,order)=>{values.boilerRoom=JSON.stringify({...saved(),favorites,favoriteOrder:order});window.dispatchEvent(new StorageEvent('storage',{key:'boilerRoom'}));};
      // Manually trigger only the real six-second timeout; native animations and idle timers remain intact.
      const set=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window),pending=new Map();let next=-1;
      window.setTimeout=(fn,ms,...args)=>{if(ms!==6000)return set(fn,ms,...args);const id=next--;pending.set(id,()=>fn(...args));return id;};
      window.clearTimeout=id=>pending.has(id)?pending.delete(id):clear(id);
      window.pendingAutoplay=()=>pending.size;
      window.tickAutoplay=()=>{const item=pending.entries().next().value;if(!item)throw Error('no autoplay timer');pending.delete(item[0]);item[1]();};
    }''',count)
    for f in styles: page.add_style_tag(content=(ROOT/f).read_text())
    for f in scripts: page.add_script_tag(content=(ROOT/f).read_text())
    page.mouse.move(0,0)
    return page,errors

def ids(page): return page.locator(FAV+' .discover-thumb').evaluate_all('els=>els.map(el=>el.dataset.label)')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in [390,1280]:
        page,errors=fixture(browser,width); rail=page.locator('.highlight-rail')
        page.wait_for_function('pendingAutoplay()===1',timeout=5000)
        rail.evaluate('''el=>{window.scrollCalls=[];const scroll=el.scrollTo.bind(el);el.scrollTo=opts=>{scrollCalls.push(opts);scroll(opts);};}''')
        page.evaluate('tickAutoplay()')
        assert page.evaluate('scrollCalls.at(-1).behavior')=='smooth'
        page.wait_for_function('''()=>document.querySelector('.highlight-rail').scrollLeft>2&&pendingAutoplay()===1''')
        rail.evaluate("el=>el.scrollTo({left:el.scrollWidth,behavior:'instant'})")
        page.wait_for_function('''()=>{const el=document.querySelector('.highlight-rail');return Math.abs(el.scrollWidth-el.clientWidth-el.scrollLeft)<3&&pendingAutoplay()===1}''')
        page.evaluate('tickAutoplay()')
        assert page.evaluate('scrollCalls.at(-1)')=={'left':0,'behavior':'instant'}
        assert rail.evaluate('el=>el.scrollLeft')<2
        page.wait_for_function('pendingAutoplay()===1')
        page.emulate_media(reduced_motion='reduce');page.wait_for_function('pendingAutoplay()===0')
        expect(page.locator(FAV)).to_have_count(0)
        page.locator('.highlight-card[data-label="app-0"] .fav-btn').click()
        expect(page.locator('.highlights-area + '+FAV)).to_have_count(1)
        assert ids(page)==['app-0']
        expect(page.locator(FAV+' h2')).to_have_text('Favoriten')
        expect(page.locator(FAV+' .shelf-controls')).to_be_hidden()
        page.evaluate('''()=>{window.originalHighlight=document.querySelector('.highlight-rail');window.originalTile=document.querySelector('[data-shelf="favorites"] .discover-thumb');}''')
        page.evaluate("external(['app-0','app-1','app-2','app-3','app-4','app-5','app-6','app-7','app-8','app-9','private'],['app-2','app-0','app-1','app-3','app-4','app-5','app-6','app-7','app-8','app-9','private','missing'])")
        assert ids(page)==['app-2','app-0','app-1','app-3','app-4','app-5','app-6','app-7','app-8','app-9']
        assert page.evaluate('originalHighlight===document.querySelector(".highlight-rail")&&originalTile===document.querySelector(\'[data-shelf="favorites"] [data-label="app-0"]\')')
        expect(page.locator(FAV+' .shelf-arrow').last).to_be_visible()
        page.locator(FAV+' .shelf-arrow').last.click()
        page.wait_for_function('''()=>document.querySelector('[data-shelf="favorites"] .discover-rail').scrollLeft>0''')
        page.locator(FAV+' [data-label="app-2"]').click()
        expect(page.locator('.discover-preview-shell')).to_be_visible()
        page.locator('.discover-preview-card .fav-btn').click()
        expect(page.locator('.discover-preview-shell')).to_be_visible()
        assert 'app-2' not in ids(page)
        page.locator('.discover-preview-close').click()
        expect(page.locator('.discover-preview-backdrop')).to_be_hidden()
        assert page.evaluate('document.activeElement.dataset.label')=='app-2'
        page.evaluate("external(['app-0','private'],saved().favoriteOrder)")
        assert ids(page)==['app-0']
        expect(page.locator(FAV+' .shelf-controls')).to_be_hidden()
        page.locator(FAV+' .discover-thumb').click()
        page.locator('.discover-preview-card .fav-btn').click()
        expect(page.locator(FAV)).to_have_count(0)
        expect(page.locator('.discover-preview-shell')).to_be_visible()
        page.locator('.discover-preview-close').click()
        page.locator('[data-section="library"]').click()
        page.locator('#repoGrid [data-label="app-1"] .fav-btn').click()
        page.locator('[data-section="discover"]').click()
        assert ids(page)==['app-1']
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors;page.close()
    for count,reduced in [(1,'no-preference'),(10,'reduce')]:
        page,errors=fixture(browser,1280,reduced,count);page.wait_for_timeout(400)
        assert page.evaluate('pendingAutoplay()')==0
        assert not errors,errors;page.close()
    browser.close()
print('OK: instant wrap/smooth step, reduced motion, live ordered favorites, external sync, preview focus, controls, 390/1280 px.')
