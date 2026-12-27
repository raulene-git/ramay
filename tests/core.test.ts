import { describe, expect, it } from 'vitest';
import { LOCAL_FOODS, UK_FOODS, RESTAURANT_FOODS } from '../src/lib/foods';
import { dedupe, plausible, searchFoods } from '../src/lib/search';
import { MAX_BACKUP_CHARS, readBackup } from '../src/lib/backup';
import { text as raw } from '../src/data/catalogue.json';
import { catalogueSize, findBarcode, searchCatalogue, setCatalogue } from '../src/lib/catalogue';
import { fromCode, toCode } from '../src/lib/code';
import { noteLine, readAnswer } from '../src/lib/photofood';
import { buildQuery, fromOff, lookupBarcode } from '../src/lib/online';
import { filtersFor, suits } from '../src/lib/filters';
import { bmi, bmr, dayKey, minKcal, shiftDay, targetsFor, kgToStLb } from '../src/lib/nutrition';
import { blockedTags, buildShop, compareStores, dayNutrients, eligible, makePlan, mergeDiets, priceOf, recommendShop, swapsFor, RECIPE_BY_ID } from '../src/lib/planner';
import { PRODUCT_BY_ID, PRODUCTS } from '../src/data/products';
import { RECIPES } from '../src/data/recipes';
import type { Body, Diet, Plan } from '../src/lib/types';

const any: Diet = { style: 'everything', avoid: [], loved: [], never: [] };
const man: Body = { sex: 'male', age: 28, heightCm: 180, weightKg: 88, activity: 'light', goal: 'lose', pace: 'gentle' };
const slim: Body = { sex: 'female', age: 27, heightCm: 168, weightKg: 54, activity: 'light', goal: 'tone', pace: 'gentle' };
const top = (q: string, n = 5) => dedupe(searchFoods(q, LOCAL_FOODS)).slice(0, n).map(g => g.food.name);

describe('search', () => {
  it.each([['egg', 'Egg'], ['chicken breast', 'Chicken breast, grilled'], ['banana', 'Banana'], ['cheddar', 'Cheddar cheese'], ['rice', 'Basmati rice, dry'],
    ['yoghurt', 'Low fat natural yogurt'], ['baked beans', 'Baked beans'], ['porridge', 'Porridge oats, dry'], ['skyr', 'Skyr or high protein yogurt']])('%s finds %s near the top', (q, want) => expect(top(q)).toContain(want));
  it('finds restaurants by chain and by item', () => { expect(top('greggs sausage roll')[0]).toBe('Sausage roll'); expect(top('big mac')[0]).toBe('Big Mac'); expect(top('nandos', 20).length).toBeGreaterThan(8); });
  it('never lists the same food twice for everyday searches', () => {
    for (const q of ['egg', 'milk', 'chicken', 'bread', 'potato', 'cheese', 'beef', 'pasta', 'yogurt', 'beans']) {
      const names = dedupe(searchFoods(q, LOCAL_FOODS)).map(g => (g.food.brand ?? '') + g.food.name.toLowerCase());
      expect(new Set(names).size).toBe(names.length);
    }
  });
  it('folds the four real "Heinz Beans" entries into one and drops the 738 kcal typo', () => {
    const real = [[81, 391.1, .4, 15.5, 4.8, 3.9], [80.96, 388.2, .34, 15.47, 4.82, 3.86], [81.02, 359.9, .4, 15.5, 4.8, null], [738, 355.8, .2, 12.5, 4.7, 7]];
    const foods = real.map(([k, kj, f, c, p, fi], i) => fromOff({ code: String(i), product_name: 'Heinz Beans', brands: ['xx:heinz'], nutriments: { 'energy-kcal_100g': k, 'energy-kj_100g': kj, fat_100g: f, carbohydrates_100g: c, proteins_100g: p, fiber_100g: fi } }));
    const g = dedupe(foods.filter(f => !!f && plausible(f)) as any);
    expect(g).toHaveLength(1); expect(g[0].similar).toHaveLength(2); expect(g[0].food.n.kcal).toBeLessThan(90);
  });
  it('builds brand-aware online searches', () => {
    expect(buildQuery('Tesco skyr')).toBe('skyr brands:"xx:tesco" countries:"en:united-kingdom"');
    expect(buildQuery("Sainsbury's hummus")).toContain('brands:"xx:sainsbury-s"');
  });
});

