// uimaxxer · Transcript fixtures, MIT. Every block in every state, a scripted Captain you can watch, and a 10,000-message thread.
// Nothing here calls a model: it is seeded demo data, the passkeys story from captain-transcript.
import { createElement as h, type ComponentType } from 'react';
import type { ActionEvent, Block, BlockType, ChoiceBlock, ConflictBlock, CostBlock, DiagramBlock, DiffFile, DiffNote, Message, PlanStep, State, SwarmAsk, TerminalBlock, TestsBlock, TimelineBlock, ToolBlock } from '@/registry/captain/ui/transcript-types';

// Loose on purpose: this is demo data, shaped by the typed wrapper in captain-transcript-fixtures.ts.
/* eslint-disable @typescript-eslint/no-explicit-any */
type A = any;

/* ---------- the running app, drawn in HTML so it is sharp at any size ---------- */
const FP = ['..####..', '.#....#.', '#..##..#', '#.#..#.#', '#.#..#.#', '#.#.##.#', '..#.#..#', '.#..#.#.'];
const finger = (c: string, s: string) => h('svg', { viewBox: '0 0 8 8', width: s, height: s, shapeRendering: 'crispEdges', style: { flex: 'none' } }, FP.map((r, y) => [...r].map((ch, x) => ch === '#' ? h('rect', { key: x + '-' + y, x, y, width: 1, height: 1, fill: c }) : null)));
const field = (label: string, value: string, opts: A = {}) => h('div', { style: { display: 'flex', flexDirection: 'column', gap: '.8cqw' } },
  h('span', { style: { fontSize: '1.3cqw', color: opts.dim || '#6F6F6D' } }, label),
  h('div', { style: { height: '4.4cqw', borderRadius: opts.r || '.5cqw', border: '1px solid ' + (opts.line || '#D4D4D0'), padding: '0 1.4cqw', display: 'flex', alignItems: 'center', fontSize: '1.4cqw', color: '#171717', background: opts.bg || '#fff' } }, value));
