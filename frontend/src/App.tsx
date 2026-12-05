import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { DevBanner } from './components/layout/DevBanner';
import { PageTransition } from './components/layout/PageTransition';
import { HeartStage } from './components/3d/HeartStage';
import { ModelCardProvider } from './hooks/ModelCardProvider';
import Overview from './pages/Overview';
import Assessment from './pages/Assessment';
import Results from './pages/Results';
import About from './pages/About';
import NotFound from './pages/NotFound';

// Recharts is only needed on Model Insights, so that page loads on demand.
const ModelInsights = lazy(() => import('./pages/ModelInsights'));

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  }, []);
  useEffect(() => {
    if (hash) {
      // Wait for the page transition to mount the target.
      const id = decodeURIComponent(hash.slice(1));
      const t = window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ block: 'start' });
          if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
          el.focus({ preventScroll: true });
        }
      }, 450);
      return () => window.clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const location = useLocation();
  return (
    <ModelCardProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <HeartStage />
      <div className="app-shell">
        <DevBanner />
        <Navbar />
        <ScrollManager />
        <main id="main" className="app-main" tabIndex={-1}>
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition key={location.pathname}>
              <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
                <Routes location={location}>
                  <Route path="/" element={<Overview />} />
                  <Route path="/assessment" element={<Assessment />} />
                  <Route path="/results" element={<Results />} />
                  <Route path="/model-insights" element={<ModelInsights />} />
                  <Route path="/about" element={<About />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </PageTransition>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </ModelCardProvider>
  );
}
