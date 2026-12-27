import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { amountOf, uid } from '../lib/nutrition';
import type { Found } from '../lib/photofood';
import { MAX_NOTE } from '../lib/photofood';
import { mealPhoto } from '../lib/photos';
import { EMBEDDED } from '../lib/platform';
import { findFood, forgetKey, hasKey, looksLikeKey, saveKey } from '../lib/vision';
import type { Meal } from '../lib/types';
import { MEALS, mealName, useApp, useData } from '../store/app';
import { Btn, Card, Chip, Ext, Field, H, IconBtn, Note, NumField, Page, T, Wrap } from '../ui/kit';
import { Camera, ImagePlus, Search, X } from '../ui/icons';
import { useNav, useParams } from '../ui/nav';
import { useTheme } from '../ui/theme';
import { Wiggle } from '../ui/wave';
import { basket } from './add';
import { kcalText } from './today';

export function PhotoScreen() {
  const nav = useNav(), t = useTheme(), { meal: m0, template } = useParams<'Photo'>(), numbers = useData().showNumbers, { log, say } = useApp();
  const [ready, setReady] = useState<boolean | null>(null), [pic, setPic] = useState<string | null>(null), [note, setNote] = useState(''), [asked, setAsked] = useState(''), [meal, setMeal] = useState<Meal>(m0), [found, setFound] = useState<(Found & { id: string })[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), stop = useRef<AbortController | null>(null);
  useEffect(() => { const look = () => void hasKey().then(setReady); look(); const off = nav.addListener('focus', look); return () => { off(); stop.current?.abort(); }; }, [nav]);
  const choose = async (from: 'camera' | 'library') => { setErr(''); try { const p = await mealPhoto(from); if (p === 'denied') return setErr('Allow the camera in Settings, or choose a photo instead.'); if (p) { stop.current?.abort(); setPic(p); setFound(null); } } catch { setErr("That photo couldn't be opened. Try another."); } };
  const look = async () => {
    if (!pic || busy) return; const c = new AbortController(); stop.current = c; const timer = setTimeout(() => c.abort(), 60000); setBusy(true); setErr('');
    try { const r = await findFood(pic, note, c.signal); if (stop.current === c) { setFound(r.map(x => ({ ...x, id: uid() }))); setAsked(note.trim()); } } catch (e: any) { if (stop.current === c) setErr(e.message); }
    clearTimeout(timer); if (stop.current === c) setBusy(false);
  };
  const good = (found ?? []).filter(x => x.amt > 0), total = good.reduce((s, x) => s + amountOf(x.food, x.amt).kcal, 0), changed = found && note.trim() !== asked;
  const add = () => {
    const items = good.map(x => ({ food: x.food, amt: x.amt }));
    if (template) basket.items.push(...items.map(i => ({ ...i, id: uid() }))); else log(meal, items);
    say(`Added ${items.length} ${items.length === 1 ? 'food' : 'foods'}${template ? '' : ` to ${meal}`}`); if (template) nav.goBack(); else nav.popToTop();
  };
  const edit = (id: string, amt: number | null) => setFound(f => f!.map(x => (x.id === id ? { ...x, amt: amt ?? 0 } : x)));
  if (ready === false) return <Page title="Photo of your food" onBack={() => nav.goBack()}><Note>Take a photo and Ramay works out what's on the plate. It needs a quick one-time setup first.</Note><Btn label="Set it up" onPress={() => nav.navigate('PhotoSetup')} /></Page>;
  return <Page title="Photo of your food" onBack={() => nav.goBack()} footer={found && !changed ? <Btn label={`Add ${good.length === 1 ? '1 food' : `${good.length} foods`}${template ? '' : ` to ${meal}`}${numbers ? `, ${kcalText(total)}` : ''}`} disabled={!good.length} onPress={add} /> : pic ? <Btn icon={Search} busy={busy} label={found ? 'Look again' : 'Find the food'} onPress={() => void look()} /> : undefined}>
    {pic && <Image source={{ uri: 'data:image/jpeg;base64,' + pic }} accessibilityLabel="Your food" resizeMode="cover" style={{ width: '100%', aspectRatio: found?.length ? 2.6 : 4 / 3, borderRadius: 20, borderWidth: 1.5, borderColor: t.edge, backgroundColor: t.card }} />}
    <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind={pic ? 'soft' : 'main'} icon={Camera} label={pic ? 'Retake' : 'Take photo'} style={{ flex: 1 }} onPress={() => void choose('camera')} /><Btn small kind="soft" icon={ImagePlus} label="Choose photo" style={{ flex: 1 }} onPress={() => void choose('library')} /></View>
    {pic && <Field label="Anything it can't see? (optional)" value={note} onChangeText={setNote} maxLength={MAX_NOTE} placeholder="With mayo, cooked in butter" />}
    {busy && <T soft center>Looking at your food. This takes a few seconds.</T>}
    {!!err && <Note>{err}</Note>}
    {found && !found.length && <Note>No food found. Try a clearer photo from above, or describe it in the comment.</Note>}
    {!!found?.length && !template && <Wrap>{MEALS.map(m => <Chip key={m} label={mealName(m)} on={m === meal} onPress={() => setMeal(m)} />)}</Wrap>}
    {!!found?.length && <Card>{found.map((x, k) => <View key={x.id}>{k > 0 && <Wiggle />}<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}><T w="mid" lines={2}>{x.food.name}</T><T size={14} soft>{[numbers && kcalText(amountOf(x.food, x.amt).kcal), !x.seen && 'from your comment', !x.sure && 'best guess'].filter(Boolean).join(' · ')}</T></View>
      <View style={{ width: 104 }}><NumField value={x.amt} suffix={x.food.unit ?? 'g'} whole onChange={v => edit(x.id, v)} /></View>
      <IconBtn icon={X} label={`Remove ${x.food.name}`} c={t.soft} onPress={() => setFound(f => f!.filter(y => y.id !== x.id))} /></View></View>)}</Card>}
    {!!found?.length && <T size={14} soft>Amounts are judged by eye, so change any that look off. Missing something? Add it to the comment and look again.</T>}
    {!found && <T size={14} soft>{pic ? 'Your photo is sent to Claude to be read and is not saved in Ramay.' : 'For the best result, take it from above with the whole plate in view.'}</T>}
  </Page>;
}

