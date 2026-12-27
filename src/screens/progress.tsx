import { Camera, ImagePlus, Trash2, X } from '../ui/icons';
import React, { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line as SvgLine, Path, Text as SvgText } from 'react-native-svg';
import { bmi, bmiBand, dayKey, healthyWeight, shiftDay, showWeight, sumEntries, targetsFor, uid } from '../lib/nutrition';
import { deletePhoto, photoUri, pickPhoto } from '../lib/photos';
import { MEALS, useApp, useData, type Photo } from '../store/app';
import { Btn, Chip, H, IconBtn, Note, T, Wrap, tap } from '../ui/kit';
import { F, PAD, useTheme } from '../ui/theme';
import { useNav } from '../ui/nav';
import { Wiggle } from '../ui/wave';
import { WeightInput } from './setup';

const short = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const dayNo = (k: string) => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

function WeightChart({ points, metric }: { points: { date: string; kg: number }[]; metric: boolean }) {
  const t = useTheme(), [w, setW] = useState(0), h = 190, L = 44, R = 14, T0 = 14, B = 26;
  const u = (kg: number) => (metric ? kg : kg * 2.20462 / 14), v = points.map(p => u(p.kg)), lo0 = Math.min(...v), hi0 = Math.max(...v), gap = Math.max((hi0 - lo0) * 0.25, metric ? 0.8 : 0.12), lo = lo0 - gap, hi = hi0 + gap;
  const d0 = dayNo(points[0].date), d1 = Math.max(dayNo(points[points.length - 1].date), d0 + 1);
  const x = (k: string) => L + ((dayNo(k) - d0) / (d1 - d0)) * (w - L - R), y = (n: number) => T0 + ((hi - n) / (hi - lo)) * (h - T0 - B), ticks = [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1], last = points[points.length - 1];
  return <View accessible accessibilityLabel={`Weight from ${showWeight(points[0].kg, metric)} on ${short(points[0].date)} to ${showWeight(last.kg, metric)} on ${short(last.date)}`} onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: h }}>
    {w > 0 && <Svg width={w} height={h}>
      {ticks.map(n => <React.Fragment key={n}><SvgLine x1={L} x2={w - R} y1={y(n)} y2={y(n)} stroke={t.line} strokeWidth={1} /><SvgText x={L - 8} y={y(n) + 4} fontSize={13} fontFamily={F.body} fill={t.soft} textAnchor="end">{n.toFixed(1)}</SvgText></React.Fragment>)}
      <Path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(v[i]).toFixed(1)}`).join('')} stroke={t.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      {points.length < 25 && points.map((p, i) => <Circle key={p.date} cx={x(p.date)} cy={y(v[i])} r={3.5} fill={t.accent} />)}
      <Circle cx={x(last.date)} cy={y(v[v.length - 1])} r={6} fill={t.label} stroke={t.accent} strokeWidth={2.5} />
      <SvgText x={L} y={h - 6} fontSize={13} fontFamily={F.body} fill={t.soft}>{short(points[0].date)}</SvgText>
      <SvgText x={w - R} y={h - 6} fontSize={13} fontFamily={F.body} fill={t.soft} textAnchor="end">{short(last.date)}</SvgText>
    </Svg>}
  </View>;
}

function BmiScale({ v }: { v: number }) {
  const t = useTheme(), a = 15, b = 35, pct = (n: number) => `${((Math.min(b, Math.max(a, n)) - a) / (b - a)) * 100}%` as const, bands: [number, number][] = [[15, 18.5], [18.5, 25], [25, 30], [30, 35]];
  return <View style={{ gap: 6 }}>
    <View style={{ height: 26, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }}>{bands.map(([x, y]) => <View key={x} style={{ flex: y - x, backgroundColor: x === 18.5 ? t.good : t.line }} />)}</View>
      <View style={{ position: 'absolute', left: pct(v), marginLeft: -4, width: 8, height: 26, borderRadius: 4, backgroundColor: t.ink, borderWidth: 1.5, borderColor: t.bg }} />
    </View>
    <View style={{ height: 18 }}>{[18.5, 25, 30].map(n => <View key={n} style={{ position: 'absolute', left: pct(n), width: 40, marginLeft: -20, alignItems: 'center' }}><T size={13} soft>{String(n)}</T></View>)}</View>
  </View>;
}

export function ProgressScreen() {
  const t = useTheme(), i = useSafeAreaInsets(), data = useData(), { logWeight, patch, say, ask } = useApp(), b = data.body ?? { sex: 'male' as const, age: 30, heightCm: 170, weightKg: 70, activity: 'light' as const, goal: 'maintain' as const, pace: 'gentle' as const }, set = !!data.body, nav = useNav(), [kg, setKg] = useState<number | null>(b.weightKg), [reveal, setReveal] = useState(false), [open, setOpen] = useState<Photo | null>(null), [span, setSpan] = useState<30 | 90 | 0>(90);
  const show = data.showNumbers || reveal, from = span ? shiftDay(dayKey(), -span) : '', pts = data.weights.filter(w => w.date >= from), v = bmi(b.weightKg, b.heightCm), [lo, hi] = healthyWeight(b.heightCm), x = targetsFor(b);
  const week = Array.from({ length: 7 }, (_, k) => shiftDay(dayKey(), k - 6)).map(d => ({ d, k: sumEntries(MEALS.flatMap(m => data.diary[d]?.[m] ?? [])).kcal })), logged = week.filter(d => d.k > 0), avg = logged.length ? logged.reduce((s, d) => s + d.k, 0) / logged.length : 0, top = Math.max(x.kcal * 1.15, ...week.map(d => d.k));
  const add = async (from: 'camera' | 'library') => { try { const src = await pickPhoto(from); if (src === 'denied') return say('Allow the camera in Settings to take a photo.'); if (src) patch({ photos: [...useApp.getState().data!.photos, { id: uid(), date: dayKey(), src }] }); } catch { say("That photo couldn't be saved. Try another."); } };
  const okKg = !!kg && kg >= 30 && kg <= 300;
  if (open) return <View style={{ flex: 1, backgroundColor: '#000', paddingTop: i.top, paddingBottom: i.bottom }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}><IconBtn icon={X} label="Close photo" c="#fff" onPress={() => setOpen(null)} /><T c="#fff" w="bold" center style={{ flex: 1 }}>{short(open.date)}</T><IconBtn icon={Trash2} label="Delete photo" c="#fff" onPress={() => ask({ title: 'Delete this photo?', body: "It's removed from Ramay for good. Any copy in your camera roll stays.", yes: 'Delete photo', run: () => { deletePhoto(open.src); patch({ photos: data.photos.filter(p => p.id !== open.id) }); setOpen(null); } })} /></View>
    <Image source={{ uri: photoUri(open.src) }} resizeMode="contain" style={{ flex: 1 }} accessibilityLabel={`Progress photo, ${short(open.date)}`} /></View>;
  return <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: i.top + 14, paddingHorizontal: PAD, paddingBottom: 40, gap: 18 }} keyboardShouldPersistTaps="handled">
    <View style={{ gap: 4 }}><H size={32}>Progress</H><Wiggle colour={t.accent} thick={3} width={84} /></View>
    {!set ? <View style={{ gap: 12 }}><Note>Set your goal and this page tracks your weight, BMI and weekly calories.</Note><Btn label="Set my goal" onPress={() => nav.navigate('Setup')} /></View> : !show ? <View style={{ gap: 12 }}><Note>Weight, BMI and calories are hidden, as you asked.</Note><Btn kind="soft" label="Show them this once" onPress={() => setReveal(true)} /></View> : <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}><View style={{ flex: 1 }}><WeightInput label="Today's weight" kg={kg} metric={data.metric} onChange={setKg} /></View><Btn small style={{ height: 50 }} label="Log" disabled={!okKg} onPress={() => { logWeight(kg!); say('Weight logged'); }} /></View>
      {data.weights.length > 1 ? <View style={{ gap: 10 }}>
        <Wrap>{([[30, 'Month'], [90, '3 months'], [0, 'All']] as const).map(([d, l]) => <Chip key={d} label={l} on={span === d} onPress={() => setSpan(d)} />)}</Wrap>
        {pts.length > 1 ? <WeightChart points={pts} metric={data.metric} /> : <Note>Only one weigh-in in this period.</Note>}
        <T size={14} soft>{`${data.metric ? 'In kg' : 'In stone'}. Day-to-day swings of 1 to 2kg are normal, so look at the overall line.`}</T></View>
        : <Note>Log your weight again another day and a chart appears here. Once a week is plenty.</Note>}
      <View style={{ gap: 10, marginTop: 6 }}><H size={20}>BMI</H>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}><H size={40}>{v.toFixed(1)}</H><T w="bold">{bmiBand(v).label}</T></View><BmiScale v={v} />
        <T size={14} soft>{`The healthy range for your height is about ${showWeight(lo, data.metric)} to ${showWeight(hi, data.metric)}. BMI can't tell muscle from fat, so it reads high for muscular people. The NHS uses lower cut-offs (23 and 27.5) for people with an Asian, Black African, African-Caribbean or Middle Eastern background.`}</T></View>
      <View style={{ gap: 10, marginTop: 6 }}><H size={20}>{logged.length ? `${Math.round(avg).toLocaleString('en-GB')} kcal a day this week` : 'Your week'}</H>
        <View accessible accessibilityLabel={week.map(d => `${short(d.d)}: ${Math.round(d.k)} kcal`).join(', ')} style={{ height: 130, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (x.kcal / top) * 104, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: t.soft }} />
          {week.map(d => <View key={d.d} style={{ flex: 1, alignItems: 'center', gap: 4 }}><View style={{ width: '100%', maxWidth: 34, height: d.k ? Math.max(4, (d.k / top) * 104) : 3, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: d.k ? t.accent : t.line }} /><T size={13} soft style={{ lineHeight: 18 }}>{new Date(d.d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'narrow' })}</T></View>)}</View>
        <T size={14} soft>{logged.length ? `The dashed line is your ${x.kcal.toLocaleString('en-GB')} target. The average only counts days you logged.` : 'Log a few meals and your week shows up here.'}</T></View>
    </>}
    <View style={{ gap: 12, marginTop: 6 }}><H size={20}>Photos</H>
      {data.photos.length === 0 && <T soft>Photos often show change the scales miss. They stay on this phone.</T>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{data.photos.map(p => <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={`Photo from ${short(p.date)}`} onPress={() => { tap(); setOpen(p); }} style={{ width: '31.5%' }}><Image source={{ uri: photoUri(p.src) }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: t.card }} /><T size={13} soft center>{short(p.date)}</T></Pressable>)}</View>
      <View style={{ flexDirection: 'row', gap: 10 }}>{Platform.OS !== 'web' && <Btn small kind="soft" icon={Camera} label="Take photo" style={{ flex: 1 }} onPress={() => void add('camera')} />}<Btn small kind="soft" icon={ImagePlus} label="Choose photo" style={{ flex: 1 }} onPress={() => void add('library')} /></View></View>
  </ScrollView>;
}
