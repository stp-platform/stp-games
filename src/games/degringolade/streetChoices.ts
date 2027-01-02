/** Surveyed circuits and their separately opened sections. */
export const streetKeys = ['etoile', 'opera', 'iles', 'montmartre', 'invalides'] as const;
export type StreetKey = typeof streetKeys[number];
export type StreetId = `paris-${StreetKey}`;
export const streetIds = streetKeys.map(key => `paris-${key}` as const);

export const isStreet = (id: string): id is StreetId => id.startsWith('paris-');

export const sharedStreetDetail = ['facades', 'sol', 'mobilier', 'trottoirs'].map(name => 'paris-rues-' + name);
export const etoileDetail = ['arc', 'facades', 'sol', 'rues0', 'rues1', 'fond0', 'fond1'].map(name => 'paris-etoile-' + name);
// The three smaller horizons can keep their first two data bands together.
export const pairedHorizon = (id: string) => id !== 'paris-iles';
export const pairedElevation = (id: string) => id !== 'paris-opera';
export const moreStreetDetail = (id: string) => [
  ...sharedStreetDetail,
  ...['modele', ...(id === 'paris-opera' ? [] : ['monuments']), 'plan', ...(pairedElevation(id) ? [] : ['rues0']), 'rues1',
    'fond0', ...(pairedHorizon(id) ? [] : ['fond1']), 'fond2'].map(name => id + '-' + name),
];
export const simpleStreetSections = (id: StreetId) => [
  id + '-0', id + '-1', ...(id === 'paris-montmartre' ? [id + '-2'] : []), id + '-sites',
];
export const streetFinishes = (id: StreetId) => id === 'paris-etoile' ? etoileDetail : moreStreetDetail(id);
export const streetData = streetKeys.map(key => `scripts/streets/${key}.json`);
