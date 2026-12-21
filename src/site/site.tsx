import { lazy, Suspense, useEffect } from 'react';
import { useContent } from '../content/use-content';
import { PAPERS } from '../content/papers';
import { SERVICES_PATH } from '../content/services';
import { useRoute } from '../hooks/use-route';
import { HOME_TITLE, pageTitle } from '../lib/titles';
import { Bar } from './bar';
import { Career } from './career';
import { Catalogue } from './catalogue';
import { Clients } from './clients';
import { isMoving } from './motion';
import { Research } from './research';
import { Services } from './services';
import { useRise } from './use-rise';
import { World } from './world';

const ProjectPage = lazy(() => import('./project').then(({ ProjectPage: page }) => ({ default: page })));
const PaperPage = lazy(() => import('./paper').then(({ PaperPage: page }) => ({ default: page })));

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
  const { work, paper, spot, close } = useRoute();
  useRise(content.works);
  const onServices = spot.startsWith(SERVICES_PATH);

  useEffect(() => {
    const asked = location.hash.slice(1);
    const id = MOVED[asked] ?? asked;
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, [content.loading]);

  useEffect(() => {
    if (!onServices) return;
    const target = document.getElementById(location.hash.slice(1)) ?? document.getElementById('services');
    target?.scrollIntoView({ behavior: content.loading || !isMoving() ? 'instant' : 'smooth' });
  }, [spot, onServices, content.loading]);

  const workName = work && content.works.find((entry) => entry.slug === work)?.name;
  const paperTitle = paper && PAPERS.find((entry) => entry.slug === paper)?.title;
  const name = workName || paperTitle;
  useEffect(() => {
    if (!work && !paper) document.title = onServices ? pageTitle('Services') : HOME_TITLE;
    else if (name) document.title = pageTitle(name);
  }, [work, paper, name, onServices]);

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
          <Services />
        </World>
      </main>
      {work && (
        <Suspense fallback={null}>
          <ProjectPage slug={work} onClose={close} />
        </Suspense>
      )}
      {paper && (
        <Suspense fallback={null}>
          <PaperPage slug={paper} onClose={close} />
        </Suspense>
      )}
      <Trouble />
    </>
  );
}
