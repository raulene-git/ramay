import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MUSCLES } from '../data/exercises';
import type { Slot } from '../data/recipes';
import { PRODUCT_BY_ID } from '../data/products';
import { coachCheck, coached, glance, mealIdeas, recipeFood, review, supplements, timeline, type Tip } from '../lib/coach';
import { dayKey, targetsFor } from '../lib/nutrition';
import { kitchenAmount, recipeNutrients } from '../lib/planner';
import { DAYS, easingIn, exName, setsText, startSession, weeklySets, type Routine } from '../lib/training';
import { defaultMeal, useApp, useData, useTraining } from '../store/app';
import { Bar, Btn, Card, Chip, Field, H, IconBtn, Line, Note, T, Wrap } from '../ui/kit';
import { Check, ChevronRight, CircleAlert, Dumbbell, Pencil, Plus, Send, Target } from '../ui/icons';
import { useNav } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';
import { Hero, Wiggle } from '../ui/wave';

type Part = 'today' | 'training' | 'food';
const TONE = { fix: { icon: CircleAlert, label: 'Fix' }, missing: { icon: Target, label: 'Missing' }, good: { icon: Check, label: 'Good' } } as const;
export const dayText = (k: string) => new Date(k + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Starts a routine, or goes back to the workout already running. */
export function useStart() {
  const nav = useNav();
  return (r: Routine | null) => { const s = useApp.getState(); s.train(t => (t.active ? {} : { active: startSession(t, r) })); nav.navigate('Session'); };
}

function TipRow({ tip, go }: { tip: Tip; go: (to: NonNullable<Tip['go']>) => void }) {
  const t = useTheme(), { icon: Icon, label } = TONE[tip.tone], c = tip.tone === 'fix' ? '#B3261E' : tip.tone === 'missing' ? t.accent : t.good;
  return <Line onPress={tip.go ? () => go(tip.go!) : undefined} label={`${label}. ${tip.title}`} style={{ alignItems: 'flex-start', paddingVertical: 12 }}>
    <Icon size={21} color={c} style={{ marginTop: 1 }} /><View style={{ flex: 1, gap: 2 }}><T w="bold">{tip.title}</T><T size={15} soft>{tip.text}</T></View>{tip.go && <ChevronRight size={20} color={t.soft} style={{ marginTop: 2 }} />}</Line>;
}

function TodayPart({ go }: { go: (to: NonNullable<Tip['go']>) => void }) {
  const nav = useNav(), t = useTheme(), data = useData(), tr = useTraining(), start = useStart(), g = glance(data, tr), tips = review(data, tr), [said, setSaid] = useState('');
  const talk = (say: string) => { if (say.trim()) { setSaid(''); nav.navigate('Chat', { say: say.trim() }); } };
  const bad = tips.filter(x => x.tone !== 'good'), good = tips.filter(x => x.tone === 'good');
  return <>
    <Hero box style={{ gap: 14 }}>
      {data.showNumbers && <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}><View><H size={38}>{Math.abs(g.kcalLeft).toLocaleString('en-GB')}</H><T size={15}>{g.kcalLeft >= 0 ? 'kcal left today' : 'kcal past target'}</T></View><View style={{ alignItems: 'flex-end' }}><H size={24}>{`${g.proteinLeft}g`}</H><T size={15}>protein to go</T></View></View>
        <Bar part={g.kcal / g.kcalTarget} colour={t.accent} track={t.track} /></View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Dumbbell size={24} color={t.ink} /><View style={{ flex: 1 }}>
        <T w="bold">{tr.active ? `${tr.active.name} in progress` : g.next ? g.next.name : 'No training plan yet'}</T><T size={15}>{tr.active ? 'Pick up where you left off' : g.next ? g.next.when : 'Takes about a minute'}</T></View>
        <Btn small label={tr.active ? 'Continue' : g.next ? 'Start' : 'Set up'} onPress={() => (tr.active ? nav.navigate('Session') : g.next ? start(tr.routines.find(r => r.id === g.next!.id) ?? null) : nav.navigate('Train'))} /></View>
    </Hero>
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}><Field style={{ flex: 1 }} value={said} onChangeText={setSaid} placeholder="Tell me a set, or ask" accessibilityLabel="Talk to your coach" returnKeyType="send" onSubmitEditing={() => talk(said)} maxLength={2000} /><IconBtn icon={Send} label="Send" bg={t.brandSoft} onPress={() => (said.trim() ? talk(said) : nav.navigate('Chat', {}))} /></View>
      <Wrap><Chip label="How am I doing?" onPress={() => talk('How am I doing?')} /><Chip label="What should I eat?" onPress={() => talk('What should I eat?')} />{tr.setup && <Chip label="How long will it take?" onPress={() => talk('How long will it take?')} />}</Wrap>
    </View>
    {bad.length > 0 && <View><H size={20}>Work on this</H>{bad.map(x => <TipRow key={x.id} tip={x} go={go} />)}</View>}
    {good.length > 0 && <View><H size={20}>Going well</H>{good.map(x => <TipRow key={x.id} tip={x} go={go} />)}</View>}
  </>;
}

