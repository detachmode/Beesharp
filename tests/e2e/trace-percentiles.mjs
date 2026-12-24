// Use a run with several saved examples of one endpoint. Set SPAN_NAME to its waterfall operation name.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'https://localhost:7050';
const name = process.env.SPAN_NAME ?? 'POST /charge';
const browser = await chromium.launch();
try {
    for (const width of [1440, 390]) {
        const page = await browser.newPage({ ignoreHTTPSErrors: true, viewport: { width, height: 900 }, hasTouch: width < 500 });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        const run = process.env.RUN_ID ?? (await (await page.request.get(base + '/api/runs?limit=1')).json())[0].runId;
        const path = '/traces?run=' + encodeURIComponent(run);
        const index = await (await page.request.get(base + '/api/runs/' + encodeURIComponent(run) + '/traces')).json();
        const bee = Number(process.env.BEE ?? index.at(-1).sequence + 1);
        await page.goto(base + path + '&bee=' + bee);
        const row = page.locator('.tx-item').filter({ hasText: name }).first();
        if (width < 500) await row.tap();
        else await row.click();
        const panel = page.getByRole('region', { name: 'Span details' });
        const buttons = panel.locator('.tx-ranks button');
        await buttons.first().waitFor();
        assert.deepEqual(await buttons.locator('span').allTextContents(), ['P50', 'P95', 'P99']);
        const jump = panel.locator('.tx-ranks button:enabled').first();
        assert(await jump.count(), 'Choose a trace with another saved example');
        const rank = await jump.locator("span").innerText();
        await jump.click();
        const table = panel.getByRole('table', { name: 'Compare span durations' });
        await table.waitFor();
        assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth));
        const target = new URL(page.url()).searchParams;
        assert(target.get('branch'));
        assert.equal(target.get('branch'), target.get('span'));
        const pairs = page.locator('.tx-pair');
        assert.equal(await pairs.count(), await table.locator('tbody tr').count());
        await pairs.first().waitFor();
        const lanes = pairs.first().locator('.tx-lane');
        assert.deepEqual(await lanes.locator('small').allTextContents(), ['B' + bee, rank]);
        const original = await lanes.first().locator('i').boundingBox();
        const example = await lanes.last().locator('i').boundingBox();
        assert.equal(original.x, example.x, 'branch roots start together');
        assert(original.y < example.y, 'original above percentile');
        assert.equal(new URL(await lanes.first().getAttribute('href'), base).searchParams.get('bee'), String(bee));
        assert.equal(new URL(await lanes.last().getAttribute('href'), base).searchParams.get('bee'), target.get('bee'));
        assert(await pairs.evaluateAll(rows => rows.every(row =>
            row.querySelectorAll('.tx-lane').length === 2 && row.scrollWidth <= row.clientWidth)));
        const amounts = table.locator('tbody tr').first().getByRole('link');
        assert.equal(await amounts.count(), 2);
        assert.equal(new URL(await amounts.first().getAttribute('href'), base).searchParams.get('bee'), String(bee));
        await panel.getByRole('button', { name: '← Original B' + bee, exact: true }).click();
        await page.waitForURL(url => url.searchParams.get('bee') === String(bee) && !url.searchParams.has('branch'));
        await buttons.first().waitFor();
        assert.equal(await table.count(), 0);
        assert.equal(await pairs.count(), 0);
        assert.deepEqual(errors, []);
        await page.close();
    }
} finally {
    await browser.close();
}
