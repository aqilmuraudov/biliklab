import { AdminCmsPage } from './pages/AdminCmsPage';
import { LandingPage } from './pages/LandingPage';
import { PortalPage } from './pages/PortalPage';
import { StudentBetaPage } from './pages/StudentBetaPage';
import { parseRoute, usePathname } from './lib/router';

export default function App() {
  const pathname = usePathname();
  const segment = parseRoute(pathname);

  if (segment.name === 'portal') {
    return <PortalPage token={segment.token} />;
  }

  if (segment.name === 'student') {
    return <StudentBetaPage />;
  }

  if (segment.name === 'admin') {
    return <AdminCmsPage />;
  }

  return <LandingPage />;
}
