import { generatePalette, makeSwatches } from './palette';
import { newProject, type Project } from './project';

/** Fictional sample brands shown on first launch. */
export function sampleProjects(): Project[] {
  const t = Date.now();
  return [
    newProject({
      name: 'Fernhollow',
      tagline: 'Slow-fermented bread, baked before sunrise',
      description: 'A neighbourhood bakery and cafe making sourdough, pastries and coffee from organic, locally milled flour.',
      industry: 'Bakery and cafe',
      harmony: 'analogous',
      swatches: makeSwatches(generatePalette('#B5562B', 'analogous')),
      updatedAt: t - 1,
    }),
    newProject({
      name: 'Quanta Labs',
      tagline: 'Observability for data pipelines',
      description: 'Developer software that traces every record through your data stack and tells you exactly where it broke.',
      industry: 'Tech startup, SaaS',
      harmony: 'complementary',
      swatches: makeSwatches(generatePalette('#3B4CCA', 'complementary')),
      updatedAt: t - 2,
    }),
    newProject({
      name: 'Maison Lune',
      tagline: 'Botanical skincare for the night',
      description: 'A small-batch luxury skincare line built around overnight rituals, plant oils and minimal, refillable packaging.',
      industry: 'Beauty, skincare, luxury',
      harmony: 'monochromatic',
      swatches: makeSwatches(generatePalette('#6B4E71', 'monochromatic')),
      updatedAt: t - 3,
    }),
  ];
}