function TrainingPart() {
  const nav = useNav(), t = useTheme(), data = useData(), tr = useTraining(), start = useStart(), line = timeline(data, tr), g = glance(data, tr), v = weeklySets(tr.routines, tr.setup?.days.length ?? tr.routines.length), [all, setAll] = useState(false);
  if (!tr.routines.length) return <View style={{ gap: 14 }}>
    <T>Answer a few questions and I'll write a plan around your days, kit and history. Or bring your own.</T>
    <Btn icon={Dumbbell} label="Build me a plan" onPress={() => nav.navigate('Train')} /><Btn kind="soft" icon={Pencil} label="Add my own routine" onPress={() => nav.navigate('Routine', {})} /><Btn kind="plain" label="Start an empty workout" onPress={() => start(null)} />
    <Note>{'You can also type it in the chat:\nPush: bench 3x8-10, shoulder press 3x10\nPull: lat pulldown 3x10, row 3x10'}</Note></View>;
  return <>
    {line && <Hero box style={{ gap: 6 }}><T w="mid">{`To gain about ${tr.setup!.gainKg}kg of muscle`}</T><H size={36}>{line.months}</H><T w="mid">{line.when}</T><T size={15}>{`${line.reasons.length ? line.reasons.join(' ') + ' ' : ''}Expect the first visible change in 6 to 8 weeks. This is an estimate from averages and updates as you log.`}</T></Hero>}
    {!tr.setup && <Btn kind="soft" label="Add my training days and get a timeline" onPress={() => nav.navigate('Train')} />}
    {easingIn(tr) && <Note tone="good">First two weeks: one set fewer on each exercise, and stop with 3 reps in the tank. It keeps the soreness down so you make the next session.</Note>}
    <View><H size={20}>Your routine</H>{tr.routines.map(r => <Line key={r.id} style={{ alignItems: 'flex-start', paddingVertical: 12 }}>
      <View style={{ flex: 1, gap: 2 }}><T w="bold">{r.day != null && r.name !== DAYS[r.day] ? `${DAYS[r.day]}, ${r.name}` : r.name}</T>{g.next?.id === r.id && <T size={14} w="mid" c={t.accent}>{`Next, ${g.next.when.toLowerCase()}`}</T>}<T size={14} soft>{r.moves.map(m => exName(m.ex)).join(', ')}</T></View>
      <IconBtn icon={Pencil} label={`Edit ${r.name}`} c={t.soft} onPress={() => nav.navigate('Routine', { id: r.id })} /><Btn small kind="soft" label="Start" onPress={() => start(r)} /></Line>)}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Btn small kind="soft" icon={Plus} label="Add a workout" style={{ flex: 1 }} onPress={() => nav.navigate('Routine', {})} /><Btn small kind="plain" label="Change my plan" style={{ flex: 1 }} onPress={() => nav.navigate('Train')} /></View></View>
    <View style={{ gap: 9 }}><H size={20}>Sets a week</H>{MUSCLES.map(m => <View key={m} accessible accessibilityLabel={`${m}, ${Math.round(v[m])} sets`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T size={15} style={{ width: 96 }}>{m[0].toUpperCase() + m.slice(1)}</T><View style={{ flex: 1 }}><Bar part={v[m] / 16} colour={v[m] >= 6 ? t.good : t.fat} track={t.line} /></View><T size={15} w="bold" style={{ width: 26, textAlign: 'right' }}>{String(Math.round(v[m]))}</T></View>)}
      <T size={14} soft>About 10 a week is a good aim for growing a muscle. Exercises that help a muscle count as half.</T></View>
    {tr.sessions.length > 0 && <View><H size={20}>Past workouts</H>{tr.sessions.slice(0, all ? 200 : 5).map(s => <Line key={s.id} label={`${s.name}, ${dayText(s.date)}`} onPress={() => nav.navigate('Past', { id: s.id })}><View style={{ flex: 1 }}><T w="bold">{s.name}</T><T size={14} soft lines={1}>{s.lifts.map(l => `${exName(l.ex)} ${setsText(l.sets)}`).join(' · ')}</T></View><T size={14} soft>{dayText(s.date)}</T></Line>)}
      {!all && tr.sessions.length > 5 && <Btn small kind="plain" label={`Show all ${tr.sessions.length}`} onPress={() => setAll(true)} />}</View>}
  </>;
}

function FoodPart() {
  const t = useTheme(), data = useData(), tr = useTraining(), { log, say, train } = useApp(), g = glance(data, tr), [slot, setSlot] = useState<Slot>(() => { const m = defaultMeal(); return m === 'snacks' ? 'dinner' : m; }), [open, setOpen] = useState(''), ideas = mealIdeas(data, tr, slot), sup = supplements(data, tr);
  const taste = (k: 'easy' | 'fussyVeg') => train(x => ({ tastes: { ...x.tastes, [k]: !x.tastes[k] } }));
  return <>
    <TargetsCard />
    {data.showNumbers && <Note tone="good">{g.proteinLeft > 0 ? `${g.proteinLeft}g of protein to go today, with ${Math.max(0, g.kcalLeft).toLocaleString('en-GB')} kcal to fit it in.` : "You've hit today's protein."}</Note>}
    <View style={{ gap: 12 }}><H size={20}>Meals that get you there</H>
      <Wrap>{(['breakfast', 'lunch', 'dinner', 'snack'] as Slot[]).map(s => <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} on={s === slot} onPress={() => setSlot(s)} />)}</Wrap>
      <Wrap><Chip label="Keep it easy" on={tr.tastes.easy} onPress={() => taste('easy')} /><Chip label="Go light on veg" on={tr.tastes.fussyVeg} onPress={() => taste('fussyVeg')} /></Wrap>
      <View>{ideas.map(r => { const n = recipeNutrients(r.id), on = open === r.id; return <View key={r.id}>
        <Line label={r.name} onPress={() => setOpen(on ? '' : r.id)} style={on ? { borderBottomWidth: 0 } : undefined}><View style={{ flex: 1 }}><T w="bold">{r.name}</T><T size={14} soft>{[`${r.mins} min`, data.showNumbers && `${Math.round(n.protein ?? 0)}g protein`, data.showNumbers && `${Math.round(n.kcal)} kcal`].filter(Boolean).join(' · ')}</T></View><ChevronRight size={20} color={t.soft} style={{ transform: [{ rotate: on ? '90deg' : '0deg' }] }} /></Line>
        {on && <Card style={{ gap: 10, paddingVertical: 14, marginBottom: 10 }}><T size={15}>{r.ing.map(([id, a]) => `${PRODUCT_BY_ID[id].name}, ${kitchenAmount(PRODUCT_BY_ID[id], a)}`).join('\n')}</T><Wiggle />{r.steps.map((x, i) => <T key={i} size={15}>{`${i + 1}. ${x}`}</T>)}<Btn small kind="soft" icon={Plus} label="I ate this" onPress={() => { const m = slot === 'snack' ? 'snacks' : slot; log(m, [{ food: recipeFood(r), amt: 1 }], dayKey()); say(`Added to today's ${m}`); }} /></Card>}</View>; })}
        {!ideas.length && <Note>Nothing fits your food needs here. Try another meal.</Note>}</View>
      <T size={14} soft>These skip anything ruled out under You, Food needs. A new few appear each day.</T></View>
    <View style={{ gap: 4 }}><H size={20}>Supplements worth a look</H>
      {sup.list.map(s => <View key={s.id} style={{ paddingVertical: 10, gap: 2 }}><T w="bold">{s.name}</T><T size={15}>{s.why}</T><T size={15}>{s.how}</T><T size={13} soft>{`Based on: ${s.source}`}</T></View>)}
      {sup.more > 0 && <T size={15} soft>{`Log ${sup.more} more full ${sup.more === 1 ? 'day' : 'days'}, by search or photo, and I can judge protein and the rest.`}</T>}
      <T size={14} soft>Food first. Ask a pharmacist before starting one if you take medicine, are pregnant or have a health condition.</T></View>
  </>;
}