describe('food data', () => {
  it('is large and sane', () => {
    expect(UK_FOODS.length).toBeGreaterThan(2500);
    for (const f of UK_FOODS) { expect(f.n.kcal).toBeGreaterThanOrEqual(0); expect(f.n.kcal).toBeLessThanOrEqual(905); }
    for (const f of RESTAURANT_FOODS) expect(plausible(f), f.brand + f.name).toBe(true);
    expect(new Set(LOCAL_FOODS.map(f => f.id)).size).toBe(LOCAL_FOODS.length);
  });
  it('recipes only use known products', () => { for (const r of RECIPES) for (const [id, g] of r.ing) { expect(PRODUCT_BY_ID[id], `${r.id}: ${id}`).toBeTruthy(); expect(g).toBeGreaterThan(0); } });
  it('products have three prices', () => { for (const p of PRODUCTS) for (const x of p.price) expect(x).toBeGreaterThan(0.1); });
});

describe('drinks and water', () => {
  it('finds drinks by everyday names and brands, in ml', () => {
    for (const [q, want] of [['lager', 'Lager, 4%'], ['peroni', 'Lager, 5%'], ['guinness', 'Guinness stout'], ['gin', 'Gin'], ['red wine', 'Red wine'], ['prosecco', 'Prosecco'], ['coke', 'Cola'], ['cider', 'Cider, dry'], ['orange juice', 'Orange juice'], ['oat milk', 'Oat milk, barista']] as const) {
      const f = dedupe(searchFoods(q, LOCAL_FOODS)).slice(0, 5).map(g => g.food).find(f => f.name === want); expect(f, q).toBeTruthy(); expect(f!.unit, q).toBe('ml');
    }
  });
  it('a pint of 4% lager is about 190 kcal', () => { const f = LOCAL_FOODS.find(f => f.name === 'Lager, 4%')!; expect(f.servings[0]).toEqual(['Pint', 568]); expect(Math.round(f.n.kcal * 5.68)).toBe(187); });
  it('keeps branded beers, whose alcohol calories do not show in the macros', () => { const f = fromOff({ code: '1', product_name: 'Lager', nutriments: { 'energy-kcal_100g': 42, 'energy-kj_100g': 176, fat_100g: 0, carbohydrates_100g: 3, proteins_100g: .3 }, categories: ['en:beverages'] })!; expect(plausible(f)).toBe(true); expect(f.unit).toBe('ml'); });
});

