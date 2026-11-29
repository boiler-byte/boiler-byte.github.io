"""Chromium regression: native history, no library back interception.
Uses real same-document history traversal without external HTTP navigation.
"""
from pathlib import Path
import os, re
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'index.html').read_text()
html = re.sub(r'<script\b[^>]*>.*?</script>|<link\b[^>]*>', '', source, flags=re.S)
scripts = re.findall(r'<script src="(js/[^\"]+)"></script>', source)
styles = re.findall(r'<link rel="stylesheet" href="([^\"]+)"', source)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for width, legacy in ((390, False), (390, True), (1280, False), (1280, True)):
        page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.abort())
        page.set_content(html)
        page.evaluate('''legacy => {
            window.originrepos = [{id:'alpha', label:'Alpha', type:'tool', featured:true, url:'https://example.org/alpha'}, {id:'beta',label:'Beta',type:'game',url:'https://example.org/beta'}];
            window.originrepogroups = {};
            const values={boilerRoom:JSON.stringify({lastSection:'library'})};
            Object.defineProperty(window,'localStorage',{value:{getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}});
            window.saved=()=>JSON.parse(values.boilerRoom);
            // Previous entries from v63 must be traversed normally as well.
            history.replaceState({marker:'previous',...(legacy?{__boilerRoomNavigation:{kind:'base'}}:{})},'');
            history.pushState({marker:'library',...(legacy?{__boilerRoomNavigation:{kind:'active'}}:{})},'');
            window.historyLength=history.length;
            window.historyCalls=[];
            for (const key of ['pushState','replaceState','forward']) {
              const original=history[key].bind(history);
              history[key]=(...args)=>{historyCalls.push(key);return original(...args);};
            }
        }''', legacy)
        for f in styles: page.add_style_tag(content=(ROOT / f).read_text())
        for f in scripts: page.add_script_tag(content=(ROOT / f).read_text())
        assert page.evaluate('historyCalls') == []
        assert page.evaluate('history.length===historyLength')
        for view in ('cards', 'list', 'icons'):
            page.locator('#viewSelect').click()
            page.locator(f'#viewSelectMenu [data-value="{view}"]').click()
            expect(page.locator('#viewSelect')).to_have_attribute('data-value', view)
            for scenario in ('plain', 'filter', 'search'):
                if scenario == 'filter':
                    page.locator('#filterChips [data-type="tool"]').click()
                elif scenario == 'search':
                    page.locator('#searchInput').fill('Alpha')
                    page.locator('#searchInput').press('Enter')
                state = page.evaluate('({...BoilerRoom.state})')
                page.evaluate('history.back()')
                page.wait_for_function('history.state?.marker==="previous"')
                # Flush queued browser tasks, including any old forced-forward timer.
                page.evaluate('new Promise(resolve=>setTimeout(resolve,50))')
                assert page.evaluate('history.state.marker') == 'previous'
                assert page.evaluate('({...BoilerRoom.state})') == state
                expect(page.locator('#viewSelect')).to_have_attribute('data-value', view)
                assert page.evaluate('historyCalls') == []
                page.evaluate('history.go(1)')
                page.wait_for_function('history.state?.marker==="library"')
            page.locator('#searchClear').click()
            assert page.evaluate('historyCalls') == []
        assert page.evaluate('saved().libraryView') == 'icons'
        assert page.evaluate('history.length===historyLength')
        # Discover's independent preview entry still supports Back and Forward.
        page.locator('[data-section="discover"]').click()
        page.locator('.discover-thumb').first.click()
        expect(page.locator('.discover-preview-shell')).to_be_visible()
        assert page.evaluate('historyCalls') == ['pushState']
        page.evaluate('history.back()')
        expect(page.locator('.discover-preview-backdrop')).to_be_hidden()
        page.evaluate('history.go(1)')
        expect(page.locator('.discover-preview-shell')).to_be_visible()
        page.locator('.discover-preview-close').click()
        page.wait_for_function('history.state?.marker==="library" && !Object.keys(history.state).some(k=>k.toLowerCase().includes("preview"))')
        assert page.evaluate('historyCalls') == ['pushState']
        assert not errors, errors
        page.close()
    browser.close()
print('OK: native Back/Forward, all library views, filter/search preservation and Discover preview at 390/1280 px.')
