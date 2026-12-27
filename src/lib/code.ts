import { cleanText } from './backup';
import { readAnswer, type Found } from './photofood';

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