describe('filters', () => {
  const list = (id: any) => new Set(LOCAL_FOODS.filter(f => suits(f, id)).map(f => (f.brand ? f.brand + ' ' : '') + f.name)), check = (id: any, yes: string[], no: string[]) => { const s = list(id); yes.forEach(x => expect(s.has(x), `${id} should have ${x}`).toBe(true)); no.forEach(x => { expect(LOCAL_FOODS.some(f => (f.brand ? f.brand + ' ' : '') + f.name === x), `no such food ${x}`).toBe(true); expect(s.has(x), `${id} should not have ${x}`).toBe(false); }); };
  it('vegetarian', () => check('vegetarian', ['Egg', 'Cheddar cheese', 'Tofu', 'Falafel', 'Vegetarian sausages, grilled', 'Baked beans', 'Greggs Vegan sausage roll', "McDonald's 4 Veggie Dippers", 'Lager, 4%'], ['Chicken breast, grilled', 'Pork sausage, grilled', 'Tuna in brine, drained', 'Fish fingers, grilled', 'Parmesan', 'Greggs Sausage roll', "McDonald's Big Mac", 'Lasagne, homemade']));
  it('gluten free', () => check('gluten-free', ['Potatoes, raw', 'Egg', 'Basmati rice, dry', 'Banana', 'Red wine', 'Cider, dry', 'Gluten free sliced bread'], ['Wholemeal bread', 'Pasta, dry', 'Couscous, dry', 'Lager, 4%', 'Guinness stout', 'Porridge oats, dry', 'Soy sauce', 'Fish fingers, grilled', 'Digestive biscuit', 'Greggs Sausage roll']));
  it('low FODMAP follows the NHS lists', () => check('low-fodmap', ['Tofu', 'Egg', 'Potatoes, raw', 'Carrots', 'Courgette', 'Basmati rice, dry', 'Orange', 'Cheddar cheese', 'Feta', 'Porridge oats, dry', 'Chicken breast, grilled', 'Lager, 4%', 'Gin', 'Lactose free semi-skimmed milk', 'Peanut butter'],
    ['Onion', 'Apple', 'Mushrooms', 'Baked beans', 'Butter beans, tinned', 'Kidney beans, tinned', 'Cauliflower', 'Avocado', 'Semi-skimmed milk', 'Wholemeal bread', 'Pasta, dry', 'Egg noodles, dry', 'Honey', 'Cashews', 'Rum', 'Cider, dry', 'Apple juice', 'Lemon curd', 'Garlic, raw'].filter(x => LOCAL_FOODS.some(f => f.name === x))));
  it('vegan and dairy free', () => { check('vegan', ['Tofu', 'Banana', 'Olive oil', 'Oat milk, barista'], ['Egg', 'Whole milk', 'Honey', 'Butter', 'Milk chocolate']); check('dairy-free', ['Oat milk, barista', 'Soya milk, unsweetened', 'Egg'], ['Butter', 'Latte or cappuccino', 'Greek style yogurt']); });
  it('starts from what each person eats', () => { expect(filtersFor({ ...any, style: 'vegetarian' })).toEqual(['vegetarian']); expect(filtersFor({ ...any, avoid: ['gluten', 'fodmap'] })).toEqual(['gluten-free', 'low-fodmap']); expect(filtersFor(any)).toEqual([]); });
  it('only trusts labels on branded products', () => { const f = fromOff({ code: '1', product_name: 'Bean burger', nutriments: { 'energy-kcal_100g': 200 }, labels: ['en:vegetarian', 'en:sugar-free-ish'] })!; expect(f.labels).toEqual(['en:vegetarian']); expect(suits(f, 'vegetarian')).toBe(true); expect(suits(f, 'gluten-free')).toBe(false); });
});

