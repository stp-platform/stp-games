// Private entry point. No router, service worker, saved game or remote asset.
import { createSession } from '../../../src/core/session';
import { attachInput } from '../../../src/core/input';
import { GLRenderer } from '../../../src/gl/renderer';
import { SceneRenderer } from '../../../src/gl3d/renderer';
import { readTheme } from '../../../src/gl/theme';
import game from '../../../src/games/degringolade/index';
import '../../../src/games/degringolade/later';
import { course } from '../../../src/games/degringolade/parts/streets/course';
import { optional } from '../../../src/games/degringolade/review/optional';
import { decorate } from '../../../src/games/degringolade/detail/stone';
import opera from '../../../src/games/degringolade/detail/opera';
import survey from '../../../src/games/degringolade/detail/data/opera.json';

// Keep the local copy of the shell's section reader synchronous on disk.
// Only prepare the selected circuit. The four top-level async entries are
// intentionally excluded. The assembled grid here always uses the full view.
const modules = import.meta.glob('../../../src/games/degringolade/review/paris-*-*.ts', { eager: true, import: 'default' });
const sections = new Map(Object.entries(modules).map(([path, part]) => [path.split('/').pop().slice(0, -3), part]));
const read = async key => sections.get(key);
const garnier = {
  id: 'paris-opera',
  async load(sites) {
    const model = decorate(survey, opera(sites));
    await model.prepare?.();
    return function* () { return model; };
  },
};

const get = query => document.querySelector(query);
const menu = get('main'), stage = get('#stage'), dialog = get('aside');
const resume = get('#continue'), again = get('#again'), back = get('#back');
const buttons = [...document.querySelectorAll('[data-id]')];
const choices = buttons.map(button => ({ value: 'paris-' + button.dataset.id, label: button.querySelector('b').textContent }));
// partOf also checks the inventory captured by game.create. Only this
// isolated copy of the game ever sees the four review circuits as choices.
game.meta.parts.only.push(...choices.map(c => c.value));
const meta = { ...game.meta, options: game.meta.options.map(o => o.id === 'circuit'
  ? { ...o, choices, default: choices[0].value } : o) };
const theme = readTheme(false);
let ticket = 0, selected, race, lost = false, frame = 0, last;
const playing = () => race?.session.state.peek().phase === 'playing';
const pause = get('#pause'), image = get('#image');
let quality = 'belle';
function panel(title, message, canResume = false, canRestart = false) {
  get('#title').textContent = title;
  get('#message').textContent = message;
  resume.hidden = !canResume;
  again.hidden = !canRestart;
  image.hidden = !canResume;
  dialog.hidden = false;
  (canResume ? resume : canRestart ? again : back).focus();
}
function leave() {
  ++ticket;
  cancelAnimationFrame(frame);
  if (race) {
    const { session, input, renderer, canvas, observer } = race;
    race = undefined;
    observer?.disconnect();
    input?.dispose();
    session.stop();
    renderer?.dispose();
    canvas.replaceWith(canvas.cloneNode(false));
  }
  lost = false;
  stage.hidden = dialog.hidden = true;
  menu.hidden = false;
  selected?.focus();
}
function failed(error) {
  console.error(error);
  leave();
  panel('Course indisponible', 'Ouvrez le fichier dans un navigateur compatible avec WebGL 2.');
}
function wait() {
  if (!playing()) return;
  cancelAnimationFrame(frame);
  race.session.pause();
  race.renderer.interruptTiming();
  panel('Pause', get('#name').textContent, !lost, !lost);
}
function fit() {
  const { canvas, view, session, renderer } = race;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h || lost) return;
  const wide = w > h;
  const scale = wide ? h / meta.view.height : w / meta.view.width;
  view.width = w / scale;
  view.height = h / scale;
  renderer.setView(view);
  session.fit({ ...view, wide, upright: !wide, pixels: scale, over: { left: 0, right: 0 } });
  renderer.resize(w, h, devicePixelRatio);
}
function draw(now) {
  if (!playing() || lost) return;
  try {
    const { renderer, session } = race;
    if (renderer.ready()) {
      session.tick(Math.min(.1, (now - last) / 1000));
      last = now;
      renderer.frame(session.render, session.render3d);
      const state = session.state.peek();
      if (state.phase === 'ended') return panel('Arrivée', state.outcome.message || get('#name').textContent, false, true);
      if (state.phase === 'failed') throw Error('Cannot draw race');
    }
    frame = requestAnimationFrame(draw);
  } catch (e) { failed(e); }
}
function run() {
  dialog.hidden = true;
  last = performance.now();
  frame = requestAnimationFrame(draw);
  if (document.hidden) wait();
}
async function start(button) {
  if (race) leave();
  selected = button;
  const attempt = ++ticket;
  const { value: id, label } = choices[buttons.indexOf(button)];
  menu.hidden = true;
  panel(label, 'Préparation du circuit…');
  try {
    const plan = await course(id, id === 'paris-montmartre' ? 3 : 2, id === garnier.id ? garnier : optional(id));
    if (attempt !== ticket) return;
    const base = await plan.prepare(read);
    if (attempt !== ticket) return;
    const part = await base?.refine?.();
    if (attempt !== ticket) return;
    if (part?.theme.id !== 'streetsDetail' || part.circuit.id !== id) throw Error('Missing drawing for ' + id);
    const canvas = get('canvas');
    const view = { ...meta.view };
    const session = createSession({ meta, create: ctx => game.create({ ...ctx, part }) });
    race = { canvas, session, view };
    session.start({ circuit: id, conduite: 'pouce', aide: 'oui', tours: '1', vitesse: 'nuit' });
    if (!playing()) throw Error('Cannot start ' + id);
    get('#name').textContent = label + ' · 1 tour';
    stage.hidden = false;
    const renderer = race.renderer = new GLRenderer(canvas, {
      name: meta.id, view, theme, scene: SceneRenderer, image: quality, options: session.options(),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onLost() { if (attempt === ticket) { lost = true; wait(); } },
      onRestore(error) {
        if (attempt !== ticket) return;
        if (error) return failed(error);
        lost = false;
        fit();
        panel('Pause', label, true, true);
      },
    });
    fit();
    renderer.newRound();
    const input = race.input = attachInput({ canvas, view, fingers: meta.fingers, isActive: playing, send: session.input });
    session.onInterrupt(input.release);
    race.observer = new ResizeObserver(() => { if (attempt === ticket) fit(); });
    race.observer.observe(canvas);
    run();
  } catch (e) { if (attempt === ticket) failed(e); }
}
buttons.forEach(button => button.onclick = () => start(button));
pause.onclick = wait;
image.onclick = () => {
  quality = quality === 'belle' ? 'auto' : 'belle';
  image.textContent = quality === 'belle' ? 'Image détaillée' : 'Image automatique';
  image.setAttribute('aria-pressed', String(quality === 'belle'));
  race.renderer.setImage(quality);
  fit();
};
back.onclick = leave;
again.onclick = () => start(selected);
resume.onclick = () => { race.session.resume(); run(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) wait(); });
window.addEventListener('pagehide', wait);
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat) return;
  if (playing()) wait();
  else if (!resume.hidden && race && !lost) resume.click();
  else if (!dialog.hidden) leave();
});
