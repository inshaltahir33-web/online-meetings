import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { APP_ROUTES } from './routes';
import { ScreenTitle } from './ScreenTitle';

// The gallery is a dev tool: the import is dropped from production builds.
const Gallery = import.meta.env.DEV
  ? lazy(() => import('../screens/Gallery/Gallery').then((m) => ({ default: m.Gallery })))
  : null;

export function Router() {
  return (
    <HashRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/join" replace />} />
            {APP_ROUTES.map((r) => (
              <Route key={r.path} path={r.path} element={<ScreenTitle />} />
            ))}
          </Route>
          {Gallery && <Route path="/gallery" element={<Gallery />} />}
          <Route path="*" element={<Navigate to="/join" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
