import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ETOILE } from '../preview';
import { maps } from '../selectionMaps';

type MapId = keyof typeof maps;
const motion = '(prefers-reduced-motion: reduce)';
const frontShare = 0.99;

// Miniatures of the circuit scenery, using its road and terrain palette.
const scenery: Record<MapId, [sky: string, horizon: string, ground: string, road: string]> = {
  'paris-opera': ['#edab88','#ffe4c9','#ddbc9d','#665758'],
  'paris-iles': ['#96ccdc','#e8f4ef','#a1cac2','#4b6273'],
  'paris-montmartre': ['#f4ce78','#ffe8b1','#c1b59a','#635950'],
  'paris-invalides': ['#9abfb1','#e9edcb','#c8cdb0','#56656b'],
  'paris-etoile': ['#70b7e8', '#e8f4ef', '#e2c7a5', '#646471'],
  paris: ['#70b7e8', '#e8f4ef', '#e2c7a5', '#646471'],
  paris1900: ['#e8bc75', '#fff0c1', '#d9ba8d', '#705c50'],
  plage: ['#3eb4e4', '#c2f6f6', '#f6dda6', '#646b78'],
  jungle: ['#519ca0', '#e5e5ad', '#5f8a3a', '#c98352'],
  col: ['#a39fd3', '#ffcba1', '#fff2f6', '#6a6078'],
};

