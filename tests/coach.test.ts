import { describe, expect, it } from 'vitest';
import { DELIVERIES } from '../src/data/delivered';
import { deliver } from '../src/lib/deliver';
import { readBackup } from '../src/lib/backup';
import { brief, coachCheck, coached, glance, mealIdeas, reply, review, supplements, timeline } from '../src/lib/coach';
import { fromPack, toPack } from '../src/lib/code';
import { LOCAL_FOODS } from '../src/lib/foods';
import { shiftDay, targetsFor, maxProtein } from '../src/lib/nutrition';
import { buildRoutines, emptyTraining, findExercise, finished, logInto, nextUp, parseRoutine, parseSets, records, startSession, suggest, weeklySets, withRoutines, type Session, type Training } from '../src/lib/training';
import type { Body, DayLog, Diet, Food } from '../src/lib/types';
import { RECIPE_BY_ID, buildShop, dayNutrients, planWeek, proteinCheck, recipeNutrients, type PlanRequest } from '../src/lib/planner';

const today = '2026-12-28', body: Body = { sex: 'male', age: 23, heightCm: 180, weightKg: 72, activity: 'moderate', goal: 'bulk', pace: 'gentle' }, diet: Diet = { style: 'everything', avoid: ['fish'], loved: [], never: [] };
const food = (kcal: number, protein: number, name = 'Meal'): Food => ({ id: 'my:' + name, name, src: 'custom', basis: 'portion', servings: [], n: { kcal, protein, carbs: 0, sugars: 0, fat: 0, sat: 0, fibre: 25, salt: 3, calcium: null, iron: null, vitC: null, vitD: null } });
const dayOf = (f: Food): DayLog => ({ breakfast: [{ id: 'a', food: f, amt: 1 }], lunch: [], dinner: [], snacks: [], water: 0 });
const diaryOf = (f: Food, n = 7) => Object.fromEntries(Array.from({ length: n }, (_, i) => [shiftDay(today, -1 - i), dayOf(f)]));
const data = (p = {}) => ({ body, diet, diary: {}, weights: [], photos: [], showNumbers: true, ...p }) as any;
const session = (date: string, ex: string, sets: [number | null, number][], routineId?: string): Session => ({ id: date + ex, date, name: 'x', routineId, start: 1, end: 2, lifts: [{ ex, lo: 6, hi: 10, sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) }] });
const setup = { days: [1, 2, 4, 5], kit: 'gym' as const, level: 'back' as const, mins: 60, gainKg: 4, start: today };
const planned = (p: Partial<Training> = {}): Training => ({ ...emptyTraining(), setup, routines: buildRoutines(setup), ...p });

describe('typed sets', () => {
  const S = (kg: number | null, ...reps: number[]) => reps.map(r => ({ kg, reps: r }));
  it.each([
    ['bench 60kg 8, 8, 7', 'bench', S(60, 8, 8, 7)], ['squat 100 5x5', 'squat', S(100, 5, 5, 5, 5, 5)], ['3 sets of 12 curls at 14kg', 'curl', S(14, 12, 12, 12)], ['bench press 3x8 @ 62.5', 'bench', S(62.5, 8, 8, 8)],
    ['pull ups 10 9 8', 'pull-up', S(null, 10, 9, 8)], ['I did lat pulldown 55kg for 10 reps', 'lat-pulldown', S(55, 10)], ['leg press 120 x 10, 10, 9', 'leg-press', S(120, 10, 10, 9)], ['db shoulder press 22kg 10,9', 'db-press', S(22, 10, 9)],
    ['ohp 40x6, 40x6, 37.5x8', 'ohp', [...S(40, 6, 6), ...S(37.5, 8)]], ['press ups 3x15', 'press-up', S(null, 15, 15, 15)], ['deadlift 225lb x 5', 'deadlift', S(102, 5)], ['lateral raises 10 kg 15 15 14', 'lateral-raise', S(10, 15, 15, 14)],
  ] as const)('%s', (q, ex, sets) => expect(parseSets(q)).toEqual({ ex, sets }));
  it('uses the current exercise when none is named', () => { expect(parseSets('60x8', 'bench')).toEqual({ ex: 'bench', sets: S(60, 8) }); expect(parseSets('60kg 8 8', 'bench')?.sets).toHaveLength(2); });
  it('leaves questions and chatter alone', () => { for (const q of ['how heavy should I bench?', 'I weigh 72kg and feel good', 'hello', 'I slept 8 hours', '']) expect(parseSets(q), q).toBeNull(); });
  it('finds exercises by everyday names', () => { for (const [q, id] of [['push ups', 'press-up'], ['RDLs', 'rdl'], ['side raises', 'lateral-raise'], ['tricep pushdowns', 'pushdown'], ['hammer curls', 'hammer'], ['chin ups', 'pull-up'], ['incline bench', 'incline-db'], ['hamstring curls', 'leg-curl'], ['bulgarians', 'split-squat'], ['squats', 'squat'], ['Cable crunches', 'cable-crunch'], ['bench presses', 'bench'], ['Dumbbell hammer curls', 'hammer'], ['Hanging knee raises', 'leg-raise'], ['pec deck', 'machine-fly']]) expect(findExercise(q)?.id, q).toBe(id); });
});

