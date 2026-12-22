// Run against a published client, e.g. BASE_URL=http://localhost:5411 node side-panels.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:5411';
const browser = await chromium.launch();
try {
    const page = await browser.newPage({ viewport: { width: 1640, height: 920 } });
    await page.addInitScript(() => localStorage.setItem('perftool.fakeMode', 'true'));

    async function check(key, selector, distance = 50) {
        const panel = page.locator(selector).first();
        const edge = page.locator('.sb-' + key);
        const grip = edge.locator('[role=separator]');
        const button = edge.locator('button');
        const width = async () => Math.round((await panel.boundingBox())?.width ?? 0);
        await page.waitForSelector('.sb-' + key + ' [aria-valuenow]');
        await page.waitForTimeout(300); // allow fixed panels to slide into place
        const rect = await panel.boundingBox();
        const box = await grip.boundingBox();
        const sign = await edge.evaluate(el => el.classList.contains('sb-left') ? 1 : -1);
        const x = box.x + box.width / 2, y = box.y + box.height * .32;
        assert(Math.abs(x - rect.x - (sign === 1 ? rect.width : 0)) < 10, key + ' edge alignment');
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + sign * distance, y, { steps: 6 });
        await page.mouse.up();
        const wider = await width();
        assert(Math.abs(wider - rect.width - distance) < 2, key + ' drag');
        if (key.startsWith('scn-')) {
            // A second drag can produce a browser double-click at release.
            await page.mouse.down({ clickCount: 2 });
            await page.mouse.move(x + sign * (distance + 12), y);
            await page.mouse.up({ clickCount: 2 });
            assert.equal(await width(), wider + 12, key + ' rapid release');
            await page.mouse.down();
            await page.mouse.move(x + sign * distance, y);
            await page.mouse.up();
        }
        await button.click();
        await page.waitForTimeout(300);
        assert(await width() <= 60, key + ' collapse');
        await button.click();
        await page.waitForTimeout(300);
        assert.equal(await width(), wider, key + ' restore');
        await grip.press(sign === 1 ? 'ArrowLeft' : 'ArrowRight');
        await page.waitForTimeout(300);
        assert.equal(await width(), wider - 16, key + ' keyboard');
    }

    await page.goto(base + '/scenario/1');
    await check('workspace', '.workspace-rail');
    await check('scn-left', '.scn-left');
    await check('scn-right', '.scn-right', 550);
    const saved = await page.locator('.sb-scn-left [role=separator]').getAttribute('aria-valuenow');
    await page.reload();
    await page.waitForSelector(`.sb-scn-left [aria-valuenow="${saved}"]`);
    await page.goto(base + '/logs');
    await check('logs-left', '.lg-filters');
    await page.locator('.lg-bee').first().click();
    await check('bee-side', '.bee-side');
    await page.goto(base + '/calls');
    await check('calls-left', '.cl-left');
    await page.locator('.cl-ep').first().click();
    await check('call-detail', '.cl-detail');
    await page.goto(base + '/editor');
    await check('ed-try', '.ed-try');
    await page.goto(base + '/traces');
    await check('tx-rail-w', '.tx-rail');
    await page.goto(base + '/environments');
    await check('env-list', '.env-list');
    await page.goto(base + '/3d');
    await check('inspector', '.v3d-sidebar');
    await page.goto(base + '/plans/edit');
    await page.locator('.pe-card').first().click();
    await check('ed-side', '.ed-side');
} finally {
    await browser.close();
}