function Landmarks({ id }: { id: MapId }) {
  switch (id) {
    case 'paris-opera':
      return <g fill="#263a44" transform="translate(0 25) scale(1.2)">
        <circle cx="140" cy="36" r="24" fill="#ffe6ad"/>
        <path d="M16 99V55H9L39 44H60Q61 23 100 23T140 44H161L191 55H184V99H200V110H0V99Z"/>
        <path fill="#8eafa2" d="M62 44Q69 15 100 16Q131 15 138 44Z"/>
        <path fill="#ffdb84" d="M96 22L99 6H102L105 22M31 46L28 29L37 36L46 29L43 46M157 46L154 29L163 36L172 29L169 46M52 54H148V58H52Z"/>
        <path stroke="#edab88" stroke-width="6" d="M59 62v18m14 0V62m14 0v18m14 0V62m14 0v18m14 0V62m14 0v18M29 65v13m12 0V65m119 0v13m12 0V65"/>
        <path stroke="#ffdb84" stroke-width="2" d="M19 85H181M54 94H146"/>
      </g>;
    case 'paris-iles':
      return <g fill="#263a44" transform="translate(0 25) scale(1.2)">
        <circle cx="58" cy="38" r="26" fill="#fff0bd"/>
        <path d="M5 93V75L27 60H49V32H70V45H80V31H100V53H116L123 9L129 55L163 71V88H200V110H0V93Z"/>
        <path stroke="#96ccdc" stroke-width="3" d="M55 37v15m8 0V37m23 0v15m7 0V37M106 63L100 83m18-19-6 19m18-16-5 16m17-12-5 12"/>
        <path fill="#427785" d="M0 89H200V110H0Z"/>
        <path stroke="#d6f0e8" stroke-width="2" d="M14 96h65m20 5h66M47 106h34m61-12h44"/>
      </g>;
    case 'paris-montmartre':
      return <g fill="#263a44" transform="translate(0 25) scale(1.2)">
        <circle cx="141" cy="35" r="25" fill="#fff3cc"/>
        <path fill="#618573" d="M0 65Q28 37 72 66Q101 44 127 72Q161 40 200 67V110H0Z"/>
        <path d="M0 98L40 88V69L62 62L97 65L105 49L105 38L124 24L143 38L150 74L200 63V110H0Z"/>
        <path stroke="#b9452e" stroke-width="7" d="M93 12L154 71M154 12L93 71"/>
        <circle cx="124" cy="42" r="5" fill="#ffe9ae"/>
        <path stroke="#f4ce78" stroke-width="5" d="M53 74v8m13-8v8m13-8v8m43-23v9"/>
      </g>;
    case 'paris-invalides':
      return <g fill="#263a44" transform="translate(0 25) scale(1.2)">
        <circle cx="50" cy="41" r="24" fill="#ffe6ad"/>
        <path d="M0 108V78H60V68H68V57H132V68H140V78H200V110H0Z"/>
        <path fill="#d69638" d="M67 57Q69 31 92 24V16L99 10V4H101V10L108 16V24Q131 31 133 57Z"/>
        <path fill="none" stroke="#ffe5a4" stroke-width="3" d="M82 56Q85 20 100 25Q115 20 118 56M100 25V56M65 56H135"/>
        <path stroke="#9abfb1" stroke-width="5" d="M80 63v9m10 0v-9m10 0v9m10 0v-9m10 0v9M9 86h45m92 0h45M73 86v15m53 0V86"/>
      </g>;
    case ETOILE:
      return <>
        <path fill="#97a6af" d="M0 130V78h188V65h21v13h31v52z" />
        <path fill="#ad8261" d="M43 119V43h66l15 8v68H89V95a13 13 0 0 0-26 0v24z" />
        <path fill="#ffe5ba" d="M43 119V43h66v76H89V83a13 13 0 0 0-26 0v36z" />
        <path stroke="#c2926c" stroke-width="5" d="M40 57h72M51 79v26m50-26v26" />
        <path fill="#347565" d="M0 119V93q18-27 36 0v26zm130 0V98q18-30 42-11T240 92v27z" />
      </>;
    case 'paris':
    case 'paris1900':
      return <>
        <path fill="#9dadae" d="M0 98V76h16V64h14v12h18v12h82V73h14V63h19v15h24v-9h22v12h22V69h9v40z" />
        {/* Opéra Garnier and the Vendôme column */}
        <path fill="#487675" d="M12 89h13l9-14h20q3-20 18-20t18 20h16l10 14h13v24H12z" />
        <path fill="#f1d494" d="M17 91h108v39H17zM44 87l27-11 29 11z" />
        <path stroke="#956747" stroke-width="5" d="M30 99v20m13-20v20m14-20v20m14-20v20m14-20v20m14-20v20m13-20v20" />
        <path fill="#527362" d="M178 122h29v-6h-8V69h4v-5h-8v-8h-5v8h-8v5h4v47h-8z" />
        <path fill="#f2dfbc" d="M0 128h240v9H0z" />
      </>;
    case 'plage':
      return <>
        <path fill="#1593b8" d="M0 74h240v62q-51-20-106-4T0 130z" />
        <path fill="#35c9c4" stroke="#f2feee" stroke-width="3" d="M0 112q57 21 127 3t113 8v13q-44-18-106 0T0 132z" />
        {/* The pier and the way into the tunnel */}
        <path fill="#a87952" d="M15 129l71-37h45l-66 37z" />
        <path stroke="#7a533d" stroke-width="4" d="M69 143v-17m25 4v-18m19 5v-15m14 6V96" />
        <path fill="#b57a54" d="M169 131v-18q15-37 43-31l28 13v36z" />
        <path fill="#57566a" d="M189 132v-19a15 15 0 0 1 30 0v19z" />
        <path fill="#e5402f" d="M14 147v-19l-8 1 14-15 18 14-20-1v20z" />
      </>;
    case 'jungle':
      return <>
        <path fill="#4f8f5c" d="M0 85Q43 29 84 76q27-53 63 0 51-51 93 3v88H0z" />
        <path fill="#35a894" d="M240 115q-108-18-128 19T0 164v40q104-14 134-51t106-27z" />
        {/* Giant trees frame the temple and its rope bridge. */}
        <path fill="#7a563a" d="M12 154l8-83h9l8 83zM211 144l8-85h8l7 85z" />
        <path fill="#1f6238" d="M0 81V57q20-24 34-9 23-2 34 27-15 14-31 6-18 17-37 0zm191-8q-6-22 14-29 11-20 35-8v40q-20 12-33 0z" />
        <path fill="#b9ad85" d="M134 116h60v-8h-8V96h-8V84h-8V73h-14v11h-8v12h-7v12h-7z" />
        <path fill="#654030" d="M159 116V95h10v21z" />
        <path fill="none" stroke="#a9794a" stroke-width="6" d="M46 127q29 23 64 5" />
        <path fill="none" stroke="#594630" stroke-width="2" d="M46 117q29 23 64 5m-63 5v-15m15 23v-14m15 17v-13m16 13v-13m16 8v-15" />
      </>;
    case 'col':
      return <>
        <path fill="#827da2" d="M0 126V92l38-42 26 24 27-36 22 28 45-52 35 56 19-19 28 37v42z" />
        <path fill="#fff2f6" d="M17 75l21-25 26 24-16-3-9 5-8-7zm55-13 19-24 22 28-15-8-8 6-7-6zm49-5 37-43 35 56-24-17-9 8-11-13zm72 13 19-19 19 28-17-10-8 4z" />
        <path fill="#e6d6e5" d="M0 119q75-23 125 2t115-16v54H0z" />
        {/* Timber chalets beside the snow road and its tunnel. */}
        <path fill="#9a5f38" d="M13 120h46v21H13zM46 106h36v22H46z" />
        <path fill="#fff8ec" d="M6 121l31-23 29 23zm35-14 23-20 24 20z" />
        <path fill="#ffcb70" d="M21 128h7v7h-7zm23 0h7v7h-7zm22-16h8v7h-8z" />
        <path fill="#82758d" d="M188 141v-17a21 21 0 0 1 42 0v17z" />
        <path fill="#4a3a4a" d="M194 141v-17a15 15 0 0 1 30 0v17z" />
      </>;
  }
}

