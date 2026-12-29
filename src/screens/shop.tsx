import { Check, ChevronRight, Plus, RefreshCw, Share2, ShoppingBasket, Trash2, X } from '../ui/icons';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AISLES, PRICE_DATE, PRODUCTS, STORES, type StoreId } from '../data/products';
import type { Slot } from '../data/recipes';
import { EMBEDDED } from '../lib/platform';
import { dayKey, uid } from '../lib/nutrition';
import { RECIPE_BY_ID, buildShop, compareStores, SHARE, dayNutrients, gbp, kitchenAmount, boostsFor, planWeek, priceOf, proteinCheck, mergeDiets, recommendShop, portionFor, recipeNutrients, shopAsText, swapsFor, type ShopLine } from '../lib/planner';
import { PRODUCT_BY_ID } from '../data/products';
import type { Food, Meal, Plan, PlanMeal, PlanPerson } from '../lib/types';
import { useApp, useData } from '../store/app';
import { Bar, Btn, Card, Chip, Ext, Field, H, IconBtn, Line, Note, NumField, Page, Stepper, T, Ticket, Toggle, Wrap, tap } from '../ui/kit';
import { useNav, useParams } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';
import { Hero, WaveBar, Wiggle } from '../ui/wave';
import { Avatar } from './people';
import { kcalText } from './today';

const SLOTS: { id: Slot; label: string }[] = [{ id: 'breakfast', label: 'Breakfast' }, { id: 'lunch', label: 'Lunch' }, { id: 'dinner', label: 'Dinner' }, { id: 'snack', label: 'Snack' }];
const storeName = (id: StoreId) => STORES.find(s => s.id === id)!.name;
const priceDay = new Date(PRICE_DATE + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function ShopScreen() {
  const nav = useNav(), t = useTheme(), i = useSafeAreaInsets(), { home, removePlan, savePlan, say } = useApp(), [now, ...old] = home.plans;
  const shop = now && buildShop(now, home.prices), got = now ? shop.lines.filter(l => !l.have && now.ticked.includes(l.product.id)).length : 0, all = now ? shop.lines.filter(l => !l.have).length : 0;
  return <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: i.top + 14, paddingHorizontal: PAD, paddingBottom: 40, gap: 16 }}>
    <View style={{ gap: 4 }}><H size={32}>Food shop</H><Wiggle colour={t.accent} thick={3} width={84} /></View>
    {now ? <Pressable accessibilityRole="button" accessibilityLabel={`Open your ${storeName(now.store)} shop`} onPress={() => { tap(); nav.navigate('Plan', { id: now.id }); }} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}><Hero box style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}><H size={28}>{storeName(now.store)}</H><T>{`${now.days} ${now.days === 1 ? 'day' : 'days'} for ${now.people.map(p => p.name).join(' and ')}`}</T></View><Ticket price={shop.total} size={32} /></View>
      <WaveBar part={got / Math.max(1, all)} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w="mid" style={{ flex: 1 }}>{got ? `${got} of ${all} items in the basket` : `${all} items to buy`}</T><T w="bold" c={t.accent}>Open</T><ChevronRight size={20} color={t.accent} /></View>
    </Hero></Pressable> : <Hero box style={{ gap: 8 }}><H size={24}>Say what you want to spend</H><T>Ramay finds the best shop for that budget, picks the meals and sizes them for each person.</T></Hero>}
    <Btn icon={ShoppingBasket} kind={now ? 'soft' : 'main'} label={now ? 'Plan a new shop' : 'Plan a food shop'} onPress={() => nav.navigate('Planner')} />
    {old.length > 0 && <View><H size={19}>Earlier shops</H>{old.map(p => <Line key={p.id} onPress={() => nav.navigate('Plan', { id: p.id })} label={`Open ${storeName(p.store)} shop`}>
      <View style={{ flex: 1 }}><T w="mid">{`${storeName(p.store)}, ${gbp(buildShop(p, home.prices).total)}`}</T><T size={14} soft>{new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</T></View>
      <IconBtn icon={Trash2} label="Delete this shop" c={t.soft} onPress={() => { removePlan(p.id); say('Shop deleted', () => { const latest = useApp.getState().home.plans; savePlan(p); if (latest[0]) savePlan(latest[0]); }); }} /></Line>)}</View>}
    <T size={14} soft>{`Built-in prices were gathered on ${priceDay}. Type in what you actually pay and Ramay uses your price from then on.`}</T>
  </ScrollView>;
}

