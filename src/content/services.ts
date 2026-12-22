export interface Proof {
  slug: string;
  name: string;
}

export interface Finding {
  level: string;
  tone: 'critical' | 'high' | 'medium' | 'done' | 'plain';
  problem: string;
  fix: string;
}

export interface Showcase {
  kind: 'build';
  slug: string;
  name: string;
  title: string;
  line: string;
  shots: { src: string; caption: string }[];
  parts: { name: string; text: string }[];
  links: { label: string; href: string }[];
  note: string;
}

export interface Findings {
  kind: 'report';
  label?: string;
  title: string;
  findings: Finding[];
  note: string;
  source?: { label: string; href: string };
}

export type Media = Showcase | Findings | { kind: 'work'; slug: string; caption: string } | { kind: 'solved'; slug: string; report: Findings };

export interface Tier {
  key: string;
  name: string;
  price: string;
  priceFrom: number;
  time: string;
  adds: string[];
  example: Proof;
}

export interface Service {
  key: string;
  name: string;
  outcome: string;
  includes: string[];
  excludes: string;
  time: string;
  price: string;
  priceFrom: number | null;
  unit?: 'month';
  proof: Proof[];
  media: Media;
  more?: { slug: string; name: string; caption: string }[];
  tiers?: Tier[];
  review?: boolean;
}

export const SERVICES_PATH = '/services';

