import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { EXERCISES, BY_ID } from '../data/exercises';
import { dayKey, uid } from '../lib/nutrition';
import { KITS, LEVELS, buildRoutines, carry, exName, findExercise, history, logInto, moveFor, newLift, parseSets, records, restFor, setsText, suggest, volume, type Move, type Routine, type SetLog, type TrainSetup } from '../lib/training';
import { useApp, useTraining } from '../store/app';
import { ArrowUp, Check, Plus, Trash2, X } from '../ui/icons';
import { Btn, Card, Chip, Field, H, IconBtn, Line, Note, NumField, Page, Pick, Stepper, T, Toggle, Wrap } from '../ui/kit';
import { useNav, useParams } from '../ui/nav';
import { useTheme } from '../ui/theme';
import { dayText } from './coach';

const WEEK: [number, string][] = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

/** The questions a trainer asks first. */
export function TrainScreen() {
  const nav = useNav(), tr = useTraining(), { train, say, ask } = useApp(), old = tr.setup, [s, setS] = useState<TrainSetup>(old ?? { days: [1, 2, 4, 5], kit: 'gym', level: 'back', mins: 60, gainKg: 4, start: dayKey() }), set = (p: Partial<TrainSetup>) => setS(x => ({ ...x, ...p })), n = s.days.length, mine = tr.routines.some(r => r.own);
  const save = (rebuild: boolean) => { train(() => ({ setup: { ...s, start: old && !rebuild ? old.start : dayKey() }, ...(rebuild ? { routines: buildRoutines(s) } : {}) })); say(rebuild ? 'Your plan is ready' : 'Saved'); nav.goBack(); };
  const build = () => (tr.routines.length ? ask({ title: 'Replace your routine?', body: 'I write a new one from these answers. Your past workouts and weights stay.', yes: 'Write a new plan', run: () => save(true) }) : save(true));
  return <Page title="Your training" onBack={() => nav.goBack()} footer={mine ? <><Btn label="Save and keep my routine" disabled={!n} onPress={() => save(false)} /><Btn small kind="plain" label="Write me a new plan instead" disabled={n < 2} onPress={build} /></> : <><Btn label={n < 2 ? 'Pick at least 2 days' : 'Write my plan'} disabled={n < 2} onPress={build} />{tr.routines.length > 0 && n > 0 && <Btn small kind="plain" label="Keep my routine, just save these" onPress={() => save(false)} />}</>}>
    <View style={{ gap: 8 }}><H size={19}>Which days can you train?</H><Wrap>{WEEK.map(([d, l]) => <Chip key={d} label={l} on={s.days.includes(d)} onPress={() => set({ days: s.days.includes(d) ? s.days.filter(x => x !== d) : [...s.days, d].sort() })} />)}</Wrap>
      <T size={14} soft>{n > 5 ? 'Plans use five workouts and rotate. A rest day or two is when you grow.' : n === 4 ? 'Four days hits every muscle twice. A good spot for size.' : 'Three or four is plenty to grow on.'}</T></View>
    <View style={{ gap: 8 }}><H size={19}>How long have you got?</H><Wrap>{[45, 60, 75].map(m => <Chip key={m} label={`${m} min`} on={s.mins === m} onPress={() => set({ mins: m })} />)}</Wrap></View>
    <View style={{ gap: 8 }}><H size={19}>What do you train with?</H><Pick value={s.kit} onChange={kit => set({ kit })} options={(Object.keys(KITS) as (keyof typeof KITS)[]).map(k => ({ value: k, ...KITS[k] }))} /></View>
    <View style={{ gap: 8 }}><H size={19}>Where are you starting from?</H><Pick value={s.level} onChange={level => set({ level })} options={(Object.keys(LEVELS) as (keyof typeof LEVELS)[]).map(k => ({ value: k, ...LEVELS[k] }))} /></View>
    <Toggle label="Upper body first" hint="The coach won't flag light leg work while this is on" on={!!s.upper} onChange={upper => set({ upper })} />
    <View style={{ gap: 8 }}><H size={19}>How much muscle do you want?</H><Wrap>{[[2, 'A bit, 2kg'], [4, 'Noticeable, 4kg'], [6, 'A lot, 6kg']].map(([k, l]) => <Chip key={k} label={l as string} on={s.gainKg === k} onPress={() => set({ gainKg: k as number })} />)}</Wrap>
      <NumField label="Or your own number" suffix="kg" value={s.gainKg} onChange={v => { if (v && v <= 20) set({ gainKg: v }); }} hint="If you've been there before, it's roughly your weight then minus your weight now" /></View>
    <T size={14} soft>General training advice for healthy adults. Check with a GP or physio first if you have an injury or a heart condition.</T>
  </Page>;
}

