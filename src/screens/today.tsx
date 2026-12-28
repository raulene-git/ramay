import { ChevronLeft, ChevronRight, ClipboardPaste, Copy, GlassWater, Minus, Plus, Save } from '../ui/icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayKey, entryTotal, shiftDay, sumEntries, targetsOr } from '../lib/nutrition';
import { toPack } from '../lib/code';
import type { DayLog, Entry, Meal, Nutrients } from '../lib/types';
import { copyText } from '../lib/vision';
import { MEALS, emptyDay, mealName, useAccount, useApp, useData, waterMl } from '../store/app';
import { Bar, Btn, Card, Chip, H, IconBtn, Line, Page, NumField, T, Wrap } from '../ui/kit';
import { useNav } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';
import { Hero, WaveBar, Wiggle } from '../ui/wave';
import { PeopleRow } from './people';

export const dayLabel = (k: string) => {
  const today = dayKey(); if (k === today) return 'Today'; if (k === shiftDay(today, -1)) return 'Yesterday'; if (k === shiftDay(today, 1)) return 'Tomorrow';
  const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
export const amountText = (e: Pick<Entry, 'food' | 'amt'>) => {
  const { food, amt } = e;
  if (food.basis === 'portion') return `${+amt.toFixed(2)} ${amt === 1 ? 'portion' : 'portions'}`;
  const s = food.servings.find(([, g]) => Math.abs(g - amt) < 0.5);
  const u = food.unit ?? 'g';
  return s ? `${s[0]}, ${Math.round(amt)}${u}` : `${Math.round(amt)}${u}`;
};
export const kcalText = (n: number) => `${Math.round(n).toLocaleString('en-GB')} kcal`;

export function EntryRow({ e, onPress, numbers }: { e: Entry; onPress: () => void; numbers: boolean }) {
  return <Line onPress={onPress} label={`Edit ${e.food.name}`}>
    <View style={{ flex: 1 }}><T w="mid" lines={2}>{e.food.name}</T><T size={14} soft>{[e.food.brand, amountText(e)].filter(Boolean).join(', ')}</T></View>
    {numbers && <T w="bold">{Math.round(entryTotal(e).kcal)}</T>}
  </Line>;
}

/** Copies meals as a code that Paste understands, on this phone or in the other copy of Ramay. */
function useCopy() {
  const nav = useNav(), say = useApp(s => s.say);
  return async (what: string, meals: Partial<DayLog>, day?: string) => { const code = toPack({ day, meals }), ok = await copyText(code); if (ok) say(`${what} copied. Tap Paste food where you want it`); else nav.navigate('Paste', { code }); };
}
function MealBlock({ meal, entries }: { meal: Meal; entries: Entry[] }) {
  const copy = useCopy(), nav = useNav(), t = useTheme(), data = useData(), { copyMeal, day } = useApp(), prev = shiftDay(day, -1), had = data.diary[prev]?.[meal]?.length ?? 0, n = sumEntries(entries);
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48 }}>
        <View style={{ flex: 1 }}><H size={20}>{mealName(meal)}</H>{data.showNumbers && entries.length > 0 && <T size={14} soft>{`${kcalText(n.kcal)}, ${Math.round(n.protein ?? 0)}g protein`}</T>}</View>
        {entries.length > 0 && <IconBtn icon={Copy} label={`Copy ${meal}`} c={t.accent} onPress={() => void copy(mealName(meal), { [meal]: entries })} />}
        {entries.length > 1 && <IconBtn icon={Save} label={`Save ${meal} as a meal to reuse`} c={t.accent} onPress={() => nav.navigate('Template', { meal, entries })} />}
        {!entries.length && had > 0 && <Pressable accessibilityRole="button" onPress={() => copyMeal(prev, meal)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 }}><Copy size={15} color={t.accent} /><T size={15} w="mid" c={t.accent}>{day === dayKey() ? 'Same as yesterday' : 'Same as day before'}</T></Pressable>}
        <IconBtn icon={Plus} label={`Add to ${meal}`} bg={t.brandSoft} onPress={() => nav.navigate('Add', { meal })} />
      </View>
      {entries.length > 0 && <Wiggle style={{ marginTop: 4 }} />}
      {entries.map(e => <EntryRow key={e.id} e={e} numbers={data.showNumbers} onPress={() => nav.navigate('Food', { food: e.food, meal, entryId: e.id, amt: e.amt })} />)}
    </Card>
  );
}

