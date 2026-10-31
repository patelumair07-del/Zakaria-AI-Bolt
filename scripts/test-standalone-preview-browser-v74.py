"""Chromium smoke test for the standalone v32 demo only, NOT the built React app."""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
HTML = Path(__file__).resolve().parent.parent / 'Zakaria-AI-Website-Preview.html'
SCREENSHOT = Path('/mnt/data/zakaria-v74-browser-preview.png')
async def main():
    checks = 0
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote'])
        try:
            page = await browser.new_page(viewport={'width':1280,'height':900})
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            await page.set_content(HTML.read_text(encoding='utf-8'),wait_until='domcontentloaded')
            assert await page.locator('h1').count() == 1; checks+=1
            assert 'Zakaria AI' in await page.title(); checks+=1
            assert await page.locator('#chatForm').count() == 1;checks+=1
            assert await page.locator('#journeyProgress').count() == 1;checks+=1
            await page.locator('[data-step-toggle="0"]').click()
            assert await page.locator('#journeyProgress').get_attribute('aria-valuenow') == '1';checks+=1
            await page.locator('[data-step-toggle="0"]').click()
            assert await page.locator('#journeyProgress').get_attribute('aria-valuenow') == '0';checks+=1
            await page.locator('#chatInput').fill('What is salah?')
            await page.locator('#chatForm button[type=submit]').click()
            assert 'What is salah?' in await page.locator('#chatContent').inner_text();checks+=1
            await page.locator('#clearChat').click()
            assert 'What is salah?' not in await page.locator('#chatContent').inner_text();checks+=1
            assert not errors, errors;checks+=1
            await page.screenshot(path=str(SCREENSHOT),full_page=True)
            await page.set_viewport_size({'width':390,'height':844})
            assert await page.locator('#chatForm').count() == 1;checks+=1
            horizontal_overflow = await page.evaluate('document.documentElement.scrollWidth > window.innerWidth + 2')
            assert not horizontal_overflow, 'Mobile preview horizontally overflows';checks+=1
            print(f'Standalone demo Chromium browser checks: {checks}/{checks} passed.')
            print('Scope: standalone visual preview only, not React, Supabase, or live AI.')
        finally:
            await browser.close()
asyncio.run(main())
