import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import playwrightPkg from '../../../node_modules/playwright/index.js';
const { chromium } = playwrightPkg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BEATFREEZE_DIR = path.resolve(__dirname, '..');

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.md': 'text/markdown; charset=utf-8',
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const filePath = path.join(rootDir, reqPath === '/' ? 'index.html' : reqPath);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
}

async function runProtocolSmoke(browser, targetUrl, label) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__BEATFREEZE_DIAG__);

  // Check zero horizontal overflow on desktop & mobile
  const deskOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(deskOverflow, false, `${label} desktop horizontal overflow`);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(mobOverflow, false, `${label} mobile 390px horizontal overflow`);
  await page.setViewportSize({ width: 1280, height: 800 });

  // Test challenge hash compatibility (legacy + v4 mixed + ghost score)
  await page.evaluate(() => { window.location.hash = '#b96-H1-H2-H4-F'; });
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().pendingChallenge?.rawHash === '#b96-H1-H2-H4-F');

  await page.evaluate(() => { window.location.hash = '#b104-H10-F6-D2-FB4-g55'; });
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().pendingChallenge?.ghostScore === 55);

  await page.click('#clearChallengeBtn');
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().pendingChallenge === null);

  // Switch groove, headwear, wrist hint, and Space accessibility guard
  await page.click('#grooveDeck [data-groove="Trap808"]');
  await page.click('#headwearDeck [data-headwear="Crown"]');
  await page.click('#wristHintToggleBtn');
  await page.click('#bpmDeck [data-bpm="104"]');
  await page.focus('#grooveDeck [data-groove="FunkOld"]');
  await page.keyboard.press('Space'); // Should toggle FunkOld, NOT start game since focus is on button
  const preState = await page.evaluate(() => window.__BEATFREEZE_DIAG__.getState());
  assert.equal(preState.phase, 'Idle', `${label} Space on button must not hijack start`);
  assert.equal(preState.headwear, 'Crown');
  assert.equal(preState.showWristHint, true);

  // Run Demo Solo through 20 beats (104 BPM -> ~11.6s) with ghost challenge loaded
  await page.evaluate(() => { window.location.hash = '#b104-H10-F6-D2-FB4-g50'; });
  await page.click('#demoSoloBtn');
  await page.click('#startGameBtn');
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().phase === 'Playing', null, { timeout: 8000 });
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().phase === 'Result', null, { timeout: 18000 });

  const soloResult = await page.evaluate(() => window.__BEATFREEZE_DIAG__.getState());
  assert.equal(soloResult.panels.length, 4);
  assert.ok(soloResult.shareSeed.rawHash.includes('-FB4-g'), 'Expected v4 share hash with FB4 & ghost score');

  // Verify 8 styles × 5 layouts + LRU cache <= 2
  const styleBtnIds = [
    'styleStickBtn',
    'styleAcidBtn',
    'styleCyberBtn',
    'stylePixelBtn',
    'styleGraffitiBtn',
    'styleHalftoneBtn',
    'styleDuotoneBtn',
    'styleVhsBtn',
  ];
  for (const id of styleBtnIds) {
    await page.click(`#${id}`);
  }
  const cacheOk = await page.evaluate(() =>
    window.__BEATFREEZE_DIAG__.getState().panels.every((p) => p.filterCacheSize <= 2)
  );
  assert.equal(cacheOk, true, `${label} LRU _filterCache exceeded max size 2`);

  const expectedDims = [
    ['preview2x2Btn', 1002, 1122],
    ['preview1x4Btn', 684, 2318],
    ['previewReceiptBtn', 880, null],
    ['previewMixtapeBtn', 1080, 1080],
    ['previewFilmBtn', 960, 1280],
  ];
  for (const [btnId, expW, expH] of expectedDims) {
    await page.click(`#${btnId}`);
    const dims = await page.evaluate(() => {
      const c = document.getElementById('comicPreviewCanvas');
      return { w: c.width, h: c.height };
    });
    assert.equal(dims.w, expW, `${label} ${btnId} width`);
    if (expH) assert.equal(dims.h, expH, `${label} ${btnId} height`);
  }

  // Test Flipbook modal blocks 'R' key
  await page.click('#openFlipbookBtn');
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(() => window.__BEATFREEZE_DIAG__.getState().phase), 'Result');
  await page.click('#closeFlipbookBtn');

  // Export both GIF modes and verify GIF89a header
  for (const modeBtn of ['gifModeFlipBtn', 'gifModeGridBtn']) {
    await page.click(`#${modeBtn}`);
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      page.click('#exportGifBtn'),
    ]);
    const tmpPath = await download.path();
    const header = fs.readFileSync(tmpPath).subarray(0, 6).toString('ascii');
    assert.equal(header, 'GIF89a', `${label} ${modeBtn} valid GIF89a`);
  }

  // Clear challenge & test Demo Duo + Y-pose restart flow
  await page.click('#backIdleBtn');
  await page.click('#clearChallengeBtn');
  await page.click('#demoDuoBtn');
  await page.click('#startGameBtn');
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().phase === 'Result', null, { timeout: 18000 });

  const duoResult = await page.evaluate(() => window.__BEATFREEZE_DIAG__.getState());
  const hasDuoMove = duoResult.panels.slice(0, 3).some((p) => p.round.isDuoPose === true);
  assert.equal(hasDuoMove, true, `${label} Demo Duo must include a DuoExclusive move`);

  // Verify Demo Y-gesture restart after 1.5s cooldown + drop-below-shoulder gate
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().readyForRetryGate === true, null, { timeout: 4000 });
  await page.evaluate(() => window.__BEATFREEZE_DIAG__.setDemoYGesture(true));
  await page.waitForFunction(() => window.__BEATFREEZE_DIAG__.getState().phase === 'Prepare', null, { timeout: 5000 });
  await page.click('#abortPlayBtn');

  assert.deepEqual(errors, [], `${label} console/page errors: ${errors.join('; ')}`);
  await context.close();
  console.log(`PASS: ${label}`);
}

const { server, url: httpUrl } = await startStaticServer(BEATFREEZE_DIR);
const fileUrl = `file://${path.join(BEATFREEZE_DIR, 'index.html')}`;

const browser = await chromium.launch({ headless: true });
try {
  await runProtocolSmoke(browser, fileUrl, 'file://');
  await runProtocolSmoke(browser, httpUrl, 'http://');
} finally {
  await browser.close();
  server.close();
}
