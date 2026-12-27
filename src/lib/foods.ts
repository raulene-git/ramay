import raw from '../data/ukfoods.json';
import { RESTAURANTS } from '../data/restaurants';
import { DRINKS } from '../data/drinks';
import { PRODUCTS, type Product } from '../data/products';
import dishes from '../data/dishes.json';
import type { Food, Nutrients } from './types';

type Row = [string, string, (number | null)[], string, [string, number][]?, string?];
const LIQUID = /^(P|Q|FC|BA[BEHK]?$)/, NOT_LIQUID = /powder(?!.*made up)|essence/i;
const toN = (v: (number | null)[]): Nutrients => ({
  kcal: v[0] ?? 0, protein: v[1], carbs: v[2], sugars: v[3], fat: v[4], sat: v[5], fibre: v[6], salt: v[7],
  calcium: v[8] ?? null, iron: v[9] ?? null, vitC: v[10] ?? null, vitD: v[11] ?? null,
});
const blank = { calcium: null, iron: null, vitC: null, vitD: null };

export const UK_FOODS: Food[] = (raw as unknown as Row[]).map(([id, name, v, group, servings, extra]) => ({
  id: 'uk:' + id, name, src: 'uk-table', basis: 'g', n: toN(v), servings: servings ?? [], extra, staple: !!servings, group,
  ...(LIQUID.test(group) && !NOT_LIQUID.test(name) || /^(soya milk|milk, soya)/i.test(name) ? { unit: 'ml' as const } : {}),
}));
const byCode = new Map(UK_FOODS.map(f => [f.id.slice(3), f]));

export const RESTAURANT_FOODS: Food[] = RESTAURANTS.map(([brand, name, kcal, protein, carbs, fat, veg]) => ({
  id: `rest:${brand}:${name}`, name, brand, src: 'restaurant', basis: 'portion', veg: veg === 'vg' ? 'vegan' : veg === 'v' ? 'vegetarian' : undefined,
  n: { kcal, protein, carbs, fat, sugars: null, sat: null, fibre: null, salt: null, ...blank }, servings: [['Portion', 1]],
}));

export function productNutrients(p: Product): Nutrients {
  if (p.nut) { const [k, pr, c, su, f, sa, fi, salt] = p.nut; return { kcal: k, protein: pr, carbs: c, sugars: su, fat: f, sat: sa, fibre: fi, salt, ...blank }; }
  return byCode.get(p.code!)!.n;
}
/** Catalogue items the UK table doesn't cover. The others are left out so nothing appears twice. */
const EXTRA_FOODS: Food[] = PRODUCTS.filter(p => p.nut && !['peppers', 'cucumber', 'tofu', 'lf-milk'].includes(p.id)).map(p => ({
  id: 'own:' + p.id, name: p.name, src: 'own-brand', basis: 'g', n: productNutrients(p), staple: true,
  servings: p.piece ? [[`One ${p.piece.one}`, p.piece.g]] : [],
}));

export const DRINK_FOODS: Food[] = DRINKS.map(([name, kcal, protein, carbs, sugars, fat, salt, servings, extra]) => ({
  id: 'drink:' + name, name, src: 'uk-table', basis: 'g', unit: 'ml', group: 'DRINK', servings, extra, staple: true,
  n: { kcal, protein, carbs, sugars, fat, sat: null, fibre: 0, salt, ...blank },
}));

/** Romanian and world dishes worked out from recipes, and everyday foods from the middle value of real products. Made by scripts/build_catalogue.py. */
const VEG = { v: 'vegetarian', vg: 'vegan', f: 'fish' } as const;
export const DISH_FOODS: Food[] = (dishes as unknown as [string, string, string, string, number, number[]][]).map(([name, extra, veg, label, g, v]) => ({
  id: 'dish:' + name, name, extra, src: 'dish', basis: 'g', n: toN(v), servings: [[label, g]], ...(veg ? { veg: VEG[veg as keyof typeof VEG] } : {}),
  ...(/^(socata|kefir|oat milk|iced coffee|kombucha|bubble tea)/i.test(name) ? { unit: 'ml' as const } : {}),
}));

export const LOCAL_FOODS: Food[] = [...UK_FOODS, ...DISH_FOODS, ...DRINK_FOODS, ...EXTRA_FOODS, ...RESTAURANT_FOODS];
