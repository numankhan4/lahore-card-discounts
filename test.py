"""Run before every push: python3 test.py  (needs: pip install playwright; playwright install chromium)"""
import asyncio, pathlib
from playwright.async_api import async_playwright
URL = pathlib.Path(__file__).with_name('index.html').resolve().as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); c = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Karachi')
        g = await c.new_page(); errors = []
        g.on('pageerror', lambda e: errors.append(str(e)))
        g.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'no row' in m.text else None)
        await g.goto(URL, wait_until='domcontentloaded')
        for card in ['', 'A', 'B', 'S']:
            await g.click(f'[data-c="{card}"]'); n = []
            for day in ['', *'1234567']:
                await g.click(f'[data-d="{day}"]'); n.append(await g.inner_text('#n'))
            print(card or 'All cards', n)
        await g.click('[data-c=""]'); await g.click('[data-d=""]')
        total = await g.locator('h2 [data-n]').count(); assert total > 50, total
        for i in range(total):
            await g.locator('h2 [data-n]').nth(i).evaluate('x=>x.click()')
            text = await g.inner_text('#pb'); assert 'undefined' not in text and 'NaN' not in text, text[:200]
            await g.click('#shut')
        await g.fill('#bill', '15000'); assert 'Save Rs' in await g.inner_text('#list')
        assert await g.evaluate('document.documentElement.scrollWidth') <= 390
        await g.screenshot(path='/tmp/app.png'); assert not errors, errors
        print('OK', total, 'places'); await b.close()
asyncio.run(main())
