import * as Haptics from 'expo-haptics';
import { ArrowLeft, Minus, Plus, X, type LucideIcon } from './icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../store/app';
import { F, PAD, useTheme } from './theme';

type Kids = { children?: React.ReactNode };
export const tap = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {}); };

type TProps = Kids & { size?: number; w?: 'body' | 'mid' | 'bold'; c?: string; soft?: boolean; style?: StyleProp<TextStyle>; lines?: number; center?: boolean };
export function T({ children, size = 16, w = 'body', c, soft, style, lines, center }: TProps) {
  const t = useTheme();
  return <Text numberOfLines={lines} style={[{ fontFamily: F[w], fontSize: size, lineHeight: Math.round(size * 1.4), color: c ?? (soft ? t.soft : t.ink), textAlign: center ? 'center' : undefined }, style]}>{children}</Text>;
}
export function H({ children, size = 22, c, style, lines }: Kids & { size?: number; c?: string; style?: StyleProp<TextStyle>; lines?: number }) {
  const t = useTheme();
  return <Text accessibilityRole="header" numberOfLines={lines} style={[{ fontFamily: size > 30 ? F.displayX : F.display, fontSize: size, lineHeight: Math.round(size * 1.12), color: c ?? t.ink }, style]}>{children}</Text>;
}

export const Card = ({ children, style }: Kids & { style?: StyleProp<ViewStyle> }) => { const t = useTheme(); return <View style={[{ borderRadius: 20, borderWidth: 1.5, borderColor: t.edge, backgroundColor: t.field, paddingHorizontal: 15, paddingVertical: 8 }, style]}>{children}</View>; };

/** Page with a safe area, an optional back or close button, and a footer that stays put. */
export function Page({ children, title, onBack, close, right, footer, pad = true, scroll = true }: Kids & { title?: string; onBack?: () => void; close?: boolean; right?: React.ReactNode; footer?: React.ReactNode; pad?: boolean; scroll?: boolean }) {
  const t = useTheme(), i = useSafeAreaInsets();
  const body = <View style={{ paddingHorizontal: pad ? PAD : 0, paddingTop: 4, paddingBottom: footer ? 20 : 36, gap: 16, flexGrow: 1, flex: scroll ? undefined : 1 }}>{children}</View>;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      {title !== undefined && (
        <View style={{ paddingTop: i.top + 6, paddingHorizontal: 8, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {onBack && <IconBtn icon={close ? X : ArrowLeft} label={close ? 'Close' : 'Back'} onPress={onBack} />}
          <H size={24} lines={2} style={{ flex: 1, paddingLeft: onBack ? 0 : PAD - 8 }}>{title}</H>{right}
        </View>
      )}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{body}</ScrollView> : body}
      {footer && <View style={{ paddingHorizontal: PAD, paddingTop: 12, paddingBottom: Math.max(i.bottom, 14), borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line, backgroundColor: t.bg, gap: 8 }}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

export function Btn({ label, onPress, kind = 'main', icon: Icon, disabled, busy, style, small }: { label: string; onPress: () => void; kind?: 'main' | 'soft' | 'plain' | 'label'; icon?: LucideIcon; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const t = useTheme();
  const bg = { main: t.brand, soft: t.brandSoft, plain: 'transparent', label: t.label }[kind], fg = { main: t.onBrand, soft: t.dark ? t.ink : t.brand, plain: t.accent, label: t.onLabel }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, busy: !!busy }} disabled={disabled || busy} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{ minHeight: small ? 44 : 52, paddingHorizontal: small ? 14 : 18, borderRadius: 16, borderWidth: kind === 'main' ? 1.5 : 0, borderColor: t.edge, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : Icon && <Icon size={small ? 18 : 20} color={fg} />}
      <Text style={{ fontFamily: F.bold, fontSize: small ? 15 : 17, color: fg, flexShrink: 1, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
export function IconBtn({ icon: Icon, label, onPress, c, bg }: { icon: LucideIcon; label: string; onPress: () => void; c?: string; bg?: string }) {
  const t = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} hitSlop={4} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: pressed ? 0.6 : 1 })}><Icon size={23} color={c ?? t.ink} /></Pressable>;
}
export function Chip({ label, on, onPress, icon: Icon }: { label: string; on?: boolean; onPress: () => void; icon?: LucideIcon }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} accessibilityLabel={label} onPress={() => { tap(); onPress(); }}
      style={{ minHeight: 44, paddingHorizontal: 15, borderRadius: 22, borderWidth: 1.5, borderColor: on ? t.edge : t.line, backgroundColor: on ? t.brand : t.field, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
      {Icon && <Icon size={16} color={on ? t.onBrand : t.ink} />}
      <Text style={{ fontFamily: F.mid, fontSize: 15, color: on ? t.onBrand : t.ink }}>{label}</Text>
    </Pressable>
  );
}
export const Wrap = ({ children, gap = 8 }: Kids & { gap?: number }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;

/** Pick one from a list, with a line of help under each. */
export function Pick<V extends string>({ options, value, onChange }: { options: { value: V; label: string; hint?: string; off?: boolean }[]; value: V | null; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ borderRadius: 16, backgroundColor: t.card, overflow: 'hidden' }}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} disabled={o.off} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: o.off }} onPress={() => { tap(); onChange(o.value); }}
            style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: o.off ? 0.45 : 1, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: t.line, backgroundColor: on ? t.brandSoft : undefined }}>
            <View style={{ flex: 1 }}><T w="bold">{o.label}</T>{o.hint && <T size={14} soft>{o.hint}</T>}</View>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? t.accent : t.soft }} />
          </Pressable>
        );
      })}
    </View>
  );
}
export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={() => { tap(); onChange(!on); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingVertical: 6 }}>
      <View style={{ flex: 1 }}><T w="mid">{label}</T>{hint && <T size={14} soft>{hint}</T>}</View>
      <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: on ? t.accent : t.line, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: t.bg }} /></View>
    </Pressable>
  );
}

