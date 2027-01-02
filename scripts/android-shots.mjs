// Takes the phone pictures of the store listings: the games in play, in the app of one game, on a
// portrait phone, in both languages. Run on the runner (the Android workflow) after `npm run build`
// and `bash scripts/chromium.sh`: the script serves the built site, drives each game with the
// browser of the tests and writes android/store/<id>/phone-<n>-<lang>.png (1080 x 1920).
//
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { RIDER_IDS } from '../src/games/par-les-cornes/riders.ts';
import { join } from 'node:path';
import { SETTLE_MS } from '../src/shell/settle.ts';
import { readGames, selectedGames } from './android-games.mjs';
import { FEATURE, makeStore } from './android-store.mjs';
import { startKartCarousel } from './kart-choices.mjs';

const root = join(import.meta.dirname, '..');
const STORE = 'android/store';

/** The phone of the captures: a portrait screen whose pixels are 1080 x 1920 (360 x 640 at 3x). */
export const PHONE = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true };
/** The size of a capture in pixels. */
export const pixelSize = (device) => ({
  width: device.viewport.width * device.deviceScaleFactor,
  height: device.viewport.height * device.deviceScaleFactor,
});
/** The languages of the listings, and the browser locale that selects each. */
export const LANGUAGES = [['fr', 'fr-FR'], ['en', 'en-GB']];
const TABLES = ['ile-au-tresor', 'vingt-mille-lieues', 'livre-de-la-jungle', 'belle-au-bois-dormant', 'thesee-et-le-minotaure'];

/** Each frame comes from a new round, with its own table, scenery, view or puzzle. */
/** @type {Record<string, { options: Record<string, string> }[]>} */
const SCENES = {
  flipper: [
    ...TABLES.map((table) => ({ options: { table, vue: '3d' } })),
    { options: { table: 'ile-au-tresor', vue: '2d' } },
  ],
  degringolade: [
    { bolide: 'frelon', circuit: 'paris', aspect: 'paris' },
    { bolide: 'bulldog', circuit: 'plage' },
    { bolide: 'lame', circuit: 'jungle' },
    { bolide: 'comete', circuit: 'col' },
    { bolide: 'frelon', circuit: 'paris', aspect: 'cartoon' },
    { bolide: 'comete', circuit: 'paris', aspect: 'paris1900' },
  ].map((track) => ({ options: { ...track, tours: '1', vitesse: 'fou' } })),
  'par-les-cornes': [
    ['sacha', 'tranquille'], ['tonnerre', 'vif'], ['plume', 'feroce'],
    ['banquise', 'tranquille'], ['tuba', 'vif'], ['sacha', 'feroce'],
  ].map(([qui, niveau]) => ({ options: { qui, niveau } })),
};

export const SHOTS = 6;

/** The pictures to take for the games of games.json: six per game, in both languages.
 * @param {{ id: string }[]} games
 */
export function plan(games, playBilling = false) {
  return games.flatMap((game) => {
    const scenes = SCENES[game.id];
    if (scenes?.length !== SHOTS) throw new Error(`${game.id}: expected ${SHOTS} capture scenes`);
    const billing = playBilling && game.id === 'flipper';
    return LANGUAGES.flatMap(([language, locale]) => scenes.map((scene, index) => ({
      ...scene, id: game.id, language, locale, billing,
      locked: billing && !['ile-au-tresor', 'vingt-mille-lieues'].includes(scene.options.table),
      file: join(STORE, game.id, `phone-${index + 1}-${language}.png`),
    })));
  });
}

