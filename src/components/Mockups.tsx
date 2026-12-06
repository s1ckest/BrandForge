import type { CSSProperties } from 'react';
import { inkOn, roles, type Project } from '../lib/project';
import { fontStack, pairingById } from '../lib/typography';

type Props = { p: Project };

function useBrand(p: Project) {
  const r = roles(p);
  const pairing = pairingById(p.pairingId);
  const head: CSSProperties = { fontFamily: fontStack(pairing.heading), fontWeight: pairing.headingWeight };
  const body: CSSProperties = { fontFamily: fontStack(pairing.body), fontWeight: 400 };
  const logo = p.images.find((i) => i.id === p.logoId);
  const name = p.name || 'Your brand';
  const domain = (p.name || 'yourbrand').toLowerCase().replace(/[^a-z0-9]+/g, '') + '.com';
  return { r, head, body, logo, name, domain, on: (bg: string) => inkOn(p, bg) };
}

/** Uploaded logo, or a monogram built from the brand's initial. */
export function Mark({ p, size, bg, color }: Props & { size: number; bg?: string; color?: string }) {
  const { r, head, logo, name } = useBrand(p);
  if (logo) return <img src={logo.dataUrl} alt="" style={{ height: size, width: 'auto', maxWidth: size * 3, objectFit: 'contain', display: 'block' }} />;
  const fill = bg ?? r.primary;
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.28, background: fill, color: color ?? inkOn(p, fill), display: 'grid', placeItems: 'center', ...head, fontSize: size * 0.56, lineHeight: 1, flex: 'none' }}>
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

export function BusinessCard({ p }: Props) {
  const { r, head, body, name, domain, on } = useBrand(p);
  const card: CSSProperties = { width: 350, height: 200, borderRadius: 6, boxShadow: '0 1px 2px rgba(0,0,0,.12), 0 8px 24px rgba(0,0,0,.10)', position: 'relative', overflow: 'hidden' };
  return (
    <div className="mock-cards">
      <div style={{ ...card, background: r.primary, color: on(r.primary), display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Mark p={p} size={40} bg={r.light} color={r.primary} />
          <span style={{ ...head, fontSize: 26, letterSpacing: '-0.01em' }}>{name}</span>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, background: r.accent }} />
      </div>
      <div style={{ ...card, background: r.light, color: r.dark, padding: 26, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ ...head, fontSize: 19, color: r.dark }}>Your name</div>
          <div style={{ ...body, fontSize: 12, opacity: 0.75, marginTop: 2 }}>Founder</div>
        </div>
        <div style={{ ...body, fontSize: 11.5, lineHeight: 1.6 }}>
          <div>hello@{domain}</div>
          <div>+1 555 0100</div>
          <div style={{ color: r.primary === r.light ? r.dark : r.primary, fontWeight: 600 }}>{domain}</div>
        </div>
        <div style={{ position: 'absolute', right: 26, top: 26 }}><Mark p={p} size={28} /></div>
      </div>
    </div>
  );
}

