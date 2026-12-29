import type { Activity, Body, Entry, Food, Goal, Nutrients } from './types';

export const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, sugars: 0, fat: 0, sat: 0, fibre: 0, salt: 0, calcium: 0, iron: 0, vitC: 0, vitD: 0 };
const KEYS = Object.keys(ZERO) as (keyof Nutrients)[];

export function scale(n: Nutrients, by: number): Nutrients {
  const out = {} as Nutrients;
  for (const k of KEYS) (out as any)[k] = n[k] == null ? null : (n[k] as number) * by;
  return out;
}
export function add(a: Nutrients, b: Nutrients): Nutrients {
  const out = {} as Nutrients;
  for (const k of KEYS) out[k] = (a[k] ?? 0) + (b[k] ?? 0);
  return out;
}
export const amountOf = (food: Food, amt: number) => scale(food.n, food.basis === 'g' ? amt / 100 : amt);
export const entryTotal = (e: Entry) => amountOf(e.food, e.amt);
export const sumEntries = (es: Entry[]) => es.reduce((t, e) => add(t, entryTotal(e)), ZERO);

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;
/** NHS adult ranges. */
export function bmiBand(v: number): { label: string; key: 'under' | 'healthy' | 'over' | 'obese' } {
  if (v < 18.5) return { label: 'Underweight range', key: 'under' };
  if (v < 25) return { label: 'Healthy range', key: 'healthy' };
  if (v < 30) return { label: 'Overweight range', key: 'over' };
  return { label: 'Obese range', key: 'obese' };
}
export const healthyWeight = (cm: number): [number, number] => [18.5 * (cm / 100) ** 2, 24.9 * (cm / 100) ** 2];

export const ACTIVITY: Record<Activity, { x: number; label: string; hint: string }> = {
  low: { x: 1.2, label: 'Mostly sitting', hint: 'Desk job, little exercise' },
  light: { x: 1.375, label: 'Lightly active', hint: 'Exercise 1 to 3 times a week' },
  moderate: { x: 1.55, label: 'Active', hint: 'Exercise 3 to 5 times a week' },
  high: { x: 1.725, label: 'Very active', hint: 'Hard training most days, or a physical job' },
};
export const GOALS: Record<Goal, { label: string; hint: string }> = {
  lose: { label: 'Lose weight', hint: 'A modest cut that keeps protein high' },
  maintain: { label: 'Keep fit', hint: 'Stay around the same weight' },
  tone: { label: 'Tone up', hint: 'Build a bit of muscle, stay lean' },
  bulk: { label: 'Build muscle', hint: 'A small surplus with high protein' },
};

/** Lowest daily target the app will set or accept. */
export const minKcal = (sex: Body['sex']) => (sex === 'male' ? 1500 : 1200);
export const bmr = (b: Body) => 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === 'male' ? 5 : -161); // Mifflin-St Jeor

/** Lowest target you can type in by hand: no crash cuts, and no cut at all below a healthy BMI. */
export function customFloor(b: Body): number {
  const burn = bmr(b) * ACTIVITY[b.activity].x, under = bmi(b.weightKg, b.heightCm) < 18.5;
  return Math.ceil(Math.max(minKcal(b.sex), under ? burn : burn - 650) / 10) * 10;
}

/** Most protein that can be set by hand. More than this has no benefit. */
export const maxProtein = (b: Body) => Math.round(b.weightKg * 3);
export interface Targets {
  kcal: number; protein: number; carbs: number; fat: number; sat: number; sugars: number; fibre: number; salt: number;
  calcium: number; iron: number; vitC: number; vitD: number;
  maintenance: number; recommended: number; weeklyKg: number; goalUsed: Goal; notes: string[];
}