/** The size written in a PNG header (IHDR), to check a capture before it goes to the store. */
export function pngSize(bytes) {
  if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

export async function startStoreScene(page, base, id, options, { billing = false, locked = false } = {}) {
  if (billing) {
    // Chromium's store captures have no Android launcher or Play purchaser.
    await page.addInitScript(() => {
      Object.defineProperty(document, 'referrer', { get: () => 'android-app://ca.senttech.games.flipper/' });
      const media = window.matchMedia.bind(window);
      window.matchMedia = query => query === '(display-mode: standalone)' ? { matches: true } : media(query);
    });
  }
  await page.goto(`${base}?app=${id}${billing ? '&billing=play' : ''}#/jeu/${id}`);
  if (id === 'par-les-cornes') await startSki(page, options);
  else await startSmallGame(page, id, options, locked);
  if (!locked) await page.locator('.stage canvas').waitFor({ state: 'visible', timeout: 30_000 });
}

async function startSki(page, options) {
  const play = page.locator('form button.g-play');
  const download = page.getByRole('button', { name: /^(Télécharger|Reprendre|Download|Resume) \(/ });
  const chooser = page.locator('.cornes-selection');
  const ready = play.or(chooser);
  await ready.or(download).first().waitFor();
  if (await download.isVisible()) await download.press('Enter');
  await ready.first().waitFor();
  if (!(await chooser.isVisible())) await play.press('Enter');
  const rider = RIDER_IDS.findIndex(id => id === options.qui);
  if (rider < 0) throw new Error(`Unknown ski rider: ${options.qui}`);
  await chooser.locator('.carousel__dots button').nth(rider).press('Enter');
  await chooser.locator(`.carousel__dots button:nth-child(${rider + 1})[aria-current="true"]`).waitFor();
  await waitForTap(page);
  const radio = `input[name="niveau"][value="${options.niveau}"]`;
  const difficulty = chooser.locator(radio);
  if (!(await difficulty.isChecked())) await chooser.locator('label').filter({ has: page.locator(radio) }).tap();
  if (!(await difficulty.isChecked())) throw new Error(`Ski difficulty was not selected: ${options.niveau}`);
  await chooser.locator('[data-round-confirm]').tap();
}

async function startSmallGame(page, id, options, locked) {
  await page.waitForFunction(() => {
    const button = document.querySelector('form button.g-play');
    return button instanceof HTMLButtonElement && !button.disabled;
  }, null, { timeout: 60_000 });
  const form = page.locator('form').filter({ has: page.locator('button.g-play') });
  for (const [name, value] of Object.entries(options)) {
    if (id === 'flipper' && name === 'table') continue;
    if (id === 'degringolade' && ['bolide', 'pilote', 'circuit'].includes(name)) continue;
    const group = form;
    const radioSelector = `input[name="${name}"][value="${value}"]`;
    const radio = group.locator(radioSelector);
    if (!(await radio.isChecked())) {
      const label = group.locator('label').filter({ has: page.locator(radioSelector) });
      // A choice can sit under the sticky Play dock until the page is scrolled.
      await label.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      await label.tap();
    }
    if (!(await radio.isChecked())) throw new Error(`${id}: could not choose ${name}=${value}`);
  }
  await form.locator('button.g-play').tap({ timeout: 60_000 });
  if (id === 'degringolade') await startKartCarousel(page, options);
  if (id === 'flipper') {
    const chooser = page.locator('.flipper-selection');
    const index = await chooser.locator(`[data-table-choice="${options.table}"]`).evaluate(element =>
      [...element.parentElement.children].indexOf(element));
    // The start screen can still be guarding the first tap on a chooser control.
    await waitForTap(page);
    await chooser.locator('.carousel__dots button').nth(index).tap();
    const selected = page.locator(`.flipper-selection[data-table="${options.table}"]`);
    if (locked) {
      await selected.locator('.flipper-selection-foot p').filter({ hasText: '🔒' }).waitFor();
      if (await selected.locator('[data-round-confirm="table"]').count()) throw new Error('Locked table can start a round');
    } else {
      await selected.locator('[data-round-confirm="table"]').tap();
    }
  }
}

function waitForTap(page) {
  return page.evaluate(delay => new Promise(resolve => {
    requestAnimationFrame(() => setTimeout(resolve, delay));
  }), SETTLE_MS + 20);
}

async function featureScene(browser, base, id, language) {
  const [, locale] = LANGUAGES.find(([key]) => key === language);
  const context = await browser.newContext({ bypassCSP: true, viewport: FEATURE, locale, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const scene = SCENES[id][0];
    await page.addInitScript(() => {
      const sceneOnly = () => document.documentElement.setAttribute('data-store-scene', '');
      if (document.documentElement) sceneOnly();
      else document.addEventListener('DOMContentLoaded', sceneOnly, { once: true });
    });
    // Croc takes the player's Bras-en-l’Air, leaving all four machines on the starting grid.
    const options = id === 'degringolade' ? { ...scene.options, pilote: 'croc' } : scene.options;
    await startStoreScene(page, base, id, options);
    // A canvas screenshot also includes DOM elements painted in front of it.
    await page.addStyleTag({ content: `
      .play-body > :not(.stage), .stage > :not(canvas), .play > :not(.play-body):not(.play-ground) {
        visibility: hidden;
      }
    ` });
    await page.locator('.stage-solid canvas').waitFor({ state: 'visible', timeout: 30_000 });
    if (id === 'degringolade') await race(page);
    else if (id === 'flipper') await flippers(page);
    else await ski(page);
    return await page.locator('.stage canvas').screenshot({ timeout: 30_000 });
  } finally {
    await context.close();
  }
}

async function flippers(page) {
  // Same launch and flippers as the game's keyboard round.
  await page.keyboard.press('Space', { delay: 400 });
  for (const side of ['ArrowLeft', 'ArrowRight', 'ArrowLeft']) {
    await page.keyboard.press(side, { delay: 160 });
    await page.waitForTimeout(300);
  }
}

async function race(page) {
  // Wait for the countdown, then use the steering, drift and gadget keys from play.e2e.ts.
  await page.waitForFunction(() => /(?:Tour|Lap)\s+1/i.test(document.querySelector('.status')?.textContent ?? ''), null, { timeout: 30_000 });
  for (const key of ['ArrowLeft', 'Space', 'ArrowRight', 'KeyX']) {
    await page.keyboard.press(key, { delay: 220 });
    await page.waitForTimeout(240);
  }
}

async function ski(page, rightFirst = false) {
  // The run starts once the snow and outfits are ready. The Go message can be brief.
  await page.waitForFunction(() => !/^(?:Prépare-toi\.|Get ready\.|[\s\d.…!]*)$/.test(document.querySelector('.status')?.textContent?.trim() ?? ''),
    null, { timeout: 30_000 });
  const [first, second] = rightFirst ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  for (const key of ['Space', first, 'Space', second]) {
    await page.keyboard.press(key, { delay: 240 });
    await page.waitForTimeout(350);
  }
}

async function capture(browser, base, shot) {
  const context = await browser.newContext({ ...PHONE, locale: shot.locale, reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await startStoreScene(page, base, shot.id, shot.options, shot);
    if (!shot.locked) {
      const canvas = page.locator('.stage canvas');
      const before = await canvas.screenshot({ timeout: 30_000 });
      if (shot.id === 'flipper') await flippers(page);
      else if (shot.id === 'degringolade') await race(page);
      else await ski(page, shot.options.niveau === 'feroce');
      if (await page.locator('.play-ended').count()) throw new Error(`${shot.file}: the round already ended`);
      const after = await canvas.screenshot({ timeout: 30_000 });
      if (before.equals(after)) throw new Error(`${shot.file}: gameplay did not change the canvas`);
    }
    const bytes = await page.screenshot();
    const { width, height } = pngSize(bytes);
    const expected = pixelSize(PHONE);
    if (width !== expected.width || height !== expected.height) {
      throw new Error(`${shot.file}: ${width}x${height}, expected ${expected.width}x${expected.height}`);
    }
    mkdirSync(join(root, STORE, shot.id), { recursive: true });
    writeFileSync(join(root, shot.file), bytes);
    console.log(`${shot.file} ${width}x${height}`);
    return bytes;
  } finally {
    await context.close();
  }
}

if (process.argv[1] === import.meta.filename) {
  const { chromium } = await import('@playwright/test');
  const data = readGames(readFileSync(join(root, 'android/games.json'), 'utf8'));
  const games = selectedGames(data.games, process.env.ANDROID_GAME);
  const port = 4174;
  const base = `http://127.0.0.1:${port}/`;
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--configLoader', 'runner', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'inherit' });
  const stop = () => server.kill();
  process.on('exit', stop);
  try {
    let up = false;
    for (let attempt = 0; attempt < 60 && !up; attempt++) {
      try {
        up = (await fetch(base)).ok;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    if (!up) throw new Error(`the preview of the built site does not answer on ${base}`);
    const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
      const previous = new Map();
      for (const shot of plan(games, process.env.VITE_PLAY_BILLING === '1')) {
        const bytes = await capture(browser, base, shot);
        const key = `${shot.id}/${shot.language}`;
        if (previous.get(key)?.equals(bytes)) throw new Error(`${shot.file}: same picture as the previous capture`);
        previous.set(key, bytes);
      }
      await makeStore(browser, games, (id, language) => featureScene(browser, base, id, language));
    } finally {
      await browser.close();
    }
  } finally {
    stop();
  }
}
