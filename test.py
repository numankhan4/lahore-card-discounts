"""Phone-size browser test. Run before every push: python3 check.py && python3 test.py
Needs: pip install playwright; playwright install chromium"""
import asyncio, functools, http.server, pathlib, threading
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errors = []
        async def phone(**k):
            c = await b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Asia/Karachi', **k); g = await c.new_page()
            g.on('pageerror', lambda e: errors.append(str(e))); g.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            return c, g
        wide = lambda g: g.evaluate('document.documentElement.scrollWidth')
        c, g = await phone(); asked = []
        g.on('request', lambda r: asked.append(r.url) if 'offers/' in r.url else None)
        # first visit: choose cards
        await g.goto(URL); await g.wait_for_selector('#go'); assert await g.is_disabled('#go'); await g.screenshot(path='/tmp/app-1.png')
        own = ['alfalah-premier-visa-signature-debit', 'bop-mastercard-world-credit', 'sc-mastercard-platinum-credit']
        for i in own: await g.check(f'[value="{i}"]')
        await g.click('#go'); await g.wait_for_selector('#list li')
        assert len(asked) == len(own), asked  # only the person's own cards are downloaded
        for card in ['', *own]:
            await g.click(f'[data-c="{card}"]'); n = []
            for day in ['', *'1234567']: await g.click(f'[data-d="{day}"]'); n.append(await g.inner_text('#n'))
            print(card or 'All my cards', n)
        # every day: the same as counting the data, and a day button switches it off
        import json
        days = {i: {n for n, o in json.loads((ROOT / f'data/offers/{i}.json').read_text())['offers'].items() if o[1] == '1234567'} for i in own}
        await g.click('[data-c=""]'); await g.click('[data-d="1234567"]'); assert await g.inner_text('#n') == f'{len(set.union(*days.values()))} places, every day', await g.inner_text('#n')
        assert await g.locator('#list li').count() == await g.locator('#list li:has-text("Every day")').count(); assert await wide(g) <= 390; print(await g.inner_text('#n')); await g.evaluate('scrollTo(0,0)'); await g.screenshot(path='/tmp/app-9.png')
        await g.click('[data-d="6"]'); assert await g.get_attribute('[data-d="1234567"]', 'aria-pressed') == 'false'
        # long list loads while scrolling; every place opens
        await g.click('[data-c=""]'); await g.click('[data-d=""]'); total = int((await g.inner_text('#n')).split()[0])
        for _ in range(40):
            if await g.locator('#list li').count() >= total: break
            await g.evaluate('scrollTo(0,document.body.scrollHeight)'); await g.wait_for_timeout(60)
        assert await g.locator('#list li').count() == total
        for i in range(total):
            await g.locator('h2 [data-n]').nth(i).evaluate('x=>x.click()')
            t = await g.inner_text('#pb'); assert 'undefined' not in t and 'NaN' not in t, t[:200]; await g.click('#shut')
        # bill, filters, search, saved
        await g.evaluate('scrollTo(0,0)'); await g.fill('#bill', '15000'); assert 'Save Rs' in await g.inner_text('#list'); await g.screenshot(path='/tmp/app-2.png')
        await g.click('#more'); await g.select_option('#area', 'Johar Town'); await g.click('#done'); print('Johar Town', await g.inner_text('#n')); await g.click('#clear')
        # breakfast filter and phone numbers
        await g.click('#more'); await g.click('#bfb'); await g.click('#done'); nb = await g.locator('#list li').count(); assert nb and nb == await g.locator('#list li:has-text("Breakfast")').count(); print('Breakfast', await g.inner_text('#n'))
        assert await g.locator('[data-u="bf"]').count() == 1; await g.evaluate('scrollTo(0,0)'); await g.screenshot(path='/tmp/app-11.png'); await g.click('#clear'); assert await g.locator('[data-u="bf"]').count() == 0
        assert await g.locator('#list .cl a[href^="tel:+92"]').count(); await g.fill('#q', 'eggspectation'); await g.wait_for_selector('[data-u="q"]'); await g.locator('h2 [data-n]').first.click()
        assert await g.locator('#pb a.ctop[href^="tel:+92"]').count() == 1; await g.screenshot(path='/tmp/app-13.png'); t = await g.inner_text('#pb'); assert '+92' in t and 'Breakfast' in t and 'Opens 8 AM' in t, t; await g.locator('#pb h3:has-text("Call")').scroll_into_view_if_needed(); await g.screenshot(path='/tmp/app-12.png'); await g.click('#shut'); await g.click('#clear')
        await g.fill('#q', 'packages mall'); await g.wait_for_selector('[data-u="q"]'); print('Packages Mall', await g.inner_text('#n')); await g.click('#clear')
        await g.locator('[data-s]').first.click(); await g.click('#fav'); assert await g.inner_text('#n') == '1 place'; await g.click('#fav')
        assert await wide(g) <= 390
        # near me: refused, then allowed at Emporium Mall, then off
        await g.evaluate('scrollTo(0,0)'); await g.click('#near'); await g.wait_for_function("document.getElementById('geo').textContent.startsWith('Location is off')"); assert await g.locator('#list li').count()
        await c.grant_permissions(['geolocation']); await c.set_geolocation({'latitude': 31.4677, 'longitude': 74.2660})
        await g.click('#near'); await g.wait_for_selector('#near[aria-pressed="true"]'); await g.click('[data-d=""]')
        d = await g.evaluate("[...document.querySelectorAll('#list li')].map(l=>{const m=l.innerText.match(/([\\d.]+) (k?m) away/);return m[1]*(m[2]=='m'?.001:1)})")
        assert d == sorted(d) and d[0] < .2, d; print('near', d[:8]); await g.evaluate('scrollTo(0,0)'); assert await wide(g) <= 390; await g.click('[data-d="6"]'); await g.screenshot(path='/tmp/app-6.png')
        await g.locator('[data-b]').first.click(); assert 'away' in await g.inner_text('#pb .br li'); await g.screenshot(path='/tmp/app-7.png'); await g.click('#shut')
        await g.click('#near'); assert await g.get_attribute('#near', 'aria-pressed') == 'false'
        # perks: the plan, each card, the sums, ticks that stay
        await g.click('nav [href="#perks"]'); await g.wait_for_selector('#plan li'); await g.screenshot(path='/tmp/app-8.png', full_page=True)
        t = await g.inner_text('#plan'); assert 'BOP World' in t and '12,000 a year' in t, t
        await g.fill('#spend', '170000'); t = await g.inner_text('#plan'); assert '45,400 a year' in t, t  # 20,400 in points and the 25,000 fee
        await g.click('[data-v="100000"]')
        for i in own:
            await g.click(f'#perks [data-v="{i}"]'); t = await g.inner_text('#perks'); assert 'undefined' not in t and 'NaN' not in t and 'null' not in t; assert await wide(g) <= 390
            await g.screenshot(path=f'/tmp/perk-{own.index(i)}.png', full_page=True)
        assert '19 months' in t, t
        await g.locator('.todo input').first.check(); assert (await g.inner_text('#count')).startswith('1 of 3'); await g.reload(); await g.wait_for_selector('#count'); assert (await g.inner_text('#count')).startswith('1 of 3')
        # better card
        await g.click('nav [href="#better"]'); await g.wait_for_selector('.opt', state='attached'); t = await g.inner_text('#better'); assert 'undefined' not in t and 'NaN' not in t
        assert await wide(g) <= 390; print(await g.locator('.opt').count(), 'cards to compare'); await g.screenshot(path='/tmp/app-3.png', full_page=True); await g.click(f'[data-k="from"][data-v="{own[2]}"]'); await g.screenshot(path='/tmp/app-5.png', full_page=True)
        for i in own: await g.click(f'[data-k="from"][data-v="{i}"]'); print(i, await g.locator('#better>.opt .why').all_inner_texts(), await g.locator('.less .opt').count(), 'folded')
        await g.click('nav [href="#cards"]'); await g.wait_for_selector('#share'); await g.screenshot(path='/tmp/app-4.png')
        # a new card, then straight to its discounts
        box = await g.locator('#see').bounding_box(); menu = await g.locator('nav').bounding_box(); assert box['y'] + box['height'] <= menu['y'] and box['y'] > 0, 'button hidden by the menu'
        await g.check('[value="hbl-visa-infinite-credit"]'); await g.click('#see'); await g.wait_for_selector('#list li'); assert await g.locator('[data-c="hbl-visa-infinite-credit"]').count() == 1 and await g.evaluate('scrollY') == 0
        await g.click('nav [href="#cards"]'); await g.wait_for_selector('#see')
        for x in await g.locator('#mine .own input').all():
            if await x.is_checked(): await x.uncheck()
        assert await g.inner_text('#see') == 'Show every card'
        for i in own: await g.check(f'[value="{i}"]')
        assert await g.inner_text('#see') == 'Show my discounts'
        # opens again without internet
        await g.goto(URL); await g.wait_for_selector('#list li'); await g.evaluate('navigator.serviceWorker.ready'); await g.goto(URL + '#better'); await g.reload(); await g.wait_for_selector('.opt', state='attached')
        await g.goto(URL + '#eat'); await g.reload(); await g.wait_for_selector('#list li'); assert not errors, errors
        await c.set_offline(True); await g.reload(); await g.wait_for_selector('#list li'); errors.clear()
        # counting visits: off while there is no id; with one, only the agreed facts leave the phone
        src = (ROOT / 'js/track.js').read_text(); c, g = await phone(service_workers='block'); sent = []
        import json, re
        async def umami(r): sent.append(json.loads(r.request.post_data)['payload']); await r.fulfill(status=200, body='{}')
        await g.route('**/api/send', umami)
        body = re.sub(r"const SITE = '.*?'", "const SITE = 'test'", src).replace("location.hostname === 'numankhan4.github.io'", 'true')
        await g.route('**/js/track.js', lambda r: r.fulfill(body=body, content_type='text/javascript'))
        await g.goto(URL); await g.check(f'[value="{own[1]}"]'); await g.click('#go'); await g.wait_for_selector('#list li'); await g.fill('#bill', '98765'); await g.fill('#q', 'sushi'); await g.wait_for_timeout(200)
        await g.locator('h2 [data-n]').first.click(); await g.click('#shut'); await g.click('nav [href="#cards"]'); await g.wait_for_selector('#count-me'); await g.wait_for_timeout(200)
        assert [x.get('name', x['url']) for x in sent] == ['/cards', 'First setup done', '/eat', 'Place opened', '/cards'], sent
        assert len({x['id'] for x in sent}) == 1; all_sent = json.dumps(sent); assert not any(x in all_sent for x in ('98765', 'sushi', 'bop', 'BOP')), all_sent
        await g.locator('#count-me').scroll_into_view_if_needed(); await g.click('details.plain summary'); await g.screenshot(path='/tmp/app-10.png'); await g.uncheck('#count-me'); n = len(sent); await g.click('nav [href="#eat"]'); await g.wait_for_selector('#list li'); await g.wait_for_timeout(200); assert len(sent) == n, 'switched off but still sent'
        assert await g.evaluate("JSON.parse(localStorage['lahore-cards']).length") == 1; print('counting OK')
        # no card, and a date after the offers end
        c, g = await phone(color_scheme='dark'); await g.goto(URL); await g.click('#skip'); await g.wait_for_selector('#list li'); await g.click('[data-d=""]'); print('Every card', await g.inner_text('#n')); await g.click('nav [href="#better"]'); await g.wait_for_selector('#pick'); await g.click('nav [href="#perks"]'); await g.wait_for_selector('#pick2')
        # perks of every card
        c, g = await phone(); await g.goto(URL); await g.wait_for_selector('#go'); [await x.check() for x in await g.locator('#mine input').all()]; await g.click('#go'); await g.click('nav [href="#perks"]'); await g.wait_for_selector('#plan li')
        for x in await g.locator('#perks .cd button').all(): await x.click(); t = await g.inner_text('#perks'); assert 'undefined' not in t and 'NaN' not in t and 'null' not in t, t
        c, g = await phone(); await g.clock.set_fixed_time('2027-06-30T12:00:00+05:00'); await g.goto(URL); await g.check(f'[value="{own[2]}"]'); await g.click('#go'); await g.wait_for_selector('#none:not([hidden])'); print('After the end date:', await g.inner_text('#none'))
        assert not errors, errors
        print('OK'); await b.close()
asyncio.run(main())
