"""Chromium UI regression: no Launcher, old stored section migration, About link."""
from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'index.html').read_text()
html=re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>','',source,flags=re.S)
scripts=re.findall(r'<script src="(js/[^\"]+)"></script>',source)
styles=re.findall(r'<link rel="stylesheet" href="([^\"]+)"',source)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in [320,390,1280]:
        page=browser.new_page(viewport={'width':width,'height':900},reduced_motion='reduce'); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e))); page.route('**/*',lambda r:r.abort()); page.set_content(html)
        page.evaluate('''() => { const values={boilerRoom:JSON.stringify({lastSection:'launcher',favorites:['Test'],favoriteOrder:['Test']})}; Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}}); window.saved=()=>JSON.parse(values.boilerRoom);window.originrepos=[{label:'Test',type:'tool',url:'https://example.org/index.html',description:'Test app',year:2026}]; }''')
        for f in styles: page.add_style_tag(content=(ROOT/f).read_text())
        for f in scripts: page.add_script_tag(content=(ROOT/f).read_text())
        expect(page.locator('.platform-tab')).to_have_count(3)
        expect(page.locator('#launcherPage')).to_have_count(0)
        expect(page.locator('#aboutPage')).to_be_visible()
        expect(page.locator('#aboutPage')).to_contain_text('WebOS')
        link=page.get_by_role('link',name='Zum Workspace');expect(link).to_be_visible();expect(link).to_have_attribute('href','workspace/index.html')
        assert page.evaluate('saved().lastSection')=='about'
        assert page.evaluate('saved().favorites')==['Test']
        page.locator('[data-section="library"]').click();expect(page.locator('#libraryPage')).to_be_visible()
        expect(page.locator('#repoGrid .card[data-label="Test"]')).to_be_visible()
        page.locator('#repoGrid .card[data-label="Test"] .fav-btn').click(); assert page.evaluate('saved().favorites')==[]
        page.locator('[data-section="discover"]').click();expect(page.locator('#discoverPage')).to_be_visible()
        page.locator('[data-section="about"]').click();expect(link).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        page.close()
    browser.close()
print('OK: three navigation tabs, migrated Launcher selection, About link and text, library/discover navigation, favorite action, responsive widths 320/390/1280.')
