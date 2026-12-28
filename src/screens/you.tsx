import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ChevronRight } from '../ui/icons';
import React from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRICE_DATE } from '../data/products';
import { GOALS, dayKey, showWeight, targetsOr } from '../lib/nutrition';
import { MAX_BACKUP_CHARS, readBackup } from '../lib/backup';
import { EMBEDDED } from '../lib/platform';
import { deletePhoto } from '../lib/photos';
import { useAccount, useApp, useData } from '../store/app';
import { Btn, Ext, Field, H, Line, Page, T, Toggle } from '../ui/kit';
import { useNav, type Screens } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';
import { Wiggle } from '../ui/wave';
import { PeopleRow } from './people';
import { AVOID } from './setup';

/** In a browser: the share sheet where there is one (iPhone), otherwise a download. */
async function webSave(name: string, body: string) {
  const w = globalThis as any, file = new w.File([body], name, { type: 'application/json' });
  if (w.navigator.canShare?.({ files: [file] })) { try { await w.navigator.share({ files: [file] }); return; } catch (e: any) { if (e?.name === 'AbortError') return; } }
  const a = w.document.createElement('a'); a.href = w.URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => w.URL.revokeObjectURL(a.href), 5000);
}

export function YouScreen() {
  const nav = useNav(), t = useTheme(), i = useSafeAreaInsets(), a = useAccount(), data = useData(), { patchAccount, patch, deleteAccount, ask, say } = useApp(), x = targetsOr(data.body), set = !!data.body, web = Platform.OS === 'web';
  const go = (label: string, sub: string, to: keyof Screens) => <Line onPress={() => nav.navigate(to as any)} label={label}><View style={{ flex: 1 }}><T w="bold">{label}</T><T size={14} soft lines={2}>{sub}</T></View><ChevronRight size={20} color={t.soft} /></Line>;
  const needs = [data.diet.style === 'everything' ? '' : data.diet.style[0].toUpperCase() + data.diet.style.slice(1), ...data.diet.avoid.map(v => v === 'fodmap' ? 'low FODMAP' : 'no ' + AVOID.find(o => o.tag === v)!.label.toLowerCase())].filter(Boolean).join(', ') || 'Eats everything';
  const backup = async () => {
    try {
      const file = `ramay-${a.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'backup'}-${dayKey()}.json`, body = JSON.stringify({ app: 'ramay', data: { ...data, photos: [] } });
      if (web) return await webSave(file, body);
      const f = new File(Paths.cache, file); if (f.exists) f.delete();
      await f.create(); await f.write(body); await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Save your backup' });
    } catch { say("The backup couldn't be made. Try again."); }
  };
  const restore = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true }); if (r.canceled) return;
      if ((r.assets[0].size ?? 0) > MAX_BACKUP_CHARS) return say('That file is too big to be a Ramay backup.');
      const clean = readBackup(web ? await (await fetch(r.assets[0].uri)).text() : await new File(r.assets[0].uri).text());
      if (!clean) return say("That isn't a Ramay backup.");
      ask({ title: 'Replace what is here?', body: `This swaps ${a.name}'s diary, goal, weights and training for the ones in the backup. Photos on this phone stay.`, yes: 'Restore backup', run: () => { const s = useApp.getState(); s.patch(clean); s.setBody(clean.body!); say('Backup restored'); } });
    } catch { say("That file couldn't be read."); }
  };
  return <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: i.top + 18, paddingHorizontal: PAD, paddingBottom: 40, gap: 22 }}>
    <View style={{ gap: 4 }}><H size={32}>You</H><Wiggle colour={t.accent} thick={3} width={84} /></View>
    <PeopleRow add />
    <Field label="First name" value={a.name} onChangeText={name => patchAccount({ name })} maxLength={20} />
    <View>
      {go('Goal and body', !set ? 'Not set yet' : data.showNumbers ? `${GOALS[x.goalUsed].label}, ${x.kcal.toLocaleString('en-GB')} kcal a day, ${showWeight(data.body!.weightKg, data.metric)}` : 'Change your goal, activity or measurements', set ? 'Goal' : 'Setup')}
      {go('Food needs', needs, 'Diet')}
      {go('Likes and dislikes', data.diet.loved.length + data.diet.never.length ? `${data.diet.loved.length} liked, ${data.diet.never.length} never buy` : 'Shapes the meals in your food shop', 'Tastes')}
    </View>
    <View>
      <Toggle label="Show calories and weight" hint="Off keeps numbers in the background" on={data.showNumbers} onChange={showNumbers => patch({ showNumbers })} />
      <Toggle label="Use kg and cm" on={data.metric} onChange={metric => patch({ metric })} />
    </View>
    <View>
      {!EMBEDDED && <><Line onPress={() => void backup()} label="Save a backup"><View style={{ flex: 1 }}><T w="bold">Save a backup</T><T size={14} soft>To Files, email or another phone. Photos aren't included</T></View></Line>
        <Line onPress={() => void restore()} label="Restore a backup"><T w="bold">Restore a backup</T></Line></>}
      {go('About and sources', 'Where the food and price data comes from', 'About')}
    </View>
    <Btn kind="plain" label={`Delete ${a.name}'s data`} onPress={() => ask({ title: `Delete ${a.name}'s data?`, body: 'The diary, weights, photos, workouts and saved meals are erased from this phone. This cannot be undone.', yes: 'Delete everything', run: () => { data.photos.forEach(p => deletePhoto(p.src)); void deleteAccount(); } })} />
  </ScrollView>;
}

