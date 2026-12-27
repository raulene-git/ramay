import { PRODUCT_BY_ID } from '../data/products';
import type { Diet, Food } from './types';

/**
 * Food filters. Everyday foods are sorted by food group and name, so they only appear when the food itself clearly
 * fits. Anything uncertain (ready meals, homemade dishes, sauces) is left out rather than guessed at.
 * Branded products rely on the labels recorded for them. None of this replaces reading the pack for an allergy.
 *
 * Low FODMAP follows the diet sheets of Cambridge University Hospitals and Gloucestershire Hospitals NHS trusts.
 * Where they differ, the stricter one is used or a portion tip is shown.
 */
export type FilterId = 'drinks' | 'vegetarian' | 'gluten-free' | 'low-fodmap' | 'low-carb' | 'vegan' | 'pescatarian' | 'dairy-free' | 'egg-free' | 'nut-free' | 'high-protein' | 'high-fibre' | 'low-sugar' | 'low-fat' | 'low-salt';
export const FILTERS: { id: FilterId; label: string; hint: string; words: string; main?: boolean }[] = [
  { id: 'drinks', label: 'Drinks', hint: 'Hot, soft and alcoholic', words: 'beer wine alcohol coffee tea juice', main: true },
  { id: 'vegetarian', label: 'Vegetarian', hint: 'No meat or fish', words: 'veggie veg meat free', main: true },
  { id: 'gluten-free', label: 'Gluten free', hint: 'Naturally gluten free or labelled', words: 'coeliac wheat gf', main: true },
  { id: 'low-fodmap', label: 'Low FODMAP', hint: 'Often used for IBS', words: 'fodmap ibs bloating gut fodmas', main: true },
  { id: 'low-carb', label: 'Low carb', hint: '10g or less per 100g', words: 'keto carbohydrate', main: true },
  { id: 'vegan', label: 'Vegan', hint: 'No animal products', words: 'plant based' },
  { id: 'pescatarian', label: 'Pescatarian', hint: 'Fish but no meat', words: 'fish seafood' },
  { id: 'dairy-free', label: 'Dairy free', hint: 'No milk', words: 'lactose milk cheese' },
  { id: 'egg-free', label: 'Egg free', hint: 'No egg', words: 'allergy' },
  { id: 'nut-free', label: 'Nut free', hint: 'No nuts or peanuts', words: 'peanut allergy' },
  { id: 'high-protein', label: 'High protein', hint: 'A fifth or more of its calories', words: 'muscle gym' },
  { id: 'high-fibre', label: 'High fibre', hint: '6g or more per 100g', words: 'fiber gut' },
  { id: 'low-sugar', label: 'Low sugar', hint: '5g or less per 100g', words: 'diabetic sweet' },
  { id: 'low-fat', label: 'Low fat', hint: '3g or less per 100g', words: 'light lean' },
  { id: 'low-salt', label: 'Low salt', hint: '0.3g or less per 100g', words: 'sodium' },
];
export const FILTER = Object.fromEntries(FILTERS.map(f => [f.id, f])) as Record<FilterId, (typeof FILTERS)[number]>;

/** What someone eats decides which filters start switched on. */
export function filtersFor(d: Diet): FilterId[] {
  const f: FilterId[] = []; if (d.style !== 'everything') f.push(d.style);
  if (d.avoid.includes('gluten')) f.push('gluten-free'); if (d.avoid.includes('fodmap')) f.push('low-fodmap'); if (d.avoid.includes('milk')) f.push('dairy-free');
  if (d.avoid.includes('egg')) f.push('egg-free'); if (d.avoid.includes('nuts') || d.avoid.includes('peanut')) f.push('nut-free');
  return f;
}

