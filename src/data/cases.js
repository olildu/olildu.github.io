import { mediaUrl } from './site.js';
// Case-study content, one entry per project slug in PROJECTS (site.js).
//
// Block vocabulary (rendered by pages/CaseStudy.jsx). Text fields accept `inline code` in backticks.
//   { t: 'lead', text }                       larger intro paragraph
//   { t: 'p', text }                          body paragraph
//   { t: 'h3', text }                         subheading
//   { t: 'callout', title, body }             tinted box with a mono accent title
//   { t: 'metrics', items: [{ value, label }] }
//   { t: 'media', src, alt, caption, fit: 'wide' | 'phone' }   click to zoom
//   { t: 'video', src, poster, caption, pausable? }             plays in view; pausable = tap to pause, sound toggle
//   { t: 'code', lang, text }
//   { t: 'list', items: [text] }
//   { t: 'steps', items: [{ title, body }] }  numbered steps
//   { t: 'compare', before: { title, items }, after: { title, items } }
//   { t: 'gallery', fit: 'phone' | 'wide', items: [{ src, alt, caption }] }   2-3 up row, click to zoom
//
// Every number here comes from the project's repo, README, benchmark files or media notes.

const m = mediaUrl;

export const CASES = {
  'api-atlas': {
    eyebrow: 'Static analysis · Dart CLI · 2026',
    title: 'api_atlas',
    subtitle:
      'A command line tool that reads a Flutter app’s source and lists every backend call it can make, REST and GraphQL, with the file and line each one is sent from.',
    meta: [
      { label: 'Role', value: 'Solo: engine, CLI, GitHub Action, docs' },
      { label: 'Timeline', value: 'Dec 2026 · 72 commits to v0.5.0' },
      { label: 'Stack', value: 'Dart · package:analyzer · MCP · GitHub Actions' },
      { label: 'Status', value: 'Published on pub.dev' },
    ],
    tags: ['Open source', 'pub.dev', 'Static analysis', 'Developer tool'],
    hero: { video: m('api_atlas', 'loop.mp4'), poster: m('api_atlas', 'poster.jpg') },
    sections: [
      {
        id: 'overview',
        label: 'Overview',
        blocks: [
          { t: 'lead', text: 'Ask a Flutter team which endpoints their app calls and you usually get a guess. I wanted the real list, generated from the code, on every pull request.' },
          { t: 'p', text: 'api_atlas follows an app’s own wrappers, URL helpers and injected clients, so `_api.get(\'/v1/orders/$id\')` comes out as `GET /v1/orders/{id}` with the wrapper chain it went through. It needs no config and never runs the app, runs pub, or makes a network call.' },
          {
            t: 'metrics',
            items: [
              { value: '386 / 386', label: 'hand-labelled calls found across 7 public apps' },
              { value: '99%', label: 'precision: 386 of the 390 calls it reported' },
              { value: '0.01 s', label: 'rescan of Lichess (536 files) when nothing changed' },
            ],
          },
          { t: 'media', src: m('api_atlas', 'shot-5.jpg'), alt: 'A Dart repository class beside the api_atlas list output, with the wrapper call linked to its row', caption: 'A call through an `ApiClient` wrapper becomes one templated row, with the wrapper it went through.', fit: 'wide' },
        ],
      },
      {
        id: 'problem',
        label: 'The problem',
        blocks: [
          { t: 'p', text: 'Real apps almost never call `http.get` directly. They go through an extension method, a custom client, a batching layer, or a repository whose path comes from a getter that seven subclasses override. Grep finds the word `get`. It does not find the endpoint.' },
          { t: 'p', text: 'Before building anything I checked whether coding agents already solve this. I gave five fresh agents one question each, like “what breaks if `GET /api/challenge/{id}/show` changes?”, with only grep and file reads. All five were right. Each one took 37 to 98 seconds and 55k to 79k tokens.' },
          { t: 'callout', title: 'What changed the plan', body: 'Answering one question was never the hard part. Producing the whole list, on every pull request, and diffing it against the last one is what nobody does by hand. So the list became the product, and everything else is built on top of it.' },
        ],
      },
      {
        id: 'how-it-works',
        label: 'How it works',
        blocks: [
          {
            t: 'steps',
            items: [
              { title: 'Pre-filter', body: 'A plain text pass indexes the identifiers in every file and marks the ones that import a client library (http, Dio, Retrofit, Chopper, the GraphQL clients, Supabase, Firebase). That decides what to resolve without paying for the analyzer.' },
              { title: 'Resolve in rounds', body: 'Candidate files go through `package:analyzer`. Each wrapper found adds its callers’ files to the next round.' },
              { title: 'Reduce each file to facts', body: 'A resolved file becomes call sites, URL builders and variable values, stored as templates. The AST is thrown away.' },
              { title: 'Solve', body: 'The solver joins every file’s facts, finds wrappers until no new ones appear, and turns call sites into operations: method, path template, base URL, `file:line` and the wrappers in between.' },
            ],
          },
          { t: 'code', lang: 'shell', text: '$ api_atlas list ~/src/lichess-mobile\nGET   https://lichess.dev/api/account  lib/src/model/account/account_repository.dart:34  Aggregator.readJson\nPOST  /account/close                   lib/src/model/account/account_repository.dart:90  ClientExtension.postRead\n...\n\n140 calls · 2 unresolved · 536 files in 10.5 s' },
          { t: 'p', text: 'A call whose URL is only known at runtime is never dropped. It is marked `?` and listed with the code that builds it. I would rather show an honest unknown than a confident wrong row.' },
        ],
      },
      {
        id: 'wrapper-solver',
        label: 'The wrapper solver',
        blocks: [
          { t: 'lead', text: 'The core idea is a fixpoint: keep finding wrappers until a full pass finds none.' },
          { t: 'p', text: 'A function is a wrapper when one of its own parameters decides the URL before any literal path text, ignoring a leading base URL like `\'$_base$path\'`. Once a function is a wrapper, every call to it is a call site too, so its callers can become wrappers on the next pass. Lichess has 32 of them: extension methods, a custom client, a batching layer and a custom `BaseRequest` subclass.' },
          { t: 'code', lang: 'dart', text: "class OrdersRepository {\n  OrdersRepository(this._api);\n  final ApiClient _api;\n\n  // ApiClient.get takes the path as a parameter, so it is a wrapper.\n  // This call site is reported, not the http.get inside ApiClient.\n  Future<Order> order(int id) => _api.get('/v1/orders/$id');\n}\n\n// GET  /v1/orders/{id}  orders_api.dart:7  via ApiClient.get" },
          { t: 'p', text: 'Values are templates, not strings. A conditional, a switch expression, `??` or a helper with several `return` statements keeps every alternative. Alternatives that differ only in base URL are merged, preferring https. Overridden getters become one alternative per override.' },
          { t: 'h3', text: 'Objects that carry a request' },
          { t: 'p', text: 'Some apps build a request object in one place and send it from a queue somewhere else. When the whole URL or GraphQL document is a constructor argument stored in a field, the call is reported where each object is built, and a factory that builds and returns one is reported where the factory is called.' },
        ],
      },
      {
        id: 'cache',
        label: 'Making it fast',
        blocks: [
          { t: 'p', text: 'The first prototype used 2.7 GB on Lichess. I assumed my ASTs were the problem and dropped them. Nothing changed. The memory was the analyzer’s own in-memory summary store. Swapping in a disk-backed byte store cut warm runs from 2.85 GB to 0.75 GB and made them about 3x faster.' },
          { t: 'p', text: 'v0.5 added two more layers on top, both stored as JSON in `~/.cache/api_atlas` and capped at 256 MB with least-recently-used eviction:' },
          {
            t: 'list',
            items: [
              '**Saved scans.** When no file changed, a rerun reads the finished scan instead of the code.',
              '**Saved facts per file.** A file’s facts depend on its content and on the API of every library it imports. Each entry is keyed on both. If every edited file kept its own API signature, as when only function bodies changed, no other key can have moved, so the rest are reused without walking the import graph.',
              'The whole set is dropped when the tool version, the SDK or the workspace settings change. A test compares cached and uncached scans for every fixture.',
            ],
          },
          {
            t: 'metrics',
            items: [
              { value: '10.5 s', label: 'Lichess, first run, 2.0 GB peak' },
              { value: '3.3 s', label: 'analyzer cache warm, 0.76 GB' },
              { value: '0.01 s', label: 'nothing changed since last scan' },
            ],
          },
        ],
      },
      {
        id: 'accuracy',
        label: 'Measuring accuracy',
        blocks: [
          { t: 'p', text: 'Every claim in the README is a measured number. I pinned seven public apps to a commit and labelled every backend call in them by hand. The benchmark runner reports recall, precision, time and peak memory for each, and the docs site renders the latest run.' },
          {
            t: 'list',
            items: [
              'Lichess mobile: 139 of 139, through extensions, a custom client and a batching layer.',
              'Paperless Mobile: 80 of 80, through a CRUD mixin whose path comes from an overridden getter.',
              'Superkauf (Retrofit), Compass (dart:io), Beacon (graphql_flutter), Codersgym and Kurumi (ferry): every labelled call found.',
            ],
          },
          { t: 'callout', title: 'Where the extras come from', body: 'The 4 extra rows are calls whose URL comes from a server response or a retry, or request factories the app never calls. They are listed as unresolved with their source expression, so a reviewer can see why.' },
          { t: 'media', src: m('api_atlas', 'shot-9.jpg'), alt: 'api_atlas listing GraphQL queries and mutations by name', caption: 'GraphQL operations are listed by type and name, read from the document wherever the app keeps it.', fit: 'wide' },
        ],
      },
      {
        id: 'built-on-the-list',
        label: 'Built on the list',
        blocks: [
          { t: 'p', text: 'Once the list was right, the other commands were mostly small.' },
          {
            t: 'list',
            items: [
              '`diff <ref>` scans the base ref in a temporary git worktree and compares calls by method and path, so moving code is not a change. Run over 40 Lichess commits, it reported exactly the 2 calls added by one commit.',
              '`check` compares calls with an OpenAPI or Swagger spec, or walks every selected GraphQL field through a schema.',
              '`lint` flags calls in `build`, calls in loops, plain `http://`, dev hosts and secrets in query strings.',
              '`mcp` serves all of it to coding agents from a warm scan, rescanning only when a Dart file changes.',
              'A GitHub Action keeps one comment per pull request, updated on every push and deleted when the diff is empty.',
            ],
          },
          { t: 'media', src: m('api_atlas', 'shot-13.jpg'), alt: 'api_atlas diff output showing an added mutation and a changed query', caption: 'A changed GraphQL document shows the fields it added and removed.', fit: 'wide' },
          { t: 'video', src: m('api_atlas', 'full.mp4'), poster: m('api_atlas', 'poster.jpg'), caption: 'The launch video. Every terminal line in it is real output from the repo’s example app and fixtures.', pausable: true },
        ],
      },
      {
        id: 'next',
        label: 'What I’d do next',
        blocks: [
          { t: 'p', text: 'Linking each call to the interceptors that run on it is still missing. In real apps the client is built in a factory and passed through constructors, so doing it properly needs object tracking. A version that only looked inside one class would look complete and not be, so I left it out.' },
          { t: 'p', text: 'Socket and WebSocket traffic is not listed yet, and the VS Code extension is still a sideloaded `.vsix`. The first cold scan of a Flutter project also peaks around 2 GB while the analyzer links the framework, which is why the Action caches that folder.' },
        ],
      },
    ],
  },

  'bmtc-live': {
    eyebrow: 'Live transit · Web and iPhone app · 2026',
    title: 'BMTC Live',
    subtitle:
      'Pick where you’re going in Bengaluru and see every way to get there by bus, metro or a short bike ride to the bus, ranked by when you would actually arrive, with the real buses moving on the map.',
    meta: [
      { label: 'Role', value: 'Solo: reverse engineering, trip planner, web, iPhone app, hosting' },
      { label: 'Timeline', value: 'Oct – Dec 2026' },
      { label: 'Stack', value: 'Node.js · Dart + Flutter · Socket.IO v2 · MapLibre · Docker' },
      { label: 'Status', value: 'Live, self-hosted' },
    ],
    tags: ['Live data', 'Reverse engineered', 'Self-hosted', 'Maps'],
    hero: { video: m('bmtc', 'loop.mp4'), poster: m('bmtc', 'poster.jpg') },
    sections: [
      {
        id: 'overview',
        label: 'Overview',
        blocks: [
          { t: 'lead', text: 'I take the bus most days. The question I actually have is “what is the fastest way home right now”, and no app answered it with live data.' },
          { t: 'p', text: 'BMTC Live plans a trip from where you are, builds one-bus, bus + metro, metro-only and two-bus trips, and ranks them by live arrival: the real bus you can still catch, and that same bus’s live ETA at your stop.' },
          { t: 'media', src: m('bmtc', 'shot-2.jpg'), alt: 'Ranked trips to Kempegowda International Airport next to the KIA-8 route on a dark map', caption: 'Trips to the airport, soonest first. A bike to the bus is one more option in the same list.', fit: 'wide' },          { t: 'video', src: m('bmtc', 'full.mp4'), poster: m('bmtc', 'poster.jpg'), caption: 'The launch video. Every screen is a real capture. The map and the airport trip use live buses; the lock screen trip is a scripted test run. The map is sped up, and some waiting is cut out.', pausable: true },
        ],
      },
      {
        id: 'problem',
        label: 'The problem',
        blocks: [
          { t: 'p', text: 'The official BMTC app runs on Chalo’s backend. It has live positions, but its trip planner works from your exact point, which often returns only trips with transfers even when a direct bus stops a short walk away. And it shows schedules and live buses in different places.' },
          { t: 'p', text: 'There is no public API. I pulled the APK from my phone, decompiled it with jadx, and wrote down every endpoint, header, parameter quirk and socket detail I found, including what failed.' },
          { t: 'callout', title: 'Constraint', body: 'The API is unofficial and undocumented, so it can change or block me at any time. That shaped everything: every upstream call is cached, each request has a budget of upstream calls, and trips no longer depend on Chalo’s planner.' },
        ],
      },
      {
        id: 'how-it-works',
        label: 'How it works',
        blocks: [
          {
            t: 'steps',
            items: [
              { title: 'Pick a place', body: 'Search uses Photon (OpenStreetMap) biased to Bengaluru, or you tap the map. The start is your GPS position, a typed place, or a long press.' },
              { title: 'Plan with my own planner', body: '`/api/own` runs a RAPTOR search over the published BMTC timetable (about 10,000 stops) and the metro schedule. It finds direct buses a short walk away and trips with a change. Chalo’s planner is still there as a fallback, and as a choice in Settings.' },
              { title: 'Go live in the browser', body: 'The server matches each planned bus to Chalo’s route IDs. Then the page opens Chalo’s realtime socket directly and subscribes to the routes and stops each option needs.' },
              { title: 'Rank by arrival', body: 'Each option gets a live arrival time. The soonest comes first, with how long until you have to leave.' },
            ],
          },
          { t: 'media', src: m('bmtc', 'shot-1.jpg'), alt: 'Destination search with suggestions for Kempegowda International Airport', caption: 'Destination search with Photon suggestions.', fit: 'wide' },
        ],
      },
      {
        id: 'live-feed',
        label: 'Reading the live feed',
        blocks: [
          { t: 'p', text: 'Chalo’s realtime feed is Socket.IO, and it has to be the v2 client. Two channels do all the work:' },
          { t: 'code', lang: 'text', text: 'routes:<routeId>          position, bearing and next stop of every bus on the route\netas:<stopId>:<routeId>   seconds until each bus reaches that stop (-1 = already passed)' },
          { t: 'p', text: 'A few details cost me time. Subscribe payloads must be JSON strings, not objects. The first snapshot arrives with string payloads and later deltas with object payloads. ETAs are in seconds. The trip planner needs `mode=transit`, an upper-case city name, and a start time in seconds since midnight IST.' },
          { t: 'p', text: 'A bus counts as passed when its ETA is `-1` or its next stop is beyond your boarding stop in the route’s stop order. Passed buses are hidden, so the map only shows buses that are still coming.' },
        ],
      },
      {
        id: 'ranking',
        label: 'Ranking by live arrival',
        blocks: [
          { t: 'p', text: 'For each bus leg, the app catches the first live bus whose ETA at your stop is at least your walking time to it. The ride lasts until that same bus’s live ETA at your drop-off stop, because `etas:<dropStop>:<route>` reports vehicles far down the route. If that is missing it falls back to the planned travel time, then to an estimate from distance.' },
          {
            t: 'list',
            items: [
              'Walking: straight-line distance × 1.3, at 80 m per minute.',
              'Metro: the next scheduled train after a 3 minute station entry, 4 minutes per interchange, at most 2 interchanges. No train within the hour means service has ended.',
              'Sorting: fastest (metro wins ties within 3 minutes), least walking, or cheapest. After 6 seconds of live data, options with no catchable bus collapse.',
            ],
          },
          { t: 'media', src: m('bmtc', 'shot-3.jpg'), alt: 'A trip opened into bike, bus and walking steps with times, fares and the live bus number', caption: 'A trip, opened: the bike to the stop with its estimated fare, the actual bus you will board, then the walk.', fit: 'wide' },
        ],
      },
      {
        id: 'route-groups',
        label: 'Route groups',
        blocks: [
          { t: 'lead', text: 'The bug that mattered most was buses that existed but never showed up.' },
          { t: 'p', text: 'Chalo keeps several route IDs for one route number: stale duplicates, depot runs and short-run variants. Live buses can sit on any of them, not only the ID its planner returns. When I compared against BMTC’s own site on 1 Nov 2026, using only that one ID missed about half of a route’s live buses.' },
          { t: 'p', text: 'Now `/api/group` asks for every route ID that runs between a ride’s boarding and drop-off stops, keeps the ones with the same route number, and the browser subscribes to all of them. A bus from any ID in the group can be caught, and options that turn into the same ride are deduplicated. Track route does the same over three stretches of the route.' },
          { t: 'callout', title: 'Why stop pairs work', body: 'Duplicate IDs share stop IDs, so asking “which routes run from this stop to that one” finds the variants without any guessing based on names.' },
          { t: 'media', src: m('bmtc', 'shot-4.jpg'), alt: 'Route 500-D drawn on the map with 29 live buses', caption: 'Route 500-D: 29 live buses across its route IDs, on the map and against the stop list.', fit: 'wide' },
        ],
      },
      {
        id: 'metro',
        label: 'Trains with no live feed',
        blocks: [
          { t: 'p', text: 'There is no public live feed for Namma Metro. Chalo has the lines but no timings. So I build `metro.json` (about 72 KB) from a community GTFS feed with a small Python script, and the page simulates train positions from the schedule against the IST clock.' },
          { t: 'p', text: 'Each train is drawn as a MapLibre GL layer: a short, thick segment of the line itself. It stays locked to the track and scales with zoom, which markers would not. The app labels these times as scheduled, not live.' },
        ],
      },
      {
        id: 'own-planner',
        label: 'My own trip planner',
        blocks: [
          { t: 'p', text: 'At first, trips came from Chalo’s planner, called from many nearby stops to surface what it missed. I replaced it with my own. It is written in Dart for the iPhone app, and the same code is compiled to JavaScript for the server, so both give the same trips.' },
          { t: 'callout', title: 'Checking the two match', body: 'I ran 240 test trips through both versions. Every one had the same earliest arrival and the same number of trips. The only differences were in the order of exact ties.' },
          { t: 'h3', text: 'A bike to the bus' },
          { t: 'p', text: 'Sometimes the bus you need stops just too far to walk to. The planner can put a bike taxi or an auto at one end of a trip, with an estimated fare. It shows up as one more option next to the normal ones, and opens Rapido or Uber to book.' },
        ],
      },
      {
        id: 'shipping',
        label: 'Running it',
        blocks: [
          { t: 'p', text: 'The website is plain ES modules with no build step. The Node server has no dependencies: it serves the pages and the API, and runs the planner in a worker thread.' },
          {
            t: 'list',
            items: [
              '**Cache:** every Chalo call is cached in memory. Route details and searches for 6 hours, nearby stops for 24 hours, Chalo trip plans for 10 minutes with the start time rounded to the minute. Identical calls in flight share one request, errors are not cached, and the cache is capped at 50 MB.',
              '**Budgets:** even a plan from Chalo’s planner makes at most about 48 upstream calls. Fewer calls means less chance of my server’s IP getting blocked.',
              '**Deploy:** pushing a version tag builds a multi-arch Docker image in GitHub Actions and pushes it to GHCR. My ARM server runs that image behind a Cloudflare Tunnel.',
            ],
          },
          { t: 'media', src: m('bmtc', 'shot-5.jpg'), alt: 'iPhone lock screen with a live trip card for bus 500-D saying to get off at the next stop', caption: 'The iPhone app follows the whole trip on the lock screen, from when to leave to when to get off. Shown on a scripted test run.', fit: 'phone' },
        ],
      },
      {
        id: 'next',
        label: 'What I’d do next',
        blocks: [
          { t: 'p', text: 'On the website, alerts only fire while the page is open, because there is no push backend. The iPhone app is not on the App Store yet.' },
          { t: 'p', text: 'Live positions still come from Chalo. If it blocks my server, trips would still work from the timetable, but without live buses, so a second source for positions is what I would look for next.' },
        ],
      },
    ],
  },

  nodeterm: {
    eyebrow: 'Agent tooling · Fork contributions · 2026',
    title: 'nodeterm',
    subtitle:
      'nodeterm is a canvas where coding agents run side by side. In my fork I added an iOS Simulator node, an Android emulator helper, and YAML flows that replay UI tests with no model in the loop.',
    meta: [
      { label: 'Role', value: 'Contributor. This page covers only my part' },
      { label: 'Timeline', value: 'Oct – Nov 2026 · 26 commits' },
      { label: 'Stack', value: 'Objective-C · Node.js · gRPC over HTTP/2 · Electron' },
      { label: 'Status', value: 'In my fork on GitHub' },
    ],
    tags: ['Open source', 'Native macOS', 'Agents', 'Mobile testing'],
    hero: { video: m('nodeterm', 'loop.mp4'), poster: m('nodeterm', 'poster.jpg') },
    sections: [
      {
        id: 'overview',
        label: 'Overview',
        blocks: [
          { t: 'lead', text: 'Agents write a lot of mobile UI code, but they can’t see the app or tap it. I wanted the phone to be a node on the canvas that both I and the agent can use at the same time.' },
          {
            t: 'metrics',
            items: [
              { value: '26', label: 'commits' },
              { value: '~21.8k', label: 'lines added' },
              { value: '37', label: 'new test files' },
            ],
          },
          { t: 'media', src: m('nodeterm', 'shot-1.jpg'), alt: 'An agent terminal driving the iOS Simulator node with sim commands', caption: 'An agent drives the iOS Simulator node with `sim --describe`, `--tap-label` and `--type-label`.', fit: 'wide' },
        ],
      },
      {
        id: 'problem',
        label: 'The problem',
        blocks: [
          { t: 'p', text: 'The usual route is Simulator.app in its own window and screenshots pasted into a chat. The agent can’t act on what it sees, and I can’t watch what it’s doing without switching windows.' },
          { t: 'p', text: 'I wanted three things: a live device screen inside the canvas, input that works the same for a person and an agent, and a way to replay a test without paying for a model each time.' },
        ],
      },
      {
        id: 'ios-node',
        label: 'The iOS Simulator node',
        blocks: [
          { t: 'p', text: 'The core is `sim-helper`, a native Objective-C helper of about 1.3k lines. It loads CoreSimulator, SimulatorKit and AccessibilityPlatformTranslation at runtime and never opens Simulator.app.' },
          {
            t: 'list',
            items: [
              '**Screen:** it reads the simulator’s framebuffer as an IOSurface and encodes JPEG frames with CoreImage. Frames identical to the last one are dropped, and the encoder always takes the newest surface, so a slow reader never builds a backlog.',
              '**Input:** touch, buttons and keyboard are sent as Indigo HID events, the same path the simulator uses for a real mouse.',
              '**UI tree:** labels, roles and frames come from the accessibility tree, so an agent can tap “Sign in” by name instead of by pixel.',
            ],
          },
          { t: 'callout', title: 'Flutter’s missing tree', body: 'Flutter builds its accessibility tree only when the device says an assistive technology is on. On attach, the helper checks that preference once and turns it on if needed. Nothing visible changes, and Flutter apps become readable.' },
        ],
      },
      {
        id: 'protocol',
        label: 'One protocol, two platforms',
        blocks: [
          { t: 'p', text: 'There is one long-lived helper per device. Requests go in on stdin as newline-delimited JSON. Everything on stdout is length-prefixed, and stderr is only for human logs.' },
          { t: 'code', lang: 'text', text: 'u32be len | u8 type | payload\n\ntype 1  video frame   u64be captureMicros | u16be w | u16be h | JPEG\ntype 2  JSON          reply {id, ok, ...} or event {event, ...}\ntype 3  still image   u32be imageId | u8 fmt | u16be w | u16be h | bytes' },
          { t: 'p', text: 'An exclusive file lock per device makes sure only one controller attaches. Input runs in order on one queue, while describe and screenshot get their own queues so a slow tree read never delays a tap.' },
          { t: 'h3', text: 'Android, same protocol' },
          { t: 'p', text: 'The Android helper is written in Node and speaks the same protocol, so the node and the agent verbs did not need a second code path. It talks to the emulator with hand-written protobuf and gRPC over `node:http2`, with no new dependencies. The UI tree comes from adb uiautomator, AVDs boot headless, and it only ever stops emulators it started itself.' },
          { t: 'media', src: m('nodeterm', 'shot-2.jpg'), alt: 'An Android emulator node next to an iPhone simulator node on the canvas', caption: 'An Android emulator node beside the iPhone, with `sim --list` showing both.', fit: 'wide' },
        ],
      },
      {
        id: 'agents',
        label: 'Letting agents drive',
        blocks: [
          { t: 'p', text: 'Agents use the `sim` verb. The helper behind a device is shared, so I can watch and tap the same screen the agent is using. Linking an agent to a device node makes that device its default target.' },
          { t: 'code', lang: 'shell', text: 'sim --describe                      # compact list of what is on screen\nsim --tap-label "Log in"\nsim --type-label "Email" "demo@example.com"\nsim --wait-for "Home"\nsim --screenshot' },
          { t: 'p', text: 'When the guest has no frontmost app, which happens after typing into some search fields, `describe` retries four times and then falls back to a grid of hit tests about 50 points apart. It returns only leaf elements and says the result is partial.' },
        ],
      },
      {
        id: 'flows',
        label: 'Record and replay',
        blocks: [
          { t: 'lead', text: 'Once an agent has found a path through the app, running it again should not need the agent.' },
          { t: 'code', lang: 'yaml', text: 'name: login\ndevice: android:nt_smoke_30\nsteps:\n  - tap: "Log in"\n  - type: { into: "Email", text: "${EMAIL}" }\n  - wait-for: "Home"\n  - assert-visible: "Welcome"' },
          {
            t: 'list',
            items: [
              '`sim --run flow.yaml` replays tap, type, wait and assert steps with no model, through a YAML reader with no dependencies.',
              'The whole flow is checked before any device is touched, with limits of 200 steps, 4 levels of includes and 15 minutes.',
              'Secret variables are masked in all output. A failed step prints a short report and a `--from-step` command to resume.',
              '`--record` writes the flow while you use the app, and stores passwords as `${PASSWORD}`.',
            ],
          },
          { t: 'video', src: m('nodeterm', 'full.mp4'), poster: m('nodeterm', 'poster.jpg'), caption: 'The launch video: an agent drives the iOS node, an Android emulator joins, and a YAML flow replays.', pausable: true },
        ],
      },
      {
        id: 'remote-desk',
        label: 'Remote desk',
        blocks: [
          { t: 'p', text: 'I also wanted to leave agents running on one Mac and check on them from another, or from my phone. `remote-desk` keeps every agent in tmux on the host and keeps it awake with `caffeinate`. The other machine opens the canvas over an SSH tunnel.' },
          { t: 'p', text: '`remote-desk emu` tunnels adb the other way, so an emulator running on the machine I’m sitting at works with agents on the host.' },
          { t: 'media', src: m('nodeterm', 'shot-3.jpg'), alt: 'The same canvas open on a second Mac and on a phone', caption: 'The host’s canvas opened from another Mac, and the same canvas on a phone.', fit: 'wide' },
        ],
      },
      {
        id: 'limits',
        label: 'Limits',
        blocks: [
          { t: 'p', text: 'The iOS helper depends on private Apple frameworks loaded at runtime, so an Xcode update can break it. Private API exceptions are caught and turned into error replies instead of crashes, but that only limits the damage.' },
          { t: 'p', text: 'The accessibility tree covers only the frontmost app, and rows scrolled off screen are usually missing, so flows have to scroll before they can tap. The degraded describe takes about 1.5 seconds, which is slow enough to notice.' },
        ],
      },
    ],
  },

  linkup: {
    eyebrow: 'Campus app · Flutter + FastAPI · 2025',
    title: 'LinkUp',
    subtitle:
      'A dating app for college students. I built both halves: a FastAPI and PostgreSQL backend with real-time WebSocket chat, and an offline-first Flutter app.',
    meta: [
      { label: 'Role', value: 'Solo: backend, app, deployment' },
      { label: 'Timeline', value: 'Jun 2025 – Aug 2026 · 154 commits' },
      { label: 'Stack', value: 'FastAPI · PostgreSQL · Redis · Flutter · Isar · BLoC' },
      { label: 'Status', value: 'Beta, APK on GitHub' },
    ],
    tags: ['Full stack', 'Real-time', 'Offline-first', 'Mobile'],
    hero: { video: m('linkup', 'loop.mp4'), poster: m('linkup', 'poster.jpg') },
    sections: [
      {
        id: 'overview',
        label: 'Overview',
        blocks: [
          { t: 'lead', text: 'LinkUp lets students discover, match and chat with people on their own campus. I wrote the backend, the app and the deploy pipeline.' },
          { t: 'p', text: 'You swipe through profiles; a mutual like makes a match and opens a chat. Chat has typing indicators, seen receipts, images and replies. Every evening at 8 a timed lobby pairs people who are online at the same moment.' },
          {
            t: 'gallery',
            fit: 'phone',
            items: [
              { src: m('linkup', 'shot-1.png'), alt: 'LinkUp landing screen', caption: 'Sign-in with a university ID.' },
              { src: m('linkup', 'shot-3.png'), alt: 'LinkUp discovery card with a likes-you badge', caption: 'Discovery, with the likes-you badge.' },
              { src: m('linkup', 'shot-4.png'), alt: 'LinkUp match screen with confetti', caption: 'A mutual like opens a match.' },
            ],
          },          { t: 'video', src: m('linkup', 'full.mp4'), poster: m('linkup', 'poster.jpg'), caption: 'The launch video, cut from real recordings of the app running on an iPhone simulator against the real backend.', pausable: true },
        ],
      },
      {
        id: 'problem',
        label: 'The problem',
        blocks: [
          { t: 'p', text: 'Campus Wi-Fi drops all the time. A chat app that loses a message or shows a spinner on every open feels broken, and people stop using it.' },
          { t: 'p', text: 'So the two goals were simple: the app renders from local data before the network answers, and a message you send is never lost, even if the app is killed before it goes out.' },
        ],
      },
      {
        id: 'architecture',
        label: 'How it’s built',
        blocks: [
          { t: 'p', text: 'The backend is organised by feature: auth, discovery, likes, chat, connections, lobby, media. Each has its endpoints, utilities and models together. Shared pieces like the database, Redis and storage controllers live in `app/core`. Schema changes go through numbered, idempotent migrations that run on every container start.' },
          { t: 'p', text: 'The app uses four layers, with dependencies pointing inward only. The domain layer is pure Dart with no Flutter or HTTP imports.' },
          {
            t: 'list',
            items: [
              '**Auth:** short-lived JWT access tokens plus refresh tokens, passwords hashed with bcrypt. The app’s HTTP client catches a 401, refreshes the token and retries, so no screen ever handles expiry.',
              '**Redis:** email OTPs with a 10 minute TTL, login rate limits (INCR with an expiry window) and cached signup options.',
              '**PostgreSQL:** users, likes, matches, chats and messages. A like the other person already gave you becomes a match in the same request.',
            ],
          },
          {
            t: 'metrics',
            items: [
              { value: '34', label: 'use cases across 6 domains' },
              { value: '16', label: 'BLoCs and Cubits, constructor-injected' },
              { value: '3', label: 'typed sockets: chat, connections, lobby' },
            ],
          },
        ],
      },
      {
        id: 'chat',
        label: 'Real-time chat',
        blocks: [
          { t: 'p', text: 'Every chat event is validated before it touches the database. The socket accepts a union of three Pydantic models, told apart by a literal `chats_type` field, and parses each incoming frame with one `TypeAdapter`.' },
          { t: 'code', lang: 'python', text: 'ChatEvent = Union[ChatMessage, TypingEvent, SeenEvent]\nchat_event_adapter = TypeAdapter(ChatEvent)\n\nevent = chat_event_adapter.validate_python(data)\nif isinstance(event, ChatMessage):\n    event.message_id = insert_message_to_db(event)\n    await send_event_to_user_chat(event)' },
          { t: 'p', text: 'A message is stored first and gets its database ID before it is forwarded. If the other person is offline, it is still recorded as unseen and as the chat’s last message, so their chat list is right the next time they open the app.' },
          { t: 'h3', text: 'On the client' },
          { t: 'p', text: 'All three sockets share one `BaseSocketService`. It times out a connect after 5 seconds, pings every 6 seconds, schedules a reconnect after a drop, and refreshes the access token when the handshake fails with a 401 or 403.' },
          { t: 'media', src: m('linkup', 'shot-5.png'), alt: 'LinkUp chat thread with a sent message and two replies', caption: 'A chat thread. Both replies arrived over the chat socket.', fit: 'phone' },
        ],
      },
      {
        id: 'offline',
        label: 'Offline-first',
        blocks: [
          { t: 'p', text: 'Messages and chat connections are cached in Isar. Screens render from Isar first, then update when the network responds.' },
          { t: 'p', text: 'A message that fails to send is written to an unsent table in Isar. When the socket reconnects, the queue is replayed in order, and each message is removed once it goes through. Because the queue is on disk, it survives the app being killed.' },
          {
            t: 'compare',
            before: { title: 'Without the queue', items: ['Send fails on a bad connection', 'Message only exists in memory', 'App killed, message gone'] },
            after: { title: 'With the queue', items: ['Send fails, message goes to Isar', 'Socket reconnects, queue replays in order', 'App killed, the queue is still on disk'] },
          },
        ],
      },
      {
        id: 'meet-at-8',
        label: 'Meet at 8',
        blocks: [
          { t: 'p', text: 'Meet at 8 is a timed lobby. An APScheduler cron job fires at 20:00 IST and tells everyone connected to the lobby socket that the event has started. After a 5 minute waiting period the backend pairs people up.' },
          {
            t: 'steps',
            items: [
              { title: 'Shuffle', body: 'Load each connected user’s gender and interest, then shuffle so the order is random.' },
              { title: 'Pair', body: 'Two people match when each fits the other’s interest and they have no chat or match history.' },
              { title: 'Notify', body: 'Insert the match, send each person the other’s profile over the socket, and tell everyone left over that there was no match this time.' },
            ],
          },
        ],
      },
      {
        id: 'design-system',
        label: 'Design system',
        blocks: [
          { t: 'p', text: 'Midway through, the app had hardcoded colours and font sizes everywhere. I moved all of it onto tokens: colours, typography, spacing, radius and shadows, with light and dark themes built from them.' },
          { t: 'p', text: 'The migration was 44 tasks in 5 phases across 20 screens and about 230 Dart files. It also turned up a real bug: one colour had an `0xFA` alpha that rendered slightly wrong everywhere it was used.' },
        ],
      },
      {
        id: 'next',
        label: 'What I’d do next',
        blocks: [
          { t: 'p', text: 'The socket connections live in an in-memory dictionary, so the backend has to run as one process. Running more than one worker would need Redis pub/sub between them.' },
          { t: 'p', text: 'The lobby checks chat and match history with one query per candidate pair. That is fine for a small campus but should be one batched query. And the client reconnects on a fixed 5 second delay, where a backoff would be kinder to the server after an outage.' },
        ],
      },
    ],
  },

  hotdrop: {
    eyebrow: 'P2P file sharing · Android + desktop · 2024',
    title: 'HotDrop',
    subtitle:
      'Send files from an Android phone to a Windows or Linux PC with no cable and no internet. Bluetooth LE finds the phone, the PC joins the phone’s own hotspot, and files stream over TLS.',
    meta: [
      { label: 'Role', value: 'Solo: Android, desktop, native code' },
      { label: 'Timeline', value: '2024' },
      { label: 'Stack', value: 'Flutter · Kotlin · BLE GATT · TLS sockets' },
      { label: 'Status', value: 'Open source on GitHub' },
    ],
    tags: ['Networking', 'Native Android', 'Desktop', 'Offline'],
    hero: { video: m('hotdrop', 'loop.mp4'), poster: m('hotdrop', 'poster.jpg') },
    sections: [
      {
        id: 'overview',
        label: 'Overview',
        blocks: [
          { t: 'lead', text: 'Getting a file from my phone to my laptop usually meant a cable, a cloud upload, or emailing it to myself. I wanted it to work with no router at all.' },
          { t: 'p', text: 'HotDrop is two Flutter apps, one for Android and one for desktop, with native Kotlin for the parts Flutter can’t reach. The phone makes its own Wi-Fi network, the PC finds it over Bluetooth LE and joins it, and files move over TLS on that private link.' },
          { t: 'media', src: m('hotdrop', 'shot-1.jpg'), alt: 'Phone and desktop window with a file moving between them', caption: 'Phone to PC, with no cable and no internet.', fit: 'wide' },
        ],
      },
      {
        id: 'problem',
        label: 'The problem',
        blocks: [
          { t: 'p', text: 'Local transfer tools usually assume both devices are on the same network. Often they aren’t, or the network blocks devices from seeing each other. The phone has its own radio, so the idea was to stop depending on anyone else’s network.' },
          { t: 'p', text: 'The hard part is setup. Joining a hotspot by hand means reading an SSID and a password off a phone and typing them into the PC. I wanted that to happen by itself.' },
        ],
      },
      {
        id: 'handshake',
        label: 'The handshake',
        blocks: [
          {
            t: 'steps',
            items: [
              { title: 'Phone starts a hotspot', body: 'A Kotlin MethodChannel calls `WifiManager.startLocalOnlyHotspot` and hands the SSID and password back to Flutter.' },
              { title: 'Phone advertises over BLE', body: 'A second channel runs a BLE GATT peripheral with a custom service (UUID `0xABCD`). Its one characteristic carries the encrypted network details. The phone shows a pairing PIN.' },
              { title: 'PC finds the phone', body: 'The desktop app scans through a bundled `HotDropBLE` helper process and talks to it over a local IPC socket.' },
              { title: 'PC joins and connects', body: 'You type the PIN on the PC, it decrypts the details, joins the hotspot, and opens a TLS socket to the phone.' },
            ],
          },
          { t: 'media', src: m('hotdrop', 'shot-2.jpg'), alt: 'Phone showing a receive radar and pairing PIN, desktop finding HotDrop-Android over BLE', caption: 'The phone waits with a pairing PIN while the desktop finds it over Bluetooth LE.', fit: 'wide' },
        ],
      },
      {
        id: 'pairing',
        label: 'The pairing PIN',
        blocks: [
          { t: 'p', text: 'BLE advertisements can be read by anything nearby, so the network details are not sent in the clear. The payload is AES-encrypted with a key derived from the PIN shown on the phone.' },
          { t: 'code', lang: 'dart', text: 'String encryptBleData(Map<String, dynamic> data, String pin) {\n  final key = _deriveKeyFromPin(pin); // SHA-256 of the PIN\n  final iv = enc.IV.fromLength(16);\n  final encrypted = enc.Encrypter(enc.AES(key)).encrypt(jsonEncode(data), iv: iv);\n  return "HP:${iv.base64}:${encrypted.base64}";\n}' },
          { t: 'p', text: 'The PC only learns the hotspot credentials after a person reads the PIN off the phone. Without it, a scan just sees an `HP:` blob.' },
        ],
      },
      {
        id: 'joining',
        label: 'Joining from the PC',
        blocks: [
          { t: 'p', text: 'Flutter has no API for joining a Wi-Fi network on desktop, so the app does it through the OS.' },
          {
            t: 'list',
            items: [
              '**Windows:** it writes a WLAN profile XML and runs `netsh wlan add profile` and `netsh wlan connect` from PowerShell. When it needs admin rights it relaunches itself elevated with `Start-Process -Verb RunAs`.',
              '**Linux:** `nmcli device wifi connect`.',
              'On Windows it also adds firewall rules for the file server port, so the first transfer doesn’t stall on a prompt.',
            ],
          },
          { t: 'media', src: m('hotdrop', 'shot-3.jpg'), alt: 'Phone showing hotspot credentials, PowerShell joining the network and starting the TLS handshake', caption: 'The phone’s hotspot is up; PowerShell joins it and the TLS handshake starts.', fit: 'wide' },
        ],
      },
      {
        id: 'transfer',
        label: 'Control and file bytes',
        blocks: [
          { t: 'p', text: 'There are two channels, and file bytes never go through the control socket.' },
          {
            t: 'list',
            items: [
              '**Control:** newline-delimited JSON over a `SecureServerSocket` on port 42069 (a random port if that one is taken), with `tcpNoDelay` on. Messages include `pairing_request`, `pairing_response`, `message`, `contacts`, `HotDropFile`, `progress` and `downloadComplete`.',
              '**Files:** the sender starts an HTTPS server and announces each file as a `HotDropFile` packet with a `/download/<i>` URL. The receiver pulls it as a binary stream and reports progress back over the socket.',
            ],
          },
          { t: 'p', text: 'Both channels use TLS with a self-signed 2048-bit RSA certificate that each device generates on first run and caches in its app support folder.' },
          { t: 'video', src: m('hotdrop', 'full.mp4'), poster: m('hotdrop', 'poster.jpg'), caption: 'The launch video. File names, SSID, PIN and IPs on screen are placeholders.', pausable: true },
        ],
      },
      {
        id: 'next',
        label: 'What I’d fix',
        blocks: [
          { t: 'p', text: 'Looking back at the security with fresh eyes, there are three things I’d change.' },
          {
            t: 'list',
            items: [
              'The PIN is built from the clock’s milliseconds, so there are only 1,000 possible values, and a recorded advert can be tried against all of them offline. I’d replace it with a key exchange (ECDH) and use the PIN only to confirm both sides see the same code.',
              'The IV is a fixed zero block. It should be random for every advert.',
              'Both sides accept any certificate. Each device should remember the other’s certificate on first pairing and reject a different one later.',
            ],
          },
        ],
      },
    ],
  },
};
