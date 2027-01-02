// Everything about Ebin that the pages render. Edit copy here, not in components.

/** Bump when any file in public/media is replaced, so browsers drop cached copies. */
export const MEDIA_VERSION = '4';
export const mediaUrl = (folder, file) => `/media/${folder}/${file}?v=${MEDIA_VERSION}`;

export const PERSON = {
  name: 'Ebin Santhosh',
  role: 'a software engineer based in Bengaluru',
  email: 'ebinsanthosh06@gmail.com',
  github: 'https://github.com/olildu',
  linkedin: 'https://linkedin.com/in/ebinsanthosh',
  resume: 'https://drive.google.com/file/d/1mPlQrvl3FVs7IJgnWEY9iaMYnzK9hWyl/view',
  avatar: '/images/avatar.webp',
};

export const STACK = [
  'Flutter', 'Dart', 'Python', 'FastAPI', 'TypeScript', 'GraphQL', 'Redis', 'PostgreSQL',
  'Docker', 'Google Cloud', 'Node.js', 'Kotlin', 'Socket.io', 'GitHub Actions', 'Git', 'Linux',
];

/**
 * Selected work. `links` render as chips on the card and in the case-study header:
 * kind 'live' gets the pulsing green dot, 'github' gets the GitHub mark.
 * `accent` tints the case-study page (eyebrow, TOC tick, callouts).
 */
