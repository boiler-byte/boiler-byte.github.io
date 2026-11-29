"""Chromium regression: active library type chips toggle back to All."""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT/'index.html').read_text()
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', source, flags=re.S)
scripts = re.findall(r'<script src="(js/[^\"]+)"></script>', source)
styles = re.findall(r'<link rel="stylesheet" href="([^\"]+)"', source)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for width in [390, 1280]:
        page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce', has_touch=width==390)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.abort())
        page.set_content(html)
        page.evaluate('''() => {
            window.originrepos = ['game','tool','misc'].flatMap(type => [
              {id:type+'-1', label:'Alpha '+type, type, url:'https://example.org/'+type+'/1'},
              {id:type+'-2', label:'Beta '+type, type, url:'https://example.org/'+type+'/2'}]);
            window.originrepogroups = {};
            const values = {boilerRoom:JSON.stringify({lastSection:'library'})};
            Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
        }''')
        for f in styles: page.add_style_tag(content=(ROOT/f).read_text())
        for f in scripts: page.add_script_tag(content=(ROOT/f).read_text())
        chips = page.locator('#filterChips .chip')
        def chip(kind): return chips.locator('xpath=self::*[@data-type="'+kind+'"]')
        def select(kind, method='click'):
            getattr(chip(kind), method)()
        def verify(kind, count):
            expect(page.locator('#filterChips .chip.active')).to_have_count(1)
            expect(page.locator('#filterChips .chip[aria-pressed="true"]')).to_have_count(1)
            expect(chip(kind)).to_have_attribute('aria-pressed','true')
            expect(chip(kind)).to_have_class(re.compile(r'\bactive\b'))
            expect(page.locator('#repoGrid .card')).to_have_count(count)
            expect(page.locator('#repoGrid')).to_have_css('opacity','1')
            assert page.evaluate('BoilerRoom.state.activeFilter') == kind
            if kind != 'all':
                assert page.locator('#repoGrid .card').evaluate_all('els=>els.every(el=>el.dataset.type==='+repr(kind)+')')
        verify('all',6)
        for kind in ['game','tool','misc']:
            select(kind, 'tap' if width==390 else 'click'); verify(kind,2)
            select(kind, 'tap' if width==390 else 'click'); verify('all',6)
        select('game'); verify('game',2)
        select('tool'); verify('tool',2)
        select('all'); verify('all',6)
        select('all'); verify('all',6)
        chip('misc').focus(); page.keyboard.press('Space'); verify('misc',2)
        page.keyboard.press('Enter'); verify('all',6)
        page.locator('#searchInput').fill('Alpha')
        page.locator('#searchInput').press('Enter'); verify('all',3)
        select('tool'); verify('tool',1)
        select('tool'); verify('all',3)
        expect(page.locator('#searchInput')).to_have_value('Alpha')
        assert not errors, errors
        page.close()
    browser.close()
print('OK: filter toggle, direct switch, All, keyboard, touch and search at 390/1280 px.')
