import { AISLES, PRODUCTS, PRODUCT_BY_ID, STORES, type Aisle, type Product, type StoreId, type Tag } from '../data/products';
import { RECIPES, type Recipe, type Slot } from '../data/recipes';
import { productNutrients } from './foods';
import { ZERO, add, scale } from './nutrition';
import type { Diet, Nutrients, Plan, PlanMeal, PlanPerson } from './types';

export const RECIPE_BY_ID: Record<string, Recipe> = Object.fromEntries(RECIPES.map(r => [r.id, r]));
/** Share of the day's calories each meal covers. */
export const SHARE: Record<Slot, number> = { breakfast: 0.24, lunch: 0.3, dinner: 0.36, snack: 0.1 };
/** Smallest and largest a portion is allowed to get. */
const MIN_X = 0.7, MAX_X = 2.1;
/** Aim a little under budget so a price that's crept up doesn't tip the shop over. */
const CUSHION = 0.95;
/** Going 3% short of a pack is fine (a slightly smaller spoonful) and saves buying a whole extra one. */
const SHORT = 0.03;

export type PriceBook = Partial<Record<StoreId, Record<string, number>>>;
export function priceOf(p: Product, store: StoreId, mine: PriceBook = {}): { price: number; kind: 'yours' | 'checked' | 'estimate' } {
  const own = mine[store]?.[p.id];
  if (own != null) return { price: own, kind: 'yours' };
  const s = STORES.find(x => x.id === store)!;
  return { price: Math.round(s.from(p.price) * 100) / 100, kind: p.checked && s.own ? 'checked' : 'estimate' };
}

/* ---------- diet ---------- */
const MEAT: Tag[] = ['beef', 'pork', 'poultry'], SEA: Tag[] = ['fish', 'shellfish'];
export function blockedTags(d: Diet): Set<Tag> {
  const t = new Set<Tag>(d.avoid);
  if (d.style !== 'everything') MEAT.forEach(x => t.add(x));
  if (d.style === 'vegetarian' || d.style === 'vegan') SEA.forEach(x => t.add(x));
  if (d.style === 'vegan') (['milk', 'egg', 'honey'] as Tag[]).forEach(x => t.add(x));
  return t;
}
const ORDER = ['everything', 'pescatarian', 'vegetarian', 'vegan'] as const;
/** People eating together: every restriction applies to everyone. A "never" beats someone else's "love". */
export function mergeDiets(ds: Diet[]): Diet {
  const never = [...new Set(ds.flatMap(d => d.never))];
  return {
    style: ORDER[Math.max(0, ...ds.map(d => ORDER.indexOf(d.style)))],
    avoid: [...new Set(ds.flatMap(d => d.avoid))], never,
    loved: [...new Set(ds.flatMap(d => d.loved))].filter(x => !never.includes(x)),
  };
}
export const productAllowed = (p: Product, d: Diet, blocked = blockedTags(d)) => !d.never.includes(p.id) && !p.tags.some(t => blocked.has(t));
export function eligible(d: Diet, slot: Slot, maxMins: number): Recipe[] {
  const b = blockedTags(d);
  return RECIPES.filter(r => r.slots.includes(slot) && r.mins <= maxMins && (!r.gf || b.has('gluten') || b.has('fodmap')) && (!r.lf || b.has('fodmap')) && r.ing.every(([id]) => productAllowed(PRODUCT_BY_ID[id], d, b)));
}

/* ---------- nutrition of a recipe ---------- */
const recipeN = new Map<string, Nutrients>();
export function recipeNutrients(id: string): Nutrients {
  let n = recipeN.get(id);
  if (!n) {
    n = RECIPE_BY_ID[id].ing.reduce((t, [pid, g]) => add(t, scale(productNutrients(PRODUCT_BY_ID[pid]), g / 100)), ZERO);
    recipeN.set(id, n);
  }
  return n;
}
const VEG = new Set(PRODUCTS.filter(p => (p.aisle === 'Fruit & veg' && p.id !== 'potatoes' && p.id !== 'sweet-potatoes') ||
  ['peas', 'mixed-veg', 'frozen-berries', 'chopped-tomatoes', 'sweetcorn', 'kidney-beans', 'chickpeas', 'baked-beans', 'butter-beans'].includes(p.id)).map(p => p.id));

