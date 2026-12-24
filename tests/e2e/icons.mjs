// Exercise the shared sprite with the seeded client run, without changing the server's plan.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:8080';
const browser = await chromium.launch();
try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => localStorage.setItem('perftool.fakeMode', 'true'));
    const icons = selector => page.locator(selector + ' .app-ico use').evaluateAll(
        nodes => nodes.map(node => node.getAttribute('href')));
    async function checkSprite() {
        const missing = await page.locator('.app-ico use').evaluateAll(nodes => nodes
            .map(node => node.getAttribute('href'))
            .filter(id => !document.getElementById(id.slice(1))));
        assert.deepEqual(missing, []);
    }

    await page.goto(base + '/overview');
    await page.waitForSelector('.hi-stat');
    assert.deepEqual(await icons('.hi-stat'), ['#ic-check', '#ic-fail', '#ic-clock']);
    assert.deepEqual(await icons('.workspace-nav [title="Runs"]'), ['#ic-runs']);
    assert.deepEqual(await icons('.run-context .nav-item.active'), ['#ic-chart']);
    await checkSprite();

    await page.goto(base + '/plans');
    await page.getByRole('button', { name: 'Configure', exact: true }).first().click();
    await page.getByRole('button', { name: /Start run/ }).first().click();
    await page.waitForSelector('.run-metrics');
    assert.deepEqual(await icons('.run-metrics-stats'), ['#ic-active', '#ic-fail', '#ic-clock']);
    assert.ok((await icons('.sc-card')).includes('#ic-active'));
    await checkSprite();
    await page.getByRole('button', { name: 'Pause run' }).first().click();
    await page.waitForSelector('.active-run.paused');
    assert.deepEqual(await icons('.active-run'), ['#ic-pause']);
    await page.getByRole('button', { name: 'Resume run' }).first().click();
    await page.waitForSelector('.active-run:not(.paused)');
    assert.deepEqual(await icons('.active-run'), ['#ic-active']);
    console.log('Verified navigation, results, active, paused and resumed icons.');
} finally {
    await browser.close();
}
