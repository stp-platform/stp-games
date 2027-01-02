import { spoken } from '../../../core/i18n';

interface Chooser {
  vehicle: string; driver: string; race: string; summary: string; choose: string; change: string;
  carousel: string; item: string; previous: string; next: string; position(n: number, total: number): string;
  back: string; listen: string; lap: string; loading: string; unavailable: string;
  timing: string; windows: string;
}

export const fr: Chooser = {
  carousel: 'carrousel', item: 'diapositive', previous: 'Précédent', next: 'Suivant', position: (n, total) => `${n} sur ${total}`,
  vehicle: 'Quel kart ?', driver: 'Qui conduit ?', race: 'Quelle course ?', summary: 'Prêt à partir ?',
  choose: 'Choisir', change: 'Changer', back: 'Retour', listen: 'Écouter le nom',
  timing: 'Sans record ni fantôme de course', windows: 'Fenêtres types sur les façades sans photo',
  lap: 'le tour', loading: 'Chargement…', unavailable: 'Course indisponible. Réessaie ou choisis une autre course.',
};

export const en: Chooser = {
  carousel: 'carousel', item: 'slide', previous: 'Previous', next: 'Next', position: (n, total) => `${n} of ${total}`,
  vehicle: 'Which kart?', driver: 'Who’s driving?', race: 'Which race?', summary: 'Ready to race?',
  choose: 'Choose', change: 'Change', back: 'Back', listen: 'Hear the name',
  timing: 'No saved time or race ghost', windows: 'Typical windows on buildings without photos',
  lap: 'per lap', loading: 'Loading…', unavailable: 'Race unavailable. Try again or choose another race.',
};

export const texts = spoken({ fr, en });
