"""
Builds the app's big food lists. Run from the project folder:  python3 scripts/build_catalogue.py <folder with the downloads>
Needs lethio.csv.gz and l.sqlite (github.com/TerjeRu/lethio-food-db, from Open Food Facts, ODbL) and tempolife-foods.csv
(npm tempo-food-db, USDA and TempoLife, CC-BY-4.0).
Writes src/data/dishes.json and src/data/catalogue.json (one line per product, kept as text so phones load it quickly).
"""
import csv, gzip, json, re, sqlite3, statistics, sys, unicodedata, collections, pathlib
sys.path.insert(0, 'scripts')
from dishes import ING, EXTRA_ING, RO, WORLD, TYPICAL
D = pathlib.Path(sys.argv[1]); csv.field_size_limit(10**9)
uk = {x[0]: x for x in json.load(open('src/data/ukfoods.json'))}
fold = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c)).replace('’', "'")
r1 = lambda v: round(v, 1)
def fits(k, p, c, f, fi=0, a=False):
    e = p * 4 + c * 4 + f * 9 + (fi or 0) * 2
    return 0 <= k <= 905 and p + c + f <= 106 and (a or abs(e - k) <= max(25, k * .25))

# ---------- dishes from ingredients ----------
def figures(i):
    v = ING.get(i) or EXTRA_ING.get(i)
    if isinstance(v, str): v = uk[v][2][:8]
    return [x or 0 for x in v]
dishes = []
for region, text in (('ro', RO), ('', WORLD)):
    for line in text.strip().splitlines():
        name, words, veg, serv, keep, items = line.split('|'); items = items.split(); t = [0] * 8; w = 0
        for i, g in zip(items[::2], items[1::2]):
            g = float(g); w += g
            for k, x in enumerate(figures(i)): t[k] += x * g / 100
        n = [x / (w * float(keep)) * 100 for x in t]; n = [round(n[0])] + [r1(x) for x in n[1:7]] + [round(n[7], 2)]
        assert fits(n[0], n[1], n[2], n[4], n[6]), (name, n)
        label, g = serv.strip().rsplit(',', 1); dishes.append([name, words + (' romanian romania' if region else ''), veg, label, float(g), n])

# ---------- branded products ----------
label = {i: (l, g) for i, l, g in sqlite3.connect(D / 'l.sqlite').execute('select food_id,label,grams from food_servings where is_default=1')}
RO_BRANDS = set('napolact|covalact|zuzu|delaco|boromir|cristim|cris-tim|caroli|ursus|timisoreana|borsec|la dorna|heidi|kandia|poiana|scandia|albalact|prodlacta|raureni|topoloveni|ciuc|agricola|angelli|sergiana|artesana|vel pitar|hanul boieresc|matache macelaru|aqua carpatica|sanovita|dobrogea|fagaras|laptaria cu caimac|gusturi romanesti|camara noastra|nutline|elmas|chio|alka'.split('|'))
SAME = {'sainsburys': "Sainsbury's", 'by sainsburys': "Sainsbury's", 'sainsbury': "Sainsbury's", 'marks & spencer': 'M&S', 'marks and spencer': 'M&S', 'm&s food': 'M&S', 'marks & spencer food': 'M&S', 'co op': 'Co-op', 'coop': 'Co-op', 'the co-op': 'Co-op', 'waitrose & partners': 'Waitrose', 'nestle': 'Nestlé', 'kelloggs': "Kellogg's", 'mcvities': "McVitie's", 'coca cola': 'Coca-Cola', 'cris-tim': 'Cris-Tim', 'cristim': 'Cris-Tim', 'lays': "Lay's", 'hartleys': "Hartley's", 'muller': 'Müller', 'pg tips': 'PG Tips', 'asda': 'Asda', 'tesco': 'Tesco', 'aldi': 'Aldi', 'lidl': 'Lidl', 'morrisons': 'Morrisons', 'hp': 'HP', '7 days': '7 Days', '7up': '7UP'}
def brand_of(s):
    b = re.sub(r'\s+', ' ', s.split(',')[0]).strip().replace('’', "'"); k = fold(b).replace("'", '')
    if k in SAME: return SAME[k]
    if re.search(r'https?:|www\.|[^\x00-\u024f]', b) or len(b) > 40: return ''
    return b.title().replace("'S", "'s") if b and (b.islower() or (b.isupper() and len(b) > 4)) else b
def name_of(s, b):
    s = re.sub(r'\s+', ' ', s).strip(' -–,.').replace('’', "'")
    s = re.sub(r'\s*[-,(]?\s*\b\d+([.,]\d+)?\s?(g|gr|kg|ml|cl|l|litres?)\b\)?\.?$', '', s, flags=re.I).strip(' -–,.(') or s
    if s.isupper() and len(s) > 4: s = s.capitalize()
    return s[:1].upper() + s[1:]