export function WebsiteHeader({ p }: Props) {
  const { r, head, body, logo, name, on } = useBrand(p);
  const photo = p.images.find((i) => i.id !== p.logoId) ?? null;
  return (
    <div style={{ width: 760, background: r.light, color: r.dark, borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,.12), 0 12px 32px rgba(0,0,0,.10)' }}>
      <div style={{ height: 26, background: '#E9E9E7', display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px' }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 8, height: 8, borderRadius: 4, background: '#C9C9C6' }} />)}
      </div>
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 36px', ...body, fontSize: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Mark p={p} size={28} />
          {!logo && <span style={{ ...head, fontSize: 18 }}>{name}</span>}
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <span>Products</span><span>About</span><span>Journal</span>
          <span style={{ background: r.dark, color: r.light, padding: '7px 14px', borderRadius: 4 }}>Contact</span>
        </div>
      </nav>
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 32, padding: '28px 36px 40px', alignItems: 'center' }}>
        <div>
          <h1 style={{ ...head, fontSize: 40, lineHeight: 1.08, margin: 0, letterSpacing: '-0.015em', color: r.dark }}>{p.tagline || name}</h1>
          <p style={{ ...body, fontSize: 14.5, lineHeight: 1.6, margin: '16px 0 22px', maxWidth: 360, opacity: 0.85 }}>
            {(p.description || 'Tell people what you do, who it is for and why it matters.').slice(0, 160)}
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <span style={{ ...body, fontWeight: 600, fontSize: 13.5, background: r.accent, color: on(r.accent), padding: '10px 18px', borderRadius: 4 }}>Get started</span>
            <span style={{ ...body, fontWeight: 600, fontSize: 13.5, border: `1.5px solid ${r.dark}`, padding: '9px 17px', borderRadius: 4 }}>Learn more</span>
          </div>
        </div>
        <div style={{ height: 250, borderRadius: 6, overflow: 'hidden', background: r.secondary, position: 'relative' }}>
          {photo ? (
            <img src={photo.dataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <>
              <div style={{ position: 'absolute', width: 220, height: 220, borderRadius: '50%', background: r.primary, right: -40, top: -50 }} />
              <div style={{ position: 'absolute', width: 140, height: 140, background: r.accent, left: 30, bottom: -30, transform: 'rotate(18deg)', borderRadius: 12 }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function SocialPost({ p }: Props) {
  const { r, head, body, name, domain, on } = useBrand(p);
  return (
    <div style={{ width: 360, height: 360, background: r.primary, color: on(r.primary), position: 'relative', overflow: 'hidden', borderRadius: 4, boxShadow: '0 1px 2px rgba(0,0,0,.12), 0 8px 24px rgba(0,0,0,.10)' }}>
      <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', border: `40px solid ${r.secondary}`, right: -120, bottom: -120, opacity: 0.9 }} />
      <div style={{ position: 'absolute', width: 60, height: 60, borderRadius: '50%', background: r.accent, right: 40, top: 40 }} />
      <div style={{ position: 'absolute', left: 30, top: 30, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Mark p={p} size={30} bg={r.light} color={r.primary} />
        <span style={{ ...body, fontSize: 13, fontWeight: 500 }}>@{domain.replace('.com', '')}</span>
      </div>
      <div style={{ position: 'absolute', left: 30, right: 90, bottom: 34 }}>
        <div style={{ ...head, fontSize: 34, lineHeight: 1.05, letterSpacing: '-0.01em' }}>{p.tagline || `Meet ${name}`}</div>
        <div style={{ ...body, fontSize: 13, marginTop: 12, opacity: 0.85 }}>{name}</div>
      </div>
    </div>
  );
}

export function Packaging({ p }: Props) {
  const { r, head, body, name } = useBrand(p);
  const panel: CSSProperties = { height: 300, boxSizing: 'border-box', position: 'relative', overflow: 'hidden' };
  return (
    <div style={{ display: 'flex', filter: 'drop-shadow(0 10px 18px rgba(0,0,0,.16))' }}>
      <div style={{ ...panel, width: 210, background: r.light, color: r.dark, padding: '30px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, background: r.primary }} />
        <div style={{ position: 'relative', marginTop: 22 }}><Mark p={p} size={36} /></div>
        <div>
          <div style={{ ...head, fontSize: 28, lineHeight: 1.05 }}>{name}</div>
          <div style={{ ...body, fontSize: 11, marginTop: 8, lineHeight: 1.45, opacity: 0.8 }}>{p.tagline || 'Product name'}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', ...body, fontSize: 10 }}>
          <span>Net wt 250 g</span>
          <span style={{ width: 26, height: 26, borderRadius: '50%', background: r.accent }} />
        </div>
      </div>
      <div style={{ ...panel, width: 90, background: r.secondary, color: inkOn(p, r.secondary), padding: '56px 14px 20px', ...body, fontSize: 8.5, lineHeight: 1.5 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, background: r.dark }} />
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Ingredients</div>
        <div style={{ opacity: 0.85 }}>Made in small batches with care. Recyclable packaging.</div>
        <div style={{ position: 'absolute', bottom: 18, left: 14, right: 14, height: 28, background: `repeating-linear-gradient(90deg, ${r.dark} 0 2px, transparent 2px 4px, ${r.dark} 4px 5px, transparent 5px 8px)` }} />
      </div>
    </div>
  );
}

export const MOCKUPS = [
  { id: 'card', title: 'Business card', C: BusinessCard },
  { id: 'web', title: 'Website header', C: WebsiteHeader },
  { id: 'social', title: 'Social post', C: SocialPost },
  { id: 'pack', title: 'Packaging', C: Packaging },
] as const;
