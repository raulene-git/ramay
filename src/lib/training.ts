import { BY_ID, EXERCISES, MUSCLES, type Exercise, type Kit, type Muscle } from '../data/exercises';
import { dayKey, shiftDay, uid } from './nutrition';

/** Everything about workouts: routines, sessions, what to lift next, and reading typed sets. No screens here, so it can be tested. */
export interface SetLog { kg: number | null; reps: number | null; done: boolean }
/** ex is an id from exercises.ts, or "my:Name" for one the person made up. */
export interface Move { ex: string; sets: number; lo: number; hi: number; /** weight for the very first session */ kg?: number; /** their own words, such as "20 to 24kg each" */ note?: string }
/** day fixes a workout to a weekday, 0 is Sunday. own means they wrote it, so its sets are never cut back. */
export interface Routine { id: string; name: string; moves: Move[]; day?: number; own?: boolean }
export interface Lift extends Omit<Move, 'sets'> { sets: SetLog[] }
export interface Session { id: string; date: string; name: string; routineId?: string; start: number; end?: number; lifts: Lift[] }
export type Level = 'new' | 'back' | 'steady';
export interface TrainSetup { /** 0 is Sunday */ days: number[]; kit: Kit; level: Level; mins: number; /** muscle to gain */ gainKg: number; start: string; /** chose to put upper body first, so light leg work isn't flagged */ upper?: boolean }
export interface Tastes { easy: boolean; fussyVeg: boolean }
export interface ChatLine { id: string; me: boolean; text: string }
export interface Training { setup: TrainSetup | null; routines: Routine[]; sessions: Session[]; active: Session | null; notes: string[]; tastes: Tastes; chat: ChatLine[] }
export const emptyTraining = (): Training => ({ setup: null, routines: [], sessions: [], active: null, notes: [], tastes: { easy: false, fussyVeg: false }, chat: [] });

export const LEVELS: Record<Level, { label: string; hint: string }> = {
  back: { label: "Getting back what I had", hint: "You've carried more muscle before. It comes back faster than it was built" },
  new: { label: 'New to lifting', hint: 'Less than about six months of regular training' },
  steady: { label: 'Already training regularly', hint: 'A year or more without long breaks' },
};
export const KITS: Record<Kit, { label: string; hint: string }> = {
  gym: { label: 'A gym', hint: 'Bars, cables and machines' }, dumbbells: { label: 'Dumbbells and a bench', hint: 'At home' }, home: { label: 'Just my bodyweight', hint: 'Plus a rucksack and a step' },
};

