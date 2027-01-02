import type { ComponentProps } from 'preact';
import type { GameSelection } from '../../core/contract';
import { spoken } from '../../core/i18n';
import { firstCourse } from './index';
import { runs } from './private';
import { Selection } from './Selection';
import './privateSelection.css';

const words = spoken({
  fr: { title: 'Choisis ton personnage et ta piste', glacier: '1 960 m · Moyenne', meadow: '1 800 m · Facile' },
  en: { title: 'Choose your rider and run', glacier: '1,960 m · Medium', meadow: '1,800 m · Easy' },
});

/** The private page supplies both dossier pictures. Neither is in the public pack. */
export function PrivateSelection({ glacier, meadow, ...props }: ComponentProps<GameSelection['Panel']> & {
  glacier: string;
  meadow: string;
}) {
  const slopes = runs.map(({ value, label }) => {
    const first = value === firstCourse, detail = first ? words.glacier : words.meadow;
    return {
      id: value, label: `${label}, ${detail}`,
      content: <figure class="cornes-run">
        <img src={first ? glacier : meadow} alt="" draggable={false} />
        <figcaption><strong>{label}</strong>{detail}</figcaption>
      </figure>,
    };
  });
  return <Selection {...props} slopes={slopes} title={words.title} />;
}