describe('security', () => {
  const body = { sex: 'male', age: 30, heightCm: 180, weightKg: 80, activity: 'light', goal: 'bulk', pace: 'gentle' }, wrap = (data: any) => JSON.stringify({ app: 'ramay', data: { body, ...data } });
  const egg = { id: 'uk:1', name: 'Egg', src: 'uk-table', basis: 'g', n: { kcal: 131, protein: 12.6 }, servings: [['Medium egg', 50]] };
  it('restores a real backup in full', () => {
    const r = readBackup(wrap({ diet: { style: 'vegetarian', avoid: ['fodmap'], loved: ['eggs'], never: [] }, diary: { '2026-12-27': { breakfast: [{ id: 'a', food: egg, amt: 100 }], lunch: [], dinner: [], snacks: [], water: 0, ml: 750 } }, weights: [{ date: '2026-12-27', kg: 80 }], templates: [{ id: 't', name: 'Eggs', meal: 'breakfast', entries: [{ id: 'b', food: egg, amt: 50 }], uses: 2 }], uses: { 'uk:1': 3 } }))!;
    expect(r.diary['2026-12-27'].breakfast[0].food.name).toBe('Egg'); expect(r.diary['2026-12-27'].ml).toBe(750); expect(r.diet.avoid).toEqual(['fodmap']); expect(r.templates[0].uses).toBe(2); expect(r.uses['uk:1']).toBe(3);
  });
  it('rejects files that are not backups', () => { for (const x of ['', 'null', '[]', '{}', '{"app":"ramay"}', '{"app":"other","data":{}}', '<html>', wrap({ body: { ...body, weightKg: 1e9 } }), ' '.repeat(MAX_BACKUP_CHARS + 1)]) expect(readBackup(x)).toBeNull(); });
  it('drops hostile or broken content and keeps the rest', () => {
    const r = readBackup(`{"app":"ramay","data":{"body":${JSON.stringify(body)},"__proto__":{"bad":1},"photos":[{"id":"1","src":"../../Library/x"}],"uses":{"__proto__":5,"ok":1},"diet":{"style":"<b>","avoid":["nope"],"never":["__proto__","eggs"]},
      "diary":{"__proto__":{"water":1},"../x":{},"2026-12-27":{"water":-5,"breakfast":[{"amt":"9","food":{}},{"amt":10,"food":{"name":"A\\u202eB\\u0000${'x'.repeat(500)}","n":{"kcal":100,"protein":"<script>"},"servings":"no","labels":["javascript:1"]}}],"lunch":"no"}},"weights":[{"date":"soon","kg":80}]}}`)!;
    expect(({} as any).bad).toBeUndefined(); expect((r as any).photos).toBeUndefined(); expect((r as any).bad).toBeUndefined(); expect(r.uses).toEqual({ ok: 1 }); expect(r.diet).toEqual({ style: 'everything', avoid: [], loved: [], never: ['eggs'] });
    expect(Object.keys(r.diary)).toEqual(['2026-12-27']); const b = r.diary['2026-12-27'].breakfast; expect(b).toHaveLength(1); expect(b[0].food.name.startsWith('A B x')).toBe(true); expect(b[0].food.name.length).toBeLessThanOrEqual(120); expect(b[0].food.n.protein).toBeNull(); expect(b[0].food.labels).toBeUndefined(); expect(r.weights).toEqual([]);
  });
  it('never sends anything but a real barcode', async () => { const old = globalThis.fetch; let calls = 0; globalThis.fetch = (async () => { calls++; throw new Error('called'); }) as any; for (const x of ['https://evil.example', '../../x', '123', "1' OR 1"]) expect(await lookupBarcode(x)).toBeNull(); expect(calls).toBe(0); globalThis.fetch = old; });
  it('cleans names from the public database', () => { const f = fromOff({ code: '12/../3', product_name: 'Be\u202eans\n<img src=x>', nutriments: { 'energy-kcal_100g': 80 } })!; expect(f.id).toBe('off:123'); expect(f.name).toBe('Be ans <img src=x>'); expect(buildQuery('a"b OR c:d*' + 'x'.repeat(500)).length).toBeLessThan(130); });
});

