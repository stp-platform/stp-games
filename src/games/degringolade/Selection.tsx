import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentProps } from 'preact';
import { Carousel } from '../../carousel/Carousel';
import type { CarouselController } from '../../carousel/core';
import type { GameSelection, RoundOptions } from '../../core/contract';
import { formatNumber, locale } from '../../core/i18n';
import { partOf } from '../../core/parts';
import { openedPart } from '../../shell/games';
import { openings } from '../../shell/loading/opening';
import game from './index';
import { hearsVoice, settings } from '../../shell/sound/settings';
import { ownerOf } from './kartSeats';
import { circuits, mapCredit, preview, typicalWindows } from './preview';
import { isStreet, simpleStreetSections, streetFinishes } from './streetChoices';
import { bestOf } from './memory';
import { SelectionStage, type Pair, type Show } from './SelectionStage';
import type { maps } from './selectionMaps';
import { SPRINT, startSprint } from './sprint';
import { LAPS, type KartId, type Level, type PilotId } from './state';
import { texts } from './texts';
import { texts as words } from './selection/words';
import './selection.css';

const karts = Object.keys(texts.karts) as KartId[];
const pilots = Object.keys(texts.pilots) as PilotId[];
const motion = '(prefers-reduced-motion: reduce)';
type Step = 'vehicle' | 'driver' | 'race' | 'summary';
type Circuit = typeof circuits[number];
type MapId = keyof typeof maps;
const lengths: Record<MapId, number> = {
  "paris-opera": 2260,
  "paris-iles": 2644,
  "paris-montmartre": 1391,
  "paris-invalides": 2789,
  "paris-etoile": 2076,
  "paris": 1998,
  "plage": 2149,
  "jungle": 2040,
  "col": 1944,
  "paris1900": 1998
};

export async function prepare(options: RoundOptions) {
  const { id } = game.meta;
  const part = partOf(game, options)!;
  const state = openings.part(id, part);
  if (state.peek() !== 'open') await openings.askPart(id, part);
  return state.peek() === 'open';
}

function mapId(circuit: Circuit, options: RoundOptions): MapId {
  return circuit === 'paris' && options.aspect === 'paris1900' ? 'paris1900' : circuit;
}


