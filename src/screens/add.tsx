import { CameraView, useCameraPermissions } from 'expo-camera';
import { Camera, Pencil, Plus, ScanBarcode, Search, SlidersHorizontal, Trash2, X } from '../ui/icons';
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from 'react-native';
import { LOCAL_FOODS, RESTAURANT_FOODS } from '../lib/foods';
import { amountOf, sumEntries, uid } from '../lib/nutrition';
import { EMBEDDED } from '../lib/platform';
import { lookupBarcode, searchOnline } from '../lib/online';
import { FILTER, FILTERS, filtersFor, fodmapTip, judgedByName, passes, type FilterId } from '../lib/filters';
import { catalogueSize, loadCatalogue, searchCatalogue } from '../lib/catalogue';
import { browse, dedupe, searchFoods, type Group } from '../lib/search';
import type { Entry, Food, Meal, Template } from '../lib/types';
import { MEALS, mealName, useApp, useData } from '../store/app';
import { Btn, Chip, Field, H, IconBtn, Line, Note, NumField, Page, Stepper, T, Toggle, Wrap } from '../ui/kit';
import { useNav, useParams } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';
import { amountText, kcalText } from './today';

export const PREVIEW = EMBEDDED;
/** Foods picked while building a saved meal wait here until the editor takes them. */
export const basket: { items: Entry[] } = { items: [] };

const usual = (f: Food, last?: Record<string, number>): number => last?.[f.id] ?? f.servings[0]?.[1] ?? (f.basis === 'portion' ? 1 : 100);
const sourceTag = (f: Food) => f.src === 'us' ? 'US version' : f.src === 'dish' || f.src === 'restaurant' || f.group === 'DRINK' ? 'approx.' : f.src === 'custom' ? 'yours' : f.src === 'photo' ? 'estimate' : '';

function FoodRow({ g, meal, template, fod }: { g: Group; meal: Meal; template?: boolean; fod?: boolean }) {
  const nav = useNav(), t = useTheme(), { log, say } = useApp(), { showNumbers: numbers, last } = useData(), [open, setOpen] = useState(false), f = g.food, amt = usual(f, last), tip = fod ? fodmapTip(f) ?? '' : '';
  const quick = () => {
    if (template) { basket.items.push({ id: uid(), food: f, amt }); say(`Added ${f.name}`); }
    else { log(meal, [{ food: f, amt }]); say(`Added ${f.name} to ${meal}`); }
  };
  return <>
    <Line style={{ paddingVertical: 6 }}>
      <View style={{ flex: 1 }}><Line label={`${f.name}, details`} onPress={() => nav.navigate('Food', { food: f, meal, template })} style={{ borderBottomWidth: 0, paddingVertical: 2, minHeight: 48 }}>
        <View style={{ flex: 1 }}><T w="mid" lines={2}>{f.name}</T><T size={14} soft lines={tip ? 2 : 1}>{[f.brand, amountText({ food: f, amt }), numbers && kcalText(amountOf(f, amt).kcal), sourceTag(f), tip].filter(Boolean).join(' · ')}</T></View>
      </Line>
        {g.similar.length > 0 && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setOpen(!open)} style={{ paddingBottom: 8 }}><T size={14} w="mid" c={t.accent}>{open ? 'Hide the others' : `${g.similar.length} more nearly the same`}</T></Pressable>}
      </View>
      <IconBtn icon={Plus} label={`Quick add ${f.name}`} bg={t.brandSoft} c={t.dark ? t.ink : t.brand} onPress={quick} />
    </Line>
    {open && g.similar.map(s => <View key={s.id} style={{ paddingLeft: 18 }}><FoodRow g={{ food: s, similar: [] }} meal={meal} template={template} /></View>)}
  </>;
}