export function Field({ label, suffix, prefix, hint, error, style, inputStyle, ...p }: TextInputProps & { label?: string; suffix?: string; prefix?: string; hint?: string; error?: string; inputStyle?: StyleProp<TextStyle> }) {
  const t = useTheme(), [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 5 }, style]}>
      {label && <T size={14} w="mid" soft>{label}</T>}
      <View style={{ minHeight: 50, borderRadius: 12, borderWidth: 1.5, borderColor: error ? '#C62828' : focus ? t.accent : t.line, backgroundColor: t.field, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 }}>
        {prefix && <T w="mid" size={17} style={{ marginRight: 4 }}>{prefix}</T>}
        <TextInput accessibilityLabel={label ?? p.placeholder} placeholderTextColor={t.soft} {...p} onFocus={e => { setFocus(true); p.onFocus?.(e); }} onBlur={e => { setFocus(false); p.onBlur?.(e); }}
          style={[{ flex: 1, minWidth: 0, fontFamily: F.mid, fontSize: 17, color: t.ink, paddingVertical: 11, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}) }, inputStyle]} />
        {suffix && <T soft>{suffix}</T>}
      </View>
      {error ? <T size={14} c={t.dark ? '#FF9A9A' : '#B3261E'}>{error}</T> : hint ? <T size={14} soft>{hint}</T> : null}
    </View>
  );
}
/** Keeps what you typed ("1." or empty) and only reports real numbers. */
export function NumField({ value, onChange, ...p }: { value: number | null; onChange: (v: number | null) => void; label?: string; suffix?: string; prefix?: string; hint?: string; error?: string; style?: StyleProp<ViewStyle>; whole?: boolean; autoFocus?: boolean }) {
  const show = (v: number | null) => (v == null ? '' : String(Math.round(v * 100) / 100));
  const [text, setText] = useState(show(value));
  const num = (s: string) => { const v = parseFloat(s.replace(',', '.')); return isNaN(v) ? null : v; };
  useEffect(() => { if (num(text) !== (value == null ? null : Math.round(value * 100) / 100)) setText(show(value)); }, [value]); // eslint-disable-line
  return <Field {...p} value={text} keyboardType={p.whole ? 'number-pad' : 'decimal-pad'} selectTextOnFocus maxLength={7} onChangeText={s => { const v = s.replace(/[^0-9.,]/g, ''); setText(v); onChange(num(v)); }} />;
}
export function Stepper({ value, onChange, min = 0, max = 99, step = 1, label, show }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string; show?: string }) {
  const t = useTheme(), go = (d: number) => onChange(Math.min(max, Math.max(min, Math.round((value + d) * 100) / 100)));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <IconBtn icon={Minus} label={`Less ${label}`} onPress={() => go(-step)} bg={t.card} />
      <T w="bold" size={18} center style={{ minWidth: 52 }}>{show ?? value}</T>
      <IconBtn icon={Plus} label={`More ${label}`} onPress={() => go(step)} bg={t.card} />
    </View>
  );
}
export function Bar({ part, colour, track, height = 8 }: { part: number; colour: string; track: string; height?: number }) {
  return <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}><View style={{ width: `${Math.min(100, Math.max(0, part * 100))}%`, height, borderRadius: height / 2, backgroundColor: colour }} /></View>;
}
/** An outlined price ticket, used only for money. */
export function Ticket({ price, size = 24, prefix }: { price: number; size?: number; prefix?: string }) {
  const t = useTheme(), [pounds, pence] = Math.abs(price).toFixed(2).split('.');
  return (
    <View accessible accessibilityLabel={`${prefix ?? ''} £${price.toFixed(2)}`} style={{ backgroundColor: t.label, borderRadius: 10, borderWidth: 1.5, borderColor: t.edge, paddingHorizontal: size * 0.32, paddingVertical: size * 0.12, flexDirection: 'row', alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: F.displayX, fontSize: size, lineHeight: size * 1.15, color: t.onLabel }}>{prefix}£{pounds}</Text>
      <Text style={{ fontFamily: F.displayX, fontSize: size * 0.58, lineHeight: size * 0.8, color: t.onLabel, marginLeft: 1 }}>.{pence}</Text>
    </View>
  );
}
export function Note({ children, tone = 'plain' }: Kids & { tone?: 'plain' | 'good' }) {
  const t = useTheme();
  return <View style={{ backgroundColor: tone === 'good' ? t.goodSoft : t.card, borderRadius: 12, padding: 14 }}><T size={15}>{children}</T></View>;
}
export function Line({ children, onPress, label, style }: Kids & { onPress?: () => void; label?: string; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const s: StyleProp<ViewStyle> = [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }, style];
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s, { opacity: pressed ? 0.6 : 1 }]}>{children}</Pressable> : <View style={s}>{children}</View>;
}

