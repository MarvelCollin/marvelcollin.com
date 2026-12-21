export interface Proof {
  slug: string;
  name: string;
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
      'Domain and hosting set up in your name, with visitor stats',
    ],
    excludes: 'Logo design and paid ads.',
    time: '7 to 10 days',
    price: 'From $350',
    priceFrom: 350,
    proof: [
      { slug: 'sahabat-sentarum-landing', name: 'Sahabat Sentarum Website' },
      { slug: 'hollin', name: 'Hollin' },
      { slug: 'underkeel', name: 'Underkeel' },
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
      'Domain, hosting, speed, search basics and backups set up',
      'A short video on how to update it',
    ],
    excludes: 'Product photos and writing every page from scratch.',
    time: '2 to 3 weeks',
    price: 'From $800',
    priceFrom: 800,
    proof: [
      { slug: 'gwbridge', name: 'GW Bridge' },
      { slug: 'glut', name: 'Glut Sauna & Kaltbad' },
      { slug: 'loosenut', name: 'Loosenut Bike Clinic' },
    ],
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
    time: '2 to 7 days',
    price: 'From $150',
    priceFrom: 150,
    proof: [],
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
    time: '1 to 5 days',
    price: 'From $120',
    priceFrom: 120,
    proof: [],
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
    price: 'From $50 a month',
    priceFrom: 50,
    unit: 'month',
    proof: [],
  },
  {
    key: 'custom-app',
    name: 'Custom web app',
    outcome: 'Dashboards, portals, booking systems and AI features built around how your team works.',
    includes: [
      'A planning call and a written scope',
      'Design, frontend, backend and database',
      'Sign-in, roles, payments and email',
      'AI features such as CV screening or document search',
      'Tests, deployment and handover',
    ],
    excludes: 'Hosting fees and paid third-party services.',
    time: 'From 4 weeks',
    price: 'Priced after a call',
    priceFrom: null,
    proof: [
      { slug: 'hiring-system', name: 'Hiring System' },
      { slug: 'itel', name: 'NRX' },
      { slug: 'polaris', name: 'Sahabat Sentarum Shop App' },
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
    answer: 'No. I can register them in your name and set them up, or connect the ones you already have. Domain and hosting fees go to the provider, not to me.',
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