export const SERVICES: Service[] = [
  {
    key: 'landing-page',
    name: 'Landing page',
    outcome: 'One page that makes your offer clear at a glance and gets people to book, buy or sign up.',
    includes: [
      'Design made for your brand, not a template',
      'Copy written with you, in plain words',
      'Fast on phones and set up for Google',
      'A form or booking button that reaches your inbox',
      'A free address on my domain, or your own domain connected',
      'Hosting set up, with visitor stats',
    ],
    excludes: 'Logo design and paid ads.',
    time: '5 to 7 days',
    price: 'From $245',
    priceFrom: 245,
    proof: [
      { slug: 'sahabat-sentarum-landing', name: 'Sahabat Sentarum Website' },
      { slug: 'hirple', name: 'Hirple' },
    ],
    media: { kind: 'work', slug: 'hollin', caption: 'Hollin, a landing page with a 3D spring you can press.' },
    tiers: [
      {
        key: 'landing-page-standard',
        name: 'Standard',
        price: 'From $245',
        priceFrom: 245,
        time: '5 to 7 days',
        adds: ['A clean, custom layout', 'Photos, icons and light scroll motion'],
        example: { slug: 'underkeel', name: 'Underkeel' },
      },
      {
        key: 'landing-page-3d',
        name: '3D',
        price: 'From $630',
        priceFrom: 630,
        time: '10 to 15 days',
        adds: ['A 3D product or scene visitors can turn, press or explore', 'Motion that follows the scroll'],
        example: { slug: 'hollin', name: 'Hollin' },
      },
    ],
  },
  {
    key: 'business-website',
    name: 'Business website',
    outcome: 'A full site you can edit yourself, with pages, a blog, bookings or a small shop.',
    includes: [
      'Up to 6 pages, on WordPress, Shopify or custom code, your choice',
      'Change text and photos yourself, no code',
      'Bookings, forms or an online shop when you need them',
      'A free address on my domain, or your own domain connected',
      'Hosting, speed, search basics and backups set up',
      'A short video on how to update it',
    ],
    excludes: 'Product photos and writing every page from scratch.',
    time: '10 to 15 days',
    price: 'From $560',
    priceFrom: 560,
    proof: [
      { slug: 'gwbridge', name: 'GW Bridge' },
      { slug: 'glut', name: 'Glut Sauna & Kaltbad' },
      { slug: 'loosenut', name: 'Loosenut Bike Clinic' },
    ],
    media: {
      kind: 'solved',
      slug: 'glut',
      report: {
        kind: 'report',
        label: 'What it solves: a sauna house with classes',
        title: 'Glut Sauna & Kaltbad, classes that book, pay and fill themselves',
        findings: [
          { level: 'Problem', tone: 'plain', problem: 'Two people grab the last place at once.', fix: 'The place is held while one booking finishes, so it is never sold twice.' },
          { level: 'Problem', tone: 'plain', problem: 'Late cancels leave empty places.', fix: 'A waitlist books, charges and emails the next person with credits the moment a place frees up.' },
          { level: 'Problem', tone: 'plain', problem: 'Credits counted by hand.', fix: "Every pack, booking and refund is a line in the member's history, so the balance always adds up." },
          { level: 'Problem', tone: 'plain', problem: 'The front desk juggles paper lists.', fix: "Today's sessions, rosters, walk-ins and no-shows in one place, with a Front desk role that sees only the class screens." },
          { level: 'Problem', tone: 'plain', problem: 'Members keep asking what they have left.', fix: 'A member area with credits, the month pass, upcoming bookings and a one-step renewal.' },
        ],
        note: 'WordPress and WooCommerce with a custom booking plugin, 56 automated tests, Lighthouse 98 to 100 on the home page in local tests.',
      },
    },
  },
  {
    key: 'app-rescue',
    name: 'Fix and launch your AI-built app',
    outcome: 'You built it with Lovable, Cursor, Bolt or Claude Code. I find what breaks, close the security holes I find and put it live.',
    includes: [
      'Bug and security review, with a written list',
      'Fixes for sign-in, payments, database and API errors',
      'Passwords and keys moved out of the code',
      'Deployed on a real server or Vercel, on your domain',
      'Notes on everything that changed',
    ],
    excludes: 'Rebuilding the app from zero.',
    time: '1 to 5 days',
    price: 'From $105',
    priceFrom: 105,
    proof: [],
    media: {
      kind: 'report',
      title: 'Example findings: an AI-built app',
      findings: [
        { level: 'Critical', tone: 'critical', problem: 'Anyone can read the whole user table, because row level security is off.', fix: 'Access rules on every table, tested as a logged-out visitor.' },
        { level: 'Critical', tone: 'critical', problem: 'The secret database key is shipped to the browser.', fix: 'Key moved to the server, the old key revoked.' },
        { level: 'High', tone: 'high', problem: 'Sign-in accepts unlimited password guesses.', fix: 'Rate limits on sign-in and password reset.' },
        { level: 'Medium', tone: 'medium', problem: 'Checkout trusts the price sent by the browser.', fix: 'Price checked on the server against the product.' },
      ],
      note: 'In May 2025, 170 of 1,645 scanned Lovable apps let anyone read personal data.',
      source: { label: 'CVE-2025-48757', href: 'https://nvd.nist.gov/vuln/detail/CVE-2025-48757' },
    },
  },
  {
    key: 'wordpress-rescue',
    name: 'WordPress rescue',
    outcome: 'A hacked, slow or broken WordPress site cleaned, updated and moved somewhere safe.',
    includes: [
      'Malware and spam removed, back doors closed',
      'WordPress, plugins and PHP updated',
      'A move to faster hosting, if you want it',
      'Daily backups switched on',
      'A report of what was found',
    ],
    excludes: 'A redesign of the site.',
    review: true,
    time: '1 to 4 days',
    price: 'From $85',
    priceFrom: 85,
    proof: [],
    media: {
      kind: 'report',
      title: 'Example findings: a hacked WordPress site',
      findings: [
        { level: 'Critical', tone: 'critical', problem: 'A PHP file hidden in the uploads folder lets the attacker back in.', fix: 'Back door removed, PHP blocked in uploads.' },
        { level: 'Critical', tone: 'critical', problem: 'An admin account you never created.', fix: 'Unknown users removed, every password reset.' },
        { level: 'High', tone: 'high', problem: 'Thousands of spam pages showing up in Google.', fix: 'Spam deleted, removal asked for in Search Console.' },
        { level: 'Medium', tone: 'medium', problem: 'PHP 7.4, without security fixes since November 2022.', fix: 'PHP 8.3, with every plugin tested on it.' },
      ],
      note: 'A hacked site can be flagged by Google and lose its search traffic until it is clean.',
    },
  },
  {
    key: 'care-plan',
    name: 'Care plan',
    outcome: 'Your site watched every month, so problems are caught early and fixed fast.',
    includes: [
      'Downtime alerts that reach me first',
      'Updates and security patches',
      'Backups kept off the server',
      'A few small text and image changes each month',
      'A short report each month',
    ],
    excludes: 'New pages and new features, quoted on their own.',
    time: 'Billed monthly',
    price: 'From $35 a month',
    priceFrom: 35,
    unit: 'month',
    proof: [],
    media: {
      kind: 'report',
      title: 'Example monthly report',
      findings: [
        { level: 'Uptime', tone: 'done', problem: '99.98%. One 6-minute outage, caught by an alert.', fix: 'Cause found and fixed.' },
        { level: 'Updates', tone: 'done', problem: '14 plugin and core updates waiting.', fix: 'Applied on a copy first, then live.' },
        { level: 'Backups', tone: 'done', problem: '30 daily backups kept off the server.', fix: 'One restore tested end to end.' },
        { level: 'Changes', tone: 'done', problem: '3 text and image changes asked for.', fix: 'All three made.' },
      ],
      note: 'Your report shows your own numbers.',
    },
  },
  {
    key: 'custom-app',
    name: 'Custom web app',
    outcome: 'Dashboards, portals, ERPs, booking systems and AI features built around how your team works.',
    includes: [
      'A planning call and a written scope',
      'Design, frontend, backend and database',
      'Sign-in, roles, payments and email',
      'AI features such as CV screening or document search',
      'Tests, deployment and handover',
    ],
    excludes: 'Hosting fees and paid third-party services.',
    time: 'From 3 weeks',
    price: 'Priced after a call',
    priceFrom: null,
    proof: [
      { slug: 'basely', name: 'Basely' },
      { slug: 'hiring-system', name: 'Hiring System' },
      { slug: 'itel', name: 'NRX' },
      { slug: 'polaris', name: 'Sahabat Sentarum Shop App' },
    ],
    media: {
      kind: 'build',
      slug: 'basely',
      name: 'Basely',
      title: 'An ERP for a coffee roastery, 19 apps in one set of books',
      line: 'Sales, stock, roasting, invoices and payslips all post to the same ledger, so every total matches the books.',
      shots: [
        { src: '/shots/basely-app-today.jpg', caption: 'What needs you today' },
        { src: '/shots/basely-app-pos.jpg', caption: 'Coffee bar register' },
        { src: '/shots/basely-app-accounting.jpg', caption: 'A paid invoice' },
        { src: '/shots/basely-app-crm.jpg', caption: 'Sales pipeline' },
      ],
      parts: [
        { name: 'Sales', text: 'CRM pipeline, quotations and a coffee bar register with cash sessions' },
        { name: 'Operations', text: 'Purchasing, stock in two warehouses and roasting orders' },
        { name: 'Finance', text: 'Invoices, vendor bills, PPN 11% and reports that balance' },
        { name: 'People', text: 'Attendance kiosk, leave, expenses and payroll' },
        { name: 'Roles', text: 'Each person sees only the apps their job needs' },
      ],
      links: [
        { label: 'Try the live demo', href: 'https://basely-one.vercel.app' },
        { label: 'See how it was built', href: '/work/basely' },
      ],
      note: 'A demo with made-up data. One-click sign-in, nothing to install.',
    },
    more: [
      { slug: 'hiring-system', name: 'Hiring System', caption: 'AI screening that took CV review from about a week to one day.' },
      { slug: 'itel', name: 'NRX', caption: 'Compliance frameworks, evidence and audits in one workspace.' },
      { slug: 'polaris', name: 'Sahabat Sentarum Shop App', caption: 'Point of sale, stock and debts for one shop, in the browser.' },
    ],
  },
];