/** A link to a website. */
export function Ext({ label, url }: { label: string; url: string }) {
  const t = useTheme(), web = Platform.OS === 'web' ? ({ href: url, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } } as object) : { onPress: () => { void Linking.openURL(url).catch(() => {}); } };
  return <Text accessibilityRole="link" {...web} style={{ fontFamily: F.bold, fontSize: 16, lineHeight: 22, color: t.accent, paddingVertical: 11, textDecorationLine: 'none' }}>{label}</Text>;
}

/** Undo messages and "are you sure?" sheets, shown over whatever screen is open. */
export function Overlays() {
  const t = useTheme(), i = useSafeAreaInsets(), toast = useApp(s => s.toast), c = useApp(s => s.confirm), ask = useApp(s => s.ask);
  useEffect(() => { if (!toast) return; const x = setTimeout(() => useApp.setState(s => (s.toast?.key === toast.key ? { toast: null } : {})), toast.undo ? 5000 : 2200); return () => clearTimeout(x); }, [toast]);
  return (
    <>
      {toast && (
        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 14, right: 14, bottom: i.bottom + 90, backgroundColor: t.dark ? '#EFF6EC' : '#17251C', borderRadius: 14, paddingLeft: 16, paddingRight: 8, minHeight: 50, flexDirection: 'row', alignItems: 'center' }}>
          <T c={t.dark ? '#17251C' : '#fff'} w="mid" size={15} style={{ flex: 1, paddingVertical: 10 }}>{toast.text}</T>
          {toast.undo && <Pressable accessibilityRole="button" onPress={() => { toast.undo!(); useApp.setState({ toast: null }); }} style={{ minHeight: 44, minWidth: 60, justifyContent: 'center', alignItems: 'center' }}><T w="bold" c={t.dark ? '#1F4BFF' : '#A9BCFF'}>Undo</T></Pressable>}
        </View>
      )}
      {c && (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' }}>
          <Pressable accessibilityLabel="Cancel" onPress={() => ask(null)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,22,14,0.55)' }} />
          <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: i.bottom + 20, gap: 12 }}>
            <H size={22}>{c.title}</H><T soft>{c.body}</T>
            <Btn label={c.yes} onPress={() => { ask(null); c.run(); }} /><Btn kind="plain" label="Cancel" onPress={() => ask(null)} />
          </View>
        </View>
      )}
    </>
  );
}