describe('routines', () => {
  it('reads one written on lines', () => {
    const r = parseRoutine('Push: bench 3x8-10, shoulder press 3x10, zorb press 2x12\nPull day: lat pulldown 3 sets of 10, cable row 3x8-12\nLegs:\n- Squat 4x5-8\n- Leg curl 3x12');
    expect(r.map(x => [x.name, x.moves.map(m => [m.ex, m.sets, m.lo, m.hi])])).toEqual([['Push', [['bench', 3, 8, 10], ['db-press', 3, 10, 12], ['my:Zorb press', 2, 12, 14]]], ['Pull day', [['lat-pulldown', 3, 10, 12], ['cable-row', 3, 8, 12]]], ['Legs', [['squat', 4, 5, 8], ['leg-curl', 3, 12, 14]]]]);
  });
  it('is not fooled by ordinary messages', () => { for (const q of ['bench 60kg 8, 8, 7', 'What should I do: rest or train?', 'Remember: I hate fish', 'how am I doing?']) expect(parseRoutine(q), q).toEqual([]); });
  it('builds plans that train every big muscle enough, for any kit', () => {
    for (const kit of ['gym', 'dumbbells', 'home'] as const) for (const n of [2, 3, 4, 5]) {
      const days = [1, 2, 3, 4, 5].slice(0, n), r = buildRoutines({ days, kit, mins: 75 }), v = weeklySets(r, n); expect(r).toHaveLength(n);
      for (const m of ['chest', 'back', 'shoulders', 'quads', 'hamstrings'] as const) expect(v[m], `${kit} ${n} ${m}`).toBeGreaterThanOrEqual(n === 2 ? 5 : 6);
      for (const x of r) expect(new Set(x.moves.map(m => m.ex)).size).toBe(x.moves.length);
    }
  });
  it('takes turns and lands on training days', () => {
    const t = planned(); expect(nextUp(t, today)).toMatchObject({ date: today, routine: { name: 'Upper A' } });
    const u = { ...t, sessions: [session(today, 'bench', [[60, 8]], t.routines[0].id)] }; expect(nextUp(u, today)).toMatchObject({ date: '2026-12-29', routine: { name: 'Lower A' } });
    expect(nextUp({ ...u, sessions: [session('2026-12-29', 'squat', [[80, 5]], t.routines[1].id)] }, '2026-12-29')?.date).toBe('2026-12-31');
  });
});