const MEAT = /\b(beef|steak|lamb|mutton|pork|bacon|ham|gammon|chicken|turkey|duck|goose|venison|veal|meat|sausages?|salami|pepperoni|chorizo|liver|kidney(?! beans)|oxtail|haggis|bolognese|lasagne|carbonara|lard|suet|dripping|gelatine?|gums|pastilles|marshmallows?|jelly|bovril|scotch broth|hot ?dog|frankfurter|spam|pate|consomme|cornish past\w*|mulligatawny|dumplings?|christmas pudding|spotted dick|suet pudding|mincemeat(?!, vegetarian)|trifle|cheesecake|mousse|thai|fu yung|sweet and sour|stock cubes?, (beef|chicken))\b/;
const FISH = /\b(fish|cod|haddock|salmon|tuna|prawns?|shrimps?|crab|lobster|mussels?|anchov\w+|sardines?|mackerel|kipper|scampi|squid|calamari|oysters?|caviar\w*|taramasalata|kedgeree|bouillabaisse|worcestershire|caesar)\b/;
const VEGGIE = /\b(vegetarian|vegan|veggie|vege\w*burger|quorn|meat[- ]free|soya|tofu|tempeh|nut roast|falafel|vegetable suet)\b/;
/** Traditionally made with calf rennet, so not vegetarian. */
const RENNET = /\b(parmesan|gorgonzola|grana|gruyere|pesto)\b/;
const MIXED = /homemade|batter|crumb|coated|sauce|gravy|curry|\bpie|pudding|stuff|soup|casserole|stew(?!ed)|sausage|burger|spread(?!able)|dressing|recipe|flavoured|candied|salad(?! )|and vegetable|with (cream|cheese|butter|milk|egg)|sandwich|takeaway/;
const GLUTEN = /wheat|bread|pasta|spaghetti|noodle|batter|crumb|biscuit|cake|pastry|\bpie|pizza|barley|\brye|malt|\boat|bran\b|couscous|bulgh?ur|semolina|seitan|soy sauce|beer|lager|stout|\bale\b|bitter|shandy|coated|goujons|pattie|self-basting|chinese|savoury|instant drinks|stock|horlicks|ovaltine|flour|gravy|wrap|naan|pitta|bagel|crumpet|muesli|granola|digestive|rusk/;
const DAIRY = /milk|fat spread|margarine|duchesse|croquette|cheese|cheddar|butter(?! ?beans|nut)|cream|yogurt|custard|latte|cappuccino|whey|ghee|chocolate|lassi|horlicks|ovaltine|cocoa powder, made|milkshake|iced coffee|irish|halloumi|feta|mozzarella|quark|parmesan/;
const PLANT_MILK = /soya|almond|oat milk|coconut|peanut butter|cocoa butter|rice milk/;
const NUTS = /\bnuts?\b|almond|cashew|walnut|pecan|pistachio|hazelnut|brazil|macadamia|peanut|marzipan|praline|satay|pesto|granola|nutella/;
/** Single, recognisable foods: safe to describe by what they are. */
const PLAIN = /^(AC|DAM|DAE|DB|DF|DG|DI|F|G|H|J[ACKM]|JK|MA[ACEGI]|MC|ME|CA|O|P|Q|BA|BC|BNE|BL|DRINK)/;
const GF_GRAIN = /^(quinoa|polenta|cornflour|arrowroot|buckwheat|millet|tapioca|sago|rice|basmati|long grain|popcorn|sugar|honey|jam|marmalade|syrup|tofu|quorn pieces|dark chocolate|meringue)\b/;

