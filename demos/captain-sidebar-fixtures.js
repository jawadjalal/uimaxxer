/* captain-sidebar fixtures and simulation · MIT
   Scripted demo data: no model is called and no agent runs. Deterministic for a given seed and step sequence,
   so a recording can step it frame by frame. */

const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const STEPS = {
  review: ['Reading the diff', 'Checking callers of verifyToken', 'Comparing against the house rules', 'Leaving three comments'],
  tests: ['Writing passkey.test.ts', 'Running pnpm test auth', 'Reproducing the flake 20 times', 'Fixing a race in the fixture'],
  build: ['Reading auth/session.ts', 'Editing api/login.ts', 'Wiring the new route', 'Running pnpm build'],
  research: ['Searching the WebAuthn spec', 'Reading three incident reports', 'Comparing four libraries', 'Writing up findings'],
  security: ['Scanning 412 packages', 'Checking token storage', 'Reviewing the CSP headers'],
  docs: ['Drafting the migration guide', 'Updating the README', 'Writing examples'],
  design: ['Sketching three layouts', 'Choosing the empty-state art', 'Checking contrast'],
  ship: ['Building the preview', 'Running smoke tests', 'Getting ready to deploy'],
};
const POOL = [
  ['Move sign-in to passkeys', 'research build build tests tests security review docs build tests review build tests review'],
  ['Ship the new pricing page', 'design build build tests review ship'],
  ['Fix the flaky checkout tests', 'tests tests build review research tests'],
  ['Cut cold start under 300 ms', 'research build build tests review build'],
  ['Audit dependencies for CVEs', 'security security research build review'],
  ['Write the 0.5 changelog', 'docs research review'],
  ['Redesign onboarding empty states', 'design design build review tests'],
  ['Add rate limits to the public API', 'research build tests security review'],
  ['Move billing webhooks onto queues', 'build build tests review ship'],
  ['Translate the docs into Japanese', 'docs docs docs review'],
];
const VERBS = ['Fix', 'Ship', 'Speed up', 'Audit', 'Rewrite', 'Test', 'Document', 'Harden', 'Migrate', 'Clean up'];
const NOUNS = ['the search index', 'the upload flow', 'invoice exports', 'the CLI installer', 'team invites', 'the image proxy', 'audit logs', 'the mobile nav', 'SSO for SAML', 'the email digests', 'feature flags', 'the iOS share sheet'];
const TYPES = Object.keys(STEPS);
const Q = {
  tests: ['question', 'Keep the old session cookie for 7 days?', ['Keep 7 days', 'Drop it now']],
  research: ['question', 'Use SimpleWebAuthn or write our own?', ['SimpleWebAuthn', 'Our own']],
  design: ['question', 'Illustrations or plain type for the empty states?', ['Illustrations', 'Plain type']],
  docs: ['question', 'Publish the guide under /docs/auth?', ['Publish', 'Hold it']],
  review: ['question', 'Block the merge on two style nits?', ['Let it merge', 'Block']],
  ship: ['approval', 'Deploy to staging?'],
  security: ['approval', 'Rotate the leaked test key now?'],
  build: ['conflict', 'Both changed lib/boot.ts'],
};

