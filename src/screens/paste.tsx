import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { fromCode, fromPack, type Pack } from '../lib/code';
import { coached } from '../lib/coach';
import { DAYS, exName, withRoutines } from '../lib/training';
import { sumEntries, uid } from '../lib/nutrition';
import { MEALS, defaultMeal, mealName, useApp, useData, useTraining } from '../store/app';
import { pasteText } from '../lib/vision';
import { Btn, Card, Chip, Field, H, Line, Note, Page, T, Wrap } from '../ui/kit';
import { useNav, useParams } from '../ui/nav';
import { amountText, dayLabel, kcalText } from './today';

/** Brings copied food in, from Claude, another day or another phone. Nothing is added until the button is pressed. */
export function PasteScreen() {
  const nav = useNav(), { code: c0 } = useParams<'Paste'>() ?? {}, data = useData(), tr = useTraining(), { log, day, setDay, setDiet, setBody, train, say } = useApp(), [code, setCode] = useState(c0 ?? ''), [err, setErr] = useState('');
  const one = fromCode(code), pack: Pack | null = fromPack(code) ?? (one ? { meals: { [defaultMeal()]: one.map(x => ({ food: x.food, amt: x.amt })) }, avoid: [], notes: [], tastes: {}, routines: [] } : null), [to, setTo] = useState<string | null>(null), target = to ?? pack?.day ?? day, used = MEALS.filter(m => pack?.meals[m]?.length), count = used.reduce((n, m) => n + pack!.meals[m]!.length, 0);
  const clash = used.filter(m => data.diary[target]?.[m]?.length), extras = !!pack && (pack.avoid.length > 0 || pack.notes.length > 0 || Object.keys(pack.tastes).length > 0), aims = !!pack && (!!pack.protein || !!pack.coach), noBody = aims && !data.body;
  const paste = async () => { const x = await pasteText(); if (x == null) return setErr('Your phone blocked pasting. Press and hold in the box and choose Paste.'); setCode(x); setErr(fromPack(x) || fromCode(x) ? '' : "That isn't a Ramay code. Copy it again and make sure you get all of it."); };
  const add = () => {
    for (const m of used) log(m, pack!.meals[m]!, target);
    if (pack!.avoid.length) setDiet({ ...data.diet, avoid: [...new Set([...data.diet.avoid, ...pack!.avoid])] });
    if (extras) train(x => ({ notes: [...pack!.notes, ...x.notes.filter(n => !pack!.notes.includes(n))].slice(0, 60), tastes: { ...x.tastes, ...pack!.tastes } }));
    if (pack!.routines.length) train(x => withRoutines({ ...x, setup: x.setup ?? pack!.setup ?? null }, pack!.routines));
    if (aims && data.body) setBody({ ...(pack!.coach ? coached(data.body) : data.body), ...(pack!.protein ? { customProtein: pack!.protein } : {}) });
    if (count) setDay(target); say(count ? `Added ${count} ${count === 1 ? 'food' : 'foods'} to ${dayLabel(target).toLowerCase()}` : 'Added to your coach'); nav.popToTop();
  };
  return <Page title={pack?.routines.length ? 'Update your coach' : 'Paste into Ramay'} close onBack={() => nav.goBack()} footer={pack ? <Btn label={count ? `Add ${count} ${count === 1 ? 'food' : 'foods'} to ${dayLabel(target).toLowerCase()}` : noBody ? 'Set my goal first' : pack.routines.length && tr.routines.length ? 'Replace my plan' : 'Add to my coach'} onPress={noBody ? () => nav.navigate('Setup') : add} /> : undefined}>
    {!pack && <><T>Copy a meal or a day with the copy icon in your diary, here or in Claude. Then paste it.</T>
      {Platform.OS === 'web' && <Btn label="Paste" onPress={() => void paste()} />}
      <Field label="Or paste the code here" value={code} onChangeText={v => { setCode(v); setErr(''); }} placeholder="RAMAY2:" autoCapitalize="none" autoCorrect={false} maxLength={200000} error={err || (code.trim().length > 8 ? "That isn't a full Ramay code yet." : undefined)} /></>}
    {pack && count > 0 && <><Wrap>{[...new Set([pack.day, day].filter((x): x is string => !!x))].map(d => <Chip key={d} label={dayLabel(d)} on={d === target} onPress={() => setTo(d)} />)}</Wrap>
      {clash.length > 0 && <Note>{`${clash.map(mealName).join(' and ')} already ${clash.length > 1 ? 'have' : 'has'} food on that day. These get added on top.`}</Note>}
      {used.map(m => { const es = pack.meals[m]!.map(e => ({ ...e, id: uid() })); return <Card key={m}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 }}><H size={19}>{mealName(m)}</H>{data.showNumbers && <T w="bold">{kcalText(sumEntries(es).kcal)}</T>}</View>{es.map(e => <Line key={e.id} style={{ minHeight: 48 }}><View style={{ flex: 1 }}><T w="mid">{e.food.name}</T><T size={14} soft>{amountText(e)}</T></View></Line>)}</Card>; })}</>}
    {pack && aims && <View style={{ gap: 6 }}><H size={19}>Your targets</H>{!!pack.protein && <T>{`${pack.protein}g of protein a day`}</T>}{pack.coach && <T>Calories set by your coach, for gaining muscle while staying lean</T>}{noBody && <Note>The coach needs your height, weight and goal to work these out. Set them, then come back to this page.</Note>}</View>}
    {pack && pack.routines.length > 0 && <>{tr.routines.length > 0 && <Note>This replaces the routine you have now. Workouts you've logged stay.</Note>}{pack.routines.map(r => <Card key={r.id} style={{ paddingVertical: 14, gap: 6 }}><H size={19}>{r.day != null && r.name !== DAYS[r.day] ? `${DAYS[r.day]}, ${r.name}` : r.name}</H>{r.moves.map((m, i) => <T key={i} size={15}>{`${exName(m.ex)}, ${m.sets} × ${m.lo} to ${m.hi}${m.note ? `, ${m.note}` : ''}`}</T>)}</Card>)}</>}
    {pack && extras && <View style={{ gap: 6 }}><H size={19}>For your coach</H>{pack.avoid.length > 0 && <T>{`Leave out of meal ideas and food shops: ${pack.avoid.join(', ')}`}</T>}{pack.tastes.easy && <T>Prefer easy meals</T>}{pack.tastes.fussyVeg && <T>Go light on vegetables</T>}{pack.notes.map(n => <T key={n}>{n}</T>)}</View>}
  </Page>;
}