type Tab = 'all' | 'meals' | 'out';
export function AddScreen() {
  const nav = useNav(), t = useTheme(), { meal: first, template } = useParams<'Add'>(), data = useData(), { useTemplate, removeTemplate, say } = useApp();
  const [meal, setMeal] = useState<Meal>(first), [q, setQ] = useState(''), [tab, setTab] = useState<Tab>('all'), [online, setOnline] = useState<{ q: string; foods: Food[] } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), run = useRef(0), [on, setOn] = useState<FilterId[]>(() => filtersFor(data.diet)), [size, setSize] = useState(catalogueSize), [more, setMore] = useState(''), slow = useDeferredValue(q.trim());
  useEffect(() => { void loadCatalogue().then(() => setSize(catalogueSize())); }, []);
  const pool = useMemo(() => [...data.custom, ...LOCAL_FOODS], [data.custom]);
  const shown = useMemo(() => { const all = tab === 'out' ? RESTAURANT_FOODS : pool; return on.length ? all.filter(f => passes(f, on)) : all; }, [tab, pool, on]);
  const picking = on.length > 0 && String(on) !== String(filtersFor(data.diet));
  const local = useMemo(() => dedupe(q.trim() ? searchFoods(q, shown, data.uses) : picking && !(tab === 'out' && !on.length) ? browse(shown, data.uses) : []), [q, shown, data.uses, picking, tab, on]);
  const brands = useMemo(() => (size && slow.length > 1 && tab === 'all' ? dedupe(searchCatalogue(slow, 60, f => passes(f, on))) : []), [size, slow, tab, on]);
  const all = more === q, top = all || !brands.length || tab !== 'all' ? local : local.slice(0, 8), someBrands = all ? brands : brands.slice(0, 15), hiddenRows = local.length - top.length + brands.length - someBrands.length;
  const chains = useMemo(() => [...new Set(RESTAURANT_FOODS.filter(f => passes(f, on)).map(f => f.brand!))], [on]);
  const go = async () => {
    const text = q.trim(); if (text.length < 2) return;
    const id = ++run.current; setBusy(true); setErr('');
    try { const foods = await searchOnline(text); if (id === run.current) setOnline({ q: text, foods }); }
    catch { if (id === run.current) setErr(PREVIEW ? "The online search doesn't work inside Claude. It does in the home screen app." : "Couldn't reach the branded product search. Check your connection and try again."); }
    if (id === run.current) setBusy(false);
  };
  const web = useMemo(() => (online && online.q === q.trim() ? dedupe(online.foods.filter(f => passes(f, on) && !brands.some(b => b.food.id === f.id || b.similar.some(s => s.id === f.id)))) : []), [online, q, on, brands]), hidden = online?.q === q.trim() ? online.foods.length - online.foods.filter(f => passes(f, on)).length : 0;
  const templates = [...data.templates].sort((a, b) => b.uses - a.uses).filter(x => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  const showMeals = tab === 'meals' && !template;
  return (
    <Page title={template ? 'Add to your meal' : 'Add food'} close onBack={() => nav.goBack()}
      right={!PREVIEW && <IconBtn icon={ScanBarcode} label="Scan a barcode" onPress={() => nav.navigate('Scan', { meal, template })} />}
      footer={template ? <Btn label="Done" onPress={() => nav.goBack()} /> : undefined}>
      <Field value={q} onChangeText={v => { setQ(v); setErr(''); }} placeholder={tab === 'out' ? 'Chain or dish' : showMeals ? 'Find a saved meal' : 'Search foods, brands, restaurants'} autoCorrect={false} maxLength={80} returnKeyType="search" onSubmitEditing={() => tab === 'all' && void go()} accessibilityLabel="Search foods" />
      {!template && <Wrap>{MEALS.map(m => <Chip key={m} label={mealName(m)} on={m === meal} onPress={() => setMeal(m)} />)}</Wrap>}
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line }}>
        {([['all', 'Everything'], ...(template ? [] : [['meals', 'My meals']]), ['out', 'Eating out']] as [Tab, string][]).map(([k, label]) => (
          <Line key={k} onPress={() => setTab(k)} label={label} style={{ flex: 1, minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, borderColor: tab === k ? t.accent : 'transparent' }}><T w={tab === k ? 'bold' : 'mid'} soft={tab !== k}>{label}</T></Line>))}
      </View>
      {!showMeals && <FilterRow on={on} set={setOn} />}
      {showMeals ? <View>
        {templates.map(x => <TemplateRow key={x.id} x={x} onUse={n => { useTemplate(x, meal, n); say(`Added ${x.name} to ${meal}`); nav.goBack(); }} onEdit={() => nav.navigate('Template', { id: x.id, meal: x.meal })} onDelete={() => removeTemplate(x.id)} numbers={data.showNumbers} />)}
        {!templates.length && <Note>{q ? 'No saved meal with that name.' : 'Save a meal once and add it again with one tap. Build one here, or tap the save icon next to any meal in your diary.'}</Note>}
        <Btn kind="soft" icon={Plus} label="Build a meal" style={{ marginTop: 14 }} onPress={() => { basket.items = []; nav.navigate('Template', { meal, entries: [] }); }} />
      </View> : <View>
        {!q && !picking && tab === 'all' && <Btn small kind="soft" icon={Camera} label="Take a photo of your food" style={{ marginBottom: 16 }} onPress={() => nav.navigate('Photo', { meal, template })} />}
        {!q && !picking && tab === 'all' && (data.recents.length ? <><H size={18}>Recent</H>{dedupe(data.recents).slice(0, 15).map(g => <FoodRow key={g.food.id} g={{ ...g, similar: [] }} meal={meal} template={template} />)}</> : <Note>Try "porridge", "Greggs" or "lager". Foods you eat often move to the top.</Note>)}
        {!q && !picking && tab === 'out' && <Wrap>{chains.map(c => <Chip key={c} label={c} onPress={() => setQ(c)} />)}</Wrap>}
        {!!q && tab === 'all' && !local.length && !brands.length && on.length > 0 && <Note>{`Nothing for "${q.trim()}" that is clearly ${on.map(i => FILTER[i].label.toLowerCase().replace('fodmap', 'FODMAP')).join(' and ')}. Turn a filter off to see everything.`}</Note>}
        {top.map(g => <FoodRow key={g.food.id} fod={on.includes('low-fodmap')} g={g} meal={meal} template={template} />)}
        {!!q && tab === 'out' && !local.length && <Note>That one isn't in the list. Most chains print calories on the menu, so you can add it yourself below.</Note>}
        {!!q && tab === 'all' && someBrands.length > 0 && <View style={{ marginTop: top.length ? 18 : 0 }}><H size={18}>Brands</H>{someBrands.map(g => <FoodRow key={g.food.id} fod={on.includes('low-fodmap')} g={g} meal={meal} template={template} />)}
          {on.some(i => i === 'vegetarian' || i === 'pescatarian') && someBrands.some(g => judgedByName(g.food)) && <T size={13} soft style={{ marginTop: 8 }}>Most of these are judged by name, so check the pack for things like gelatine.</T>}</View>}
        {!!q && hiddenRows > 0 && <Btn small kind="soft" label={`Show ${hiddenRows} more`} style={{ marginTop: 14 }} onPress={() => setMore(q)} />}
        {!!q && tab === 'all' && <View style={{ marginTop: 18, gap: 10 }}>
          {web.length > 0 ? <><H size={18}>From the online search</H>{web.map(g => <FoodRow key={g.food.id} g={g} meal={meal} template={template} />)}<T size={13} soft>From Open Food Facts, a public database. Entries whose numbers don't add up are left out.</T></>
            : busy ? <ActivityIndicator color={t.accent} /> : <>{online?.q === q.trim() && !err && <Note>{hidden ? `${hidden} products were hidden because their labels don't say they fit your filters.` : 'Nothing else found online. Try fewer words, or scan the barcode.'}</Note>}{!!err && <Note>{err}</Note>}<Btn kind="soft" icon={Search} label={`Search online for "${q.trim()}"`} onPress={() => void go()} /></>}
        </View>}
        {(!!q || tab === 'out') && <Btn kind="plain" icon={Pencil} label="Add it yourself" onPress={() => nav.navigate('NewFood', { meal, name: q, template })} />}
      </View>}
    </Page>
  );
}

