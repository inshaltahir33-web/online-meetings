import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Home } from './Home';

// The gallery is a dev tool: the import is dropped from production builds.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('../screens/Gallery/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

export function Router() {
  return (
    <HashRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          {Gallery && <Route path="/gallery" element={<Gallery />} />}
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