function WaterRow({ ml, set }: { ml: number; set: (ml: number) => void }) {
  const t = useTheme(), [open, setOpen] = useState(false);
  return <View style={{ paddingHorizontal: 15, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
      <GlassWater size={22} color={t.accent} /><View style={{ flex: 1, paddingLeft: 10 }}><T w="bold">Water</T><T size={14} soft>Aim for 2 litres</T></View>
      <IconBtn icon={Minus} label="250ml less water" bg={t.card} onPress={() => set(ml - 250)} />
      <Pressable accessibilityRole="button" accessibilityLabel={`${ml} millilitres of water. Type an amount`} onPress={() => setOpen(!open)} style={{ minWidth: 82, minHeight: 44, justifyContent: 'center' }}><T w="bold" size={17} center style={{ textDecorationLine: 'underline', textDecorationColor: t.accent }}>{`${ml.toLocaleString('en-GB')} ml`}</T></Pressable>
      <IconBtn icon={Plus} label="250ml more water" bg={t.card} onPress={() => set(ml + 250)} />
    </View>
    {open && <><NumField label="Total today" suffix="ml" whole value={ml} onChange={v => set(v ?? 0)} /><Wrap>{[150, 330, 500, 750].map(x => <Chip key={x} label={`+${x} ml`} onPress={() => set(ml + x)} />)}</Wrap></>}
  </View>;
}

export function TodayScreen() {
  const copy = useCopy(), nav = useNav(), t = useTheme(), i = useSafeAreaInsets(), data = useData(), people = useApp(s => s.accounts), who = useAccount(), { day, setDay, setWater } = useApp();
  const log = data.diary[day] ?? emptyDay(), n = sumEntries(MEALS.flatMap(m => log[m])), x = targetsOr(data.body), left = Math.round(x.kcal - n.kcal), done = MEALS.filter(m => log[m].length);
  const macros: [string, keyof Nutrients, number, string][] = [['Protein', 'protein', x.protein, t.protein], ['Carbs', 'carbs', x.carbs, t.carbs], ['Fat', 'fat', x.fat, t.fat]];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 28 }}>
      <Hero run={day + who.id} style={{ paddingTop: i.top + 8 }}>
        {people.length > 1 && <PeopleRow />}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -10 }}>
          <IconBtn icon={ChevronLeft} label="Previous day" onPress={() => setDay(shiftDay(day, -1))} />
          <Pressable accessibilityRole="button" accessibilityLabel={`${dayLabel(day)}. Go to today`} onPress={() => setDay(dayKey())} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}><T w="bold" size={18} center>{dayLabel(day)}</T></Pressable>
          <IconBtn icon={ChevronRight} label="Next day" onPress={() => setDay(shiftDay(day, 1))} />
        </View>
        {data.showNumbers ? (
          <Pressable accessibilityRole="button" accessibilityLabel="See all nutrients" onPress={() => nav.navigate('Nutrients')} style={{ gap: 10, marginTop: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View><H size={58}>{Math.abs(left).toLocaleString('en-GB')}</H><T w="mid">{left >= 0 ? 'kcal left' : 'kcal past target'}</T></View>
              <View style={{ alignItems: 'flex-end' }}><T w="bold">{`${Math.round(n.kcal).toLocaleString('en-GB')} eaten`}</T><T size={15}>{`of ${x.kcal.toLocaleString('en-GB')}`}</T></View>
            </View>
            <WaveBar part={n.kcal / x.kcal} />
            <View style={{ flexDirection: 'row', gap: 14 }}>
              {macros.map(([label, k, goal, c]) => <View key={k} style={{ flex: 1, gap: 4 }}><T size={14}>{label}</T><Bar part={(n[k] ?? 0) / goal} colour={c} track={t.track} height={7} /><T w="bold" size={15}>{`${Math.round(n[k] ?? 0)} / ${goal}g`}</T></View>)}
            </View>
            {left < -50 && <T size={14}>One day over makes little difference. It's the week that counts.</T>}
          </Pressable>
        ) : <View style={{ gap: 6, marginTop: 8 }}><H size={30}>{done.length ? `${mealName(done[done.length - 1])} logged` : 'What have you eaten?'}</H><T>{done.length < 3 ? 'Add meals as you go. No numbers here.' : 'Three meals down. That covers the basics.'}</T></View>}
      </Hero>
      <View style={{ paddingHorizontal: PAD, gap: 12, paddingTop: 10 }}>
        {!data.body && <View style={{ gap: 10, paddingBottom: 4 }}><T>{data.showNumbers ? 'This uses a typical 2,000 kcal day until you set your own goal.' : 'Set a goal so food shops are sized for you.'}</T><Btn label="Set my goal" onPress={() => nav.navigate('Setup')} /></View>}
        {MEALS.map(m => <MealBlock key={m} meal={m} entries={log[m]} />)}
        <View style={{ flexDirection: 'row', gap: 10 }}>{done.length > 0 && <Btn small kind="soft" icon={Copy} label="Copy day" style={{ flex: 1 }} onPress={() => void copy(dayLabel(day), log, day)} />}<Btn small kind="soft" icon={ClipboardPaste} label="Paste food" style={{ flex: 1 }} onPress={() => nav.navigate('Paste')} /></View>
        <WaterRow ml={waterMl(log)} set={setWater} />
      </View>
    </ScrollView>
  );
}

export function NutrientsScreen() {
  const nav = useNav(), t = useTheme(), data = useData(), day = useApp(s => s.day), log = data.diary[day] ?? emptyDay(), all = MEALS.flatMap(m => log[m]), n = sumEntries(all), x = targetsOr(data.body);
  const rows: [string, keyof Nutrients, number, string, 'aim' | 'max'][] = [['Protein', 'protein', x.protein, 'g', 'aim'], ['Carbohydrate', 'carbs', x.carbs, 'g', 'aim'], ['of which sugars', 'sugars', x.sugars, 'g', 'max'], ['Fat', 'fat', x.fat, 'g', 'aim'], ['of which saturates', 'sat', x.sat, 'g', 'max'], ['Fibre', 'fibre', x.fibre, 'g', 'aim'], ['Salt', 'salt', x.salt, 'g', 'max'],
    ['Calcium', 'calcium', x.calcium, 'mg', 'aim'], ['Iron', 'iron', x.iron, 'mg', 'aim'], ['Vitamin C', 'vitC', x.vitC, 'mg', 'aim'], ['Vitamin D', 'vitD', x.vitD, 'µg', 'aim']];
  const f = (v: number) => (v < 10 ? +v.toFixed(1) : Math.round(v)).toLocaleString('en-GB');
  return <Page title={`Nutrients, ${dayLabel(day).toLowerCase()}`} onBack={() => nav.goBack()}>
    <View>{rows.map(([label, k, goal, u, kind]) => {
      const gaps = all.filter(e => e.food.n[k] == null).length, sub = label.startsWith('of');
      return <View key={k} style={{ paddingVertical: 10, paddingLeft: sub ? 16 : 0, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w={sub ? 'body' : 'bold'}>{label}</T><T>{`${f(n[k] ?? 0)} ${kind === 'max' ? 'of up to' : '/'} ${f(goal)}${u}`}</T></View>
        <Bar part={(n[k] ?? 0) / goal} colour={kind === 'max' ? t.soft : t.good} track={t.line} />
        {gaps > 0 && <T size={13} soft>{`${gaps} of ${all.length} items don't list this, so the real figure is higher`}</T>}
      </View>;
    })}</View>
    <T size={14} soft>Limits and aims follow UK adult guidelines. Protein, carbs and fat follow your goal once you set one.</T>
  </Page>;
}
