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
        const toolbar = page.locator('.tx-controls');
        const pairs = page.locator('.tx-pair');
        await pairs.first().waitFor();
        assert.equal(await panel.count(), 0);
        assert.equal(await toolbar.locator('[aria-pressed=true] span').innerText(), rank);
        assert(await toolbar.evaluate(el => el.scrollWidth <= el.clientWidth));
        const target = new URL(page.url()).searchParams;
        assert(target.get('branch'));
        assert.equal(target.get('branch'), target.get('span'));
        const lanes = pairs.first().locator('.tx-lane');
        assert.match(await lanes.first().getAttribute('aria-label'), new RegExp('^Original B' + bee + ' '));
        assert((await lanes.last().getAttribute('aria-label')).startsWith(rank + ' B'));
        const durations = (await lanes.locator('.tx-time').allInnerTexts()).map(parseFloat);
        const change = parseFloat(await pairs.first().locator('.tx-change').innerText());
        assert(Math.abs(change - (durations[1] - durations[0])) < 0.02);
        const original = await lanes.first().locator('i').boundingBox();
        const example = await lanes.last().locator('i').boundingBox();
        assert.equal(original.x, example.x, 'branch roots start together');
        assert(original.y < example.y, 'original above percentile');
        const comparisonUrl = page.url();
        const originalId = index.find(item => item.sequence === bee - 1).traceId;
        const exampleId = index.find(item => item.sequence === Number(target.get('bee')) - 1).traceId;
        for (const [lane, id] of [[lanes.first(), originalId], [lanes.last(), exampleId]]) {
            await lane.click();
            await panel.waitFor();
            assert.equal(page.url(), comparisonUrl);
            assert.equal(await lane.getAttribute('aria-pressed'), 'true');
            assert.deepEqual(await panel.locator('.tx-id code').allTextContents(),
                [id, await lane.locator('i').getAttribute('data-span-bar')]);
            assert((await panel.boundingBox()).y >= (await page.locator('.tx-list').boundingBox()).y);
            assert.equal(await toolbar.locator('[aria-pressed=true] span').innerText(), rank);
        }
        await panel.getByRole('button', { name: 'Close span details' }).click();
        await panel.waitFor({ state: 'hidden' });
        assert.equal(page.url(), comparisonUrl);
        assert(await pairs.evaluateAll(rows => rows.every(row =>
            row.querySelectorAll('.tx-lane').length === 2 && row.scrollWidth <= row.clientWidth)));
        await toolbar.getByRole('button', { name: 'Original B' + bee, exact: true }).click();
        await page.waitForURL(url => url.searchParams.get('bee') === String(bee) && !url.searchParams.has('branch'));
        await buttons.first().waitFor();
        assert.equal(await pairs.count(), 0);
        assert.deepEqual(errors, []);
        await page.close();
    }
} finally {
    await browser.close();
}
