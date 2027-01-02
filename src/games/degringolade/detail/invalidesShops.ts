import type { Shop } from './shops';

// Wall endpoints from OpenStreetMap. Colours, opening widths and
// canopies are estimates except where identified in the survey.
export const fronts: Shop[] = [
  // Boulevard de la Tour Maubourg
  [[-209.7, 233.5], [-208, 211], 3.3, '223d32d23', 4],
  [[-189.8, -57.8], [-189, -72.1], 3.3, '2d32d3', 1],
  [[-160.9, -105.6], [-161.5, -95.7], 3.3, '23d2', 5],
  [[-158.3, -151.8], [-159.3, -133.8], 3.3, '1d332d23', 2, 2],
  [[-204.8, -162.1], [-188.5, -163.2], 3.3, '23d23d32', 4, 4],
  [[-153.2, -234.5], [-154.1, -220.6], 3.64, '23d32', 9, 9],
  [[-151.4, -264.4], [-152.3, -250.4], 3.3, '2d323', 0, 7],
  [[-173.8, -326.3], [-173.1, -339.4], 3.64, '2d323', 3, 0],
  // Rue Fabert
  [[-93.7, -116], [-93, -132.7], 3.21, '23d32d2', 1, 7],
  // Boulevard des Invalides
  [[204.1, 235.4], [202.1, 260.6], 3.21, '232d2223d23', 4, 9],
  // Boulevard de la Tour Maubourg
  [[-228.3, 479.8], [-228, 475.8], 3.39, '2d1', 2, 2],
];