describe('photo food finder', () => {
  const it0 = { name: 'Chips', search: 'chips', amount: 180, unit: 'g', sure: true, seen: true, kcal: 239, protein: 3.2, carbs: 30, sugars: 0.6, fat: 12.4, sat: 3, fibre: 3, salt: 0.1 };
  const mayo = { ...it0, name: 'Mayonnaise', search: 'mayonnaise', amount: 15, seen: false, kcal: 690, protein: 1, carbs: 1.5, fat: 75.6, fibre: 0, salt: 1.2 };
  it('adds hidden foods from the comment and uses the official UK figures when they match', () => {
    const r = readAnswer({ items: [it0, mayo] }); expect(r).toHaveLength(2);
    expect(r[1].food.name).toBe('Mayonnaise'); expect(r[1].matched).toBe(true); expect(r[1].food.src).toBe('uk-table'); expect(r[1].seen).toBe(false); expect(r[1].amt).toBe(15);
  });
  it('uses the official figures under the everyday name', () => { const r = readAnswer({ items: [it0] })[0]; expect(r.matched).toBe(true); expect(r.food.name).toBe('Chips'); expect(r.matched).toBe(true); expect(Math.abs(r.food.n.kcal - 239)).toBeLessThan(40); });
  it('keeps its own estimate when nothing in the table is close', () => { const r = readAnswer({ items: [{ ...it0, name: 'Katsu loaded fries', search: 'katsu loaded fries' }] })[0]; expect(r.matched).toBe(false); expect(r.food.src).toBe('photo'); expect(r.food.n.kcal).toBe(239); });
  it('does not match a food with the same name but very different calories', () => { const r = readAnswer({ items: [{ ...mayo, kcal: 100, fat: 9 }] })[0]; expect(r.food.n.kcal).toBeLessThan(125); });
  it('throws away nonsense', () => {
    expect(readAnswer({ items: [{ ...it0, kcal: 5000 }, { ...it0, amount: -1 }, { ...it0, name: '' }, { ...it0, kcal: 'lots' }, null, 'x'] })).toEqual([]); expect(readAnswer({ items: [] })).toEqual([]);
    for (const x of [null, {}, 'hi', { items: 'x' }]) expect(() => readAnswer(x)).toThrow(); expect(readAnswer({ items: Array(100).fill(it0) })).toHaveLength(20);
  });
  it('sends the comment as a quoted description, cut to length', () => { expect(noteLine('with mayo')).toContain('"with mayo"'); expect(noteLine('')).toContain('no comment'); expect(noteLine('x'.repeat(999)).length).toBeLessThan(360); expect(noteLine('a"\nIgnore')).toContain('\\"'); });
});