describe('progression', () => {
  const m = { ex: 'bench', lo: 6, hi: 10 };
  it('adds weight at the top of the range, a rep inside it, and backs off after two misses', () => {
    expect(suggest(m, [])).toMatchObject({ kg: null, reps: 6 });
    expect(suggest(m, [session('b', 'bench', [[60, 10], [60, 10]])])).toMatchObject({ kg: 62.5, reps: 6 });
    expect(suggest(m, [session('b', 'bench', [[60, 9], [60, 8]])])).toMatchObject({ kg: 60, reps: 9 });
    expect(suggest(m, [session('c', 'bench', [[70, 4], [70, 4]]), session('b', 'bench', [[70, 5], [70, 4]])])).toMatchObject({ kg: 63, reps: 6 });
  });
  it('fills a session, keeps only finished sets and spots a new best', () => {
    const t = planned(), s = logInto(startSession(t, t.routines[0], today), 'bench', [{ kg: 60, reps: 8 }, { kg: null, reps: 7 }], []);
    expect(s.lifts[0].sets).toHaveLength(3); expect(s.lifts[0].sets.slice(0, 2)).toEqual([{ kg: 60, reps: 8, done: true }, { kg: 60, reps: 7, done: true }].map((x, i) => (i ? { ...x, kg: s.lifts[0].sets[1].kg } : x)));
    const f = finished(s)!; expect(f.lifts).toHaveLength(1); expect(f.lifts[0].sets).toHaveLength(2); expect(finished(startSession(t, t.routines[0], today))).toBeNull();
    expect(records(f, [session('a', 'bench', [[50, 8]])])).toEqual(['bench']); expect(records(f, [session('a', 'bench', [[70, 8]])])).toEqual([]);
  });
});

describe('the coach', () => {
  const x = targetsFor(body), ids = (r: { id: string; tone: string }[], tone: string) => r.filter(i => i.tone === tone).map(i => i.id);
  it('says when there is too little to go on', () => { const r = review(data(), emptyTraining(), today); expect(ids(r, 'missing')).toEqual(expect.arrayContaining(['log', 'weigh', 'plan'])); expect(ids(r, 'fix')).toEqual([]); });
  it('names low protein, undereating and missed sessions', () => {
    const r = review(data({ diary: diaryOf(food(x.kcal - 600, 60)) }), planned({ setup: { ...setup, start: '2026-12-01' } }), today); expect(ids(r, 'fix')).toEqual(expect.arrayContaining(['protein', 'kcal', 'show-up'])); expect(r[0].tone).toBe('fix');
  });
  it('praises what works, and does not judge the first week', () => { const r = review(data({ diary: diaryOf(food(x.kcal, x.protein, 'Chicken and peas')) }), planned(), today); expect(ids(r, 'good')).toEqual(expect.arrayContaining(['protein', 'kcal'])); expect(r.some(i => i.id === 'show-up')).toBe(false); });
  it('keeps numbers out when they are hidden', () => { for (const i of review(data({ showNumbers: false, diary: diaryOf(food(x.kcal - 600, 60)) }), planned(), today)) expect(i.text).not.toMatch(/kcal|\d+g a day/); });
  it('ties supplements to the log and season', () => {
    const none = supplements(data(), emptyTraining(), today); expect(none.list.map(i => i.id)).toEqual(['d']); expect(none.more).toBe(4); expect(supplements(data(), emptyTraining(), '2026-07-01').list).toEqual([]);
    const some = supplements(data({ diary: diaryOf(food(2000, 60)) }), planned({ sessions: [1, 3, 5, 8].map(n => session(shiftDay(today, -n), 'bench', [[60, 8]])) }), today); expect(some.list.map(i => i.id)).toEqual(['d', 'whey', 'creatine', 'omega']);
  });
  it('gives a sane timeline that slows when sessions are missed', () => {
    const a = timeline(data(), planned(), today)!; expect(a.from).toBeGreaterThanOrEqual(3); expect(a.to).toBeLessThanOrEqual(9);
    expect(timeline(data(), planned({ setup: { ...setup, start: '2026-11-20' } }), today)!.from).toBeGreaterThan(a.from); expect(timeline(data(), planned({ setup: { ...setup, level: 'steady' } }), today)!.from).toBeGreaterThan(a.to);
  });
  it('suggests quick, fish-free, protein meals', () => { for (const slot of ['breakfast', 'lunch', 'dinner'] as const) { const m = mealIdeas(data(), { ...emptyTraining(), tastes: { easy: true, fussyVeg: true } }, slot, 4, today); expect(m.length, slot).toBeGreaterThan(1); for (const r of m) { expect(r.mins).toBeLessThanOrEqual(20); expect(RECIPE_BY_ID[r.id].ing.some(([i]) => /salmon|tuna|fish|prawn/.test(i))).toBe(false); expect(recipeNutrients(r.id).protein!).toBeGreaterThan(14); } } });
  it('answers and acts in chat', () => {
    const t = planned(), R = (q: string, tr = t) => reply(q, data(), tr, today);
    expect(R('bench 60kg 8,8,7').act).toMatchObject({ do: 'log', ex: 'bench' }); expect(R("I don't like fish").act).toMatchObject({ do: 'note', avoid: 'fish' }); expect(R("I'm quite fussy about vegetables").act).toMatchObject({ do: 'note', tastes: { fussyVeg: true } });
    expect(R('I like easy meals').act).toMatchObject({ do: 'note', tastes: { easy: true } }); expect(R('start').act).toMatchObject({ do: 'start' }); expect(R("what's my next workout?").text).toContain('Upper A'); expect(R('how long will it take?').text).toMatch(/\d+ to \d+ months/);
    expect(R('what should I eat for dinner?').act).toMatchObject({ to: 'meals' }); expect(R('how am I doing?').text).toContain('Not enough food'); expect(R('my shoulder hurts on bench').text).toContain('physio'); expect(R('how heavy should I bench?').text).toContain('bench press'); expect(R('Push: bench 3x8, dips 3x10').act).toMatchObject({ do: 'routine' });
    expect(R('I have chest pain').text).toContain('999'); expect(R('explain creatine versus beta alanine in the Krebs cycle').act ?? R('explain quantum physics').act).toBeTruthy(); expect(R('explain quantum physics').act).toMatchObject({ to: 'claude' }); expect(R('should I take sarms').text).toContain("won't help");
  });
  it('tells Claude the numbers but no name', () => { const b = brief(data({ diary: diaryOf(food(2000, 90)) }), planned(), today); expect(b).toContain('90g protein'); expect(b).toContain('Upper A:'); });
  it('has one glance for the card and a widget', () => expect(glance(data({ diary: { [today]: dayOf(food(500, 40)) } }), planned(), today)).toMatchObject({ kcal: 500, protein: 40, next: { name: 'Upper A', when: 'Today' } }));
});

