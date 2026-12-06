import { hexToOklch } from './color';

/**
 * Curated type pairings. Every family is an OFL-1.1 Google Font, self-hosted
 * from its @fontsource package (see src/fonts.ts and README "Font licences"),
 * so nothing is fetched from a third-party CDN.
 */
export type FontInfo = { family: string; fallback: 'serif' | 'sans-serif'; designer: string; pkg: string };

export const FONTS: Record<string, FontInfo> = {
  'Playfair Display': { family: 'Playfair Display', fallback: 'serif', designer: 'Claus Eggers Sørensen', pkg: '@fontsource/playfair-display' },
  'Source Serif 4': { family: 'Source Serif 4', fallback: 'serif', designer: 'Frank Grießhammer (Adobe)', pkg: '@fontsource/source-serif-4' },
  'Space Grotesk': { family: 'Space Grotesk', fallback: 'sans-serif', designer: 'Florian Karsten', pkg: '@fontsource/space-grotesk' },
  'DM Sans': { family: 'DM Sans', fallback: 'sans-serif', designer: 'Colophon Foundry', pkg: '@fontsource/dm-sans' },
  Fraunces: { family: 'Fraunces', fallback: 'serif', designer: 'Undercase Type', pkg: '@fontsource/fraunces' },
  'Work Sans': { family: 'Work Sans', fallback: 'sans-serif', designer: 'Wei Huang', pkg: '@fontsource/work-sans' },
  Lora: { family: 'Lora', fallback: 'serif', designer: 'Cyreal', pkg: '@fontsource/lora' },
  Montserrat: { family: 'Montserrat', fallback: 'sans-serif', designer: 'Julieta Ulanovsky', pkg: '@fontsource/montserrat' },
  'Cormorant Garamond': { family: 'Cormorant Garamond', fallback: 'serif', designer: 'Christian Thalmann', pkg: '@fontsource/cormorant-garamond' },
  Manrope: { family: 'Manrope', fallback: 'sans-serif', designer: 'Mikhail Sharanda', pkg: '@fontsource/manrope' },
  Syne: { family: 'Syne', fallback: 'sans-serif', designer: 'Bonjour Monde', pkg: '@fontsource/syne' },
  'Libre Baskerville': { family: 'Libre Baskerville', fallback: 'serif', designer: 'Impallari Type', pkg: '@fontsource/libre-baskerville' },
  Archivo: { family: 'Archivo', fallback: 'sans-serif', designer: 'Omnibus-Type', pkg: '@fontsource/archivo' },
  Karla: { family: 'Karla', fallback: 'sans-serif', designer: 'Jonny Pinhorn', pkg: '@fontsource/karla' },
  'IBM Plex Sans': { family: 'IBM Plex Sans', fallback: 'sans-serif', designer: 'Mike Abbink, Bold Monday (IBM)', pkg: '@fontsource/ibm-plex-sans' },
};

export type Pairing = {
  id: string;
  name: string;
  heading: string;
  headingWeight: number;
  body: string;
  /** -1 calm … 1 energetic; -1 cool/precise … 1 warm/human */
  energy: number;
  warmth: number;
  tags: string[];
  rationale: string;
};