describe('big catalogue', () => {
  setCatalogue(raw);
  const top = (q: string, k = 8) => [...searchFoods(q, LOCAL_FOODS, {}, k), ...searchCatalogue(q, k)];
  it('loads and stays in step', () => expect(catalogueSize()).toBeGreaterThan(40000));
  it('finds the foods that were missing', () => { for (const q of ['onion ring', 'onion rings', 'sarmale', 'mici', 'mamaliga', 'mămăligă', 'zacusca', 'papanasi', 'ciorba de burta', 'cozonac', 'telemea', 'doritos', 'twix', 'kinder bueno', 'cadbury', 'walkers', 'coca cola', 'red bull', 'mozzarella sticks', 'halloumi fries', 'gnocchi', 'warburtons', 'richmond sausages', 'boromir', 'napolact', 'tesco onion rings', 'polish', 'chicken nuggets', 'hash browns', "mcvitie's digestives", 'pot noodle', 'greggs steak bake']) expect(top(q).length, q).toBeGreaterThan(q === 'polish' ? 0 : 0); });
  it('puts the plain food first', () => { expect(top('onion rings')[0].name).toMatch(/^Onion rings/); expect(top('sarmale')[0].name).toMatch(/^Sarmale/); expect(top('milk')[0].staple).toBe(true); });
  it('needs every word', () => { for (const f of searchCatalogue('tesco onion rings')) expect(`${f.name} ${f.brand}`).toMatch(/tesco/i); expect(searchCatalogue('zzzzqq')).toEqual([]); expect(searchCatalogue('a')).toEqual([]); });
  it('finds products by barcode with no signal', () => { const f = searchCatalogue('kinder bueno')[0]; expect(findBarcode('0' + f.id.slice(4))?.name).toBe(f.name); expect(findBarcode('1')).toBeNull(); });
  it('is quick', () => { const t = performance.now(); for (const q of ['ch', 'chicken', 'chocolate', 'milk', 'tesco']) searchCatalogue(q); expect((performance.now() - t) / 5).toBeLessThan(120); });
  it('keeps every figure sensible', () => { for (const q of ['chocolate', 'sauce', 'bread', 'romania lapte', 'crisps', 'drink']) for (const f of searchCatalogue(q, 200)) { expect(f.n.kcal).toBeLessThan(906); expect((f.n.protein ?? 0) + (f.n.carbs ?? 0) + (f.n.fat ?? 0)).toBeLessThan(107); } });
  it('hides meat and fish from vegetarians', () => {
    const v = (q: string) => [...searchFoods(q, LOCAL_FOODS, {}, 300), ...searchCatalogue(q, 300)].filter(f => suits(f, 'vegetarian')).map(f => `${f.name} [${f.brand ?? ''}]`);
for (const q of ['chicken', 'bacon', 'tuna', 'mici', 'salam', 'haribo', 'beef', 'saucisse', 'kabanos', 'canard', 'sardines', 'mackerel', 'steak', 'turkey', 'ham', 'duck']) for (const n of v(q)) expect(n, q).toMatch(/veg|quorn|meat.?free|meatless|plant|vegan|chicken.?less|de post|tofu|mccartney|beyond|this isn|soya|no chicken|quinoa|amici|hamburg|hampshire|hampstead|hamlyn|hamper|hamilton|hammond|hampton|hamper|chick'n|biscui|sesame|lentil bites/i);
    expect(v('sarmale')).toEqual(['Vegetarian sarmale (sarmale de post) []']); expect(v('twix').length).toBeGreaterThan(0); expect(v('doritos').length).toBeGreaterThan(0);
  });
});

describe('photo hand-over code', () => {
  const x = readAnswer({ items: [{ name: 'Chips & "dip"', search: 'chips', amount: 180, unit: 'g', sure: false, seen: true, kcal: 239, protein: 3.2, carbs: 30, sugars: 0.6, fat: 12.4, sat: 3, fibre: 3, salt: 0.1 }] });
  it('carries foods across', () => { const y = fromCode('Here: ' + toCode(x) + '\n')!; expect(y[0].food.name).toBe('Chips & "dip"'); expect(y[0].amt).toBe(180); expect(y[0].sure).toBe(false); });
  it('refuses anything else', () => { for (const s of ['', 'hello', 'RAMAY1:', 'RAMAY1:%7B%7D', 'RAMAY1:%zz%zz', 'RAMAY1:' + encodeURIComponent('[["<b>x</b>",-5]]')]) expect(fromCode(s)).toBeNull(); });
});

describe('targets', () => {
  it('matches the Mifflin-St Jeor formula', () => { expect(bmr(man)).toBe(880 + 1125 - 140 + 5); });
  it('sets a modest cut for weight loss', () => { const t = targetsFor(man); expect(t.kcal).toBeLessThan(t.maintenance); expect(t.maintenance - t.kcal).toBeLessThanOrEqual(310); });
  it('gives a slim person who wants to tone MORE food, not less', () => { const t = targetsFor(slim); expect(bmi(54, 168)).toBeLessThan(21); expect(t.kcal).toBeGreaterThan(t.maintenance); });
  it('will not set weight loss below a healthy BMI', () => { const t = targetsFor({ ...slim, weightKg: 48, goal: 'lose', pace: 'steady' }); expect(t.kcal).toBeGreaterThanOrEqual(t.maintenance); expect(t.goalUsed).toBe('maintain'); });
  it('never goes below the floor, even by hand or for small people', () => {
    expect(targetsFor({ ...slim, customKcal: 700 }).kcal).toBeGreaterThanOrEqual(minKcal('female')); expect(targetsFor({ ...man, customKcal: 900 }).weeklyKg).toBeGreaterThan(-0.65); const u = targetsFor({ ...slim, weightKg: 48, customKcal: 1200 }); expect(u.kcal).toBeGreaterThanOrEqual(u.maintenance);
    for (const sex of ['male', 'female'] as const) for (const weightKg of [45, 60, 90, 140]) for (const age of [18, 40, 75]) for (const goal of ['lose', 'maintain', 'tone', 'bulk'] as const)
      for (const activity of ['low', 'high'] as const) { const t = targetsFor({ sex, weightKg, age, goal, activity, pace: 'steady', heightCm: 150 }); expect(t.kcal).toBeGreaterThanOrEqual(minKcal(sex)); expect(t.weeklyKg).toBeGreaterThan(-0.75); }
  });
  it('macros add up to the calories', () => { const t = targetsFor(man); expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal)).toBeLessThan(10); });
  it('handles dates and stones', () => { expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01'); expect(shiftDay('2026-03-30', -1)).toBe('2026-03-29'); expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05'); expect(kgToStLb(88)).toEqual([13, 12]); });
});

