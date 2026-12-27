/**
 * Supermarket own-brand catalogue used by the food shop.
 *
 * TO CHANGE A PRICE for everyone: edit the numbers here.
 * TO CHANGE A PRICE for yourself: tap the price in the app's shopping list. The app remembers it per shop.
 *
 * price: [Aldi, Tesco, Asda] in pounds per pack.
 * checked: true  = read from a published own-brand price comparison (pennypea.co.uk) on PRICE_DATE.
 *                  Pack size is the usual own-brand size, as the comparison doesn't always state it.
 *          false = an estimate. The app labels it "est." until you type in the real one.
 * code: row in the official UK food table that supplies the nutrition. Use `nut` when there isn't one
 *       (per 100g: kcal, protein, carbs, sugars, fat, saturates, fibre, salt).
 */
export const PRICE_DATE = '2026-12-26';

export type Tag =
  | 'beef' | 'pork' | 'poultry' | 'fish' | 'shellfish' | 'milk' | 'egg' | 'gluten'
  | 'nuts' | 'peanut' | 'soya' | 'sesame' | 'honey' | 'celery' | 'mustard'
  /** high in FODMAPs at a normal portion */ | 'fodmap';

export type Aisle = 'Fruit & veg' | 'Meat & fish' | 'Dairy & eggs' | 'Bakery' | 'Tins & jars' | 'Rice, pasta & grains' | 'Frozen' | 'Cupboard';
export const AISLES: Aisle[] = ['Fruit & veg', 'Meat & fish', 'Dairy & eggs', 'Bakery', 'Tins & jars', 'Rice, pasta & grains', 'Frozen', 'Cupboard'];

export interface Product {
  id: string; name: string; aisle: Aisle; code?: string; nut?: number[];
  /** usable grams in one pack */ pack: number; packLabel: string;
  /** for things you count rather than weigh */ piece?: { g: number; one: string; many: string };
  price: [number, number, number]; checked: boolean; tags: Tag[];
  /** lasts for weeks, so "I already have it" is offered up front */ cupboard?: boolean;
}

const p = (id: string, name: string, aisle: Aisle, code: string | number[], pack: number, packLabel: string,
  price: [number, number, number], checked: boolean, tags: Tag[] = [], extra: Partial<Product> = {}): Product => ({
  id, name, aisle, pack, packLabel, price, checked, tags,
  ...(typeof code === 'string' ? { code } : { nut: code }), ...extra,
});
const each = (g: number, one: string, many = one + 's') => ({ piece: { g, one, many } });
const CUP = { cupboard: true };

