"""Chromium regression: dense packing of library cards, without DOM reorder."""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT/'index.html').read_text()
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', source, flags=re.S)
scripts = re.findall(r'<script src="(js/[^\"]+)"></script>', source)
styles = re.findall(r'<link rel="stylesheet" href="([^\"]+)"', source)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    for width, cols in [(390,1),(768,2),(1280,3),(1600,4)]:
        page = browser.new_page(viewport={'width':width,'height':900}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*',lambda r:r.abort())
        page.set_content(html)
        page.evaluate('''cols => {
          const make = (id,type,featured) => ({id,label:id,type,featured,description:'Fixture',url:'https://example.org/'+id});
          window.originrepos = ['game','tool'].flatMap(type => [
            ...Array.from({length:Math.max(1,cols-1)},(_,i)=>make(type+'-a'+i,type)),
            make(type+'-b-wide',type,'wide'),make(type+'-c-fill',type),
            make(type+'-d-large',type,true),make(type+'-e-tall',type,'tall'),
            ...Array.from({length:5},(_,i)=>make(type+'-f'+i,type))]);
          window.originrepogroups = {};
          const values={boilerRoom:JSON.stringify({lastSection:'library'})};
          Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
        }''',cols)
        for f in styles: page.add_style_tag(content=(ROOT/f).read_text())
        for f in scripts: page.add_script_tag(content=(ROOT/f).read_text())
        grid = page.locator('#repoGrid')
        cards = grid.locator('.card')
        def labels(): return cards.evaluate_all('els=>els.map(el=>el.dataset.label)')
        def box(id): return grid.locator('[data-label="'+id+'"]').bounding_box()
        def verify_packing(kind):
            expect(grid).to_have_css('grid-auto-flow','dense')
            assert len(grid.evaluate('el=>getComputedStyle(el).gridTemplateColumns.split(" ")'))==cols
            before=labels()
            assert before.index(kind+'-b-wide')<before.index(kind+'-c-fill')
            first,wide,fill=map(box,[kind+'-a0',kind+'-b-wide',kind+'-c-fill'])
            if cols>1:
                assert abs(first['y']-fill['y'])<2,(width,kind,first,fill)
                assert fill['x']>first['x'] and wide['y']>fill['y']
                # Compare actual previous sparse layout: the same filler is below the gap.
                grid.evaluate("el=>el.style.gridAutoFlow='row'")
                sparse_fill=box(kind+'-c-fill')
                assert sparse_fill['y']>fill['y']+2
                grid.evaluate("el=>el.style.removeProperty('grid-auto-flow')")
            else:
                assert first['y']<wide['y']<fill['y']
            assert labels()==before
            # Featured dimensions are still defined by existing responsive rules.
            expect(grid.locator('[data-label="'+kind+'-b-wide"]')).to_have_css('grid-column-start','span '+str(2 if cols>1 else 1))
            expect(grid.locator('[data-label="'+kind+'-d-large"]')).to_have_css('grid-row-start','span '+str(2 if cols>=3 else 1))
            expect(grid.locator('[data-label="'+kind+'-e-tall"]')).to_have_css('grid-row-start','span '+str(2 if cols>1 else 1))
        verify_packing('game')
        for kind in ['tool','game']:
            page.locator('#filterChips [data-type="'+kind+'"]').click()
            expect(cards).to_have_count(max(1,cols-1)+9)
            expect(grid).to_have_css('opacity','1')
            verify_packing(kind)
        page.locator('#librarySort').click()
        page.locator('#librarySortMenu [data-value="name"]').click()
        assert labels()==sorted(labels())
        verify_packing('game')
        for view in ['list','icons','cards']:
            page.locator('#viewSelect').click()
            page.locator('#viewSelectMenu [data-value="'+view+'"]').click()
            expect(grid).to_have_css('grid-auto-flow','dense' if view=='cards' else 'row')
            assert labels()==sorted(labels())
        page.locator('#searchInput').fill('game')
        page.locator('#searchInput').press('Enter')
        expect(grid.locator('.featured,.featured-wide,.featured-tall')).to_have_count(0)
        page.locator('#searchInput').fill('does-not-exist')
        page.locator('#searchInput').press('Enter')
        expect(grid.locator('.empty-state')).to_be_visible()
        assert not errors,errors
        page.close()
    browser.close()
print('OK: dense vs sparse placement, filters, sorted DOM, spans, views and search at 390/768/1280/1600 px.')
