import type { Tag } from '../data/products';
import { TAGS, cleanFood, cleanRoutines, cleanText, cleanTraining, isDay } from './backup';
import { LOCAL_FOODS } from './foods';
import { readAnswer, type Found } from './photofood';
import type { Routine, TrainSetup } from './training';
import { MEALS, type Entry, type Meal } from './types';

/** The code that carries foods from one copy to the other. Whoever wrote it, it's checked like any other answer. */
const MARK = 'RAMAY1:', N = ['kcal', 'protein', 'carbs', 'sugars', 'fat', 'sat', 'fibre', 'salt'] as const;
export const toCode = (foods: Found[]) => MARK + encodeURIComponent(JSON.stringify(foods.map(x => [x.food.name, x.amt, x.food.unit ?? 'g', x.sure ? 1 : 0, x.seen ? 1 : 0, ...N.map(k => x.food.n[k])])));
export function fromCode(text: string): Found[] | null {
  const m = /RAMAY1:([A-Za-z0-9%._~!*'()-]{4,20000})/.exec(text); if (!m) return null;
  try {
    const rows = JSON.parse(decodeURIComponent(m[1])); if (!Array.isArray(rows)) return null;
    const r = readAnswer({ items: rows.map(x => (Array.isArray(x) ? { name: cleanText(x[0], 80), search: cleanText(x[0], 60), amount: x[1], unit: x[2] === 'ml' ? 'ml' : 'g', sure: !!x[3], seen: !!x[4], ...Object.fromEntries(N.map((k, i) => [k, x[5 + i]])) } : null)) });
    return r.length ? r : null;
  } catch { return null; }
}

/**
 * A second kind of code carries meals exactly as they were logged, and can bring food likes and notes for the coach.
 * Foods Ramay already knows travel as their id. Everything is checked again on the way in.
 */
export interface Pack { day?: string; meals: Partial<Record<Meal, { food: Entry['food']; amt: number }[]>>; avoid: Tag[]; notes: string[]; tastes: { easy?: boolean; fussyVeg?: boolean }; routines: Routine[]; /** grams a day */ protein?: number; /** let the coach set calories */ coach?: boolean; /** used only when they have no training set-up yet */ setup?: TrainSetup }
const KNOWN = new Map(LOCAL_FOODS.map(f => [f.id, f])), PACK = 'RAMAY2:';
const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export function toPack(p: { day?: string; meals: Partial<Record<Meal, Pick<Entry, 'food' | 'amt'>[]>>; avoid?: Tag[]; notes?: string[]; tastes?: Pack['tastes']; routines?: Routine[]; protein?: number; coach?: boolean; setup?: TrainSetup }): string {
  const m = Object.fromEntries(MEALS.filter(k => p.meals[k]?.length).map(k => [k, p.meals[k]!.map(e => [KNOWN.get(e.food.id)?.name === e.food.name ? e.food.id : e.food, Math.round(e.amt * 100) / 100])]));
  return PACK + b64(JSON.stringify({ d: p.day, m, a: p.avoid, n: p.notes, t: p.tastes, r: p.routines, p: p.protein, c: p.coach, s: p.setup }));
}
export function fromPack(text: string): Pack | null {
  const at = text.indexOf(PACK); if (at < 0 || text.length > 200000) return null;
  try {
    const j = JSON.parse(unb64(text.slice(at + PACK.length).replace(/\s+/g, '').match(/^[A-Za-z0-9_-]+/)![0])), meals: Pack['meals'] = {}; let n = 0;
    for (const k of MEALS) for (const row of Array.isArray(j?.m?.[k]) ? j.m[k].slice(0, 60) : []) {
      const food = typeof row?.[0] === 'string' ? KNOWN.get(row[0]) : cleanFood(row?.[0]), amt = row?.[1];
      if (food && typeof amt === 'number' && amt > 0 && amt <= 20000) { (meals[k] ??= []).push({ food, amt }); n++; }
    }
    const avoid = TAGS.filter(t => Array.isArray(j.a) && j.a.includes(t)), notes = (Array.isArray(j.n) ? j.n.slice(0, 20) : []).map((x: unknown) => cleanText(x, 200)).filter(Boolean);
    const routines = cleanRoutines(j.r), setup = cleanTraining({ setup: j.s }).setup, protein = typeof j.p === 'number' && j.p >= 30 && j.p <= 400 ? Math.round(j.p) : 0;
    return n || avoid.length || notes.length || routines.length || protein || j.c === true ? { routines, ...(setup ? { setup } : {}), ...(protein ? { protein } : {}), ...(j.c === true ? { coach: true } : {}), ...(typeof j.d === 'string' && isDay(j.d) ? { day: j.d } : {}), meals, avoid, notes, tastes: { ...(j.t?.easy === true ? { easy: true } : {}), ...(j.t?.fussyVeg === true ? { fussyVeg: true } : {}) } } : null;
  } catch { return null; }
}