DRINK = re.compile(r'\b(cola|coke|coca.cola|pepsi|fanta|sprite|7up|lemonade|juice|squash|cordial|energy( drink)?|(still|sparkling|spring|mineral|flavoured|coconut|tonic|soda) water|beer|lager|cider|ipa|pale ale|stout|smoothie|iced? tea|ice(d)? coffee|iced latte|kombucha|milkshake|kefir|oat drink|(oat|almond|soya?|coconut|skimmed|whole) milk|suc|bere|apa minerala|limonada|lapte)\b')
NOT_DRINK = re.compile(r'\b(in (tomato |own |lemon |natural |apple |grape |pineapple |fruit )*juice|sweets?|gums?|bar|powder|yog\w*|tuna|butternut|bottles|chocolate milk bar|jelly|cheese|bread|salmon|mackerel|batter\w*|pie|iaurt|acru|battered|chunks|slices|pieces|condensed|cereal|ice cream|loll\w+)\b')
rows, seen, drop = [], {}, collections.Counter()
for x in csv.DictReader(gzip.open(D / 'lethio.csv.gz', 'rt')):
    ro = x['country'] == 'RO' or fold(x['brand'].split(',')[0]) in RO_BRANDS and x['country'] in ('RO', 'MD', 'BG', 'HU', 'DE', 'IT', 'ES', 'FR', 'BE', 'AT')
    if x['country'] not in ('UK', 'IE') and not ro: continue
    b = brand_of(x['brand']); name = name_of(x['name'], b)
    if len(name) < 3 or len(name) > 90 or re.search(r'[^\x00-\u024f\u2010-\u2026€™®°½¼¾]', name) or re.search(r'\b(test|unknown|xxx)\b|dog food|cat food|toothpaste|shampoo', name, re.I): drop['name'] += 1; continue
    if re.fullmatch(r"(by )?(tesco|asda|aldi|lidl|sainsbury'?s?|waitrose|morrisons|m&s( food)?|marks (and|&) spencer|co-?op|iceland|ocado|spar|dunnes( stores)?)( finest| essential| deluxe)?", fold(name)): drop['name'] += 1; continue
    f = lambda k: float(x[k]) if x[k] else None
    n = [f('kcal_100g'), f('protein_100g'), f('carbs_100g'), f('sugar_100g'), f('fat_100g'), f('sat_fat_100g'), f('fiber_100g'), None if not x['sodium_100g'] else f('sodium_100g') * 2.5]
    ml = x['nutrition_basis'] == 'ml' or bool(n[0] <= 110 and DRINK.search(fold(name)) and not NOT_DRINK.search(fold(name)))
    if n[7] is not None and n[7] > 100 or not fits(n[0], n[1], n[2], n[4], n[6], ml and n[0] <= 320 and n[4] < 1 and n[0] >= n[1] * 4 + n[2] * 4 - 25): drop['figures'] += 1; continue
    if n[0] == 0 and not re.search(r'water|zero|diet|tea|cola|energy|sugar|drink|fizz|soda|pepsi|coke|monster|sweet|apa', fold(name + b)): drop['zero'] += 1; continue
    if n[3] is not None and n[3] > n[2] + 1: n[3] = None
    if n[5] is not None and n[5] > n[4] + 1: n[5] = None
    n = [round(n[0])] + [None if v is None else r1(v) for v in n[1:7]] + [None if n[7] is None else round(n[7], 2)]
    key = (fold(b), ' '.join(sorted(set(re.findall(r'[a-z0-9%]+', fold(name))) - set(re.findall(r'[a-z0-9%]+', fold(b))))), 'RO' if ro else '')
    full = sum(v is not None for v in n) + (int(x['id']) in label)
    old = next((o for o in seen.get(key, []) if abs(o[3][0] - n[0]) <= max(6, n[0] * .08)), None)
    if old:
        drop['repeat'] += 1
        if full <= old[6]: continue
        rows.remove(old) if False else old.__setitem__(slice(None), [x['barcode'], name, b, n, int(x['id']), ml, full, ro]); continue
    row = [x['barcode'], name, b, n, int(x['id']), ml, full, ro]; seen.setdefault(key, []).append(row); rows.append(row)
print('branded', len(rows), 'romanian', sum(r[7] for r in rows), dict(drop))

# A brand that makes one kind of thing (crisps, say) shouldn't have an entry with half the calories: that's a typing mistake.
by = collections.defaultdict(list)
for r in rows: by[r[2]].append(r)
wrong = set()
for b, g in by.items():
    if not b or len(g) < 6: continue
    mid = statistics.median(r[3][0] for r in g)
    if mid > 200 and sum(abs(r[3][0] - mid) <= mid * .15 for r in g) >= len(g) * .65: wrong |= {id(r) for r in g if r[3][0] < mid * .6 and not re.search(r'dip|salsa|sauce|drink|ice|yog|zero|light|fresh', fold(r[1]))}