/** One row of common filters. The rest sit behind More, with a search box. */
function FilterRow({ on, set }: { on: FilterId[]; set: (f: FilterId[]) => void }) {
  const t = useTheme(), [open, setOpen] = useState(false), [find, setFind] = useState(''), flip = (id: FilterId) => set(on.includes(id) ? on.filter(x => x !== id) : [...on, id]);
  const row = [...on, ...FILTERS.filter(f => f.main && !on.includes(f.id)).map(f => f.id)], rest = FILTERS.filter(f => !f.main && (f.label + ' ' + f.words).toLowerCase().includes(find.trim().toLowerCase())), fits = find.trim() ? FILTERS.filter(f => (f.label + ' ' + f.words).toLowerCase().includes(find.trim().toLowerCase())) : rest;
  return <View style={{ gap: 12 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -PAD, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
      <Chip label="More" icon={SlidersHorizontal} onPress={() => { setOpen(!open); setFind(''); }} />{row.map(id => <Chip key={id} label={FILTER[id].label} on={on.includes(id)} onPress={() => flip(id)} />)}</ScrollView>
    {open && <View style={{ backgroundColor: t.card, borderRadius: 18, padding: 14, gap: 12 }}>
      <Field value={find} onChangeText={setFind} placeholder="Search filters, such as lactose or keto" autoCorrect={false} accessibilityLabel="Search filters" />
      {fits.map(f => <Toggle key={f.id} label={f.label} hint={f.hint} on={on.includes(f.id)} onChange={() => flip(f.id)} />)}{!fits.length && <T soft>No filter by that name.</T>}</View>}
    {on.some(i => ['gluten-free', 'low-fodmap', 'dairy-free', 'egg-free', 'nut-free'].includes(i)) && <T size={14} soft>{on.includes('low-fodmap') ? "Based on NHS diet sheets, and portion size matters. Always check the pack for onion, garlic and allergens." : 'Only foods that clearly fit are shown. With an allergy or coeliac disease, always check the pack.'}</T>}
  </View>;
}

function TemplateRow({ x, onUse, onEdit, onDelete, numbers }: { x: Template; onUse: (n: number) => void; onEdit: () => void; onDelete: () => void; numbers: boolean }) {
  const t = useTheme(), [open, setOpen] = useState(false), [n, setN] = useState(1), k = sumEntries(x.entries);
  return <View style={{ borderRadius: 16, backgroundColor: t.card, marginBottom: 10, paddingHorizontal: 14 }}>
    <Line onPress={() => setOpen(!open)} label={x.name} style={{ borderBottomWidth: 0 }}>
      <View style={{ flex: 1 }}><T w="bold">{x.name}</T><T size={14} soft lines={2}>{[numbers && kcalText(k.kcal), x.entries.map(e => e.food.name).join(', ')].filter(Boolean).join(' · ')}</T></View>
      {!open && <Btn small kind="soft" label="Add" onPress={() => onUse(1)} />}
    </Line>
    {open && <View style={{ paddingBottom: 14, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T w="mid">Portion</T><Stepper label="portion" value={n} min={0.25} max={5} step={0.25} show={`x${n}`} onChange={setN} /></View>
      <Btn label={`Add${numbers ? ` ${kcalText(k.kcal * n)}` : ''}`} onPress={() => onUse(n)} />
      <View style={{ flexDirection: 'row', gap: 8 }}><Btn small kind="plain" icon={Pencil} label="Edit" style={{ flex: 1 }} onPress={onEdit} /><Btn small kind="plain" icon={Trash2} label="Delete" style={{ flex: 1 }} onPress={onDelete} /></View>
    </View>}
  </View>;
}

export function FoodScreen() {
  const nav = useNav(), t = useTheme(), { food: f, meal: m0, entryId, amt: a0, template } = useParams<'Food'>(), data = useData(), { log, updateEntry, removeEntry, say } = useApp();
  const portion = f.basis === 'portion', [amt, setAmt] = useState<number | null>(a0 ?? usual(f, data.last)), [meal, setMeal] = useState<Meal>(m0), n = amountOf(f, amt ?? 0), ok = !!amt && amt > 0 && amt <= (portion ? 20 : 5000);
  const save = () => {
    if (template) { basket.items.push({ id: uid(), food: f, amt: amt! }); say(`Added ${f.name}`); }
    else if (entryId) updateEntry(m0, entryId, amt!);
    else { log(meal, [{ food: f, amt: amt! }]); say(`Added ${f.name} to ${meal}`); }
    nav.goBack();
  };
  const src = { 'uk-table': 'Official UK food composition table', dish: 'Typical value, worked out from a recipe or similar products', us: 'US Department of Agriculture. The UK version may differ', restaurant: 'Approximate. Chains change recipes, so check the menu if it matters', 'own-brand': 'Typical supermarket own-brand', online: 'Open Food Facts, a public database. Check against the pack', custom: 'Added by you', photo: 'Estimated from your photo', recipe: 'Worked out from the ingredients' }[f.src], source = f.group === 'DRINK' ? 'Typical for this kind of drink. Brands vary a little' : src;
  const rows: [string, number | null, string][] = [['Protein', n.protein, 'g'], ['Carbohydrate', n.carbs, 'g'], ['  of which sugars', n.sugars, 'g'], ['Fat', n.fat, 'g'], ['  of which saturates', n.sat, 'g'], ['Fibre', n.fibre, 'g'], ['Salt', n.salt, 'g'], ['Calcium', n.calcium, 'mg'], ['Iron', n.iron, 'mg'], ['Vitamin C', n.vitC, 'mg'], ['Vitamin D', n.vitD, 'µg']];
  return (
    <Page title={f.name} onBack={() => nav.goBack()} footer={<><Btn label={entryId ? 'Save' : template ? 'Add to meal' : `Add to ${meal}`} disabled={!ok} onPress={save} />{entryId && <Btn small kind="plain" icon={Trash2} label="Remove" onPress={() => { removeEntry(m0, entryId); nav.goBack(); }} />}</>}>
      {f.brand && <T soft>{f.brand}</T>}
      {data.showNumbers && <H size={46}>{kcalText(n.kcal)}</H>}
      {portion ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T w="bold">Portions</T><Stepper label="portions" min={0.25} max={20} step={0.25} value={amt ?? 1} onChange={setAmt} /></View> : <>
        {f.servings.length > 0 && <Wrap>{f.servings.map(([l, g]) => <Chip key={l} label={l} on={amt === g} onPress={() => setAmt(g)} />)}</Wrap>}
        <NumField label="Amount" suffix={f.unit ?? 'g'} value={amt} onChange={setAmt} /></>}
      {!!fodmapTip(f) && data.diet.avoid.includes('fodmap') && <Note tone="good">{`Low FODMAP: ${fodmapTip(f)!.toLowerCase()}.`}</Note>}
      {!entryId && !template && <Wrap>{MEALS.map(m => <Chip key={m} label={mealName(m)} on={m === meal} onPress={() => setMeal(m)} />)}</Wrap>}
      {data.showNumbers && <View>{rows.filter(r => r[1] != null).map(([l, v, u]) => <Line key={l} style={{ minHeight: 42, paddingVertical: 5 }}><T style={{ flex: 1, paddingLeft: l.startsWith(' ') ? 14 : 0 }} soft={l.startsWith(' ')}>{l.trim()}</T><T w="mid">{`${v! < 10 ? +v!.toFixed(l === 'Salt' ? 2 : 1) : Math.round(v!)}${u}`}</T></Line>)}</View>}
      <T size={14} soft>{source}.</T>
    </Page>
  );
}

export function NewFoodScreen() {
  const nav = useNav(), { meal, name: n0, template } = useParams<'NewFood'>(), { addCustom, log, say } = useApp(), [name, setName] = useState(n0 ?? ''), [per, setPer] = useState<'portion' | 'g'>('portion');
  const [v, setV] = useState<Record<string, number | null>>({}), set = (k: string) => (x: number | null) => setV(o => ({ ...o, [k]: x })), ok = !!name.trim() && v.kcal != null && v.kcal <= (per === 'g' ? 905 : 6000);
  const save = () => {
    const food: Food = { id: 'my:' + uid(), name: name.trim(), src: 'custom', basis: per, servings: per === 'portion' ? [['Portion', 1]] : [], n: { kcal: v.kcal!, protein: v.protein ?? null, carbs: v.carbs ?? null, sugars: null, fat: v.fat ?? null, sat: null, fibre: v.fibre ?? null, salt: v.salt ?? null, calcium: null, iron: null, vitC: null, vitD: null } };
    addCustom(food);
    if (per === 'g') return nav.replace('Food', { food, meal, template });
    if (template) basket.items.push({ id: uid(), food, amt: 1 }); else log(meal, [{ food, amt: 1 }]);
    say(`Added ${food.name}`); nav.goBack();
  };
  return <Page title="Add it yourself" onBack={() => nav.goBack()} footer={<Btn label={per === 'g' ? 'Next, choose the amount' : 'Save and add'} disabled={!ok} onPress={save} />}>
    <Field label="What is it?" value={name} onChangeText={setName} maxLength={60} />
    <Wrap><Chip label="Per portion" on={per === 'portion'} onPress={() => setPer('portion')} /><Chip label="Per 100g" on={per === 'g'} onPress={() => setPer('g')} /></Wrap>
    <NumField label="Calories" suffix="kcal" value={v.kcal ?? null} onChange={set('kcal')} error={per === 'g' && (v.kcal ?? 0) > 905 ? 'No food has more than about 900 kcal per 100g' : undefined} />
    <View style={{ flexDirection: 'row', gap: 10 }}>{[['protein', 'Protein'], ['carbs', 'Carbs'], ['fat', 'Fat']].map(([k, l]) => <NumField key={k} style={{ flex: 1 }} label={l} suffix="g" value={v[k] ?? null} onChange={set(k)} />)}</View>
    <View style={{ flexDirection: 'row', gap: 10 }}>{[['fibre', 'Fibre'], ['salt', 'Salt']].map(([k, l]) => <NumField key={k} style={{ flex: 1 }} label={l} suffix="g" value={v[k] ?? null} onChange={set(k)} />)}</View>
    <T size={14} soft>Only the name and calories are needed. It's saved, so next time just search for it.</T>
  </Page>;
}

export function TemplateScreen() {
  const nav = useNav(), t = useTheme(), p = useParams<'Template'>(), data = useData(), { saveTemplate, say } = useApp(), old = data.templates.find(x => x.id === p.id);
  const [name, setName] = useState(old?.name ?? p.name ?? ''), [items, setItems] = useState<Entry[]>(old?.entries ?? p.entries ?? []), n = sumEntries(items);
  React.useEffect(() => nav.addListener('focus', () => { if (basket.items.length) { const add = basket.items; basket.items = []; setItems(x => [...x, ...add]); } }), [nav]);
  const save = () => { saveTemplate({ id: old?.id ?? uid(), name: name.trim(), meal: old?.meal ?? p.meal, entries: items.map(e => ({ ...e, id: uid() })), uses: old?.uses ?? 0 }); say(`Saved ${name.trim()}. Find it under My meals.`); nav.goBack(); };
  return <Page title={old ? 'Edit saved meal' : 'Save a meal'} onBack={() => nav.goBack()} footer={<Btn label="Save meal" disabled={!name.trim() || !items.length} onPress={save} />}>
    <Field label="Name" value={name} onChangeText={setName} placeholder="Sunday roast" maxLength={40} />
    {data.showNumbers && items.length > 0 && <T w="bold">{`${kcalText(n.kcal)}, ${Math.round(n.protein ?? 0)}g protein`}</T>}
    <View>{items.map(e => <Line key={e.id}><View style={{ flex: 1 }}><T w="mid">{e.food.name}</T><T size={14} soft>{amountText(e)}</T></View>
      <View style={{ width: 112 }}><NumField value={e.amt} suffix={e.food.basis === 'g' ? e.food.unit ?? 'g' : 'x'} onChange={v => { if (v) setItems(x => x.map(i => (i.id === e.id ? { ...i, amt: v } : i))); }} /></View>
      <IconBtn icon={X} label={`Remove ${e.food.name}`} c={t.soft} onPress={() => setItems(x => x.filter(i => i.id !== e.id))} /></Line>)}</View>
    <Btn kind="soft" icon={Plus} label="Add food" onPress={() => { basket.items = []; nav.navigate('Add', { meal: p.meal, template: true }); }} />
  </Page>;
}

export function ScanScreen() {
  const nav = useNav(), t = useTheme(), { meal, template } = useParams<'Scan'>(), [perm, ask] = useCameraPermissions(), [state, setState] = useState<'look' | 'busy' | 'none' | 'error'>('look'), [code, setCode] = useState(''), [typed, setTyped] = useState(''), lock = useRef(false);
  const got = async (c: string) => {
    if (lock.current) return; lock.current = true; setCode(c); setState('busy');
    try { const f = await lookupBarcode(c); if (f) nav.replace('Food', { food: f, meal, template }); else setState('none'); } catch { setState('error'); }
  };
  const again = () => { lock.current = false; setState('look'); };
  return <Page title="Scan a barcode" close onBack={() => nav.goBack()} scroll={false}>
    {!perm ? null : !perm.granted ? <View style={{ gap: 14 }}><Note>Ramay needs the camera to read barcodes. Nothing is recorded.</Note><Btn label={perm.canAskAgain ? 'Allow camera' : 'Open Settings'} onPress={() => (perm.canAskAgain ? void ask() : void Linking.openSettings())} /></View>
      : <View style={{ flex: 1, gap: 14, paddingBottom: 20 }}>
        <View style={{ flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000' }}><CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={state === 'look' ? r => void got(r.data) : undefined} /></View>
        {state === 'look' && <><T center soft>Point at the barcode, or type the number under it</T><View style={{ flexDirection: 'row', gap: 10 }}><Field style={{ flex: 1 }} value={typed} onChangeText={v => setTyped(v.replace(/\D/g, ''))} placeholder="Barcode number" keyboardType="number-pad" maxLength={14} /><Btn small style={{ height: 50 }} label="Find" disabled={typed.length < 8} onPress={() => void got(typed)} /></View></>}{state === 'busy' && <ActivityIndicator color={t.accent} />}
        {(state === 'none' || state === 'error') && <><Note>{state === 'none' ? `No calories found for ${code}. You can add it from the label.` : "Couldn't look that up. Check your connection."}</Note><View style={{ flexDirection: 'row', gap: 10 }}><Btn kind="soft" label="Try again" style={{ flex: 1 }} onPress={again} />{state === 'none' && <Btn label="Add it" style={{ flex: 1 }} onPress={() => nav.replace('NewFood', { meal, template })} />}</View></>}
      </View>}
  </Page>;
}
