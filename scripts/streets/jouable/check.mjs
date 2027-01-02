// Exercise the exported file without a server, a previous visit or an HTTP cache.
import assert from 'node:assert/strict';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { loadavg } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(process.argv[2]), dir = root + '/jouable', file = dir + '/index.html';
const out = root + '/detail/page-b/jeu';
await mkdir(out, { recursive: true });
assert.deepEqual(await readdir(dir), ['index.html']);
const bytes = (await stat(file)).size;
assert(bytes <= 32_000_000);
const browser = await chromium.launch({
  executablePath: process.env.BROWSER,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--disable-background-networking'],
});
const phone = { width: 390, height: 844 }, tablet = { width: 1024, height: 768 };
try {
  const page = await browser.newPage({ viewport: phone, locale: 'fr-FR', isMobile: true, hasTouch: true, offline: true });
  page.setDefaultTimeout(18000);
  const errors = [], requests = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  page.on('console', e => { if (e.type() === 'error') { errors.push(e.text()); console.error(e.text()); } });
  page.on('request', r => requests.push(r.url()));
  await page.addInitScript(() => {
    // The camera uniform lets us distinguish a running kart from a static frame.
    const proto = WebGL2RenderingContext.prototype, eyes = new WeakSet();
    const locate = proto.getUniformLocation, set = proto.uniformMatrix4fv;
    proto.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (name === 'view' && location) eyes.add(location);
      return location;
    };
    // The unlit shader can omit the eye uniform. Every driving shader
    // uses the view matrix. Invert the rigid transform to find the eye.
    proto.uniformMatrix4fv = function(location, transpose, m, ...args) {
      if (eyes.has(location)) {
        const coord = i => -m[i] * m[12] - m[i + 1] * m[13] - m[i + 2] * m[14];
        window.eyes.push([coord(0), coord(8)]);
      }
      return set.call(this, location, transpose, m, ...args);
    };
  });
  await page.goto(pathToFileURL(file).href);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.locator('nav button:visible').count(), 4);
  const client = await page.context().newCDPSession(page);
  const shot = name => page.screenshot({ path: out + '/' + name + '.jpg', quality: 85 });
  const layouts = [], records = {};
  for (const [width, height] of [[320, 568], [568, 320], [768, 1024], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const fits = await page.locator('nav button').evaluateAll(buttons => buttons.every(button => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
        && button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight;
    }));
    assert(fits, 'Course choice clipped at ' + width + ' × ' + height);
    layouts.push([width, height]);
  }
  const grid = async () => {
    await page.waitForFunction(() => window.eyes.length > 3 || !!document.querySelector('main:not([hidden])'));
    assert(await page.isVisible('canvas'), errors.join(' '));
  };
  for (const [i, id] of ['opera', 'iles', 'montmartre', 'invalides'].entries()) {
    const viewport = i % 2 ? tablet : phone;
    await page.setViewportSize(viewport);
    if (i < 2) await shot(i ? 'choix-tablette' : 'choix-mobile');
    const load = loadavg();
    await page.evaluate(() => { window.eyes = []; });
    await page.locator('[data-id=' + id + ']').tap();
    await grid();
    console.log('grid',id,load);
    const box = await page.locator('canvas').boundingBox();
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
    const touch = (type, t) => client.send('Input.dispatchTouchEvent', { type,
      touchPoints: t ? [{ x: box.x + t * box.width, y: box.y + box.height * .72 }] : [] });
    await touch('touchStart', .22);
    await touch('touchMove', .48);
    await page.waitForTimeout(650);
    await touch('touchEnd');
    // Track the countdown separately from travel. On software WebGL a large
    // viewport can take several wall-clock seconds per simulation second.
    const progress = () => page.evaluate(() => ({ viewUpdates: window.eyes.length, first: window.eyes[0],
      latest: window.eyes.at(-1), panel: document.querySelector('aside').hidden ? '' : document.querySelector('h2').textContent }));
    try {
      await page.waitForFunction(() => window.eyes.length > 30);
      console.log('countdown', id, await progress());
      await page.waitForFunction(() => {
        const [x, z] = window.eyes[0], [u, v] = window.eyes.at(-1);
        return Math.hypot(x - u, z - v) > 12;
      });
    } catch (err) {
      console.error(id, await progress());
      await shot(id + '-stop');
      throw err;
    }
    await shot(id);
    // Exercise the wheel again once the kart is moving. The first gesture
    // can be entirely inside the countdown, especially on a slow device.
    const moving = await progress();
    await touch('touchStart', .32);
    await touch('touchMove', .4);
    await page.waitForFunction(n => window.eyes.length > n + 3, moving.viewUpdates);
    await shot('direction-' + id);
    await touch('touchEnd');
    if (i === 2) {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForFunction(() => document.querySelector('canvas').width > document.querySelector('canvas').height);
      await shot('rotation');
    }
    await page.tap('#pause');
    await page.waitForSelector('#continue:visible');
    const count = await page.evaluate(() => window.eyes.length);
    await page.waitForTimeout(220);
    assert.equal(await page.evaluate(() => window.eyes.length), count);
    if (i === 1) {
      await page.tap('#image');
      assert.equal(await page.getAttribute('#image', 'aria-pressed'), 'false');
    }
    await page.tap('#continue');
    await page.waitForFunction(n => window.eyes.length > n + 2, count);
    records[id] = { viewport, steeringAt: moving.viewUpdates, load, endLoad: loadavg(), ...await page.evaluate(() => ({
      viewUpdates: window.eyes.length, first: window.eyes[0], last: window.eyes.at(-1),
      error: document.querySelector('canvas').getContext('webgl2').getError(),
    })) };
    console.log(id, records[id]);
    assert.equal(records[id].error, 0);
    await page.tap('#pause');
    if (i === 1) await page.tap('#image');
    if (i === 0) {
      await page.evaluate(() => { window.eyes = []; });
      await page.tap('#again');
      await grid();
      await page.tap('#pause');
    }
    await page.tap('#back');
    await page.waitForSelector('nav:visible');
  }
  assert.deepEqual(requests, [pathToFileURL(file).href]);
  assert.deepEqual(errors, []);
  await writeFile(out + '/controle.json', JSON.stringify({ bytes, requests, errors, layouts, records }, null, 2));
} finally {
  await browser.close();
}
