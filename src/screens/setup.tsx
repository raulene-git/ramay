import React, { useState } from 'react';
import { View } from 'react-native';
import { FIRST_PERSON } from '../data/people';
import { AISLES, PRODUCTS, type Tag } from '../data/products';
import { coached } from '../lib/coach';
import { ACTIVITY, GOALS, bmi, cmToFtIn, ftInToCm, healthyWeight, kgToStLb, customFloor, showWeight, stLbToKg, targetsFor, dayKey } from '../lib/nutrition';
import type { Body, Diet, DietStyle } from '../lib/types';
import { emptyDiet, useAccount, useApp, useData } from '../store/app';
import { Btn, Chip, Field, H, Note, NumField, Page, Pick, T, Toggle, Wrap } from '../ui/kit';
import { useNav } from '../ui/nav';
import { useTheme } from '../ui/theme';
import { Hero } from '../ui/wave';

type Draft = Partial<Body>;
export const bodyOk = (d: Draft): string | null =>
  !d.sex ? 'Choose which formula to use' : !d.age ? 'Add your age' : d.age < 18 ? 'Ramay is for adults. Under-18s need different advice, so please speak to a GP or school nurse.' : d.age > 100 ? 'Check your age'
    : !d.heightCm || d.heightCm < 120 || d.heightCm > 230 ? 'Check your height' : !d.weightKg || d.weightKg < 30 || d.weightKg > 300 ? 'Check your weight' : null;

