import { Suspense, useEffect, useLayoutEffect } from 'react';
import { createBrowserRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { LenisProvider } from './lib/motion.jsx';
import { AboutBook, Archive, CaseStudy, GamePanel, Letter } from './lib/features.js';
import Sky from './components/Sky.jsx';
import Cursor from './components/Cursor.jsx';
import Dock from './components/Dock.jsx';
import GutterLife from './components/GutterLife.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';
import Safe from './components/Safe.jsx';

function Shell() {
  const { pathname, hash } = useLocation();

  useEffect(() => { history.scrollRestoration = 'manual'; }, []);

  // New page: start at the top, or at the anchor (retry while lazy content mounts).
  useLayoutEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    let tries = 0;
    const id = setInterval(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el || ++tries > 24) {
        clearInterval(id);
        if (el) {
          const mt = parseFloat(getComputedStyle(el).scrollMarginTop) || 88;
          window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - mt, behavior: 'instant' });
        }
      }
    }, 50);
    return () => clearInterval(id);
  }, [pathname, hash]);

  const isCase = pathname !== '/';

  return (
    <LenisProvider>
      <div className="page-frame">
        <Sky compact={isCase} />
        <div className="route-view" key={pathname}>
          <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
      <GutterLife />
      <Dock />
      <Cursor />
      <Safe><AboutBook /></Safe>
      <Safe><Letter /></Safe>
    </LenisProvider>
  );
}

// Dev-only routes that mount one feature on its own, for building and screenshots.
function DevFeature({ name }) {
  useEffect(() => {
    const t = setTimeout(() => {
      if (name === 'book') window.dispatchEvent(new CustomEvent('eb:open-book', { detail: {} }));
      if (name === 'letter') window.dispatchEvent(new CustomEvent('eb:open-letter'));
    }, 400);
    return () => clearTimeout(t);
  }, [name]);
  if (name === 'game') {
    return (
      <div style={{ padding: 80, display: 'grid', placeItems: 'center' }}>
        <Safe><GamePanel onClose={() => {}} /></Safe>
      </div>
    );
  }
  return <div style={{ minHeight: '100dvh' }} />;
}

const devRoutes = import.meta.env.DEV
  ? ['book', 'letter', 'game'].map((n) => ({ path: `__dev/${n}`, element: <DevFeature name={n} /> }))
  : [];

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/work/:slug', element: <CaseStudy /> },
      { path: '/archive', element: <Archive /> },
      ...devRoutes,
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