/** What to eat for the goal, who set it, and why it last changed. */
function TargetsCard() {
  const nav = useNav(), data = useData(), { setBody, say } = useApp(), b = data.body, x = b && targetsFor(b);
  if (!b || !x) return <Btn kind="soft" label="Set my goal" onPress={() => nav.navigate('Setup')} />;
  return <Card style={{ gap: 8, paddingVertical: 16 }}>
    {data.showNumbers ? <><H size={26}>{`${x.kcal.toLocaleString('en-GB')} kcal, ${x.protein}g protein`}</H><T size={15}>{`With about ${x.carbs}g carbs and ${x.fat}g fat a day. Your food shop uses the same targets.`}</T></> : <T>Your targets are set and shape your food shop.</T>}
    <T size={15} soft>{b.coach ? b.coach.why ?? 'Set by your coach for gaining muscle while staying lean. Weigh in weekly and it corrects itself every two weeks.' : 'Set from your goal, and fixed until you change it.'}</T>
    <View style={{ flexDirection: 'row', gap: 8 }}>{!b.coach && <Btn small label="Let the coach set it" style={{ flex: 1 }} onPress={() => { setBody(coached(b)); say('Your coach is on it', () => setBody(b)); }} />}<Btn small kind="plain" label="Change" style={{ flex: 1 }} onPress={() => nav.navigate('Goal')} /></View></Card>;
}