export const PRODUCTS: Product[] = [
  // Meat & fish
  p('chicken-breast', 'Chicken breast fillets', 'Meat & fish', '18-290', 1000, '1kg', [4.24, 7.0, 6.66], true, ['poultry']),
  p('chicken-thigh', 'Chicken thigh fillets, skinless', 'Meat & fish', '18-289', 600, '600g', [3.89, 4.2, 4.15], false, ['poultry']),
  p('beef-mince', 'Beef mince, 5% fat', 'Meat & fish', '18-508', 500, '500g', [4.77, 5.13, 5.05], true, ['beef']),
  p('turkey-mince', 'Turkey mince, lean', 'Meat & fish', [115, 24, 0, 0, 2, 0.6, 0, 0.2], 500, '500g', [3.29, 3.6, 3.5], false, ['poultry']),
  p('pork-mince', 'Pork mince, 5% fat', 'Meat & fish', [124, 21, 0, 0, 4.6, 1.7, 0, 0.15], 500, '500g', [2.39, 2.39, 2.45], true, ['pork']),
  p('sausages', 'Pork sausages', 'Meat & fish', '19-510', 454, '8 pack', [1.99, 2.2, 2.15], false, ['pork', 'gluten'], each(57, 'sausage')),
  p('bacon', 'Back bacon medallions', 'Meat & fish', '19-646', 300, '300g', [2.29, 2.6, 2.5], false, ['pork'], each(30, 'rasher')),
  p('ham', 'Sliced cooked ham', 'Meat & fish', '19-496', 125, '125g', [0.82, 0.85, 1.0], true, ['pork']),
  p('salmon', 'Salmon fillets', 'Meat & fish', '16-356', 240, '2 fillets', [3.49, 4.57, 4.29], true, ['fish'], each(120, 'fillet')),
  p('white-fish', 'Frozen white fish fillets', 'Frozen', '16-372', 520, '520g', [2.95, 3.25, 3.2], false, ['fish'], each(104, 'fillet')),
  p('prawns', 'Frozen cooked prawns', 'Frozen', '16-384', 250, '250g', [2.49, 2.75, 2.7], false, ['shellfish']),
  p('tuna', 'Tuna chunks in brine', 'Tins & jars', '16-416', 408, '4 tins', [2.35, 2.6, 2.55], false, ['fish'], each(102, 'tin')),
  // Dairy & eggs
  p('eggs', 'Free range eggs', 'Dairy & eggs', '12-937', 342, '6 eggs', [1.55, 1.85, 1.85], false, ['egg'], each(57, 'egg')),
  p('milk', 'Semi-skimmed milk', 'Dairy & eggs', '12-313', 2340, '4 pints', [1.75, 1.75, 1.75], true, ['milk']),
  p('soya-milk', 'Soya milk, unsweetened', 'Dairy & eggs', '12-524', 1020, '1 litre', [0.89, 0.95, 0.95], false, ['soya']),
  p('greek-yogurt', 'Greek style yogurt', 'Dairy & eggs', '12-555', 500, '500g', [0.95, 0.95, 1.15], true, ['milk']),
  p('skyr', 'Skyr or high protein yogurt', 'Dairy & eggs', [62, 10.8, 4, 4, 0.2, 0.1, 0, 0.1], 450, '450g', [1.39, 1.75, 1.7], false, ['milk']),
  p('cheddar', 'Mature cheddar', 'Dairy & eggs', '12-346', 400, '400g', [2.45, 2.45, 3.2], true, ['milk']),
  p('cottage-cheese', 'Cottage cheese, low fat', 'Dairy & eggs', '12-550', 300, '300g', [0.95, 1.2, 1.15], false, ['milk']),
  p('soft-cheese', 'Soft cheese, light', 'Dairy & eggs', '12-541', 200, '200g', [0.89, 0.95, 1.1], true, ['milk']),
  p('mozzarella', 'Mozzarella', 'Dairy & eggs', '12-360', 125, '125g', [0.62, 0.75, 0.72], false, ['milk']),
  p('feta', 'Salad cheese (feta style)', 'Dairy & eggs', '12-525', 200, '200g', [1.15, 1.35, 1.3], false, ['milk']),
  p('halloumi', 'Halloumi', 'Dairy & eggs', '12-496', 225, '225g', [2.09, 2.4, 2.4], false, ['milk']),
  p('tofu', 'Firm tofu', 'Dairy & eggs', [124, 12.6, 1, 0.5, 7.5, 1.2, 1.5, 0.03], 280, '280g', [1.49, 1.7, 1.7], false, ['soya']),
  p('hummus', 'Hummus, reduced fat', 'Dairy & eggs', [205, 7.2, 13, 0.8, 13, 1.3, 5, 1], 200, '200g', [0.95, 1.2, 1.15], false, ['sesame']),
  p('lf-milk', 'Lactose free semi-skimmed milk', 'Dairy & eggs', [40, 3.6, 2.7, 2.7, 1.7, 1, 0, 0.1], 1030, '1 litre', [1.35, 1.65, 1.6], false, ['milk']),
  p('lf-yogurt', 'Lactose free natural yogurt', 'Dairy & eggs', [65, 4.5, 5, 5, 3, 2, 0, 0.15], 500, '500g', [1.79, 2.1, 2.05], false, ['milk']),
  // Fruit & veg
  p('green-beans', 'Green beans', 'Fruit & veg', '13-514', 200, '200g', [0.85, 1.0, 0.95], false),
  p('oranges', 'Oranges', 'Fruit & veg', '14-327', 700, '5 pack', [1.29, 1.5, 1.45], false, [], each(140, 'orange')),
  p('potatoes', 'White potatoes', 'Fruit & veg', '13-489', 2000, '2kg', [1.32, 1.39, 1.39], true),
  p('sweet-potatoes', 'Sweet potatoes', 'Fruit & veg', '13-463', 1000, '1kg', [1.09, 1.2, 1.18], false),
  p('onions', 'Brown onions', 'Fruit & veg', '13-499', 1000, '1kg', [0.65, 0.95, 0.9], true, [], each(130, 'onion')),
  p('garlic', 'Garlic', 'Fruit & veg', '13-244', 160, '4 bulbs', [0.79, 0.9, 0.85], false, [], each(4, 'clove')),
  p('carrots', 'Carrots', 'Fruit & veg', '13-496', 1000, '1kg', [0.69, 0.75, 0.72], true),
  p('broccoli', 'Broccoli', 'Fruit & veg', '13-502', 350, '350g', [0.75, 0.82, 0.8], false),
  p('peppers', 'Mixed peppers', 'Fruit & veg', [26, 0.9, 5, 4.6, 0.3, 0.1, 1.9, 0.01], 450, '3 pack', [1.26, 2.03, 1.75], true, [], each(150, 'pepper')),
  p('cherry-tomatoes', 'Cherry tomatoes', 'Fruit & veg', '13-519', 250, '250g', [0.67, 0.62, 0.81], true),
  p('cucumber', 'Cucumber', 'Fruit & veg', [14, 1, 1.2, 1.2, 0.1, 0, 0.7, 0], 350, '1 whole', [0.99, 0.99, 0.99], true),
  p('mushrooms', 'Closed cup mushrooms', 'Fruit & veg', '13-505', 300, '300g', [0.96, 0.97, 0.97], true),
  p('spinach', 'Baby spinach', 'Fruit & veg', '13-521', 240, '240g', [1.09, 1.3, 1.25], false),
  p('lettuce', 'Little gem lettuce', 'Fruit & veg', '13-520', 200, '2 pack', [0.75, 0.85, 0.82], false),
  p('courgettes', 'Courgettes', 'Fruit & veg', '13-627', 500, '500g', [1.15, 1.35, 1.3], false),
  p('lemons', 'Lemons', 'Fruit & veg', '14-277', 160, '4 pack', [0.89, 1.2, 0.89], true, [], each(40, 'lemon')),
  p('avocados', 'Avocados', 'Fruit & veg', '14-386', 280, '2 pack', [1.39, 1.6, 1.55], false, [], each(140, 'avocado')),
  p('bananas', 'Bananas', 'Fruit & veg', '14-318', 500, '5 pack', [0.78, 0.85, 0.85], false, [], each(100, 'banana')),
  p('apples', 'Apples', 'Fruit & veg', '14-319', 780, '6 pack', [0.69, 1.59, 0.99], true, [], each(130, 'apple')),
  p('salad', 'Mixed salad leaves', 'Fruit & veg', '13-520', 150, '150g', [0.85, 1.0, 0.95], false),
  // Bakery
  p('bread', 'Wholemeal bread, sliced', 'Bakery', '11-981', 800, '800g', [0.79, 0.55, 0.55], true, ['gluten', 'soya'], each(40, 'slice')),
  p('wraps', 'Plain tortilla wraps', 'Bakery', '11-925', 496, '8 pack', [0.99, 1.4, 1.37], true, ['gluten'], each(62, 'wrap')),
  p('pittas', 'Wholemeal pittas', 'Bakery', [235, 9, 43, 2.5, 1.5, 0.3, 6.5, 0.9], 360, '6 pack', [0.65, 0.75, 0.72], false, ['gluten'], each(60, 'pitta')),
  p('bagels', 'Bagels', 'Bakery', '11-970', 425, '5 pack', [0.95, 1.1, 1.1], false, ['gluten'], each(85, 'bagel')),
  // Tins & jars
  p('chopped-tomatoes', 'Chopped tomatoes', 'Tins & jars', '13-530', 400, '400g tin', [0.43, 0.43, 0.43], true),
  p('baked-beans', 'Baked beans', 'Tins & jars', '13-532', 410, '410g tin', [0.26, 0.27, 0.27], true),
  p('kidney-beans', 'Red kidney beans', 'Tins & jars', '13-660', 240, '400g tin', [0.33, 0.33, 0.33], true),
  p('chickpeas', 'Chickpeas', 'Tins & jars', '13-670', 240, '400g tin', [0.45, 0.45, 0.5], true),
  p('butter-beans', 'Butter beans', 'Tins & jars', '13-559', 240, '400g tin', [0.49, 0.6, 0.58], false),
  p('coconut-milk', 'Coconut milk', 'Tins & jars', '14-889', 400, '400ml tin', [0.75, 0.75, 0.85], true),
  p('pasta-sauce', 'Tomato pasta sauce', 'Tins & jars', '17-619', 500, '500g jar', [0.79, 0.56, 0.56], true),
  p('sweetcorn', 'Sweetcorn', 'Tins & jars', '13-529', 165, '200g tin', [0.42, 0.5, 0.48], false),
  p('pesto', 'Green pesto', 'Tins & jars', '17-622', 190, '190g jar', [0.99, 1.2, 1.15], false, ['milk', 'nuts'], CUP),
  // Grains
  p('basmati', 'Basmati rice', 'Rice, pasta & grains', '11-857', 1000, '1kg', [1.79, 1.79, 1.85], true, [], CUP),
  p('long-grain', 'Long grain rice', 'Rice, pasta & grains', '11-861', 1000, '1kg', [0.52, 0.52, 0.52], true, [], CUP),
  p('pasta', 'Penne pasta', 'Rice, pasta & grains', '11-716', 500, '500g', [0.69, 0.41, 0.71], true, ['gluten'], CUP),
  p('spaghetti', 'Spaghetti', 'Rice, pasta & grains', '11-716', 500, '500g', [0.28, 0.28, 0.28], true, ['gluten'], CUP),
  p('noodles', 'Medium egg noodles', 'Rice, pasta & grains', '11-719', 250, '250g', [0.69, 0.85, 0.8], false, ['gluten', 'egg']),
  p('rice-noodles', 'Rice noodles', 'Rice, pasta & grains', [360, 7, 80, 0.2, 0.7, 0.2, 1.5, 0.03], 300, '300g', [1.09, 1.25, 1.2], false, [], CUP),
  p('couscous', 'Couscous', 'Rice, pasta & grains', '11-901', 500, '500g', [0.75, 0.9, 0.85], false, ['gluten'], CUP),
  p('red-lentils', 'Red lentils', 'Rice, pasta & grains', '13-657', 500, '500g', [1.09, 1.25, 1.2], false, [], CUP),
  p('oats', 'Porridge oats', 'Rice, pasta & grains', '11-788', 1000, '1kg', [0.9, 0.85, 0.9], true, ['gluten'], CUP),
  p('wheat-biscuits', 'Wheat biscuits cereal', 'Rice, pasta & grains', '11-773', 684, '36 pack', [1.79, 2.0, 1.95], false, ['gluten'], { ...each(19, 'biscuit'), ...CUP }),
  p('granola', 'Granola with nuts', 'Rice, pasta & grains', '11-939', 1000, '1kg', [2.29, 2.5, 2.45], false, ['gluten', 'nuts'], CUP),
  p('gf-oats', 'Gluten free porridge oats', 'Rice, pasta & grains', '11-788', 450, '450g', [1.49, 1.8, 1.75], false, [], CUP),
  p('gf-bread', 'Gluten free sliced bread', 'Bakery', [235, 4.5, 42, 3, 4.5, 0.5, 6, 0.9], 535, '535g', [2.19, 2.5, 2.45], false, ['egg'], each(36, 'slice')),
  p('gf-pasta', 'Gluten free penne', 'Rice, pasta & grains', [355, 7.5, 77, 0.5, 1.5, 0.4, 2, 0.02], 500, '500g', [0.79, 0.95, 0.9], false, [], CUP),
  // Frozen
  p('peas', 'Garden peas', 'Frozen', '13-527', 900, '900g', [1.21, 1.28, 1.7], true),
  p('mixed-veg', 'Frozen mixed vegetables', 'Frozen', '13-543', 1000, '1kg', [0.99, 0.99, 0.98], true),
  p('oven-chips', 'Oven chips', 'Frozen', '13-487', 1500, '1.5kg', [1.65, 1.65, 2.2], true),
  p('frozen-berries', 'Frozen mixed berries', 'Frozen', [40, 0.9, 7, 6.5, 0.2, 0, 4, 0], 500, '500g', [2.29, 2.5, 2.4], false),
  p('meat-free-mince', 'Meat free mince', 'Frozen', [125, 17, 8, 1.5, 2, 0.4, 6, 0.7], 500, '500g', [1.89, 2.1, 2.1], false, ['soya', 'gluten']),
  p('fish-fingers', 'Cod fish fingers', 'Frozen', '16-405', 300, '10 pack', [1.99, 2.3, 2.25], false, ['fish', 'gluten'], each(30, 'fish finger')),
  // Cupboard
  p('veg-oil', 'Vegetable oil', 'Cupboard', '17-686', 920, '1 litre', [1.45, 1.95, 1.65], true, [], CUP),
  p('curry-paste', 'Curry paste', 'Cupboard', '17-720', 200, '200g jar', [1.09, 1.3, 1.25], false, ['mustard'], CUP),
  p('soy-sauce', 'Light soy sauce', 'Cupboard', '17-721', 170, '150ml', [0.55, 0.55, 0.57], true, ['soya', 'gluten'], CUP),
  p('tomato-puree', 'Tomato puree', 'Cupboard', '13-531', 200, '200g', [0.59, 0.59, 0.7], true, [], CUP),
  p('stock-cubes', 'Vegetable stock cubes', 'Cupboard', [230, 10, 25, 5, 9, 4, 2, 45], 120, '12 pack', [0.55, 0.65, 0.62], false, ['celery', 'gluten'], { ...each(10, 'cube'), ...CUP }),
  p('chilli-powder', 'Chilli powder', 'Cupboard', [280, 12, 30, 7, 14, 2.5, 30, 0.5], 45, '45g', [0.59, 0.75, 0.7], false, [], CUP),
  p('mixed-herbs', 'Mixed herbs', 'Cupboard', [265, 9, 40, 4, 7, 2.5, 30, 0.1], 18, '18g', [0.49, 0.7, 0.65], false, [], CUP),
  p('smoked-paprika', 'Paprika', 'Cupboard', [280, 14, 20, 10, 13, 2, 35, 0.2], 45, '45g', [0.59, 0.75, 0.7], false, [], CUP),
  p('honey', 'Clear honey', 'Cupboard', '17-050', 340, '340g', [0.74, 0.74, 0.74], true, ['honey'], CUP),
  p('peanut-butter', 'Peanut butter', 'Cupboard', '14-892', 340, '340g', [0.95, 0.95, 0.97], true, ['peanut'], CUP),
  p('almonds', 'Almonds', 'Cupboard', '14-896', 200, '200g', [1.89, 2.1, 2.05], false, ['nuts'], CUP),
  p('mayo', 'Light mayonnaise', 'Cupboard', [270, 0.7, 7, 4, 26, 2.2, 0.3, 1.5], 480, '500ml', [0.77, 0.77, 0.77], true, ['egg', 'mustard'], CUP),
  p('rice-cakes', 'Rice cakes', 'Cupboard', [383, 8, 80, 0.8, 3, 0.7, 3.5, 0.1], 130, '130g', [0.55, 0.65, 0.62], false, [], each(8, 'rice cake')),
];
/** From NHS low FODMAP diet sheets. Foods that are fine only in small amounts are treated as high. */
const HIGH_FODMAP = ['sausages', 'fish-fingers', 'milk', 'soya-milk', 'greek-yogurt', 'skyr', 'cottage-cheese', 'soft-cheese', 'halloumi', 'hummus', 'sweet-potatoes', 'onions', 'garlic', 'peppers', 'cherry-tomatoes', 'mushrooms', 'avocados', 'apples',
  'bread', 'wraps', 'pittas', 'bagels', 'baked-beans', 'kidney-beans', 'chickpeas', 'butter-beans', 'coconut-milk', 'pasta-sauce', 'sweetcorn', 'pesto', 'pasta', 'spaghetti', 'noodles', 'couscous', 'red-lentils', 'wheat-biscuits', 'granola',
  'peas', 'mixed-veg', 'frozen-berries', 'meat-free-mince', 'curry-paste', 'stock-cubes', 'chilli-powder', 'honey', 'almonds'];