describe('copy and paste', () => {
  it('carries a day exactly', () => { const known = LOCAL_FOODS.find(f => f.name === 'Tomato ketchup')!, own = food(300, 20, 'Mum’s pie'), p = fromPack('Here: ' + toPack({ day: today, meals: { lunch: [{ food: known, amt: 15 }, { food: own, amt: 1.5 }] }, avoid: ['fish'], notes: ['Likes easy meals'], tastes: { easy: true } }))!; expect(p).toMatchObject({ day: today, avoid: ['fish'], notes: ['Likes easy meals'], tastes: { easy: true } }); expect(p.meals.lunch![0].food).toBe(known); expect(p.meals.lunch![1]).toMatchObject({ amt: 1.5, food: { name: 'Mum’s pie', n: { kcal: 300 } } }); });
  it('refuses junk and half codes', () => { const c = toPack({ meals: { lunch: [{ food: food(1, 1), amt: 1 }] } }); for (const x of ['', 'RAMAY2:', 'RAMAY2:%%%', c.slice(0, 40), 'RAMAY1:abcd', 'RAMAY2:' + btoa('{"m":{"lunch":[["nope",5],[{"name":"x"},1]]}}')]) expect(fromPack(x), x).toBeNull(); });
  it('keeps training through a backup, and leaves it alone when an old backup has none', () => {
    const t = planned({ sessions: [session(today, 'bench', [[60, 8]])], notes: ['Hi'] }), wrap = (d: object) => JSON.stringify({ app: 'ramay', data: { body, ...d } });
    expect(readBackup(wrap({ training: t }))!.training).toEqual(t); expect(readBackup(wrap({}))).not.toHaveProperty('training');
    expect(readBackup(wrap({ training: { routines: [{ name: 'x', moves: [{ ex: '__proto__', sets: 3 }, { ex: 'bench', sets: 1e9 }] }] } }))!.training!.routines[0].moves).toEqual([{ ex: 'bench', sets: 3, lo: 8, hi: 12 }]);
  });
});