/* ---------- low FODMAP: a list of what's allowed, everything else is left out ---------- */
const F_OK: RegExp[] = [
  /^(basmati|long grain|red|brown|white)? ?rice\b(?!.*(fried|pudding|egg))/, /^(quinoa|polenta|buckwheat|millet|cornflour|arrowroot|tapioca|gluten free (porridge|penne)|porridge oats, dry|rice cakes|popcorn, (salted|plain))/,
  /^potatoes(?!.*(milk|butter|instant|powder|salad cream))/, /^(aubergine|bamboo shoots|beansprouts|carrots?|chard|courgettes?|cucumber|curly kale|kale|green beans|lettuce|olives|pak choi|parsnips?|pumpkin|radish\w*|rocket|spinach|swede|tomato(es)?|chopped tomatoes|turnips?|water chestnuts|broccoli|ginger|chives|cabbage, (white|red))\b(?!.*(sun|juice|puree|ketchup))/, /^pepper(s)?,? (green|yellow|orange)/,
  /^(oranges?|clementines?|mandarins?|satsumas?|kiwi\w*|lemons?|limes?|melon, (canteloupe|cantaloupe|galia|honeydew)|papaya|paw-?paw|passion fruit|pineapple|rhubarb|grapes|strawberries|blueberries|raspberries|bananas?)\b(?!.*(apple|dried|pear|split|bread|chips|cocktail|squash|cordial))/,
  /^(egg|eggs)\b(?!.*(milk|nog|fu))/, /^(tofu|tempeh|quorn pieces)\b(?!.*(burger|spread|silken))/,
  /^(cheddar cheese|feta|mozzarella|parmesan|butter)(,|$)/, /^cheese, (brie|camembert|edam|cheddar|feta|stilton|blue|danish blue|goats|parmesan|gouda|emmental|mozzarella|red leicester|double gloucester|lancashire|wensleydale|cheshire|gruyere)(?!.*(reduced|spread|rind))/, /^(lactose free|almond milk)/,
  /^(brazil nuts|walnuts|macadamia|peanuts?|peanut butter|pecan|pine nuts|sunflower seeds|pumpkin seeds|sesame seeds|chia|almonds|hazelnuts)\b/, /^(olive oil|vegetable oil|oil,)/, /^(sugar|syrup, (maple|golden)|dark chocolate|soy sauce|mustard|vinegar)\b/,
  /^(water|coffee, black|coffee, infusion, (strong|weak)|coffee, instant, made up with water$|tea, (black|green|chinese)|diet cola|slimline tonic|gin$|vodka|whisky|tequila|gin and slimline|red wine|white wine|prosecco|wine, (rose|white, (medium|sparkling))|lager|bitter beer|beer|pale ale|stout)/,
];
const F_NO = /noodles, |egg noodles|\bbeans, (butter|tinned)|butter beans|beans?,? (tinned|kidney)|black-eye|pigeon peas|kidney beans|split peas|savoury|raisins|curd|goujons|half fat|reduced fat|duchesse|croquette|dry roasted|sweetcure|tendersweet|crispy, chinese|in milk|spread|self-basting|onion|garlic|leek|shallot|homemade|sauce|curry|\bpie|batter|crumb|coated|flour|honey|apple|soup|stuffed|marinad|glaze|flavour|stewed with|chutney|pickle|fried in (egg|batter)|sun-?dried/;
/** Portion tips for foods that stay low FODMAP only in small amounts. */
const TIPS: [RegExp, string][] = [
  [/^banana/, 'Choose a firm one. Very ripe bananas are higher'], [/^strawberr/, 'Keep to about 4'], [/^blueberr/, 'Keep to about 20'], [/^raspberr/, 'Keep to about 10'], [/^grapes/, 'Keep to about 6'],
  [/^(almonds|hazelnuts)/, 'Keep to 10 or fewer'], [/^(orange|pineapple).*juice/, 'Keep to 100ml'], [/^broccoli/, 'Eat the heads, go easy on the stalks'], [/^cherry tomato/, 'Keep to a small handful'], [/^quorn/, 'Check for onion and garlic'], [/^(peanut butter|walnuts|peanuts|pecan|brazil)/, 'Keep to a small handful'],
];
const plainMeat = (f: Food) => /^(MAC|MAE|MAG|MAI|MAA|MCA|MCC|MCE|MCG|MCI|MCK|MCM|MCO|MEA|MEC|MEE|JA|JK|JM)/.test(f.group ?? '');

/**
 * Most branded entries carry no diet labels, so vegetarian is judged by name. When a dish could go either way (a curry,
 * a pie, jelly sweets), it's left out unless the name says it's meat free.
 */
