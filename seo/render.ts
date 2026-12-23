import { PROFILE } from '../src/content/profile';
import { QUESTIONS, SERVICES, SERVICES_PATH, serviceId, STEPS, type Findings } from '../src/content/services';
import { clientOf } from '../src/lib/client';
import { HOME_TITLE, pageTitle } from '../src/lib/titles';
import { paperHref, workHref } from '../src/lib/work-link';
import type { Award, Education, HistoryItem, Paper, Project } from '../src/types/content';
import type { SiteData } from './data';
import { OG_IMAGE, shareImage } from './share';

const SITE = PROFILE.site;
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;
const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const KINDS = /^(full-time|part-time|internship|freelance|contract)$/i;

export interface Page {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  type: 'profile' | 'article';
  graph: object[];
  body: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);
const abs = (path: string) => (/^https?:\/\//.test(path) ? path : SITE + path);
const workPath = (w: Project) => workHref(w.slug);
const paperPath = (p: Paper) => paperHref(p.slug);
const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
const para = (text: string) => (text ? `<p>${esc(text)}</p>` : '');
const unique = (items: string[]) => [...new Set(items)];
const flat = (text: string) => text.replace(/\s+·\s+/g, ', ');
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const prose = (...parts: (string | false | undefined)[]) => para(parts.filter((p): p is string => !!p).map(sentence).join(' '));

function list(items: string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function period(yr: string): { text: string; ongoing: boolean } {
  const [from, to] = yr.split(/\s+to\s+/);
  if (!to) return { text: `in ${from}`, ongoing: false };
  if (/present/i.test(to)) return { text: `since ${from}`, ongoing: true };
  return { text: `from ${from} to ${to}`, ongoing: false };
}

const stackList = (stack: string) => list(stack.split('·').map((s) => s.trim()).filter(Boolean));

function roleSentence(e: HistoryItem): string {
  const parts = e.role.split('·').map((p) => p.trim());
  const kind = parts.find((p) => KINDS.test(p));
  const titles = parts.filter((p) => !KINDS.test(p));
  const when = period(e.yr);
  const verb = when.ongoing ? 'has worked' : 'worked';
  const place = e.where !== e.role && !KINDS.test(e.where) ? ` at ${flat(e.where)}` : '';
  if (!titles.length) return `${PROFILE.name} ${verb} ${(kind ?? 'independently').toLowerCase()}${place} ${when.text}`;
  return `${PROFILE.name} ${verb} as ${list(titles)}${place} ${when.text}${kind ? `, ${kind.toLowerCase()}` : ''}`;
}

function roleHeading(e: HistoryItem): string {
  const titles = e.role.split('·').map((p) => p.trim()).filter((p) => !KINDS.test(p));
  return titles.length ? `${titles.join(', ')} · ${flat(e.where)}` : flat(e.where);
}

function workIntro(w: Project): string[] {
  const client = clientOf(w) ? ` for ${flat(w.client)}` : '';
  const opener = /^(a|an|the)\s/i.test(w.desc)
    ? `${w.name} is ${w.desc}, built by ${PROFILE.name}${client}`
    : `${PROFILE.name} built ${w.name}${client}. ${w.brief}`;
  return [opener, `It was built ${period(w.year).text} with ${stackList(w.stack)}`, `Role: ${flat(w.role)}`];
}

const outcome = (w: Project) => (w.result ? `Outcome: ${flat(w.result)}` : '');

const paperIntro = (p: Paper) => `${p.title} is a ${p.year} research paper by ${list(p.authors)}`;

function schoolSentence(e: Education): string {
  const when = period(e.yr);
  return `${PROFILE.name} ${when.ongoing ? 'studies' : 'studied'} ${e.degree} at ${flat(e.school)} ${when.text}`;
}

const awardSentence = (a: Award) => `In ${a.yr}, ${PROFILE.name} received the ${flat(a.name)} from ${flat(a.where)}`;

function stats(d: SiteData): string {
  const first = d.experience.map((e) => e.yr.split(/\s+to\s+/)[0]).at(-1);
  return (
    `This site lists ${d.works.length} projects, ${d.papers.length} research papers, ${d.experience.length} roles and ${d.recognition.length} awards` +
    (first ? `, with work experience going back to ${first}` : '')
  );
}

function clip(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  return flat.slice(0, flat.lastIndexOf(' ', max - 1)).replace(/[,.;:\s]+$/, '') + '…';
}

export function summary(d: SiteData): string {
  const study = d.education.find((e) => /present/i.test(e.yr));
  const studying = study ? `, and is studying for a ${study.degree} at ${study.school}` : '';
  return (
    `${PROFILE.name} is a ${PROFILE.jobTitle.toLowerCase()} working remotely. ` +
    `${PROFILE.name} works at the ${PROFILE.employer}${studying}. ` +
    `Focus areas are ${PROFILE.focus}, mostly with ${PROFILE.stack}. ` +
    `Open to ${PROFILE.openTo}.`
  );
}

function person(d: SiteData): object {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: PROFILE.name,
    url: `${SITE}/`,
    image: abs(PROFILE.portrait),
    email: `mailto:${PROFILE.email}`,
    jobTitle: PROFILE.jobTitle,
    description: summary(d),
    worksFor: { '@type': 'Organization', name: PROFILE.employer },
    alumniOf: unique(d.education.map((e) => e.school)).map((name) => ({ '@type': 'CollegeOrUniversity', name })),
    knowsLanguage: PROFILE.languages.map((l) => l.code),
    knowsAbout: unique(d.skills.map((s) => s.name)),
    award: d.recognition.map((a) => `${a.name}, ${a.where} (${a.yr})`),
    sameAs: PROFILE.links.map((l) => l.href),
  };
}

function breadcrumb(name: string, path: string): object {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: PROFILE.name, item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name, item: SITE + path },
    ],
  };
}