/* ---------- extra protein for one person ---------- */
/** What can be added to one plate, and the most of it to eat in a day. */
const BOOSTS: [string, number][] = [['chicken-breast', 200], ['skyr', 300], ['eggs', 171], ['cottage-cheese', 200], ['milk', 500], ['tofu', 200], ['soya-milk', 500]];
const boostCache = new WeakMap<PlanPerson, Nutrients>();
/** What a person's extras add to each day. */
export function boostNutrients(p: PlanPerson): Nutrients {
  let n = boostCache.get(p);
  if (!n) { n = (p.boost ?? []).reduce((t, b) => add(t, scale(productNutrients(PRODUCT_BY_ID[b.id]), b.g / 100)), ZERO); boostCache.set(p, n); }
  return n;
}
/** The cheapest extras that cover a daily shortfall, two kinds at most. */
export function boostsFor(short: number, diet: Diet, store: StoreId, mine: PriceBook = {}): { id: string; g: number }[] {
  const blocked = blockedTags(diet), out: { id: string; g: number }[] = [];
  const list = BOOSTS.filter(([id]) => productAllowed(PRODUCT_BY_ID[id], diet, blocked)).map(([id, max]) => { const p = PRODUCT_BY_ID[id], per = (productNutrients(p).protein ?? 0) / 100; return { id, max, per, cost: priceOf(p, store, mine).price / p.pack / per }; }).sort((a, b) => a.cost - b.cost);
  for (const x of list) { if (short < 4 || out.length === 2) break; const step = PRODUCT_BY_ID[x.id].piece?.g ?? 25, g = Math.min(x.max, Math.ceil(short / x.per / step) * step); out.push({ id: x.id, g }); short -= g * x.per; }
  return out;
}

/* ---------- portions ---------- */
export function portionFor(person: PlanPerson, day: number, plan: Pick<Plan, 'meals' | 'slots'>): number {
  const kcal = plan.meals.filter(m => m.day === day).reduce((t, m) => t + recipeNutrients(m.recipeId).kcal, 0);
  if (!kcal) return 1;
  const want = person.kcal * plan.slots.reduce((t, s) => t + SHARE[s], 0) - boostNutrients(person).kcal;
  return Math.round(Math.min(MAX_X, Math.max(MIN_X, want / kcal)) * 20) / 20;
}
export function dayNutrients(person: PlanPerson, day: number, plan: Pick<Plan, 'meals' | 'slots'>): Nutrients {
  return add(scale(plan.meals.filter(m => m.day === day).reduce((t, m) => add(t, recipeNutrients(m.recipeId)), ZERO), portionFor(person, day, plan)), boostNutrients(person));
}
/** Average protein a day against what they need from these meals. */
export function proteinCheck(person: PlanPerson, plan: Pick<Plan, 'meals' | 'slots' | 'days'>): { got: number; want: number; short: number } {
  let got = 0; for (let d = 0; d < plan.days; d++) got += dayNutrients(person, d, plan).protein ?? 0;
  got /= plan.days; const want = person.protein * plan.slots.reduce((t, s) => t + SHARE[s], 0); return { got, want, short: Math.max(0, want - got) };
}

/* ---------- shopping list ---------- */
export interface ShopLine { product: Product; grams: number; packs: number; unit: number; cost: number; kind: 'yours' | 'checked' | 'estimate'; have: boolean; left: number }
export interface Shop { lines: ShopLine[]; byAisle: { aisle: Aisle; lines: ShopLine[] }[]; total: number; knownShare: number }

