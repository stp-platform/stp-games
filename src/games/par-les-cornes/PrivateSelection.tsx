import type { ComponentProps } from 'preact';
import type { GameSelection } from '../../core/contract';
import { spoken } from '../../core/i18n';
import { firstCourse } from './index';
import { fastest, recall } from './memory';
import { runs } from './private';
import { Selection } from './Selection';
import { texts } from './texts';
import './privateSelection.css';

const words = spoken({
  fr: { title: 'Choisis ton personnage et ta piste', glacier: '1 960 m · Moyenne', meadow: '1 800 m · Facile' },
  en: { title: 'Choose your rider and run', glacier: '1,960 m · Medium', meadow: '1,800 m · Easy' },
});

/** The private page supplies both dossier pictures. Neither is in the public pack. */
export function PrivateSelection({ glacier, meadow, progress, ...props }: ComponentProps<GameSelection['Panel']> & {
  glacier: string;
  meadow: string;
  progress: string;
}) {
  const records = recall(progress);
  const slopes = runs.map(({ value, label }) => {
    const first = value === firstCourse, detail = first ? words.glacier : words.meadow;
    const time = fastest(first ? records.glacier : records.meadow);
    const best = time === undefined ? '' : texts.best(texts.clock(time / 100));
    return {
      id: value, label: [label, detail, best].filter(Boolean).join(', '),
      content: <figure class="cornes-run">
        <img src={first ? glacier : meadow} alt="" draggable={false} />
        <figcaption>
          <strong>{label}</strong>{detail}
          {best && <span>{best}</span>}
        </figcaption>
      </figure>,
    };
  });
  return <Selection {...props} slopes={slopes} title={words.title} />;
}