function contact(): string {
  const links = [
    `<a href="mailto:${esc(PROFILE.email)}">${esc(PROFILE.email)}</a>`,
    link(PROFILE.cv, 'CV (PDF)'),
    ...PROFILE.links.map((l) => link(l.href, l.label)),
  ];
  return `<p>${links.join(' · ')}</p>`;
}

function section(title: string, items: string[]): string {
  return items.length ? `<section><h2>${esc(title)}</h2><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul></section>` : '';
}

export function homePage(d: SiteData): Page {
  const title = HOME_TITLE;
  const body = [
    `<main data-seed>`,
    `<header><h1>${esc(PROFILE.name)}</h1>`,
    para(`${PROFILE.jobTitle} · ${PROFILE.location}`),
    contact(),
    `</header>`,
    `<section><h2>Who is ${esc(PROFILE.name)}?</h2>`,
    para(summary(d)),
    prose(stats(d), `Contact ${PROFILE.name} at ${PROFILE.email}`),
    `</section>`,
    section('Experience', d.experience.map((e) => `<h3>${esc(roleHeading(e))}</h3>${prose(roleSentence(e), e.note)}`)),
    section('Projects', d.works.map((w) => `<h3>${link(workPath(w), w.name)}</h3>${prose(...workIntro(w))}${prose(w.body[0], outcome(w))}`)),
    section('Research', d.papers.map((p) => `<h3>${link(paperPath(p), p.title)}</h3>${prose(paperIntro(p))}${para(p.summary)}`)),
    section('Education', d.education.map((e) => `<h3>${esc(e.degree)}</h3>${prose(schoolSentence(e), e.note)}`)),
    section('Recognition', d.recognition.map((a) => `<h3>${esc(flat(a.name))}</h3>${prose(awardSentence(a))}`)),
    section('Skills', d.skills.map((s) => `<strong>${esc(s.name)}</strong>: ${esc(s.opinion)}`)),
    `</main>`,
  ].join('');
  return {
    path: '/',
    title,
    description: PROFILE.pitch,
    image: abs(OG_IMAGE),
    imageAlt: `${PROFILE.name}, ${PROFILE.jobTitle}`,
    type: 'profile',
    body,
    graph: [
      { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${SITE}/`, name: PROFILE.name, inLanguage: 'en', publisher: { '@id': PERSON_ID } },
      {
        '@type': 'ProfilePage',
        '@id': `${SITE}/#profile`,
        url: `${SITE}/`,
        name: title,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': PERSON_ID },
        hasPart: [...d.works.map((w) => ({ '@id': `${SITE}${workPath(w)}#work` })), ...d.papers.map((p) => ({ '@id': `${SITE}${paperPath(p)}#paper` }))],
      },
      person(d),
    ],
  };
}

