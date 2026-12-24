'use strict';

const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

async function checkBrowser() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const url = process.argv[2] || pathToFileURL(join(__dirname, 'index.html')).href;
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.addScriptTag({ url: new URL('browser-contact-center.js', url).href });
    const result = await page.locator('#cc-test-result').textContent();
    assert.match(result, /^PASS \d+$/);
    console.log('Browser scenarios:', result);

    // Simulate a failed optional script in this browser only.
    let intercepted = false;
    await page.route('**/contact-center.js*', route => {
      intercepted = true;
      return route.abort();
    });
    await page.reload({ waitUntil: 'load', timeout: 30000 });
    assert.ok(intercepted, 'The browser must request the contact center script');
    assert.equal(await page.locator('#trend svg.chart').count(), 1);
    assert.equal(await page.locator('#queue-list button').count(), 3);
    await page.locator('.cc-launch [data-tab="contact"]').click();
    assert.match(await page.locator('#module-panel').innerText(), /недоступен|загрузить/i);
    await page.locator('nav [data-view="portfolio"]').click();
    assert.equal(await page.locator('#module-panel tbody tr').count(), 7);
    await page.locator('#reset').click();
    assert.ok(await page.locator('#dashboard').isVisible());
    assert.deepEqual(errors, []);
    console.log('PASS dashboard, portfolio and reset without contact-center.js');
  } finally {
    await browser.close();
  }
}

checkBrowser().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
