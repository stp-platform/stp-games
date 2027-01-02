import type { ComponentProps } from 'preact';
import type { GameSelection } from '../../core/contract';
import { courseIds, firstCourse } from './index';
import { fastest, recall } from './memory';
import glacier from './art/place-descent-light.webp';
import meadow from './art/place-meadow.webp';
import { Selection } from './Selection';
import { texts } from './texts';
import './courseCards.css';

export function CourseSelection({ progress, ...props }: ComponentProps<GameSelection['Panel']>) {
  const records = recall(progress);
  const slopes = courseIds.map(value => {
    const label = texts.courses[value];
    const first = value === firstCourse, detail = texts.courseDetails[value];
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
  return <Selection {...props} slopes={slopes} />;
}
