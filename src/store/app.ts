import { create } from 'zustand';
import { FIRST_PERSON } from '../data/people';
import { STORES, type StoreId } from '../data/products';
import { dayKey, targetsFor, uid } from '../lib/nutrition';
import type { PriceBook } from '../lib/planner';
import type { Body, DayLog, Diet, Entry, Food, Meal, Plan, Template } from '../lib/types';
import { emptyTraining, finished, type Session, type Training } from '../lib/training';
import { MEALS } from '../lib/types';
import { kv } from './storage';

export interface Account {
  id: string; name: string; colour: string;
  /** daily target and food needs, kept here so a food shop can cover several people */
  kcal: number; protein: number; diet: Diet; ready: boolean;
}
export interface Photo { id: string; date: string; src: string }
export interface AccountData {
  v: 1; body: Body | null; diet: Diet; metric: boolean; showNumbers: boolean;
  diary: Record<string, DayLog>; templates: Template[]; custom: Food[]; recents: Food[]; uses: Record<string, number>;
  /** the amount you last logged of each food, offered next time */ last?: Record<string, number>;
  weights: { date: string; kg: number }[]; photos: Photo[];
  /** routines, sessions and the coach's notes. Missing until the Coach tab is first used */ training?: Training;
  /** deliveries already used or asked about, from src/data/delivered.ts */ got?: string[];
}
interface Household { plans: Plan[]; prices: PriceBook; have: string[]; store: StoreId; budget: number;
  /** let the app choose the shop */ auto: boolean; /** shops you can get to */ shops: StoreId[]; lastId?: string }

export const COLOURS = ['#2F5D43', '#1F4BFF', '#9A6400', '#0B7A83', '#6B3FA0', '#B0413E'];
export const emptyDiet = (): Diet => ({ style: 'everything', avoid: [], loved: [], never: [] });
/** Water in ml. Days logged before this was in ml counted 250ml glasses. */
export const waterMl = (d: DayLog) => d.ml ?? (d.water ?? 0) * 250;
export const emptyDay = (): DayLog => ({ breakfast: [], lunch: [], dinner: [], snacks: [], water: 0 });
const freshData = (): AccountData => ({ v: 1, body: null, diet: emptyDiet(), metric: true, showNumbers: true, diary: {}, templates: [], custom: [], recents: [], uses: {}, weights: [], photos: [] });
const freshHome = (): Household => ({ plans: [], prices: {}, have: [], store: 'aldi', budget: 60, auto: true, shops: STORES.map(x => x.id) });

interface Toast { text: string; undo?: () => void; key: number }
interface Confirm { title: string; body: string; yes: string; run: () => void }
interface AppState {
  loaded: boolean; accounts: Account[]; activeId: string | null; data: AccountData | null; home: Household;
  day: string; toast: Toast | null; confirm: Confirm | null; saveFailed: boolean;
  boot(): Promise<void>;
  addAccount(name: string): Promise<void>;
  open(id: string): Promise<void>;
  patchAccount(p: Partial<Account>): void; deleteAccount(): Promise<void>;
  patch(p: Partial<AccountData>): void; setBody(b: Body): void; setDiet(d: Diet): void;
  setDay(d: string): void;
  log(meal: Meal, entries: { food: Food; amt: number }[], day?: string): void;
  updateEntry(meal: Meal, id: string, amt: number): void; removeEntry(meal: Meal, id: string): void;
  copyMeal(from: string, meal: Meal): void; setWater(ml: number): void;
  saveTemplate(t: Template): void; removeTemplate(id: string): void; useTemplate(t: Template, meal: Meal, times: number): void;
  addCustom(f: Food): void; logWeight(kg: number, date?: string): void;
  train(fn: (t: Training) => Partial<Training>): void; /** saves the workout in progress and returns it, or null if nothing was done */ finishSession(): Session | null;
  setHome(p: Partial<Household>): void; savePlan(p: Plan): void; removePlan(id: string): void; setPrice(store: StoreId, id: string, price: number | null): void;
  say(text: string, undo?: () => void): void; ask(c: Confirm | null): void;
}

const D = (id: string) => `larder.data.${id}`;
const parse = <T,>(s: string | null, or: T): T => { try { return s ? { ...or, ...JSON.parse(s) } : or; } catch { return or; } };