function SignInImpl({ after }: { after?: boolean }) {
  const base = { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '42% 58%', fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', letterSpacing: '-.01em', background: '#fff' };
  if (!after) return h('div', { style: base },
    h('div', { style: { background: '#E7E7E4', padding: '4cqw', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } },
      h('span', { style: { fontSize: '1.8cqw', fontWeight: 600, color: '#5C5C5A' } }, 'Your app'),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '1cqw' } }, [80, 64, 72].map((w, i) => h('i', { key: i, style: { display: 'block', width: w + '%', height: '1cqw', borderRadius: '.3cqw', background: '#D2D2CF' } })))),
    h('div', { style: { background: '#fff', padding: '5cqw 6cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2cqw' } },
      h('span', { style: { fontSize: '2.4cqw', fontWeight: 600, color: '#2B2B2A' } }, 'Sign in'),
      field('Email', 'you@example.com', { r: '.3cqw' }),
      field('Password', '••••••••••••', { r: '.3cqw' }),
      h('div', { style: { height: '4.4cqw', borderRadius: '.3cqw', background: '#5B6B8C', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '1.4cqw', fontWeight: 500 } }, 'Sign in'),
      h('span', { style: { fontSize: '1.3cqw', color: '#3E63DD', textDecoration: 'underline' } }, 'Forgot your password?')));
  return h('div', { style: base },
    h('div', { style: { background: '#0F2A1E', padding: '4cqw', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', color: '#fff' } },
      h('span', { style: { fontSize: '1.8cqw', fontWeight: 600 } }, 'Your app'),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '1.4cqw' } },
        finger('#7FD4A6', '5cqw'),
        h('span', { style: { fontSize: '3.4cqw', lineHeight: 1.1, fontWeight: 600, letterSpacing: '-.03em' } }, 'Welcome back.'),
        h('span', { style: { fontSize: '1.4cqw', color: 'rgba(255,255,255,.62)' } }, 'Your key is on this device.'))),
    h('div', { style: { background: '#fff', padding: '5cqw 6cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2cqw' } },
      h('span', { style: { fontSize: '2.4cqw', fontWeight: 600, color: '#171717' } }, 'Sign in'),
      h('div', { style: { height: '5cqw', borderRadius: '.8cqw', background: '#171717', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.2cqw', fontSize: '1.5cqw', fontWeight: 500 } }, finger('#fff', '2cqw'), 'Continue with a passkey'),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '1.2cqw', color: '#6F6F6D', fontSize: '1.2cqw' } }, h('i', { style: { flex: 1, height: 1, background: '#E6E6E3' } }), 'or', h('i', { style: { flex: 1, height: 1, background: '#E6E6E3' } })),
      field('Email', 'you@example.com', { r: '.8cqw', bg: '#F6F6F5', line: 'transparent' }),
      h('span', { style: { fontSize: '1.3cqw', color: '#6F6F6D' } }, 'Use your password instead')));
}

/* ---------- the story: add passkeys to sign-in ---------- */
export const PLAN = [
  { id: 'p1', title: 'Check passkey support on Safari, Chrome and Android', type: 'research', agents: 2 },
  { id: 'p2', title: 'Threat-model the sign-in flow', type: 'security', agents: 1 },
  { id: 'p3', title: 'WebAuthn register and verify routes', type: 'build', agents: 3 },
  { id: 'p4', title: 'Passkey button first, password behind it', type: 'design', agents: 2 },
  { id: 'p5', title: 'Tests for every path, the mobile deep link too', type: 'tests', agents: 4 },
  { id: 'p6', title: 'Review it all, then open one PR', type: 'review', agents: 2 },
];
const STEPS = {
  research: ['Reading the WebAuthn level 3 spec', 'Testing conditional UI in Safari 18', 'Checking Android credential manager'],
  security: ['Mapping replay and phishing paths', 'Checking origin and RP id binding'],
  build: ['Writing passkey.ts', 'Adding /auth/passkey/options', 'Storing credentials beside the hash', 'Wiring verify into the session'],
  design: ['Laying out the sign-in screen', 'Moving password behind a link', 'Checking the 360px layout'],
  tests: ['Writing passkey.test.ts', 'Covering the iOS deep link', 'Running the auth suite', 'Covering password fallback'],
  review: ['Reading the diff', 'Checking error paths'],
};
export function lanes(state = 'queued', steps: A[] = PLAN) {
  return steps.map(s => ({ id: 'l-' + s.id, title: s.title, agents: Array.from({ length: s.agents }, (_, i) => ({ id: `${s.type}-${String(i + 1).padStart(2, '0')}`, type: s.type, state, step: ((STEPS as A)[s.type] || ['Working'])[i % ((STEPS as A)[s.type] || ['Working']).length], ms: 0 })) }));
}
export const ASK = { from: { id: 'tests-02', type: 'tests' }, text: 'The iOS deep link drops ?next after a passkey sign-in. Fix it here, or file it?', options: ['Fix it here', 'File it for later'] };

export const DIFF = [
  { path: 'src/auth/passkey.ts', add: 86, del: 0, by: { id: 'build-01', type: 'build' }, hunks: [{ at: [0, 1], lines: [
    ['+', "import { generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';"],
    ['+', "import { db } from '../db';"],
    ['+', "import { createSession } from './session';"],
    ['+', ''],
    ['+', "const rpID = process.env.RP_ID ?? 'example.com';"],
    ['+', ''],
    ['+', 'export async function options(email: string) {'],
    ['+', '  const user = await db.user.findUnique({ where: { email }, include: { passkeys: true } });'],
    ['+', '  return generateAuthenticationOptions({'],
    ['+', '    rpID,'],
    ['+', "    userVerification: 'preferred',"],
    ['+', "    allowCredentials: user?.passkeys.map(k => ({ id: k.credentialId, transports: k.transports })) ?? [],"],
    ['+', '  });'],
    ['+', '}'],
    ['+', ''],
    ['+', 'export async function verify(email: string, response: AuthenticationResponseJSON, challenge: string) {'],
    ['+', '  const key = await db.passkey.findFirstOrThrow({ where: { credentialId: response.id } });'],
    ['+', '  const { verified, authenticationInfo } = await verifyAuthenticationResponse({'],
    ['+', '    response, expectedChallenge: challenge, expectedOrigin: `https://${rpID}`, expectedRPID: rpID,'],
    ['+', '    credential: { id: key.credentialId, publicKey: key.publicKey, counter: key.counter },'],
    ['+', '  });'],
    ['+', "  if (!verified) throw new Error('passkey did not verify');"],
    ['+', '  await db.passkey.update({ where: { id: key.id }, data: { counter: authenticationInfo.newCounter } });'],
    ['+', '  return createSession(key.userId);'],
    ['+', '}'],
  ] }] },
  { path: 'src/auth/routes.ts', add: 24, del: 6, by: { id: 'build-02', type: 'build' }, hunks: [{ at: [12, 12], lines: [
    [' ', "router.post('/auth/sign-in', rateLimit(10), async (req, res) => {"],
    ['-', '  const session = await signInWithPassword(req.body.email, req.body.password);'],
    ['-', "  res.redirect('/home');"],
    ['+', "  const session = req.body.passkey"],
    ['+', '    ? await passkey.verify(req.body.email, req.body.passkey, req.session.challenge)'],
    ['+', '    : await signInWithPassword(req.body.email, req.body.password);'],
    ['+', "  res.redirect(safeNext(req.query.next) ?? '/home');"],
    [' ', '});'],
  ] }, { at: [40, 44], skip: 26, lines: [
    ['+', "router.post('/auth/passkey/options', rateLimit(20), async (req, res) => {"],
    ['+', '  const opts = await passkey.options(req.body.email);'],
    ['+', '  req.session.challenge = opts.challenge;'],
    ['+', '  res.json(opts);'],
    ['+', '});'],
  ] }] },
  { path: 'app/(auth)/sign-in/page.tsx', add: 52, del: 31, by: { id: 'design-01', type: 'design' }, hunks: [{ at: [18, 18], lines: [
    [' ', 'export default function SignIn() {'],
    ['-', '  return <PasswordForm />;'],
    ['+', '  const [usePassword, setUsePassword] = useState(false);'],
    ['+', '  return ('],
    ['+', '    <Stack gap={16}>'],
    ['+', '      <PasskeyButton onDone={next => router.replace(next)} />'],
    ['+', '      <Divider>or</Divider>'],
    ['+', '      {usePassword ? <PasswordForm /> : <EmailField autoComplete="username webauthn" />}'],
    ['+', '      <TextButton onClick={() => setUsePassword(true)}>Use your password instead</TextButton>'],
    ['+', '    </Stack>'],
    ['+', '  );'],
    [' ', '}'],
  ] }] },
  { path: 'src/db/schema.ts', add: 12, del: 0, by: { id: 'build-03', type: 'build' }, hunks: [{ at: [31, 31], lines: [
    ['+', 'export const passkey = table({'],
    ['+', '  id: id(),'],
    ['+', '  userId: ref(user),'],
    ['+', '  credentialId: text().unique(),'],
    ['+', '  publicKey: bytes(),'],
    ['+', '  counter: int().default(0),'],
    ['+', "  transports: text().array(),"],
    ['+', '});'],
  ] }] },
  { path: 'tests/auth/passkey.test.ts', add: 64, del: 0, by: { id: 'tests-01', type: 'tests' }, hunks: [{ at: [0, 1], lines: [
    ['+', "test('signs in with a passkey and keeps ?next', async () => {"],
    ['+', "  const res = await signIn({ passkey: fakeAssertion(), next: '/billing' });"],
    ['+', "  expect(res.headers.location).toBe('/billing');"],
    ['+', '});'],
  ] }] },
];
export const NOTE = { line: 21, by: { id: 'review-01', type: 'review' }, text: 'Throwing here returns a 500. Return a 401 so the button can say what happened.' };

export const TERM = { cmd: 'pnpm vitest run tests/auth --reporter=dot', lines: [
  ' RUN  v3.2.4 /app',
  '',
  ' ✓ tests/auth/password.test.ts (38)',
  ' ✓ tests/auth/session.test.ts (27)',
  ' ✓ tests/auth/routes.test.ts (31)',
  ' ✓ tests/auth/passkey.test.ts (24)',
  ' ✓ tests/auth/deeplink.test.ts (12)',
  ' ✓ tests/auth/rate-limit.test.ts (8)',
  ' ↓ tests/auth/legacy-sso.test.ts (3 skipped)',
  '',
  ' Test Files  6 passed | 1 skipped (7)',
  '      Tests  140 passed | 3 skipped (143)',
  '   Duration  6.41s',
] };
const CASES = (n: number, fail: number[] = []) => Array.from({ length: n }, (_, i) => fail.includes(i) ? 'f' : i > n - 4 ? 's' : 'p').join('');
export const TESTS = { passed: 140, failed: 0, skipped: 3, ms: 6410, cases: CASES(143) };
export const TESTS_FAIL = { passed: 139, failed: 1, skipped: 3, ms: 6880, cases: CASES(143, [97]), failures: [{ name: 'keeps ?next after a passkey sign-in on iOS', at: 'deeplink.test.ts:41', message: "expected '/billing', received '/sign-in?next=%2Fbilling'" }] };

const M = 1000;
export const TIMELINE = { ms: 192 * M, lanes: [
  { agent: { id: 'research-01', type: 'research' }, spans: [{ t0: 2 * M, t1: 38 * M, label: 'WebAuthn spec' }] },
  { agent: { id: 'security-01', type: 'security' }, spans: [{ t0: 4 * M, t1: 61 * M, label: 'Threat model' }] },
  { agent: { id: 'build-01', type: 'build' }, spans: [{ t0: 40 * M, t1: 104 * M, label: 'passkey.ts' }, { t0: 150 * M, t1: 166 * M, label: 'Return 401' }] },
  { agent: { id: 'design-01', type: 'design' }, spans: [{ t0: 42 * M, t1: 121 * M, label: 'Sign-in screen' }, { t0: 121 * M, t1: 139 * M, label: 'Waited on you', state: 'waiting' }] },
  { agent: { id: 'tests-02', type: 'tests' }, spans: [{ t0: 64 * M, t1: 92 * M, label: 'Deep link' }, { t0: 92 * M, t1: 101 * M, label: 'Failed', state: 'failed' }, { t0: 101 * M, t1: 133 * M, label: 'Retried, passed' }] },
  { agent: { id: 'review-01', type: 'review' }, spans: [{ t0: 134 * M, t1: 176 * M, label: 'Review' }] },
] };
export const CONFLICT = {
  question: 'Where does the password field go?',
  a: { agent: { id: 'design-01', type: 'design' }, title: 'Behind a link', lang: 'tsx', code: '<PasskeyButton />\n<TextButton>Use your password instead</TextButton>' },
  b: { agent: { id: 'build-02', type: 'build' }, title: 'Beside the passkey', lang: 'tsx', code: '<PasskeyButton />\n<PasswordForm compact />' },
  options: ['Behind a link', 'Beside the passkey'],
};
export const CHOICE = { question: 'Who gets passkeys first?', options: [
  { id: 'all', label: 'Everyone', detail: 'Ship today' },
  { id: 'web', label: 'Web only', detail: 'Mobile next week' },
  { id: 'flag', label: 'Staff first', detail: 'Behind a flag for a week' },
] };
export const COST = { spent: 3.84, cap: 20, tokens: 1.9e6, agents: 14, items: [{ type: 'build', cost: 1.42 }, { type: 'tests', cost: .86 }, { type: 'design', cost: .58 }, { type: 'review', cost: .41 }, { type: 'research', cost: .34 }, { type: 'security', cost: .23 }] };
export const TOOL = { name: 'read_file', title: 'Read src/auth/session.ts', args: { path: 'src/auth/session.ts', lines: [1, 48] }, result: { path: 'src/auth/session.ts', lines: 48, exports: ['createSession', 'endSession', 'rotate'] }, ms: 420 };
export const COST_NEAR = { ...COST, spent: 17.2, cap: 20 };
export const DIAGRAM = { h: 220, nodes: [
  { id: 'you', label: 'You', x: 11, y: 24, kind: 'you' }, { id: 'page', label: 'Sign-in page', x: 37, y: 24 }, { id: 'opt', label: 'passkey/options', x: 63, y: 24, kind: 'new' }, { id: 'dev', label: 'This device', x: 89, y: 50 },
  { id: 'ver', label: 'passkey/verify', x: 63, y: 76, kind: 'new' }, { id: 'ses', label: 'Session', x: 37, y: 76 }, { id: 'home', label: '?next or /home', x: 11, y: 76 },
], edges: [
  { from: 'you', to: 'page' }, { from: 'page', to: 'opt', hot: 1, label: 'email' }, { from: 'opt', to: 'dev', hot: 1, label: 'challenge' },
  { from: 'dev', to: 'ver', hot: 1, label: 'signed' }, { from: 'ver', to: 'ses', hot: 1 }, { from: 'ses', to: 'home' },
] };
export const THINK = 'Passkeys touch four places: the auth routes, the sign-in screen, where credentials live, and the iOS deep link that carries ?next. The risky one is the deep link, because a passkey prompt can drop the query string on Safari. Password stays as the fallback, so nothing breaks for anyone without a passkey. I will split it six ways and keep tests on the deep link from the start.';
export const INTRO = 'Six pieces of work for 14 agents. **Password stays** as the fallback, and the iOS deep link gets its own tests from the first minute. Change anything below, then approve.';
export const OUTRO = 'Passkeys are in. #212 is open with 5 files, 143 tests and a review. Password still works for anyone without a passkey, and the deep link keeps `?next` on iOS.';

/* ---------- one block in one state ---------- */
const BASE = {
  text: () => ({ text: INTRO }),
  thinking: () => ({ text: THINK, ms: 12000 }),
  plan: () => ({ title: 'Add passkeys to sign-in', steps: PLAN }),
  swarm: () => ({ title: 'Passkeys', lanes: lanes('done') }),
  diff: () => ({ files: DIFF, note: NOTE }),
  files: () => ({ title: 'What changed', files: DIFF }),
  terminal: () => ({ ...TERM, exit: 0, ms: 6410 }),
  preview: () => ({ url: 'localhost:3000/sign-in', before: h(SignIn, { after: false }), after: h(SignIn, { after: true }), split: .5 }),
  tests: () => TESTS,
  timeline: () => TIMELINE,
  conflict: () => CONFLICT,
  choice: () => CHOICE,
  cost: () => COST,
  diagram: () => ({ title: 'How sign-in works now', ...DIAGRAM }),
  tool: () => TOOL,
};
const SWARM_BY = { delegating: 'queued', working: 'working', reviewing: 'done', done: 'done', thinking: 'queued', planning: 'queued', waiting: 'working' };
function block_(type: string, state = 'done', id = 'fx-' + type) {
  const b: A = { id, type, ...(BASE as A)[type](), state };
  const now = Date.now();
  if (state !== 'done' && state !== 'waiting') b.since = now - 4000;
  if (type === 'thinking' && state !== 'done') b.text = THINK.slice(0, 180);
  if (type === 'text' && state !== 'done') b.streaming = state !== 'waiting';
  if (type === 'swarm') {
    b.lanes = lanes((SWARM_BY as A)[state]);
    if (state === 'working') b.lanes.forEach((l: A, i: number) => l.agents.forEach((a: A, j: number) => { a.state = (i + j) % 3 === 0 ? 'done' : 'working'; a.ms = (i * 7 + j * 11) * 1000; }));
    if (state === 'waiting') { b.lanes[4].agents[1].state = 'needs'; b.ask = ASK; b.lanes[0].agents.forEach((a: A) => { a.state = 'done'; }); }
    if (state === 'reviewing') b.lanes[5].agents.forEach((a: A) => { a.state = 'working'; });
  }
  if (type === 'tests') {
    if (state === 'waiting') Object.assign(b, TESTS_FAIL);
    else if (state !== 'done' && state !== 'reviewing') { const n = state === 'working' ? 96 : 40; b.cases = TESTS.cases.slice(0, n) + 'r'.repeat(143 - n); b.passed = n; b.skipped = 0; b.ms = null; }
  }
  if (type === 'terminal' && state !== 'done' && state !== 'reviewing') { b.exit = null; b.ms = null; b.lines = TERM.lines.slice(0, 5); }
  if (type === 'cost' && state === 'waiting') Object.assign(b, COST_NEAR);
  if (type === 'timeline' && state !== 'done') b.now = 140000;
  if (type === 'conflict' && state === 'done') b.picked = 'a';
  if (type === 'choice' && state === 'done') b.picked = 'web';
  if ((type === 'diff' || type === 'files') && state === 'delegating') b.to = DIFF.slice(0, 3).map(f => f.by);
  if (type === 'plan' && state === 'delegating') b.to = [{ id: 'build-01', type: 'build' }, { id: 'tests-01', type: 'tests' }, { id: 'design-01', type: 'design' }];
  if (type === 'preview' && state === 'delegating') b.to = { id: 'design-01', type: 'design' };
  if (type === 'diff' && state === 'working') b.by = { id: 'build-01', type: 'build' };
  if (type === 'tool' && state !== 'done') { b.result = undefined; b.ms = null; if (state !== 'waiting') b.since = now - 1400; }
  return b;
}
export const BLOCK_TYPES = ['text', 'thinking', 'plan', 'swarm', 'diff', 'files', 'terminal', 'preview', 'tests', 'timeline', 'conflict', 'choice', 'cost', 'diagram', 'tool'];
export const BLOCK_STATES = ['thinking', 'planning', 'delegating', 'working', 'waiting', 'reviewing', 'done'];
const ASKS = { text: 'Add passkeys to sign-in.', thinking: 'Add passkeys to sign-in.', plan: 'Plan passkeys for sign-in first.', swarm: 'Go.', diff: 'Show me the code.', files: 'What changed?', terminal: 'Run the auth tests.', preview: 'What does it look like?', tests: 'Did the tests pass?', timeline: 'Who did what?', conflict: 'Merge it.', choice: 'Ship it.', cost: 'What did that cost?', diagram: 'How does sign-in work now?', tool: 'Read the session code.' };
function fixture_(type: string, state = 'done') {
  const live = state !== 'done';
  return [
    { id: 'fx-you', role: 'you', text: (ASKS as A)[type] || 'Go.' },
    { id: 'fx-cap', role: 'captain', state: live ? state : 'done', since: Date.now() - 4000, ms: live ? null : 12000, blocks: [block_(type, state)] },
  ];
}
/* every block, done, in one turn */
function gallery_() {
  return [
    { id: 'g-you', role: 'you', text: 'Add passkeys to sign-in. Keep passwords as a fallback, and don’t break the mobile app.' },
    { id: 'g-cap', role: 'captain', state: 'done', ms: 192000, agents: 14, cost: 3.84, blocks: ['thinking', 'text', ...BLOCK_TYPES.filter(t => t !== 'text' && t !== 'thinking')].map(t => block_(t, t === 'choice' ? 'waiting' : 'done', 'g-' + t)) },
  ];
}

/* ---------- a scripted Captain: the whole passkeys run, about 40 seconds, deterministic ---------- */
function createSim_({ auto = true, speed = 1, seed = 7, from = 'start', hold = 2600 }: { auto?: boolean; speed?: number; seed?: number; from?: 'start' | 'plan'; hold?: number } = {}) {
  let msgs: A[] = [], stopped = false, queued = false, crew = 14;
  const subs = new Set<(m: A[]) => void>(), timers = new Set<ReturnType<typeof setTimeout>>(), gates = new Map<string, (v: unknown) => void>();
  const r = (() => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const emit = () => { if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; subs.forEach(f => f(msgs)); }); };
  const sleep = (ms: number) => new Promise<void>(res => { const t = setTimeout(() => { timers.delete(t); res(); }, ms / speed); timers.add(t); });
  const add = (m: A) => { msgs = [...msgs, m]; emit(); };
  const turn = (id: string, patch: A) => { msgs = msgs.map((m: A) => m.id === id ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m); emit(); };
  const put = (tid: string, b: A) => turn(tid, (m: A) => ({ blocks: [...m.blocks, b] }));
  const blk = (tid: string, bid: string, patch: A) => turn(tid, (m: A) => ({ blocks: m.blocks.map((b: A) => b.id === bid ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b) }));
  // a gate answers itself after ms when auto is on; touching what it waits on (editing the plan) restarts that wait
  const waits = new Map<string, () => void>();
  const gate = (name: string, ms: number) => new Promise<unknown>(res => {
    gates.set(name, res);
    if (!auto) return;
    let t: ReturnType<typeof setTimeout>;
    const arm = () => { clearTimeout(t); timers.delete(t); t = setTimeout(() => { timers.delete(t); waits.delete(name); if (gates.has(name)) { gates.delete(name); res('auto'); } }, ms / speed); timers.add(t); };
    waits.set(name, arm);
    arm();
  });
  const stream = async (tid: string, bid: string, text: string, every = 34) => { const w = text.split(/(?<=\s)/); let s = ''; for (let i = 0; i < w.length; i++) { s += w[i]; if (i % 2 === 1 || i === w.length - 1) { blk(tid, bid, { text: s }); await sleep(every * 2); } } };

  async function run() {
    const T = 'cap-1', t0 = Date.now();
    if (from === 'plan') {
      // open on the payoff: the thinking already folded, the plan on the table with its crews
      msgs = [
        { id: 'you-1', role: 'you', text: 'Add passkeys to sign-in. Keep passwords as a fallback, and don’t break the mobile app.' },
        { id: T, role: 'captain', state: 'waiting', blocks: [
          { id: 'think', type: 'thinking', state: 'done', text: THINK, ms: 12000 },
          { id: 'intro', type: 'text', text: INTRO },
          { id: 'plan', type: 'plan', state: 'waiting', title: 'Add passkeys to sign-in', steps: PLAN },
        ] },
      ];
      emit();
      return afterPlan(T, hold);
    }
    add({ id: 'you-1', role: 'you', text: 'Add passkeys to sign-in. Keep passwords as a fallback, and don’t break the mobile app.' });
    await sleep(700);
    add({ id: T, role: 'captain', state: 'thinking', since: Date.now(), blocks: [{ id: 'think', type: 'thinking', state: 'thinking', text: '', since: Date.now() }] });
    await stream(T, 'think', THINK, 26);
    blk(T, 'think', { state: 'done', ms: Date.now() - t0 - 700 });
    turn(T, { state: 'planning', since: Date.now() });
    put(T, { id: 'intro', type: 'text', text: '', streaming: true });
    await stream(T, 'intro', INTRO, 30);
    blk(T, 'intro', { streaming: false });
    put(T, { id: 'plan', type: 'plan', state: 'planning', title: 'Add passkeys to sign-in', steps: PLAN, since: Date.now() });
    await sleep(1400);
    blk(T, 'plan', { state: 'waiting' }); turn(T, { state: 'waiting' });
    return afterPlan(T, hold);
  }
  async function afterPlan(T: string, hold: number) {
    // the plan you approve is the swarm that runs: edited counts, order and steps all carry over
    const ok = await gate('plan', hold);
    const steps: A[] = Array.isArray(ok) && ok.length ? ok : (msgs.find((m: A) => m.id === T)?.blocks.find((b: A) => b.id === 'plan')?.steps ?? PLAN);
    crew = steps.reduce((n: number, s: A) => n + (s.agents || 1), 0);
    blk(T, 'plan', { state: 'done', steps });
    turn(T, { state: 'delegating', since: Date.now() });
    put(T, { id: 'swarm', type: 'swarm', state: 'delegating', title: 'Passkeys', lanes: lanes('queued', steps), since: Date.now() });
    await sleep(1300);
    blk(T, 'swarm', { state: 'working' }); turn(T, { state: 'working', since: Date.now() });
    const tick = async (n: number, rule: (a: A, l: A) => A) => {
      for (let k = 0; k < n; k++) {
        blk(T, 'swarm', (b: A) => ({ lanes: b.lanes.map((l: A) => ({ ...l, agents: l.agents.map((a: A) => rule(a, l) || a) })) }));
        await sleep(240);
      }
    };
    const advance = (p: number, pd: number, hold?: (a: A) => boolean) => (a: A) => {
      if (hold && hold(a)) return null;
      if (a.state === 'queued' && r() < p) return { ...a, state: 'working' };
      if (a.state === 'working') return r() < pd ? { ...a, state: 'done' } : { ...a, ms: a.ms + 240 };
      if (a.state === 'failed' && r() < .4) return { ...a, state: 'working', step: 'Retrying' };
      return null;
    };
    await tick(6, advance(.45, .03, (a: A) => a.id === 'review-01' || a.id === 'review-02'));
    blk(T, 'swarm', (b: A) => ({ lanes: b.lanes.map((l: A) => ({ ...l, agents: l.agents.map((a: A) => a.id === 'tests-02' || (a.type === 'tests' && a.id === 'tests-01' && !l.agents.some((x: A) => x.id === 'tests-02')) ? { ...a, state: 'needs' } : a.id === 'tests-03' ? { ...a, state: 'failed' } : a) })), ask: ASK, state: 'waiting' }));
    turn(T, { state: 'waiting' });
    await gate('ask', 2400);
    blk(T, 'swarm', (b: A) => ({ state: 'working', ask: null, lanes: b.lanes.map((l: A) => ({ ...l, agents: l.agents.map((a: A) => a.state === 'needs' ? { ...a, state: 'working', step: 'Fixing ?next on iOS' } : a) })) }));
    turn(T, { state: 'working' });
    put(T, { id: 'diff', type: 'diff', state: 'working', files: DIFF, note: NOTE, by: { id: 'build-01', type: 'build' }, since: Date.now() });
    await tick(8, advance(.6, .14, (a: A) => a.type === 'review'));
    blk(T, 'diff', { state: 'reviewing', by: { id: 'review-01', type: 'review' } });
    turn(T, { state: 'reviewing', since: Date.now() });
    await tick(8, advance(1, .22));
    blk(T, 'swarm', (b: A) => ({ state: 'done', lanes: b.lanes.map((l: A) => ({ ...l, agents: l.agents.map((a: A) => ({ ...a, state: 'done' })) })) }));
    blk(T, 'diff', { state: 'done', by: null });
    put(T, { id: 'term', type: 'terminal', state: 'working', cmd: TERM.cmd, lines: [], since: Date.now() });
    put(T, { id: 'tests', type: 'tests', state: 'working', cases: 'r'.repeat(143), passed: 0, skipped: 0 });
    for (let i = 0; i < TERM.lines.length; i++) {
      blk(T, 'term', { lines: TERM.lines.slice(0, i + 1) });
      const n = Math.min(143, Math.round((i + 1) / TERM.lines.length * 143));
      blk(T, 'tests', { cases: TESTS.cases.slice(0, n) + 'r'.repeat(143 - n), passed: (TESTS.cases.slice(0, n).match(/p/g) || []).length });
      await sleep(260);
    }
    blk(T, 'term', { state: 'done', exit: 0, ms: 6410 });
    blk(T, 'tests', { ...TESTS, state: 'done' });
    put(T, { id: 'prev', type: 'preview', state: 'reviewing', url: 'localhost:3000/sign-in', before: h(SignIn, { after: false }), after: h(SignIn, { after: true }), split: 1, since: Date.now() });
    turn(T, { state: 'reviewing' });
    for (let i = 0; i <= 24; i++) { blk(T, 'prev', { split: 1 - .5 * (1 - Math.pow(1 - i / 24, 3)) }); await sleep(50); }
    blk(T, 'prev', { state: 'done' });
    put(T, { id: 'conf', type: 'conflict', state: 'waiting', ...CONFLICT });
    turn(T, { state: 'waiting' });
    const pick = await gate('conf', 2600);
    blk(T, 'conf', { state: 'done', picked: pick === 'b' ? 'b' : 'a' });
    turn(T, { state: 'done' });
    put(T, { id: 'tl', type: 'timeline', state: 'done', ...TIMELINE });
    put(T, { id: 'cost', type: 'cost', state: 'done', ...COST });
    put(T, { id: 'outro', type: 'text', text: '', streaming: true });
    await stream(T, 'outro', OUTRO, 30);
    blk(T, 'outro', { streaming: false });
    turn(T, { state: 'done', ms: 192000, agents: crew, cost: 3.84 });
  }
  return {
    get messages() { return msgs; },
    subscribe(f: (m: A[]) => void) { subs.add(f); f(msgs); return () => subs.delete(f); },
    start() { stopped = false; run().catch(e => { if (!stopped) console.error(e); }); return this; },
    stop() { stopped = true; timers.forEach(t => clearTimeout(t)); timers.clear(); gates.clear(); },
    /* answer what the Captain is waiting on: 'plan', 'ask' or 'conf' */
    answer(gateName: string, value?: unknown) { const g = gates.get(gateName); if (g) { gates.delete(gateName); g(value); } },
    /* map an onAction event from the transcript to the gate it answers */
    act(e: A) {
      if (e.type === 'plan' && (e.action === 'edit' || e.action === 'reorder') && Array.isArray(e.value)) {
        msgs = msgs.map((m: A) => m.role === 'captain' ? { ...m, blocks: m.blocks.map((b: A) => b.id === e.block ? { ...b, steps: e.value } : b) } : m); emit();
        waits.get('plan')?.();
        return;
      }
      const g = ({ plan: 'plan', swarm: 'ask', conflict: 'conf' } as A)[e.type]; if (g && /approve|answer|pick/.test(e.action)) this.answer(g, e.value);
    },
  };
}