export function AboutScreen() {
  const nav = useNav(), link = (label: string, url: string) => <Ext label={label} url={url} />;
  const day = new Date(PRICE_DATE + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return <Page title="About and sources" onBack={() => nav.goBack()}>
    <H size={19}>Foods</H><T>Everyday foods use the UK's official table, McCance and Widdowson's Composition of Foods Integrated Dataset 2019 (Public Health England, Open Government Licence v3.0). Raw and cooked weights differ, so pick the matching entry.</T>
    <T>Branded products come from Open Food Facts, a public database under the Open Database Licence, using the extract published by lethio-food-db. Some American foods come from the US Department of Agriculture through TempoLife (tempolife.app, CC BY 4.0). Romanian dishes are worked out from typical recipes, and everyday foods from the middle value of similar products, so treat both as estimates. Anyone can edit it, so check against the pack when it matters.</T>
    <T>Restaurant figures are approximate, from public calorie listings in December 2026. Beers, ciders, spirits and some soft drinks are typical values for their strength or type.</T>
    <H size={19}>Food filters</H><T>Everyday foods are sorted by what they are, and branded ones by the labels recorded for them. Only clear matches are shown, so some suitable foods will be missing. Low FODMAP follows the diet sheets of Cambridge University Hospitals and Gloucestershire Hospitals NHS trusts, and is meant as a short trial with a dietitian.</T>
    <H size={19}>Prices</H><T>{`Supermarkets don't offer a public price feed. Built-in prices are a snapshot: Aldi, Tesco and Asda own-brand prices published by Pennypea on ${day} where available, and estimates (marked est.) for the rest. Your own prices always win.`}</T>
    <H size={19}>Targets</H><T>Daily calories use the Mifflin-St Jeor formula and your activity level. Ramay never sets a target below 1,500 kcal for men or 1,200 for women, and won't set weight loss below a healthy BMI. It's general guidance, not medical advice.</T>
    <H size={19}>Coach</H><T>The coach follows fixed rules on your phone and is not a qualified trainer or medic. Weekly sets and training each muscle twice follow the American College of Sports Medicine's 2026 position stand. Timelines use average muscle gain in trials (Benito and others, 2020) and research on regaining muscle after a break (University of Jyvaskyla, 2024), so yours will differ. Vitamin D advice is from the NHS, and creatine from the International Society of Sports Nutrition.</T>
    <H size={19}>Privacy</H><T>There are no accounts, adverts or tracking. Your diary, weight and photos stay on this phone. What you type into the brand search, or a barcode you scan, is sent to Open Food Facts. Food photos are only read in the copy of Ramay inside Claude, using your own Claude account. Ramay doesn't keep them. The coach only shares your targets, averages and lifts with Claude when you tap the button for it. Backups are ordinary unlocked files, so keep them somewhere private.</T>
    <H size={19}>If food or weight is on your mind</H><T>Tracking isn't right for everyone, and it's fine to stop. If it's starting to feel like pressure, these are good places to talk.</T>
    <View>{link('Beat, the UK eating disorder charity', 'https://www.beateatingdisorders.org.uk')}{link('NHS mental health help', 'https://www.nhs.uk/mental-health/')}</View>
  </Page>;
}
