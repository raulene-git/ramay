"""Builds src/data/ukfoods.json from the official UK food table (CoFID 2019, Public Health England, OGL v3).
Usage: python3 scripts/build_foods.py path/to/cofid.xlsx"""
import openpyxl, json, re, sys, os
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wb = openpyxl.load_workbook(sys.argv[1], read_only=True)

def sheet(name):
    it = wb[name].iter_rows(values_only=True)
    head = {str(n): i for i, n in enumerate(next(it))}; next(it); next(it)
    return head, {r[0]: r for r in it if r[0]}

def num(x):
    if x in (None, '', 'N'): return None      # N = present, but no reliable value
    if x == 'Tr': return 0.0                  # trace
    try: return round(float(str(x).strip('()[] ')), 3)
    except ValueError: return None

H, P = sheet('1.3 Proximates'); HI, I = sheet('1.4 Inorganics'); HV, V = sheet('1.5 Vitamins')
staples = {}
for line in open(f'{here}/src/data/staples.txt', encoding='utf8'):
    if line.startswith('#') or not line.strip(): continue
    code, name, serv, extra = line.rstrip('\n').split('|')
    staples[code] = (name, [[s.split('=')[0], float(s.split('=')[1])] for s in serv.split(';')], extra)

def tidy(n):
    n = re.sub(r'\s+', ' ', n).strip()
    n = n.replace('in unsalted water', '').replace(', average', '').replace('capsicum, ', '')
    n = re.sub(r',? ?(un)?fortified', '', n)
    n = re.sub(r'\s+,', ',', n)
    return n.strip(' ,')

SKIP = re.compile(r'weighed (with|as)|infant|children\'s, fort|summer and autumn|winter and spring|Butteroil|dripping, from|palm oil, from|commercial oil, from|^Spirits, 40|^Lager, (standard|premium)$', re.I)
rows, seen = [], {v[0].lower(): 1 for v in staples.values()}
for code, r in P.items():
    g = lambda n: num(r[H[n]])
    kcal = g('Energy (kcal) (kcal)')
    staple = staples.get(code)
    if kcal is None or (not staple and SKIP.search(r[1])): continue
    a, v = I.get(code), V.get(code)
    na = num(a[HI['Sodium (mg)']]) if a else None
    fibre = g('AOAC fibre (g)')
    if fibre is None: fibre = g('NSP (g)')
    name = staple[0] if staple else tidy(r[1])
    key = name.lower()
    vals = [kcal, g('Protein (g)'), g('Carbohydrate (g)'), g('Total sugars (g)'), g('Fat (g)'), g('Satd FA /100g fd (g)'), fibre,
            None if na is None else round(na * 2.5 / 1000, 2),
            num(a[HI['Calcium (mg)']]) if a else None, num(a[HI['Iron (mg)']]) if a else None,
            num(v[HV['Vitamin C (mg)']]) if v else None, num(v[HV['Vitamin D (µg)']]) if v else None]
    vals = [int(x) if x is not None and x == int(x) else x for x in vals]
    if key in seen and not staple: continue
    seen[key] = 1
    row = [code, name, vals, r[3] or '']
    if staple: row += [staple[1], staple[2]]
    rows.append(row)
missing = set(staples) - {r[0] for r in rows}
assert not missing, f'staples not found: {missing}'
json.dump(rows, open(f'{here}/src/data/ukfoods.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(len(rows), 'foods,', len(staples), 'staples,', os.path.getsize(f'{here}/src/data/ukfoods.json') // 1024, 'KB')