const MEAT2 = /\b(mince|minced|wings?|drumsticks?|rashers?|pancetta|prosciutto|parma|serrano|iberico|bresaola|pastrami|peperami|biltong|jerky|brisket|ribs?|nduja|mortadella|black pudding|white pudding|saveloys?|pork|bratwurst|bockwurst|wurst|scratchings|crackling|foie|burgers?|meatballs?|kofta|kebabs?|koftas|doner|gyros|shawarma|donner|nuggets?|goujons?|kievs?|hot dogs?|hotdogs?|toad|carne|carnitas|birria|broth|bone|rabbit|pheasant|quail|poussin|tikka|masala|korma|jalfrezi|madras|bhuna|balti|dopiaza|rogan|vindaloo|biryani|curry|pies?|past(y|ies)|casserole|hotpot|stew|paella|jambalaya|ramen|gyoza|dumplings|wontons?|fajitas?|enchiladas?|chilli con|moussaka|cottage|shepherds?|cumberland|lincolnshire|chipolatas?|stuffing|gravy|bisto|oxo|haribo|sweets|gumm(y|ies)|gelatin|jell(y|ies)|percy|turkish|mallows?|rillettes|terrine|pui|porc|vita(?! (coco|hit|weat))|carnati|cabanos|parizer|crenvursti|salam(?! de biscui)|sunca|muschi|slanina|kaiser|jambon|poulet|collagen|bouillon|meat)\b/;
const FISH2 = /\b(sea ?bass|trout|pollock|basa|sole|plaice|whitebait|sprats?|clams?|seafood|roe|hake|halibut|herrings?|monkfish|octopus|eel|surimi|sushi|cockles|tilapia|bream|pilchards?|whelks?|langoustines?|scallops?|nigiri|poke|ton|somon|macrou|hering|peste|crap|icre|nduja|fish sauce)\b/;
/** Parts of words, so plurals, joined words and other languages are caught. */
const MEAT3 = /canard|boeuf|saucis|viande|lardon|kaban|salam[eio]|kielbas|frank-?(fu)?r?t?er\b|frankf|frankur|franks in|hamburger|beefburger|steaks|burgers|wurst|kasslo|bolog|lasagn|ragu\b|meat(?!less)|beef|bacon|chicken|\bchicks?\b(?! ?peas?)|turkey|puten|huhn|hahn|poul[ae]|pollo|cerdo|porco|porky|jamb?on|hambl|\bhaml|\bhamt|snackingham|snackalami|schinken|speck\b|chori[sz]o|pep+eroni|quarter pounder|duck(?!weed)|duck?ling|pigs|\bpig\b|fillets?\b|\bthighs?\b|breasts?\b|mach?erel|schouder|\bcoq\b|antipasto|deli slices|protein pot|cured|\box\b(?!ford)|oxtail|venison|goose(?!berr)|fridge raid|serious pig|wieprz|drobi|kurcz|desrel|vistien|\bkalb|\brind|schwein|geflugel|gibier|cheesesteak|sasuge|jellybab|trifles?|panna ?cot|cheesecakes?|mousses?|gelatina|marsham|marshm|chew(s|its|ies|y (fruit|dragees|assorted))|hi-?chew|maoam|starburst|jelly/;
const FISH3 = /tuna|tunna|thunfisch|tonijn|tunak|fish(?!less)|fisch(?!li)|makre|mack[ae]r|sardin|anchov|anchoa|salm(on|ao)|lachs|kippers?|crevette|prawn|shrimp|crab(?!ap)|poulpe|calamar|colin d|cabillaud|hareng|sled|john we[sd]t|haddock|\bcod\b|mussel|oyster(?! mush)|squid|hamsi/;
const MEATLESS = /\b(vegetarian|vegan|veggie|quorn|meat.?free|meatless|plant|tofu|falafel|beanburger|linda mccartney|beyond|this isnt|chickn|no chicken|chicken.?less|soya mince|de post|fara carne)\b/;
const RENNET2 = /\b(parmesan|parmigiano|reggiano|grana|pecorino|gorgonzola|gruyere|manchego|pesto|worcester\w*|caesar|carbonara)\b/;
const flat = (f: Food) => `${f.name} ${f.brand ?? ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '');
const byName = (f: Food, fishOk: boolean) => { const s = flat(f), ok = MEATLESS.test(s) && !/\b(chicken|beef|pork|bacon|ham|turkey|lamb) (and|&)/.test(s); return !RENNET2.test(s) && (ok || (!MEAT.test(s) && !MEAT2.test(s) && !MEAT3.test(s) && (fishOk || (!FISH.test(s) && !FISH2.test(s) && !FISH3.test(s))))); };
/** Shown beside the results when filters rest on the product's name. */
export const judgedByName = (f: Food) => (f.src === 'online' || f.src === 'us') && !f.labels?.length;

const nameOf = (f: Food) => f.name.toLowerCase();
export const isDrink = (f: Food) => f.group === 'DRINK' || (f.unit === 'ml' && !/undiluted|powder|condensed|evaporated|colostrum|human/.test(nameOf(f))) || !!f.labels?.includes('en:beverages') || (f.src === 'restaurant' && /flat white|latte|cappuccino/i.test(f.name));
export const fodmapTip = (f: Food) => (suits(f, 'low-fodmap') ? TIPS.find(([r]) => r.test(nameOf(f)))?.[1] ?? null : null);

export function suits(f: Food, id: FilterId): boolean {
  const s = nameOf(f), n = f.n, g = f.group ?? '', wet = isDrink(f);
  const max = (v: number | null, solid: number, drink: number, portion: number) => v != null && v <= (f.basis === 'portion' ? portion : wet ? drink : solid);
  switch (id) {
    case 'drinks': return wet;
    case 'low-carb': return max(n.carbs, 10, 2.5, 20);
    case 'low-sugar': return max(n.sugars, 5, 2.5, 10);
    case 'low-fat': return max(n.fat, 3, 1.5, 6);
    case 'low-salt': return max(n.salt, 0.3, 0.3, 0.6);
    case 'high-protein': return n.protein != null && n.kcal > 0 && (n.protein * 4) / n.kcal >= 0.2 && n.protein >= (wet ? 2.5 : 5);
    case 'high-fibre': return n.fibre != null && n.fibre >= 6;
  }
  if (f.src === 'custom') return true;                                       // your own foods are always shown
  if (f.src === 'online') {
    const has = (...x: string[]) => x.some(v => f.labels?.includes(v)), vegan = has('en:vegan', 'en:vegan-society-approved', 'en:the-vegan-society');
    switch (id) {
      case 'vegan': return vegan;
      case 'vegetarian': return vegan || has('en:vegetarian', 'en:vegetarian-society-approved') || byName(f, false);
      case 'pescatarian': return vegan || byName(f, true) || has('en:vegetarian', 'en:vegetarian-society-approved') || (has('en:seafood', 'en:fishes') && !MEAT.test(s));
      case 'gluten-free': return has('en:no-gluten', 'en:gluten-free');
      case 'dairy-free': return vegan || has('en:no-milk', 'en:dairy-free');
      case 'egg-free': return vegan || has('en:no-eggs');
      case 'nut-free': return has('en:no-nuts', 'en:nut-free');
      case 'low-fodmap': return has('en:low-fodmap', 'en:fodmap-friendly');
    }
  }
  if (f.src === 'us') return id === 'vegetarian' ? byName(f, false) : id === 'pescatarian' ? byName(f, true) : false;
  if (f.src === 'dish') return id === 'vegan' ? f.veg === 'vegan' : id === 'vegetarian' ? f.veg === 'vegan' || f.veg === 'vegetarian' : id === 'pescatarian' ? !!f.veg : id === 'dairy-free' || id === 'egg-free' ? f.veg === 'vegan' : false;
  if (f.src === 'own-brand') {
    const tags = PRODUCT_BY_ID[f.id.slice(4)]?.tags ?? [], no = (...x: string[]) => !tags.some(t => x.includes(t)), meatless = no('beef', 'pork', 'poultry');
    switch (id) {
      case 'pescatarian': return meatless; case 'vegetarian': return meatless && no('fish', 'shellfish'); case 'vegan': return meatless && no('fish', 'shellfish', 'milk', 'egg', 'honey');
      case 'gluten-free': return no('gluten'); case 'dairy-free': return no('milk'); case 'egg-free': return no('egg'); case 'nut-free': return no('nuts', 'peanut'); case 'low-fodmap': return no('fodmap');
    }
  }
  if (f.src === 'restaurant') {
    if (id === 'vegan') return f.veg === 'vegan'; if (id === 'vegetarian') return f.veg === 'vegan' || f.veg === 'vegetarian'; if (id === 'pescatarian') return !!f.veg || (FISH.test(s) || /sushi|filet-o-fish/.test(s)) && !MEAT.test(s);
    return id === 'dairy-free' || id === 'egg-free' ? f.veg === 'vegan' : false;   // chains cook in shared kitchens, so no other promises
  }
  const veggie = VEGGIE.test(s), animal = /^M/.test(g) || MEAT.test(s), fishy = /^J/.test(g) || FISH.test(s);
  const plain = (PLAIN.test(g) || GF_GRAIN.test(s)) && !MIXED.test(s), dairy = DAIRY.test(s) && !PLANT_MILK.test(s) || (/^B/.test(g) && !PLANT_MILK.test(s)) || (/^OA/.test(g) && /butter/.test(s) && !/cocoa/.test(s));
  switch (id) {
    case 'pescatarian': return (!animal || veggie) && !RENNET.test(s);
    case 'vegetarian': return (veggie || (!animal && !fishy)) && !RENNET.test(s);
    case 'vegan': return /\bvegan\b/.test(s) || (plain && !animal && !fishy && !dairy && !/^C/.test(g) && !/egg|honey|mayonnaise/.test(s));
    case 'gluten-free': return /gluten free/.test(s) || (plain && !GLUTEN.test(s) && !/fried in|build.?up|complan/.test(s));
    case 'dairy-free': return plain && !dairy;
    case 'egg-free': return plain && !/^C/.test(g) && !/egg(?!plant)|mayonnaise|quorn/.test(s);
    case 'nut-free': return plain && !/^G/.test(g) && !NUTS.test(s);
    case 'low-fodmap': return !F_NO.test(s) && (F_OK.some(r => r.test(s)) || (plainMeat(f) && plain && !/canned|smoked haddock|roll|pate/.test(s)));
  }
  return false;
}
export const passes = (f: Food, on: FilterId[]) => on.every(id => suits(f, id));
