"""Chromium regression: library chip focus stays visually separate from filter selection."""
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
        def chip(kind): return page.locator('#filterChips .chip[data-type="'+kind+'"]')
        def style(kind):
            return chip(kind).evaluate("""el=>{const s=getComputedStyle(el);return {color:s.color,border:s.borderColor,shadow:s.boxShadow,outline:s.outlineStyle,outlineColor:s.outlineColor,outlineWidth:s.outlineWidth,offset:s.outlineOffset,focus:el===document.activeElement,visible:el.matches(':focus-visible')}}""")
        def verify(kind, active, keyboard=False):
            c=chip(kind)
            expect(c).to_have_attribute('aria-pressed',str(active).lower())
            st=style(kind)
            expected=c.evaluate("""(el,active)=>{const probe=document.createElement('span');el.append(probe);probe.style.color=active&&el.dataset.type!=='all'?'var(--control-accent)':'var(--text-muted)';const color=getComputedStyle(probe).color;probe.remove();return color}""",active)
            assert st['color']==expected,(width,kind,active,st,expected)
            assert st['shadow']=='none',(width,kind,st)
            assert st['focus'],(width,kind,st)
            if keyboard:
                assert st['visible'] and st['outline']=='solid' and st['outlineWidth']=='2px' and st['offset']=='2px',st
                neutral=c.evaluate("el=>{const p=document.createElement('span');el.append(p);p.style.color='var(--text-muted)';const color=getComputedStyle(p).color;p.remove();return color}")
                assert st['outlineColor']==neutral,st
            else:
                assert st['outline']=='none',st
        for kind in ['game','tool','misc']:
            c=chip(kind)
            method='tap' if width==390 else 'click'
            getattr(c,method)(); verify(kind,True)
            active_border=style(kind)['border']
            getattr(c,method)(); verify(kind,False)
            assert style(kind)['border']!=active_border
            expect(chip('all')).to_have_attribute('aria-pressed','true')
        chip('all').click(); verify('all',True)
        # Tab from All to the first type, then toggle without losing focus.
        page.keyboard.press('Tab')
        verify('game',False,True)
        page.keyboard.press('Space'); verify('game',True,True)
        page.keyboard.press('Enter'); verify('game',False,True)
        expect(chip('all')).to_have_attribute('aria-pressed','true')
        page.keyboard.press('Tab'); verify('tool',False,True)
        page.keyboard.press('Space'); verify('tool',True,True)
        page.keyboard.press('Tab'); verify('misc',False,True)
        expect(chip('tool')).to_have_attribute('aria-pressed','true')
        assert not errors, errors
        page.close()
    browser.close()
print('OK: neutral pointer/touch focus, independent keyboard focus, selection colors and toggling at 390/1280 px.')
