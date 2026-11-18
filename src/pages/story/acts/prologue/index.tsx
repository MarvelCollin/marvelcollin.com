import { FaEnvelope, FaFileLines, FaGithub } from 'react-icons/fa6';
import { CvButton } from '../../../../components/ui/cv-viewer';
import { CHAPTERS } from '../../chapters';
import { delay } from '../../../../lib/motion';
import { PROFILE } from '../../../../content/profile';
import { Clients } from './clients';
import { Portrait } from './portrait';
import { Review } from './review';

const COUNT = CHAPTERS.length - 1;
const SPEC: [string, string][] = [
  ['Focus', 'Fullstack engineering · AI · DevOps'],
  ['Base', 'Jakarta, Indonesia · GMT+7'],
  ['Stack', 'Go · .NET Core · TypeScript · Linux'],
];
const ROLES: { kind: string; title: string; where: string; work: string }[] = [
  {
    kind: 'Full-time',
    title: 'Fullstack Engineer · R&D Staff',
    where: 'Software Laboratory Center, BINUS University',
    work: 'Fullstack engineering · DevOps',
  },
  {
    kind: 'Internship',
    title: 'Software Engineer',
    where: 'Enrichment Program, BINUS University',
    work: 'Fullstack engineering · DevOps',
  },
  {
    kind: 'Freelance',
    title: 'Fullstack and mobile apps',
    where: 'ITEL · GW Bridge · Owl Eyewear · Sahabat Sentarum',
    work: 'Fullstack engineering · AI · Mobile',
  },
];
const step =(i: number) => delay(60 + i * 70);

export function Prologue() {
  return (
    <section
      id="prologue"
      data-chapter="prologue"
      aria-label="Prologue"
      className="relative flex min-h-[94vh] flex-col justify-center px-10 pt-[120px] pb-16 max-[900px]:min-h-[86vh] max-[900px]:px-[22px] max-[900px]:pt-[96px]"
    >
      <div className="mx-auto w-full max-w-[1280px]">
        <div className="flex items-end justify-between gap-10 max-[560px]:gap-4">
          <div>
            <div data-part="kicker" style={step(0)} className="flex items-center gap-4">
              <span className="h-px w-10 bg-accent" />
              <span className="font-mono text-[12px] uppercase tracking-[0.22em] text-accent-2">Prologue</span>
            </div>
            <h1 data-part="title" style={step(1)} className="mt-10 font-display text-[clamp(56px,10vw,148px)] font-semibold leading-[0.92] tracking-[-0.015em] max-[900px]:mt-7">
              Marvel<br />Collin.
            </h1>
          </div>
          <Portrait />
        </div>

        <div className="mt-12 flex items-start justify-between gap-16 max-[900px]:flex-col max-[900px]:gap-8">
          <ul data-part="intro" style={step(3)} className="w-full max-w-[560px] border-t border-line">
            {ROLES.map((r) => (
              <li key={r.kind} className="grid grid-cols-[96px_1fr] gap-5 border-b border-line py-4 max-[560px]:grid-cols-1 max-[560px]:gap-1.5">
                <span className="font-mono text-[11px] uppercase leading-[2.1] tracking-[0.16em] text-accent-2">{r.kind}</span>
                <div>
                  <p className="text-[16px] leading-[1.45] text-fg">{r.title}</p>
                  <p className="mt-1 text-[14px] leading-[1.5] text-fg-dim">{r.where}</p>
                  <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{r.work}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl data-part="meta" style={step(4)} className="w-[320px] shrink-0 border-t border-line max-[900px]:w-full">
            {SPEC.map(([key, value]) => (
              <div key={key} className="grid grid-cols-[76px_1fr] gap-5 border-b border-line py-2.5">
                <dt className="font-mono text-[10px] uppercase leading-[2] tracking-[0.16em] text-muted">{key}</dt>
                <dd className="text-[14px] leading-[1.5] text-fg-dim">{value}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[76px_1fr] gap-5 border-b border-line py-2.5">
              <dt className="font-mono text-[10px] uppercase leading-[2] tracking-[0.16em] text-muted">Mail</dt>
              <dd className="text-[14px] leading-[1.5]">
                <a className="text-accent-soft transition-colors hover:text-fg" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-12 flex items-start justify-between gap-16 max-[900px]:flex-col max-[900px]:gap-10">
          <Clients at={60 + 5 * 70} />
          <Review at={60 + 5 * 70 + 140} />
        </div>

        <div data-part="cta" style={step(6)} className="mt-12 flex flex-wrap items-center gap-4">
          <a
            className="group flex items-center gap-3 rounded-lg border border-accent bg-accent px-6 py-4 font-mono text-[13px] font-medium uppercase tracking-[0.1em] text-accent-ink transition-transform duration-300 hover:-translate-y-0.5 max-[560px]:w-full max-[560px]:justify-center"
            href="#work"
          >
            See the work
            <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
          </a>
          <a
            className="flex items-center gap-3 rounded-lg border border-accent px-6 py-4 font-mono text-[13px] uppercase tracking-[0.1em] text-fg transition-colors hover:bg-accent hover:text-accent-ink max-[560px]:w-full max-[560px]:justify-center"
            href="#epilogue"
          >
            <FaEnvelope size={16} aria-hidden="true" />
            Contact me
          </a>
          <a
            className="flex items-center gap-3 rounded-lg border border-line px-6 py-4 font-mono text-[13px] uppercase tracking-[0.1em] text-fg-dim transition-colors hover:border-accent hover:text-fg max-[560px]:w-full max-[560px]:justify-center"
            href="https://github.com/MarvelCollin"
            target="_blank"
            rel="noreferrer"
          >
            <FaGithub size={18} />
            GitHub profile
          </a>
          <CvButton className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-6 py-4 font-mono text-[13px] uppercase tracking-[0.1em] text-fg-dim transition-colors hover:border-accent hover:text-fg max-[560px]:w-full max-[560px]:justify-center">
            <FaFileLines size={16} aria-hidden="true" />
            View CV
          </CvButton>
        </div>

        <a
          data-part="cue"
          style={step(7)}
          href="#origin"
          className="group mt-16 flex w-fit items-center gap-4 font-mono text-[12px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-fg max-[900px]:mt-12"
        >
          <span className="tabular-nums">{COUNT} chapters</span>
          <span className="h-px w-12 bg-line transition-all duration-300 group-hover:w-20 group-hover:bg-accent" />
          <span>Start reading</span>
        </a>
      </div>
    </section>
  );
}