export const PAIRINGS: Pairing[] = [
  { id: 'editorial', name: 'Editorial Classic', heading: 'Playfair Display', headingWeight: 700, body: 'Source Serif 4', energy: -0.3, warmth: 0.2,
    tags: ['editorial', 'magazine', 'publishing', 'fashion', 'wine', 'hotel', 'restaurant', 'classic', 'heritage'],
    rationale: 'High-contrast Didone display over a sturdy text serif: the voice of print magazines.' },
  { id: 'tech', name: 'Product Modern', heading: 'Space Grotesk', headingWeight: 700, body: 'DM Sans', energy: 0.4, warmth: -0.6,
    tags: ['tech', 'software', 'startup', 'saas', 'app', 'digital', 'ai', 'data', 'fintech', 'developer', 'lab'],
    rationale: 'Quirky grotesk headlines with a neutral geometric body: technical but approachable.' },
  { id: 'craft', name: 'Warm Craft', heading: 'Fraunces', headingWeight: 600, body: 'Work Sans', energy: 0.1, warmth: 0.9,
    tags: ['bakery', 'food', 'cafe', 'coffee', 'craft', 'artisan', 'organic', 'farm', 'kitchen', 'handmade', 'bread'],
    rationale: 'A soft, wonky old-style serif paired with an honest sans: handmade, generous, warm.' },
  { id: 'bold', name: 'Bold Geometric', heading: 'Montserrat', headingWeight: 800, body: 'Karla', energy: 0.9, warmth: 0,
    tags: ['fitness', 'sport', 'gym', 'energy', 'agency', 'events', 'bold', 'marketing', 'youth'],
    rationale: 'Heavy urban geometric caps with a compact grotesque body: loud, confident, kinetic.' },
  { id: 'luxe', name: 'Quiet Luxury', heading: 'Cormorant Garamond', headingWeight: 600, body: 'Manrope', energy: -0.8, warmth: 0.3,
    tags: ['luxury', 'beauty', 'skincare', 'jewelry', 'spa', 'boutique', 'wedding', 'perfume', 'minimal', 'elegant'],
    rationale: 'A delicate Garamond display over a clean modern sans: restraint that reads as premium.' },
  { id: 'avant', name: 'Studio Avant-garde', heading: 'Syne', headingWeight: 700, body: 'Manrope', energy: 0.7, warmth: -0.1,
    tags: ['studio', 'art', 'gallery', 'design', 'music', 'creative', 'architecture', 'experimental', 'culture'],
    rationale: 'An unconventional wide display face with a neutral body: for brands that want to be noticed.' },
  { id: 'trust', name: 'Trusted Advisor', heading: 'Libre Baskerville', headingWeight: 700, body: 'IBM Plex Sans', energy: -0.6, warmth: -0.2,
    tags: ['finance', 'law', 'legal', 'consulting', 'accounting', 'insurance', 'bank', 'advisory', 'professional'],
    rationale: 'Transitional Baskerville authority with a precise corporate sans: credible and calm.' },
  { id: 'community', name: 'Community Humanist', heading: 'Lora', headingWeight: 700, body: 'Archivo', energy: -0.1, warmth: 0.6,
    tags: ['education', 'school', 'nonprofit', 'community', 'books', 'library', 'charity', 'church', 'care'],
    rationale: 'Brushed, calligraphic Lora with a sturdy grotesque body: friendly, readable, sincere.' },
  { id: 'industrial', name: 'Industrial Grade', heading: 'Archivo', headingWeight: 800, body: 'IBM Plex Sans', energy: 0.5, warmth: -0.8,
    tags: ['construction', 'logistics', 'industrial', 'engineering', 'manufacturing', 'automotive', 'energy', 'tools'],
    rationale: 'A heavy grotesque built for headlines over an engineered sans: robust and no-nonsense.' },
  { id: 'care', name: 'Gentle Care', heading: 'DM Sans', headingWeight: 700, body: 'Lora', energy: -0.2, warmth: 0.7,
    tags: ['health', 'wellness', 'clinic', 'kids', 'family', 'pet', 'yoga', 'therapy', 'baby'],
    rationale: 'Rounded geometric headlines over a soft serif body: caring without being clinical.' },
  { id: 'media', name: 'Newsroom', heading: 'Manrope', headingWeight: 800, body: 'Source Serif 4', energy: 0.2, warmth: -0.3,
    tags: ['media', 'news', 'journal', 'podcast', 'research', 'policy', 'report', 'newsletter'],
    rationale: 'Tight modern sans headlines with a highly legible text serif for long reading.' },
];

export const fontStack = (family: string) => `'${family}', ${FONTS[family]?.fallback ?? 'sans-serif'}`;
export const pairingById = (id: string) => PAIRINGS.find((p) => p.id === id) ?? PAIRINGS[0];

/** Palette mood on the same axes as pairings, from the primary color. */
export function paletteMood(primaryHex: string): { energy: number; warmth: number } {
  const { L, C, h } = hexToOklch(primaryHex);
  const energy = Math.max(-1, Math.min(1, (C - 0.09) * 10 + (L > 0.55 && L < 0.8 ? 0.2 : -0.1)));
  // Warm hues (reds → yellows, OKLCH ~10°–110°) push warm; blues/cyans push cool; greys are neutral.
  const warmth = C < 0.03 ? 0 : Math.cos(((h - 60) * Math.PI) / 180) * Math.min(1, C * 8);
  return { energy, warmth };
}

export type RankedPairing = { pairing: Pairing; score: number; reasons: string[] };

/**
 * Rule-based ranking: keyword matches from the brand brief dominate, then
 * closeness of the pairing's energy/warmth to the palette's mood.
 */
export function rankPairings(brief: string, primaryHex: string): RankedPairing[] {
  const words = new Set(brief.toLowerCase().match(/[a-z]+/g) ?? []);
  const mood = paletteMood(primaryHex);
  return PAIRINGS.map((pairing) => {
    const hits = pairing.tags.filter((t) => words.has(t) || words.has(t + 's'));
    const moodFit = 2 - Math.abs(pairing.energy - mood.energy) - Math.abs(pairing.warmth - mood.warmth) * 0.75;
    const reasons: string[] = [];
    if (hits.length) reasons.push(`Fits your brief: ${hits.join(', ')}`);
    if (moodFit > 1.2) reasons.push(`Suits a ${mood.warmth > 0.25 ? 'warm' : mood.warmth < -0.25 ? 'cool' : 'neutral'}, ${mood.energy > 0.2 ? 'vivid' : mood.energy < -0.2 ? 'muted' : 'balanced'} palette`);
    return { pairing, score: hits.length * 3 + moodFit, reasons };
  }).sort((a, b) => b.score - a.score);
}

/** Modular type scale (major third) used in previews and guidelines. */
export const TYPE_SCALE = [
  { name: 'Display', size: 49, line: 1.05 },
  { name: 'Heading 1', size: 39, line: 1.1 },
  { name: 'Heading 2', size: 31, line: 1.15 },
  { name: 'Heading 3', size: 25, line: 1.2 },
  { name: 'Body large', size: 20, line: 1.5 },
  { name: 'Body', size: 16, line: 1.55 },
  { name: 'Caption', size: 13, line: 1.4 },
];