PRODUCTS.forEach(x => { if (HIGH_FODMAP.includes(x.id)) x.tags.push('fodmap'); });
export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map(x => [x.id, x]));

/**
 * Aldi, Tesco and Asda have item prices above. The rest are worked out from how each shop's total compared with
 * Tesco and Asda on the same 65-item own-brand basket on PRICE_DATE (Lidl: from an Aldi comparison), so treat
 * them as a guide.
 */
export type StoreId = 'aldi' | 'lidl' | 'tesco' | 'asda' | 'sainsburys' | 'morrisons' | 'waitrose';
export const STORES: { id: StoreId; name: string; own: boolean; from: (p: [number, number, number]) => number }[] = [
  { id: 'aldi', name: 'Aldi', own: true, from: p => p[0] },
  { id: 'lidl', name: 'Lidl', own: false, from: p => p[0] * 1.035 },
  { id: 'tesco', name: 'Tesco', own: true, from: p => p[1] },
  { id: 'asda', name: 'Asda', own: true, from: p => p[2] },
  { id: 'sainsburys', name: "Sainsbury's", own: false, from: p => ((p[1] + p[2]) / 2) * 1.05 },
  { id: 'morrisons', name: 'Morrisons', own: false, from: p => ((p[1] + p[2]) / 2) * 1.106 },
  { id: 'waitrose', name: 'Waitrose', own: false, from: p => ((p[1] + p[2]) / 2) * 1.39 },
];
