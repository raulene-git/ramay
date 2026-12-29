import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COACH_RULES, brief, reply, sessionFor, type Act } from '../lib/coach';
import { uid } from '../lib/nutrition';
import { EMBEDDED } from '../lib/platform';
import { logInto, nextUp, parseRoutine, startSession, withRoutines, type ChatLine, type Routine } from '../lib/training';
import { askClaude, copyText } from '../lib/vision';
import { useApp, useData, useTraining } from '../store/app';
import { ArrowLeft, Send, Trash2 } from '../ui/icons';
import { Btn, Chip, Field, H, IconBtn, T, Wrap } from '../ui/kit';
import { useNav, useParams } from '../ui/nav';
import { PAD, useTheme } from '../ui/theme';

/** Talking to the coach. Answers come from the phone. Claude is only asked when the person taps the button. */
export function ChatScreen() {
  const nav = useNav(), t = useTheme(), i = useSafeAreaInsets(), { say: first } = useParams<'Chat'>() ?? {}, data = useData(), tr = useTraining(), { train, setDiet, say } = useApp(), [text, setText] = useState(''), [offer, setOffer] = useState<{ act: Act; asked: string } | null>(null), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false), ran = useRef(false), list = useRef<ScrollViewInstance>(null), stop = useRef<AbortController | null>(null);
  const add = (...lines: [boolean, string][]) => train(x => ({ chat: [...x.chat, ...lines.map(([me, y]): ChatLine => ({ id: uid(), me, text: y }))].slice(-60) }));
  const send = (raw: string) => {
    const said = raw.trim(); if (!said) return; const s = useApp.getState(), now = s.data!.training, a = reply(said, s.data!, now ?? tr), act = a.act;
    setText(''); setOffer(null); setCopied(false); add([true, said], [false, a.text]);
    if (act?.do === 'log') train(x => ({ active: logInto(x.active ?? sessionFor(x, act.ex), act.ex, act.sets, x.sessions) }));
    else if (act?.do === 'note') { train(x => ({ notes: [act.note, ...x.notes.filter(n => n !== act.note)].slice(0, 60), tastes: { ...x.tastes, ...act.tastes } })); if (act.avoid && !s.data!.diet.avoid.includes(act.avoid)) setDiet({ ...s.data!.diet, avoid: [...s.data!.diet.avoid, act.avoid] }); }
    else if (act?.do === 'start') { train(x => (x.active ? {} : { active: startSession(x, x.routines.find(r => r.id === act.routineId) ?? nextUp(x)?.routine ?? null) })); nav.navigate('Session'); }
    else if (act?.do === 'finish') nav.navigate('Session');
    else if (act) setOffer({ act, asked: said });
  };
  useEffect(() => { if (first && !ran.current) { ran.current = true; send(first); } return () => stop.current?.abort(); }, []); // eslint-disable-line
  const useRoutines = (r: Routine[]) => { const { routines: before, setup } = useApp.getState().data!.training ?? tr; train(x => withRoutines(x, r)); setOffer(null); add([false, 'Saved. Find it under Training, and say "start" when you get to the gym.']); say('Routine saved', () => train(() => ({ routines: before, setup }))); };
  const prompt = (q: string) => `${COACH_RULES}\n\nTHE LOG\n${brief(data, tr)}\n\nTHEIR QUESTION\n${q}`;
  const claude = async (q: string) => {
    if (!EMBEDDED) { const ok = await copyText(prompt(q)); setCopied(true); say(ok ? 'Copied. Paste it into Claude' : 'Copying was blocked on this phone'); return; }
    const c = new AbortController(); stop.current = c; setBusy(true); setOffer(null);
    try { const answer = await askClaude(prompt(q), c.signal), r = parseRoutine(answer.split('\n').filter(l => /:.*\dx\d/i.test(l)).join('\n')); add([false, answer]); if (r.length) setOffer({ act: { do: 'routine', routines: r }, asked: q }); } catch (e: any) { if (!c.signal.aborted) add([false, e.message]); }
    setBusy(false);
  };
  const chat = tr.chat, lastAsked = [...chat].reverse().find(c => c.me)?.text ?? '', act = offer?.act;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
    <View style={{ paddingTop: i.top + 6, paddingHorizontal: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}><IconBtn icon={ArrowLeft} label="Back" onPress={() => nav.goBack()} /><H size={24} style={{ flex: 1 }}>Coach chat</H>{chat.length > 0 && <IconBtn icon={Trash2} label="Clear the chat" c={t.soft} onPress={() => { const before = chat; train(() => ({ chat: [] })); setOffer(null); say('Chat cleared', () => train(() => ({ chat: before }))); }} />}</View>
    <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 16, gap: 10 }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}>
      {!chat.length && <View style={{ gap: 12 }}><T soft>{'Log a set: "bench 60kg 8, 8, 7"\nAsk: "what\'s my next workout?"\nTell me: "I don\'t like fish"\nSet your routine, one line per day:\n"Push: bench 3x8-10, shoulder press 3x10"'}</T></View>}
      {chat.map(c => <View key={c.id} style={{ alignSelf: c.me ? 'flex-end' : 'flex-start', maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: c.me ? t.brand : t.card }}><T c={c.me ? t.onBrand : t.ink}>{c.text}</T></View>)}
      {busy && <T soft>Claude is reading your log.</T>}
      {act?.do === 'routine' && <Btn small label={tr.routines.length ? 'Replace my routine with this' : 'Save as my routine'} onPress={() => useRoutines(act.routines)} />}
      {act?.do === 'go' && act.to === 'setup' && <Btn small label="Build me a plan" onPress={() => nav.navigate('Train')} />}
      {act?.do === 'go' && act.to === 'claude' && <View style={{ gap: 8 }}><Btn small busy={busy} label={EMBEDDED ? 'Ask Claude' : copied ? 'Copy it again' : 'Copy my question and stats for Claude'} onPress={() => void claude(offer!.asked)} />{copied && <Btn small kind="soft" label="Open Claude" onPress={() => void Linking.openURL('https://claude.ai/new')} />}
        <T size={14} soft>{EMBEDDED ? 'Uses your normal Claude allowance. It sees your targets, averages and lifts, not your photos.' : 'Paste it there to get an answer from your normal Claude account. It includes your targets, averages and lifts, not your photos. Paste a routine back here to use it.'}</T></View>}
    </ScrollView>
    <View style={{ paddingHorizontal: PAD, paddingTop: 10, paddingBottom: Math.max(i.bottom, 12), gap: 10, borderTopWidth: 1, borderColor: t.line }}>
      {tr.active ? <Btn small kind="soft" label={`Back to ${tr.active.name}`} onPress={() => nav.navigate('Session')} /> : !offer && <Wrap><Chip label="How am I doing?" onPress={() => send('How am I doing?')} /><Chip label="Next workout" onPress={() => send("What's my next workout?")} />{lastAsked.length > 0 && <Chip label="Ask Claude instead" onPress={() => setOffer({ act: { do: 'go', to: 'claude' }, asked: lastAsked })} />}</Wrap>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}><Field style={{ flex: 1 }} value={text} onChangeText={setText} placeholder="Message your coach" accessibilityLabel="Message your coach" multiline maxLength={6000} inputStyle={{ maxHeight: 130 }} /><IconBtn icon={Send} label="Send" bg={t.brandSoft} onPress={() => send(text)} /></View></View>
  </KeyboardAvoidingView>;
}