export function CoachScreen() {
  const nav = useNav(), t = useTheme(), i = useSafeAreaInsets(), [part, setPart] = useState<Part>('today');
  // Every visit, see whether the fortnightly check wants a change. It rarely does.
  const data = useData(), { setBody, say } = useApp();
  useEffect(() => { const b = data.body, c = coachCheck(data); if (b && c) { setBody({ ...b, coach: { on: dayKey(), ...c } }); say('Your coach changed your calories', () => setBody({ ...b, coach: { ...b.coach!, on: dayKey() } })); } }, [data]); // eslint-disable-line
  const go = (to: NonNullable<Tip['go']>) => { if (to === 'meals') setPart('food'); else if (to === 'train') setPart('training'); else if (to === 'setup') nav.navigate('Train'); else if (to === 'goal') nav.navigate('Setup'); else (nav as any).navigate('Tabs', { screen: 'Progress' }); };
  return <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: i.top + 14, paddingHorizontal: PAD, paddingBottom: 40, gap: 20 }} keyboardShouldPersistTaps="handled">
    <View style={{ gap: 4 }}><H size={32}>Coach</H><Wiggle colour={t.accent} thick={3} width={84} /></View>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line }}>{([['today', 'Today'], ['training', 'Training'], ['food', 'Food']] as [Part, string][]).map(([k, label]) =>
      <Line key={k} onPress={() => setPart(k)} label={label} style={{ flex: 1, minHeight: 46, justifyContent: 'center', borderBottomWidth: 3, borderColor: part === k ? t.accent : 'transparent' }}><T w={part === k ? 'bold' : 'mid'} soft={part !== k}>{label}</T></Line>)}</View>
    {part === 'today' ? <TodayPart go={go} /> : part === 'training' ? <TrainingPart /> : <FoodPart />}
  </ScrollView>;
}
