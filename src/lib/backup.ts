import type { Tag } from '../data/products';
import { PRODUCT_BY_ID } from '../data/products';
import { BY_ID } from '../data/exercises';
import type { AccountData } from '../store/app';
import { emptyTraining, type Lift, type Move, type Routine, type Session, type Training } from './training';
import type { Body, DayLog, Diet, Entry, Food, Meal, Nutrients, Template } from './types';

/**
 * A backup is a file from outside the app, so nothing in it is trusted. This rebuilds the data field by field:
 * unknown fields are dropped, text is trimmed, numbers must be real and sensible, and lists have limits.
 * Photos and any file paths are never taken from a backup.
 */
export const MAX_BACKUP_CHARS = 12_000_000;
type Any = Record<string, unknown>;
const obj = (v: unknown): Any => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Any) : {});
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
/** Drops control characters and the invisible ones used to disguise or reverse text. */
export const cleanText = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const one = <T extends string>(v: unknown, of: readonly T[], or: T): T => (of.includes(v as T) ? (v as T) : or);
export const isDay = (k: string) => /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(k);
export const safeId = (v: unknown) => cleanText(v, 160) || Math.random().toString(36).slice(2);

const NUTRIENTS = ['protein', 'carbs', 'sugars', 'fat', 'sat', 'fibre', 'salt', 'calcium', 'iron', 'vitC', 'vitD'] as const;
export const TAGS: Tag[] = ['beef', 'pork', 'poultry', 'fish', 'shellfish', 'milk', 'egg', 'gluten', 'nuts', 'peanut', 'soya', 'sesame', 'honey', 'celery', 'mustard', 'fodmap'];

export function cleanFood(v: unknown): Food | null {
  const f = obj(v), n = obj(f.n), name = cleanText(f.name, 120), kcal = num(n.kcal, 0, 20000);
  if (!name || kcal == null) return null;
  const out = { kcal } as Nutrients;
  for (const k of NUTRIENTS) out[k] = num(n[k], 0, 100000);
  const servings = arr(f.servings, 12).map(s => (Array.isArray(s) ? [cleanText(s[0], 40), num(s[1], 0.01, 10000)] : [])).filter((s): s is [string, number] => !!s[0] && s[1] != null);
  const labels = arr(f.labels, 30).filter((x): x is string => typeof x === 'string' && /^en:[a-z-]{1,40}$/.test(x));
  return {
    id: safeId(f.id), name, src: one(f.src, ['uk-table', 'restaurant', 'own-brand', 'online', 'custom', 'recipe', 'photo', 'dish', 'us'] as const, 'custom'), basis: one(f.basis, ['g', 'portion'] as const, 'g'), n: out, servings,
    ...(cleanText(f.brand, 60) ? { brand: cleanText(f.brand, 60) } : {}), ...(f.unit === 'ml' ? { unit: 'ml' as const } : {}), ...(f.staple === true ? { staple: true } : {}), ...(cleanText(f.group, 8) ? { group: cleanText(f.group, 8) } : {}),
    ...(labels.length ? { labels } : {}), ...(f.veg === 'vegan' || f.veg === 'vegetarian' || f.veg === 'fish' ? { veg: f.veg } : {}),
  };
}
const cleanEntries = (v: unknown): Entry[] => arr(v, 60).flatMap(e => { const x = obj(e), food = cleanFood(x.food), amt = num(x.amt, 0.001, 20000); return food && amt ? [{ id: safeId(x.id), food, amt }] : []; });

function cleanBody(v: unknown): Body | null {
  const b = obj(v), age = num(b.age, 18, 110), heightCm = num(b.heightCm, 120, 230), weightKg = num(b.weightKg, 30, 300);
  if (age == null || heightCm == null || weightKg == null || (b.sex !== 'male' && b.sex !== 'female')) return null;
  const customKcal = num(b.customKcal, 1, 10000), customProtein = num(b.customProtein, 30, 400), c = obj(b.coach), coach = typeof c.on === 'string' && isDay(c.on) ? { on: c.on, adjust: num(c.adjust, -300, 600) ?? 0, ...(cleanText(c.why, 200) ? { why: cleanText(c.why, 200) } : {}) } : null;
  return { sex: b.sex, age, heightCm, weightKg, activity: one(b.activity, ['low', 'light', 'moderate', 'high'] as const, 'light'), goal: one(b.goal, ['lose', 'maintain', 'tone', 'bulk'] as const, 'maintain'), pace: one(b.pace, ['gentle', 'steady'] as const, 'gentle'), ...(customKcal ? { customKcal } : {}), ...(customProtein ? { customProtein } : {}), ...(coach ? { coach } : {}) };
}
const products = (v: unknown) => arr(v, 300).filter((x): x is string => typeof x === 'string' && Object.hasOwn(PRODUCT_BY_ID, x));
function cleanDiet(v: unknown): Diet {
  const d = obj(v);
  return { style: one(d.style, ['everything', 'pescatarian', 'vegetarian', 'vegan'] as const, 'everything'), avoid: TAGS.filter(t => arr(d.avoid, 30).includes(t)), loved: products(d.loved), never: products(d.never) };
}
const counts = (v: unknown, max: number): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(obj(v)).slice(0, 3000)) { const c = num(x, 0, max); if (c != null && k.length <= 160 && !['__proto__', 'constructor', 'prototype'].includes(k)) out[k] = c; }
  return out;
};