/* ---------- names ---------- */
const FULL: Record<string, string> = { ups: 'up', db: 'dumbbell', bb: 'barbell', dumbell: 'dumbbell', pullups: 'pull up', chinups: 'chin up', pushups: 'press up', pushup: 'press up', push: 'press', pullup: 'pull up', chinup: 'chin up', tri: 'tricep', triceps: 'tricep', biceps: 'bicep', lats: 'lat', flye: 'fly', flyes: 'fly', flies: 'fly', delts: 'delt' };
const toWords = (s: string) => s.toLowerCase().replace(/[^a-z ]+/g, ' ').split(' ').filter(Boolean).flatMap(w => (FULL[w] ?? w).split(' ')).map(w => (/(ch|sh|ss)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
const NAMES = EXERCISES.flatMap(x => [x.name, ...x.aka].map(n => ({ x, w: toWords(n) })));
/** The exercise someone most likely means, or null. */
export function findExercise(text: string): Exercise | null {
  const q = toWords(text); if (!q.length) return null;
  let best: Exercise | null = null, top = 0;
  for (const { x, w } of NAMES) {
    const score = w.length === q.length && w.every(a => q.includes(a)) ? 100 : w.every(a => q.includes(a)) ? 40 + w.length : q.every(a => w.includes(a)) ? 30 - (w.length - q.length) : 0;
    if (score > top) { top = score; best = x; }
  }
  return best;
}
export const exName = (id: string) => BY_ID[id]?.name ?? id.replace(/^my:/, '');
const tidy = (s: string) => { const c = s.replace(/[^\p{L}\p{N} '()/-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); return c ? c[0].toUpperCase() + c.slice(1) : ''; };
const exId = (name: string) => findExercise(name)?.id ?? (tidy(name) ? 'my:' + tidy(name) : null);
export const moveFor = (id: string, sets = 3): Move => ({ ex: id, sets, lo: BY_ID[id]?.lo ?? 8, hi: BY_ID[id]?.hi ?? 12 });
export const setText = (s: { kg: number | null; reps: number | null }) => `${s.kg ? `${+s.kg.toFixed(2)}kg × ` : ''}${s.reps ?? 0}`;
export function setsText(sets: { kg: number | null; reps: number | null }[]): string {
  const same = sets.length > 0 && sets.every(s => s.kg === sets[0].kg);
  return same ? `${sets[0].kg ? `${+sets[0].kg.toFixed(2)}kg × ` : ''}${sets.map(s => s.reps ?? 0).join(', ')}` : sets.map(setText).join(', ');
}

/* ---------- the plan ---------- */
type Slot = keyof typeof PICK;
/** For each job in a workout, the exercise to use with a gym, dumbbells or nothing. */
const PICK = {
  press: ['bench', 'db-bench', 'press-up'], incline: ['incline-db', 'incline-db', 'feet-up-press-up'], fly: ['cable-fly', 'db-bench', 'press-up'],
  row: ['cable-row', 'db-row', 'bag-row'], row2: ['chest-row', 'db-row', 'bag-row'], pull: ['lat-pulldown', 'db-row', 'pull-up'],
  overhead: ['db-press', 'db-press', 'pike'], side: ['lateral-raise', 'lateral-raise', 'bottle-raise'], rear: ['face-pull', 'rear-fly', 'bottle-raise'],
  curl: ['curl', 'curl', 'bag-curl'], curl2: ['hammer', 'hammer', 'bag-curl'], tri: ['pushdown', 'overhead-tri', 'close-press-up'], tri2: ['overhead-tri', 'overhead-tri', 'close-press-up'],
  squat: ['squat', 'goblet', 'split-squat'], quad: ['leg-press', 'split-squat', 'step-up'], hinge: ['rdl', 'db-rdl', 'slide-curl'], ham: ['leg-curl', 'db-rdl', 'one-leg-thrust'], glute: ['hip-thrust', 'one-leg-thrust', 'one-leg-thrust'],
  calf: ['calf-machine', 'calf', 'calf'], core: ['cable-crunch', 'dead-bug', 'dead-bug'],
} as const;
/** Most important first, because short sessions drop from the end. Numbers are sets. */
const SPLITS: Record<number, [string, string][]> = {
  2: [['Full body A', 'squat3 press4 row4 hinge3 side3 curl3 tri3 core2'], ['Full body B', 'hinge3 incline4 pull4 quad3 side3 tri3 curl3 calf3']],
  3: [['Full body A', 'squat3 press4 row4 side3 curl3 ham3 core2'], ['Full body B', 'hinge4 incline3 pull4 overhead3 tri3 calf3 curl2'], ['Full body C', 'quad3 press3 row23 side3 curl23 tri3 ham2']],
  4: [['Upper A', 'press4 row4 incline3 pull3 side3 curl3 tri3'], ['Lower A', 'squat4 hinge3 quad3 ham3 calf3 core3'], ['Upper B', 'incline4 pull4 overhead3 row23 side3 curl23 tri23'], ['Lower B', 'hinge4 quad4 glute3 ham3 calf3 core3']],
  5: [['Push', 'press4 incline3 overhead3 side3 tri3 fly2'], ['Pull', 'pull4 row4 rear3 curl3 curl22'], ['Legs', 'squat4 hinge3 quad3 ham3 calf3 core2'], ['Upper', 'incline4 row24 side4 curl3 tri23 pull2'], ['Lower', 'hinge3 quad4 glute3 ham3 calf3 core3']],
};
const SLOT_AT = /^([a-z]+2?)(\d)$/;
export function buildRoutines(s: Pick<TrainSetup, 'days' | 'kit' | 'mins'>): Routine[] {
  const n = Math.min(5, Math.max(2, s.days.length)), col = { gym: 0, dumbbells: 1, home: 2 }[s.kit], room = s.mins <= 45 ? 5 : s.mins <= 60 ? 7 : 8;
  return SPLITS[n].map(([name, plan]) => {
    const moves: Move[] = [];
    for (const word of plan.split(' ')) {
      const m = SLOT_AT.exec(word)!, id = PICK[m[1] as Slot][col], twin = moves.find(x => x.ex === id);
      if (twin) twin.sets = Math.min(5, twin.sets + 1); else moves.push(moveFor(id, Number(m[2])));
    }
    return { id: uid(), name, moves: moves.slice(0, room) };
  });
}
/** Hard sets a week for each muscle. Helping muscles count as half a set. */
export function weeklySets(routines: Routine[], daysAWeek = routines.length): Record<Muscle, number> {
  const out = Object.fromEntries(MUSCLES.map(m => [m, 0])) as Record<Muscle, number>, rounds = routines.length ? daysAWeek / routines.length : 0;
  for (const r of routines) for (const m of r.moves) { const x = BY_ID[m.ex]; if (!x) continue; out[x.main] += m.sets * rounds; x.also.forEach(a => { out[a] += (m.sets * rounds) / 2; }); }
  return out;
}
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const weekday = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
/** Workouts tied to a weekday come up on it. Otherwise routines take turns. The date is the next training day that hasn't been used yet. */
export function nextUp(t: Training, today = dayKey()): { routine: Routine; date: string } | null {
  if (!t.routines.length) return null;
  if (t.routines.some(r => r.day != null)) for (let i = t.sessions.some(s => s.date === today) ? 1 : 0; i < 9; i++) { const date = shiftDay(today, i), routine = t.routines.find(r => r.day === weekday(date)); if (routine) return { routine, date }; }
  const last = t.sessions.find(s => t.routines.some(r => r.id === s.routineId)), at = last ? t.routines.findIndex(r => r.id === last.routineId) + 1 : 0, routine = t.routines[at % t.routines.length];
  const doneToday = t.sessions.some(s => s.date === today), days = t.setup?.days ?? [];
  if (!days.length) return { routine, date: doneToday ? shiftDay(today, 1) : today };
  for (let i = doneToday ? 1 : 0; i < 9; i++) { const d = shiftDay(today, i), [y, m, x] = d.split('-').map(Number); if (days.includes(new Date(y, m - 1, x).getDay())) return { routine, date: d }; }
  return { routine, date: today };
}

/* ---------- what to lift ---------- */
const doneSets = (l: Lift) => l.sets.filter(s => s.done && s.reps);
export const history = (ex: string, sessions: Session[]) => sessions.flatMap(s => { const l = s.lifts.filter(x => x.ex === ex).flatMap(doneSets); return l.length ? [{ date: s.date, sets: l }] : []; });
/** On this one the kilos are help, so progress means fewer of them. */
const HELP = 'assisted-pull-up';
/** Estimated one-rep best (Epley). Bodyweight moves are judged on reps. */
export const strength = (s: { kg: number | null; reps: number | null }) => (s.kg ? s.kg * (1 + Math.min(s.reps ?? 0, 15) / 30) : (s.reps ?? 0));
export const bestOf = (sets: { kg: number | null; reps: number | null }[]) => sets.reduce((b, s) => Math.max(b, strength(s)), 0);
const LEGS: Muscle[] = ['quads', 'hamstrings', 'glutes'];
export const stepFor = (ex: string) => { const x = BY_ID[ex]; return !x ? 2.5 : x.load === 'dumbbell' ? 2 : LEGS.includes(x.main) && x.load !== 'body' ? 5 : 2.5; };

/** Reach the top of the rep range on every set, then add weight and start again from the bottom. */
export function suggest(m: Pick<Move, 'ex' | 'lo' | 'hi' | 'kg' | 'note'>, sessions: Session[]): { kg: number | null; reps: number; why: string } {
  const h = history(m.ex, sessions), last = h[0]; if (!last) return m.kg || m.note ? { kg: m.kg ?? null, reps: m.lo, why: `Starting point: ${m.note || `${m.kg}kg`}. Stop with about 2 reps left.` } : { kg: null, reps: m.lo, why: 'First time. Pick a weight you could lift about three more times than asked.' };
  const kg = last.sets.reduce<number | null>((t, s) => (s.kg != null && (t == null || s.kg > t) ? s.kg : t), null), at = last.sets.filter(s => s.kg === kg), low = Math.min(...at.map(s => s.reps!));
  if (m.ex === HELP && kg) return low >= m.hi ? { kg: Math.max(0, kg - 5), reps: m.lo, why: 'Top of the range, so take 5kg less help.' } : { kg, reps: Math.min(m.hi, low + 1), why: 'Same help, one more rep than last time.' };
  if (low >= m.hi && at.length >= 2) return kg ? { kg: kg + stepFor(m.ex), reps: m.lo, why: `You got every set to ${m.hi}, so go up ${stepFor(m.ex)}kg.` } : { kg: null, reps: low + 1, why: 'Top of the range. Add a rep, or hold some weight.' };
  const before = h[1] ? h[1].sets.filter(s => s.kg === kg) : [];
  if (kg && low < m.lo && before.length && Math.min(...before.map(s => s.reps!)) < m.lo) return { kg: Math.round((kg * 0.9) / 0.5) * 0.5, reps: m.lo, why: 'Two sessions short of the range. Drop 10% and build back up.' };
  return { kg, reps: Math.min(m.hi, low + 1), why: kg ? 'Same weight, one more rep than last time.' : 'One more rep than last time.' };
}
/** No better than three sessions earlier. */
export const stalled = (ex: string, sessions: Session[]) => { if (ex === HELP) return false; const h = history(ex, sessions); return h.length >= 4 && Math.max(...h.slice(0, 3).map(x => bestOf(x.sets))) <= bestOf(h[3].sets) * 1.001; };
/** The first fortnight has one set fewer, unless already training, because soreness is what stops most people. */
export const easingIn = (t: Training, today = dayKey()) => !!t.setup && !t.routines.every(r => r.own) && t.setup.level !== 'steady' && today < shiftDay(t.setup.start, 14);

export function startSession(t: Training, r: Routine | null, today = dayKey()): Session {
  const ease = easingIn(t, today) && !r?.own ? 1 : 0;
  return { id: uid(), date: today, name: r?.name ?? 'Workout', ...(r ? { routineId: r.id } : {}), start: Date.now(), lifts: (r?.moves ?? []).map(m => newLift(m, t.sessions, ease)) };
}
export function newLift(m: Move, sessions: Session[], ease = 0): Lift {
  const s = suggest(m, sessions), sets = Math.max(Math.min(2, m.sets), m.sets - ease);
  return { ex: m.ex, lo: m.lo, hi: m.hi, ...(m.kg ? { kg: m.kg } : {}), ...(m.note ? { note: m.note } : {}), sets: Array.from({ length: sets }, () => ({ kg: s.kg, reps: s.reps, done: false })) };
}
/** Gives the sets still to do the weight just used, unless they already have one. */
export const carry = (sets: SetLog[], kg: number | null): SetLog[] => sets.map(s => (!s.done && s.kg == null ? { ...s, kg } : s));
/** Puts typed sets into a session: fills the next empty rows first, then adds rows, then adds the exercise. */
export function logInto(s: Session, ex: string, sets: { kg: number | null; reps: number }[], sessions: Session[]): Session {
  const lifts = s.lifts.map(l => ({ ...l, sets: [...l.sets] })); let l = lifts.find(x => x.ex === ex);
  if (!l) { l = newLift(moveFor(ex, 1), sessions); l.sets = []; lifts.push(l); }
  for (const x of sets) {
    const i = l.sets.findIndex(y => !y.done), kg = x.kg ?? (i >= 0 ? l.sets[i].kg : l.sets.length ? l.sets[l.sets.length - 1].kg : null), row = { kg, reps: x.reps, done: true };
    if (i >= 0) l.sets[i] = row; else l.sets.push(row);
    l.sets = carry(l.sets, kg);
  }
  return { ...s, lifts };
}
/** Only what was actually done is kept. */
export const finished = (s: Session, now = Date.now()): Session | null => { const lifts = s.lifts.map(l => ({ ...l, sets: doneSets(l) })).filter(l => l.sets.length); return lifts.length ? { ...s, end: now, lifts } : null; };
export const records = (s: Session, before: Session[]) => s.lifts.filter(l => { if (l.ex === HELP) return false; const h = history(l.ex, before); return h.length > 0 && bestOf(l.sets) > Math.max(...h.map(x => bestOf(x.sets))) * 1.001; }).map(l => l.ex);
export const volume = (s: Session) => s.lifts.reduce((t, l) => t + l.sets.reduce((a, x) => a + (x.done && l.ex !== HELP ? (x.kg ?? 0) * (x.reps ?? 0) : 0), 0), 0);
export const restFor = (ex: string) => { const x = BY_ID[ex]; return x && x.also.length ? 120 : 75; };

/* ---------- reading what someone types ---------- */
const FILLER = /\b(i|did|just|done|today|then|my|on|got|managed|finished|logged|log|and|a|the|was|were|each|per|side|hand|weight|bodyweight|body)\b/g;
export interface Typed { ex: string | null; sets: { kg: number | null; reps: number }[] }
/** "bench 60kg 8, 8, 7", "squat 100 5x5", "3 sets of 12 curls at 14kg", "60x8, 60x7", "pull ups 10 9 8". */
export function parseSets(text: string, current?: string): Typed | null {
  if (text.length > 120 || /[?]/.test(text) || !/\d/.test(text)) return null;
  let s = ' ' + text.toLowerCase().replace(/[×*]/g, 'x').replace(/(\d),(\d{3})\b/g, '$1$2') + ' ';
  s = s.replace(/(\d)\s*(kgs|kilos?|kg)\b/g, '$1kg ').replace(/(\d)\s*(lbs?|pounds?)\b/g, '$1lb ').replace(/(\d)\s*sets?\s*(of|x)?\s*(?=\d)/g, '$1x').replace(/\breps?\b/g, ' ').replace(/(\d(?:kg|lb)?)\s*(?:for|x)\s*(?=\d)/g, '$1x').replace(FILLER, ' ');
  const names = s.replace(/\d+(?:\.\d+)?(?:kg|lb)?/g, ' ').replace(/\b(x|at|with|of|sets?|for|kg|lb)\b|@/g, ' ').replace(/[^a-z' -]+/g, ' ').trim();
  const hit = names ? findExercise(names) : null; if (names && !hit) return null;
  const ex = hit?.id ?? current ?? null, bodyOnly = !!ex && BY_ID[ex]?.load === 'body';
  const nums = (s.match(/\d+(?:\.\d+)?(?:kg|lb)?(?:x\d+(?:\.\d+)?(?:kg|lb)?)*/g) ?? []).map(t => t.split('x').map(p => ({ v: parseFloat(p), u: /kg|lb/.exec(p)?.[0] })));
  if (!nums.length) return null;
  const kgOf = (p: { v: number; u?: string }) => (p.u === 'lb' ? Math.round(p.v * 0.45359 * 2) / 2 : p.v), ok = (r: number) => Number.isInteger(r) && r >= 1 && r <= 100;
  const out: Typed['sets'] = []; let kg: number | null = null;
  const loose = nums.filter(p => p.length === 1), pairs = nums.filter(p => p.length > 1), unit = loose.find(p => p[0].u);
  const isGrid = (p: (typeof nums)[number]) => p.length === 2 && !p[0].u && !p[1].u && p[0].v <= 10 && Number.isInteger(p[0].v);
  if (pairs.length === 1 && loose.length <= 1 && (isGrid(pairs[0]) || pairs[0].length === 3)) {          // sets x reps, with the weight before, after or as a third number
    const [a, b, c] = pairs[0]; kg = c ? kgOf(c) : loose[0] ? kgOf(loose[0][0]) : null;
    if (a.v > 10 || !ok(b.v)) return null; for (let i = 0; i < a.v; i++) out.push({ kg, reps: b.v });
  } else if (pairs.length) {                                                                              // weight x reps, and any loose numbers after are more reps
    for (const p of nums) { if (p.length === 1) { if (p[0].u) { kg = kgOf(p[0]); continue; } if (!ok(p[0].v)) return null; out.push({ kg, reps: p[0].v }); } else { kg = kgOf(p[0]); if (!ok(p[1].v)) return null; out.push({ kg, reps: p[1].v }); } }
  } else if (unit) { kg = kgOf(unit[0]); for (const p of loose) if (p !== unit) { if (!ok(p[0].v)) return null; out.push({ kg, reps: p[0].v }); } }
  else { const [first, ...rest] = loose.map(p => p[0].v), weighted = !bodyOnly && rest.length > 0; for (const r of weighted ? rest : [first, ...rest]) { if (!ok(r)) return null; out.push({ kg: weighted ? first : null, reps: r }); } }
  return out.length && out.length <= 12 && out.every(x => x.kg == null || (x.kg >= 0 && x.kg <= 600)) ? { ex, sets: out } : null;
}

/** A routine written out: "Push: bench 3x8-10, shoulder press 3x10" with one line per day, or a heading with exercises under it. */
export function parseRoutine(text: string): Routine[] {
  const out: Routine[] = []; let cur: Routine | null = null, real = 0;
  for (const raw of text.slice(0, 6000).split(/\n/)) {
    const line = raw.replace(/[*_#`]/g, '').replace(/^\s*(?:[-•]|\d+[.)])\s+/, '').trim(); if (!line) continue;
    const colon = /^([^:\d]{2,30}|day \d[^:]{0,24})\s*:\s*(.*)$/i.exec(line), isHead = !colon && !/\d/.test(line) && line.length <= 30 && !findExercise(line);
    if (colon || isHead) { const head = tidy(colon ? colon[1] : line), day = DAYS.findIndex(d => new RegExp(`^${d.slice(0, 3)}(${d.slice(3)})?\\b`, 'i').test(head)), rest = day < 0 ? head : tidy(head.replace(/^\w+/, '')); cur = { id: uid(), name: rest || head || 'Workout', moves: [], own: true, ...(day < 0 ? {} : { day }) }; out.push(cur); }
    if (!cur || isHead) continue;
    for (const part of (colon ? colon[2] : line).split(/[,;]|\bthen\b|\band\b/i)) {
      const m = /^(.*?)[\s:]*(\d{1,2})\s*(?:x|×|sets?\s*(?:of|x)?)\s*(\d{1,3})(?:\s*(?:-|–|to)\s*(\d{1,3}))?/i.exec(part.trim()), name = (m ? m[1] : part).trim(); if (!name) continue;
      if (!m && name.length > 40) continue;
      const known = findExercise(name), id = m ? exId(name) : known?.id; if (!id) continue;
      const tail = m ? part.trim().slice(m.index + m[0].length).trim().replace(/[^\p{L}\p{N} .,()/–-]/gu, '').replace(/(\d)\s*[–-]\s*(\d)/g, '$1 to $2').replace(/^[ ,.–-]+/, '').slice(0, 40) : '', kg = /(\d+(?:\.\d+)?)(?: to \d+(?:\.\d+)?)?\s*kg/i.exec(tail);
      if (m || known) real++;
      const sets = m ? Number(m[2]) : 3, lo = m ? Number(m[3]) : known!.lo, hi = m ? Number(m[4] ?? m[3]) : known!.hi;
      if (sets < 1 || sets > 10 || lo < 1 || hi > 100) continue;
      if (cur.moves.length < 14) cur.moves.push({ ex: id, sets, lo: Math.min(lo, hi), hi: m && !m[4] ? lo + 2 : Math.max(lo, hi), ...(kg && Number(kg[1]) <= 600 ? { kg: Number(kg[1]) } : {}), ...(tail ? { note: tail } : {}) });
    }
  }
  const days = out.filter(r => r.moves.length).slice(0, 7); return real >= 2 ? days : [];
}
export const routineText = (r: Routine) => `${r.day != null && r.name !== DAYS[r.day] ? DAYS[r.day] + ' ' : ''}${r.name}: ${r.moves.map(m => `${exName(m.ex)} ${m.sets}x${m.lo}-${m.hi}`).join(', ')}`;
/** Saves new routines, and moves the training days to match when the routines name them. */
export const withRoutines = (t: Training, routines: Routine[]): Partial<Training> => { const days = [...new Set(routines.flatMap(r => (r.day != null ? [r.day] : [])))].sort(); return { routines, setup: t.setup, ...(t.setup && days.length ? { setup: { ...t.setup, days } } : {}) }; };
