import { COLOR_TOKENS, TOKEN_LIST, contrastRatio } from '../design/tokens';
import './brand.css';

export default function BrandPage() {
  const surfaces = [
    { key: 'ivory', label: 'Ivory', rgb: COLOR_TOKENS.ivory.rgb },
    { key: 'white', label: 'White', rgb: COLOR_TOKENS.white.rgb },
    { key: 'navy', label: 'Navy', rgb: COLOR_TOKENS.navy.rgb },
    { key: 'deep', label: 'Deep', rgb: COLOR_TOKENS.deep.rgb },
  ] as const;

  const grouped = {
    brand: TOKEN_LIST.filter((t) => t.group === 'brand'),
    surface: TOKEN_LIST.filter((t) => t.group === 'surface'),
    status: TOKEN_LIST.filter((t) => t.group === 'status'),
  };

  return (
    <div className="av av-brand-sheet">
      <header className="bg-deep text-white border-b border-gold/50 px-8 py-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <img src="/brand/avita-mark.svg" alt="AVITA shield mark" width={42} height={49} />
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-gold-light m-0">
                AVITA DESIGN SYSTEM · INTERNAL REFERENCE
              </p>
              <h1 className="font-serif text-2xl font-semibold text-white m-0 mt-1">
                Technical Colour Tokens &amp; Brand Usage Sheet
              </h1>
            </div>
          </div>
          <span className="font-mono text-xs text-gold-light border border-gold/60 px-3 py-1 rounded">
            WCAG 2.2 · Sethu DID &amp; Verifiable Credentials
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-8 py-8 space-y-10 bg-ivory text-ink">
        {(
          [
            ['2.1 Brand Palette', grouped.brand],
            ['2.2 Text & Structure', grouped.surface],
            ['2.3 Status Colours', grouped.status],
          ] as const
        ).map(([heading, items]) => (
          <section key={heading} aria-labelledby={heading}>
            <h2 id={heading} className="font-serif text-xl font-semibold text-navy mb-4 pb-2 border-b border-rule">
              {heading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((tok) => (
                <article
                  key={tok.name}
                  className="bg-white border border-rule rounded overflow-hidden flex flex-col"
                >
                  <div
                    className="h-16 border-b border-rule"
                    style={{ backgroundColor: `rgb(${tok.rgb.join(' ')})` }}
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <strong className="font-mono text-sm text-navy">{tok.name}</strong>
                        <span className="font-mono text-xs text-muted">{tok.hex}</span>
                      </div>
                      <div className="font-mono text-[11px] text-muted mt-1">
                        rgb({tok.rgb.join(', ')}) · hsl({tok.hsl})
                      </div>
                      <p className="text-xs text-ink mt-2 mb-0 leading-relaxed">{tok.role}</p>
                      {tok.neverUsedFor && (
                        <p className="text-[11px] text-err-text mt-1 mb-0 font-semibold">
                          Never used for: {tok.neverUsedFor}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-1 pt-2 border-t border-rule font-mono text-[11px] tabular-nums">
                      {surfaces.map((s) => {
                        const ratio = contrastRatio(tok.rgb, s.rgb);
                        const passAA = ratio >= 4.5;
                        const passGraphic = ratio >= 3.0;
                        return (
                          <div key={s.key} className="bg-ivory px-1.5 py-1 rounded text-center">
                            <div className="text-[10px] text-muted">{s.label}</div>
                            <div className={passAA ? 'text-ok font-bold' : passGraphic ? 'text-gold-dark font-semibold' : 'text-err-text'}>
                              {ratio.toFixed(2)}:1
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

        {/* Section 4.3 Logo Usage Sheet */}
        <section aria-labelledby="logo-usage">
          <h2 id="logo-usage" className="font-serif text-xl font-semibold text-navy mb-4 pb-2 border-b border-rule">
            4. Logo Variants, Clear Space &amp; Usage Rules
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-rule rounded p-4 flex flex-col items-center gap-3">
              <img src="/brand/avita-mark.svg" alt="Standard 48x56 mark" width={48} height={56} />
              <div className="text-center">
                <strong className="text-xs text-navy block">Standard Mark (48×56)</strong>
                <span className="font-mono text-[11px] text-muted">avita-mark.svg · ≥ 32px</span>
              </div>
            </div>

            <div className="bg-white border border-rule rounded p-4 flex flex-col items-center gap-3">
              <div className="h-[56px] flex items-center justify-center">
                <img src="/brand/avita-mark-24.svg" alt="24px optical mark" width={24} height={28} />
              </div>
              <div className="text-center">
                <strong className="text-xs text-navy block">24px Optical Mark</strong>
                <span className="font-mono text-[11px] text-muted">Heads +15%, thicker arcs, no lines</span>
              </div>
            </div>

            <div className="bg-white border border-rule rounded p-4 flex flex-col items-center gap-3">
              <img src="/brand/avita-mark-knockout.svg" alt="Monochrome knockout mark" width={48} height={56} />
              <div className="text-center">
                <strong className="text-xs text-navy block">Monochrome Knockout</strong>
                <span className="font-mono text-[11px] text-muted">Single-colour print</span>
              </div>
            </div>

            <div className="bg-white border border-rule rounded p-4 flex flex-col items-center gap-3">
              <div className="h-[56px] flex items-center justify-center">
                <img src="/brand/avita-favicon-16.svg" alt="16px favicon mark" width={16} height={16} />
              </div>
              <div className="text-center">
                <strong className="text-xs text-navy block">16px Favicon</strong>
                <span className="font-mono text-[11px] text-muted">Hand-tuned pixel grid</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-rule rounded p-4">
              <h3 className="text-sm font-bold text-navy m-0 mb-2">Clear Space &amp; Minimum Size</h3>
              <p className="text-xs text-ink leading-relaxed m-0">
                Maintain clear space on all four sides at least equal to the height of the centre figure&apos;s head
                (<strong>x = 7.2u</strong> on the 48×56 viewBox). Use the 24px optical mark below 32px height, and the
                16px favicon at 16px. Never render the standard mark below 28px.
              </p>
            </div>

            <div className="bg-white border border-rule rounded p-4">
              <h3 className="text-sm font-bold text-navy m-0 mb-2">Flat Geometry Rule</h3>
              <p className="text-xs text-ink leading-relaxed m-0">
                The shield uses solid <span className="font-mono">navy</span> (#142B49),{' '}
                <span className="font-mono">gold</span> (#B08D57) stroke &amp; check, and{' '}
                <span className="font-mono">white</span> figures. No gradients, drop shadows, blur filters, or raster
                imagery inside any mark SVG.
              </p>
            </div>

            <div className="bg-white border border-rule rounded p-4">
              <h3 className="text-sm font-bold text-err-text m-0 mb-2">Don&apos;ts</h3>
              <ul className="text-xs text-ink leading-relaxed m-0 pl-4 space-y-1">
                <li>Do not combine with the Ashoka emblem, government seals, or police badges.</li>
                <li>Do not apply linear or radial gradients inside the shield.</li>
                <li>Do not place gold body text (&lt;18px) on ivory or white surfaces.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

