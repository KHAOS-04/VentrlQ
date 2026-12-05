import { useEffect } from 'react';
import { useDocumentTitle } from '../hooks/hooks';
import { heartStore } from '../state/heartStore';
import { ButtonLink } from '../components/ui/Button';

export default function NotFound() {
  useDocumentTitle('Page not found');
  useEffect(() => heartStore.preset('closing', { opacity: 0.4 }), []);
  return (
    <section className="dark" style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', padding: '160px 0 80px', textAlign: 'center' }}>
      <div className="container">
        <p className="eyebrow">404</p>
        <h1 className="section-title" style={{ margin: '14px auto 0' }}>This page isn’t part of VentrIQ.</h1>
        <p className="section-lede" style={{ margin: '16px auto 28px' }}>The address may be mistyped, or the page may have moved.</p>
        <ButtonLink to="/" variant="primaryDark" arrow>Back to Overview</ButtonLink>
      </div>
    </section>
  );
}