export function buildShop(plan: Pick<Plan, 'meals' | 'slots' | 'people' | 'days' | 'store' | 'have'>, mine: PriceBook = {}, store: StoreId = plan.store): Shop {
  const need = new Map<string, number>();
  for (let d = 0; d < plan.days; d++) {
    const x = plan.people.reduce((t, p) => t + portionFor(p, d, plan), 0);
    for (const m of plan.meals) if (m.day === d) for (const [id, g] of RECIPE_BY_ID[m.recipeId].ing) need.set(id, (need.get(id) ?? 0) + g * x);
  }
  for (const p of plan.people) for (const b of p.boost ?? []) need.set(b.id, (need.get(b.id) ?? 0) + b.g * plan.days);
  const lines: ShopLine[] = [...need].map(([id, grams]) => {
    const product = PRODUCT_BY_ID[id], { price, kind } = priceOf(product, store, mine), have = plan.have.includes(id);
    const packs = have ? 0 : Math.max(1, Math.ceil(grams / product.pack - SHORT));
    return { product, grams, packs, unit: price, cost: packs * price, kind, have, left: Math.max(0, packs * product.pack - grams) };
  });
  const total = lines.reduce((t, l) => t + l.cost, 0);
  const known = lines.reduce((t, l) => t + (l.kind === 'estimate' ? 0 : l.cost), 0);
  const byAisle = AISLES.map(aisle => ({ aisle, lines: lines.filter(l => l.product.aisle === aisle).sort((a, b) => a.product.name.localeCompare(b.product.name)) })).filter(a => a.lines.length);
  return { lines, byAisle, total: Math.round(total * 100) / 100, knownShare: total ? known / total : 1 };
}

/** The same basket at every shop, cheapest first. */
export const compareStores = (plan: Plan, mine: PriceBook = {}) =>
  STORES.map(s => ({ id: s.id, name: s.name, own: s.own, total: buildShop(plan, mine, s.id).total })).sort((a, b) => a.total - b.total);

/* ---------- choosing the meals ---------- */
export type PlanRequest = Omit<Plan, 'id' | 'createdAt' | 'meals' | 'ticked'>;
export type PlanResult = { ok: true; meals: PlanMeal[]; total: number; overBy: number; score: number } | { ok: false; slot: Slot };

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/**
 * Scores thousands of candidate weeks, so everything it needs is worked out once up front.
 * Lower is better: budget first, then enough protein and veg, then variety, then price.
 * It must price a week exactly as buildShop does (there's a test for that).
 */