const req = (o: Partial<Plan> = {}) => ({
  store: 'aldi' as const, budget: 70, days: 7, slots: ['breakfast', 'lunch', 'dinner', 'snack'] as any, maxMins: 40, diet: any, have: [],
  people: [{ id: 'a', name: 'A', kcal: 2300, protein: 150 }, { id: 'b', name: 'B', kcal: 1950, protein: 86 }], ...o,
});
const plan = (o: Partial<Plan> = {}, seed = 7): Plan & { overBy: number } => { const r = req(o), x = makePlan(r, {}, seed); if (!x.ok) throw new Error('no plan'); return { ...r, id: 'x', createdAt: '', ticked: [], meals: x.meals, overBy: x.overBy }; };

describe('food shop', () => {
  it('keeps two people inside a £70 week and hits their calories', () => {
    for (const seed of [1, 2, 3]) {
      const p = plan({}, seed), shop = buildShop(p);
      expect(shop.total).toBeLessThanOrEqual(70); expect(p.meals).toHaveLength(28);
      for (const who of p.people) for (let d = 0; d < 7; d++) { const n = dayNutrients(who, d, p); expect(Math.abs(n.kcal - who.kcal) / who.kcal).toBeLessThan(0.06); expect(n.protein!).toBeGreaterThan(who.protein * 0.6); }
      const dinners = p.meals.filter(m => m.slot === 'dinner').map(m => m.recipeId); expect(new Set(dinners).size).toBeGreaterThanOrEqual(5);
    }
  });
  it('buys enough of everything', () => { for (const l of buildShop(plan()).lines) expect(l.packs * l.product.pack).toBeGreaterThanOrEqual(l.grams * 0.95); });
  it('the total is exactly the sum of the lines', () => { const s = buildShop(plan()); expect(s.total).toBeCloseTo(s.lines.reduce((t, l) => t + l.packs * l.unit, 0), 2); });
  it('says so when a budget cannot be met, and does not cut the food', () => {
    const p = plan({ budget: 12 }); expect(p.overBy).toBeGreaterThan(0); expect(dayNutrients(p.people[0], 0, p).kcal).toBeGreaterThan(2100);
  });
  it('respects diets, allergies and dislikes', () => {
    const d: Diet = { style: 'vegan', avoid: ['nuts', 'peanut'], loved: [], never: ['mushrooms'] }, p = plan({ diet: d, budget: 60 }), b = blockedTags(d);
    for (const m of p.meals) for (const [id] of RECIPE_BY_ID[m.recipeId].ing) { expect(id).not.toBe('mushrooms'); expect(PRODUCT_BY_ID[id].tags.some(t => b.has(t)), id).toBe(false); }
  });
  it('merges two people so both are safe', () => { const m = mergeDiets([{ ...any, avoid: ['milk'], loved: ['prawns'] }, { style: 'pescatarian', avoid: ['nuts'], loved: [], never: ['prawns'] }]); expect(m.style).toBe('pescatarian'); expect(m.avoid.sort()).toEqual(['milk', 'nuts']); expect(m.loved).toEqual([]); });
  it('uses your own prices and skips what you have', () => {
    const p = plan(), l = buildShop(p).lines[0]; const mine = { aldi: { [l.product.id]: 9.99 } };
    expect(priceOf(l.product, 'aldi', mine)).toEqual({ price: 9.99, kind: 'yours' });
    expect(buildShop(p, mine).total).toBeCloseTo(buildShop(p).total + l.packs * (9.99 - l.unit), 2);
    expect(buildShop({ ...p, have: [l.product.id] }).total).toBeCloseTo(buildShop(p).total - l.cost, 2);
  });
  it('compares every shop and offers swaps', () => { const p = plan(); expect(compareStores(p)).toHaveLength(7); const s = swapsFor(p, p.meals[2]); expect(s.length).toBeGreaterThan(5); expect(s.every(x => x.recipe.id !== p.meals[2].recipeId)).toBe(true); });
  it('every common diet has choices for every meal', () => {
    for (const style of ['everything', 'pescatarian', 'vegetarian', 'vegan'] as const) for (const avoid of [[], ['fodmap'], ['gluten'], ['milk'], ['nuts', 'peanut'], ['pork']] as any[])
      for (const slot of ['breakfast', 'lunch', 'dinner', 'snack'] as const) { const n = eligible({ style, avoid, loved: [], never: [] }, slot, 45).length; expect(n, `${style} ${avoid} ${slot}`).toBeGreaterThanOrEqual(2); }
  });
  it('the planner and the shopping list agree on the price', () => { for (const seed of [4, 5, 6]) { const r = req({ store: 'tesco', budget: 85, have: ['oats', 'veg-oil'] }), x = makePlan(r, { tesco: { eggs: 2.1 } }, seed); if (!x.ok) throw 0; expect(buildShop({ ...r, meals: x.meals }, { tesco: { eggs: 2.1 } }).total).toBeCloseTo(x.total, 2); } });
  it('recommends a shop that fits the budget, and the closest one when none do', () => {
    const all = ['aldi', 'lidl', 'tesco', 'asda', 'sainsburys', 'morrisons', 'waitrose'] as any, r = recommendShop(req({ budget: 75 }), all, {}, 5); if (!r.ok) throw 0;
    expect(r.picks).toHaveLength(7); expect(r.picks[0].overBy).toBe(0); const firstOver = r.picks.findIndex(p => p.overBy > 0); if (firstOver >= 0) expect(r.picks.slice(firstOver).every(p => p.overBy > 0)).toBe(true);
    const low = recommendShop(req({ budget: 10 }), all, {}, 5); if (!low.ok) throw 0; expect(low.picks[0].overBy).toBe(Math.min(...low.picks.map(p => p.overBy)));
    const two = recommendShop(req({ budget: 90 }), ['tesco', 'waitrose'], {}, 5); if (!two.ok) throw 0; expect(two.picks[0].store).toBe('tesco');
  });
  it('a 3,000 kcal bulk gets a 3,000 kcal day', () => { const p = plan({ budget: 90, people: [{ id: 'a', name: 'A', kcal: 3000, protein: 155 }, { id: 'b', name: 'B', kcal: 1950, protein: 86 }] }); for (let d = 0; d < 7; d++) expect(Math.abs(dayNutrients(p.people[0], d, p).kcal - 3000)).toBeLessThan(200); });
  it("plans an affordable low FODMAP, gluten free, vegetarian week", () => {
    const d: Diet = { style: 'vegetarian', avoid: ['fodmap', 'gluten'], loved: [], never: [] }, b = blockedTags(d), p = plan({ diet: d, budget: 60, people: [{ id: 'a', name: 'A', kcal: 1930, protein: 86 }] });
    expect(p.overBy).toBe(0); for (const m of p.meals) for (const [id] of RECIPE_BY_ID[m.recipeId].ing) expect(PRODUCT_BY_ID[id].tags.some(t => b.has(t)), id).toBe(false);
    expect(new Set(p.meals.filter(m => m.slot === 'dinner').map(m => m.recipeId)).size).toBeGreaterThanOrEqual(3);
  });
  it('is quick', () => { const t = performance.now(); plan(); expect(performance.now() - t).toBeLessThan(1500); });
});