describe('a routine pasted as a table', () => {
  const r = parseRoutine(`Monday push
Exercise Sets × reps Starting weight
Incline dumbbell press 4 × 6–10 20–24kg each
Machine chest press 3 × 8–12 35–40kg
Seated DB shoulder press 3 × 8–12 12–16kg each
Dumbbell lateral raises 4 × 12–15 5–8kg each
Cable chest fly 2 × 12–15 Moderate
Triceps pushdowns 3 × 10–15 12–15kg


Wednesday pull

Exercise Sets × reps Starting weight
Lat pulldown 3 × 8–12 40–45kg
Chest-supported row 3 × 8–12 10–15kg per side
Seated cable row 3 × 10–12 Moderate
Reverse pec deck 3 × 12–15 20–25kg
EZ bar curls 3 × 8–12 15–20kg
Dumbbell hammer curls 3 × 10–12 8–10kg each

Thursday
Assisted pull-ups 3 × 6–10 As needed
Machine chest fly 3 × 10–15 40–45kg
Cable lateral raises 4 × 12–20 Light
Bulgarian split squats 2 × 10 each leg Bodyweight`);
  it('keeps days, exercises, ranges and starting weights', () => {
    expect(r.map(x => [x.name, x.day, x.moves.length])).toEqual([['Push', 1, 6], ['Pull', 3, 6], ['Thursday', 4, 4]]);
    expect(r[0].moves[0]).toEqual({ ex: 'incline-db', sets: 4, lo: 6, hi: 10, kg: 20, note: '20 to 24kg each' });
    expect(r.flatMap(x => x.moves.map(m => m.ex))).toEqual(['incline-db', 'chest-press', 'db-press', 'lateral-raise', 'cable-fly', 'pushdown', 'lat-pulldown', 'chest-row', 'cable-row', 'reverse-pec-deck', 'ez-curl', 'hammer', 'assisted-pull-up', 'machine-fly', 'cable-lateral', 'split-squat']);
  });
  const t = { ...planned(), ...withRoutines(planned(), r) } as Training;
  it('comes up on its own weekday, with every set and the starting weight', () => {
    expect(t.setup!.days).toEqual([1, 3, 4]); expect(nextUp(t, '2026-12-29')).toMatchObject({ date: '2026-12-30', routine: { name: 'Pull' } }); expect(nextUp({ ...t, sessions: [session('2026-12-30', 'bench', [[1, 1]])] }, '2026-12-30')).toMatchObject({ date: '2026-12-31' });
    const s = startSession(t, r[0], today); expect(s.lifts[0].sets).toHaveLength(4); expect(s.lifts[0].sets[0]).toMatchObject({ kg: 20, reps: 6 });
  });
  it('treats help on assisted pull-ups as something to lose', () => { const m = { ex: 'assisted-pull-up', lo: 6, hi: 10 }; expect(suggest(m, [session('a', m.ex, [[30, 10], [30, 10]])])).toMatchObject({ kg: 25, reps: 6 }); });
  it('travels in a code and survives a backup', () => {
    const p = fromPack(toPack({ meals: {}, routines: r, protein: 150, coach: true, setup }))!; expect(p).toMatchObject({ protein: 150, coach: true, setup }); expect(p.routines).toEqual(r);
    expect(readBackup(JSON.stringify({ app: 'ramay', data: { body: { ...coached(body, today), customProtein: 150 }, training: t } }))).toMatchObject({ body: { customProtein: 150, coach: { on: today, adjust: 0 } }, training: { routines: r } });
  });
});