export function WeightInput({ kg, metric, onChange, label = 'Weight' }: { kg: number | null; metric: boolean; onChange: (kg: number | null) => void; label?: string }) {
  const [st, lb] = kg ? kgToStLb(kg) : [null, null];
  if (metric) return <NumField label={label} suffix="kg" value={kg} onChange={onChange} />;
  return <View style={{ flexDirection: 'row', gap: 10 }}>
    <NumField style={{ flex: 1 }} label={label} suffix="st" whole value={st} onChange={v => onChange(v == null ? null : stLbToKg(v, lb ?? 0))} />
    <NumField style={{ flex: 1 }} label=" " suffix="lb" whole value={lb} onChange={v => onChange(stLbToKg(st ?? 0, Math.min(13, v ?? 0)))} />
  </View>;
}
export function BodyForm({ d, set }: { d: Draft; set: (p: Draft) => void }) {
  const metric = useData().metric, patch = useApp(s => s.patch), [ft, inch] = d.heightCm ? cmToFtIn(d.heightCm) : [null, null];
  return <>
    <Wrap><Chip label="kg and cm" on={metric} onPress={() => patch({ metric: true })} /><Chip label="Stone and feet" on={!metric} onPress={() => patch({ metric: false })} /></Wrap>
    <View style={{ gap: 6 }}><T size={14} w="mid" soft>Sex, for the calorie formula</T>
      <Wrap><Chip label="Male" on={d.sex === 'male'} onPress={() => set({ sex: 'male' })} /><Chip label="Female" on={d.sex === 'female'} onPress={() => set({ sex: 'female' })} /></Wrap></View>
    <NumField label="Age" whole suffix="years" value={d.age ?? null} onChange={v => set({ age: v ?? undefined })} />
    {metric ? <NumField label="Height" suffix="cm" value={d.heightCm ?? null} onChange={v => set({ heightCm: v ?? undefined })} />
      : <View style={{ flexDirection: 'row', gap: 10 }}>
        <NumField style={{ flex: 1 }} label="Height" suffix="ft" whole value={ft} onChange={v => set({ heightCm: v == null ? undefined : ftInToCm(v, inch ?? 0) })} />
        <NumField style={{ flex: 1 }} label=" " suffix="in" whole value={inch} onChange={v => set({ heightCm: ftInToCm(ft ?? 0, Math.min(11, v ?? 0)) })} /></View>}
    <WeightInput kg={d.weightKg ?? null} metric={metric} onChange={v => set({ weightKg: v ?? undefined })} />
  </>;
}
export function GoalForm({ d, set }: { d: Draft; set: (p: Draft) => void }) {
  const low = !!d.weightKg && !!d.heightCm && bmi(d.weightKg, d.heightCm) < 18.5;
  return <>
    <H size={19}>What are you after?</H>
    <Pick value={d.goal ?? null} onChange={goal => set({ goal, customKcal: undefined, coach: undefined })} options={(Object.keys(GOALS) as (keyof typeof GOALS)[]).map(g => ({ value: g, ...GOALS[g], off: g === 'lose' && low, hint: g === 'lose' && low ? 'Not available, as your BMI is below the healthy range' : GOALS[g].hint }))} />
    {d.goal === 'lose' && <Pick value={d.pace ?? 'gentle'} onChange={pace => set({ pace, customKcal: undefined })} options={[{ value: 'gentle', label: 'Gentle', hint: 'About 1kg a month. Easiest to stick to' }, { value: 'steady', label: 'Steady', hint: 'About 2kg a month' }]} />}
    <H size={19}>How active are you?</H>
    <Pick value={d.activity ?? null} onChange={activity => set({ activity, customKcal: undefined })} options={(Object.keys(ACTIVITY) as (keyof typeof ACTIVITY)[]).map(a => ({ value: a, ...ACTIVITY[a] }))} />
  </>;
}
export function TargetForm({ d, set }: { d: Body; set: (p: Draft) => void }) {
  const data = useData(), patch = useApp(s => s.patch), x = targetsFor(d), floor = customFloor(d);
  const [lo, hi] = healthyWeight(d.heightCm), monthly = (x.weeklyKg * 30) / 7;
  return <>
    {!data.showNumbers ? <Note>Your target is set and shapes your food shops. The numbers stay hidden.</Note> : <Hero box style={{ gap: 4 }}>
      <T w="mid">{d.customKcal ? 'Your own daily target' : d.coach ? 'Set by your coach' : 'Recommended for you'}</T>
      <H size={46}>{x.kcal.toLocaleString('en-GB')} kcal</H>
      <T>{`${x.protein}g protein, ${x.carbs}g carbs, ${x.fat}g fat`}</T>
      <T size={14} style={{ opacity: 0.9, marginTop: 6 }}>{`You burn roughly ${x.maintenance.toLocaleString('en-GB')} a day. ${Math.abs(monthly) < 0.35 ? 'This keeps your weight about where it is.' : `This is about ${Math.abs(monthly).toFixed(1)}kg ${monthly < 0 ? 'down' : 'up'} a month.`}`}</T>
    </Hero>}
    {x.notes.map(n => <Note key={n} tone="good">{n}</Note>)}
    <Toggle label="Let the coach set my calories" hint="Aims for muscle gain while staying lean, and corrects itself from your weigh-ins" on={!!d.coach} onChange={on => set(on ? { ...coached(d), customKcal: undefined } : { coach: undefined })} />
    {data.showNumbers && <NumField label="Protein" suffix="g a day" whole value={d.customProtein ?? null} onChange={v => set({ customProtein: v ?? undefined })} hint={d.customProtein && d.customProtein > x.protein ? `Ramay is using ${x.protein}g. More than that has no benefit at your weight and calories.` : `Leave empty to use ${x.protein}g`} />}
    {data.showNumbers && <NumField label="Set your own calories instead" suffix="kcal" whole value={d.customKcal ?? null} onChange={v => set({ customKcal: v ?? undefined, ...(v ? { coach: undefined } : {}) })} hint={d.customKcal && d.customKcal < floor ? undefined : 'Leave empty to use the recommendation'} error={d.customKcal && d.customKcal < floor ? `Ramay won't go below ${floor.toLocaleString('en-GB')} for you, so it will use that. Go lower only with a GP or dietitian.` : undefined} />}
    <Toggle label="Show calories and weight" hint={data.showNumbers ? 'Turn off to keep numbers in the background and just log meals' : 'Numbers are hidden. Your meals still get logged'} on={data.showNumbers} onChange={showNumbers => patch({ showNumbers })} />
    {data.showNumbers && <T size={14} soft>{`A healthy weight for your height is about ${showWeight(lo, data.metric)} to ${showWeight(hi, data.metric)}. These are estimates from a standard formula, not medical advice. If you're pregnant, breastfeeding or have a health condition, check with a GP first.`}</T>}
  </>;
}
const STYLES: { value: DietStyle; label: string; hint?: string }[] = [
  { value: 'everything', label: 'I eat everything' }, { value: 'pescatarian', label: 'Pescatarian', hint: 'Fish, no meat' }, { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }];
export const AVOID: { tag: Tag; label: string }[] = [
  { tag: 'fodmap', label: 'High FODMAP foods' }, { tag: 'pork', label: 'Pork' }, { tag: 'beef', label: 'Beef' }, { tag: 'gluten', label: 'Gluten' }, { tag: 'milk', label: 'Dairy' }, { tag: 'egg', label: 'Eggs' }, { tag: 'nuts', label: 'Tree nuts' }, { tag: 'peanut', label: 'Peanuts' },
  { tag: 'fish', label: 'Fish' }, { tag: 'shellfish', label: 'Shellfish' }, { tag: 'soya', label: 'Soya' }, { tag: 'sesame', label: 'Sesame' }, { tag: 'celery', label: 'Celery' }, { tag: 'mustard', label: 'Mustard' }];
