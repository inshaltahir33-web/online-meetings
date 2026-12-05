import { useLocation } from 'react-router-dom';
import { APP_ROUTES } from './routes';

/** Temporary body for every route until the real screens land. */
export function ScreenTitle() {
  const { pathname } = useLocation();
  const title = APP_ROUTES.find((r) => r.path === pathname)?.title ?? '';
  return <h1 className="text-title-screen text-text">{title}</h1>;
}