export function targetsFor(b: Body): Targets {
  const base = bmr(b), maintenance = base * ACTIVITY[b.activity].x, v = bmi(b.weightKg, b.heightCm);
  const notes: string[] = [];
  let goal = b.goal, change = 0;

  if (goal === 'lose' && v < 18.5) {
    goal = 'maintain';
    notes.push("Your BMI is below the healthy range, so Ramay won't set a weight-loss target. A GP can talk through what's right for you.");
  }
  if (goal === 'lose') {
    const gentle = b.pace === 'gentle' || v < 21;
    change = -Math.min(maintenance * (gentle ? 0.1 : 0.18), gentle ? 300 : 550);
  } else if (goal === 'tone') {
    if (v < 21) {
      change = Math.max(150, maintenance * 0.08);
      notes.push("You're already slim, so toning means eating slightly more, not less. The extra goes towards muscle.");
    } else if (v >= 27) change = -maintenance * 0.1;
    notes.push('Strength training two or more times a week is what does the toning. Food supports it.');
  } else if (goal === 'bulk' && b.coach) {
    // Small on purpose: enough to build muscle, not enough to lose a lean look.
    change = (v >= 27 ? 0 : Math.min(300, maintenance * 0.1)) + b.coach.adjust;
    notes.push('Your coach set this for gaining muscle and staying lean. It checks your weigh-ins and food every two weeks and corrects it.');
  } else if (goal === 'bulk') {
    change = Math.min(400, maintenance * (v >= 30 ? 0.05 : 0.12));
    notes.push('Pair this with strength training, or the extra is more likely to be stored as fat.');
  } else if (v < 18.5) change = Math.max(150, maintenance * 0.08);

  // Never below the body's resting needs, or the general floor.
  const floor = Math.max(minKcal(b.sex), base);
  let recommended = maintenance + change;
  if (recommended < floor) { recommended = Math.min(floor, Math.max(maintenance, minKcal(b.sex))); }
  recommended = Math.round(recommended / 10) * 10;
  const kcal = b.customKcal ? Math.max(customFloor(b), Math.round(b.customKcal)) : recommended;

  // Protein is based on weight, capped at the top of the healthy range so it stays realistic.
  const ref = Math.min(b.weightKg, healthyWeight(b.heightCm)[1] * 1.1);
  const perKg = { lose: 1.8, maintain: 1.2, tone: 1.6, bulk: 1.8 }[goal];
  const protein = Math.round(b.customProtein ? Math.min(b.customProtein, maxProtein(b), (kcal * 0.4) / 4) : Math.min(ref * perKg, (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return {
    kcal, protein, fat, carbs, sat: b.sex === 'male' ? 30 : 20, sugars: 90, fibre: 30, salt: 6,
    calcium: 700, iron: b.sex === 'female' && b.age < 50 ? 14.8 : 8.7, vitC: 40, vitD: 10,
    maintenance: Math.round(maintenance), recommended, weeklyKg: ((kcal - maintenance) * 7) / 7700, goalUsed: goal, notes,
  };
}

/** Before someone sets a goal, the standard UK adult reference intake (the one on food labels) stands in. */
export const TYPICAL: Targets = { kcal: 2000, protein: 50, carbs: 260, fat: 70, sat: 20, sugars: 90, fibre: 30, salt: 6, calcium: 700, iron: 14.8, vitC: 40, vitD: 10, maintenance: 2000, recommended: 2000, weeklyKg: 0, goalUsed: 'maintain', notes: [] };
export const targetsOr = (b: Body | null) => (b ? targetsFor(b) : TYPICAL);

/* Units */
export const kgToStLb = (kg: number) => { const lb = Math.round(kg * 2.20462); return [Math.floor(lb / 14), lb % 14] as const; };
export const stLbToKg = (st: number, lb: number) => (st * 14 + lb) / 2.20462;
export const cmToFtIn = (cm: number) => { const i = Math.round(cm / 2.54); return [Math.floor(i / 12), i % 12] as const; };
export const ftInToCm = (ft: number, i: number) => (ft * 12 + i) * 2.54;
export const showWeight = (kg: number, metric: boolean) => { if (metric) return `${kg.toFixed(1)} kg`; const [s, l] = kgToStLb(kg); return `${s} st ${l} lb`; };

/* Dates: always the phone's local day */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shiftDay = (key: string, by: number) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + by)); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