export function workPage(d: SiteData, w: Project): Page {
  const path = workPath(w);
  const facts: [string, string][] = [
    ['Year', w.year],
    ['Role', w.role],
    ['Stack', w.stack],
    ['Client', clientOf(w) ?? ''],
    ['Result', w.result],
  ];
  const links = [w.live && link(w.live, 'Live site'), w.repo && link(w.repo, 'Source code')].filter(Boolean);
  const body = [
    `<main data-seed><article>`,
    `<p>${link('/', PROFILE.name)} / Projects</p>`,
    `<h1>${esc(w.name)}</h1>`,
    prose(...workIntro(w)),
    `<dl>${facts.filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`,
    ...w.body.map(para),
    prose(outcome(w)),
    links.length ? `<p>${links.join(' · ')}</p>` : '',
    `</article>`,
    `<footer>${para(`Built by ${PROFILE.name}, ${PROFILE.jobTitle.toLowerCase()}.`)}${contact()}</footer>`,
    `</main>`,
  ].join('');
  return {
    path,
    title: pageTitle(w.name),
    description: clip(`${w.name}: ${w.brief} ${w.role}. Built with ${w.stack}.`),
    image: abs(shareImage(w.cover)),
    imageAlt: w.cover ? `${w.name} screenshot` : `${PROFILE.name}, ${PROFILE.jobTitle}`,
    type: 'article',
    body,
    graph: [
      {
        '@type': w.repo ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${SITE}${path}#work`,
        name: w.name,
        headline: w.brief,
        description: w.desc,
        text: w.body.join('\n\n'),
        url: SITE + path,
        image: w.cover ? abs(shareImage(w.cover)) : undefined,
        keywords: w.stack.split('·').map((s) => s.trim()).filter(Boolean),
        codeRepository: w.repo,
        sameAs: w.live ? [w.live] : undefined,
        author: { '@id': PERSON_ID },
        isPartOf: { '@id': WEBSITE_ID },
      },
      breadcrumb(w.name, path),
      person(d),
    ],
  };
}

const findings = (r: Findings) =>
  `<h4>${esc(r.label ? `${r.label}. ${r.title}` : r.title)}</h4><ul>${r.findings.map((f) => `<li>${esc(f.level)}: ${esc(f.problem)} Fixed: ${esc(f.fix)}</li>`).join('')}</ul>${para(r.note)}`;

