import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--scalifts-border)',
        backgroundColor: 'var(--scalifts-sandstone)',
        padding: '48px 24px',
        marginTop: '72px',
      }}
    >
      <div
        style={{
          maxWidth: '1180px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '24px',
          fontSize: '14px',
          color: 'var(--scalifts-muted)',
        }}
      >
        <div>
          <strong style={{ color: 'var(--scalifts-charcoal)', fontFamily: 'var(--font-serif)', fontSize: '18px' }}>
            Scalifts
          </strong>
          <p style={{ margin: '6px 0 0' }}>Your Growth. Our Mission.</p>
        </div>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/about" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>About</Link>
          <Link href="/capabilities" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Capabilities</Link>
          <Link href="/services" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Services</Link>
          <Link href="/solutions" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Solutions</Link>
          <Link href="/industries" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Industries</Link>
          <Link href="/insights" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Insights</Link>
          <Link href="/faq" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>FAQ</Link>
          <Link href="/contact" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Contact</Link>
          <Link href="/privacy-policy" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Privacy</Link>
          <Link href="/terms-of-service" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Terms</Link>
          <Link href="/cookie-policy" style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>Cookies</Link>
        </div>
      </div>
    </footer>
  );
}