function scorer(req: PlanRequest, mine: PriceBook) {
  const ids = PRODUCTS.map(p => p.id), at = new Map(ids.map((id, i) => [id, i])), N = ids.length;
  const pack = PRODUCTS.map(p => p.pack), price = PRODUCTS.map(p => (req.have.includes(p.id) ? 0 : priceOf(p, req.store, mine).price));
  const info = new Map(RECIPES.map(r => {
    const n = recipeNutrients(r.id);
    return [r.id, { idx: r.ing.map(([id]) => at.get(id)!), g: r.ing.map(([, g]) => g), kcal: n.kcal, protein: n.protein ?? 0, salt: n.salt ?? 0,
      veg: r.ing.reduce((t, [id, g]) => t + (VEG.has(id) ? g : 0), 0), loved: r.ing.some(([id]) => req.diet.loved.includes(id)) }] as const;
  }));
  const extra = new Float64Array(N), boost = req.people.map(p => { for (const b of p.boost ?? []) extra[at.get(b.id)!] += b.g * req.days; const n = boostNutrients(p); return { kcal: n.kcal, protein: n.protein ?? 0 }; });
  const covered = req.slots.reduce((t, x) => t + SHARE[x], 0), cap = req.budget * CUSHION, per = req.slots.length, need = new Float64Array(N);
  /** meals are ordered day by day, slot by slot */
  return (meals: PlanMeal[]): { score: number; total: number } => {
    need.set(extra); let s = 0;
    for (let d = 0; d < req.days; d++) {
      let kcal = 0, protein = 0, salt = 0, veg = 0;
      for (let k = d * per; k < (d + 1) * per; k++) {
        const r = info.get(meals[k].recipeId)!; kcal += r.kcal; protein += r.protein; salt += r.salt; veg += r.veg;
        for (let j = d * per; j < k; j++) if (meals[j].recipeId === meals[k].recipeId) s += 12;      // same thing twice in a day
      }
      let sum = 0;
      for (let q = 0; q < req.people.length; q++) {
        const p = req.people[q], want = p.kcal * covered - boost[q].kcal, x = Math.round(Math.min(MAX_X, Math.max(MIN_X, want / kcal)) * 20) / 20; sum += x;
        s += Math.max(0, p.protein * covered - boost[q].protein - protein * x) * 0.12 + Math.max(0, 400 * covered - veg * x) * 0.008
          + (Math.abs(kcal * x - want) / p.kcal) * 25 + Math.max(0, x - 1.5) * 5 + Math.max(0, salt * x - 6) * 0.6;
      }
      for (let k = d * per; k < (d + 1) * per; k++) { const r = info.get(meals[k].recipeId)!; for (let j = 0; j < r.idx.length; j++) need[r.idx[j]] += r.g[j] * sum; }
    }
    let total = 0, lines = 0;
    for (let i = 0; i < N; i++) if (need[i] > 0 && price[i] > 0) { total += Math.max(1, Math.ceil(need[i] / pack[i] - SHORT)) * price[i]; lines++; }
    s += Math.max(0, total - cap) * 6 + Math.max(0, total - req.budget) * 40 + total * 0.12 + Math.max(0, lines - 24) * 0.35;   // shorter lists are nicer
    const seen: Record<string, number> = {};
    for (const m of meals) {
      const k = seen[m.recipeId] = (seen[m.recipeId] ?? 0) + 1;
      s += m.slot === 'dinner' ? (k > 1 ? 5 * (k - 1) : 0) : m.slot === 'lunch' ? (k > 2 ? 4 * (k - 2) : 0) : k > 3 ? 2.5 * (k - 3) : 0;
      if (info.get(m.recipeId)!.loved) s -= 0.9;
    }
    return { score: s, total: Math.round(total * 100) / 100 };
  };
}

export function makePlan(req: PlanRequest, mine: PriceBook = {}, seed = Date.now(), rounds = 2600): PlanResult {
  const pool = {} as Record<Slot, Recipe[]>;
  for (const s of req.slots) { pool[s] = eligible(req.diet, s, req.maxMins); if (!pool[s].length) return { ok: false, slot: s }; }
  const rand = rng(seed), pick = (s: Slot) => pool[s][Math.floor(rand() * pool[s].length)].id, score = scorer(req, mine), per = req.slots.length;
  let best: PlanMeal[] = [], bestC = { score: Infinity, total: 0 };
  for (let start = 0; start < 2; start++) {
    const cur: PlanMeal[] = [];
    for (let day = 0; day < req.days; day++) for (const slot of req.slots) cur.push({ day, slot, recipeId: pick(slot) });
    let c = score(cur);
    for (let i = 0; i < rounds; i++) {
      const k = Math.floor(rand() * cur.length), was = cur[k];
      // Now and then repeat something already planned, which uses up part-packs.
      const recipeId = rand() < 0.3 ? cur[Math.floor(rand() * req.days) * per + (k % per)].recipeId : pick(was.slot);
      if (recipeId === was.recipeId) continue;
      cur[k] = { ...was, recipeId };
      const nc = score(cur), heat = 6 * (1 - i / rounds) ** 2 + 0.01;
      if (nc.score < c.score || rand() < Math.exp((c.score - nc.score) / heat)) { c = nc; if (c.score < bestC.score) { best = cur.slice(); bestC = c; } } else cur[k] = was;
    }
    if (c.score < bestC.score) { best = cur.slice(); bestC = c; }
  }
  return { ok: true, score: bestC.score, meals: best, total: bestC.total, overBy: Math.max(0, Math.round((bestC.total - req.budget) * 100) / 100) };
}