export function createSim(o = {}) {
  const rand = rng(o.seed ?? 7), needP = o.ask ?? .16, per = o.agents || 0, keep = o.missions ?? 3, story = o.story !== false;
  const S = { t: 0, missions: [], queue: [], history: [], autonomy: o.autonomy || 'ask', cap: o.cap ?? 50, spent: o.spent ?? 6.2, roster: TYPES.slice(), seq: 0, cap0: '', since: Date.now() };
  const ids = {}; const name = t => `${t}-${String((ids[t] = (ids[t] || 0) + 1)).padStart(2, '0')}`;
  let snap = null, subs = new Set(), last = -1, speed = o.speed || 1, raf = 0, prevT = 0, dirty = true;

  function mission(i, age = 0) {
    const p = i < POOL.length && story ? POOL[i] : [`${VERBS[Math.floor(rand() * 10)]} ${NOUNS[Math.floor(rand() * NOUNS.length)]}`, 'build tests review research'];
    let types = p[1].split(' ');
    const n = per || types.length;
    types = Array.from({ length: n }, (_, k) => types[k % types.length]).filter(t => S.roster.includes(t));
    const m = { id: 'm' + ++S.seq, title: p[0], phase: 'thinking', t: 0, cost: 0, paused: false, recs: [], out: null, v: 0,
      agents: [] };
    m.recs = types.map((t, k) => ({ id: name(t), type: t, state: 'queued', step: '', ms: 0, delay: k * (1500 / n) + rand() * 200, dur: 9000 + rand() * 16000, need: rand() < needP ? .3 + rand() * .5 : 0, fail: rand() < .08 ? .2 + rand() * .5 : 0, failT: 0, obj: null }));
    for (let k = 0; k < age; k += 100) stepMission(m, 100);
    return m;
  }
  function agentObj(r) { const ms = Math.floor(r.ms / 1000) * 1000; if (!r.obj || r.obj.state !== r.state || r.obj.step !== r.step || r.obj.ms !== ms) r.obj = { id: r.id, type: r.type, state: r.state, step: r.step, ms }; return r.obj; }
  function ask(m, r) {
    const q = Q[r.type] || Q.review, other = m.recs.find(x => x !== r && x.state === 'working');
    let kind = q[0];
    if (kind === 'conflict' && !other) kind = 'approval';
    const stops = S.autonomy === 'ask' || (S.autonomy === 'risk' && kind !== 'question');
    if (!stops) return false;
    S.queue = [...S.queue, { id: 'q' + ++S.seq, kind, title: kind === 'approval' && q[0] === 'conflict' ? 'Run the migration on the shared database?' : q[1], options: q[2], mission: m.id, from: { id: r.id, type: r.type }, vs: kind === 'conflict' ? { id: other.id, type: other.type } : undefined, at: Date.now(), agent: r.id, t0: S.t }];
    r.state = 'needs'; r.step = q[1];
    return true;
  }
  function stepMission(m, dt) {
    if (m.paused) return;
    m.t += dt;
    const ph = m.phase, next = (p) => { m.phase = p; m.t = 0; dirty = true; };
    if (ph === 'thinking' && m.t > 1600) next('planning');
    else if (ph === 'planning' && m.t > 2400) next('delegating');
    else if (ph === 'delegating' || ph === 'waiting') {
      let busy = 0;
      for (const r of m.recs) {
        if (r.state === 'queued' && m.t >= r.delay) { r.state = 'working'; r.step = STEPS[r.type][0]; dirty = true; }
        if (r.state === 'working') {
          r.ms += dt; busy++;
          m.cost += dt * .000009; S.spent += dt * .000009;
          const st = STEPS[r.type], k = Math.min(st.length - 1, Math.floor(r.ms / r.dur * st.length));
          if (st[k] !== r.step) { r.step = st[k]; dirty = true; }
          if (r.need && r.ms > r.need * r.dur) { r.need = 0; if (ask(m, r)) dirty = true; }
          else if (r.fail && r.ms > r.fail * r.dur) { r.fail = 0; r.state = 'failed'; r.failT = 1400; dirty = true; }
          else if (r.ms >= r.dur) { r.state = 'done'; r.step = ''; dirty = true; }
        } else if (r.state === 'failed') { r.failT -= dt; busy++; if (r.failT <= 0) { r.state = 'working'; dirty = true; } }
        else if (r.state === 'needs' || r.state === 'queued') busy++;
      }
      if (ph === 'delegating' && m.t > 1800) next('waiting');
      if (!busy && m.t > 1800) next('reviewing');
    } else if (ph === 'reviewing' && m.t > 2600) next('merging');
    else if (ph === 'merging' && m.t > 1600) { next('done'); m.out = 'merged'; }
  }
  function archive(m, outcome) {
    S.missions = S.missions.filter(x => x !== m);
    S.queue = S.queue.filter(q => q.mission !== m.id);
    S.history = [{ id: 'h' + m.id, title: m.title, outcome, agents: m.recs.length, cost: +m.cost.toFixed(2), at: Date.now(), detail: outcome === 'merged' ? `Merged #${400 + S.seq}` : outcome === 'stopped' ? 'Stopped by you' : undefined }, ...S.history];
    dirty = true;
  }
  function captain() {
    const ms = S.missions, f = p => ms.find(m => m.phase === p && !m.paused), w = ms.reduce((n, m) => n + m.recs.filter(r => r.state === 'working').length, 0);
    let s = 'idle', line = ms.length ? 'All quiet. Tell me what you need next.' : 'Nothing running. Tell me what you need.', m;
    if (S.spent >= S.cap) { s = 'paused'; line = `Paused every swarm at the $${S.cap} cap. Raise it to go on.`; }
    else if (S.queue.length) { const q = S.queue[0]; s = 'asking'; line = `${q.from.id} asks: ${q.title}`; }
    else if ((m = f('thinking'))) { s = 'thinking'; line = `Reading the brief: ${m.title}`; }
    else if ((m = f('planning'))) { const t = [...new Set(m.recs.map(r => r.type))]; s = 'planning'; line = `${m.recs.length} agents in ${t.length} lanes: ${t.join(', ')}`; }
    else if ((m = f('delegating'))) { s = 'delegating'; line = `Starting ${m.recs.length} agents: ${m.title}`; }
    else if ((m = f('reviewing'))) { s = 'reviewing'; line = `${m.recs.length} diffs to check before the merge`; }
    else if ((m = f('merging'))) { s = 'merging'; line = `Into main: ${m.title}`; }
    else if (w) { s = 'waiting'; const sw = ms.filter(x => x.phase === 'waiting').length; line = `${w} agent${w === 1 ? '' : 's'} working across ${sw} swarm${sw === 1 ? '' : 's'}`; }
    else if ((m = f('done'))) { s = 'done'; line = `Shipped: ${m.title}, ${m.recs.length} agents, $${m.cost.toFixed(2)}`; }
    if (s + line !== S.cap0) { S.cap0 = s + line; if (S.capS !== s) S.since = Date.now(); S.capS = s; }
    return { name: o.name || 'Captain', state: s, line, since: S.since };
  }
  function build() {
    const missions = S.missions.map(m => {
      const agents = m.recs.map(agentObj);
      const same = m.obj && m.obj.state === m.phase && m.obj.paused === m.paused && m.obj.agents.length === agents.length && m.obj.agents.every((a, i) => a === agents[i]) && Math.abs(m.obj.cost - m.cost) < .01;
      if (!same) m.obj = { id: m.id, title: m.title, state: m.phase, paused: m.paused, cost: +m.cost.toFixed(2), agents };
      return m.obj;
    });
    snap = { captain: captain(), missions, queue: S.queue, history: S.history, budget: { spent: +S.spent.toFixed(2), cap: S.cap }, autonomy: S.autonomy, roster: S.roster };
  }
  function step(dt) {
    S.t += dt;
    if (S.spent < S.cap) for (const m of S.missions.slice()) {
      stepMission(m, dt);
      if (m.phase === 'done' && m.t > 3200) archive(m, m.out || 'merged');
    }
    if (o.autoAnswer) for (const q of S.queue) if (S.t - q.t0 > o.autoAnswer) { api.resolve(q, q.options ? q.options[0] : q.kind === 'conflict' ? 'a' : 'approve'); break; }
    while (S.missions.length < keep) S.missions.push(mission(S.seq % (story ? POOL.length : 99)));
    if (S.t - last >= 100 || dirty) { last = S.t; dirty = false; build(); subs.forEach(f => f(snap)); }
  }
  // history: past missions
  const H = [['Rate limiter for uploads', 'merged', 9], ['Docs search', 'shipped', 6], ['Rewrite the parser in Rust', 'stopped', 12], ['Upgrade to React 19', 'failed', 18], ['Dark mode for the dashboard', 'merged', 7], ['SOC 2 evidence export', 'merged', 5], ['Remove the jQuery shim', 'merged', 4], ['Onboarding checklist', 'shipped', 8], ['Cache the OG images', 'merged', 3], ['Retry failed webhooks', 'failed', 6], ['Slack alerts for deploys', 'shipped', 4], ['Bulk invite from CSV', 'merged', 9]];
  const n0 = o.history ?? 36;
  for (let i = 0; i < n0; i++) { const x = H[i % H.length]; S.history.push({ id: 'p' + i, title: i < H.length ? x[0] : `${x[0]} (${Math.floor(i / H.length) + 1})`, outcome: x[1], agents: x[2] + (i % 5), cost: +(x[2] * .71 + i * .13).toFixed(2), at: Date.now() - (i * 5.3 + 1.2) * 3600e3, detail: x[1] === 'merged' ? `Merged #${388 - i}` : x[1] === 'failed' ? 'Failed: tests' : x[1] === 'stopped' ? 'Stopped by you' : undefined }); }
  const ages = o.ages || [16000, 7000, 0];
  for (let i = 0; i < keep; i++) S.missions.push(mission(story ? i % POOL.length : i, ages[i] ?? rand() * 30000));
  build();

  const api = {
    get: () => snap,
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    step,
    start() { if (raf) return; prevT = performance.now(); const tick = now => { step(Math.min(100, now - prevT) * speed); prevT = now; raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    get running() { return !!raf; },
    setSpeed(v) { speed = v; },
    resolve(q, answer) {
      S.queue = S.queue.filter(x => x.id !== q.id);
      for (const m of S.missions) for (const r of m.recs) if (r.id === q.agent && r.state === 'needs') { if (answer === 'deny') { r.state = 'done'; r.step = ''; } else { r.state = 'working'; r.step = STEPS[r.type][Math.min(STEPS[r.type].length - 1, 2)]; } }
      dirty = true; step(0);
    },
    action(id, a) {
      for (const m of S.missions.slice()) if (id === '*' || m.id === id) {
        if (a === 'pause') m.paused = true; else if (a === 'resume') m.paused = false;
        else if (a === 'stop') archive(m, 'stopped');
        else if (a === 'add') { const t = m.recs.map(r => r.type); for (let k = 0; k < 4; k++) { const ty = t[k % t.length]; m.recs.push({ id: name(ty), type: ty, state: 'queued', step: '', ms: 0, delay: m.t + 300 + k * 250, dur: 8000 + rand() * 9000, need: 0, fail: 0, obj: null }); } if (m.phase === 'reviewing') { m.phase = 'waiting'; } }
      }
      dirty = true; step(0);
    },
    setAutonomy(a) { S.autonomy = a; if (a !== 'ask') { for (const q of S.queue.slice()) if (a === 'full' || q.kind === 'question') api.resolve(q, q.options ? q.options[0] : 'approve'); } dirty = true; step(0); },
    setCap(v) { S.cap = v; dirty = true; step(0); },
    setRoster(r) { S.roster = r; dirty = true; step(0); },
    // force one working agent (of a type, in a mission) to stop and ask you: for scripted demos
    ask(type, missionId) { for (const m of S.missions) if (!missionId || m.id === missionId) { const r = m.recs.find(x => x.state === 'working' && (!type || x.type === type)); if (r) { const a0 = S.autonomy; S.autonomy = 'ask'; ask(m, r); S.autonomy = a0; dirty = true; step(0); return; } } },
    advance(ms, dt = 100) { for (let k = 0; k < ms; k += dt) step(dt); },
    // a new mission from a brief, as a composer sends it: it goes to the top and starts thinking. Returns its id.
    addMission(title, mo = {}) {
      const kw = String(title).toLowerCase(), base = ['research', 'build', 'build', 'tests', 'review'];
      for (const [re, t] of [[/test|flak/, 'tests'], [/secur|cve|auth|key/, 'security'], [/doc|guide|changelog/, 'docs'], [/design|page|ui|empty/, 'design'], [/ship|deploy|launch/, 'ship']]) if (re.test(kw)) base.push(t);
      // the brief picks the lanes; types, when given, only limits which kinds may run
      let pool = base.filter(t => S.roster.includes(t) && (!mo.types || !mo.types.length || mo.types.includes(t))); if (!pool.length) pool = (mo.types && mo.types.length ? mo.types : TYPES).slice();
      const n = Math.max(1, mo.size || 12);
      const m = { id: 'm' + ++S.seq, title: String(title).replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase()).replace(/[.!]$/, ''), phase: 'thinking', t: 0, cost: 0, paused: false, recs: [], out: null, v: 0, agents: [] };
      m.recs = Array.from({ length: n }, (_, k) => { const t = pool[k % pool.length]; return { id: name(t), type: t, state: 'queued', step: '', ms: 0, delay: k * (1600 / n) + rand() * 160, dur: (mo.dur || 9000) + rand() * (mo.spread ?? 12000), need: 0, fail: rand() < .06 ? .3 + rand() * .4 : 0, failT: 0, obj: null }; });
      S.missions = [m, ...S.missions]; dirty = true; step(0);
      return m.id;
    },
  };
  return api;
}

/* Every state as a fixture: a plain snapshot you can pass straight to <CaptainSidebar {...fixture} /> */
export const FIXTURES = ['live', 'thinking', 'planning', 'delegating', 'waiting', 'asking', 'reviewing', 'merging', 'done', 'idle', 'empty', 'paused', 'offline', 'over budget', 'busy queue', 'swarm of 1,000'];
export function fixture(name) {
  if (name === 'swarm of 1,000') { const s = createSim({ seed: 3, missions: 50, agents: 20, story: false, cap: 5000, spent: 812.4, ask: .006 }); s.advance(20000, 200); return s.get(); }
  const s = createSim({ seed: 7 }); s.advance(4000);
  const g = s.get(), c = g.captain;
  const L = {
    thinking: 'Reading the brief and three incident reports', planning: 'Splitting passkeys into six lanes: schema, API, UI, tests, docs, review',
    delegating: 'Starting 14 agents across three missions', waiting: 'Watching 3 swarms, 11 agents working', asking: 'tests-02 asks: Keep the old session cookie for 7 days?',
    reviewing: 'Reviewing 9 diffs before the merge', merging: 'Merging passkeys into main', done: 'Shipped passkeys, 14 agents, $12.40', idle: 'All quiet. Tell me what you need next.',
  };
  if (L[name]) return { ...g, captain: { ...c, state: name, line: L[name], since: Date.now() - 14000 } };
  if (name === 'empty') return { captain: { state: 'idle', line: 'Nothing running. Tell me what you need.' }, missions: [], queue: [], history: [], budget: { spent: 0, cap: 50 }, autonomy: 'ask' };
  if (name === 'paused') return { ...g, missions: g.missions.map(m => ({ ...m, paused: true })), captain: { ...c, state: 'paused', line: 'You paused every swarm. Resume when you are ready.' } };
  if (name === 'offline') return { ...g, captain: { ...c, state: 'offline', line: 'Lost the connection to the Captain. Retrying in 5 s.' } };
  if (name === 'over budget') return { ...g, budget: { spent: 50.12, cap: 50 }, missions: g.missions.map(m => ({ ...m, paused: true })), captain: { ...c, state: 'paused', line: 'Paused every swarm at the $50 cap. Raise it to go on.' } };
  if (name === 'busy queue') {
    const m = g.missions, a = (i, j) => m[i % m.length].agents[j % m[i % m.length].agents.length] || { id: 'build-01', type: 'build' };
    const q = [
      { id: 'b1', kind: 'question', title: 'Keep the old session cookie for 7 days?', options: ['Keep 7 days', 'Drop it now'], mission: m[0]?.id, from: { id: 'tests-02', type: 'tests' }, at: Date.now() - 4e4 },
      { id: 'b2', kind: 'approval', title: 'Deploy the pricing page to staging?', mission: m[1]?.id, from: { id: 'ship-01', type: 'ship' }, at: Date.now() - 9e4 },
      { id: 'b3', kind: 'conflict', title: 'Both changed lib/boot.ts', mission: m[0]?.id, from: { id: a(0, 1).id, type: a(0, 1).type }, vs: { id: 'review-01', type: 'review' }, at: Date.now() - 2e5 },
      { id: 'b4', kind: 'approval', title: 'Rotate the leaked test key now?', mission: m[0]?.id, from: { id: 'security-01', type: 'security' }, at: Date.now() - 4e5 },
      { id: 'b5', kind: 'question', title: 'Illustrations or plain type for the empty states?', options: ['Illustrations', 'Plain type'], from: { id: 'design-01', type: 'design' }, at: Date.now() - 9e5 },
    ];
    return { ...g, queue: q, captain: { ...c, state: 'asking', line: 'tests-02 asks: Keep the old session cookie for 7 days?' } };
  }
  return g;
}
