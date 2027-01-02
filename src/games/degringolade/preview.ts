import { etoileDetail, moreStreetDetail, simpleStreetSections, streetIds, sharedStreetDetail } from './streetChoices';
import { localReview } from './review/local';
import { texts } from './texts';

// Also read by standalone survey tools, outside the shell's virtual modules.
declare const __KART_REVIEW__: boolean;
export const review = typeof __KART_REVIEW__ !== 'undefined' && __KART_REVIEW__ ? localReview() : undefined;
export const preview = review?.choice;

const TYPICAL_ETOILE = true;
export const ETOILE = 'paris-etoile';
export const circuits = Object.keys(texts.circuits) as (keyof typeof texts.circuits)[];
export const streetSections = streetIds.flatMap(simpleStreetSections);
export const typicalWindows = (id: string) => id === ETOILE
  ? review?.etoile ?? TYPICAL_ETOILE
  : !!review?.typical;
export const mapCredit = texts.streets.credit + (review?.credit ?? '');

// These names are part of the offline inventory, never carousel choices.
export const finishes = ['paris-cartes', ...etoileDetail, ...sharedStreetDetail, ...streetIds.slice(1).flatMap(id => moreStreetDetail(id).slice(sharedStreetDetail.length))];

/** The public build has no import path to unapproved measurements or models. */
export async function reviewSites(id: string, base: import('./parts/streets/part').Sites) {
  // Fold the import itself out of production before Vite adds its preload helper.
  if (typeof __KART_REVIEW__ !== 'undefined' && __KART_REVIEW__ && review) {
    return review.sites(id, base, () => import('./detail/load'));
  }
  return base;
}