function person(name: string, others: Account[], diet = emptyDiet()): Account {
  const used = others.map(a => a.colour);
  return { id: uid(), name, colour: COLOURS.find(c => !used.includes(c)) ?? COLOURS[0], kcal: 0, protein: 0, diet, ready: false };
}

export const useApp = create<AppState>((set, get) => {
  const edit = (fn: (d: AccountData) => Partial<AccountData>) => set(s => (s.data ? { data: { ...s.data, ...fn(s.data) } } : {}));
  const editDay = (day: string, fn: (d: DayLog) => Partial<DayLog>) => edit(d => { const cur = d.diary[day] ?? emptyDay(); return { diary: { ...d.diary, [day]: { ...cur, ...fn(cur) } } }; });
  const syncShared = () => set(s => {
    if (!s.data?.body) return {};
    const t = targetsFor(s.data.body);
    return { accounts: s.accounts.map(a => (a.id === s.activeId ? { ...a, kcal: t.kcal, protein: t.protein, diet: s.data!.diet, ready: true } : a)) };
  });
  return {
    loaded: false, accounts: [], activeId: null, data: null, home: freshHome(), day: dayKey(), toast: null, confirm: null, saveFailed: false,
    async boot() {
      const [a, h] = await Promise.all([kv.get('larder.accounts'), kv.get('larder.home')]);
      let accounts: Account[] = []; try { accounts = a ? JSON.parse(a) : []; } catch { /* start clean */ }
      const home = parse(h, freshHome());
      const first = accounts.find(x => x.id === home.lastId) ?? accounts[0];
      set({ accounts, home });
      if (first) await get().open(first.id); else await get().addAccount(FIRST_PERSON);
      set({ loaded: true });
    },
    async addAccount(name) {
      await flush();                                                        // keep the last person's newest changes
      const p = person(name, get().accounts), id = p.id;
      set(s => ({ accounts: [...s.accounts, p], activeId: id, data: freshData(), day: dayKey(), home: { ...s.home, lastId: id } }));
    },
    async open(id) { await flush(); const data = parse(await kv.get(D(id)), freshData()); set(s => ({ activeId: id, data, day: dayKey(), home: { ...s.home, lastId: id } })); },
    patchAccount(p) { set(s => ({ accounts: s.accounts.map(a => (a.id === s.activeId ? { ...a, ...p } : a)) })); },
    async deleteAccount() {
      const id = get().activeId; if (!id) return;
      set(s => ({ accounts: s.accounts.filter(a => a.id !== id), home: { ...s.home, plans: s.home.plans.map(p => ({ ...p, people: p.people.filter(x => x.id !== id) })).filter(p => p.people.length) } }));
      const next = get().accounts[0];
      if (next) await get().open(next.id); else await get().addAccount(FIRST_PERSON);
      await kv.del(D(id));
    },
    patch(p) { edit(() => p); },
    setBody(body) { edit(d => ({ body, weights: d.weights.length ? d.weights : [{ date: dayKey(), kg: body.weightKg }] })); syncShared(); },
    setDiet(diet) { edit(() => ({ diet })); set(s => ({ accounts: s.accounts.map(a => (a.id === s.activeId ? { ...a, diet } : a)) })); syncShared(); },
    setDay(day) { set({ day }); },
    log(meal, items, day = get().day) {
      const entries: Entry[] = items.map(i => ({ id: uid(), food: i.food, amt: i.amt }));
      editDay(day, d => ({ [meal]: [...d[meal], ...entries] }) as Partial<DayLog>);
      edit(d => {
        const uses = { ...d.uses }, last = { ...d.last }; items.forEach(i => { uses[i.food.id] = (uses[i.food.id] ?? 0) + 1; last[i.food.id] = i.amt; });
        const ids = new Set(items.map(i => i.food.id));
        return { uses, last, recents: [...items.map(i => i.food), ...d.recents.filter(f => !ids.has(f.id))].slice(0, 60) };
      });
    },
    updateEntry(meal, id, amt) { editDay(get().day, d => ({ [meal]: d[meal].map(e => (e.id === id ? { ...e, amt } : e)) }) as Partial<DayLog>); },
    removeEntry(meal, id) {
      const day = get().day, before = get().data?.diary[day]?.[meal] ?? [], gone = before.find(e => e.id === id);
      editDay(day, d => ({ [meal]: d[meal].filter(e => e.id !== id) }) as Partial<DayLog>);
      if (gone) get().say(`Removed ${gone.food.name}`, () => editDay(day, d => ({ [meal]: [...d[meal], gone] }) as Partial<DayLog>));
    },
    copyMeal(from, meal) { const src = get().data?.diary[from]?.[meal] ?? []; if (src.length) get().log(meal, src); },
    setWater(ml) { editDay(get().day, () => ({ ml: Math.max(0, Math.min(10000, Math.round(ml))), water: 0 })); },
    saveTemplate(t) { edit(d => ({ templates: d.templates.some(x => x.id === t.id) ? d.templates.map(x => (x.id === t.id ? t : x)) : [t, ...d.templates] })); },
    removeTemplate(id) {
      const t = get().data?.templates.find(x => x.id === id);
      edit(d => ({ templates: d.templates.filter(x => x.id !== id) }));
      if (t) get().say(`Deleted ${t.name}`, () => edit(d => ({ templates: [t, ...d.templates] })));
    },
    useTemplate(t, meal, times) {
      get().log(meal, t.entries.map(e => ({ food: e.food, amt: e.amt * times })));
      edit(d => ({ templates: d.templates.map(x => (x.id === t.id ? { ...x, uses: x.uses + 1 } : x)) }));
    },
    addCustom(f) { edit(d => ({ custom: [f, ...d.custom.filter(x => x.id !== f.id)] })); },
    logWeight(kg, date = dayKey()) {
      edit(d => {
        const weights = [...d.weights.filter(w => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date));
        return { weights, body: d.body ? { ...d.body, weightKg: weights[weights.length - 1].kg } : null };
      });
      syncShared();
    },
    train(fn) { edit(d => { const t = d.training ?? emptyTraining(); return { training: { ...t, ...fn(t) } }; }); },
    finishSession() {
      const a = get().data?.training?.active, s = a ? finished(a) : null;
      get().train(t => ({ active: null, sessions: s ? [s, ...t.sessions].sort((x, y) => y.date.localeCompare(x.date) || y.start - x.start) : t.sessions }));
      return s;
    },
    setHome(p) { set(s => ({ home: { ...s.home, ...p } })); },
    savePlan(p) { set(s => ({ home: { ...s.home, plans: [p, ...s.home.plans.filter(x => x.id !== p.id)].slice(0, 12) } })); },
    removePlan(id) { set(s => ({ home: { ...s.home, plans: s.home.plans.filter(p => p.id !== id) } })); },
    setPrice(store, id, price) {
      set(s => { const mine = { ...(s.home.prices[store] ?? {}) }; if (price == null) delete mine[id]; else mine[id] = price; return { home: { ...s.home, prices: { ...s.home.prices, [store]: mine } } }; });
    },
    say(text, undo) { set({ toast: { text, undo, key: Date.now() } }); },
    ask(confirm) { set({ confirm }); },
  };
});