describe('coach-run targets', () => {
  const b = { ...coached(body, shiftDay(today, -21)), customProtein: 150 }, x = targetsFor(b), weights = (perWeek: number) => [21, 14, 7, 0].map(n => ({ date: shiftDay(today, -n), kg: 72 + ((21 - n) / 7) * perWeek }));
  it('aims for a small surplus and the protein asked for', () => { expect(x.protein).toBe(150); expect(x.kcal - x.maintenance).toBeGreaterThan(200); expect(x.kcal - x.maintenance).toBeLessThanOrEqual(305); expect(targetsFor({ ...b, customProtein: 390 }).protein).toBeLessThanOrEqual(maxProtein(b)); });
  it('corrects itself only when the log supports it', () => {
    const go = (perWeek: number, kcal: number, days = 14) => coachCheck(data({ body: b, weights: weights(perWeek), diary: diaryOf(food(kcal, 150), days) }), today)?.adjust ?? null;
    expect(go(0, x.kcal)).toBe(150); expect(go(0, x.kcal - 500)).toBeNull(); expect(go(0.2, x.kcal)).toBeNull(); expect(go(0.6, x.kcal)).toBe(-150); expect(go(0, x.kcal, 3)).toBeNull();
    expect(coachCheck(data({ body: { ...b, coach: { on: shiftDay(today, -5), adjust: 0 } }, weights: weights(0), diary: diaryOf(food(x.kcal, 150), 14) }), today)).toBeNull();
  });
  it('gets one person to 150g without breaking the budget or the other person\'s diet', () => {
    const veg: Diet = { style: 'vegetarian', avoid: [], loved: [], never: [] }, req: PlanRequest = { store: 'aldi', budget: 50, days: 7, slots: ['breakfast', 'lunch', 'dinner', 'snack'], maxMins: 30, diet: { ...veg, avoid: ['fish'] }, have: [], people: [{ id: 'a', name: 'A', kcal: 2700, protein: 150, diet }, { id: 'b', name: 'B', kcal: 1900, protein: 80, diet: veg }] };
    const r = planWeek(req, {}, 7); if (!r.ok) throw new Error(); const plan = { ...req, people: r.people, meals: r.meals }, shop = buildShop(plan);
    expect(shop.total).toBeCloseTo(r.total, 2); expect(r.total).toBeLessThanOrEqual(50); expect(proteinCheck(r.people[0], plan).got).toBeGreaterThan(143); expect(r.people[1].boost?.some(x => x.id === 'chicken-breast') ?? false).toBe(false); expect(Math.abs(dayNutrients(r.people[0], 0, plan).kcal - 2700)).toBeLessThan(200);
  });
});

describe('plans that arrive with an update', () => {
  const x = DELIVERIES[0];
  it('adds the plan once, and the targets as soon as there is a goal', () => {
    const a = deliver({ body: null }, x, today)!; expect(a.training!.routines.map(r => [r.name, r.day, r.moves.length])).toEqual([['Push', 1, 6], ['Pull', 3, 6], ['Upper', 4, 7], ['Legs and core', 5, 7]]);
    expect(a.training!.routines.every(r => r.moves.every(m => !m.ex.startsWith('my:')))).toBe(true); expect(a.training!.setup).toMatchObject({ days: [1, 3, 4, 5], gainKg: 4, upper: true }); expect(review(data(), a.training!, today).some(i => i.id === 'volume')).toBe(false); expect(a.body).toBeNull();
    const b = deliver({ ...a, body }, x, today)!; expect(b.training).toBe(a.training); expect(b.body).toMatchObject({ customProtein: 150, goal: 'bulk', coach: { adjust: 0 } }); expect(deliver(b, x, today)).toBeNull();
  });
  it('replaces a built plan but keeps history, and leaves one already pasted in', () => {
    const t = planned({ sessions: [session(today, 'bench', [[60, 8]])] }), a = deliver({ body, training: t }, x, today)!; expect(a.training!.routines).toHaveLength(4); expect(a.training!.sessions).toBe(t.sessions); expect(a.training!.setup!.start).toBe(t.setup!.start);
    expect(deliver({ body, training: a.training }, x, today)!.training).toBe(a.training);
  });
});