const exOf = (v: unknown) => (typeof v !== 'string' ? null : Object.hasOwn(BY_ID, v) ? v : v.startsWith('my:') && cleanText(v.slice(3), 40) ? 'my:' + cleanText(v.slice(3), 40) : null);
const opening = (x: Any): Pick<Move, 'kg' | 'note'> => { const kg = num(x.kg, 0.5, 600), note = cleanText(x.note, 40); return { ...(kg ? { kg } : {}), ...(note ? { note } : {}) }; };
const range = (x: Any): Pick<Move, 'lo' | 'hi'> => { const lo = num(x.lo, 1, 100) ?? 8; return { lo, hi: Math.max(lo, num(x.hi, 1, 100) ?? 12) }; };
export const cleanRoutines = (v: unknown): Routine[] => arr(v, 12).flatMap(r => {
  const y = obj(r), day = num(y.day, 0, 6), moves: Move[] = arr(y.moves, 14).flatMap(m => { const z = obj(m), ex = exOf(z.ex); return ex ? [{ ex, sets: Math.round(num(z.sets, 1, 10) ?? 3), ...range(z), ...opening(z) }] : []; });
  return moves.length ? [{ id: safeId(y.id), name: cleanText(y.name, 40) || 'Workout', moves, ...(day != null && Number.isInteger(day) ? { day } : {}), ...(y.own === true ? { own: true } : {}) }] : [];
});
function cleanSession(v: unknown): Session | null {
  const x = obj(v), start = num(x.start, 0, 1e14), end = num(x.end, 0, 1e14);
  if (typeof x.date !== 'string' || !isDay(x.date)) return null;
  const lifts: Lift[] = arr(x.lifts, 40).flatMap(l => { const y = obj(l), ex = exOf(y.ex); return ex ? [{ ex, ...range(y), ...opening(y), sets: arr(y.sets, 30).map(s => { const z = obj(s); return { kg: num(z.kg, 0, 600), reps: num(z.reps, 0, 200), done: z.done === true }; }) }] : []; });
  return { id: safeId(x.id), date: x.date, name: cleanText(x.name, 40) || 'Workout', ...(cleanText(x.routineId, 40) ? { routineId: cleanText(x.routineId, 40) } : {}), start: start ?? 0, ...(end ? { end } : {}), lifts };
}
export function cleanTraining(v: unknown): Training {
  const x = obj(v), s = obj(x.setup), days = [...new Set(arr(s.days, 7).filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6))].sort(), t = obj(x.tastes);
  return { ...emptyTraining(),
    setup: days.length && typeof s.start === 'string' && isDay(s.start) ? { days, kit: one(s.kit, ['home', 'dumbbells', 'gym'] as const, 'gym'), level: one(s.level, ['new', 'back', 'steady'] as const, 'new'), mins: num(s.mins, 20, 120) ?? 60, gainKg: num(s.gainKg, 0.5, 20) ?? 4, start: s.start, ...(s.upper === true ? { upper: true } : {}) } : null,
    routines: cleanRoutines(x.routines),
    sessions: arr(x.sessions, 3000).flatMap(y => cleanSession(y) ?? []), active: x.active ? cleanSession(x.active) : null, notes: arr(x.notes, 60).map(n => cleanText(n, 200)).filter(Boolean), tastes: { easy: t.easy === true, fussyVeg: t.fussyVeg === true },
    chat: arr(x.chat, 60).flatMap(c => { const y = obj(c), text = typeof y.text === 'string' ? y.text.slice(0, 4000) : ''; return text ? [{ id: safeId(y.id), me: y.me === true, text }] : []; }) };
}

/** Returns clean data, or null when the file isn't a usable Ramay backup. */
export function readBackup(text: string): Omit<AccountData, 'photos'> | null {
  if (text.length > MAX_BACKUP_CHARS) return null;
  let j: Any; try { j = obj(JSON.parse(text)); } catch { return null; }
  if (j.app !== 'ramay' && j.app !== 'larder') return null;
  const d = obj(j.data), body = cleanBody(d.body);
  if (!body) return null;
  const diary: Record<string, DayLog> = {};
  for (const [k, v] of Object.entries(obj(d.diary)).slice(0, 4000)) {
    if (!isDay(k)) continue;
    const x = obj(v), ml = num(x.ml, 0, 10000), meal = (m: Meal) => cleanEntries(x[m]);
    diary[k] = { breakfast: meal('breakfast'), lunch: meal('lunch'), dinner: meal('dinner'), snacks: meal('snacks'), water: num(x.water, 0, 40) ?? 0, ...(ml != null ? { ml } : {}) };
  }
  const templates: Template[] = arr(d.templates, 300).flatMap(t => { const x = obj(t), name = cleanText(x.name, 60), entries = cleanEntries(x.entries); return name && entries.length ? [{ id: safeId(x.id), name, meal: one(x.meal, ['breakfast', 'lunch', 'dinner', 'snacks'] as const, 'lunch'), entries, uses: num(x.uses, 0, 1e6) ?? 0 }] : []; });
  const foods = (v: unknown, max: number) => arr(v, max).flatMap(f => cleanFood(f) ?? []);
  const weights = arr(d.weights, 4000).flatMap(w => { const x = obj(w), kg = num(x.kg, 30, 300); return typeof x.date === 'string' && isDay(x.date) && kg != null ? [{ date: x.date, kg }] : []; }).sort((a, b) => a.date.localeCompare(b.date));
  return { v: 1, body, diet: cleanDiet(d.diet), metric: d.metric !== false, showNumbers: d.showNumbers !== false, diary, templates, custom: foods(d.custom, 1000), recents: foods(d.recents, 60), uses: counts(d.uses, 1e6), last: counts(d.last, 20000), weights, ...(d.training ? { training: cleanTraining(d.training) } : {}) };
}
