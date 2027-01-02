import { h } from 'preact';
import type { GameSelection } from '../../core/contract';
import { CourseSelection } from './CourseSelection';
import { texts } from './texts';

export default {
  Panel: CourseSelection,
  end(options, open) {
    return h('div', { class: 'end-actions' },
      h('button', { type: 'button', class: 'g-chip', onClick: () => open('vehicle', options) }, texts.changeRider));
  },
} satisfies GameSelection;
