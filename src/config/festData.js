/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  INVENTUM — single source of truth for ALL content.
 *
 *  Anything that is `null` is NOT yet confirmed and is rendered as
 *  "To be announced" in the UI. Nothing in here is invented: replace the nulls
 *  and placeholder entries with the official details and the site updates.
 *
 *  Search for  TODO(official)  to find every spot that needs real information.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const fest = {
  name: 'INVENTUM',
  tagline: 'Where Intelligence Meets Imagination.',
  department: 'CSE (AI & ML)',
  departmentLong: 'Computer Science & Engineering (Artificial Intelligence & Machine Learning)',
  institution: 'ANITS',
  institutionLong: 'Anil Neerukonda Institute of Technology & Sciences',
  city: 'Visakhapatnam, Andhra Pradesh',
  website: 'https://anits.edu.in', // the college's own site

  audience: 'Open to all engineering college students — organised by CSE (AI & ML)',
  builtBy: { name: 'Sushanth Sai Krishna', cls: '3/4 CSM-C' },

  // TODO(official): ISO date-time of the first moment of the fest, e.g. '2027-02-20T09:00:00+05:30'.
  // The countdown stays hidden until this is set.
  startsAt: '2027-01-07T09:00:00+05:30', // 7 Jan 2027, 9:00 AM IST. TODO(official): confirm the start time
  // TODO(official): human friendly date label, e.g. '20 – 21 February 2027'
  dateLabel: '7 & 8 January 2027',

  // TODO(official): public contact details
  contact: {
    email: null,
    phone: null,
    instagram: null,
  },

  // TODO(official): drop the logo in /public and point to it, e.g. '/logo.svg'
  logo: null,
}

/* ───────────────────────── Event categories ───────────────────────── */

export const categories = [
  { id: 'fun', label: 'Non-Technical', short: 'Non-Tech', blurb: 'The human side of the network.' },
  { id: 'code', label: 'Technical · Coding', short: 'Coding', blurb: 'Write it, run it, ship it.' },
  { id: 'paper', label: 'Technical · Presentations', short: 'Present', blurb: 'Posters and papers, ideas out loud.' },
  { id: 'tech', label: 'Technical · Contests', short: 'Contests', blurb: 'Think fast, play smart.' },
]

/* ───────────────────────── Events ─────────────────────────
 *  Names, dates and faculty coordinators are as given by the organisers. No money details appear on this site,
 *  except for the hackathon, whose organisers publish its fees and prizes.
 *  Anything still `null` is not announced yet: add descriptions, rules, times, venues,
 *  student coordinators and registration links here when they arrive.
 * ──────────────────────────────────────────────────────── */

const event = (id, category, name, facultyCoordinators, extra = {}) => ({
  id,
  category,
  placeholder: false,
  name,
  tagline: null,
  description: null, // TODO(official)
  rules: [], // TODO(official)
  participation: null, // 'Individual' | 'Team'
  teamSize: null,
  date: null, // human label, e.g. '8 January'
  time: null, // human label, e.g. 'Morning' or '10:00 AM – 12:00 PM'
  start: null, // optional ISO date-time
  end: null, // optional ISO date-time
  venue: 'CSE (AI & ML), I-Block',
  fee: null,
  rewards: null,
  more: null, // optional link to a section with the full details, e.g. '#neuro-night'
  // Who runs it. gender ('girl' or 'boy') is optional and splits the list in two; photo is optional (e.g. '/team/name.jpg').
  studentCoordinators: [], // TODO(official) [{ name: 'Name', phone: '98xxxxxxxx', gender: 'girl', photo: null }, ...]
  facultyCoordinators,
  registerUrl: null, // TODO(official) one Google Form link per event
  ...extra,
})

const BOTH = '7 & 8 January'
const SECOND = { date: '8 January', time: 'Morning' }

/* ───────────────────────── The hackathon ─────────────────────────
 *  Taken from the official Neuro-Night poster and announcement. It runs before the two main days and
 *  has its own registration page. This feeds its section, its event card, the schedule and the FAQ.
 */