export const STEPS = [
  { name: 'Tell me what you need', text: 'Send a short message with what you are building and when you need it. I reply with questions and a price.' },
  { name: 'Agree on the scope', text: 'You get a written list of what is included, the price and the date, before any work starts.' },
  { name: 'Watch it take shape', text: 'You follow progress on a preview link and say what to change while it is still cheap to change.' },
  { name: 'Launch and hand over', text: 'It goes live on your domain. You get every login and a short guide to run it.' },
];

export const QUESTIONS = [
  {
    question: 'Can you work on my existing site or code?',
    answer: 'Yes. Most rescue and care work starts from what you already have. I read it first and tell you what is worth keeping.',
  },
  {
    question: 'Do I have to use WordPress?',
    answer: 'No. WordPress suits you if you want to edit everything yourself, Shopify suits shops, and custom code suits sites that need speed or special features. I suggest one after hearing what you need, and you choose.',
  },
  {
    question: 'Do I need my own domain and hosting?',
    answer: 'No. Your site can live on a free address on my domain, such as yourbusiness.marvelcollin.com. If you want your own domain, buy it from any registrar and I connect it for you.',
  },
  {
    question: 'Do you write the text too?',
    answer: 'Landing pages include copy written with you. On bigger sites I write the key pages and edit the rest.',
  },
  {
    question: 'Who owns the work?',
    answer: 'You do. The code, design, domain and accounts are in your name.',
  },
  {
    question: 'What time zone are you in?',
    answer: 'GMT+7. My afternoon is the morning in Europe, and my morning is the evening on the US East Coast.',
  },
  {
    question: 'What if my project is not on this list?',
    answer: 'Send it anyway. I will tell you honestly whether I am the right person for it.',
  },
];

const WORK_SERVICE: Record<string, string> = {
  'sahabat-sentarum-landing': 'landing-page',
  hollin: 'landing-page',
  underkeel: 'landing-page',
  hirple: 'landing-page',
  gwbridge: 'business-website',
  glut: 'business-website',
  loosenut: 'business-website',
  saggar: 'business-website',
  'kain-studio': 'business-website',
  basely: 'custom-app',
  itel: 'custom-app',
  'hiring-system': 'custom-app',
  polaris: 'custom-app',
};

export const serviceId = (key: string) => `service-${key}`;

export const serviceHref = (key?: string) => (key ? `${SERVICES_PATH}#${serviceId(key)}` : SERVICES_PATH);

export function serviceForWork(slug: string): Service | undefined {
  const key = WORK_SERVICE[slug];
  return key ? SERVICES.find((service) => service.key === key) : undefined;
}

export interface Choice {
  key: string;
  name: string;
}

export const CHOICES: Choice[] = SERVICES.flatMap((service) =>
  service.tiers ? service.tiers.map((tier) => ({ key: tier.key, name: `${service.name}, ${tier.name}` })) : [{ key: service.key, name: service.name }],
);
