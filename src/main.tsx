import { Analytics } from '@vercel/analytics/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ContentProvider } from './content/provider';
import { legacyAnchor } from './lib/work-link';
import { applyMotion } from './site/motion';
import { Site } from './site/site';

const anchor = legacyAnchor(location.pathname);
if (anchor) history.replaceState(null, '', '/' + anchor);
else if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash);

applyMotion();

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <ContentProvider>
      <Site />
    </ContentProvider>
    <Analytics />
  </StrictMode>,
);
