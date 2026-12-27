import { Plus } from '../ui/icons';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useApp, type Account } from '../store/app';
import { Btn, Field, H, T, Wrap, tap } from '../ui/kit';
import { F, useTheme } from '../ui/theme';

export function Avatar({ a, size = 48 }: { a: Pick<Account, 'name' | 'colour'>; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: a.colour, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.display, fontSize: size * 0.46, color: '#fff' }}>{(a.name.trim()[0] ?? '?').toUpperCase()}</Text></View>;
}
/** One tap to move between people. Each has their own diary, goal, weight and photos. */
export function PeopleRow({ add }: { add?: boolean }) {
  const t = useTheme(), { accounts, activeId, open, addAccount } = useApp(), [making, setMaking] = useState(false), [name, setName] = useState(''), taken = accounts.some(a => a.name.toLowerCase() === name.trim().toLowerCase());
  return <View style={{ gap: 12 }}>
    <Wrap>{accounts.map(a => { const on = a.id === activeId; return <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Switch to ${a.name}`} accessibilityState={{ selected: on }} onPress={() => { tap(); if (!on) void open(a.id); }} style={{ minHeight: 44, borderRadius: 22, paddingLeft: 7, paddingRight: 15, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.field, borderWidth: on ? 2.5 : 1.5, borderColor: on ? t.accent : t.line }}><Avatar a={a} size={28} /><T w={on ? 'bold' : 'mid'} size={15}>{a.name}</T></Pressable>; })}
      {add && !making && <Btn small kind="soft" icon={Plus} label="Add someone" onPress={() => setMaking(true)} />}</Wrap>
    {making && <View style={{ backgroundColor: t.card, borderRadius: 18, padding: 14, gap: 12 }}><H size={18}>Who are you adding?</H><Field label="First name" value={name} onChangeText={setName} maxLength={20} error={taken ? 'That name is already here' : undefined} />
      <View style={{ flexDirection: 'row', gap: 8 }}><Btn small kind="plain" label="Cancel" style={{ flex: 1 }} onPress={() => setMaking(false)} /><Btn small label="Add" style={{ flex: 1 }} disabled={!name.trim() || taken} onPress={() => { setMaking(false); void addAccount(name.trim()); setName(''); }} /></View></View>}
  </View>;
}