export function PlannerScreen() {
  const nav = useNav(), t = useTheme(), { accounts, home, setHome, savePlan } = useApp();
  const ready = accounts;
  const [on, setOn] = useState<string[]>(ready.map(a => a.id)), [guests, setGuests] = useState<PlanPerson[]>([]), [adding, setAdding] = useState(false), [gName, setGName] = useState(''), [gKcal, setGKcal] = useState<number | null>(2000);
  const [store, setStore] = useState<StoreId>(home.store), [auto, setAuto] = useState(home.auto), [shops, setShops] = useState<StoreId[]>(home.shops), [budget, setBudget] = useState<number | null>(home.budget), [days, setDays] = useState(7), [slots, setSlots] = useState<Slot[]>(['breakfast', 'lunch', 'dinner', 'snack']), [mins, setMins] = useState(40), [have, setHave] = useState<string[]>(home.have), [showHave, setShowHave] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const flip = <V,>(xs: V[], x: V) => (xs.includes(x) ? xs.filter(y => y !== x) : [...xs, x]);
  const chosen = ready.filter(a => on.includes(a.id)), people: PlanPerson[] = [...chosen.map(a => ({ id: a.id, name: a.name, kcal: a.ready ? a.kcal : 2000, protein: a.ready ? a.protein : 60, diet: a.diet })), ...guests];
  const build = () => {
    setBusy(true); setMsg('');
    setTimeout(() => {
      const req = { store, budget: budget!, days, slots: SLOTS.map(s => s.id).filter(s => slots.includes(s)), maxMins: mins, people, diet: mergeDiets(chosen.map(a => a.diet)), have };
      const r = recommendShop(req, auto ? shops : [store], home.prices); setBusy(false);
      if (!r.ok) return setMsg(`No ${r.slot} fits everyone's food needs in ${mins} minutes. Allow more time, or leave ${r.slot} out.`);
      const best = r.picks[0], fits = r.picks.filter(x => !x.overBy), rest = fits.filter(x => x !== best).map(x => storeName(x.store));
      const why = !auto || shops.length < 2 ? undefined : best.overBy ? `None of your shops can feed everyone for ${gbp(budget!)}. ${storeName(best.store)} gets closest.`
        : `${storeName(best.store)} gives you the best mix of protein, veg and variety for ${gbp(budget!)}. ${rest.length ? `With different meals, ${rest.join(', ')} could fit too.` : 'No other shop on your list fits the budget.'}`;
      const plan: Plan = { ...req, people: best.people, store: best.store, id: uid(), createdAt: new Date().toISOString(), meals: best.meals, ticked: [], why, pick: best.store };
      setHome({ store: best.store, budget: budget!, have, auto, shops }); savePlan(plan); nav.replace('Plan', { id: plan.id });
    }, 60);
  };
  const cupboard = PRODUCTS.filter(p => p.cupboard && !p.id.startsWith('gf-'));
  return <Page title="Plan a food shop" onBack={() => nav.goBack()} footer={<>{!!msg && <T size={15}>{msg}</T>}<Btn label={busy ? 'Working it out' : auto ? 'Find my best shop' : 'Build my shop'} busy={busy} disabled={!people.length || !budget || budget < 3 || !slots.length || (auto && !shops.length)} onPress={build} /></>}>
    <H size={19}>Who's eating?</H>
    <Wrap>{ready.map(a => <Chip key={a.id} label={a.name} on={on.includes(a.id)} onPress={() => setOn(flip(on, a.id))} />)}{guests.map(g => <Chip key={g.id} label={g.name} icon={X} on onPress={() => setGuests(guests.filter(x => x.id !== g.id))} />)}<Chip label="Someone else" icon={Plus} onPress={() => setAdding(!adding)} /></Wrap>
    {adding && <View style={{ backgroundColor: t.card, borderRadius: 16, padding: 14, gap: 12 }}><View style={{ flexDirection: 'row', gap: 10 }}><Field style={{ flex: 1.2 }} label="Name" value={gName} onChangeText={setGName} maxLength={20} /><NumField style={{ flex: 1 }} label="Daily target" suffix="kcal" whole value={gKcal} onChange={setGKcal} /></View>
      <T size={14} soft>{'They\'ll share your food needs. A typical day is 2,000 kcal for women and 2,500 for men.'}</T>
      <Btn small kind="soft" label="Add" disabled={!gName.trim() || !gKcal || gKcal < 1200 || gKcal > 5000} onPress={() => { setGuests([...guests, { id: 'guest:' + uid(), name: gName.trim(), kcal: gKcal!, protein: Math.round((gKcal! * 0.18) / 4) }]); setGName(''); setAdding(false); }} /></View>}
    {chosen.some(a => !a.ready) && <Note>{`${chosen.filter(a => !a.ready).map(a => a.name).join(' and ')} will get a typical 2,000 kcal day. Set a goal on the You tab for portions that fit.`}</Note>}
    {chosen.length > 1 && new Set(chosen.map(a => a.diet.style + a.diet.avoid.join())).size > 1 && <Note tone="good">{`You're sharing meals, so everything will suit ${chosen.filter(a => a.diet.style !== 'everything' || a.diet.avoid.length).map(a => a.diet.style !== 'everything' ? `${a.name} (${a.diet.style})` : a.name).join(' and ')}. For separate meals, plan one shop each.`}</Note>}
    <H size={19}>Budget</H>
    <NumField label="Most you want to spend" prefix="£" value={budget} onChange={setBudget} hint={budget && people.length ? `${gbp(budget / people.length / days)} each a day` : undefined} />
    <H size={19}>Shop</H>
    <Toggle label="Pick the best shop for me" hint={auto ? 'Compares the shops ticked below at your budget' : 'Choose one yourself below'} on={auto} onChange={setAuto} />
    <Wrap>{STORES.map(s => <Chip key={s.id} label={s.name} on={auto ? shops.includes(s.id) : store === s.id} onPress={() => (auto ? setShops(flip(shops, s.id)) : setStore(s.id))} />)}</Wrap>
    <T size={14} soft>{auto ? "Untick any you can't get to. Lidl, Sainsbury's, Morrisons and Waitrose prices are estimates." : STORES.find(s => s.id === store)!.own ? 'You can still compare the others once the list is built.' : `${storeName(store)} prices are estimates.`}</T>
    <H size={19}>Meals</H>
    <Wrap>{SLOTS.map(s => <Chip key={s.id} label={s.label} on={slots.includes(s.id)} onPress={() => setSlots(flip(slots, s.id))} />)}</Wrap>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T w="mid">Days</T><Stepper label="days" value={days} min={1} max={7} onChange={setDays} /></View>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T w="mid">Longest cooking time</T><Stepper label="minutes" value={mins} min={10} max={45} step={5} show={`${mins} min`} onChange={setMins} /></View>
    <Line onPress={() => setShowHave(!showHave)} label="What's already in the cupboard"><View style={{ flex: 1 }}><T w="bold">Already in the cupboard</T><T size={14} soft>{have.length ? `${have.length} things won't be bought` : 'Tick what you have so you don\'t pay for it again'}</T></View><T w="bold" c={t.accent}>{showHave ? 'Hide' : 'Choose'}</T></Line>
    {showHave && AISLES.map(a => { const xs = cupboard.filter(p => p.aisle === a); return xs.length ? <Wrap key={a}>{xs.map(p => <Chip key={p.id} label={p.name} on={have.includes(p.id)} onPress={() => setHave(flip(have, p.id))} />)}</Wrap> : null; })}
  </Page>;
}