export const PROJECTS = [
  {
    slug: 'api-atlas',
    name: 'api_atlas',
    kind: 'Static analysis CLI',
    stack: 'Dart analyzer · TypeScript · MCP',
    year: '2026',
    desc: 'Lists every REST and GraphQL call a Flutter app makes by reading its source, following wrappers, helpers and dependency injection. 99% precision (386 of 390 calls) across 7 hand-labelled open-source apps.',
    accent: '#5b6cff',
    media: 'api_atlas',
    links: [
      { kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/api_atlas' },
      { kind: 'package', label: 'pub.dev', url: 'https://pub.dev/packages/api_atlas' },
      { kind: 'github', label: 'VS Code extension', url: 'https://github.com/olildu/api_atlas-vscode' },
    ],
  },
  {
    slug: 'bmtc-live',
    name: 'BMTC Live',
    kind: 'Live bus trip planner, web and iPhone',
    stack: 'Node.js · Flutter · Socket.IO · MapLibre · Docker',
    year: '2026',
    desc: 'Pick where you are going in Bengaluru and see every way to get there by bus and metro, ranked by live arrival, with real buses moving on the map.',
    accent: '#16a34a',
    media: 'bmtc',
    links: [
      { kind: 'live', label: 'Live site', url: 'https://bmtc.olildu.dpdns.org' },
      { kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/bmtc_live' },
    ],
  },
  {
    slug: 'nodeterm',
    name: 'nodeterm',
    kind: 'Agent tooling, fork contributions',
    stack: 'Electron · Objective-C · gRPC',
    year: '2026',
    desc: 'An iOS Simulator node that streams the screen and drives touch, an Android emulator helper, and YAML record-and-replay UI tests that agents run with no model in the loop.',
    accent: '#f97316',
    media: 'nodeterm',
    links: [
      { kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/nodeterm' },
    ],
  },
  {
    slug: 'linkup',
    name: 'LinkUp',
    kind: 'Campus dating app',
    stack: 'FastAPI · PostgreSQL · Flutter · WebSockets',
    year: '2025',
    desc: 'A dating app for college students: FastAPI and PostgreSQL behind real-time WebSocket chat, and an offline-first Flutter app on Isar and BLoC.',
    accent: '#e5487a',
    media: 'linkup',
    links: [
      { kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/linkup' },
    ],
  },
  {
    slug: 'hotdrop',
    name: 'HotDrop',
    kind: 'P2P file sharing',
    stack: 'Flutter · Kotlin · TLS sockets · BLE',
    year: '2024',
    desc: 'Send files from an Android phone to a PC with no cable and no internet. BLE finds the phone, the PC joins its hotspot, and files stream over TLS.',
    accent: '#0ea5b7',
    media: 'hotdrop',
    links: [
      { kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/HotDrop' },
    ],
  },
];

export const EXPERIENCE = [
  {
    company: 'Posha',
    url: 'https://www.posha.com',
    dates: '2026 – Now',
    role: 'Software Engineering Intern',
    where: 'BLR',
    note: 'Working across a TypeScript GraphQL API, a Java service and the Flutter apps for an AI cooking robot. Fixed a production slowdown where uncancelled GraphQL calls saturated the connection pool, cut app start from 8 calls to 2, and built an offline retry queue so saves survive flaky networks.',
  },
  {
    company: 'Smollan India, for Google',
    dates: '2024 – 26',
    role: 'Software Development Intern',
    where: 'Remote',
    note: "Built OneHub, the platform Google's deployment teams across the UK, NAMER and APAC run on. FastAPI backends with Redis caching cut latency by 25%, shipped as containers on GCP Cloud Run through CI/CD.",
  },
  {
    company: 'Manipal University Jaipur',
    dates: '2023 – 27',
    role: 'B.Tech, Information Technology',
    where: 'JAI',
    note: 'Where most of the side projects started: a dating app for campus, a P2P file sharing tool, and a dementia support app mentored by Deloitte.',
  },
];

export const OPEN_SOURCE = [
  {
    title: 'nodeterm: grouped recently closed sessions by project and made them searchable',
    outlet: 'PR #1544 · merged',
    url: 'https://github.com/eneskirca/nodeterm/pull/1544',
  },
  {
    title: 'apksim: fixed Flutter apps staying blank on a warm launch from ~/Documents on a Mac',
    outlet: 'PR #1294 · merged',
    url: 'https://github.com/aglose/apksim/pull/1294',
  },
  {
    title: 'apksim: made cold launches from ~/Documents start apps in the same folder as warm ones',
    outlet: 'PR #1423 · merged',
    url: 'https://github.com/aglose/apksim/pull/1423',
  },
  {
    title: "immich: fixed a duplicate login page caused by Android's singleTask warm start",
    outlet: 'PR #29054 · merged',
    url: 'https://github.com/immich-app/immich/pull/29054',
  },
  {
    title: 'api_atlas: every REST and GraphQL call a Flutter app makes, in one list',
    outlet: 'pub.dev',
    url: 'https://pub.dev/packages/api_atlas',
  },
  {
    title: 'nodeterm fork: iOS Simulator node, Android emulator helper and record-and-replay UI tests',
    outlet: 'GitHub',
    url: 'https://github.com/olildu/nodeterm',
  },
];

/** Smaller and older things for /archive. */
export const ARCHIVE = [
  {
    name: 'Cogni Anchor',
    kind: 'Deloitte capstone',
    desc: 'A dementia support app: a FastAPI backend with LangGraph for stateful reasoning, Whisper speech in and out, face recognition, and a voice-first Flutter app with reminders and geofencing alerts.',
    meta: 'FastAPI · LangGraph · Flutter · Whisper',
    wide: true,
    links: [
      { kind: 'github', label: 'App', url: 'https://github.com/olildu/cogni_anchor' },
      { kind: 'github', label: 'Backend', url: 'https://github.com/olildu/cogni_anchor_backend' },
    ],
  },
  {
    name: 'api_atlas for VS Code',
    kind: 'Editor extension',
    desc: 'Every backend call in the Explorer, grouped by backend, with the file and line each call is made from.',
    meta: 'TypeScript · VS Code API',
    links: [{ kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/api_atlas-vscode' }],
  },
  {
    name: 'finance_dashboard',
    kind: 'Personal finance',
    desc: 'A FastAPI and Postgres backend with a Flutter frontend, run with one docker compose command.',
    meta: 'FastAPI · Flutter · Docker',
    links: [{ kind: 'github', label: 'GitHub', url: 'https://github.com/olildu/finance_dashboard' }],
  },
];