export function PhotoSetupScreen() {
  const nav = useNav(), { say } = useApp(), [key, setKey] = useState(''), [has, setHas] = useState(false), ok = looksLikeKey(key);
  useEffect(() => { void hasKey().then(setHas); }, []);
  if (EMBEDDED) return <Page title="Photo food finder" onBack={() => nav.goBack()}><Note tone="good">Nothing to set up here. This preview uses your own Claude account.</Note></Page>;
  return <Page title="Photo food finder" onBack={() => nav.goBack()} footer={<><Btn label="Save key" disabled={!ok} onPress={() => void saveKey(key).then(done => { if (!done) return say("Your phone refused to save it. Try again."); say('Photo food finder is on'); nav.goBack(); })} />{has && <Btn small kind="plain" label="Remove the key from this phone" onPress={() => void forgetKey().then(() => { setHas(false); say('Key removed'); })} />}</>}>
    {has && <Note tone="good">It's switched on. Paste a new key only if you want to replace it.</Note>}
    <T>Reading photos uses Claude, which needs a key from Anthropic. Each photo costs roughly 1p, paid to Anthropic from credit you add. It's separate from a Claude subscription.</T>
    <View style={{ gap: 10 }}>{['Sign in to the Claude Console and add a small amount of credit, such as $5. Leave auto top-up off.', 'Set a low monthly spend limit there, then create a key just for Ramay.', 'Copy the key and paste it below.'].map((s, i) => <View key={s} style={{ flexDirection: 'row', gap: 12 }}><H size={18} style={{ width: 20 }}>{i + 1}</H><T style={{ flex: 1 }}>{s}</T></View>)}</View>
    <Ext label="Open the Claude Console" url="https://platform.claude.com/" />
    <Field label="Your key" value={key} onChangeText={setKey} placeholder="sk-ant-..." autoCapitalize="none" autoCorrect={false} autoComplete="off" secureTextEntry maxLength={220} error={key.length > 8 && !ok ? "That doesn't look like an Anthropic key" : undefined} />
    <T size={14} soft>The key stays on this phone, is only sent to Anthropic, and is left out of backups. Anyone who gets it could spend your credit, so never share it.</T>
  </Page>;
}