print('odd ones out', len(wrong), [(r[1], r[2], r[3][0]) for r in rows if id(r) in wrong][:12]); rows = [r for r in rows if id(r) not in wrong]

# ---------- American foods the UK table lacks ----------
KEEP = {'Valmistoidud', 'Magustoidud ja küpsetised', 'Supid', 'Snäkid ja suupisted', 'Hommikusöögid', 'Leivad ja pagarittooted', 'Kastmed ja maitsed', 'Joogid', 'Puuviljad ja marjad', 'Kartulid ja mugulad', 'Kala ja mereannid', 'Teravili ja pasta', 'Pähklid ja seemned', 'Köögivili', 'Piimatooted'}
us = []
for x in csv.DictReader(open(next(D.rglob('tempolife-foods.csv')))):
    f = lambda k: float(x[k]) if x[k] else None
    if x['source'] != 'usda_sr_legacy' or x['category'] not in KEEP: continue
    name = x['name']
    if re.search(r'infant|babyfood|formula|USDA|commodity|alaska|\braw\b.*(var|fresh)|without salt|unenriched|unprepared|school|military|Navajo|Apache|Hopi|Northern Plains|Shoshone', name, re.I) or len(name) > 90: continue
    n = [f(k) for k in ('calories', 'protein', 'carbs', 'sugar', 'fat', 'saturated_fat', 'fiber', 'salt')]
    if None in (n[0], n[1], n[2], n[4]) or not fits(n[0], n[1], n[2], n[4], n[6], x['category'] == 'Joogid'): continue
    m = re.match(r"^([A-Z][A-Z'’&. ]{3,}),\s*(.+)$", name); b = ''
    if m: b, name = m[1].title().replace("'S", "'s"), m[2]
    us.append(['u' + x['id'], name[:1].upper() + name[1:], b, [round(n[0])] + [None if v is None else r1(v) for v in n[1:7]] + [None if n[7] is None else round(n[7], 2)], 0, False, 0, False])
# ---------- everyday foods: the middle value of matching products ----------
def split(line):
    p = line.split('|', 4); rest, d = p.pop(), 0
    for i, c in enumerate(rest):
        d += (c == '(') - (c == ')')
        if c == '|' and not d: return p + [rest[:i], rest[i + 1:]]
    raise SystemExit(line)
for line in TYPICAL.strip().splitlines():
    name, words, veg, serv, yes, no = split(line); y, z = re.compile(yes), re.compile(no)
    m = [r for r in rows if not r[7] and y.search(fold(r[1])) and not z.search(fold(r[1]))]
    if len(m) < 3: m += [r for r in us if y.search(fold(r[1])) and not z.search(fold(r[1]))]
    if len(m) < 3: print('  too few products for', name, len(m)); continue
    mid = statistics.median(r[3][0] for r in m); near = [r for r in m if abs(r[3][0] - mid) <= max(15, mid * .2)] or m
    n = [statistics.median([r[3][k] for r in near if r[3][k] is not None] or [0]) for k in range(8)]
    n = [round(4 * n[1] + 4 * n[2] + 9 * n[4] + 2 * n[6]) if abs(4 * n[1] + 4 * n[2] + 9 * n[4] + 2 * n[6] - n[0]) > n[0] * .12 else round(n[0])] + [r1(v) for v in n[1:7]] + [round(n[7], 2)]
    label_, g = serv.rsplit(',', 1); dishes.append([name, words, veg, label_, float(g), n]); print(f'  {name}: {n[0]} kcal from {len(m)}') if len(m) < 5 else None

print('american', len(us)); print('dishes', len(dishes))

num = lambda v: '' if v is None else re.sub(r'^0\.', '.', f'{v:g}')
def line(r):
    l, s = label.get(r[4], (None, None)), ''
    if l[0] and 3 <= l[1] <= 1000 and l[1] != 100: s = f'{l[1]:g}'
    return '\t'.join([r[0].lstrip('0'), r[1].replace('\t', ' '), r[2].replace('\t', ' '), '|'.join(map(num, r[3])), s, ('m' if r[5] else '') + ('r' if r[7] else '')]).rstrip('\t')
rows.sort(key=lambda r: (fold(r[2]), fold(r[1])))
pathlib.Path('src/data/catalogue.json').write_text(json.dumps({'text': '\n' + '\n'.join(map(line, rows + us)) + '\n'}, ensure_ascii=False))
pathlib.Path('src/data/dishes.json').write_text('[\n' + ',\n'.join(json.dumps(d, ensure_ascii=False, separators=(',', ':')) for d in dishes) + '\n]\n')