export const hackathon = {
  name: 'Neuro-Night',
  level: 'A national-level, 20-hour offline hackathon.',
  intro: 'Team up, take on a real-world problem and turn an idea into a working prototype overnight, at ANITS.',
  dateLabel: '4 & 5 January 2027',
  lastDate: '2 January 2027',
  lastDateAt: '2027-01-02T23:59:59+05:30',
  registerUrl: 'https://mlquest.mlquest-anits.workers.dev/register',
  facts: [
    ['Starts', '4 January, 12:00\u00a0PM', 'Inauguration until 2:00 PM'],
    ['Ends', '5 January, 8:00\u00a0AM', '20 hours in all'],
    ['Team size', '2 to 4 members', 'At ANITS, Visakhapatnam'],
    ['Rewards', 'Worth up to ₹30,000', 'Cash prizes, swags and merchandise'],
  ],
  rounds: [
    { title: 'Gamified dataset reveal', text: 'Unlock the dataset through a gamified challenge that puts your analytical thinking and problem-solving skills to the test.' },
    { title: 'Model building', text: 'Turn data into intelligence. Analyse the dataset, develop your approach and build an effective machine learning model to solve the given challenge.' },
    { title: 'Product building', text: 'Go beyond the model. Turn your solution into a functional product, create an engaging interface and demonstrate its real-world potential.' },
  ],
  themes: [
    { name: 'MedAI', icon: 'med' },
    { name: 'AgriTech', icon: 'agri' },
    { name: 'Smart Cities', icon: 'city' },
    { name: 'EdTech & Accessibility', icon: 'edu' },
    { name: 'FinTech & Cybersecurity', icon: 'fin' },
    { name: 'Computer Vision', icon: 'eye' },
  ],
  fees: [[2, '₹599'], [3, '₹799'], [4, '₹1,049']],
  perks: ['High-speed Wi-Fi', 'Snacks and refreshments', 'Free swags and goodies', 'Campfire', 'DJ night', 'Movie night', 'Games and prizes'],
  contacts: [
    { name: 'P. Harsha Vardhan', phone: '9502374126' },
    { name: 'T. Saketh', phone: '8500451385' },
    { name: 'V. Govardhan', phone: '6302891706' },
    { name: 'K. Mahitha', phone: '9705050195' },
    { name: 'L. Divya', phone: '9390309513' },
    { name: 'T. Suvarna', phone: '8985120994' },
  ],
  faculty: ['Dr. D. Karun Kumar Reddy', 'Mr. Viswanathasarma Ch.', 'Ms. Y. Sruthi'],
}

/** the light each category's posters are drawn in */
export const CAT_COLOR = { fun: '#F5CF7A', code: '#4BEFA0', paper: '#C8F25A', tech: '#FF9D66' }

export const events = [
  event('mr-mrs', 'fun', 'Mr. & Ms. Inventum', ['Mrs. B. Sailaja', 'Ms. K. Sanghamitra'], { date: BOTH }),
  event('spinwheel', 'fun', 'Spinwheel', ['Mrs. G. Suryakala Easwari', 'Mrs. K. Moni Sushma Deep'], { date: BOTH }),
  // Faculty coordinators for these two are not confirmed yet (left empty on purpose, nothing is shown until they are).
  event('peck-pick', 'fun', 'Peck & Pick', [], SECOND),
  event('the-heist', 'fun', 'The Heist', [], SECOND),
  event('sudo', 'code', 'Sudo Coding', ['Mrs. Ch. Swathi', 'Mr. Boina Avinash Kumar', 'Mrs. B. Siva Jyothi']),
  event('hackathon', 'code', 'Neuro-Night Hackathon', hackathon.faculty, {
    tagline: 'A national-level, 20-hour offline hackathon. Three rounds, from data to product.',
    description: `${hackathon.level} ${hackathon.intro} Three rounds take you from data to product. Register by ${hackathon.lastDate}.`,
    participation: 'Team',
    teamSize: '2 to 4 members',
    date: '4 & 5 January',
    time: '12:00 PM to 8:00 AM the next day',
    fee: hackathon.fees.map(([n, fee]) => `${fee} for ${n}`).join(', '),
    rewards: 'Worth up to ₹30,000',
    more: '#neuro-night',
    rules: hackathon.rounds.map((r) => `${r.title}: ${r.text}`),
    studentCoordinators: hackathon.contacts,
    registerUrl: hackathon.registerUrl,
  }),
  event('poster', 'paper', 'Poster Presentation', ['Dr. V. Tejaswini', 'Dr. G. Prasanna Priya']),
  event('paper', 'paper', 'Paper Presentation', ['Dr. M. Srinivas', 'Dr. B. Siva Lakshmi']),
  event('techludo', 'tech', 'Tech-Ludo', ['Mr. S. Ratan Kumar', 'Mr. M. Sundarababu'], { date: BOTH }),
  event('rapid-fire', 'tech', 'Rapid Fire', ['Mr. Ch. K. Rupesh Kumar', 'Mr. Satti Babu D']),
]