/** Plans the week, then adds extra protein for anyone the shared meals leave short, as long as the budget holds. */
export function planWeek(req: PlanRequest, mine: PriceBook = {}, seed = Date.now(), rounds = 2600): PlanResult & { people: PlanPerson[] } {
  let people = req.people.map(({ boost: _, ...p }): PlanPerson => p), best = makePlan({ ...req, people }, mine, seed, rounds); if (!best.ok) return { ...best, people };
  for (let pass = 0; pass < 2; pass++) {
    const now = { ...req, meals: best.meals }, checks = people.map(p => proteinCheck(p, now)); if (checks.every(c => c.short < Math.max(4, c.want * 0.04))) break;
    const next = people.map((p, i): PlanPerson => { const { boost: _, ...plain } = p, had = boostNutrients(p).protein ?? 0; return checks[i].short < 4 ? p : { ...plain, boost: boostsFor((checks[i].short + had) * 1.08, p.diet ?? req.diet, req.store, mine) }; });
    const r = makePlan({ ...req, people: next }, mine, seed + pass + 1, rounds); if (!r.ok || r.overBy > best.overBy) break;
    people = next; best = r;
  }
  return { ...best, people };
}

export interface ShopPick { store: StoreId; people: PlanPerson[]; meals: PlanMeal[]; total: number; overBy: number; score: number }
/**
 * Plans the same week at each shop and puts the best first. Shops inside the budget always beat ones over it.
 * Among those, the winner gives the best mix of protein, veg, variety and price; over budget, the cheapest wins.
 */
export function recommendShop(req: PlanRequest, shops: StoreId[], mine: PriceBook = {}, seed = Date.now()): { ok: true; picks: ShopPick[] } | { ok: false; slot: Slot } {
  const picks: ShopPick[] = [];
  for (const store of shops) { const r = planWeek({ ...req, store }, mine, seed, 1600); if (!r.ok) return r; picks.push({ store, people: r.people, meals: r.meals, total: r.total, overBy: r.overBy, score: r.score }); }
  return { ok: true, picks: picks.sort((a, b) => (a.overBy > 0 || b.overBy > 0 ? a.overBy - b.overBy : a.score - b.score)) };
}

/** Other meals that fit the same slot, with what each would do to the total. */
export function swapsFor(plan: Plan, meal: PlanMeal, mine: PriceBook = {}) {
  const now = buildShop(plan, mine).total;
  return eligible(plan.diet, meal.slot, plan.maxMins).filter(r => r.id !== meal.recipeId).map(r => {
    const meals = plan.meals.map(m => (m === meal || (m.day === meal.day && m.slot === meal.slot) ? { ...m, recipeId: r.id } : m));
    return { recipe: r, diff: Math.round((buildShop({ ...plan, meals }, mine).total - now) * 100) / 100 };
  }).sort((a, b) => a.diff - b.diff);
}

export const gbp = (v: number) => `£${v.toFixed(2)}`;
/** "3 eggs", "250g": rounded to something you'd measure in a kitchen. */
export function kitchenAmount(p: Product, g: number): string {
  if (p.piece) {
    const c = Math.max(0.5, Math.round((g / p.piece.g) * 2) / 2);
    const t = Number.isInteger(c) ? String(c) : c === 0.5 ? '½' : `${Math.floor(c)}½`;
    return `${t} ${c <= 1 ? p.piece.one : p.piece.many}`;
  }
  const ml = ['milk', 'soya-milk', 'coconut-milk', 'lf-milk'].includes(p.id) ? 'ml' : 'g';
  return g < 10 ? `${Math.max(1, Math.round(g))}${ml}` : g >= 1000 ? `${(g / 1000).toFixed(1)}${ml === 'ml' ? ' litres' : 'kg'}` : `${Math.round(g / 5) * 5}${ml}`;
}
export function shopAsText(plan: Plan, shop: Shop): string {
  const store = STORES.find(s => s.id === plan.store)!.name;
  return [`${store} shop, about ${gbp(shop.total)}`, ...shop.byAisle.flatMap(a => {
    const l = a.lines.filter(x => !x.have); return l.length ? ['', a.aisle, ...l.map(x => `- ${x.packs} x ${x.product.name} (${x.product.packLabel})`)] : [];
  })].join('\n');
}
