import { WEB } from './platform';
import type { Food } from './types';
import { cleanText } from './backup';
import { findBarcode, loadCatalogue } from './catalogue';
import { plausible, words } from './search';

/**
 * Branded UK products from Open Food Facts (free, crowd-sourced, ODbL licence).
 * Search uses their search service; barcodes use the product API. Their rules: identify the app, and at most
 * 10 searches a minute, so the app only searches online when you press Search, never on each keystroke.
 */
const HEADERS: Record<string, string> = WEB ? {} : { 'User-Agent': 'Ramay/1.0 (personal app)' };   // browsers identify themselves
const FIELDS = 'code,product_name,brands,quantity,serving_size,serving_quantity,nutriments,labels,labels_tags,categories,categories_tags,ingredients_analysis_tags';
const BRANDS = ['tesco', 'aldi', 'lidl', 'asda', 'sainsburys', 'morrisons', 'waitrose', 'iceland', 'heinz', 'warburtons', 'hovis', 'kelloggs', 'walkers', 'cadbury', 'mcvities', 'arla', 'muller', 'birds eye', 'quorn', 'fage', 'alpro', 'grenade', 'huel', 'myprotein'];
/** How Open Food Facts spells a few of them. */
const SLUG: Record<string, string> = { sainsburys: 'sainsbury-s', kelloggs: 'kellogg-s', mcvities: 'mcvitie-s', 'birds eye': 'birds-eye' };

/** Labels the food filters understand. The rest are dropped to keep saved foods small. */
const KEEP = /^en:(vegan|vegetarian|vegan-society-approved|the-vegan-society|vegetarian-society-approved|no-gluten|gluten-free|no-milk|dairy-free|no-eggs|no-nuts|nut-free|low-fodmap|fodmap-friendly|beverages|seafood|fishes)$/;

const n = (v: any): number | null => (v == null || v === '' || isNaN(Number(v)) ? null : Math.round(Number(v) * 100) / 100);

export function fromOff(p: any): Food | null {
  const m = p?.nutriments ?? {};
  let kcal = n(m['energy-kcal_100g']);
  if (kcal == null && m['energy-kj_100g'] != null) kcal = Math.round(Number(m['energy-kj_100g']) / 4.184);
  // Entries list energy twice, in kcal and kJ. If the two disagree badly, one is a typo, so skip it.
  const kj = n(m['energy-kj_100g']);
  if (kcal != null && kj != null && Math.abs(kj / 4.184 - kcal) > Math.max(15, kcal * 0.2)) return null;
  const name = cleanText(String(p?.product_name ?? ''), 120);
  if (!name || kcal == null) return null;
  const rawBrand = Array.isArray(p.brands) ? p.brands[0] : String(p.brands ?? '').split(',')[0];
  let brand = String(rawBrand ?? '').replace(/^[a-z]{2}:/, '').replace(/-s$/, "'s").replace(/-/g, ' ');
  brand = cleanText(brand, 60);
  if (brand && brand === brand.toLowerCase()) brand = brand.replace(/(^|\s)[a-z]/g, c => c.toUpperCase());
  const q = n(p.serving_quantity);
  const servings: [string, number][] = q && q > 0 && q <= 5000 && q !== 100 ? [[cleanText(String(p.serving_size ?? `${q}g`), 28), q]] : [];
  const list = (v: any): string[] => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []), all = [...list(p.labels), ...list(p.labels_tags), ...list(p.categories), ...list(p.categories_tags), ...list(p.ingredients_analysis_tags)];
  const labels = [...new Set(all)].filter(x => KEEP.test(x)), ml = labels.includes('en:beverages') && !/powder/i.test(name);
  const f: Food = {
    ...(labels.length ? { labels } : {}), ...(ml ? { unit: 'ml' as const } : {}), id: 'off:' + String(p.code ?? '').replace(/\D/g, '').slice(0, 14), name: name[0].toUpperCase() + name.slice(1), brand: brand || undefined, src: 'online', basis: 'g', servings,
    n: {
      kcal, protein: n(m.proteins_100g), carbs: n(m.carbohydrates_100g), sugars: n(m.sugars_100g), fat: n(m.fat_100g),
      sat: n(m['saturated-fat_100g']), fibre: n(m.fiber_100g), salt: n(m.salt_100g), calcium: null, iron: null, vitC: null, vitD: null,
    },
  };
  return f;
}

export function buildQuery(input: string): string {
  const text = input.slice(0, 80);
  const clean = text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const brand = BRANDS.find(b => ` ${clean} `.includes(` ${b} `));
  const rest = brand ? clean.replace(brand, '').replace(/\s+/g, ' ').trim() : clean;
  const parts = brand && rest ? [rest, `brands:"xx:${SLUG[brand] ?? brand}"`] : [clean];
  return [...parts, 'countries:"en:united-kingdom"'].join(' ');
}

async function getJson(url: string) {
  const stop = new AbortController(); const t = setTimeout(() => stop.abort(), 12000);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

const url = (q: string) => `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=40&fields=${FIELDS}`;
export async function searchOnline(text: string): Promise<Food[]> {
  let data = await getJson(url(buildQuery(text)));
  // Shops label things inconsistently, so if brand + product finds nothing, look for the product alone.
  if (!data?.hits?.length) {
    const rest = words(text).filter(w => !BRANDS.some(b => words(b).includes(w))).join(' ');
    if (rest) data = await getJson(url(`${rest} countries:"en:united-kingdom"`));
  }
  // Then anywhere in the world, which is how most Romanian and imported products are found.
  if ((data?.hits?.length ?? 0) < 5) { const all = await getJson(url(buildQuery(text).replace(/ countries:.*$/, ''))).catch(() => null); data = { hits: [...(data?.hits ?? []), ...(all?.hits ?? [])] }; }
  return ((data?.hits ?? []) as any[]).map(fromOff).filter((f): f is Food => !!f && plausible(f));
}
export async function lookupBarcode(code: string): Promise<Food | null> {
  if (!/^\d{8,14}$/.test(code)) return null;                                // QR codes and other text never leave the phone
  await loadCatalogue(); const known = findBarcode(code); if (known) return known;
  const data = await getJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  return data?.product ? fromOff({ ...data.product, code }) : null;
}