/* ───────────────────────── Schedule ─────────────────────────
 *  Days and slots are structural placeholders. Times are null until official.
 * ──────────────────────────────────────────────────────────── */

// `marks` are the three short labels drawn on that day's branch of the timeline.
const at = (eventId, note, time = null) => ({ time, title: null, note, eventId })

// Before the two main days: shown first on the timeline, but not a branch of the tree.
export const prelude = {
  day: hackathon.name,
  date: '4 & 5 January',
  slots: [
    { time: '4 Jan, 12:00 PM', title: 'Inauguration', note: 'Until 2:00 PM', eventId: null },
    { time: '4 Jan, 12:00 PM', title: 'The 20-hour hackathon begins', note: 'National level · teams of 2 to 4', eventId: null },
    { time: '5 Jan, 8:00 AM', title: 'The hackathon ends', note: 'Three rounds, from data to product', eventId: null },
  ],
}

export const schedule = [
  {
    day: 'Day 01',
    date: '7 January',
    marks: ['Inauguration', 'Spinwheel', 'Tech-Ludo'],
    slots: [
      { time: null, title: 'Inauguration', note: 'Opening ceremony', eventId: null },
      at('mr-mrs', 'Non-technical · 7 & 8 January'),
      at('spinwheel', 'Non-technical · 7 & 8 January'),
      at('techludo', 'Technical · 7 & 8 January'),
      { time: null, title: 'More events', note: 'Details to be announced', eventId: null },
    ],
  },
  {
    day: 'Day 02',
    date: '8 January',
    marks: ['Peck & Pick', 'The Heist', 'Tech-Ludo'],
    slots: [
      at('peck-pick', 'Non-technical', 'Morning'),
      at('the-heist', 'Non-technical', 'Morning'),
      at('mr-mrs', 'Non-technical · 7 & 8 January'),
      at('spinwheel', 'Non-technical · 7 & 8 January'),
      at('techludo', 'Technical · 7 & 8 January'),
      { time: null, title: 'More events', note: 'Details to be announced', eventId: null },
      { time: null, title: 'Valedictory', note: 'Closing ceremony', eventId: null },
    ],
  },
]

/* ───────────────────────── Team ───────────────────────── */

/*  TEAM — fully flexible. Each group is a tab; each group has `sections` (headings) with `members`.
 *  Group however you like: by year (4th / 3rd / 2nd), girls / boys teams, event teams, etc.
 *  Just rename `label`s and add / remove members. Photos: put files in /public/team/ and set
 *  photo: '/team/name.jpg' (portrait, ~4:5 works best). `events` can list event ids they run.
 */
// title = designation (e.g. 'Assistant Professor'), qualification e.g. 'M.Tech (Ph.D)', photo e.g. '/team/name.png' (file in public/team)
const person = (role) => ({ name: null, role, title: null, qualification: null, year: null, phone: null, email: null, bio: null, photo: null, events: [] })