export function CircuitPicture({ id, moving = false }: { id: MapId; moving?: boolean }) {
  const { line, start } = maps[id];
  const [sky, horizon, ground, road] = scenery[id];
  const path = `M${line.replaceAll(' ', 'L')}Z`;
  const paris = id === 'paris' || id === 'paris1900';
  const picture = useRef<HTMLDivElement>(null);
  const viewBox = paris ? '24 7 192 146' : '0 0 240 160';
  const transform = paris ? 'rotate(33 120 80) translate(-63 -3) scale(1.52 1.04)' : undefined;
  const [active, animate] = useState(false);
  useLayoutEffect(() => {
    if (!moving) return;
    const map = picture.current!, reduced = matchMedia(motion);
    let front = false;
    const sync = () => animate(front && !reduced.matches);
    const intersection = new IntersectionObserver(([entry]) => {
      front = entry.intersectionRatio >= frontShare;
      sync();
    }, { root: map.closest('.kart-map-stage'), threshold: frontShare });
    intersection.observe(map);
    reduced.addEventListener('change', sync);
    return () => {
      intersection.disconnect();
      reduced.removeEventListener('change', sync);
    };
  }, [id, moving]);
  const marker = <g stroke="#342732" stroke-width="1.1">
    <path fill="#342732" d="M-4-4h3v8h-3zm5 0h3v8H1z" />
    <path fill="#ffb22d" d="M-5-2h8l3 2-3 2h-8z" />
    <circle cx="-1" cy="0" r="1.8" fill="#fff5bc" />
  </g>;
  return <div ref={picture} class="kart-map" style={{ background: `linear-gradient(${sky}, ${horizon} 35%, ${ground} 64%)` }} aria-hidden="true">
    <svg class="kart-landmarks" viewBox="0 0 240 204" preserveAspectRatio="xMidYMax meet">
      <ellipse class="kart-map-sun" cx="43" cy="41" rx="15" ry="10" fill="#fff0b1" />
      <path fill="#fff9e5" fill-opacity=".76" d="M106 47q2-10 15-8 6-14 18-6 12-1 17 14zm69 7q2-7 11-6 5-9 13-4 9-1 13 10z" />
      <Landmarks id={id} />
    </svg>
    <svg class="kart-route" viewBox={viewBox}>
      <g transform={transform}>
        <path d={path} fill="none" stroke="#3c3032" stroke-opacity=".24" stroke-width="10" stroke-linejoin="round" />
        <path d={path} fill="none" stroke="#fff5d9" stroke-width="7.6" stroke-linejoin="round" />
        <path d={path} fill="none" stroke={road} stroke-width="5.1" stroke-linejoin="round" />
        <path d={path} fill="none" stroke="#fff5d9" stroke-opacity=".82" stroke-width=".75" stroke-dasharray="3 4" />
        {!active && <g transform={`translate(${start})`}>{marker}</g>}
      </g>
    </svg>
    {/* A separate composited layer follows the same path at any orientation. */}
    {active && <svg class="kart-route kart-marker" viewBox={viewBox}>
      <g transform={transform}>
        <g style={{ offsetPath: `path("${path}")`, animation: `kart-lap ${paris ? 9 : 13}s linear infinite` }}>{marker}</g>
      </g>
    </svg>}
  </div>;
}