export function Selection({ entry, options, age, onClose, onStart }: ComponentProps<GameSelection['Panel']>) {
  const young = age === '3-6';
  const first = entry === 'retry' ? 'race' : entry;
  const [step, setStep] = useState<Step>(first === 'race' || first === 'summary' ? first : 'vehicle');
  const [draft, setDraft] = useState(options);
  const listing: readonly string[] = step === 'vehicle' ? karts : step === 'driver' ? pilots : circuits;
  const kart = draft.bolide as KartId;
  const pilot = draft.pilote as PilotId;
  const indexOfDraft = () => Math.max(0, listing.indexOf(step === 'vehicle' ? kart : step === 'driver' ? pilot : draft.circuit));
  const [settled, settle] = useState(indexOfDraft);
  const index = Math.min(settled, listing.length - 1);
  const control = useRef<CarouselController>(null);
  const previewPosition = useRef(index);
  const turns = useRef(0);
  const [flat, setFlat] = useState(options.vue === '2d');
  const wake = useRef<() => void>(() => {});
  const title = useRef<HTMLHeadingElement>(null);
  const raceStage = useRef<HTMLDivElement>(null);
  const show = useRef<Show | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const busy = useRef(false as false | 'classic' | 'sprint');
  const attempt = useRef(0);
  const alive = useRef(true);
  const [holding, hold] = useState(false);
  const [error, setError] = useState(false);
  const [said, setSaid] = useState(false);

  const pair = (id: KartId, rider: PilotId): Pair => ({ kart: id, pilot: rider });
  const riderFor = (id: KartId) => id === kart ? pilot : ownerOf[id];
  const pairs = step === 'vehicle' ? karts.map(id => pair(id, young ? riderFor(id) : ownerOf[id]))
    : step === 'driver' ? pilots.map(id => pair(kart, id)) : [pair(kart, pilot)];
  const labels = step === 'vehicle' ? karts.map(id => young ? `${texts.karts[id]} · ${texts.pilots[riderFor(id)]}` : texts.karts[id])
    : step === 'driver' ? pilots.map(id => texts.pilots[id]) : circuits.map(id => texts.circuits[id]);
  const current = labels[index];
  const circuit = (step === 'race' ? circuits[index] : draft.circuit) as Circuit;
  const map = mapId(circuit, draft);
  const [Picture, setPicture] = useState<typeof import('./selection/Pictures').CircuitPicture>();
  const best = !young && circuit && !isStreet(circuit) && bestOf(map, draft.vitesse as Level, Number(draft.tours) || LAPS, draft.aide !== 'non' && draft.vitesse !== 'fou' ? 'helped' : 'alone');

  const pronounce = (name: string) => {
    if (!hearsVoice(settings.state.peek()) || !window.speechSynthesis || !name) return;
    const line = new SpeechSynthesisUtterance(name);
    line.lang = locale();
    line.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(line);
  };

  function release() {
    attempt.current++;
    busy.current = false;
    hold(false);
  }

  function leave() {
    release();
    window.clearTimeout(timer.current);
    show.current = null;
    if (step === 'race' && first === 'race') onClose();
    else if (step === 'driver') setStep('vehicle');
    else if (step === 'race') setStep(young ? 'vehicle' : 'driver');
    else if (step === 'vehicle' && entry === 'summary') setStep('summary');
    else onClose();
  }

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      leave();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [step]);
  useEffect(() => () => {
    alive.current = false;
    window.clearTimeout(timer.current);
    if (young) window.speechSynthesis?.cancel();
  }, []);
  useLayoutEffect(() => {
    setError(entry === 'retry');
    const next = indexOfDraft();
    settle(next);
    previewPosition.current = step === 'summary' ? 0 : next;
    turns.current = 0;
    title.current?.focus({ preventScroll: true });
  }, [step]);
  const spokenName = step === 'summary' ? `${texts.karts[kart]}. ${texts.pilots[pilot]}. ${texts.circuits[circuit]}` : current;
  useEffect(() => {
    if (young && said) pronounce(spokenName);
  }, [step, spokenName, said]);

  async function confirm(sprint = false, review?: string) {
    if (busy.current) return;
    if (step !== 'summary') {
      const carousel = control.current;
      if (!carousel || carousel.index !== index) return;
      carousel.go(index, 'instant');
    }
    busy.current = sprint ? 'sprint' : 'classic';
    hold(true);
    setSaid(true);
    if (sprint || step === 'race' || step === 'summary') {
      setError(false);
      const ticket = ++attempt.current;
      const classic = { ...draft, circuit: review ?? circuit, mode: 'classic' };
      const chosen = sprint ? { ...classic, ...SPRINT } : classic;
      const ready = await prepare(chosen).catch(() => false);
      if (!alive.current || attempt.current !== ticket) return;
      if (!ready || !(sprint ? startSprint({ classic, entry: step }, () => onStart(chosen)) : onStart(chosen))) {
        release();
        setError(true);
      }
      return;
    }
    const value = step === 'vehicle' ? karts[index] : pilots[index];
    const next = step === 'vehicle' ? { ...draft, bolide: value, ...(young && { pilote: riderFor(value as KartId) }) } : { ...draft, pilote: value };
    const proceed = () => {
      show.current = null;
      release();
      setDraft(next);
      setStep(step === 'vehicle' && !young ? 'driver' : 'race');
    };
    if (flat || matchMedia(motion).matches) proceed();
    else {
      show.current = { kind: step, at: performance.now() };
      wake.current();
      timer.current = window.setTimeout(proceed, step === 'vehicle' ? 1050 : 470);
    }
  }

  const race = step === 'race';
  const summary = step === 'summary';
  useEffect(() => {
    if ((!race && !summary) || Picture) return;
    let active = true;
    const name = 'paris-cartes';
    void openings.askPart(game.meta.id, name).then(() => {
      const picture = openedPart(game.meta.id, name) as typeof Picture;
      if (active && picture) setPicture(() => picture);
    }).catch(() => {});
    return () => { active = false; };
  }, [race, summary, Picture]);

  const surveyed = (race || summary) && isStreet(circuit);
  useLayoutEffect(() => {
    if (!surveyed) return;
    // Warm the settled choice. Confirm still waits only for the playable grid.
    const id = circuit as Parameters<typeof simpleStreetSections>[0];
    for (const name of new Set([id, ...simpleStreetSections(id), ...streetFinishes(id)])) {
      void openings.askPart(game.meta.id, name).catch(() => {});
    }
  }, [surveyed, circuit]);
  const mapStage = race && <div ref={raceStage} class="kart-map-stage" style={{ '--offset': indexOfDraft() }}>
    {circuits.map((id, at) => <div key={id} class="kart-map-slide" style={{ '--slide': at }}>
      {Picture ? <Picture id={mapId(id, draft)} moving /> : <div class="kart-map kart-map-pending" aria-hidden="true" />}
    </div>)}
  </div>;
  const stage = <SelectionStage listKey={step} pairs={pairs} index={summary ? 0 : Math.min(index, pairs.length - 1)}
    position={previewPosition} show={show} wake={wake} flat={flat} fallback={() => setFlat(true)} />;
  const details = (
    <div class="kart-selection-info">
      <h2>{summary ? `${texts.karts[kart]} · ${texts.pilots[pilot]}` : current}</h2>
      {summary ? <p>{texts.circuits[circuit]}{!young && map === 'paris1900' && ' · 1900'}</p>
        : race ? <p>{[!young && map === 'paris1900' && '1900', !young && `${formatNumber(lengths[map])} m ${words.lap}`, !young && texts.levels[draft.vitesse as Level],
          best && texts.best(texts.seconds(best.time), draft.aide !== 'non' && draft.vitesse !== 'fou')].filter(Boolean).join(' · ')}</p>
        : <p>{step === 'vehicle' ? texts.handling[karts[index]] : texts.powers[pilots[index]]}</p>}
      {race && !young && circuit === 'paris' && <small>{texts.credit}</small>}
      {surveyed && <small>{texts.streets.timing}
        {typicalWindows(circuit) && <><br />{texts.streets.windows}</>}
        <br />{mapCredit}
      </small>}
    </div>
  );
  return <main class="g-theme kart-selection" data-step={step}>
    <header class="kart-selection-head">
      <button type="button" class="kart-back" onClick={leave} aria-label={words.back}>←</button>
      <h1 tabIndex={-1} ref={title}>{words[step]}</h1>
      {young && <button type="button" class="kart-back" aria-label={words.listen} onClick={() => { if (said) pronounce(spokenName); else setSaid(true); }}>♪</button>}
    </header>
    <div class="kart-selection-stage">
      {summary ? <div class="kart-summary-stage" aria-hidden="true">{stage}</div> : <div inert={holding}>
        <Carousel control={control} label={words[step]} listKey={step} index={indexOfDraft()} loop dots instant={flat && !race} labels={words}
          items={listing.map((id, i) => ({ id, label: labels[i] }))}
          background={race ? mapStage : stage} details={details}
          onSettle={i => {
            if (i === index) return;
            settle(i);
            setSaid(true);
            if (race) setError(false);
            if (race && busy.current === 'classic') release();
          }}
          onPosition={(at, wrapped = 0) => {
            if (race) raceStage.current?.style.setProperty('--offset', String(at));
            else {
              turns.current += wrapped;
              previewPosition.current = at + turns.current * pairs.length;
              wake.current?.();
            }
          }} />
      </div>}
    </div>
    {summary && <div class="kart-summary-info">
      {Picture && <Picture id={map} />}
      {details}
    </div>}
    <footer class="kart-selection-foot">
      {error && <p role="alert">{words.unavailable}</p>}
      {summary && <button type="button" class="kart-change" onClick={() => setStep('vehicle')} disabled={holding}>{words.change}</button>}
      <button type="button" class="g-play kart-confirm" data-round-confirm={step} onClick={() => confirm()} disabled={holding}>
        {holding && (race || summary) ? words.loading : race || summary ? texts.sprint.modes.classic : words.choose}
      </button>
      {(race || summary) && (preview ? <button type="button" class="g-chip kart-sprint-choice" aria-label={preview.label} onClick={() => confirm(false, preview?.value)} disabled={holding}>
        <strong>{preview.label}</strong>
        <span>{mapCredit}</span>
      </button> : <button type="button" class="g-chip kart-sprint-choice" onClick={() => confirm(true)} disabled={holding}>
        <strong>{texts.sprint.modes.sprint}</strong>
        <span>{texts.sprint.duel}</span>
      </button>)}
    </footer>
  </main>;
}