export const team = [
  {
    id: 'faculty',
    label: 'Faculty coordinators',
    sections: [
      {
        label: 'Principal',
        members: [
          {
            ...person('Principal'),
            name: 'Dr. V. Rajya Lakshmi',
            title: 'Professor & Principal',
            qualification: 'M.E., Ph.D.',
            phone: '9533144444',
            email: 'rajyalakshmi.ece@anits.edu.in',
            photo: '/team/rajya-lakshmi.jpg',
          },
        ],
      },
      {
        label: 'Department',
        members: [
          {
            ...person('Head of Department'),
            name: 'Dr. K Selvani Deepthi',
            title: 'Professor & HOD',
            qualification: 'M.Tech., Ph.D.',
            phone: '9440187827',
            email: 'selvanideepthi.csm@anits.edu.in',
            photo: '/team/selvani-deepthi.jpg',
          },
        ],
      },
      {
        label: 'Fest faculty coordinators',
        members: [
          {
            ...person('Faculty coordinator'),
            name: 'Mrs. Ch Sowndarya Lahari',
            title: 'Assistant Professor',
            qualification: 'M.Tech (Ph.D)',
            phone: '8978097657',
            email: 'sowndarya.csm@anits.edu.in',
            photo: '/team/sowndarya-lahari.jpg',
          },
          {
            ...person('Faculty coordinator'),
            name: 'Mr. P. Santosh Kumar',
            title: 'Assistant Professor',
            qualification: 'M.Tech (Ph.D)',
            phone: '9963168681',
            email: 'santoshp.csm@anits.edu.in',
            photo: '/team/santosh-kumar.jpg', // small crop; swap in the full photo when available
          },
          {
            ...person('Faculty coordinator'),
            name: 'Mrs. Ch Sravanthi Sowdanya',
            title: 'Assistant Professor',
            qualification: 'M.Tech (Ph.D)',
            phone: '9491561615',
            email: 'chsravanthi.csm@anits.edu.in',
            photo: '/team/sravanthi.jpg',
          },
          {
            ...person('Faculty coordinator'),
            name: 'Ms. Y. Sruthi',
            title: 'Assistant Professor',
            qualification: 'M.Tech',
            email: 'sruthiy.csm@anits.edu.in',
            photo: '/team/sruthi.jpg',
          },
        ],
      },
    ],
  },
  {
    id: 'students',
    label: 'Student coordinators',
    sections: [
      // TODO(official): replace the placeholders with the real convenor, co-convenor and coordinators
      {
        label: 'Convenors',
        members: [
          { ...person('Convenor'), bio: 'Always in the air, always one step ahead. Has the team\u2019s back and the fest\u2019s plan.', name: 'Talasu Saketh', phone: '8500451385', email: 'talasusaketh@gmail.com', photo: '/team/saketh.jpg' },
          { ...person('Convenor'), bio: 'Turns a wild idea into reality with a wave of the hand. Just a plan and a lot of follow-up.', name: 'Ch. Lohitha', phone: '6300656718', email: 'chilakalapallilohitha.23.csm@anits.edu.in', photo: '/team/lohitha.jpg' },
          { ...person('Convenor'), bio: 'Stretches every plan to fit the fest, and keeps the whole team in one piece.', name: 'B. Sai Subrahmanyam', phone: '9030191192', email: 'a23126552071.csm@gmail.com', photo: '/team/sai-subrahmanyam-formal.jpg' },
          { ...person('Convenor'), bio: 'You rarely see the work, you only see everything running smoothly.', name: 'M. Hasini', phone: '7416906302', email: 'a23126552102.csm@gmail.com', photo: '/team/hasini-2.jpg' },
        ],
      },
      {
        label: 'Co-convenors',
        members: [
          { ...person('Co-convenor'), bio: 'Solid as a rock when things get heavy. Deadlines don\u2019t stand a chance.', name: 'S. Guna Naveen Sidhardha', photo: '/team/naveen-sidhardha.jpg' },
          { ...person('Co-convenor'), bio: 'Lights up every room and every plan.', name: 'Yagna Sri Namala', photo: '/team/yagnayashee.jpg' },
        ],
      },
      {
        label: 'Events team',
        members: [
          { ...person('Events head'), bio: 'Looks after the events, from the first round to the last.', name: 'Mohamed Farman Raza', phone: '7085931121', email: 'mohamedfarmanraza@gmail.com', photo: '/team/farman.jpg' },
        ],
      },
      {
        label: 'Design team',
        members: [
          { ...person('Design team head'), bio: 'Forges pixels and code into INVENTUM’s look.', name: 'K. Sushanth Sai Krishna', photo: '/team/sushanth-sai-krishna.jpg' },
          { ...person('Design team head'), bio: 'Small details, big impact. Spots the one pixel everyone else missed.', name: 'K. Thabsum', photo: '/team/thabsum.jpg' },
        ],
      },
      {
        label: 'Media team',
        members: [
          { ...person('Media team head'), bio: 'Catches every moment, on camera or off. Every moment of INVENTUM, captured.', name: 'Shaik Hussain', photo: '/team/shaik-hussain.jpg' },
        ],
      },
      {
        label: 'Cultural team',
        members: [
          { ...person('Cultural coordinator'), bio: 'Grace under pressure and a flair for the stage. Brings the show to INVENTUM.', name: 'B. Rushitha', photo: '/team/rushitha.jpg' },
          { ...person('Cultural co-coordinator'), bio: 'Keeps the stage, the performers and the schedule moving together.', name: 'G. Manasa', photo: '/team/manasa.jpg' },
        ],
      },
      // TODO(official): any other teams go here as { label, members } once details arrive
    ],
  },
]