export function DietForm({ d, set }: { d: Diet; set: (d: Diet) => void }) {
  const flip = (tag: Tag) => set({ ...d, avoid: d.avoid.includes(tag) ? d.avoid.filter(x => x !== tag) : [...d.avoid, tag] });
  return <>
    <Pick value={d.style} onChange={style => set({ ...d, style })} options={STYLES} />
    <H size={19}>Anything to avoid?</H>
    <Wrap>{AVOID.map(a => <Chip key={a.tag} label={a.label} on={d.avoid.includes(a.tag)} onPress={() => flip(a.tag)} />)}</Wrap>
    <T size={14} soft>This filters the meals Ramay plans. It can't see every ingredient or "may contain" warning, so with an allergy always check the pack. Low FODMAP is meant for a few weeks with a dietitian's help, not for good. For halal, avoid pork here and buy halal-certified meat; its price may differ.</T>
  </>;
}

export function Setup() {
  const nav = useNav(), who = useAccount(), data = useData(), { setBody, setDiet, patchAccount } = useApp(), [name, setName] = useState(who.name === FIRST_PERSON ? '' : who.name), [step, setStep] = useState(0), [d, setD] = useState<Draft>({ pace: 'gentle' }), [diet, setDietDraft] = useState<Diet>(data.diet ?? emptyDiet()), [tried, setTried] = useState(false);
  const set = (p: Draft) => setD(x => ({ ...x, ...p })), err = bodyOk(d), goalMissing = !d.goal || !d.activity;
  const titles = ['About you', 'Your goal', 'Your food', 'Your daily target'];
  const next = () => {
    if (step === 0 && err) return setTried(true);
    setTried(false);
    if (step < 3) return setStep(step + 1);
    setDiet(diet); setBody(d as Body); if (name.trim()) patchAccount({ name: name.trim() }); nav.goBack();
  };
  return (
    <Page key={step} title={titles[step]} onBack={() => (step ? setStep(step - 1) : nav.goBack())} footer={<>{tried && err && step === 0 && <T size={15}>{err}</T>}<Btn label={step === 3 ? 'Save my goal' : 'Next'} disabled={step === 1 && goalMissing} onPress={next} /></>}>
      {step === 0 && <><Field label="First name" value={name} onChangeText={setName} maxLength={20} /><BodyForm d={d} set={set} /></>}{step === 1 && <GoalForm d={d} set={set} />}{step === 2 && <DietForm d={diet} set={setDietDraft} />}{step === 3 && <TargetForm d={d as Body} set={set} />}
    </Page>
  );
}
export function GoalScreen() {
  const nav = useNav(), data = useData(), { setBody, logWeight } = useApp(), [d, setD] = useState<Draft>(data.body!), err = bodyOk(d);
  const set = (p: Draft) => setD(x => ({ ...x, ...p })), ready = !err && !!d.goal && !!d.activity;
  const save = () => { const moved = d.weightKg !== data.body!.weightKg; setBody(d as Body); if (moved) logWeight(d.weightKg!, dayKey()); nav.goBack(); };
  return <Page title="Goal and body" onBack={() => nav.goBack()} footer={<>{err && <T size={15}>{err}</T>}<Btn label="Save" disabled={!ready} onPress={save} /></>}>
    {ready && <TargetForm d={d as Body} set={set} />}<GoalForm d={d} set={set} /><H size={19}>About you</H><BodyForm d={d} set={set} />
  </Page>;
}
export function DietScreen() {
  const nav = useNav(), data = useData(), setDiet = useApp(s => s.setDiet), [d, set] = useState(data.diet);
  return <Page title="Food needs" onBack={() => nav.goBack()} footer={<Btn label="Save" onPress={() => { setDiet(d); nav.goBack(); }} />}><DietForm d={d} set={set} /></Page>;
}
export function TastesScreen() {
  const nav = useNav(), t = useTheme(), data = useData(), setDiet = useApp(s => s.setDiet), [d, set] = useState(data.diet);
  const cycle = (id: string) => set(x => x.loved.includes(id) ? { ...x, loved: x.loved.filter(i => i !== id), never: [...x.never, id] } : x.never.includes(id) ? { ...x, never: x.never.filter(i => i !== id) } : { ...x, loved: [...x.loved, id] });
  return <Page title="Likes and dislikes" onBack={() => nav.goBack()} footer={<Btn label="Save" onPress={() => { setDiet(d); nav.goBack(); }} />}>
    <T soft>Tap once for "more of this", twice for "never buy", three times to clear.</T>
    {AISLES.map(a => <View key={a} style={{ gap: 8 }}><H size={18}>{a}</H><Wrap>{PRODUCTS.filter(p => p.aisle === a && !p.id.startsWith('gf-')).map(p => {
      const love = d.loved.includes(p.id), no = d.never.includes(p.id);
      return <View key={p.id} style={{ borderRadius: 22, backgroundColor: love ? t.goodSoft : undefined, opacity: no ? 0.75 : 1 }}><Chip label={love ? `♥ ${p.name}` : no ? `Never: ${p.name}` : p.name} on={no} onPress={() => cycle(p.id)} /></View>;
    })}</Wrap></View>)}
  </Page>;
}
