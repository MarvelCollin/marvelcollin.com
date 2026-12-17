import { lazy, Suspense, useEffect } from 'react';
import { useContent } from '../content/use-content';
import { usePaperHash, useWorkHash } from '../hooks/use-work-hash';
import { Bar } from './bar';
import { Career } from './career';
import { Catalogue } from './catalogue';
import { Clients } from './clients';
import { Research } from './research';
import { useRise } from './use-rise';
import { World } from './world';

const ProjectPage = lazy(() => import('./project').then(({ ProjectPage: page }) => ({ default: page })));

const MOVED: Record<string, string> = { origin: 'experience', practice: 'skills', craft: 'skills', epilogue: 'contact' };

function Trouble() {
  const { error, refresh } = useContent();
  if (!error) return null;
  return (
    <div role="alert" className="trouble">
      <p>The project list did not load.</p>
      <button type="button" className="button" onClick={() => void refresh()}>Try again</button>
    </div>
  );
}

export function Site() {
  const content = useContent();
  const { slug, close } = useWorkHash();
  const { slug: paper } = usePaperHash();
  useRise(content.works);

  useEffect(() => {
    const asked = location.hash.slice(1);
    const id = paper ? `paper-${paper}` : (MOVED[asked] ?? asked);
    if (!id || id.startsWith('/')) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, [paper, content.loading]);

  return (
    <>
      <a className="skip" href="#projects">Skip to the project list</a>
      <Bar />
      <main>
        <World>
          <Catalogue />
          <Career />
          <Research />
          <Clients />
        </World>
      </main>
      {slug && (
        <Suspense fallback={null}>
          <ProjectPage slug={slug} onClose={close} />
        </Suspense>
      )}
      <Trouble />
    </>
  );
}
