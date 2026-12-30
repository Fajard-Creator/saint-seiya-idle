"""Verifica artes, seleção e material 3D com um save descartável."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv('KLEOS_ENTRY', 'http://127.0.0.1:8215/') + '?semAbertura=1'
trajes = 'kallias phaedra theron leandros hades zeus poseidon'.split()
herois = 'ianthe myron damon eudora lykos'.split()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, service_workers='block')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('https://**/*', lambda route: route.abort())
    page.goto(url)
    page.evaluate("""ids => {
        closeModal();
        for (const k of ids) S.owned[k] ??= {lvl:1, stars:1, eq:{}};
        openScreen('personagens');
    }""", herois + trajes)
    assert not page.evaluate("performance.getEntriesByType('resource').some(r => r.name.includes('assets/arte150/'))")
    for screen, name in [('atividades','atividades'), ('gacha','oraculo'), ('mercado','mercado')]:
        with page.expect_response('**/arte150/' + name + '.webp') as bg:
            page.evaluate('s => openScreen(s)', screen)
        assert bg.value.ok
    for k in herois + trajes:
        page.evaluate('k => openDetail(k)', k)
        page.locator('.arte-abrir').click()
        buttons = page.locator('.arte-visor nav button')
        assert buttons.count() == (5 if k in herois else 4)
        for button in buttons.all():
            button.click()
            page.locator('.arte-visor img').evaluate('img => img.decode()')
            assert button.get_attribute('aria-pressed') == 'true'
        if k in herois:
            page.keyboard.press('Escape')
        else:
            page.locator('.arte-vestir').click()
            assert page.locator('.traje.on').get_attribute('data-t') == 'arte150-' + k
    page.reload()
    page.evaluate("""async ids => {
        closeModal();
        await loadThree();
        for (const k of ids) {
            if (!await pele3dCarregar(k)) throw Error(k);
            const mesh = pele3dCriar(THREE, k);
            const material = mesh.material.userData;
            if (material.traje !== 'arte150-' + k || !material.U.uTA.value.w) throw Error(k);
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        openDetail('kallias');
    }""", trajes)
    page.set_viewport_size({'width': 844, 'height': 390})
    page.locator('.arte-abrir').click()
    assert page.locator('.arte-visor').evaluate('(e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight')
    page.locator('.arte-vestir').click()
    assert page.evaluate("pele3dTraje('kallias') === 'origem' && pele3dTraje('zeus') === 'arte150-zeus'")
    page.evaluate("openDetail('chloris')")
    assert page.locator('.traje').count() == 4 and not page.locator('.arte-abrir').count()
    assert not errors, errors
    browser.close()
