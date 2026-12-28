import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, View } from 'react-native';
import { amountOf, uid } from '../lib/nutrition';
import type { Found } from '../lib/photofood';
import { MAX_NOTE } from '../lib/photofood';
import { mealPhoto } from '../lib/photos';
import { EMBEDDED } from '../lib/platform';
import { fromCode, fromPack, toCode } from '../lib/code';
import { CLAUDE_COPY, copyText, findFood, pasteText } from '../lib/vision';
import type { Meal } from '../lib/types';
import { MEALS, mealName, useApp, useData } from '../store/app';
import { Btn, Card, Chip, Field, H, IconBtn, Note, NumField, Page, T, Wrap } from '../ui/kit';
import { Camera, ImagePlus, Search, X } from '../ui/icons';
import { useNav, useParams } from '../ui/nav';
import { useTheme } from '../ui/theme';
import { Wiggle } from '../ui/wave';
import { basket } from './add';
import { kcalText } from './today';

export function PhotoScreen() {
  const nav = useNav(), t = useTheme(), { meal: m0, template } = useParams<'Photo'>(), numbers = useData().showNumbers, { log, say } = useApp();
  const [pic, setPic] = useState<string | null>(null), [note, setNote] = useState(''), [asked, setAsked] = useState(''), [meal, setMeal] = useState<Meal>(m0), [found, setFound] = useState<(Found & { id: string })[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [code, setCode] = useState(''), [copied, setCopied] = useState(''), stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  const show = (r: Found[]) => { setFound(r.map(x => ({ ...x, id: uid() }))); setAsked(note.trim()); };
  const take = (text: string | null) => { if (text && fromPack(text)) return nav.replace('Paste', { code: text }); const r = text ? fromCode(text) : null; if (r) { setErr(''); setCode(''); show(r); } else setErr(text == null ? 'Your phone blocked pasting. Press and hold in the box below and choose Paste.' : "That isn't a Ramay code. In Claude, tap Copy for my phone app, then come back and paste."); };
  const choose = async (from: 'camera' | 'library') => { setErr(''); try { const p = await mealPhoto(from); if (p === 'denied') return setErr('Allow the camera in Settings, or choose a photo instead.'); if (p) { stop.current?.abort(); setPic(p); setFound(null); } } catch { setErr("That photo couldn't be opened. Try another."); } };
  const look = async () => {
    if (!pic || busy) return; const c = new AbortController(); stop.current = c; const timer = setTimeout(() => c.abort(), 60000); setBusy(true); setErr('');
    try { const r = await findFood(pic, note, c.signal); if (stop.current === c) { show(r); } } catch (e: any) { if (stop.current === c) setErr(e.message); }
    clearTimeout(timer); if (stop.current === c) setBusy(false);
  };
  const good = (found ?? []).filter(x => x.amt > 0), total = good.reduce((s, x) => s + amountOf(x.food, x.amt).kcal, 0), changed = found && note.trim() !== asked;
  const add = () => {
    const items = good.map(x => ({ food: x.food, amt: x.amt }));
    if (template) basket.items.push(...items.map(i => ({ ...i, id: uid() }))); else log(meal, items);
    say(`Added ${items.length} ${items.length === 1 ? 'food' : 'foods'}${template ? '' : ` to ${meal}`}`); if (template) nav.goBack(); else nav.popToTop();
  };
  const edit = (id: string, amt: number | null) => setFound(f => f!.map(x => (x.id === id ? { ...x, amt: amt ?? 0 } : x)));
  const copy = async () => { const c = toCode(good), ok = await copyText(c); setCopied(c); say(ok ? 'Copied. Now paste it in your phone app' : 'Copy the code below'); };
  return <Page title="Photo of your food" onBack={() => nav.goBack()} footer={found && !changed ? <>{EMBEDDED && good.length > 0 && !template && <Btn label="Copy for my phone app" onPress={() => void copy()} />}<Btn kind={EMBEDDED && !template ? 'soft' : 'main'} label={`Add ${good.length === 1 ? '1 food' : `${good.length} foods`}${template ? '' : ` to ${meal}`}${numbers ? `, ${kcalText(total)}` : ''}`} disabled={!good.length} onPress={add} /></> : EMBEDDED && pic ? <Btn icon={Search} busy={busy} label={found ? 'Look again' : 'Find the food'} onPress={() => void look()} /> : undefined}>
    {!EMBEDDED && !found && <>
      <T>Claude reads the photo with your normal Claude account, so there's nothing extra to pay or set up.</T>
      <Card>{['Open Ramay in Claude and tap + on any meal.', 'Take your photo there, add a comment, and tap Find the food.', 'Tap Copy for my phone app, then come back here and paste.'].map((s, i) => <View key={s} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}><H size={18} style={{ width: 20 }}>{i + 1}</H><T style={{ flex: 1 }}>{s}</T></View>)}</Card>
      <Btn icon={Camera} label="Open Ramay in Claude" onPress={() => void Linking.openURL(CLAUDE_COPY)} />
      {Platform.OS === 'web' && <Btn kind="soft" label="Paste from Claude" onPress={() => void pasteText().then(take)} />}
      <Field label="Or paste the code here" value={code} onChangeText={v => { setCode(v); if (fromCode(v) || fromPack(v)) take(v); }} placeholder="RAMAY1:" autoCapitalize="none" autoCorrect={false} maxLength={20000} />
    </>}
    {pic && <Image source={{ uri: 'data:image/jpeg;base64,' + pic }} accessibilityLabel="Your food" resizeMode="cover" style={{ width: '100%', aspectRatio: found?.length ? 2.6 : 4 / 3, borderRadius: 20, borderWidth: 1.5, borderColor: t.edge, backgroundColor: t.card }} />}
    {EMBEDDED && <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind={pic ? 'soft' : 'main'} icon={Camera} label={pic ? 'Retake' : 'Take photo'} style={{ flex: 1 }} onPress={() => void choose('camera')} /><Btn small kind="soft" icon={ImagePlus} label="Choose photo" style={{ flex: 1 }} onPress={() => void choose('library')} /></View>}
    {pic && <Field label="Anything it can't see? (optional)" value={note} onChangeText={setNote} maxLength={MAX_NOTE} placeholder="With mayo, cooked in butter" />}
    {busy && <T soft center>Looking at your food. This takes a few seconds.</T>}
    {!!err && <Note>{err}</Note>}
    {found && !found.length && <Note>No food found. Try a clearer photo from above, or describe it in the comment.</Note>}
    {!!found?.length && !template && <Wrap>{MEALS.map(m => <Chip key={m} label={mealName(m)} on={m === meal} onPress={() => setMeal(m)} />)}</Wrap>}
    {!!found?.length && <Card>{found.map((x, k) => <View key={x.id}>{k > 0 && <Wiggle />}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}><T w="mid" lines={2}>{x.food.name}</T><T size={14} soft>{[numbers && kcalText(amountOf(x.food, x.amt).kcal), !x.seen && 'from your comment', !x.sure && 'best guess'].filter(Boolean).join(' · ')}</T></View>
      <View style={{ width: 104 }}><NumField value={x.amt} suffix={x.food.unit ?? 'g'} whole onChange={v => edit(x.id, v)} /></View>
      <IconBtn icon={X} label={`Remove ${x.food.name}`} c={t.soft} onPress={() => setFound(f => f!.filter(y => y.id !== x.id))} /></View></View>)}</Card>}
    {!!found?.length && <T size={14} soft>Amounts are judged by eye, so change any that look off.{EMBEDDED ? ' Missing something? Add it to the comment and look again.' : ''}</T>}
    {EMBEDDED && good.length > 0 && !changed && !!copied && <Field label="Your code" value={copied} onChangeText={() => {}} selectTextOnFocus />}
    {EMBEDDED && !found && <T size={14} soft>{pic ? 'Your photo is sent to Claude to be read and is not saved in Ramay.' : 'For the best result, take it from above with the whole plate in view.'}</T>}
  </Page>;
}