/* Saving: shortly after each change, and straight away when the app goes to the background. */
let timer: ReturnType<typeof setTimeout> | null = null;
let saved: { accounts?: unknown; home?: unknown; data?: unknown } = {};
export async function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  const { loaded, accounts, home, activeId, data } = useApp.getState();
  if (!loaded) return;
  const jobs: Promise<boolean>[] = [];
  if (accounts !== saved.accounts) jobs.push(kv.set('larder.accounts', JSON.stringify(accounts)));
  if (home !== saved.home) jobs.push(kv.set('larder.home', JSON.stringify(home)));
  if (activeId && data && data !== saved.data) jobs.push(kv.set(D(activeId), JSON.stringify(data)));
  saved = { accounts, home, data };
  const ok = (await Promise.all(jobs)).every(Boolean);
  if (jobs.length && useApp.getState().saveFailed === ok) useApp.setState({ saveFailed: !ok });
}
useApp.subscribe((s, p) => {
  if (s.accounts === p.accounts && s.home === p.home && s.data === p.data) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), 250);
});

export const useData = () => useApp(s => s.data)!;
const NONE = emptyTraining();
export const useTraining = () => useApp(s => s.data!.training ?? NONE);
export const useAccount = () => useApp(s => s.accounts.find(a => a.id === s.activeId))!;
export const defaultMeal = (): Meal => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 17 ? 'snacks' : h < 22 ? 'dinner' : 'snacks'; };
export const mealName = (m: Meal) => m[0].toUpperCase() + m.slice(1);
export { MEALS };