export function PlanScreen() {
  const nav = useNav(), t = useTheme(), { id } = useParams<'Plan'>(), { home, accounts, say } = useApp(), plan = home.plans.find(p => p.id === id), [tab, setTab] = useState<'meals' | 'list'>('meals'), [edit, setEdit] = useState<string | null>(null), [busy, setBusy] = useState(false), [day, setDay] = useState(0);
  const shop = useMemo(() => plan && buildShop(plan, home.prices), [plan, home.prices]), stores = useMemo(() => (plan ? compareStores(plan, home.prices) : []), [plan, home.prices]);
  if (!plan || !shop) return <Page title="Shop" onBack={() => nav.goBack()}><Note>This shop has been deleted.</Note></Page>;
  const over = shop.total - plan.budget, buy = shop.lines.filter(l => !l.have), ticked = buy.filter(l => plan.ticked.includes(l.product.id));
  const inBasket = ticked.reduce((s, l) => s + l.cost, 0), cheapest = stores[0];
  // Saving puts a plan first in the list, so update in place instead.
  const update = (p: Partial<Plan>) => useApp.setState(s => ({ home: { ...s.home, plans: s.home.plans.map(x => (x.id === plan.id ? { ...x, ...p } : x)) } }));
  // People as they are now, so a changed target reaches the shop.
  const fresh = plan.people.map(p => { const a = accounts.find(x => x.id === p.id); return a?.ready ? { ...p, kcal: a.kcal, protein: a.protein, diet: a.diet } : p; }), moved = fresh.filter((p, k) => Math.abs(p.kcal - plan.people[k].kcal) > 20 || Math.abs(p.protein - plan.people[k].protein) > 3);
  const low = plan.people.map(p => ({ p, c: proteinCheck(p, plan) })).filter(x => x.c.short > x.c.want * 0.06);
  const again = () => { setBusy(true); setTimeout(() => { const { meals: before, people: had } = plan, r = planWeek({ ...plan, people: fresh }, home.prices); setBusy(false); if (r.ok) { update({ meals: r.meals, people: r.people, ticked: [] }); say('New meals chosen', () => update({ meals: before, people: had })); } }, 60); };
  const share = async () => { if (Platform.OS === 'web') { const w = globalThis as any; if (!EMBEDDED && w.navigator.share) { try { await w.navigator.share({ text: shopAsText(plan, shop) }); return; } catch (e: any) { if (e?.name === 'AbortError') return; } } try { await (globalThis as any).navigator.clipboard.writeText(shopAsText(plan, shop)); say('List copied, ready to paste'); } catch { say('Sharing works in the phone app.'); } return; } try { await Share.share({ message: shopAsText(plan, shop) }); } catch { say("The list couldn't be shared. Try again."); } };
  return <Page title={`${storeName(plan.store)} shop`} onBack={() => nav.goBack()} right={<IconBtn icon={Share2} label="Share the list" onPress={() => void share()} />}
    footer={tab === 'list' ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View><T w="bold">{`${ticked.length} of ${buy.length} in the basket`}</T><T size={14} soft>{`${gbp(Math.max(0, shop.total - inBasket))} still to come`}</T></View><Ticket price={inBasket} size={26} /></View> : undefined}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Ticket price={shop.total} size={44} />
      <View style={{ flex: 1 }}><T w="bold">{over > 0 ? `${gbp(over)} over your ${gbp(plan.budget)}` : `${gbp(-over)} under your ${gbp(plan.budget)}`}</T><T size={14} soft>{`${gbp(shop.total / plan.people.length / plan.days)} each a day`}</T></View></View>
    {plan.why && plan.pick === plan.store && <Note tone="good">{plan.why}</Note>}
    {moved.length > 0 && <View style={{ gap: 8 }}><Note>{`${moved.map(p => p.name).join(' and ')} ${moved.length > 1 ? 'have' : 'has'} new targets since this shop was planned.`}</Note><Btn small kind="soft" busy={busy} label="Plan it again with the new targets" onPress={again} /></View>}
    {!moved.length && low.map(({ p, c }) => <Note key={p.id}>{`This budget gets ${p.name} about ${Math.round(c.got)}g of protein a day, not ${Math.round(c.want)}g. Roughly ${gbp(boostsFor(c.short, p.diet ?? plan.diet, plan.store, home.prices).reduce((s, b) => { const x = PRODUCT_BY_ID[b.id]; return s + (priceOf(x, plan.store, home.prices).price * b.g * plan.days) / x.pack; }, 0))} more would cover it.`}</Note>)}
    {over > 0 && <Note>{`This is about as low as Ramay can go while still giving everyone enough to eat. It won't shrink portions to fit.${cheapest.total < plan.budget ? ` ${cheapest.name} would come to ${gbp(cheapest.total)}.` : ' Try fewer days, or tick what you already have.'}`}</Note>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
      {stores.map(s => <Chip key={s.id} label={`${s.name} ${s.own ? '' : '~'}${gbp(s.total)}`} on={s.id === plan.store} onPress={() => update({ store: s.id })} />)}</ScrollView>
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line }}>{(['meals', 'list'] as const).map(k => <Line key={k} onPress={() => setTab(k)} label={k === 'meals' ? 'Meals' : 'Shopping list'} style={{ flex: 1, minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, borderColor: tab === k ? t.accent : 'transparent' }}><T w={tab === k ? 'bold' : 'mid'} soft={tab !== k}>{k === 'meals' ? 'Meals' : 'Shopping list'}</T></Line>)}</View>
    {tab === 'meals' ? <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAD, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>{Array.from({ length: plan.days }, (_, d) => <Chip key={d} label={`Day ${d + 1}`} on={d === day} onPress={() => setDay(d)} />)}</ScrollView>
      <Card>{plan.meals.filter(m => m.day === day).map((m, k) => <View key={m.slot}>{k > 0 && <Wiggle />}<Line style={{ borderBottomWidth: 0 }} onPress={() => nav.navigate('Recipe', { planId: plan.id, day, slot: m.slot })} label={RECIPE_BY_ID[m.recipeId].name}>
        <View style={{ flex: 1 }}><T size={14} w="bold" c={t.accent}>{SLOTS.find(s => s.id === m.slot)!.label}</T><T w="mid">{RECIPE_BY_ID[m.recipeId].name}</T></View><T size={14} soft>{`${RECIPE_BY_ID[m.recipeId].mins} min`}</T><ChevronRight size={20} color={t.soft} /></Line></View>)}</Card>
      <H size={19}>{`Day ${day + 1} for each person`}</H>
      {plan.people.map(p => <PersonDay key={p.id} p={p} plan={plan} day={day} />)}
      <Btn kind="soft" icon={RefreshCw} busy={busy} label="Choose different meals" onPress={again} />
    </> : <>
      {shop.byAisle.map(a => <View key={a.aisle}><H size={19}>{a.aisle}</H>{a.lines.map(l => <ShopRow key={l.product.id} l={l} plan={plan} open={edit === l.product.id} setOpen={v => setEdit(v ? l.product.id : null)} tick={() => update({ ticked: plan.ticked.includes(l.product.id) ? plan.ticked.filter(x => x !== l.product.id) : [...plan.ticked, l.product.id] })} setHave={v => update({ have: v ? [...plan.have, l.product.id] : plan.have.filter(x => x !== l.product.id) })} />)}</View>)}
      <T size={14} soft>{`${Math.round(shop.knownShare * 100)}% of this total uses your prices or own-brand prices published on ${priceDay}. The rest, marked est., is an estimate. Tap any price to correct it.`}</T>
    </>}
  </Page>;
}
/** One person's day against what they need. */
function PersonDay({ p, plan, day }: { p: PlanPerson; plan: Plan; day: number }) {
  const t = useTheme(), numbers = useData().showNumbers, a = useApp(s => s.accounts.find(x => x.id === p.id)), n = dayNutrients(p, day, plan), share = plan.slots.reduce((s, x) => s + SHARE[x], 0), whole = share > 0.99;
  const rows: [string, number, number, string, string][] = [['Calories', n.kcal, p.kcal * share, '', t.accent], ['Protein', n.protein ?? 0, p.protein * share, 'g', t.brand]], f = (v: number) => Math.round(v).toLocaleString('en-GB');
  return <Card style={{ paddingVertical: 14, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar a={{ name: p.name, colour: a?.colour ?? '#56675B' }} size={36} /><H size={19} style={{ flex: 1 }}>{p.name}</H>{numbers && <View style={{ alignItems: 'flex-end' }}><T w="bold">{`${f(p.kcal)} kcal, ${f(p.protein)}g protein`}</T></View>}</View>
    {numbers ? <><Wiggle />{rows.map(([l, got, want, u, c]) => <View key={l} style={{ gap: 5 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w="mid">{l}</T><T><T w="bold">{f(got)}</T>{` of ${f(want)}${u}`}</T></View><Bar part={got / want} colour={c} track={t.line} height={9} /></View>)}
      {p.boost?.map(b => <T key={b.id} size={15}>{`Includes ${kitchenAmount(PRODUCT_BY_ID[b.id], b.g)} ${PRODUCT_BY_ID[b.id].piece ? '' : `of ${PRODUCT_BY_ID[b.id].name.toLowerCase()} `}a day just for ${p.name}, on top of the shared meals.`}</T>)}
      {!whole && <T size={14} soft>{`These meals cover about ${Math.round(share * 100)}% of the day.`}</T>}</> : <T size={15} soft>Portions are sized for their goal.</T>}
  </Card>;
}

function ShopRow({ l, plan, open, setOpen, tick, setHave }: { l: ShopLine; plan: Plan; open: boolean; setOpen: (v: boolean) => void; tick: () => void; setHave: (v: boolean) => void }) {
  const t = useTheme(), { setPrice } = useApp(), on = plan.ticked.includes(l.product.id), dim = on || l.have, [val, setVal] = useState<number | null>(l.unit);
  return <View style={{ borderBottomWidth: 1, borderColor: t.line }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: 10 }}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={`${l.product.name}, ${l.packs} packs`} accessibilityState={{ checked: on, disabled: l.have }} disabled={l.have} onPress={() => { tap(); tick(); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
        <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: on ? t.good : t.soft, backgroundColor: on ? t.good : 'transparent', alignItems: 'center', justifyContent: 'center', opacity: l.have ? 0.3 : 1 }}>{on && <Check size={19} color={t.bg} strokeWidth={3} />}</View>
        <View style={{ flex: 1, opacity: dim ? 0.55 : 1, paddingVertical: 8 }}><T w="mid" style={on ? { textDecorationLine: 'line-through' } : undefined}>{l.have ? l.product.name : `${l.packs > 1 ? `${l.packs} x ` : ''}${l.product.name}`}</T><T size={14} soft>{l.have ? `You have it. Uses ${kitchenAmount(l.product, l.grams)}` : `${l.product.packLabel}${l.packs > 1 ? ' each' : ''}, uses ${kitchenAmount(l.product, l.grams)}`}</T></View>
      </Pressable>
      {!l.have ? <Pressable accessibilityRole="button" accessibilityLabel={`${gbp(l.cost)}, ${l.kind === 'estimate' ? 'estimate' : l.kind === 'yours' ? 'your price' : 'published price'}. Change`} onPress={() => { tap(); setVal(l.unit); setOpen(!open); }} style={{ alignItems: 'flex-end', minWidth: 62, minHeight: 48, justifyContent: 'center' }}><T w="bold">{gbp(l.cost)}</T>{l.kind !== 'checked' && <T size={13} soft>{l.kind === 'yours' ? 'yours' : 'est.'}</T>}</Pressable>
        : <Btn small kind="plain" label="Buy it" onPress={() => setHave(false)} />}
    </View>
    {open && !l.have && <View style={{ backgroundColor: t.card, borderRadius: 14, padding: 14, gap: 10, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><NumField style={{ flex: 1 }} label={`${storeName(plan.store)} price for ${l.product.packLabel}`} prefix="£" value={val} onChange={setVal} /><Btn small style={{ height: 50 }} label="Save" disabled={!val || val > 100} onPress={() => { setPrice(plan.store, l.product.id, val!); setOpen(false); }} /></View>
      <Wrap><Ext label="Look up today's price" url={`https://www.trolley.co.uk/search/?q=${encodeURIComponent(`${storeName(plan.store)} ${l.product.name}`)}`} /><Btn small kind="plain" label="I have this" onPress={() => { setOpen(false); setHave(true); }} />{l.kind === 'yours' && <Btn small kind="plain" label="Undo my price" onPress={() => { setPrice(plan.store, l.product.id, null); setOpen(false); }} />}</Wrap>
    </View>}
  </View>;
}

export function RecipeScreen() {
  const nav = useNav(), t = useTheme(), { planId, day, slot } = useParams<'Recipe'>(), { home, activeId, log, saveTemplate, say } = useApp(), data = useData(), plan = home.plans.find(p => p.id === planId), meal = plan?.meals.find(m => m.day === day && m.slot === slot), [swap, setSwap] = useState(false);
  const swaps = useMemo(() => (swap && plan && meal ? swapsFor(plan, meal, home.prices) : []), [swap, plan, meal, home.prices]);
  if (!plan || !meal) return <Page title="Meal" onBack={() => nav.goBack()}><Note>This meal has gone.</Note></Page>;
  const r = RECIPE_BY_ID[meal.recipeId], xs = plan.people.map(p => ({ p, x: portionFor(p, day, plan) })), sum = xs.reduce((s, a) => s + a.x, 0), n = recipeNutrients(r.id), mine = xs.find(a => a.p.id === activeId);
  const to: Meal = slot === 'snack' ? 'snacks' : slot, food: Food = { id: 'rec:' + r.id, name: r.name, src: 'recipe', basis: 'portion', n, servings: [['Portion', 1]] };
  const change = (id: string) => { const old = plan.meals, meals = old.map((m: PlanMeal) => (m === meal ? { ...m, recipeId: id } : m)), put = (ms: PlanMeal[]) => useApp.setState(s => ({ home: { ...s.home, plans: s.home.plans.map(p => (p.id === plan.id ? { ...p, meals: ms } : p)) } })); put(meals); setSwap(false); say(`Swapped to ${RECIPE_BY_ID[id].name}`, () => put(old)); };
  return <Page title={r.name} onBack={() => nav.goBack()} footer={mine && !swap ? <Btn label="I ate this, add to today" onPress={() => { log(to, [{ food, amt: mine.x }], dayKey()); say(`Added to today's ${to}`); }} /> : undefined}>
    <T soft>{`Day ${day + 1}, ${r.mins} minutes`}</T>
    {data.showNumbers && xs.map(({ p, x }) => <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w="bold">{p.name}</T><T>{`${kcalText(n.kcal * x)}, ${Math.round((n.protein ?? 0) * x)}g protein`}</T></View>)}
    {!swap ? <>
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind="soft" icon={RefreshCw} label="Swap" style={{ flex: 1 }} onPress={() => setSwap(true)} /><Btn small kind="soft" icon={Plus} label="Save to My meals" style={{ flex: 1.6 }} onPress={() => { saveTemplate({ id: 'plan:' + r.id, name: r.name, meal: to, entries: [{ id: uid(), food, amt: mine?.x ?? 1 }], uses: 0 }); say('Saved to My meals'); }} /></View>
      <View><H size={19}>{plan.people.length > 1 ? `Ingredients for ${plan.people.length}` : 'Ingredients'}</H>{r.ing.map(([id, g]) => <Line key={id} style={{ minHeight: 46, paddingVertical: 6 }}><T style={{ flex: 1 }}>{PRODUCT_BY_ID[id].name}</T><T w="bold">{kitchenAmount(PRODUCT_BY_ID[id], g * sum)}</T></Line>)}</View>
      {xs.length > 1 && <Note>{`Split it ${xs.map(a => `${Math.round((a.x / sum) * 100)}% ${a.p.name}`).join(', ')}.`}</Note>}
      <View style={{ gap: 12 }}><H size={19}>Method</H>{r.steps.map((s, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><H size={18} c={t.accent} style={{ width: 20 }}>{i + 1}</H><T style={{ flex: 1 }}>{s}</T></View>)}</View>
    </> : <View><View style={{ flexDirection: 'row', alignItems: 'center' }}><H size={19} style={{ flex: 1 }}>Swap for</H><IconBtn icon={X} label="Cancel swap" onPress={() => setSwap(false)} /></View>
      {swaps.map(s => <Line key={s.recipe.id} onPress={() => change(s.recipe.id)} label={s.recipe.name}><View style={{ flex: 1 }}><T w="mid">{s.recipe.name}</T><T size={14} soft>{`${s.recipe.mins} min`}</T></View><T w="bold">{Math.abs(s.diff) < 0.01 ? 'Same cost' : `${s.diff > 0 ? '+' : '−'}${gbp(Math.abs(s.diff))}`}</T></Line>)}</View>}
  </Page>;
}