/** Choose an exercise, or type one that isn't listed. */
function PickMove({ onPick, onClose }: { onPick: (ex: string) => void; onClose: () => void }) {
  const [q, setQ] = useState(''), s = q.trim().toLowerCase(), guess = s ? findExercise(s) : null, list = EXERCISES.filter(x => !s || [x.name, x.main, ...x.aka].some(n => n.toLowerCase().includes(s))), rows = guess && !list.includes(guess) ? [guess, ...list] : list;
  return <Page title="Choose an exercise" close onBack={onClose}>
    <Field value={q} onChangeText={setQ} placeholder="Name or muscle" accessibilityLabel="Search exercises" autoCorrect={false} maxLength={40} />
    <View>{rows.map(x => <Line key={x.id} label={x.name} onPress={() => onPick(x.id)}><View style={{ flex: 1 }}><T w="bold">{x.name}</T><T size={14} soft>{[x.main, ...x.also].join(', ')}</T></View></Line>)}</View>
    {s.length > 1 && <Btn kind="soft" icon={Plus} label={`Add "${q.trim()}" as my own`} onPress={() => onPick('my:' + q.trim())} />}
  </Page>;
}

export function RoutineScreen() {
  const nav = useNav(), t = useTheme(), { id } = useParams<'Routine'>() ?? {}, tr = useTraining(), { train, say } = useApp(), old = tr.routines.find(r => r.id === id), [name, setName] = useState(old?.name ?? ''), [moves, setMoves] = useState<Move[]>(old?.moves ?? []), [day, setDay] = useState(old?.day), [pick, setPick] = useState(false);
  const edit = (k: number, p: Partial<Move>) => setMoves(m => m.map((x, i) => (i === k ? { ...x, ...p } : x)));
  if (pick) return <PickMove onClose={() => setPick(false)} onPick={ex => { setMoves(m => [...m, moveFor(ex)]); setPick(false); }} />;
  const save = () => { const r: Routine = { id: old?.id ?? uid(), name: name.trim(), ...(day != null ? { day } : {}), ...(old && !old.own ? {} : { own: true }), moves: moves.map(m => ({ ...m, hi: Math.max(m.lo, m.hi) })) }; train(x => ({ routines: old ? x.routines.map(y => (y.id === r.id ? r : y)) : [...x.routines, r] })); say(`Saved ${r.name}`); nav.goBack(); };
  const remove = () => { const before = tr.routines; train(x => ({ routines: x.routines.filter(r => r.id !== old!.id) })); say(`Deleted ${old!.name}`, () => train(() => ({ routines: before }))); nav.goBack(); };
  return <Page title={old ? 'Edit workout' : 'New workout'} onBack={() => nav.goBack()} footer={<><Btn label="Save workout" disabled={!name.trim() || !moves.length} onPress={save} />{old && <Btn small kind="plain" icon={Trash2} label="Delete workout" onPress={remove} />}</>}>
    <Field label="Name" value={name} onChangeText={setName} placeholder="Push, Legs, Upper A" maxLength={40} />
    <View style={{ gap: 6 }}><T size={14} w="mid" soft>Day</T><Wrap><Chip label="Any" on={day == null} onPress={() => setDay(undefined)} />{WEEK.map(([d, l]) => <Chip key={d} label={l} on={day === d} onPress={() => setDay(d)} />)}</Wrap></View>
    {moves.map((m, k) => <Card key={k + m.ex} style={{ gap: 8, paddingVertical: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T w="bold" style={{ flex: 1 }}>{exName(m.ex)}</T>{k > 0 && <IconBtn icon={ArrowUp} label={`Move ${exName(m.ex)} up`} c={t.soft} onPress={() => setMoves(x => { const y = [...x]; [y[k - 1], y[k]] = [y[k], y[k - 1]]; return y; })} />}<IconBtn icon={X} label={`Remove ${exName(m.ex)}`} c={t.soft} onPress={() => setMoves(x => x.filter((_, i) => i !== k))} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Stepper label={`sets of ${exName(m.ex)}`} min={1} max={10} value={m.sets} show={`${m.sets} set${m.sets > 1 ? 's' : ''}`} onChange={sets => edit(k, { sets })} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}><NumField style={{ flex: 1 }} whole value={m.lo} onChange={v => { if (v) edit(k, { lo: Math.min(100, v) }); }} /><T soft>to</T><NumField style={{ flex: 1 }} whole value={m.hi} onChange={v => { if (v) edit(k, { hi: Math.min(100, v) }); }} /></View></View>
      <NumField label={m.note ? `Starting weight, ${m.note}` : 'Starting weight'} suffix="kg" value={m.kg ?? null} onChange={v => edit(k, { kg: v && v <= 600 ? v : undefined })} />
      {BY_ID[m.ex] && <T size={14} soft>{BY_ID[m.ex].cue}</T>}</Card>)}
    <Btn kind="soft" icon={Plus} label="Add exercise" onPress={() => setPick(true)} />
    {moves.length > 0 && <T size={14} soft>{`About ${Math.round(moves.reduce((s, m) => s + m.sets * (restFor(m.ex) / 60 + 0.8), 5) / 5) * 5} minutes with rests.`}</T>}
  </Page>;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export function SessionScreen() {
  const nav = useNav(), t = useTheme(), tr = useTraining(), { train, say, ask, finishSession } = useApp(), a = tr.active, [typed, setTyped] = useState(''), [err, setErr] = useState(''), [pick, setPick] = useState<number | 'add' | null>(null), [until, setUntil] = useState(0), [, tick] = useState(0), [end, setEnd] = useState<{ text: string[]; name: string } | null>(null), leaving = useRef(false);
  useEffect(() => { if (!until) return; const x = setInterval(() => { tick(n => n + 1); if (Date.now() > until + 4000) setUntil(0); }, 500); return () => clearInterval(x); }, [until]);
  if (end) return <Page title="Workout saved" footer={<Btn label="Done" onPress={() => nav.goBack()} />}><H size={30}>{end.name}</H>{end.text.map(x => <T key={x}>{x}</T>)}<Note tone="good">Get some protein in over the next few hours, and next time's weights are already worked out.</Note></Page>;
  if (!a) return <Page title="Workout" onBack={() => nav.goBack()}><Note>No workout in progress.</Note></Page>;
  const lifts = a.lifts, put = (fn: (l: typeof lifts) => typeof lifts) => train(x => (x.active ? { active: { ...x.active, lifts: fn(x.active.lifts) } } : {}));
  const setRow = (k: number, j: number, p: Partial<SetLog>) => put(ls => ls.map((l, i) => (i === k ? { ...l, sets: l.sets.map((s, q) => (q === j ? { ...s, ...p } : s)) } : l)));
  if (pick !== null) return <PickMove onClose={() => setPick(null)} onPick={ex => { put(ls => (pick === 'add' ? [...ls, newLift(moveFor(ex), tr.sessions)] : ls.map((l, i) => (i === pick ? newLift(moveFor(ex, l.sets.length), tr.sessions) : l)))); setPick(null); }} />;
  const done = lifts.reduce((n, l) => n + l.sets.filter(s => s.done).length, 0), total = lifts.reduce((n, l) => n + l.sets.length, 0), left = Math.max(0, Math.ceil((until - Date.now()) / 1000)), current = (lifts.find(l => l.sets.some(s => !s.done)) ?? lifts[lifts.length - 1])?.ex;
  const type = () => { const p = parseSets(typed, current); if (!p?.ex) return setErr('Try "bench 60kg 8, 8, 7" or "60 x 8".'); train(x => (x.active ? { active: logInto(x.active, p.ex!, p.sets, x.sessions) } : {})); setUntil(Date.now() + restFor(p.ex) * 1000); say(`${exName(p.ex)}: ${setsText(p.sets)}`); setTyped(''); setErr(''); };
  const finish = () => {
    if (leaving.current) return; const go = () => { leaving.current = true; const before = useApp.getState().data!.training!.sessions, s = finishSession(); if (!s) { say('Nothing was logged, so nothing was saved'); return nav.goBack(); }
      const pb = records(s, before), kg = volume(s), mins = Math.round((s.end! - s.start) / 60000); setEnd({ name: s.name, text: [`${s.lifts.reduce((n, l) => n + l.sets.length, 0)} sets${mins > 4 && mins < 240 ? ` in ${mins} minutes` : ''}${kg ? `, ${Math.round(kg).toLocaleString('en-GB')}kg lifted in total` : ''}.`, ...(pb.length ? [`New bests: ${pb.map(exName).join(', ')}.`] : [])] }); };
    if (done && done < total) ask({ title: 'Finish here?', body: `${total - done} ${total - done === 1 ? 'set is' : 'sets are'} not ticked. Only ticked sets are saved.`, yes: 'Finish workout', run: go }); else go();
  };
  return <Page title={a.name} onBack={() => nav.goBack()} footer={<>
    {until > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T w="bold" size={22} c={left ? t.accent : t.good} style={{ flex: 1 }}>{left ? `Rest ${clock(left)}` : 'Go'}</T><Btn small kind="soft" label="+30s" onPress={() => setUntil(u => Math.max(u, Date.now()) + 30000)} /><Btn small kind="plain" label="Skip" onPress={() => setUntil(0)} /></View>}
    <Btn label={done ? `Finish, ${done} of ${total} sets done` : 'Finish workout'} onPress={finish} /></>}>
    <View style={{ gap: 6 }}><View style={{ flexDirection: 'row', gap: 8 }}><Field style={{ flex: 1 }} value={typed} onChangeText={v => { setTyped(v); setErr(''); }} placeholder="bench 60kg 8, 8, 7" accessibilityLabel="Type or dictate a set" autoCorrect={false} returnKeyType="done" onSubmitEditing={type} maxLength={120} /><Btn small label="Log" disabled={!typed.trim()} style={{ height: 50 }} onPress={type} /></View>
      <T size={14} soft>{err || 'Type a set or say it with the keyboard mic. Or fill in the rows and tick them.'}</T></View>
    {lifts.map((l, k) => { const h = history(l.ex, tr.sessions)[0], s = suggest(l, tr.sessions); return <Card key={k + l.ex} style={{ gap: 8, paddingVertical: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><H size={19}>{exName(l.ex)}</H><T size={14} soft>{`${l.lo} to ${l.hi} reps${h ? `. Last time ${setsText(h.sets)}` : ''}`}</T></View><Btn small kind="plain" label="Swap" onPress={() => setPick(k)} /></View>
      <T size={14}>{s.why}</T>{l.ex === 'assisted-pull-up' && <T size={14} soft>{BY_ID[l.ex].cue}</T>}
      {l.sets.map((x, j) => <View key={j} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: x.done ? 0.65 : 1 }}><T w="bold" style={{ width: 16 }}>{String(j + 1)}</T>
        <NumField style={{ flex: 1.2 }} suffix="kg" value={x.kg} onChange={kg => setRow(k, j, { kg: kg != null && kg <= 600 ? kg : null })} /><NumField style={{ flex: 1 }} suffix="reps" whole value={x.reps} onChange={reps => setRow(k, j, { reps: reps != null && reps <= 200 ? reps : null })} />
        <IconBtn icon={Check} label={x.done ? `Set ${j + 1} done. Undo` : `Set ${j + 1} done`} bg={x.done ? t.brand : t.brandSoft} c={x.done ? t.onBrand : t.brand} onPress={() => { if (!x.done && !x.reps) return say('Add your reps first'); put(ls => ls.map((y, q) => { if (q !== k) return y; const sets = y.sets.map((z, w) => (w === j ? { ...z, done: !x.done } : z)); return { ...y, sets: x.done ? sets : carry(sets, x.kg) }; })); if (!x.done) setUntil(Date.now() + restFor(l.ex) * 1000); }} /></View>)}
      <View style={{ flexDirection: 'row' }}><Btn small kind="plain" icon={Plus} label="Set" onPress={() => put(ls => ls.map((y, i) => (i === k ? { ...y, sets: [...y.sets, { ...(y.sets[y.sets.length - 1] ?? { kg: null, reps: l.lo }), done: false }] } : y)))} />{l.sets.length > 1 && !l.sets[l.sets.length - 1].done && <Btn small kind="plain" label="Remove last" onPress={() => put(ls => ls.map((y, i) => (i === k ? { ...y, sets: y.sets.slice(0, -1) } : y)))} />}</View></Card>; })}
    <Btn kind="soft" icon={Plus} label="Add exercise" onPress={() => setPick('add')} />
    <Btn kind="plain" label="Cancel this workout" onPress={() => ask({ title: 'Cancel this workout?', body: 'Nothing from it is saved.', yes: 'Cancel workout', run: () => { train(() => ({ active: null })); nav.goBack(); } })} />
  </Page>;
}

export function PastScreen() {
  const nav = useNav(), { id } = useParams<'Past'>(), tr = useTraining(), { train, say } = useApp(), s = tr.sessions.find(x => x.id === id);
  if (!s) return <Page title="Workout" onBack={() => nav.goBack()}><Note>This workout has gone.</Note></Page>;
  return <Page title={s.name} onBack={() => nav.goBack()} footer={<Btn small kind="plain" icon={Trash2} label="Delete workout" onPress={() => { const before = tr.sessions; train(x => ({ sessions: x.sessions.filter(y => y.id !== id) })); say('Workout deleted', () => train(() => ({ sessions: before }))); nav.goBack(); }} />}>
    <T soft>{dayText(s.date)}</T><View>{s.lifts.map((l, i) => <Line key={i}><View style={{ flex: 1 }}><T w="bold">{exName(l.ex)}</T><T soft>{setsText(l.sets)}</T></View></Line>)}</View>
  </Page>;
}
