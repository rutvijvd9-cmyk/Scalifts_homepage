import Link from 'next/link';

export function SiteHeader() {
  return (
    <header
      style={{
        borderBottom: '1px solid var(--scalifts-border)',
        backgroundColor: 'var(--scalifts-ivory)',
        padding: '18px 24px',
      }}
    >
      <div
        style={{
          maxWidth: '1180px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
          flexWrap: 'wrap',
        }}
      >
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: 'var(--scalifts-charcoal)' }}>
          <img src="/logos/logo.webp" alt="Scalifts" width={36} height={36} style={{ objectFit: 'contain' }} />
          <span style={{ fontFamily: 'var(--font-serif)', fontSize: '22px', fontWeight: 600, letterSpacing: '0.02em' }}>
            Scalifts
          </span>
        </Link>

        <nav aria-label="Primary" style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', fontSize: '14px' }}>
          <Link href="/about" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>About</Link>
          <Link href="/capabilities" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Capabilities</Link>
          <Link href="/services" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Services</Link>
          <Link href="/solutions" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Solutions</Link>
          <Link href="/industries" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Industries</Link>
          <Link href="/insights" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Insights</Link>
          <Link href="/faq" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>FAQ</Link>
          <Link
            href="/contact"
            style={{
              color: 'var(--scalifts-ivory)',
              backgroundColor: 'var(--scalifts-navy)',
              padding: '8px 16px',
              textDecoration: 'none',
            }}
          >
            Let’s talk ↗
          </Link>
        </nav>
      </div>
    </header>
  );
}