/* ───────────────────────── Registration ─────────────────────────
 *  One Google Form, used by every year of study (the four cards all open it). If a year ever gets its own
 *  form, give that entry its own url; a missing url shows TBA. To bring people back here after they submit:
 *  Settings → Presentation → Confirmation message → add  https://inventum-anits.vercel.app/?registered=all#register
 * ──────────────────────────────────────────────────────────────── */

const FORM = 'https://forms.gle/4aod6pm682W3Dkb76'

export const registrationForms = [
  { year: 1, label: 'First year', url: FORM },
  { year: 2, label: 'Second year', url: FORM },
  { year: 3, label: 'Third year', url: FORM },
  { year: 4, label: 'Fourth year', url: FORM },
]

/* ───────────────────────── Gallery ─────────────────────────
 *  `src` null → a procedurally generated "signal capture" tile is shown.
 *  Add real photos to /public/gallery and set src: '/gallery/photo.jpg'.
 * ──────────────────────────────────────────────────────────── */

export const gallery = Array.from({ length: 8 }, (_, i) => ({
  id: `g${i + 1}`,
  src: null,
  alt: null,
  caption: `Photo slot ${String(i + 1).padStart(2, '0')}`,
}))

/* ───────────────────────── Sponsors ───────────────────────── */

/* ───────────────────────── Sponsorship pitch ─────────────────────────
 *  Shown at the top of the Partners section. Nothing here is a promise or a statistic:
 *  `ways` are invitations to collaborate; numbers stay null until confirmed.
 *  TODO(official): confirm what each tier really includes before sharing the site with companies.
 */
export const sponsorship = {
  // TODO(official): the sponsorship brochure, e.g. '/INVENTUM-sponsorship.pdf' (put the file in /public)
  deckUrl: null,
  // TODO(official): confirm these numbers; they appear in the facts strip as "To be announced" until set
  expectedParticipants: null,
  eventCount: events.length,
  ways: [
    { k: '01', title: 'Meet the builders', text: 'Put your team in front of students who build with AI and ML: a talk, a recruiting table, an internship call.' },
    { k: '02', title: 'Own a moment', text: 'Pair your brand with an event, a stage or a day, and be part of the moment people remember.' },
    { k: '03', title: 'Show your product', text: 'Run a demo or a stall and let students try what you make.' },
    { k: '04', title: 'Set a challenge', text: 'Bring a real problem statement and watch many teams attack it in a day.' },
  ],
}

export const sponsors = [
  { tier: 'Title partner', slots: [{ name: null, logo: null, url: null }] },
  { tier: 'Associate partners', slots: [{ name: null, logo: null, url: null }, { name: null, logo: null, url: null }] },
  { tier: 'Supporters', slots: [{ name: null, logo: null, url: null }, { name: null, logo: null, url: null }, { name: null, logo: null, url: null }] },
]

/* ───────────────────────── Venue ───────────────────────── */

export const venue = {
  name: 'ANITS',
  full: 'Anil Neerukonda Institute of Technology & Sciences',
  // Address as commonly published for the campus. TODO(official): confirm wording.
  address: 'Sangivalasa, Bheemunipatnam Mandal, Visakhapatnam, Andhra Pradesh',
  // Opens a map search; no map is embedded (keeps the page fast and private).
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=ANITS+Sangivalasa+Visakhapatnam',
  // Where on campus things happen — TODO(official): e.g. { name: 'Main auditorium', note: 'Inauguration, finals' }
  spots: [{ name: 'I-Block', note: 'CSE (AI & ML)' }],
  // People to call about the fest, shown under Contact. [{ name, phone }]
  contacts: [
    { name: 'B. Sai Subrahmanyam', phone: '9030191192' },
    { name: 'Mohamed Farman Raza', phone: '7085931121' },
  ],
}