export function servicesPage(d: SiteData): Page {
  const byslug = new Map(d.works.map((w) => [w.slug, w]));
  const offers = SERVICES.map((s) => {
    const proof = s.proof.filter((p) => byslug.has(p.slug)).map((p) => link(workHref(p.slug), p.name));
    return [
      `<h3 id="${serviceId(s.key)}">${esc(s.name)}</h3>`,
      para(s.outcome),
      `<ul>${s.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`,
      para(`Not included: ${s.excludes}`),
      s.tiers
        ? `<ul>${s.tiers.map((t) => `<li><strong>${esc(t.name)}</strong>: ${esc(t.price)}, ${esc(t.time.toLowerCase())}. ${esc(t.adds.join('. '))}. Like ${link(workHref(t.example.slug), t.example.name)}.</li>`).join('')}</ul>`
        : para(`${s.price}. ${s.time}.`),
      proof.length ? `<p>Examples: ${proof.join(', ')}</p>` : '',
      s.media.kind === 'report'
        ? findings(s.media)
        : s.media.kind === 'solved'
        ? findings(s.media.report)
        : s.media.kind === 'build'
          ? `<h4>${esc(s.media.name)}: ${esc(s.media.title)}</h4>${para(s.media.line)}<ul>${s.media.parts.map((p) => `<li>${esc(p.name)}: ${esc(p.text)}</li>`).join('')}</ul><p>${s.media.links.map((l) => link(l.href, l.label)).join(', ')}</p>${para(s.media.note)}`
          : para(s.media.caption),
      s.more ? `<ul>${s.more.map((m) => `<li>${link(workHref(m.slug), m.name)}: ${esc(m.caption)}</li>`).join('')}</ul>` : '',
    ].join('');
  });
  const body = [
    `<main data-seed>`,
    `<p>${link('/', PROFILE.name)} / Services</p>`,
    `<h1>Services by ${esc(PROFILE.name)}</h1>`,
    para('Starting prices, and a written scope agreed before work starts. One person from the first message to launch.'),
    section('Services', offers),
    section('How it works', STEPS.map((step) => `<strong>${esc(step.name)}</strong>${para(step.text)}`)),
    section('Questions', QUESTIONS.map((q) => `<h3>${esc(q.question)}</h3>${para(q.answer)}`)),
    `<footer>${contact()}</footer>`,
    `</main>`,
  ].join('');
  const url = SITE + SERVICES_PATH;
  return {
    path: SERVICES_PATH,
    title: pageTitle('Services and prices'),
    description: clip(`Landing pages from $245 (3D from $630), business websites from $560, fixes for AI-built apps from $105, WordPress rescue and monthly care by ${PROFILE.name}. Starting prices, written scope, remote.`),
    image: abs(OG_IMAGE),
    imageAlt: `${PROFILE.name}, ${PROFILE.jobTitle}`,
    type: 'article',
    body,
    graph: [
      {
        '@type': 'OfferCatalog',
        '@id': `${url}#catalog`,
        name: `Services by ${PROFILE.name}`,
        url,
        itemListElement: SERVICES.flatMap((s) => (s.tiers ? s.tiers.map((t) => ({ ...s, name: `${s.name}, ${t.name}`, priceFrom: t.priceFrom as number | null })) : [s])).map((s) => ({
          '@type': 'Offer',
          url: `${url}#${serviceId(s.key)}`,
          itemOffered: { '@type': 'Service', name: s.name, description: s.outcome, provider: { '@id': PERSON_ID }, areaServed: 'Worldwide' },
          ...(s.priceFrom === null
            ? {}
            : {
                priceSpecification: {
                  '@type': s.unit ? 'UnitPriceSpecification' : 'PriceSpecification',
                  minPrice: s.priceFrom,
                  priceCurrency: 'USD',
                  ...(s.unit ? { unitText: 'MONTH' } : {}),
                },
              }),
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: QUESTIONS.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })),
      },
      breadcrumb('Services', SERVICES_PATH),
      person(d),
    ],
  };
}

export function paperPage(d: SiteData, p: Paper): Page {
  const path = paperPath(p);
  const links = [p.url && link(p.url, 'Read the paper'), link(p.repo, 'Code')].filter(Boolean);
  const body = [
    `<main data-seed><article>`,
    `<p>${link('/', PROFILE.name)} / Research</p>`,
    `<h1>${esc(p.title)}</h1>`,
    prose(paperIntro(p)),
    para(p.summary),
    para(`Topics: ${p.tags.join(', ')}`),
    `<p>${links.join(' · ')}</p>`,
    `</article>`,
    `<footer>${contact()}</footer>`,
    `</main>`,
  ].join('');
  return {
    path,
    title: pageTitle(p.title),
    description: clip(p.summary),
    image: abs(shareImage(p.photos?.[0]?.src)),
    imageAlt: p.photos?.[0]?.alt ?? `${PROFILE.name}, ${PROFILE.jobTitle}`,
    type: 'article',
    body,
    graph: [
      {
        '@type': 'ScholarlyArticle',
        '@id': `${SITE}${path}#paper`,
        headline: p.title,
        name: p.title,
        abstract: p.summary,
        datePublished: p.year,
        keywords: p.tags,
        url: SITE + path,
        sameAs: p.url ? [p.url] : undefined,
        author: p.authors.map((name) => (name === PROFILE.name ? { '@id': PERSON_ID } : { '@type': 'Person', name })),
        isPartOf: { '@id': WEBSITE_ID },
      },
      breadcrumb(p.title, path),
      person(d),
    ],
  };
}