/* ---------- a long thread for scrolling: n messages, every block kind, deterministic ---------- */
function bigThread_(n = 10000) {
  const out = [], r = (() => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const kinds = BLOCK_TYPES.filter(t => t !== 'thinking');
  const asks = ['Add passkeys to sign-in.', 'Why is the build slow?', 'Make the settings page use tokens.', 'Fix the flaky checkout test.', 'Ship the billing export.', 'Who touched the session store?'];
  for (let i = 0; i < n; i++) {
    const k = i % 5;
    if (k === 0 || k === 2) out.push({ id: 'm' + i, role: 'you', text: asks[Math.floor(r() * asks.length)] });
    else if (k === 4 && r() < .4) out.push({ id: 'm' + i, role: 'event', text: `Worked for ${1 + Math.floor(r() * 9)}m ${Math.floor(r() * 60)}s` });
    else {
      const nb = 1 + Math.floor(r() * 3), blocks = [{ id: `m${i}-t`, type: 'thinking', state: 'done', text: THINK, ms: 2000 + Math.floor(r() * 20000) }];
      for (let j = 0; j < nb; j++) { const t = kinds[Math.floor(r() * kinds.length)]!; blocks.push(block_(t, 'done', `m${i}-${j}`)); }
      out.push({ id: 'm' + i, role: 'captain', state: 'done', ms: 30000 + Math.floor(r() * 300000), blocks });
    }
  }
  return out;
}

/* ---------- typed exports ---------- */
export interface Sim {
  readonly messages: Message[];
  subscribe(fn: (messages: Message[]) => void): () => void;
  start(): Sim;
  stop(): void;
  /** Answer what the Captain waits on: 'plan', 'ask' or 'conf'. */
  answer(gate: 'plan' | 'ask' | 'conf', value?: unknown): void;
  /** Pass the transcript's onAction events straight in. Plan edits change the swarm it will run. */
  act(e: ActionEvent): void;
}
/** The demo app's sign-in screen, before and after. */
export const SignIn: ComponentType<{ after?: boolean }> = SignInImpl;
/** One block of this kind in this state, with demo data. */
export const block = block_ as (type: BlockType, state?: State, id?: string) => Block;
/** A two-message thread: you ask, the Captain answers with one block in this state. */
export const fixture = fixture_ as (type: BlockType, state?: State) => Message[];
/** Every kind of block, finished, in one Captain turn. */
export const gallery = gallery_ as () => Message[];
/** A long deterministic thread for scrolling tests. */
export const bigThread = bigThread_ as (n?: number) => Message[];
/** A scripted Captain: the whole passkeys run in about 40 seconds. With auto, it answers its own questions after a pause (`hold` ms for the plan; an edit restarts it). `from: 'plan'` opens on the plan. */
export const createSim = createSim_ as (opts?: { auto?: boolean; speed?: number; seed?: number; from?: 'start' | 'plan'; hold?: number }) => Sim;