/* ───────────────────────── FAQ ─────────────────────────
 *  Plain answers only. Anything not confirmed yet says so, and fills itself in once the data above is set
 *  (dates, contact email). `link` adds a button under the answer.
 */
export const faq = [
  {
    q: 'Who can take part?',
    a: `${fest.audience}. Some events may have their own eligibility rules, which will be mentioned on the individual event.`,
  },
  {
    q: 'When is INVENTUM?',
    a: fest.dateLabel
      ? `${fest.dateLabel}. The ${hackathon.name} hackathon comes first, on 4 and 5 January. Day-by-day timings will appear on the timeline once they are confirmed.`
      : 'The dates are still being confirmed. They will appear on this page, and the countdown will start, as soon as they are official.',
    link: { label: 'See the timeline', href: '#schedule' },
  },
  {
    q: 'Where does it happen?',
    a: `In the CSE (AI & ML) I-Block on the ${venue.name} campus (${venue.full}), Visakhapatnam.`,
    link: { label: 'Campus details', href: '#venue' },
  },
  {
    q: 'How do I register?',
    a: 'Open the Register section, pick your year and fill in the Google Form. The same form is used for all years. The hackathon has its own registration page.',
    link: { label: 'Go to registration', href: '#register' },
  },
  {
    q: 'How do I join the hackathon?',
    a: `${hackathon.name} is on ${hackathon.dateLabel} for teams of 2 to 4. Register on its own website by ${hackathon.lastDate}.`,
    link: { label: 'Hackathon details', href: '#neuro-night' },
  },
  {
    q: 'Do I need a team?',
    a: 'It depends on the event. The hackathon is for teams of 2 to 4. Team sizes show on each event once they are announced.',
  },
  {
    q: 'The site feels slow on my phone. What can I do?',
    a: 'Tap the Lite button at the top. It swaps the live 3D background for a still one and turns off the heavy effects. You can switch back at any time.',
  },
  {
    q: 'How can my company partner with INVENTUM?',
    a: 'See the Partners section. It shows the ways to partner and lets you preview your name on the network.',
    link: { label: 'Go to Partners', href: '#sponsors' },
  },
  {
    q: 'Who do I contact?',
    a: fest.contact.email
      ? `Write to ${fest.contact.email}.`
      : 'A public contact email will be published here soon. Until then, the student coordinators are listed with their details under “Meet the crew”.',
    link: { label: 'Meet the crew', href: '#students' },
  },
]

/* ───────────────────────── Chapters (navigation) ───────────────────────── */

export const chapters = [
  { id: 'hero', label: 'Signal', index: '00' },
  { id: 'anatomy', label: 'Time lab', index: '✦', long: true },
  { id: 'about', label: 'Origin', index: '01' },
  { id: 'events', label: 'Doom Core', index: '02' },
  { id: 'schedule', label: 'Timeline', index: '03' },
  { id: 'team', label: 'Faculty', index: '04' },
  { id: 'students', label: 'Students', index: '05' },
  { id: 'gallery', label: 'Captured', index: '06', long: true },
  { id: 'sponsors', label: 'Partners', index: '07' },
  { id: 'venue', label: 'Venue', index: '08' },
  { id: 'faq', label: 'Questions', index: '09' },
  { id: 'footer', label: 'Connect', index: '10' },
]

/* ───────────────────────── The hunt ─────────────────────────
 *  A quiet word hunt. Each answer is a word that appears in that chapter's copy.
 *  If you rewrite a heading, update the matching answer. Answers are checked in the browser,
 *  so treat the hunt as fun, not as secure: hand out the reward in person.
 */
export const hunt = {
  reward: null, // TODO(official) what people who find all words get
  words: [
    { id: 'about', clue: 'The Origin tells you what to leave with. Not an answer — a better one of these.', answer: 'question' },
    { id: 'events', clue: 'The index is named after a kind of network.', answer: 'neural' },
    { id: 'schedule', clue: 'The schedule asks what is ______ when.', answer: 'happening' },
    { id: 'team', clue: 'The students section says to meet the ______.', answer: 'crew' },
    { id: 'gallery', clue: 'Moments, in ______.', answer: 'transit' },
    { id: 'venue', clue: 'What kind of place is ANITS, in the venue title?', answer: 'campus' },
  ],
}
