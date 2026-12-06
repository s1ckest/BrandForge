import { describeColor } from './color';
import { contrastRatio, wcag } from './contrast';
import { generatePalette, makeSwatches, ROLES, type Harmony, type Swatch } from './palette';
import type { ExtractedColor } from './quantize';
import { pairingById, paletteMood, rankPairings, TYPE_SCALE } from './typography';

export type ImageAsset = { id: string; name: string; dataUrl: string; colors: ExtractedColor[] };
export type GuidelineSection = { id: string; title: string; body: string; edited?: boolean };

export type Project = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  industry: string;
  swatches: Swatch[];
  harmony: Harmony;
  seed: number;
  images: ImageAsset[];
  logoId: string | null;
  pairingId: string;
  guidelines: GuidelineSection[];
  createdAt: number;
  updatedAt: number;
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Role-named colors; palette order defines roles. */
export function roles(p: Pick<Project, 'swatches'>) {
  const [primary, secondary, accent, light, dark] = p.swatches.map((s) => s.hex);
  return { primary, secondary, accent, light, dark };
}

/** Whichever of the brand's Light/Dark reads better on `bg`. */
export function inkOn(p: Pick<Project, 'swatches'>, bg: string) {
  const { light, dark } = roles(p);
  return contrastRatio(light, bg) >= contrastRatio(dark, bg) ? light : dark;
}

export function newProject(init: Partial<Project> = {}): Project {
  const harmony = init.harmony ?? 'complementary';
  const base = init.swatches?.[0]?.hex ?? '#3D5AFE';
  const p: Project = {
    id: uid(),
    name: 'Untitled brand',
    tagline: '',
    description: '',
    industry: '',
    swatches: makeSwatches(generatePalette(base, harmony)),
    harmony,
    seed: 1,
    images: [],
    logoId: null,
    pairingId: 'tech',
    guidelines: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...init,
  };
  if (!init.pairingId) p.pairingId = rankPairings(briefText(p), roles(p).primary)[0].pairing.id;
  if (!p.guidelines.length) p.guidelines = generateGuidelines(p);
  return p;
}

export const briefText = (p: Pick<Project, 'name' | 'tagline' | 'description' | 'industry'>) =>
  [p.name, p.tagline, p.description, p.industry].join(' ');

const pct = (r: number) => r.toFixed(1);

/** Accessible text/background pairs within the palette, best first. */
export function accessiblePairs(p: Pick<Project, 'swatches'>) {
  const out: { fg: number; bg: number; ratio: number; level: 'AAA' | 'AA' | 'AA Large' }[] = [];
  p.swatches.forEach((f, i) =>
    p.swatches.forEach((b, j) => {
      if (i === j) return;
      const w = wcag(f.hex, b.hex);
      if (w.aaLarge) out.push({ fg: i, bg: j, ratio: w.ratio, level: w.aaaNormal ? 'AAA' : w.aaNormal ? 'AA' : 'AA Large' });
    }),
  );
  return out.sort((a, b) => b.ratio - a.ratio);
}

const SECTION_TITLES: Record<string, string> = {
  story: 'Brand story',
  voice: 'Voice and tone',
  logo: 'Logo usage',
  color: 'Color usage',
  type: 'Typography',
  imagery: 'Imagery and layout',
};

/** Rule-based guideline copy from the brief, palette and type pairing. */
export function generateSection(p: Project, id: string): string {
  const name = p.name || 'The brand';
  const pairing = pairingById(p.pairingId);
  const r = roles(p);
  const mood = paletteMood(r.primary);
  const n = (i: number) => `${ROLES[i]} (${describeColor(p.swatches[i].hex)}, ${p.swatches[i].hex})`;
  switch (id) {
    case 'story': {
      const intro = p.tagline ? `${name}: ${p.tagline}.` : `${name}.`;
      const desc = p.description || 'Describe what the brand does, who it serves and why it exists.';
      return `${intro}\n\n${desc}\n\nEvery touchpoint should make that promise feel tangible: consistent color, confident type and plain, specific language.`;
    }
    case 'voice': {
      const traits =
        mood.energy > 0.2
          ? mood.warmth > 0.2 ? ['Energetic', 'Generous', 'Playful'] : ['Bold', 'Direct', 'Optimistic']
          : mood.warmth > 0.2 ? ['Warm', 'Grounded', 'Sincere'] : ['Calm', 'Precise', 'Assured'];
      const register = pairing.energy < -0.3 ? 'measured, unhurried sentences' : pairing.energy > 0.4 ? 'short, punchy lines' : 'clear, conversational sentences';
      return `${name} sounds ${traits.map((t) => t.toLowerCase()).join(', ')}.\n\n• ${traits[0]}: lead with what matters to the reader, not with ourselves.\n• ${traits[1]}: prefer concrete details over adjectives.\n• ${traits[2]}: write in ${register}, in active voice and sentence case.\n\nAvoid jargon, exclamation marks in headlines and claims we cannot back up.`;
    }
    case 'logo':
      return `Place the logo on ${ROLES[3]} or ${ROLES[0]} backgrounds only. Keep clear space around it equal to the height of the first letter of the wordmark, and never set it smaller than 24 px on screen or 12 mm in print.\n\nDo not stretch, rotate, recolor outside the palette, add shadows or place it over busy photography.`;
    case 'color': {
      const best = accessiblePairs(p).find((x) => x.level !== 'AA Large');
      return `Use the 60-30-10 rule: ${n(3)} for about 60% of a layout, ${n(0)} for 30%, and ${n(2)} for the remaining 10%, mostly calls to action. ${n(1)} supports illustration, charts and secondary surfaces; ${n(4)} is for body text.\n\n` +
        (best ? `For text, the strongest pair is ${ROLES[best.fg]} on ${ROLES[best.bg]} (${pct(best.ratio)}:1, WCAG ${best.level}). Check every new text/background combination against the contrast table before it ships.` : 'No palette pair reaches AA for body text yet: adjust Light or Dark before publishing.');
    }
    case 'type': {
      const t = TYPE_SCALE;
      return `Headlines use ${pairing.heading} at weight ${pairing.headingWeight}; body text uses ${pairing.body} at 400. ${pairing.rationale}\n\nScale (major third): ${t.map((s) => `${s.name} ${s.size}px`).join(', ')}. Keep body lines between 45 and 75 characters, set headings in sentence case, and never use more than these two families.`;
    }
    case 'imagery':
      return `Choose ${mood.warmth > 0.2 ? 'warm, naturally lit' : mood.warmth < -0.2 ? 'cool, crisp, high-clarity' : 'balanced, natural'} photography with ${mood.energy > 0.2 ? 'strong subjects and movement' : 'calm compositions and generous negative space'}. Let one hue from the palette echo in each image.\n\nAlign layouts to a consistent grid, keep generous margins, and give each page one clear focal point.`;
  }
  return '';
}

export function generateGuidelines(p: Project, keep: GuidelineSection[] = []): GuidelineSection[] {
  return Object.entries(SECTION_TITLES).map(([id, title]) => {
    const kept = keep.find((s) => s.id === id && s.edited);
    return kept ?? { id, title, body: generateSection(p, id) };
  });
}
