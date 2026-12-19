import { Analytics } from '@vercel/analytics/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ContentProvider } from './content/provider';
import { pathFromLegacyHash } from './lib/work-link';
import { applyMotion } from './site/motion';
import { Site } from './site/site';

const legacyPath = pathFromLegacyHash(location.hash);
if (legacyPath) history.replaceState(null, '', legacyPath + location.search);

applyMotion();

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <ContentProvider>
      <Site />
    </ContentProvider>
    <Analytics />
  </StrictMode>,
);
