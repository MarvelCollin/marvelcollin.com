import { useMemo, useState } from 'react';
import { AWARD_SCENES } from '../content/award-scenes';
import { HIGHLIGHTS, type Highlight } from '../content/highlights';
import { skillGroup, SKILL_GROUPS, type SkillGroup } from '../content/skill-groups';
import { useContent } from '../content/use-content';
import { freelanceClients, SITE_CLIENTS } from '../lib/clients';
import { employment } from '../lib/employment';
import { asset } from '../lib/asset';
import { span } from '../lib/tenure';
import type { Education, HistoryItem, Project } from '../types/content';
import { plain } from './plain';
import { shaped, toned } from './tone';

const EARLIEST_SCREEN = 2022;
const CAREER_TONE = '#9c190a';

const SYMBOLS: Record<SkillGroup, { shape: string; tone: string }> = {
  languages: { shape: '</>', tone: '#0057b0' },
  web: { shape: 'globe', tone: '#005f6e' },
  data: { shape: 'database', tone: '#0a6844' },
  ai: { shape: 'network', tone: '#9c1f4b' },
  devops: { shape: 'loop', tone: '#1b3f86' },
  apps: { shape: 'phone', tone: '#8a3410' },
  other: { shape: 'gear', tone: '#4b4b10' },
};

const SHAPES = Object.values(SYMBOLS).map(({ shape }) => shape).join(' ');

interface Entry {
  id: string;
  title: string;
  place: string;
  when: string;
  kind?: string;
  note: string;
}

interface Year {
  year: number;
  entries: Entry[];
}

const yearStarted = (period: string) => Math.floor((span(period)?.from ?? 0) / 12);

const clientsOf = (works: Project[]) => [...SITE_CLIENTS, ...freelanceClients(works)];

function reach(works: Project[]): Highlight[] {
  const clients = clientsOf(works);
  const countries = new Set(clients.map(({ place }) => place.split(', ').pop()));
  return [
    { value: String(clients.length), label: 'clients' },
    { value: String(countries.size), label: 'countries' },
  ];
}

function fromPost(item: HistoryItem, works: Project[]): Entry {
  const { title, kind } = employment(item.role);
  if (kind === 'Freelance') {
    const names = clientsOf(works).map(({ name }) => name);
    return { id: item.id, title: 'Freelance engineer', place: 'Remote', when: item.yr, note: `Clients so far: ${names.join(', ')}.` };
  }
  return { id: item.id, title: plain(title), place: plain(item.where), when: item.yr, kind: kind?.toLowerCase(), note: item.note };
}

function byYear(experience: HistoryItem[], education: Education[], works: Project[]): Year[] {
  const years = new Map<number, Entry[]>();
  const add = (period: string, entry: Entry) => {
    const year = Math.max(yearStarted(period), EARLIEST_SCREEN);
    years.set(year, [...(years.get(year) ?? []), entry]);
  };
  experience.forEach((item) => add(item.yr, fromPost(item, works)));
  education.forEach(({ id, degree, school, yr, note }) => add(yr, { id, title: plain(degree), place: plain(school), when: yr, note }));
  return [...years].map(([year, entries]) => ({ year, entries })).sort((a, b) => b.year - a.year);
}

function Years() {
  const { works, experience, education } = useContent();
  const years = useMemo(() => byYear(experience, education, works), [experience, education, works]);
  const screens = years.length > 0 ? years : [{ year: 0, entries: [] }];
  const highlights = (year: number) => (year === years[0]?.year ? reach(works) : (HIGHLIGHTS[year] ?? []));

  return (
    <section id="experience" className="years" aria-labelledby="experience-title">
      {screens.map(({ year, entries }, i) => (
        <article key={year} className="year" data-shape={year || undefined} data-side="left" data-tone={CAREER_TONE} style={toned(CAREER_TONE)}>
          <div className="panel">
            {i === 0 && <h2 id="experience-title" data-rise>Experience</h2>}
            {year > 0 && <h3 className="year-name">{year}</h3>}
            {highlights(year).length > 0 && (
              <dl className="highlights" data-rise>
                {highlights(year).map(({ value, label }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <ul className="entries" data-many={entries.length > 3 || undefined}>
              {entries.map(({ id, title, place, when, kind, note }) => (
                <li key={id} data-rise>
                  <h4>{title}</h4>
                  <p className="entry-place">{place}</p>
                  <p>{when}{kind && <>, <span className="whole">{kind}</span></>}</p>
                  {note && <p className="entry-note">{note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </section>
  );
}

function Skills() {
  const { skills } = useContent();
  const [chosen, setChosen] = useState<SkillGroup>('languages');
  const { shape, tone } = SYMBOLS[chosen];
  const names = skills.filter((skill) => skillGroup(skill.name) === chosen).map((skill) => skill.name.replace(' · ', ' and '));

  return (
    <section id="skills" className="skills" aria-labelledby="skills-title" data-shape={shape} data-shapes={SHAPES} data-tone={tone} style={toned(tone)}>
      <div className="panel">
        <h2 id="skills-title" data-rise>Skills</h2>
        <div className="skill-groups" role="group" aria-label="Skill groups" data-rise>
          {SKILL_GROUPS.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={chosen === key} onClick={() => setChosen(key)}>
              {label.replace(' / ', ' and ').replace(' & ', ' and ')}
            </button>
          ))}
        </div>
        <p className="skill-names" aria-live="polite">
          <span key={chosen}>{names.join(', ')}</span>
        </p>
      </div>
    </section>
  );
}

function Awards() {
  const { recognition } = useContent();
  if (recognition.length === 0) return null;
  return (
    <section id="recognition" className="awards" aria-labelledby="awards-title">
      {recognition.map(({ id, name, where, yr, image }, i) => {
        const scene = AWARD_SCENES[image ?? ''] ?? AWARD_SCENES['/certs/best-assistant.png'];
        const [title, ...detail] = name.split(' · ');
        return (
          <article key={id} className="award" data-shape={scene.shape} data-side="left" data-tone={scene.tone} style={toned(scene.tone)}>
            <div className="panel">
              {i === 0 && <h2 id="awards-title" data-rise>Awards</h2>}
              {image && AWARD_SCENES[image] && <img src={asset(scene.photo)} width={scene.width} height={scene.height} alt={scene.alt} style={shaped(scene.width, scene.height)} loading="lazy" decoding="async" data-rise />}
              <div data-rise>
                <h3>{title}</h3>
                {detail.length > 0 && <p className="entry-place">{detail.join(', ')}</p>}
                <p>{where}, {yr}</p>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export function Career() {
  return (
    <div className="career">
      <Years />
      <Skills />
      <Awards />
    </div>
  );
}