const META: [RegExp, (p: Page) => string][] = [
  [/<title>[^<]*<\/title>/, (p) => `<title>${esc(p.title)}</title>`],
  [/<meta name="description" content="[^"]*" \/>/, (p) => `<meta name="description" content="${esc(p.description)}" />`],
  [/<meta property="og:type" content="[^"]*" \/>/, (p) => `<meta property="og:type" content="${p.type}" />`],
  [/<meta property="og:title" content="[^"]*" \/>/, (p) => `<meta property="og:title" content="${esc(p.title)}" />`],
  [/<meta property="og:description" content="[^"]*" \/>/, (p) => `<meta property="og:description" content="${esc(p.description)}" />`],
  [/<meta name="twitter:card" content="[^"]*" \/>/, () => `<meta name="twitter:card" content="summary_large_image" />`],
  [/<meta name="twitter:title" content="[^"]*" \/>/, (p) => `<meta name="twitter:title" content="${esc(p.title)}" />`],
  [/<meta name="twitter:description" content="[^"]*" \/>/, (p) => `<meta name="twitter:description" content="${esc(p.description)}" />`],
  [/<div id="app"><\/div>/, (p) => `<div id="app">${p.body}</div>`],
];

export function renderHtml(template: string, page: Page, content: string): string {
  let html = template;
  for (const [pattern, make] of META) {
    if (!pattern.test(html)) throw new Error(`SEO prerender could not find ${pattern} in index.html`);
    html = html.replace(pattern, () => make(page));
  }
  const url = SITE + page.path;
  const graph = JSON.stringify({ '@context': 'https://schema.org', '@graph': page.graph }).replace(/</g, '\\u003c');
  const head = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(page.image)}" />`,
    `<meta property="og:image:alt" content="${esc(page.imageAlt)}" />`,
    ...(page.image === abs(OG_IMAGE) ? [`<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`] : []),
    `<meta name="twitter:image" content="${esc(page.image)}" />`,
    `<link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />`,
    `<script type="application/ld+json">${graph}</script>`,
  ].join('\n');
  const seed = `<script type="application/json" id="content-seed">${content.replace(/</g, '\\u003c')}</script>`;
  return html.replace('</head>', () => `${head}\n</head>`).replace('</body>', () => `${seed}\n</body>`);
}

export function notFound(template: string): string {
  const font = /href="(\/assets\/marvel-sans-[^"]+\.woff2)"/.exec(template)?.[1];
  const face = font ? `@font-face{font-family:"Marvel Sans";font-display:swap;font-weight:200 900;src:url("${font}") format("woff2")}` : '';
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    '<meta name="robots" content="noindex" />',
    `<title>${esc(pageTitle('Page not found'))}</title>`,
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    `<style>${face}*{box-sizing:border-box}html{background:#f5b81a;color:#17160f;font-family:"Marvel Sans",system-ui,sans-serif}body{margin:0;min-height:100svh;display:grid;place-content:center;padding:clamp(1.25rem,2.3vw,2.5rem)}h1{font-size:clamp(2.75rem,5.6vw,7rem);line-height:1;margin:0 0 1rem;letter-spacing:-0.02em}p{font-size:clamp(1.0625rem,1rem + 0.25vw,1.1875rem);max-width:34ch;margin:0 0 1.5rem}a{color:inherit;font-weight:700;text-decoration-thickness:2px;text-underline-offset:0.3em}a:hover{text-decoration-thickness:3px}a:focus-visible{outline:3px solid #f7f5ee;outline-offset:3px}</style>`,
    '</head>',
    '<body>',
    '<main>',
    '<h1>Page not found</h1>',
    `<p>This page is not on ${esc(PROFILE.name)}'s site. It may have moved.</p>`,
    `<p>${link('/', 'Go to the home page')}</p>`,
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

