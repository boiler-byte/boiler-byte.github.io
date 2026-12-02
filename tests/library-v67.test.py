"""Chromium: global title search, library parity, state restoration."""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'index.html').read_text()
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', source, flags=re.S)
scripts = re.findall(r'<script src="(js/[^\"]+)"></script>', source)
styles = re.findall(r'<link rel="stylesheet" href="([^\"]+)"', source)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    for width in (320,390,1280):
        page = browser.new_page(viewport={'width':width,'height':900}, reduced_motion='reduce', has_touch=width<500)
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*',lambda r:r.abort())
        page.set_content(html)
        page.evaluate('''() => {
          window.originrepos=[{id:'alpha',label:'Alpha',type:'tool',url:'https://example.org/a',groups:['suite']}, {id:'beta',label:'Beta',type:'game',url:'https://example.org/b',tags:['alpha']}, {id:'gamma',label:'Gamma',type:'misc',url:'https://example.org/c'}];
          window.originrepogroups={suite:{label:'Test Suite'}};
          const values={boilerRoom:JSON.stringify({lastSection:'discover'})};
          Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
          window.saved=()=>JSON.parse(values.boilerRoom);
          window.initialHistory=history.length;
        }''')
        for f in styles: page.add_style_tag(content=(ROOT/f).read_text())
        for f in scripts: page.add_script_tag(content=(ROOT/f).read_text())
        title=page.locator('#titleSearchOpen')
        field=page.locator('#titleSearchInput')
        nav=page.locator('.platform-nav')
        grid=page.locator('#repoGrid')
        def labels(): return grid.locator('.card').evaluate_all('els=>els.map(el=>el.dataset.label || el.dataset.group)')
        def results():
            expect(field).to_be_visible()
            expect(nav).to_be_hidden()
            expect(page.locator('#libraryPage .filter-bar')).to_be_hidden()
            expect(page.locator('#libraryPage')).to_be_visible()
            expect(page.locator('#discoverPage')).to_be_hidden()
            expect(page.locator('#aboutPage')).to_be_hidden()
            expect(page.locator('footer')).to_be_hidden()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for section in ('discover','about','library'):
            page.locator(f'[data-section="{section}"]').click()
            if section=='library':
                page.locator('#viewSelect').click()
                page.locator('#viewSelectMenu [data-value="list"]').click()
                page.locator('#searchInput').fill('Gamma')
                page.locator('#searchInput').press('Enter')
                page.locator('#filterChips [data-type="misc"]').click()
            before=page.evaluate('({...BoilerRoom.state})')
            old_input=page.locator('#searchInput').input_value()
            title.locator('svg').click()
            expect(field).to_be_focused()
            expect(title).to_be_hidden()
            expect(nav).to_be_visible()
            expect(page.locator(f'#{section}Page')).to_be_visible()
            field.fill('ALPHA')
            results()
            assert labels()==['alpha','beta','suite'], labels()
            assert page.evaluate('saved().lastSection')==section
            field.fill('Test Suite')
            assert labels()==['suite'], labels()
            field.fill('zzzzzz')
            expect(grid.locator('.empty-state')).to_be_visible()
            field.fill('Alpha')
            assert labels()==['alpha','beta','suite']
            if section=='discover': field.fill('')
            elif section=='about': field.press('Escape')
            else: page.locator('#titleSearchClose').click()
            expect(title).to_be_focused()
            expect(field).to_be_hidden()
            expect(nav).to_be_visible()
            expect(page.locator(f'#{section}Page')).to_be_visible()
            assert page.evaluate('({...BoilerRoom.state})')==before
            assert page.locator('#searchInput').input_value()==old_input
            assert page.evaluate('history.length===initialHistory')
        title.click()
        page.locator('#titleSearchClose').click()
        expect(title).to_be_visible()
        title.click()
        page.locator('[data-section="about"]').click()
        expect(title).to_be_visible()
        expect(page.locator('#aboutPage')).to_be_visible()
        assert not errors, errors
        page.close()
    browser.close()
print('OK: title search, shared ranking, empty results, restoration, and keyboard at 320/390/1280 px.')