export function sitemap(pages: Page[]): string {
  const urls = pages.map((p) => `  <url><loc>${esc(SITE + p.path)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function llms(d: SiteData): string {
  return [
    `# ${PROFILE.name}`,
    '',
    `> ${summary(d)}`,
    '',
    `Contact: ${PROFILE.email}. Languages: ${PROFILE.languages.map((l) => l.label).join(', ')}. Time zone: ${PROFILE.timezone}.`,
    '',
    '## Projects',
    '',
    ...d.works.map((w) => `- [${w.name}](${SITE}${workPath(w)}): ${w.brief} Stack: ${w.stack}. ${w.year}.`),
    '',
    '## Research',
    '',
    ...d.papers.map((p) => `- [${p.title}](${SITE}${paperPath(p)}): ${p.authors.join(', ')}, ${p.year}.`),
    '',
    '## Services',
    '',
    ...SERVICES.map((s) => `- [${s.name}](${SITE}${SERVICES_PATH}#${serviceId(s.key)}): ${s.outcome} ${s.price}, ${s.time.toLowerCase()}.`),
    '',
    '## Experience',
    '',
    ...d.experience.map((e) => `- ${e.role}, ${e.where} (${e.yr})`),
    '',
    '## Links',
    '',
    `- [CV (PDF)](${SITE}${PROFILE.cv})`,
    ...PROFILE.links.map((l) => `- [${l.label}](${l.href})`),
    '',
    '## Optional',
    '',
    `- [Full profile as plain text](${SITE}/llms-full.txt): every project, role, paper and skill in one file`,
    '',
  ].join('\n');
}

export function llmsFull(d: SiteData): string {
  const out = [`# ${PROFILE.name}`, '', summary(d), '', `Contact: ${PROFILE.email}`, `CV: ${SITE}${PROFILE.cv}`, ...PROFILE.links.map((l) => `${l.label}: ${l.href}`), ''];
  out.push('## Experience', '');
  for (const e of d.experience) out.push(`### ${e.role}`, '', `${e.where}, ${e.yr}`, '', e.note, '');
  out.push('## Projects', '');
  for (const w of d.works) {
    out.push(`### ${w.name}`, '', `URL: ${SITE}${workPath(w)}`, `Year: ${w.year}`, `Role: ${w.role}`, `Stack: ${w.stack}`, ...(clientOf(w) ? [`Client: ${w.client}`] : []));
    if (w.result) out.push(`Result: ${w.result}`);
    if (w.live) out.push(`Live: ${w.live}`);
    if (w.repo) out.push(`Source: ${w.repo}`);
    out.push('', w.brief, '', ...w.body.flatMap((b) => [b, '']));
  }
  out.push('## Research', '');
  for (const p of d.papers) {
    out.push(`### ${p.title}`, '', `URL: ${SITE}${paperPath(p)}`, `Authors: ${p.authors.join(', ')}`, `Year: ${p.year}`);
    if (p.url) out.push(`Paper: ${p.url}`);
    out.push(`Code: ${p.repo}`, '', p.summary, '');
  }
  out.push('## Education', '');
  for (const e of d.education) out.push(`### ${e.degree}`, '', `${e.school}, ${e.yr}`, '', e.note, '');
  out.push('## Recognition', '');
  for (const a of d.recognition) out.push(`- ${a.name}, ${a.where} (${a.yr})`);
  out.push('', '## Skills', '');
  for (const s of d.skills) out.push(`- ${s.name}: ${s.opinion}`);
  out.push('');
  return out.join('\n');
}
